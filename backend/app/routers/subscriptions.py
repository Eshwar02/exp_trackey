from calendar import monthrange
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Expense, RecurringExpense, User
from ..schemas import RecurringExpenseCreate, RecurringExpenseUpdate, RecurringExpenseOut, RecurringPaymentIn

router = APIRouter(prefix="/api/subscriptions", tags=["Subscriptions"])


def _advance_due_date(subscription: RecurringExpense, from_date: date) -> date:
    if subscription.frequency == "weekly":
        return from_date + timedelta(days=7)
    if subscription.frequency == "yearly":
        year, month = from_date.year + 1, from_date.month
    else:
        year, month = from_date.year + (from_date.month == 12), from_date.month % 12 + 1
    day = min(subscription.billing_day, monthrange(year, month)[1])
    return date(year, month, day)


@router.get("", response_model=list[RecurringExpenseOut])
def list_subscriptions(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(RecurringExpense).filter(
        RecurringExpense.user_id == current_user.id
    ).order_by(RecurringExpense.active.desc(), RecurringExpense.next_due_date.asc()).all()


@router.post("", response_model=RecurringExpenseOut, status_code=status.HTTP_201_CREATED)
def create_subscription(data: RecurringExpenseCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.next_due_date < data.start_date:
        raise HTTPException(status_code=400, detail="Next due date must be on or after start date")
    subscription = RecurringExpense(
        user_id=current_user.id,
        name=data.name.strip(),
        amount=round(data.amount, 2),
        category=data.category.strip(),
        frequency=data.frequency,
        start_date=data.start_date,
        next_due_date=data.next_due_date,
        billing_day=data.start_date.day,
        active=data.active,
    )
    db.add(subscription)
    db.commit()
    db.refresh(subscription)
    return subscription


@router.put("/{subscription_id}", response_model=RecurringExpenseOut)
def update_subscription(subscription_id: int, data: RecurringExpenseUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    subscription = db.query(RecurringExpense).filter(
        RecurringExpense.id == subscription_id,
        RecurringExpense.user_id == current_user.id,
    ).first()
    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        if isinstance(value, str) and key in {"name", "category"}:
            value = value.strip()
        if key == "amount" and value is not None:
            value = round(value, 2)
        setattr(subscription, key, value)
    if subscription.next_due_date < subscription.start_date:
        raise HTTPException(status_code=400, detail="Next due date must be on or after start date")
    if "start_date" in data.model_fields_set and "next_due_date" not in data.model_fields_set:
        subscription.billing_day = subscription.start_date.day
    db.commit()
    db.refresh(subscription)
    return subscription


@router.post("/{subscription_id}/pay", response_model=RecurringExpenseOut)
def pay_subscription(subscription_id: int, data: RecurringPaymentIn, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    subscription = db.query(RecurringExpense).filter(
        RecurringExpense.id == subscription_id,
        RecurringExpense.user_id == current_user.id,
        RecurringExpense.active.is_(True),
    ).with_for_update().first()
    if subscription is None:
        raise HTTPException(status_code=404, detail="Active subscription not found")
    if data.due_on != subscription.next_due_date:
        raise HTTPException(status_code=409, detail="This due date was already recorded. Refresh the subscription list.")

    db.add(Expense(
        user_id=current_user.id,
        type="expense",
        title=subscription.name,
        amount=subscription.amount,
        category=subscription.category,
        date=date.today(),
        notes=f"Subscription payment for {data.due_on.isoformat()}",
    ))
    subscription.last_paid_date = date.today()
    next_due = _advance_due_date(subscription, subscription.next_due_date)
    while next_due <= date.today():
        next_due = _advance_due_date(subscription, next_due)
    subscription.next_due_date = next_due
    db.commit()
    db.refresh(subscription)
    return subscription


@router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subscription(subscription_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    subscription = db.query(RecurringExpense).filter(
        RecurringExpense.id == subscription_id,
        RecurringExpense.user_id == current_user.id,
    ).first()
    if subscription is None:
        raise HTTPException(status_code=404, detail="Subscription not found")
    db.delete(subscription)
    db.commit()
