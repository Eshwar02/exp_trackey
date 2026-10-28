from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import engine, Base
from .routers import auth, expenses, analytics, ai_analytics, budgets, subscriptions, goals, investments, trips

# Keep local development convenient. Production schema changes are deployed
# through reviewed Supabase migrations rather than implicit startup DDL.
if settings.ENVIRONMENT.lower() != "production":
    Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Personal Expense Tracker API",
    description="Full-stack Expense Tracker Backend built with FastAPI, SQLAlchemy & JWT Auth",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if settings.CORS_ORIGINS != ["*"] else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app|http://localhost:\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(expenses.router)
app.include_router(analytics.router)
app.include_router(ai_analytics.router)
app.include_router(budgets.router)
app.include_router(subscriptions.router)
app.include_router(goals.router)
app.include_router(investments.router)
app.include_router(trips.router)

@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": "Personal Expense Tracker API"}
