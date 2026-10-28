-- User IDs need a minimum length, but no arbitrary maximum length.
ALTER TABLE public.users
    ALTER COLUMN trip_user_id TYPE TEXT;

ALTER TABLE public.users
    DROP CONSTRAINT IF EXISTS users_trip_user_id_format_check;

ALTER TABLE public.users
    ADD CONSTRAINT users_trip_user_id_format_check CHECK (
        length(trip_user_id) >= 10
        AND trip_user_id ~ '^[a-z][a-z0-9]{9,}$'
        AND length(trip_user_id) - length(regexp_replace(trip_user_id, '[0-9]', '', 'g')) BETWEEN 1 AND 3
    );
