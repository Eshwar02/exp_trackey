-- Unique personal IDs let members find one another without exposing email addresses.
ALTER TABLE public.users ADD COLUMN trip_user_id VARCHAR(28);

DO $$
DECLARE
    user_row RECORD;
    adjectives TEXT[] := ARRAY['breezy', 'cosmic', 'happy', 'jazzy', 'mango', 'peach', 'rocket', 'sunny', 'turbo', 'velvet'];
    animals TEXT[] := ARRAY['badger', 'falcon', 'gecko', 'otter', 'panda', 'rabbit', 'tiger', 'walrus', 'yak', 'zebra'];
    candidate TEXT;
BEGIN
    FOR user_row IN SELECT id FROM public.users WHERE trip_user_id IS NULL LOOP
        LOOP
            candidate := adjectives[1 + floor(random() * array_length(adjectives, 1))::int]
                || animals[1 + floor(random() * array_length(animals, 1))::int]
                || (100 + floor(random() * 900)::int)::text;
            EXIT WHEN NOT EXISTS (
                SELECT 1 FROM public.users WHERE lower(trip_user_id) = lower(candidate)
            );
        END LOOP;
        UPDATE public.users SET trip_user_id = candidate WHERE id = user_row.id;
    END LOOP;
END $$;

ALTER TABLE public.users ALTER COLUMN trip_user_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'users_trip_user_id_format_check'
          AND conrelid = 'public.users'::regclass
    ) THEN
        ALTER TABLE public.users ADD CONSTRAINT users_trip_user_id_format_check CHECK (
            length(trip_user_id) BETWEEN 10 AND 28
            AND trip_user_id ~ '^[a-z][a-z0-9]{9,27}$'
            AND length(trip_user_id) - length(regexp_replace(trip_user_id, '[0-9]', '', 'g')) BETWEEN 1 AND 3
        );
    END IF;
END $$;

CREATE UNIQUE INDEX uq_users_trip_user_id_ci ON public.users(lower(trip_user_id));

CREATE TABLE public.trips (
    id SERIAL PRIMARY KEY,
    owner_user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(120) NOT NULL,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_trips_owner_created ON public.trips(owner_user_id, created_at DESC);

CREATE TABLE public.trip_members (
    id SERIAL PRIMARY KEY,
    trip_id INTEGER NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    role VARCHAR(10) NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_trip_member_trip_user UNIQUE (trip_id, user_id)
);

CREATE INDEX idx_trip_members_user_trip ON public.trip_members(user_id, trip_id);

ALTER TABLE public.expenses
    ADD COLUMN trip_id INTEGER REFERENCES public.trips(id) ON DELETE SET NULL,
    ADD COLUMN created_by_user_id INTEGER REFERENCES public.users(id) ON DELETE SET NULL,
    ADD COLUMN location VARCHAR(120);

CREATE INDEX idx_expenses_trip_date ON public.expenses(trip_id, date DESC) WHERE trip_id IS NOT NULL;
CREATE INDEX idx_expenses_created_by ON public.expenses(created_by_user_id) WHERE created_by_user_id IS NOT NULL;

ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.trips, public.trip_members FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON SEQUENCE public.trips_id_seq, public.trip_members_id_seq FROM PUBLIC, anon, authenticated;
