-- AI assistant (Admin → AI Assistant): saved conversations for supervision.
-- Server-only: RLS on and no policies, so only the sb_secret key can read or write.
-- Settings live in site_settings.chatbot; the optional Claude API key in app_secrets.anthropic.

CREATE TABLE IF NOT EXISTS chat_conversations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id     text NOT NULL,
  ip_hash        text,
  lang           text NOT NULL DEFAULT 'en',
  page           text,
  channel        text NOT NULL DEFAULT 'web',     -- web | app | admin-test
  message_count  int  NOT NULL DEFAULT 0,
  rating         smallint,                         -- 1 = helpful, -1 = not helpful
  urgent         boolean NOT NULL DEFAULT false,   -- red-flag symptoms were mentioned
  flagged        boolean NOT NULL DEFAULT false,   -- marked by an admin for follow-up
  title          text,                             -- first visitor message, shortened
  input_tokens   int  NOT NULL DEFAULT 0,
  output_tokens  int  NOT NULL DEFAULT 0,
  provider       text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_conversations_updated_idx ON chat_conversations (updated_at DESC);
CREATE INDEX IF NOT EXISTS chat_conversations_visitor_idx ON chat_conversations (visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
  id               bigserial PRIMARY KEY,
  conversation_id  uuid NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  role             text NOT NULL CHECK (role IN ('user', 'assistant')),
  content          text NOT NULL,
  ip_hash          text,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_messages_conv_idx ON chat_messages (conversation_id, id);
CREATE INDEX IF NOT EXISTS chat_messages_rate_idx ON chat_messages (ip_hash, created_at DESC) WHERE role = 'user';

ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON chat_conversations FROM anon, authenticated;
REVOKE ALL ON chat_messages FROM anon, authenticated;
