from datetime import date as DateType, datetime
import re
from typing import Optional, List, Dict
from pydantic import BaseModel, Field, ConfigDict, field_validator

# User Schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., min_length=5, max_length=120, pattern=r"^[\w\.\+\-]+@[a-zA-Z0-9\.\-]+\.[a-zA-Z]{2,}$")


class UserCreate(UserBase):
    given_name: Optional[str] = Field(None, min_length=1, max_length=80)
    password: str = Field(..., min_length=6, max_length=100)

class UserLogin(BaseModel):
    username: str
    password: str


class TripUserIdUpdate(BaseModel):
    trip_user_id: str = Field(..., min_length=10, max_length=28)

    @field_validator("trip_user_id")
    @classmethod
    def normalize_trip_user_id(cls, value: str) -> str:
        value = value.strip().lower()
        digits = sum(character.isdigit() for character in value)
        if not re.fullmatch(r"[a-z][a-z0-9]{9,27}", value) or not 1 <= digits <= 3:
            raise ValueError("ID needs 10–28 letters/numbers, starts with a letter, and has 1–3 numbers")
        return value

class UserOut(UserBase):
    given_name: str
    trip_user_id: str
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
    type: str = Field("expense", pattern="^(expense|income)$")
    title: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0)
    category: str = Field(..., min_length=1, max_length=50)
    date: DateType
    notes: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    pass

class ExpenseUpdate(BaseModel):
    type: Optional[str] = Field(None, pattern="^(expense|income)$")
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[float] = Field(None, gt=0)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    date: Optional[DateType] = None
    notes: Optional[str] = None

class ExpenseOut(ExpenseBase):
    id: int
    user_id: int
    created_at: datetime
    trip_id: Optional[int] = None
    trip_name: Optional[str] = None
    location: Optional[str] = None
    created_by_user_id: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class TripCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    location: str = Field(..., min_length=1, max_length=120)
    start_date: Optional[DateType] = None
    end_date: Optional[DateType] = None


class TripMemberAdd(BaseModel):
    trip_user_id: str = Field(..., min_length=10, max_length=28)


class TripMemberOut(BaseModel):
    user_id: int
    username: str
    given_name: str
    trip_user_id: str
    role: str
    joined_at: datetime


class TripMemberSearchOut(BaseModel):
    user_id: int
    username: str
    given_name: str
    trip_user_id: str


class TripOut(BaseModel):
    id: int
    name: str
    location: str
    owner_user_id: int
    start_date: Optional[DateType] = None
    end_date: Optional[DateType] = None
    member_count: int
    total_spent: float


class TripDetailOut(TripOut):
    members: List[TripMemberOut]


class TripExpenseCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0, le=1000000000)
    category: str = Field("Other", min_length=1, max_length=50)
    date: DateType
    location: Optional[str] = Field(None, max_length=120)
    paid_by_user_id: Optional[int] = None
    notes: Optional[str] = Field(None, max_length=2000)


class TripExpenseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[float] = Field(None, gt=0, le=1000000000)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    date: Optional[DateType] = None
    location: Optional[str] = Field(None, max_length=120)
    notes: Optional[str] = Field(None, max_length=2000)


class TripExpenseOut(ExpenseOut):
    paid_by_name: str

# Analytics Schemas
class CategorySummary(BaseModel):
    category: str
    total: float
    percentage: float
    count: int

class MonthlySummary(BaseModel):
    month: str  # YYYY-MM
    total: float
    income: float = 0

class AnalyticsResponse(BaseModel):
    total_spent: float
    total_income: float
    total_count: int
    avg_per_day: float
    top_category: Optional[str]
    categories: List[CategorySummary]
    monthly_trend: List[MonthlySummary]


class RecurringExpenseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0, le=1000000000)
    category: str = Field("Subscriptions", min_length=1, max_length=50)
    frequency: str = Field("monthly", pattern="^(weekly|monthly|yearly)$")
    start_date: DateType
    next_due_date: DateType
    active: bool = True


class RecurringExpenseCreate(RecurringExpenseBase):
    pass


class RecurringExpenseUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    amount: Optional[float] = Field(None, gt=0, le=1000000000)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    frequency: Optional[str] = Field(None, pattern="^(weekly|monthly|yearly)$")
    start_date: Optional[DateType] = None
    next_due_date: Optional[DateType] = None
    active: Optional[bool] = None


class RecurringExpenseOut(RecurringExpenseBase):
    id: int
    user_id: int
    last_paid_date: Optional[DateType] = None

    model_config = ConfigDict(from_attributes=True)


class RecurringPaymentIn(BaseModel):
    due_on: DateType


class FinancialGoalBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    target_amount: float = Field(..., gt=0, le=1000000000)
    current_amount: float = Field(0, ge=0, le=1000000000)
    target_date: Optional[DateType] = None
    notes: Optional[str] = Field(None, max_length=2000)


class FinancialGoalCreate(FinancialGoalBase):
    pass


class FinancialGoalUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    target_amount: Optional[float] = Field(None, gt=0, le=1000000000)
    current_amount: Optional[float] = Field(None, ge=0, le=1000000000)
    target_date: Optional[DateType] = None
    notes: Optional[str] = Field(None, max_length=2000)


class FinancialGoalOut(FinancialGoalBase):
    id: int
    user_id: int

    model_config = ConfigDict(from_attributes=True)


class InvestmentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    asset_type: str = Field("other", pattern="^(stock|mutual_fund|fixed_deposit|crypto|gold|other)$")
    invested_amount: float = Field(..., gt=0, le=1000000000)
    current_value: float = Field(..., ge=0, le=1000000000)
    quantity: Optional[float] = Field(None, gt=0, le=1000000000)
    purchase_date: Optional[DateType] = None
    notes: Optional[str] = Field(None, max_length=2000)


class InvestmentCreate(InvestmentBase):
    pass


class InvestmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    asset_type: Optional[str] = Field(None, pattern="^(stock|mutual_fund|fixed_deposit|crypto|gold|other)$")
    invested_amount: Optional[float] = Field(None, gt=0, le=1000000000)
    current_value: Optional[float] = Field(None, ge=0, le=1000000000)
    quantity: Optional[float] = Field(None, gt=0, le=1000000000)
    purchase_date: Optional[DateType] = None
    notes: Optional[str] = Field(None, max_length=2000)


class InvestmentOut(InvestmentBase):
    id: int
    user_id: int

    model_config = ConfigDict(from_attributes=True)


class BudgetIn(BaseModel):
    month: str = Field(..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    category: str = Field("All categories", min_length=1, max_length=50)
    amount: float = Field(..., gt=0, le=1000000000)


class BudgetOut(BudgetIn):
    id: int
    spent: float
    remaining: float
    percentage: float

    model_config = ConfigDict(from_attributes=True)
