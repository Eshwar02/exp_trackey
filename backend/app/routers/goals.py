from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import FinancialGoal, User
from ..schemas import FinancialGoalCreate, FinancialGoalUpdate, FinancialGoalOut

router = APIRouter(prefix="/api/goals", tags=["Goals"])


class GoalContribution(BaseModel):
    amount: float = Field(..., gt=0, le=1000000000)


@router.get("", response_model=list[FinancialGoalOut])
def list_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(FinancialGoal).filter(FinancialGoal.user_id == current_user.id).order_by(
        FinancialGoal.target_date.asc().nullslast(), FinancialGoal.created_at.desc()).all()


@router.post("", response_model=FinancialGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(data: FinancialGoalCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = FinancialGoal(
        user_id=current_user.id,
        name=data.name.strip(),
        target_amount=round(data.target_amount, 2),
        current_amount=round(data.current_amount, 2),
        target_date=data.target_date,
        notes=data.notes.strip() if data.notes else None,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.put("/{goal_id}", response_model=FinancialGoalOut)
def update_goal(goal_id: int, data: FinancialGoalUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(FinancialGoal).filter(FinancialGoal.id == goal_id, FinancialGoal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        if key == "name" and value is not None:
            value = value.strip()
        if key in {"target_amount", "current_amount"} and value is not None:
            value = round(value, 2)
        if key == "notes" and value is not None:
            value = value.strip() or None
        setattr(goal, key, value)
    db.commit()
    db.refresh(goal)
    return goal


@router.post("/{goal_id}/contributions", response_model=FinancialGoalOut)
def contribute_to_goal(goal_id: int, data: GoalContribution, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(FinancialGoal).filter(FinancialGoal.id == goal_id, FinancialGoal.user_id == current_user.id).with_for_update().first()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    goal.current_amount = round(float(goal.current_amount) + data.amount, 2)
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(goal_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(FinancialGoal).filter(FinancialGoal.id == goal_id, FinancialGoal.user_id == current_user.id).first()
    if goal is None:
        raise HTTPException(status_code=404, detail="Goal not found")
    db.delete(goal)
    db.commit()
