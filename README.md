# Trackey — Personal Expense Tracker Web App

A modern, full-stack Personal Expense Tracker built following the specification in `Python - Personal Expense Tracker Web App.pdf`. Built with **FastAPI (Python)**, **React**, **Tailwind CSS**, and **Chart.js**.

---

## 🚀 Features

- 🔐 **Authentication & Security:**
  - Token-based JWT Authentication.
  - Password hashing with Bcrypt.
  - Strict user data isolation (users only access their own records).

- 💳 **Expense Management (INR):** All expense and budget amounts use Indian rupees (₹).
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
- 🎯 **Monthly Budgets:** Set a month-specific spending limit and track spend, remaining balance, and over-budget status.

- 📥 **Bonus Features:** One-click CSV export (`/api/expenses/export/csv`), backend Docker image, and a pytest suite.

---

## 🛠️ Tech Stack

- **Backend:** Python 3, FastAPI, SQLAlchemy ORM, Supabase PostgreSQL (SQLite for local development), Pydantic v2, PyJWT, Bcrypt, Pytest.
- **Frontend:** React 18, Vite, Tailwind CSS, Chart.js & react-chartjs-2, Lucide icons, Axios.

---

## 🗄️ Supabase PostgreSQL Setup

1. **Apply Database Schema:**
   - Use the migration files in `supabase/migrations/` in filename order. They create the core tables, monthly budgets, persistent JWT revocations, and restrict direct access through publishable keys.
   - For an existing project, apply [`supabase/migrations/20261027141529_complete_supabase_integration.sql`](supabase/migrations/20261027141529_complete_supabase_integration.sql) followed by [`supabase/migrations/20261027162740_repair_monthly_budget_month_constraint.sql`](supabase/migrations/20261027162740_repair_monthly_budget_month_constraint.sql). Both preserve existing user data.

2. **Configure the backend:** Set `DATABASE_URL` to the PostgreSQL connection string shown under **Supabase Dashboard → Connect**. Keep it in the backend environment only. For a deployed backend, set `ENVIRONMENT=production`; startup then refuses to fall back to SQLite and expects migrations to have already run.

## 🚀 Deployment

### Backend on Render

1. Create a Render **Web Service** from this repository and select `render.yaml` (or configure it manually).
2. Set `DATABASE_URL` to your Supabase PostgreSQL connection string. Use the Supabase pooler URL when the host cannot reach the direct database port. Keep the URL private and configure it only in Render's backend environment.
3. Set `SECRET_KEY` to a long random secret. Never use the development fallback in production.
4. Set `GROQ_API_KEY` in the backend environment to enable the AI finance assistant. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`.
5. Deploy and confirm `https://<backend-host>/api/health` returns `{"status":"ok",...}`.

The assistant sends the signed-in user's financial snapshot and prompt to Groq when they ask a question. It includes all-time daily, monthly, and category totals, up to 250 recent transaction details, and budget, subscription, goal, investment, and joined trip data. Trackey does not persist chat history. Keep the Groq API key on the backend only.

### Frontend on Vercel

1. Import the repository and set the Vercel **Root Directory** to `frontend`.
2. Set `VITE_API_URL` to the backend origin, with no `/api` suffix (for example `https://<backend-host>`).
3. Deploy and test registration, login, expense CRUD, CSV export, and budget updates against the deployed API.

### Backend with Docker

Build from the backend directory with `docker build -t trackey-api .` and run with `DATABASE_URL`, `SECRET_KEY`, and `PORT` configured. For persistent production data, use PostgreSQL rather than the container filesystem.

The repository contains deployment configuration; a live deployment still requires connecting the user's Render, Supabase, and Vercel accounts and setting their secrets.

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
Tests cover authentication, user isolation, CRUD operations, analytics aggregations, CSV exports, and monthly budget tracking.

## 💰 Monthly Budgets

All API and dashboard amounts use INR. CSV exports label amounts as INR.

- `GET /api/budgets` lists the authenticated user's budgets with current expense totals.
- `PUT /api/budgets/YYYY-MM` creates or updates a month budget. Body: `{"month":"YYYY-MM","amount":1200}`.
- `DELETE /api/budgets/YYYY-MM` removes that user's month budget.
- The dashboard shows progress, remaining amount, and when spending exceeds the budget.
