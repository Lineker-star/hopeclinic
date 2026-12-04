-- Delivery log for transactional email (Resend). Written by the server with the
-- secret key; RLS is on with no policies, so the publishable key can't read it.
CREATE TABLE IF NOT EXISTS email_log (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  kind         TEXT,
  subject      TEXT,
  recipients   TEXT,
  sender       TEXT,
  ok           BOOLEAN NOT NULL,
  status       INT,
  provider_id  TEXT,
  error        TEXT
);
CREATE INDEX IF NOT EXISTS email_log_created_at_idx ON email_log (created_at DESC);
ALTER TABLE email_log ENABLE ROW LEVEL SECURITY;
