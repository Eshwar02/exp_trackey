from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import Investment, User
from ..schemas import InvestmentCreate, InvestmentUpdate, InvestmentOut

router = APIRouter(prefix="/api/investments", tags=["Investments"])


@router.get("", response_model=list[InvestmentOut])
def list_investments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Investment).filter(Investment.user_id == current_user.id).order_by(
        Investment.purchase_date.desc().nullslast(), Investment.created_at.desc()).all()


@router.post("", response_model=InvestmentOut, status_code=status.HTTP_201_CREATED)
def create_investment(data: InvestmentCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    investment = Investment(
        user_id=current_user.id,
        name=data.name.strip(),
        asset_type=data.asset_type,
        invested_amount=round(data.invested_amount, 2),
        current_value=round(data.current_value, 2),
        quantity=data.quantity,
        purchase_date=data.purchase_date,
        notes=data.notes.strip() if data.notes else None,
    )
    db.add(investment)
    db.commit()
    db.refresh(investment)
    return investment


@router.put("/{investment_id}", response_model=InvestmentOut)
def update_investment(investment_id: int, data: InvestmentUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    investment = db.query(Investment).filter(Investment.id == investment_id, Investment.user_id == current_user.id).first()
    if investment is None:
        raise HTTPException(status_code=404, detail="Investment not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        if key == "name" and value is not None:
            value = value.strip()
        if key in {"invested_amount", "current_value"} and value is not None:
            value = round(value, 2)
        if key == "notes" and value is not None:
            value = value.strip() or None
        setattr(investment, key, value)
    db.commit()
    db.refresh(investment)
    return investment


@router.delete("/{investment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_investment(investment_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    investment = db.query(Investment).filter(Investment.id == investment_id, Investment.user_id == current_user.id).first()
    if investment is None:
        raise HTTPException(status_code=404, detail="Investment not found")
    db.delete(investment)
    db.commit()
