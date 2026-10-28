-- Add profile given names and distinguish income from expense transactions.

ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS given_name VARCHAR(80);

UPDATE public.users
SET given_name = COALESCE(NULLIF(split_part(trim(username), ' ', 1), ''), 'User')
WHERE given_name IS NULL OR trim(given_name) = '';

ALTER TABLE public.users
    ALTER COLUMN given_name SET NOT NULL;

ALTER TABLE public.expenses
    ADD COLUMN IF NOT EXISTS type VARCHAR(10) NOT NULL DEFAULT 'expense';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'expenses_type_check'
          AND conrelid = 'public.expenses'::regclass
    ) THEN
        ALTER TABLE public.expenses
            ADD CONSTRAINT expenses_type_check CHECK (type IN ('expense', 'income'));
    END IF;
END $$;
