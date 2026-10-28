from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from ..database import get_db
from ..models import User, Expense
from ..schemas import AnalyticsResponse, CategorySummary, MonthlySummary
from ..auth import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])

@router.get("", response_model=AnalyticsResponse)
def get_analytics(
    transaction_type: Optional[str] = Query(None, alias="type", pattern="^(expense|income)$"),
    period: str = Query("year", pattern="^(week|month|year)$"),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    today = date.today()
    using_period_window = start_date is None and end_date is None
    if using_period_window:
        if period == "week":
            start_date, end_date = today - timedelta(days=6), today
        elif period == "month":
            start_date = today.replace(day=1)
            end_date = today
        else:
            start_date, end_date = date(today.year, 1, 1), today

    query = db.query(Expense).filter(Expense.user_id == current_user.id)
    if transaction_type:
        query = query.filter(Expense.type == transaction_type)
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    expenses = query.order_by(Expense.date.asc()).all()

    total_spent = sum((Decimal(e.amount) for e in expenses if e.type == "expense"), Decimal("0"))
    total_income = sum((Decimal(e.amount) for e in expenses if e.type == "income"), Decimal("0"))
    total_count = len(expenses)

    # Category breakdown
    category_totals = defaultdict(lambda: Decimal("0"))
    category_counts = defaultdict(int)
    for e in expenses:
        if e.type != "expense":
            continue
        category_totals[e.category] += Decimal(e.amount)
        category_counts[e.category] += 1

    categories_list = []
    top_cat = None
    max_cat_amount = Decimal("-1")

    for cat, cat_sum in category_totals.items():
        if cat_sum > max_cat_amount:
            max_cat_amount = cat_sum
            top_cat = cat
        pct = (cat_sum / total_spent * 100) if total_spent > 0 else Decimal("0")
        categories_list.append(CategorySummary(
            category=cat,
            total=float(cat_sum.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
            percentage=float(pct.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)),
            count=category_counts[cat]
        ))

    # Sort categories by highest amount
    categories_list.sort(key=lambda x: x.total, reverse=True)

    # Period trend: daily buckets for week/month; monthly buckets for year.
    expense_buckets = defaultdict(lambda: Decimal("0"))
    income_buckets = defaultdict(lambda: Decimal("0"))
    for e in expenses:
        bucket_key = e.date.strftime("%Y-%m") if period == "year" else e.date.isoformat()
        if e.type == "income":
            income_buckets[bucket_key] += Decimal(e.amount)
        else:
            expense_buckets[bucket_key] += Decimal(e.amount)

    monthly_trend = []
    if using_period_window and period == "year" and start_date and end_date and start_date.year == end_date.year:
        buckets = [(f"{start_date.year:04d}-{month:02d}", date(start_date.year, month, 1).strftime("%b")) for month in range(1, 13)]
    elif start_date and end_date and (end_date - start_date).days <= 40:
        buckets = [(day.isoformat(), day.strftime("%a %-d")) for day in (start_date + timedelta(days=offset) for offset in range((end_date - start_date).days + 1))]
    else:
        buckets = [(key, key) for key in sorted(set(expense_buckets) | set(income_buckets))]
    for key, label in buckets:
        total = expense_buckets.get(key, Decimal("0")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        income = income_buckets.get(key, Decimal("0")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        monthly_trend.append(MonthlySummary(month=label, total=float(total), income=float(income)))

    # Calculate average per active day
    unique_dates = {e.date for e in expenses if e.type == "expense"}
    avg_per_day = (
        float((total_spent / len(unique_dates)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
        if unique_dates else 0.0
    )

    return AnalyticsResponse(
        total_spent=float(total_spent.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        total_income=float(total_income.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        total_count=total_count,
        avg_per_day=avg_per_day,
        top_category=top_cat,
        categories=categories_list,
        monthly_trend=monthly_trend
    )
