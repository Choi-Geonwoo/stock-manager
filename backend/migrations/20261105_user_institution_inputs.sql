-- Input years are derived from base_date; user-specific ownership is no longer stored.
ALTER TABLE public.userinstitutioninputs
    DROP COLUMN IF EXISTS user_id,
    DROP COLUMN IF EXISTS reg_year;
