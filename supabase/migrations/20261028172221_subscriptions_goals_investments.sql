-- User-owned recurring expenses, savings goals, and manual investment records.

CREATE TABLE public.recurring_expenses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    category VARCHAR(50) NOT NULL DEFAULT 'Subscriptions',
    frequency VARCHAR(10) NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('weekly', 'monthly', 'yearly')),
    start_date DATE NOT NULL,
    next_due_date DATE NOT NULL,
    billing_day SMALLINT NOT NULL CHECK (billing_day BETWEEN 1 AND 31),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_paid_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (next_due_date >= start_date)
);

CREATE INDEX idx_recurring_expenses_user_due
    ON public.recurring_expenses(user_id, active, next_due_date);

CREATE TABLE public.financial_goals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    target_amount NUMERIC(12, 2) NOT NULL CHECK (target_amount > 0),
    current_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
    target_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_financial_goals_user_created
    ON public.financial_goals(user_id, created_at DESC);

CREATE TABLE public.investments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    asset_type VARCHAR(30) NOT NULL DEFAULT 'other'
        CHECK (asset_type IN ('stock', 'mutual_fund', 'fixed_deposit', 'crypto', 'gold', 'other')),
    invested_amount NUMERIC(12, 2) NOT NULL CHECK (invested_amount > 0),
    current_value NUMERIC(12, 2) NOT NULL CHECK (current_value >= 0),
    quantity NUMERIC(18, 6) CHECK (quantity IS NULL OR quantity > 0),
    purchase_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_investments_user_created
    ON public.investments(user_id, created_at DESC);

ALTER TABLE public.recurring_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.recurring_expenses, public.financial_goals, public.investments
    FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON SEQUENCE
    public.recurring_expenses_id_seq, public.financial_goals_id_seq, public.investments_id_seq
    FROM PUBLIC, anon, authenticated;
