import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db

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
        "amount": 55.00
    }, headers=headers1)
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Mammoth Ribeye"
    assert update_res.json()["amount"] == 55.00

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
