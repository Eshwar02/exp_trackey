-- Complete the live Supabase schema and keep application data behind the API.
-- The FastAPI service connects with its server-side PostgreSQL DATABASE_URL.

CREATE TABLE IF NOT EXISTS public.monthly_budgets (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    month       VARCHAR(7) NOT NULL CHECK (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
    amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    CONSTRAINT uq_monthly_budget_user_month UNIQUE (user_id, month)
);

CREATE INDEX IF NOT EXISTS idx_monthly_budgets_user_month
    ON public.monthly_budgets(user_id, month DESC);

CREATE TABLE IF NOT EXISTS public.revoked_tokens (
    jti         VARCHAR(36) PRIMARY KEY,
    expires_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at
    ON public.revoked_tokens(expires_at);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revoked_tokens ENABLE ROW LEVEL SECURITY;

-- The API uses its server-side PostgreSQL connection. Publishable-key clients
-- must not read or mutate users, expenses, budgets, revocations, or aggregates.
DROP POLICY IF EXISTS "backend_full_access_users" ON public.users;
DROP POLICY IF EXISTS "backend_full_access_expenses" ON public.expenses;
DROP POLICY IF EXISTS "backend_full_access_monthly_budgets" ON public.monthly_budgets;
DROP POLICY IF EXISTS "backend_full_access_revoked_tokens" ON public.revoked_tokens;

REVOKE ALL PRIVILEGES ON TABLE
    public.users,
    public.expenses,
    public.monthly_budgets,
    public.revoked_tokens
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES ON SEQUENCE
    public.users_id_seq,
    public.expenses_id_seq,
    public.monthly_budgets_id_seq
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE VIEW public.v_category_totals WITH (security_invoker = true) AS
SELECT e.user_id, u.username, e.category, COUNT(*) AS expense_count,
       ROUND(SUM(e.amount)::NUMERIC, 2) AS total_amount
FROM public.expenses e
JOIN public.users u ON u.id = e.user_id
GROUP BY e.user_id, u.username, e.category
ORDER BY e.user_id, total_amount DESC;

CREATE OR REPLACE VIEW public.v_monthly_trend WITH (security_invoker = true) AS
SELECT e.user_id, u.username, TO_CHAR(e.date, 'YYYY-MM') AS month,
       COUNT(*) AS expense_count, ROUND(SUM(e.amount)::NUMERIC, 2) AS total_amount
FROM public.expenses e
JOIN public.users u ON u.id = e.user_id
GROUP BY e.user_id, u.username, TO_CHAR(e.date, 'YYYY-MM')
ORDER BY e.user_id, month;

REVOKE ALL PRIVILEGES ON TABLE
    public.v_category_totals,
    public.v_monthly_trend
FROM PUBLIC, anon, authenticated;
