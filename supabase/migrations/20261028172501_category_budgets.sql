-- Allow one overall budget and additional monthly limits per expense category.

ALTER TABLE public.monthly_budgets
    ADD COLUMN IF NOT EXISTS category VARCHAR(50) NOT NULL DEFAULT 'All categories';

ALTER TABLE public.monthly_budgets
    DROP CONSTRAINT IF EXISTS uq_monthly_budget_user_month;

CREATE UNIQUE INDEX IF NOT EXISTS uq_monthly_budget_user_month_category
    ON public.monthly_budgets(user_id, month, category);
