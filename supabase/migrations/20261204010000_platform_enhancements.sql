-- Platform enhancements (Dec 2026): reminders, feedback, payments, language,
-- admin two-step sign-in, admin activity log, private backups bucket.
-- Additive only; safe to run more than once.

-- Appointments: language, reminders, feedback, payment tracking
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS language          TEXT DEFAULT 'en';
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS reminder_sent_at  TIMESTAMPTZ;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS feedback_token    TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS feedback_sent_at  TIMESTAMPTZ;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS feedback_rating   INT CHECK (feedback_rating BETWEEN 1 AND 5);
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS feedback_comment  TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS feedback_at       TIMESTAMPTZ;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_status    TEXT DEFAULT 'UNPAID'; -- UNPAID | PENDING | PAID | WAIVED | REFUNDED
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_amount    INT;                   -- XAF
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_method    TEXT;                  -- MTN_MOMO | ORANGE_MONEY | CASH | OTHER
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_reference TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS paid_at           TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS appointments_date_time_idx ON appointments (appointment_date, appointment_time);
CREATE INDEX IF NOT EXISTS appointments_status_idx    ON appointments (status);

-- Testimonials submitted by patients wait for moderation
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS source         TEXT DEFAULT 'admin'; -- admin | patient_feedback
ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS appointment_ref TEXT;

-- Admin two-step sign-in (TOTP authenticator app)
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_secret  TEXT;
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN DEFAULT false;

-- Admin activity log (server-only: RLS on, no policies)
CREATE TABLE IF NOT EXISTS admin_audit (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  admin_id    TEXT,
  admin_email TEXT,
  action      TEXT NOT NULL,       -- create | update | delete | login | login_failed | settings | 2fa_enabled | ...
  entity      TEXT,                -- table or area
  entity_id   TEXT,
  summary     TEXT,
  ip          TEXT
);
CREATE INDEX IF NOT EXISTS admin_audit_created_at_idx ON admin_audit (created_at DESC);
ALTER TABLE admin_audit ENABLE ROW LEVEL SECURITY;

-- Private bucket for the automatic daily backups
INSERT INTO storage.buckets (id, name, public)
VALUES ('hope-clinic-backups', 'hope-clinic-backups', false)
ON CONFLICT (id) DO UPDATE SET public = false;
