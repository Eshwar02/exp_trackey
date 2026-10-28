from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Expense, MonthlyBudget, User
from ..schemas import BudgetIn, BudgetOut

router = APIRouter(prefix="/api/budgets", tags=["Budgets"])


def _budget_data(budget: MonthlyBudget, db: Session) -> dict:
    year, month = (int(part) for part in budget.month.split("-"))
    spent = db.query(func.coalesce(func.sum(Expense.amount), 0)).filter(
        Expense.user_id == budget.user_id,
        Expense.type == "expense",
        Expense.date >= date(year, month, 1),
        Expense.date < date(year + (month == 12), month % 12 + 1, 1),
    )
    if budget.category != "All categories":
        spent = spent.filter(Expense.category == budget.category)
    spent = spent.scalar()
    spent = round(float(spent or 0), 2)
    amount = round(float(budget.amount), 2)
    percentage = float(Decimal(str(spent / amount * 100)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)) if amount else 0
    return {"id": budget.id, "month": budget.month, "category": budget.category, "amount": amount, "spent": spent,
            "remaining": round(amount - spent, 2),
            "percentage": percentage}


@router.get("", response_model=list[BudgetOut])
def list_budgets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budgets = db.query(MonthlyBudget).filter(MonthlyBudget.user_id == current_user.id).order_by(
        MonthlyBudget.month.desc()).all()
    return [_budget_data(budget, db) for budget in budgets]


@router.put("/{month}", response_model=BudgetOut)
def set_budget(month: str, budget_in: BudgetIn, current_user: User = Depends(get_current_user),
               db: Session = Depends(get_db)):
    if month != budget_in.month:
        raise HTTPException(status_code=400, detail="Path month must match request month")
    category = budget_in.category.strip()
    budget = db.query(MonthlyBudget).filter(
        MonthlyBudget.user_id == current_user.id,
        MonthlyBudget.month == month,
        MonthlyBudget.category == category,
    ).first()
    if budget is None:
        budget = MonthlyBudget(user_id=current_user.id, month=month, category=category, amount=budget_in.amount)
        db.add(budget)
    else:
        budget.amount = budget_in.amount
    db.commit()
    db.refresh(budget)
    return _budget_data(budget, db)


@router.delete("/{month}", status_code=status.HTTP_204_NO_CONTENT)
def delete_budget(month: str, category: str = Query("All categories", min_length=1, max_length=50), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budget = db.query(MonthlyBudget).filter(
        MonthlyBudget.user_id == current_user.id,
        MonthlyBudget.month == month,
        MonthlyBudget.category == category,
    ).first()
    if budget is None:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.delete(budget)
    db.commit()
