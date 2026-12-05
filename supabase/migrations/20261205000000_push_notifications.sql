-- Web push for the installable app.
-- Server-only: RLS on and no policies, so only the sb_secret key can read or write.

CREATE TABLE IF NOT EXISTS app_secrets (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE app_secrets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app_secrets FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint         text NOT NULL UNIQUE,
  p256dh           text NOT NULL,
  auth             text NOT NULL,
  lang             text NOT NULL DEFAULT 'en',
  -- 'updates' (my appointments), 'news' (clinic announcements and campaigns)
  topics           text[] NOT NULL DEFAULT ARRAY['updates','news'],
  appointment_refs text[] NOT NULL DEFAULT '{}',
  admin_id         text,              -- set when a signed-in admin turns on staff alerts
  user_agent       text,
  failures         int NOT NULL DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now(),
  last_seen_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_subscriptions_refs_idx  ON push_subscriptions USING gin (appointment_refs);
CREATE INDEX IF NOT EXISTS push_subscriptions_admin_idx ON push_subscriptions (admin_id) WHERE admin_id IS NOT NULL;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON push_subscriptions FROM anon, authenticated;

-- Log of announcements sent from Admin → Notifications
CREATE TABLE IF NOT EXISTS push_broadcasts (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title      text NOT NULL,
  body       text NOT NULL,
  url        text,
  audience   text NOT NULL DEFAULT 'news',
  sent       int NOT NULL DEFAULT 0,
  failed     int NOT NULL DEFAULT 0,
  sent_by    text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE push_broadcasts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON push_broadcasts FROM anon, authenticated;
