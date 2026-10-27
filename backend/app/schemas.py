from datetime import date as DateType, datetime
from typing import Optional, List, Dict
from pydantic import BaseModel, Field, ConfigDict

# User Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., min_length=5, max_length=120, pattern=r"^[\w\.\+\-]+@[a-zA-Z0-9\.\-]+\.[a-zA-Z]{2,}$")


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=100)

class UserLogin(BaseModel):
    username: str
    password: str

class UserOut(UserBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class TokenData(BaseModel):
    user_id: Optional[int] = None
    username: Optional[str] = None

# Expense Schemas
class ExpenseBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0)
    category: str = Field(..., min_length=1, max_length=50)
    date: DateType
    notes: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[float] = Field(None, gt=0)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    date: Optional[DateType] = None
    notes: Optional[str] = None

class ExpenseOut(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# Analytics Schemas
class CategorySummary(BaseModel):
    category: str
    total: float
    percentage: float
    count: int

class MonthlySummary(BaseModel):
    month: str  # YYYY-MM
    total: float

class AnalyticsResponse(BaseModel):
    total_spent: float
    total_count: int
    avg_per_day: float
    top_category: Optional[str]
    categories: List[CategorySummary]
    monthly_trend: List[MonthlySummary]


class BudgetIn(BaseModel):
    month: str = Field(..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    amount: float = Field(..., gt=0, le=1000000000)


class BudgetOut(BudgetIn):
    id: int
    spent: float
    remaining: float
    percentage: float

    model_config = ConfigDict(from_attributes=True)
