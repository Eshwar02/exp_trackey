-- Monthly user budgets. Safe to run on databases with existing Trackey data.
CREATE TABLE IF NOT EXISTS public.monthly_budgets (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    month       VARCHAR(7) NOT NULL CHECK (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    amount      NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    CONSTRAINT uq_monthly_budget_user_month UNIQUE (user_id, month)
);

CREATE INDEX IF NOT EXISTS idx_monthly_budgets_user_month
    ON public.monthly_budgets(user_id, month DESC);

ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "backend_full_access_monthly_budgets" ON public.monthly_budgets;
REVOKE ALL PRIVILEGES ON TABLE public.monthly_budgets FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON SEQUENCE public.monthly_budgets_id_seq FROM PUBLIC, anon, authenticated;
