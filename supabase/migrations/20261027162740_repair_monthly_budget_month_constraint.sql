-- Use a portable ASCII digit class for YYYY-MM budget keys.
ALTER TABLE public.monthly_budgets
    DROP CONSTRAINT IF EXISTS monthly_budgets_month_check;
ALTER TABLE public.monthly_budgets
    DROP CONSTRAINT IF EXISTS ck_monthly_budgets_month;
ALTER TABLE public.monthly_budgets
    ADD CONSTRAINT ck_monthly_budgets_month
    CHECK (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');
