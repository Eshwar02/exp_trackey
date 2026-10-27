from collections import defaultdict
from datetime import date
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
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Expense).filter(Expense.user_id == current_user.id)
    if start_date:
        query = query.filter(Expense.date >= start_date)
    if end_date:
        query = query.filter(Expense.date <= end_date)

    expenses = query.order_by(Expense.date.asc()).all()

    total_spent = sum((Decimal(e.amount) for e in expenses), Decimal("0"))
    total_count = len(expenses)

    # Category breakdown
    category_totals = defaultdict(lambda: Decimal("0"))
    category_counts = defaultdict(int)
    for e in expenses:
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

    # Monthly Trend
    monthly_totals = defaultdict(lambda: Decimal("0"))
    for e in expenses:
        month_key = e.date.strftime("%Y-%m")
        monthly_totals[month_key] += Decimal(e.amount)

    # Include zero-spend months between the first and last expense so the
    # trend chart represents a continuous timeline.
    monthly_trend = []
    if monthly_totals:
        first_year, first_month = map(int, min(monthly_totals).split("-"))
        last_year, last_month = map(int, max(monthly_totals).split("-"))
        year, month = first_year, first_month
        while (year, month) <= (last_year, last_month):
            key = f"{year:04d}-{month:02d}"
            total = monthly_totals.get(key, Decimal("0")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            monthly_trend.append(MonthlySummary(month=key, total=float(total)))
            year, month = (year + 1, 1) if month == 12 else (year, month + 1)

    # Calculate average per active day
    unique_dates = {e.date for e in expenses}
    avg_per_day = (
        float((total_spent / len(unique_dates)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
        if unique_dates else 0.0
    )

    return AnalyticsResponse(
        total_spent=float(total_spent.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)),
        total_count=total_count,
        avg_per_day=avg_per_day,
        top_category=top_cat,
        categories=categories_list,
        monthly_trend=monthly_trend
    )
