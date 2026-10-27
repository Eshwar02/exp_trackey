import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db, normalize_database_url

# Use in-memory SQLite for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db


@pytest.mark.parametrize("scheme", ["postgres://", "postgresql://", "postgresql+psycopg://"])
def test_postgres_urls_select_installed_psycopg2_driver(scheme):
    normalized = normalize_database_url(f"{scheme}user:pass@db.example.test:5432/postgres")
    assert normalized.startswith("postgresql+psycopg2://")


@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client():
    return TestClient(app)

def test_health_check(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_user_registration_and_login(client):
    # Register user 1
    reg_res = client.post("/api/auth/register", json={
        "username": "caveman1",
        "email": "caveman1@tribe.com",
        "password": "strongpassword123"
    })
    assert reg_res.status_code == 201
    data = reg_res.json()
    assert "access_token" in data
    assert data["user"]["username"] == "caveman1"

    # Duplicate username should fail
    dup_res = client.post("/api/auth/register", json={
        "username": "caveman1",
        "email": "diff@tribe.com",
        "password": "strongpassword123"
    })
    assert dup_res.status_code == 400

    # Login
    login_res = client.post("/api/auth/login", json={
        "username": "caveman1",
        "password": "strongpassword123"
    })
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()

    # Logout revokes the bearer token for subsequent API calls.
    token = login_res.json()["access_token"]
    auth_headers = {"Authorization": f"Bearer {token}"}
    assert client.post("/api/auth/logout", headers=auth_headers).status_code == 204
    assert client.get("/api/auth/me", headers=auth_headers).status_code == 401

    # Wrong password
    bad_login = client.post("/api/auth/login", json={
        "username": "caveman1",
        "password": "wrongpassword"
    })
    assert bad_login.status_code == 401

def test_expense_crud_and_user_isolation(client):
    # Register user 1
    u1_res = client.post("/api/auth/register", json={
        "username": "user1",
        "email": "user1@example.com",
        "password": "password123"
    })
    token1 = u1_res.json()["access_token"]
    headers1 = {"Authorization": f"Bearer {token1}"}

    # Register user 2
    u2_res = client.post("/api/auth/register", json={
        "username": "user2",
        "email": "user2@example.com",
        "password": "password123"
    })
    token2 = u2_res.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    # User 1 creates an expense
    create_res = client.post("/api/expenses", json={
        "title": "Mammoth Steak",
        "amount": 45.50,
        "category": "Food",
        "date": "2026-10-24",
        "notes": "Big lunch"
    }, headers=headers1)
    assert create_res.status_code == 201
    exp1_id = create_res.json()["id"]

    # User 1 lists expenses
    list_res = client.get("/api/expenses", headers=headers1)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1
    assert list_res.json()[0]["title"] == "Mammoth Steak"

    # User 2 lists expenses (should be empty - Isolation test!)
    u2_list = client.get("/api/expenses", headers=headers2)
    assert u2_list.status_code == 200
    assert len(u2_list.json()) == 0

    # User 2 attempts to delete User 1's expense (should 404)
    del_forbidden = client.delete(f"/api/expenses/{exp1_id}", headers=headers2)
    assert del_forbidden.status_code == 404

    # User 1 updates expense
    update_res = client.put(f"/api/expenses/{exp1_id}", json={
        "title": "Mammoth Ribeye",
        "amount": 55.00,
        "date": "2026-10-23"
    }, headers=headers1)
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Mammoth Ribeye"
    assert update_res.json()["amount"] == 55.00
    assert update_res.json()["date"] == "2026-10-23"

    # User 1 exports CSV
    csv_res = client.get("/api/expenses/export/csv", headers=headers1)
    assert csv_res.status_code == 200
    assert "Mammoth Ribeye" in csv_res.text
    assert "text/csv" in csv_res.headers["content-type"]

    # User 1 deletes expense
    del_res = client.delete(f"/api/expenses/{exp1_id}", headers=headers1)
    assert del_res.status_code == 204

    # Verify deleted
    assert len(client.get("/api/expenses", headers=headers1).json()) == 0

def test_analytics_endpoint(client):
    u_res = client.post("/api/auth/register", json={
        "username": "statuser",
        "email": "stats@example.com",
        "password": "password123"
    })
    headers = {"Authorization": f"Bearer {u_res.json()['access_token']}"}

    client.post("/api/expenses", json={
        "title": "Groceries",
        "amount": 100.0,
        "category": "Food",
        "date": "2026-10-01"
    }, headers=headers)

    client.post("/api/expenses", json={
        "title": "Subway",
        "amount": 50.0,
        "category": "Transportation",
        "date": "2026-10-05"
    }, headers=headers)

    res = client.get("/api/analytics", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_spent"] == 150.0
    assert data["total_count"] == 2
    assert data["top_category"] == "Food"
    assert len(data["categories"]) == 2
    assert len(data["monthly_trend"]) == 1
    assert data["monthly_trend"][0]["month"] == "2026-10"

def test_analytics_monthly_trend_includes_zero_spend_months(client):
    registered = client.post("/api/auth/register", json={
        "username": "trenduser", "email": "trend@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    for month, amount in (("2026-01", 10), ("2026-03", 30)):
        client.post("/api/expenses", json={
            "title": "Expense", "amount": amount, "category": "Other", "date": f"{month}-15"
        }, headers=headers)
    trend = client.get("/api/analytics", headers=headers).json()["monthly_trend"]
    assert trend == [
        {"month": "2026-01", "total": 10.0},
        {"month": "2026-02", "total": 0.0},
        {"month": "2026-03", "total": 30.0},
    ]

def test_monthly_budget_tracks_spending_and_is_user_scoped(client):
    first = client.post("/api/auth/register", json={
        "username": "budgetuser", "email": "budget@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {first.json()['access_token']}"}
    client.post("/api/expenses", json={
        "title": "Groceries", "amount": 35.25, "category": "Food", "date": "2026-10-12"
    }, headers=headers)

    result = client.put("/api/budgets/2026-10", json={"month": "2026-10", "amount": 100}, headers=headers)
    assert result.status_code == 200
    assert result.json()["spent"] == 35.25
    assert result.json()["remaining"] == 64.75
    assert result.json()["percentage"] == 35.3

    listed = client.get("/api/budgets", headers=headers)
    assert len(listed.json()) == 1

    other = client.post("/api/auth/register", json={
        "username": "otherbudget", "email": "otherbudget@example.com", "password": "password123"
    })
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get("/api/budgets", headers=other_headers).json() == []
    assert client.delete("/api/budgets/2026-10", headers=other_headers).status_code == 404
    over_budget = client.put("/api/budgets/2026-10", json={"month": "2026-10", "amount": 30}, headers=headers)
    assert over_budget.json()["remaining"] == -5.25
    assert over_budget.json()["percentage"] == 117.5
    assert client.delete("/api/budgets/2026-10", headers=headers).status_code == 204

def test_expense_filters_sorting_and_validation(client):
    registered = client.post("/api/auth/register", json={
        "username": "filteruser", "email": "filters@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    entries = [
        {"title": "Market", "amount": 40, "category": "Food", "date": "2026-10-02", "notes": "Fresh fruit"},
        {"title": "Bus pass", "amount": 15, "category": "Travel", "date": "2026-10-12", "notes": "Monthly pass"},
        {"title": "Dinner", "amount": 60, "category": "Food", "date": "2026-09-28", "notes": "Family meal"},
    ]
    for entry in entries:
        assert client.post("/api/expenses", json=entry, headers=headers).status_code == 201

    food = client.get("/api/expenses", params={"category": "Food"}, headers=headers).json()
    assert {item["title"] for item in food} == {"Market", "Dinner"}

    october_search = client.get("/api/expenses", params={
        "start_date": "2026-10-01", "end_date": "2026-10-31", "search": "pass"
    }, headers=headers).json()
    assert [item["title"] for item in october_search] == ["Bus pass"]

    amount_sorted = client.get("/api/expenses", params={
        "sort_by": "amount", "sort_order": "asc"
    }, headers=headers).json()
    assert [item["amount"] for item in amount_sorted] == [15, 40, 60]

    invalid_amount = client.post("/api/expenses", json={
        "title": "Invalid", "amount": 0, "category": "Food", "date": "2026-10-12"
    }, headers=headers)
    invalid_sort = client.get("/api/expenses", params={"sort_by": "owner"}, headers=headers)
    assert invalid_amount.status_code == 422
    assert invalid_sort.status_code == 422
