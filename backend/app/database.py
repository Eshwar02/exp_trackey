from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from .config import settings

def normalize_database_url(url: str) -> str:
    """Use the installed psycopg2 driver for all supported PostgreSQL URL forms."""
    prefixes = (
        ("postgresql+psycopg://", "postgresql+psycopg2://"),
        ("postgres://", "postgresql+psycopg2://"),
        ("postgresql://", "postgresql+psycopg2://"),
    )
    for old, new in prefixes:
        if url.startswith(old):
            return url.replace(old, new, 1)
    return url


db_url = normalize_database_url(settings.DATABASE_URL)

if settings.ENVIRONMENT.lower() == "production" and not db_url.startswith("postgresql"):
    raise RuntimeError("Production requires a PostgreSQL DATABASE_URL (for example, Supabase PostgreSQL).")

connect_args = {}
if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=5,
    pool_recycle=1800 if db_url.startswith("postgresql") else -1,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
