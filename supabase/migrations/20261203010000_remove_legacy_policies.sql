-- Remove permissive policies left over from earlier setups.
-- All writes go through the website's API (service role) after validation and
-- an admin-session check; the anon key may only read published content.

-- Anyone could upload, overwrite or delete files in the media bucket
DROP POLICY IF EXISTS "Public upload hope-clinic-media" ON storage.objects;
DROP POLICY IF EXISTS "Public update hope-clinic-media" ON storage.objects;
DROP POLICY IF EXISTS "Public delete hope-clinic-media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload"            ON storage.objects;
DROP POLICY IF EXISTS "Public read hope-clinic-media"   ON storage.objects;  -- duplicate of public_read_hope_clinic_media
DROP POLICY IF EXISTS "Public read"                     ON storage.objects;  -- duplicate

-- Direct anon inserts bypassed validation and spam protection
DROP POLICY IF EXISTS "Public insert appointments" ON appointments;
DROP POLICY IF EXISTS "Public insert contact"      ON contact_messages;

-- "USING (true)" exposed unpublished / inactive rows and private settings
DROP POLICY IF EXISTS "Public can read blog_posts"            ON blog_posts;
DROP POLICY IF EXISTS "Public can read departments"           ON departments;
DROP POLICY IF EXISTS "Public can read doctors"               ON doctors;
DROP POLICY IF EXISTS "Public can read gallery_items"         ON gallery_items;
DROP POLICY IF EXISTS "Public can read hope_clinic_locations" ON hope_clinic_locations;
DROP POLICY IF EXISTS "Public can read news_bar"              ON news_bar;
DROP POLICY IF EXISTS "Public can read site_settings"         ON site_settings;
DROP POLICY IF EXISTS "Public can read staff"                 ON staff;

-- Duplicates of the canonical public_read_* policies
DROP POLICY IF EXISTS "Public read blog_posts"   ON blog_posts;
DROP POLICY IF EXISTS "Public read departments"  ON departments;
DROP POLICY IF EXISTS "Public read doctors"      ON doctors;
DROP POLICY IF EXISTS "Public read gallery"      ON gallery_items;
DROP POLICY IF EXISTS "Public read locations"    ON hope_clinic_locations;
DROP POLICY IF EXISTS "Public read news_bar"     ON news_bar;
DROP POLICY IF EXISTS "Public read partners"     ON partners;
DROP POLICY IF EXISTS "Public read staff"        ON staff;
DROP POLICY IF EXISTS "Public read testimonials" ON testimonials;
