from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import Expense, Trip, TripMember, User
from ..schemas import ExpenseOut, TripCreate, TripDetailOut, TripExpenseCreate, TripExpenseOut, TripMemberAdd, TripMemberOut, TripMemberSearchOut, TripOut

router = APIRouter(prefix="/api/trips", tags=["Trip expenses"])


def _trip_expense_out(expense: Expense) -> dict:
    values = ExpenseOut.model_validate(expense).model_dump()
    values["paid_by_name"] = expense.owner.given_name
    return TripExpenseOut.model_validate(values).model_dump()


def _member_or_404(db: Session, trip_id: int, user_id: int) -> TripMember:
    member = db.query(TripMember).filter(TripMember.trip_id == trip_id, TripMember.user_id == user_id).first()
    if member is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    return member


def _summary(db: Session, trip: Trip) -> dict:
    member_count = db.query(func.count(TripMember.id)).filter(TripMember.trip_id == trip.id).scalar() or 0
    spent = db.query(func.coalesce(func.sum(Expense.amount), 0)).filter(
        Expense.trip_id == trip.id, Expense.type == "expense"
    ).scalar()
    return {
        "id": trip.id,
        "name": trip.name,
        "location": trip.location,
        "owner_user_id": trip.owner_user_id,
        "start_date": trip.start_date,
        "end_date": trip.end_date,
        "member_count": member_count,
        "total_spent": round(float(spent or 0), 2),
    }


def _trip_for_member(db: Session, trip_id: int, user_id: int) -> Trip:
    _member_or_404(db, trip_id, user_id)
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    return trip


@router.get("", response_model=list[TripOut])
def list_trips(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trips = db.query(Trip).join(TripMember, TripMember.trip_id == Trip.id).filter(
        TripMember.user_id == current_user.id
    ).order_by(Trip.created_at.desc()).all()
    return [_summary(db, trip) for trip in trips]


@router.post("", response_model=TripOut, status_code=status.HTTP_201_CREATED)
def create_trip(data: TripCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise HTTPException(status_code=400, detail="Trip end date must be on or after start date")
    trip = Trip(
        owner_user_id=current_user.id,
        name=data.name.strip(),
        location=data.location.strip(),
        start_date=data.start_date,
        end_date=data.end_date,
    )
    db.add(trip)
    db.flush()
    db.add(TripMember(trip_id=trip.id, user_id=current_user.id, role="owner"))
    db.commit()
    db.refresh(trip)
    return _summary(db, trip)


@router.get("/{trip_id}", response_model=TripDetailOut)
def get_trip(trip_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trip = _trip_for_member(db, trip_id, current_user.id)
    members = db.query(TripMember, User).join(User, User.id == TripMember.user_id).filter(
        TripMember.trip_id == trip_id
    ).order_by(TripMember.joined_at.asc()).all()
    return {
        **_summary(db, trip),
        "members": [{"user_id": membership.user_id, "username": user.username,
                     "given_name": user.given_name, "trip_user_id": user.trip_user_id,
                     "role": membership.role, "joined_at": membership.joined_at}
                    for membership, user in members],
    }


@router.get("/{trip_id}/members/search", response_model=TripMemberSearchOut)
def search_trip_member(trip_id: int, trip_user_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _trip_for_member(db, trip_id, current_user.id)
    member = db.query(User).filter(func.lower(User.trip_user_id) == trip_user_id.strip().lower()).first()
    if member is None:
        raise HTTPException(status_code=404, detail="No Trackey member found with that ID")
    return {"user_id": member.id, "username": member.username, "given_name": member.given_name,
            "trip_user_id": member.trip_user_id}


@router.post("/{trip_id}/members", response_model=TripMemberOut, status_code=status.HTTP_201_CREATED)
def add_trip_member(trip_id: int, data: TripMemberAdd, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _trip_for_member(db, trip_id, current_user.id)
    member_user = db.query(User).filter(func.lower(User.trip_user_id) == data.trip_user_id.strip().lower()).first()
    if member_user is None:
        raise HTTPException(status_code=404, detail="No Trackey member found with that ID")
    if db.query(TripMember.id).filter(TripMember.trip_id == trip_id, TripMember.user_id == member_user.id).first():
        raise HTTPException(status_code=409, detail="That person is already in this trip")
    membership = TripMember(trip_id=trip_id, user_id=member_user.id, role="member")
    db.add(membership)
    db.commit()
    db.refresh(membership)
    return {"user_id": member_user.id, "username": member_user.username, "given_name": member_user.given_name,
            "trip_user_id": member_user.trip_user_id, "role": membership.role, "joined_at": membership.joined_at}


@router.delete("/{trip_id}/members/{member_user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_trip_member(trip_id: int, member_user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trip = _trip_for_member(db, trip_id, current_user.id)
    membership = db.query(TripMember).filter(
        TripMember.trip_id == trip_id, TripMember.user_id == member_user_id
    ).first()
    if membership is None:
        raise HTTPException(status_code=404, detail="Trip member not found")
    if member_user_id != current_user.id and trip.owner_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only trip owner can remove another member")
    if member_user_id == trip.owner_user_id:
        raise HTTPException(status_code=400, detail="Trip owner cannot leave. Delete the trip instead.")
    db.delete(membership)
    db.commit()


@router.get("/{trip_id}/expenses", response_model=list[TripExpenseOut])
def list_trip_expenses(trip_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    _trip_for_member(db, trip_id, current_user.id)
    expenses = db.query(Expense).options(joinedload(Expense.owner)).filter(
        Expense.trip_id == trip_id, Expense.type == "expense"
    ).order_by(Expense.date.desc(), Expense.id.desc()).all()
    return [_trip_expense_out(expense) for expense in expenses]


@router.post("/{trip_id}/expenses", response_model=TripExpenseOut, status_code=status.HTTP_201_CREATED)
def create_trip_expense(trip_id: int, data: TripExpenseCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trip = _trip_for_member(db, trip_id, current_user.id)
    payer_id = data.paid_by_user_id or current_user.id
    payer_member = db.query(TripMember.id).filter(TripMember.trip_id == trip_id, TripMember.user_id == payer_id).first()
    if payer_member is None:
        raise HTTPException(status_code=400, detail="Payer must be a member of this trip")
    expense = Expense(
        user_id=payer_id,
        created_by_user_id=current_user.id,
        trip_id=trip.id,
        location=(data.location or trip.location).strip(),
        type="expense",
        title=data.title.strip(),
        amount=round(data.amount, 2),
        category=data.category.strip(),
        date=data.date,
        notes=data.notes.strip() if data.notes else None,
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    db.refresh(current_user)
    expense = db.query(Expense).options(joinedload(Expense.owner)).filter(Expense.id == expense.id).first()
    return _trip_expense_out(expense)


@router.delete("/{trip_id}/expenses/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip_expense(trip_id: int, expense_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trip = _trip_for_member(db, trip_id, current_user.id)
    expense = db.query(Expense).filter(Expense.trip_id == trip_id, Expense.id == expense_id).first()
    if expense is None:
        raise HTTPException(status_code=404, detail="Trip expense not found")
    if expense.created_by_user_id != current_user.id and trip.owner_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the recorder or trip owner can delete this expense")
    db.delete(expense)
    db.commit()


@router.delete("/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(trip_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    trip = _trip_for_member(db, trip_id, current_user.id)
    if trip.owner_user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only trip owner can delete this trip")
    db.delete(trip)
    db.commit()
