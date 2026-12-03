-- Content refresh (2026-12-03): replace stock photos with Hope Clinic's own photos,
-- fix broken partner logos, and publish the December 2026 health campaign.
-- Idempotent; deactivates rather than deletes.
BEGIN;

-- Departments: own photos
UPDATE departments SET image_url = '/images/site/dept-' || slug || '.webp', updated_at = NOW()
WHERE slug IN ('emergency','icu','surgery','pediatrics','cardiology','gynecology','internal-medicine','laboratory','radiology','pharmacy','maternity','dental','spiritual','holistic','mobile');

-- Staff & doctors: real portraits where available, otherwise initials (no stock photos of strangers)
UPDATE staff SET image_url = CASE
  WHEN name ILIKE '%Ginette%Bekolo%' THEN '/images/doctors/ginette-bekolo.webp'
  WHEN name ILIKE '%Laura%Enoh%'     THEN '/images/doctors/laura-enoh.webp'
  WHEN name ILIKE '%Coulibaly%'      THEN '/images/doctors/koulybaly.webp'
  ELSE NULL END, updated_at = NOW()
WHERE image_url LIKE 'https://images.unsplash.com/%';
UPDATE doctors SET image_url = NULL, updated_at = NOW() WHERE image_url LIKE 'https://images.unsplash.com/%';

-- Blog covers: own photos
UPDATE blog_posts SET cover_image_url = CASE slug
  WHEN 'hope-clinic-bertoua-special-medical-campaign-2025' THEN '/images/site/hero-ward-round.webp'
  WHEN 'world-sickle-cell-awareness-day-june-19-2025'      THEN '/images/site/hero-laboratory.webp'
  WHEN 'world-blood-donor-day-june-14-2025'                 THEN '/images/site/dept-laboratory.webp'
  WHEN 'hope-clinic-koume-10-years-of-excellence'           THEN '/images/site/about-story.webp'
  WHEN 'fesidev-partnership-equipping-hope-clinic'          THEN '/images/site/dept-radiology.webp'
  WHEN 'two-pacemakers-two-lives-saved'                     THEN '/images/site/dept-cardiology.webp'
  ELSE cover_image_url END, updated_at = NOW()
WHERE cover_image_url LIKE 'https://images.unsplash.com/%';

-- December 2026 campaign article
INSERT INTO blog_posts (slug, title, excerpt, content, cover_image_url, category, tags, author_name, is_published, is_featured, published_at, reading_time_minutes)
SELECT 'campagne-de-sante-1-10-decembre-2026-koume-bertoua', 'Campagne de Santé — 1 to 10 December 2026 at Koumé-Bertoua', 'Theme: « La Miséricorde Bénévole de Dieu » (The Benevolent Mercy of God). Thirteen specialties, geriatric consultations and full health check-ups at Hope Clinic Koumé from 1 to 10 December 2026.', '
# Campagne de Santé — 1–10 December 2026

**Theme: « La Miséricorde Bénévole de Dieu » — The Benevolent Mercy of God**

From **Tuesday 1st to Thursday 10th December 2026**, Hope Clinic Koumé (CMFI Health Care), with the **Mercy Works Department** and **FESIDEV**, is holding a major health campaign in Koumé-Bertoua.

## Specialties available

- General surgery (Chirurgie générale)
- Orthopaedic surgery (Chirurgie orthopédique)
- Neurosurgery (Neurochirurgie)
- Gynaecology & obstetrics (Gynécologie obstétrique)
- Paediatrics & neonatology (Pédiatrie et néonatologie)
- Anaesthesia & intensive care (Anesthésie-réanimation)
- Ophthalmology (Ophtalmologie)
- Dentistry & oral medicine (Odontostomatologie)
- Neurology (Neurologie)
- Physiotherapy (Kinésithérapie)
- General medicine (Médecine générale)
- Geriatric medicine (Médecine gériatrique)
- Spiritual medicine (Médecine spirituelle)

## Highlight: geriatric consultations

Special attention is given to our elders with dedicated **geriatric consultations**. **Full health check-ups (bilan de santé)** are also available.

## Where

**Koumé-Bertoua** — Koumé-Bonis, opposite the Technical Inspection centre (visite technique) and the Bertoua Urban Community.

## How to take part

- Book online from the **Book Appointment** page (choose “Campagne de Santé”)
- Call **+237 679 42 41 30**, **+237 694 86 66 54** or **+237 673 18 45 59**
- Email **hopeclinic2065@gmail.com**

*Come with your family and neighbours — every life is precious in the eyes of God.*
    ', '/images/campaign/campagne-sante-dec-2026.webp', 'Events & Campaigns',
  ARRAY['campaign', 'campagne de santé', 'geriatrics', 'Bertoua', 'December 2026']::text[], 'Hope Clinic Koumé', true, true, '2026-11-20'::timestamptz, 3
WHERE NOT EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'campagne-de-sante-1-10-decembre-2026-koume-bertoua');

-- Partner logos (old paths pointed to files that do not exist)
UPDATE partners SET logo_url = CASE name
  WHEN 'ZTF Foundation'  THEN '/images/partners/ztf-foundation.webp'
  WHEN 'ZTF University'  THEN '/images/partners/ztf-university.webp'
  WHEN 'IFP-ZTF'         THEN '/images/partners/ifp-ztf.webp'
  WHEN 'Love Homes'      THEN '/images/partners/love-homes.webp'
  WHEN 'Relief Services' THEN '/images/partners/relief-services.webp'
  WHEN 'FESIDEV'         THEN '/images/partners/fesidev.webp'
  WHEN 'Mercy Works'     THEN '/images/partners/mercy-works.webp'
  ELSE logo_url END, updated_at = NOW()
WHERE logo_url LIKE '/images/%-logo.png';

-- Gallery: hide stock photos, add Hope Clinic's own photos
UPDATE gallery_items SET is_active = false, updated_at = NOW() WHERE url LIKE 'https://images.unsplash.com/%';
INSERT INTO gallery_items (type, url, caption, category, is_active, order_index)
SELECT v.type, v.url, v.caption, v.category, true, v.ord FROM (VALUES
  ('image', '/images/campaign/campagne-sante-dec-2026.webp', 'Campagne de Santé — 1 to 10 December 2026, Koumé-Bertoua', 'campaigns', 0),
  ('image', '/images/gallery/hc-133704_788.webp', 'Ward care — nurses attending to patients', 'medical-team', 1),
  ('image', '/images/gallery/hc-133717_184.webp', 'Ward care — nurses attending to patients', 'medical-team', 2),
  ('image', '/images/gallery/hc-133726_871.webp', 'Ward care — nurses attending to patients', 'medical-team', 3),
  ('image', '/images/gallery/hc-133750_360.webp', 'Ward care — nurses attending to patients', 'medical-team', 4),
  ('image', '/images/gallery/hc-133801_905.webp', 'Ward care — nurses attending to patients', 'medical-team', 5),
  ('image', '/images/gallery/hc-133823_068.webp', 'Ward care — nurses attending to patients', 'medical-team', 6),
  ('image', '/images/gallery/hc-133845_721.webp', 'Ward care — nurses attending to patients', 'medical-team', 7),
  ('image', '/images/gallery/hc-133909_586.webp', 'Ward care — nurses attending to patients', 'medical-team', 8),
  ('image', '/images/gallery/hc-134216_583.webp', 'Mother & Child Pavilion — neonatal unit', 'facility', 9),
  ('image', '/images/gallery/hc-134224_048.webp', 'Mother & Child Pavilion — neonatal unit', 'facility', 10),
  ('image', '/images/gallery/hc-134304_669.webp', 'Mother & Child Pavilion — neonatal unit', 'facility', 11),
  ('image', '/images/gallery/hc-134414_738.webp', 'Neonatal incubators in the Mother & Child Pavilion', 'equipment', 12),
  ('image', '/images/gallery/hc-134450_569.webp', 'Neonatal incubators in the Mother & Child Pavilion', 'equipment', 13),
  ('image', '/images/gallery/hc-134825_817.webp', 'Nursing team administering treatment', 'medical-team', 14),
  ('image', '/images/gallery/hc-134837_946.webp', 'Nursing team administering treatment', 'medical-team', 15),
  ('image', '/images/gallery/hc-135059_783.webp', 'Doctors and nurses on the ward round', 'medical-team', 16),
  ('image', '/images/gallery/hc-135117_187.webp', 'Doctors and nurses on the ward round', 'medical-team', 17),
  ('image', '/images/gallery/hc-135125_033.webp', 'Doctors and nurses on the ward round', 'medical-team', 18),
  ('image', '/images/gallery/hc-135139_826.webp', 'Doctors and nurses on the ward round', 'medical-team', 19),
  ('image', '/images/gallery/hc-135402_584.webp', 'Hope Clinic pharmacy', 'facility', 20),
  ('image', '/images/gallery/hc-135429_182.webp', 'Hope Clinic pharmacy', 'facility', 21),
  ('image', '/images/gallery/hc-135535_435.webp', 'Physiotherapy (kinésithérapie) session', 'medical-team', 22),
  ('image', '/images/gallery/hc-135541_638.webp', 'Physiotherapy (kinésithérapie) session', 'medical-team', 23),
  ('image', '/images/gallery/hc-135726_373.webp', 'Surgical team in the operating theatre', 'medical-team', 24),
  ('image', '/images/gallery/hc-135737_075.webp', 'Surgical team in the operating theatre', 'medical-team', 25),
  ('image', '/images/gallery/hc-135902_988.webp', 'Consultation with a patient', 'medical-team', 26),
  ('image', '/images/gallery/hc-140013_657.webp', 'Specialist consultation room', 'medical-team', 27),
  ('image', '/images/gallery/hc-140118_792.webp', 'Dental care unit — odontostomatology', 'equipment', 28),
  ('image', '/images/gallery/hc-140126_328.webp', 'Dental care unit — odontostomatology', 'equipment', 29),
  ('image', '/images/gallery/hc-140139_559.webp', 'Dental care unit — odontostomatology', 'equipment', 30),
  ('image', '/images/gallery/hc-140159_228.webp', 'Dental care unit — odontostomatology', 'equipment', 31),
  ('image', '/images/gallery/hc-141040_929.webp', 'Radiology & imaging department', 'equipment', 32),
  ('image', '/images/gallery/hc-141055_496.webp', 'Radiology & imaging department', 'equipment', 33),
  ('image', '/images/gallery/hc-141218_841.webp', 'Radiology & imaging department', 'equipment', 34),
  ('image', '/images/gallery/hc-141300_702.webp', 'Reception and patient records', 'facility', 35),
  ('image', '/images/gallery/hc-141315_752.webp', 'Reception and patient records', 'facility', 36),
  ('image', '/images/gallery/hc-141333_231.webp', 'Reception and patient records', 'facility', 37),
  ('image', '/images/gallery/hc-141602_752.webp', 'Medical laboratory — diagnostics', 'equipment', 38),
  ('image', '/images/gallery/hc-141610_931.webp', 'Medical laboratory — diagnostics', 'equipment', 39),
  ('image', '/images/gallery/hc-141623_630.webp', 'Medical laboratory — diagnostics', 'equipment', 40),
  ('image', '/images/gallery/hc-141630_057.webp', 'Medical laboratory — diagnostics', 'equipment', 41),
  ('image', '/images/gallery/hc-141712_399.webp', 'Medical laboratory — diagnostics', 'equipment', 42),
  ('image', '/images/gallery/hc-141734_533.webp', 'Medical laboratory — diagnostics', 'equipment', 43),
  ('image', '/images/gallery/hc-141743_943.webp', 'Medical laboratory — diagnostics', 'equipment', 44),
  ('image', '/images/gallery/hc-141751_295.webp', 'Medical laboratory — diagnostics', 'equipment', 45),
  ('image', '/images/gallery/hc-141808_575.webp', 'Medical laboratory — diagnostics', 'equipment', 46),
  ('image', '/images/gallery/hc-141816_088.webp', 'Medical laboratory — diagnostics', 'equipment', 47),
  ('image', '/images/gallery/hc-141819_219.webp', 'Medical laboratory — diagnostics', 'equipment', 48),
  ('image', '/images/gallery/hc-141912_255.webp', 'Ultrasound / echography unit', 'equipment', 49),
  ('image', '/images/gallery/hc-141914_394.webp', 'Ultrasound / echography unit', 'equipment', 50),
  ('image', '/images/doctors/ginette-bekolo.webp', 'Dr. Ginette Bekolo — Medical Director', 'medical-team', 51),
  ('image', '/images/doctors/laura-enoh.webp', 'Dr. Laura Enoh — Paediatrics & Neonatology', 'medical-team', 52),
  ('image', '/images/doctors/koulybaly.webp', 'Dr. Koulybaly', 'medical-team', 53),
  ('image', '/images/doctors/victor-andoseh.webp', 'Dr. Victor Andoseh', 'medical-team', 54),
  ('image', '/images/doctors/kofele.webp', 'Dr. Kofele', 'medical-team', 55),
  ('image', '/images/doctors/ludovic.webp', 'Dr. Ludovic', 'medical-team', 56),
  ('image', '/images/doctors/patoutou.webp', 'Dr. Patoutou', 'medical-team', 57),
  ('image', '/images/doctors/tchamba.webp', 'Dr. Tchamba', 'medical-team', 58),
  ('image', '/images/doctors/koulibali.webp', 'Dr. Koulibali', 'medical-team', 59)
) AS v(type, url, caption, category, ord)
WHERE NOT EXISTS (SELECT 1 FROM gallery_items gi WHERE gi.url = v.url);

-- News bar: retire the past July 2026 campaign, lead with December 2026
UPDATE news_bar SET is_active = false, updated_at = NOW() WHERE content ILIKE '%10th to 20th July 2026%';
INSERT INTO news_bar (content, order_index, is_active)
SELECT '🩺 Campagne de Santé — 1 to 10 December 2026 at Koumé-Bertoua · 13 specialties · Geriatric consultations · Health check-ups · Book online now', -1, true
WHERE NOT EXISTS (SELECT 1 FROM news_bar WHERE content ILIKE '%1 to 10 December 2026%');

COMMIT;
