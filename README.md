# Trackey — Personal Expense Tracker Web App

A modern, full-stack Personal Expense Tracker built following the specification in `Python - Personal Expense Tracker Web App.pdf`. Built with **FastAPI (Python)**, **React**, **Tailwind CSS**, and **Chart.js**.

---

## 🚀 Features

- 🔐 **Authentication & Security:**
  - Token-based JWT Authentication.
  - Password hashing with Bcrypt.
  - Strict user data isolation (users only access their own records).

- 💳 **Expense Management (CRUD):**
  - Add, view, edit, and delete expense entries.
  - Categorization (Food & Dining, Transport, Housing & Utilities, Entertainment, Healthcare, etc.).
  - Date picking and optional detailed notes.

- 🔍 **Filtering & Sorting:**
  - Real-time substring search by title or notes.
  - Filter by category.
  - Custom date range selection + quick presets (*All Time*, *This Month*, *Last 30 Days*).
  - Multi-column sorting (Date, Amount, Title).

- 📊 **Analytics & Interactive Charts:**
  - Metric summary cards (Total Spending, Top Category, Daily Average, Total Entries).
  - Monthly spending trend line chart using **Chart.js**.
  - Proportional category distribution doughnut chart using **Chart.js**.

- 📥 **Bonus Features (From PDF):**
  - One-click CSV export of transaction history (`/api/expenses/export/csv`).
  - Docker containerization ready (`Dockerfile`, `docker-compose.yml`).
  - Automated test suite with `pytest`.

---

## 🛠️ Tech Stack

- **Backend:** Python 3, FastAPI, SQLAlchemy ORM, SQLite (PostgreSQL compatible), Pydantic v2, PyJWT, Bcrypt, Pytest.
- **Frontend:** React 18, Vite, Tailwind CSS, Chart.js & react-chartjs-2, Lucide icons, Axios.

---

## 🗄️ Supabase PostgreSQL Setup

1. **Apply Database Schema:**
   - Go to your Supabase project dashboard (`dfekravhewzsnilspkiw`).
   - Open the **SQL Editor**.
   - Paste and run the contents of [`supabase/migrations/20261024_init.sql`](supabase/migrations/20261024_init.sql).

2. **Verify Database Connection:**
   ```bash
   export DATABASE_URL="postgresql://postgres.dfekravhewzsnilspkiw:[YOUR-DB-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres"
   backend/venv/bin/python scripts/test_supabase_connection.py
   ```

3. **Deploy with Supabase:**
   - Supply the `DATABASE_URL` environment variable in Render. The backend will automatically connect to Supabase PostgreSQL in production!

---

## 🏃 Quick Start

### 1. One-Command Launch:
```bash
./start.sh
```
- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API & Interactive Docs (Swagger): [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Manual Startup:

**Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm run dev
```

---

## 🧪 Running Automated Tests

Run the backend test suite:
```bash
PYTHONPATH=backend backend/venv/bin/pytest backend/tests/test_api.py -v
```
All tests verify authentication, user isolation, CRUD operations, analytics aggregations, and CSV exports.
