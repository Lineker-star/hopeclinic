-- =====================================================================
-- HOPE CLINIC KOUMÉ — complete, idempotent database schema
-- Safe to run more than once (Supabase → SQL Editor → paste → Run).
--
-- Security model: the website's API routes use the service-role key for all
-- writes (after validating input and checking the admin session). The public
-- anon key may only READ published content. No table is writable with the
-- anon key, and admin/appointment/message tables are not readable with it.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ─────────────────────────────── Tables ───────────────────────────────
-- ADMIN USERS
CREATE TABLE IF NOT EXISTS admin_users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'admin', -- 'super_admin' | 'admin'
  permissions   JSONB DEFAULT '{}',
  is_active     BOOLEAN DEFAULT true,
  last_login    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- OTP SESSIONS
CREATE TABLE IF NOT EXISTS otp_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id   UUID REFERENCES admin_users(id) ON DELETE CASCADE,
  otp_code   TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_used    BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- NEWS BAR
CREATE TABLE IF NOT EXISTS news_bar (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT NOT NULL,
  content_fr  TEXT, content_es TEXT, content_ar TEXT,
  content_zh  TEXT, content_pt TEXT, content_de TEXT,
  is_active   BOOLEAN DEFAULT true,
  order_index INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                     TEXT UNIQUE NOT NULL,
  name                     TEXT NOT NULL,
  name_translations        JSONB DEFAULT '{}',
  description              TEXT,
  description_translations JSONB DEFAULT '{}',
  hod_name                 TEXT, hod_title TEXT, hod_image_url TEXT, hod_bio TEXT,
  icon_name                TEXT, image_url TEXT, color TEXT,
  features                 TEXT[] DEFAULT '{}',
  stats                    JSONB DEFAULT '{}',
  is_active                BOOLEAN DEFAULT true,
  order_index              INT DEFAULT 0,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);

-- SERVICES
CREATE TABLE IF NOT EXISTS services (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id            UUID REFERENCES departments(id) ON DELETE CASCADE,
  name                     TEXT NOT NULL,
  name_translations        JSONB DEFAULT '{}',
  description              TEXT,
  description_translations JSONB DEFAULT '{}',
  is_active                BOOLEAN DEFAULT true,
  order_index              INT DEFAULT 0,
  created_at               TIMESTAMPTZ DEFAULT NOW()
);

-- DOCTORS
CREATE TABLE IF NOT EXISTS doctors (
  id                         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                       TEXT NOT NULL,
  title_prefix               TEXT DEFAULT 'Dr.',
  role                       TEXT NOT NULL,
  role_translations          JSONB DEFAULT '{}',
  specialization             TEXT,
  specialization_translations JSONB DEFAULT '{}',
  bio                        TEXT,
  bio_translations           JSONB DEFAULT '{}',
  image_url                  TEXT, cv_url TEXT,
  department_id              UUID REFERENCES departments(id),
  qualifications             TEXT[] DEFAULT '{}',
  languages                  TEXT[] DEFAULT '{}',
  experience_years           INT,
  available_days             TEXT[] DEFAULT '{}',
  email TEXT, phone TEXT, facebook_url TEXT, linkedin_url TEXT,
  is_featured                BOOLEAN DEFAULT false,
  is_active                  BOOLEAN DEFAULT true,
  order_index                INT DEFAULT 0,
  created_at                 TIMESTAMPTZ DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ DEFAULT NOW()
);

-- STAFF
CREATE TABLE IF NOT EXISTS staff (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT NOT NULL,
  title               TEXT NOT NULL,
  title_translations  JSONB DEFAULT '{}',
  category            TEXT NOT NULL,
  department          TEXT, image_url TEXT, bio TEXT,
  bio_translations    JSONB DEFAULT '{}',
  is_active           BOOLEAN DEFAULT true,
  order_index         INT DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- BLOG POSTS
CREATE TABLE IF NOT EXISTS blog_posts (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                   TEXT UNIQUE NOT NULL,
  title                  TEXT NOT NULL,
  title_translations     JSONB DEFAULT '{}',
  excerpt                TEXT,
  excerpt_translations   JSONB DEFAULT '{}',
  content                TEXT,
  content_translations   JSONB DEFAULT '{}',
  cover_image_url        TEXT,
  category               TEXT NOT NULL,
  tags                   TEXT[] DEFAULT '{}',
  author_name            TEXT, author_image_url TEXT,
  is_published           BOOLEAN DEFAULT false,
  is_featured            BOOLEAN DEFAULT false,
  published_at           TIMESTAMPTZ,
  reading_time_minutes   INT DEFAULT 5,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);

-- GALLERY
CREATE TABLE IF NOT EXISTS gallery_items (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type                  TEXT DEFAULT 'image',
  url                   TEXT NOT NULL, thumbnail_url TEXT,
  caption               TEXT,
  caption_translations  JSONB DEFAULT '{}',
  category              TEXT NOT NULL,
  date_taken            DATE,
  is_active             BOOLEAN DEFAULT true,
  order_index           INT DEFAULT 0,
  created_at            TIMESTAMPTZ DEFAULT NOW()
);

-- HOPE CLINIC NETWORK LOCATIONS
CREATE TABLE IF NOT EXISTS hope_clinic_locations (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                     TEXT NOT NULL,
  name_translations        JSONB DEFAULT '{}',
  city TEXT NOT NULL, country TEXT NOT NULL,
  region                   TEXT NOT NULL,
  latitude FLOAT NOT NULL, longitude FLOAT NOT NULL,
  year_founded             INT,
  status                   TEXT NOT NULL DEFAULT 'ACTIVE',
  description              TEXT,
  description_translations JSONB DEFAULT '{}',
  image_url TEXT, phone TEXT, address TEXT,
  is_hq                    BOOLEAN DEFAULT false,
  order_index              INT DEFAULT 0,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);

-- APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number TEXT UNIQUE NOT NULL,
  patient_name     TEXT NOT NULL,
  patient_email    TEXT NOT NULL,
  patient_phone    TEXT, patient_country TEXT,
  doctor_id        UUID REFERENCES doctors(id),
  department_id    UUID REFERENCES departments(id),
  appointment_date DATE NOT NULL,
  appointment_time TEXT NOT NULL,
  reason           TEXT,
  status           TEXT DEFAULT 'PENDING',
  notes TEXT, admin_notes TEXT, user_id TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- CONTACT MESSAGES
CREATE TABLE IF NOT EXISTS contact_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL, email TEXT NOT NULL,
  phone TEXT, subject TEXT, message TEXT NOT NULL,
  language    TEXT DEFAULT 'en',
  is_read     BOOLEAN DEFAULT false,
  is_replied  BOOLEAN DEFAULT false,
  admin_notes TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- TESTIMONIALS
CREATE TABLE IF NOT EXISTS testimonials (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_name         TEXT NOT NULL, patient_location TEXT,
  content              TEXT NOT NULL,
  content_translations JSONB DEFAULT '{}',
  rating               INT DEFAULT 5,
  image_url            TEXT,
  is_active            BOOLEAN DEFAULT true,
  is_featured          BOOLEAN DEFAULT false,
  order_index          INT DEFAULT 0,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- PARTNERS
CREATE TABLE IF NOT EXISTS partners (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL, logo_url TEXT, website_url TEXT, description TEXT,
  is_active   BOOLEAN DEFAULT true,
  order_index INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- SITE SETTINGS
CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Row Level Security ──

-- ───────────── Columns used by the app but missing in older installs ─────────────
ALTER TABLE admin_users           ADD COLUMN IF NOT EXISTS otp_secret TEXT;

ALTER TABLE news_bar              ADD COLUMN IF NOT EXISTS link_url TEXT;
ALTER TABLE news_bar              ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS education        JSONB DEFAULT '[]';
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS certifications   JSONB DEFAULT '[]';
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS achievements     JSONB DEFAULT '[]';
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS publications     JSONB DEFAULT '[]';
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS rating           NUMERIC(2,1);
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS review_count     INT DEFAULT 0;
ALTER TABLE doctors               ADD COLUMN IF NOT EXISTS consultation_fee INT;
ALTER TABLE doctors               ALTER COLUMN role DROP NOT NULL;

ALTER TABLE staff                 ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE staff                 ADD COLUMN IF NOT EXISTS phone TEXT;

ALTER TABLE hope_clinic_locations ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE hope_clinic_locations ADD COLUMN IF NOT EXISTS director TEXT;
ALTER TABLE hope_clinic_locations ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE gallery_items         ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE gallery_items         ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE gallery_items         ADD COLUMN IF NOT EXISTS photographer TEXT;
ALTER TABLE gallery_items         ADD COLUMN IF NOT EXISTS taken_at DATE;
ALTER TABLE gallery_items         ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE partners              ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE testimonials          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE contact_messages      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE services              ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- ─────────────────────────────── Indexes ───────────────────────────────
CREATE INDEX IF NOT EXISTS idx_appointments_created   ON appointments (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_appointments_date      ON appointments (appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status    ON appointments (status);
CREATE INDEX IF NOT EXISTS idx_contact_created        ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_subject        ON contact_messages (subject);
CREATE INDEX IF NOT EXISTS idx_blog_published         ON blog_posts (is_published, published_at DESC);

-- ───────────────────────── Row Level Security ─────────────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'admin_users','otp_sessions','news_bar','departments','services','doctors','staff','blog_posts',
    'gallery_items','hope_clinic_locations','appointments','contact_messages','testimonials','partners','site_settings'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Remove policies from older versions (anon inserts bypassed server-side validation)
DROP POLICY IF EXISTS "public_insert_contact" ON contact_messages;
DROP POLICY IF EXISTS "public_insert_appts"   ON appointments;

-- Public (anon) read access to published content only
DROP POLICY IF EXISTS "public_read_news_bar"     ON news_bar;
DROP POLICY IF EXISTS "public_read_departments"  ON departments;
DROP POLICY IF EXISTS "public_read_services"     ON services;
DROP POLICY IF EXISTS "public_read_doctors"      ON doctors;
DROP POLICY IF EXISTS "public_read_staff"        ON staff;
DROP POLICY IF EXISTS "public_read_posts"        ON blog_posts;
DROP POLICY IF EXISTS "public_read_gallery"      ON gallery_items;
DROP POLICY IF EXISTS "public_read_locations"    ON hope_clinic_locations;
DROP POLICY IF EXISTS "public_read_testimonials" ON testimonials;
DROP POLICY IF EXISTS "public_read_partners"     ON partners;
DROP POLICY IF EXISTS "public_read_settings"     ON site_settings;

CREATE POLICY "public_read_news_bar"     ON news_bar              FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_departments"  ON departments           FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_services"     ON services              FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_doctors"      ON doctors               FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_staff"        ON staff                 FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_posts"        ON blog_posts            FOR SELECT USING (is_published = true);
CREATE POLICY "public_read_gallery"      ON gallery_items         FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_locations"    ON hope_clinic_locations FOR SELECT USING (true);
CREATE POLICY "public_read_testimonials" ON testimonials          FOR SELECT USING (is_active = true);
CREATE POLICY "public_read_partners"     ON partners              FOR SELECT USING (is_active = true);
-- Only the public website settings are readable (never anything else stored here)
CREATE POLICY "public_read_settings"     ON site_settings         FOR SELECT
  USING (key IN ('site_info','campaign_popup','home_hero','home_hero_images','home_stats','home_about_page'));

-- ─────────────────── Realtime (live updates on the website) ───────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'news_bar','blog_posts','hope_clinic_locations','doctors','gallery_items','departments',
    'staff','testimonials','partners','site_settings'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
EXCEPTION WHEN undefined_object THEN
  RAISE NOTICE 'Publication supabase_realtime not found — skipping realtime setup';
END $$;
-- Appointments are deliberately NOT published: realtime would expose patient data
-- to anyone holding the anon key. The admin dashboard polls instead.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'appointments') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.appointments;
  END IF;
EXCEPTION WHEN undefined_object THEN NULL;
END $$;

-- ─────────────────────── Storage bucket for uploads ───────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('hope-clinic-media', 'hope-clinic-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "public_read_hope_clinic_media" ON storage.objects;
CREATE POLICY "public_read_hope_clinic_media" ON storage.objects
  FOR SELECT USING (bucket_id = 'hope-clinic-media');

-- ─────────────────────────────── Seed data ───────────────────────────────
-- Admin accounts are NOT seeded here. Sign in once with ADMIN_EMAIL /
-- ADMIN_PASSWORD from the Vercel environment, then create real accounts in
-- Admin → Admin Users (passwords are bcrypt-hashed by the app).

INSERT INTO news_bar (content, order_index)
SELECT v.content, v.ord FROM (VALUES
  ('🩺 Campagne de Santé — 1–10 December 2026 at Koumé-Bertoua · 13 specialties · Geriatric consultations · Book now', 0),
  ('🏥 Hope Clinic Koumé — 10 Years of Excellence | 68,791 Patients Treated', 1),
  ('🌍 23 Health Campaigns completed | 15,726+ patients reached across the region', 2),
  ('🩺 Mother & Child Pavilion (B4) fully operational with Neonatal ICU', 3),
  ('📞 Emergency 24/7: +237 650 441 422 | WhatsApp: +237 650 441 422', 4)
) AS v(content, ord)
WHERE NOT EXISTS (SELECT 1 FROM news_bar);
