-- Private email where a doctor receives booking notifications (never shown on the site).
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS notify_email text;

-- The browser (anon / authenticated) keeps read access to every doctor column except notify_email.
DO $$
DECLARE cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO cols
  FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'doctors' AND column_name <> 'notify_email';
  EXECUTE 'REVOKE SELECT ON public.doctors FROM anon, authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.doctors TO anon, authenticated', cols);
END $$;
