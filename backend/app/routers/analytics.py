from collections import defaultdict
from datetime import date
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

    total_spent = sum(e.amount for e in expenses)
    total_count = len(expenses)

    # Category breakdown
    category_totals = defaultdict(float)
    category_counts = defaultdict(int)
    for e in expenses:
        category_totals[e.category] += e.amount
        category_counts[e.category] += 1

    categories_list = []
    top_cat = None
    max_cat_amount = -1.0

    for cat, cat_sum in category_totals.items():
        if cat_sum > max_cat_amount:
            max_cat_amount = cat_sum
            top_cat = cat
        pct = (cat_sum / total_spent * 100) if total_spent > 0 else 0
        categories_list.append(CategorySummary(
            category=cat,
            total=round(cat_sum, 2),
            percentage=round(pct, 1),
            count=category_counts[cat]
        ))

    # Sort categories by highest amount
    categories_list.sort(key=lambda x: x.total, reverse=True)

    # Monthly Trend
    monthly_totals = defaultdict(float)
    for e in expenses:
        month_key = e.date.strftime("%Y-%m")
        monthly_totals[month_key] += e.amount

    # Sorted by month key
    monthly_trend = [
        MonthlySummary(month=k, total=round(v, 2))
        for k, v in sorted(monthly_totals.items())
    ]

    # Calculate average per active day
    unique_dates = {e.date for e in expenses}
    avg_per_day = round(total_spent / len(unique_dates), 2) if unique_dates else 0.0

    return AnalyticsResponse(
        total_spent=round(total_spent, 2),
        total_count=total_count,
        avg_per_day=avg_per_day,
        top_category=top_cat,
        categories=categories_list,
        monthly_trend=monthly_trend
    )
