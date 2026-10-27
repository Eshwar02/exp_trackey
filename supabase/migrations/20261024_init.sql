-- ============================================================
-- Trackey — Personal Expense Tracker
-- Supabase / PostgreSQL Migration
-- Run this entire file in: Supabase Dashboard > SQL Editor
-- ============================================================

-- ─────────────────────────────────────────────
-- 0. CREATE TABLES WITHOUT DROPPING EXISTING USER DATA
-- ─────────────────────────────────────────────

-- ─────────────────────────────────────────────
-- 1. USERS TABLE
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
    id              SERIAL          PRIMARY KEY,
    username        VARCHAR(50)     UNIQUE NOT NULL,
    email           VARCHAR(120)    UNIQUE NOT NULL,
    hashed_password VARCHAR(255)    NOT NULL,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  public.users IS 'Registered application users';
COMMENT ON COLUMN public.users.hashed_password IS 'bcrypt hash — never store plain-text';

-- ─────────────────────────────────────────────
-- 2. EXPENSES TABLE
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.expenses (
    id          SERIAL          PRIMARY KEY,
    user_id     INTEGER         NOT NULL
                    REFERENCES public.users(id) ON DELETE CASCADE,
    title       VARCHAR(100)    NOT NULL,
    amount      NUMERIC(12, 2)  NOT NULL CHECK (amount > 0),
    category    VARCHAR(50)     NOT NULL,
    date        DATE            NOT NULL DEFAULT CURRENT_DATE,
    notes       TEXT,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE  public.expenses IS 'Individual expense records per user';
COMMENT ON COLUMN public.expenses.amount   IS 'Stored in base currency unit (e.g. USD). Always positive.';
COMMENT ON COLUMN public.expenses.category IS 'E.g. Food & Dining, Transportation, Healthcare …';

-- ─────────────────────────────────────────────
-- 3. PERFORMANCE INDEXES
-- ─────────────────────────────────────────────
-- Fast lookup of all expenses for a user (most common query)
CREATE INDEX IF NOT EXISTS idx_expenses_user_id
    ON public.expenses(user_id);

-- Filter by category
CREATE INDEX IF NOT EXISTS idx_expenses_category
    ON public.expenses(category);

-- Filter / sort by date
CREATE INDEX IF NOT EXISTS idx_expenses_date
    ON public.expenses(date DESC);

-- Combined: user + date (used by dashboard & analytics)
CREATE INDEX IF NOT EXISTS idx_expenses_user_date
    ON public.expenses(user_id, date DESC);

-- Combined: user + category (used by analytics grouping)
CREATE INDEX IF NOT EXISTS idx_expenses_user_category
    ON public.expenses(user_id, category);

-- ─────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY
-- Keeps tables locked by default. The FastAPI
-- backend connects via the service role key and
-- bypasses RLS, so we use permissive policies
-- that allow full access. If you later add
-- Supabase Auth (JWT) for direct client access,
-- tighten these policies.
-- ─────────────────────────────────────────────
ALTER TABLE public.users    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- The application accesses these tables through its server-side PostgreSQL
-- connection. Do not expose user data to publishable-key clients.
DROP POLICY IF EXISTS "backend_full_access_users" ON public.users;
DROP POLICY IF EXISTS "backend_full_access_expenses" ON public.expenses;
REVOKE ALL PRIVILEGES ON TABLE public.users, public.expenses FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON SEQUENCE public.users_id_seq, public.expenses_id_seq FROM PUBLIC, anon, authenticated;

-- ─────────────────────────────────────────────
-- 5. HELPER VIEWS  (optional, useful in Supabase Studio)
-- ─────────────────────────────────────────────

-- Per-user total spending by category
CREATE OR REPLACE VIEW public.v_category_totals WITH (security_invoker = true) AS
SELECT
    e.user_id,
    u.username,
    e.category,
    COUNT(*)                           AS expense_count,
    ROUND(SUM(e.amount)::NUMERIC, 2)   AS total_amount
FROM public.expenses e
JOIN public.users    u ON u.id = e.user_id
GROUP BY e.user_id, u.username, e.category
ORDER BY e.user_id, total_amount DESC;

-- Per-user monthly spending trend
CREATE OR REPLACE VIEW public.v_monthly_trend WITH (security_invoker = true) AS
SELECT
    e.user_id,
    u.username,
    TO_CHAR(e.date, 'YYYY-MM')         AS month,
    COUNT(*)                           AS expense_count,
    ROUND(SUM(e.amount)::NUMERIC, 2)   AS total_amount
FROM public.expenses e
JOIN public.users    u ON u.id = e.user_id
GROUP BY e.user_id, u.username, TO_CHAR(e.date, 'YYYY-MM')
ORDER BY e.user_id, month;

REVOKE ALL PRIVILEGES ON TABLE public.v_category_totals, public.v_monthly_trend FROM PUBLIC, anon, authenticated;

-- ─────────────────────────────────────────────
-- 6. VERIFY — run these SELECTs to confirm
-- ─────────────────────────────────────────────
SELECT table_name, table_type
FROM   information_schema.tables
WHERE  table_schema = 'public'
ORDER  BY table_name;

SELECT indexname, tablename
FROM   pg_indexes
WHERE  schemaname = 'public'
ORDER  BY tablename, indexname;
