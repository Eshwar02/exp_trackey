import pytest
from datetime import date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db, normalize_database_url
from app.config import settings
from app.routers import ai_analytics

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


def test_ai_analytics_requires_authentication_and_groq_configuration(client, monkeypatch):
    assert client.post("/api/analytics/chat", json={"message": "How much did I spend?"}).status_code == 401
    registered = client.post("/api/auth/register", json={
        "username": "aiconfig", "email": "aiconfig@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")
    response = client.post("/api/analytics/chat", json={"message": "How much did I spend?"}, headers=headers)
    assert response.status_code == 503
    assert "GROQ_API_KEY" in response.json()["detail"]


def test_ai_analytics_uses_all_finance_sections_and_isolates_users(client, monkeypatch):
    first = client.post("/api/auth/register", json={
        "username": "aiowner", "email": "aiowner@example.com", "password": "password123"
    })
    second = client.post("/api/auth/register", json={
        "username": "aiother", "email": "aiother@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {first.json()['access_token']}"}
    other_headers = {"Authorization": f"Bearer {second.json()['access_token']}"}
    client.post("/api/expenses", json={
        "title": "Personal groceries", "amount": 42.5, "category": "Food", "date": "2026-10-12", "notes": "Weekly shop"
    }, headers=headers)
    client.post("/api/expenses", json={
        "type": "income", "title": "Monthly salary", "amount": 2000, "category": "Salary", "date": "2026-10-01"
    }, headers=headers)
    client.post("/api/expenses", json={
        "title": "Secret other purchase", "amount": 999, "category": "Other", "date": "2026-10-12"
    }, headers=other_headers)
    client.put("/api/budgets/2026-10", json={"month": "2026-10", "category": "Food", "amount": 100}, headers=headers)
    client.post("/api/subscriptions", json={
        "name": "Music plan", "amount": 12, "category": "Subscriptions", "frequency": "monthly",
        "start_date": "2026-01-01", "next_due_date": "2026-11-01", "active": True
    }, headers=headers)
    client.post("/api/goals", json={
        "name": "Rainy day", "target_amount": 1000, "current_amount": 250, "notes": "Emergency fund"
    }, headers=headers)
    client.post("/api/investments", json={
        "name": "Index fund", "asset_type": "mutual_fund", "invested_amount": 300, "current_value": 325
    }, headers=headers)
    trip = client.post("/api/trips", json={"name": "Weekend away", "location": "Mysuru"}, headers=headers)
    assert trip.status_code == 201
    assert client.post(f"/api/trips/{trip.json()['id']}/members", json={
        "trip_user_id": second.json()["user"]["trip_user_id"]
    }, headers=headers).status_code == 201
    created_trip_expense = client.post(f"/api/trips/{trip.json()['id']}/expenses", json={
        "title": "Group meal", "amount": 25, "category": "Food", "date": "2026-10-15",
        "paid_by_user_id": second.json()["user"]["id"], "notes": "Shared dinner"
    }, headers=headers)
    assert created_trip_expense.status_code == 201
    trip_expenses = client.get(f"/api/trips/{trip.json()['id']}/expenses", headers=headers)
    assert trip_expenses.status_code == 200
    assert trip_expenses.json()[0]["paid_by_name"] == "aiother"

    captured = {}
    monkeypatch.setattr(settings, "GROQ_API_KEY", "test-groq-key")
    def fake_groq(messages):
        captured["messages"] = messages
        return "You spent ₹42.50 on groceries."
    monkeypatch.setattr(ai_analytics, "call_groq", fake_groq)

    response = client.post("/api/analytics/chat", json={
        "message": "Summarize my finances.",
        "history": [{"role": "user", "content": "What about my goals?"}],
    }, headers=headers)
    assert response.status_code == 200
    assert response.json()["reply"] == "You spent ₹42.50 on groceries."
    system_context = captured["messages"][0]["content"]
    for expected in ("Personal groceries", "Weekly shop", "Monthly salary", "Food", "Music plan", "Rainy day", "Index fund", "Weekend away", "Mysuru", "Group meal", "Shared dinner"):
        assert expected in system_context
    assert "Secret other purchase" not in system_context
    assert "aiother@example.com" not in system_context
    assert "specific, low-friction ideas" in system_context
    import json
    snapshot = json.loads(system_context.split("USER FINANCIAL SNAPSHOT (JSON):\n", 1)[1])
    assert snapshot["personal_all_time_totals"] == {"income": 2000.0, "expense": 42.5}
    assert snapshot["trips"][0]["expense_total"] == 25.0
    assert captured["messages"][-2] == {"role": "user", "content": "What about my goals?"}
    assert captured["messages"][-1] == {"role": "user", "content": "Summarize my finances."}


def test_ai_analytics_validates_message_length(client):
    registered = client.post("/api/auth/register", json={
        "username": "ailength", "email": "ailength@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    response = client.post("/api/analytics/chat", json={"message": "x" * 2001}, headers=headers)
    assert response.status_code == 422


def test_groq_client_uses_chat_completions_with_backend_key(monkeypatch):
    captured = {}
    class FakeResponse:
        status_code = 200
        def raise_for_status(self):
            return None
        def json(self):
            return {"choices": [{"message": {"content": "A test answer."}}]}

    class FakeClient:
        def __init__(self, **kwargs):
            captured["timeout"] = kwargs["timeout"]
        def __enter__(self):
            return self
        def __exit__(self, *args):
            return False
        def post(self, url, headers, json):
            captured.update(url=url, headers=headers, payload=json)
            return FakeResponse()

    monkeypatch.setattr(settings, "GROQ_API_KEY", "server-only-key")
    monkeypatch.setattr(settings, "GROQ_MODEL", "openai/gpt-oss-20b")
    monkeypatch.setattr(ai_analytics.httpx, "Client", FakeClient)
    reply = ai_analytics.call_groq([{"role": "user", "content": "Hello"}])

    assert reply == "A test answer."
    assert captured["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert captured["headers"]["Authorization"] == "Bearer server-only-key"
    assert captured["payload"]["model"] == "openai/gpt-oss-20b"
    assert captured["payload"]["messages"] == [{"role": "user", "content": "Hello"}]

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
    today = date.today()
    first_day = today.replace(day=1).isoformat()
    current_day = today.isoformat()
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
        "date": first_day
    }, headers=headers)

    client.post("/api/expenses", json={
        "title": "Subway",
        "amount": 50.0,
        "category": "Transportation",
        "date": current_day
    }, headers=headers)

    res = client.get("/api/analytics", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_spent"] == 150.0
    assert data["total_count"] == 2
    assert data["top_category"] == "Food"
    assert len(data["categories"]) == 2
    assert len(data["monthly_trend"]) == 12
    current_month = next(row for row in data["monthly_trend"] if row["month"] == today.strftime("%b"))
    assert current_month["total"] == 150.0

def test_analytics_monthly_trend_includes_zero_spend_months(client):
    current_year = date.today().year
    registered = client.post("/api/auth/register", json={
        "username": "trenduser", "email": "trend@example.com", "password": "password123"
    })
    headers = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    for month, amount in ((f"{current_year}-01", 10), (f"{current_year}-03", 30)):
        client.post("/api/expenses", json={
            "title": "Expense", "amount": amount, "category": "Other", "date": f"{month}-15"
        }, headers=headers)
    trend = client.get("/api/analytics", headers=headers).json()["monthly_trend"]
    assert len(trend) == 12
    assert trend[0]["month"] == "Jan" and trend[0]["total"] == 10.0
    assert trend[1]["month"] == "Feb" and trend[1]["total"] == 0.0
    assert trend[2]["month"] == "Mar" and trend[2]["total"] == 30.0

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
