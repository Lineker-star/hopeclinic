# Hope Clinic Koumé — website & admin CMS

Public website for Hope Clinic Koumé (Bertoua, Cameroon) with an admin CMS at `/admin-hck-2025`.

- **Stack:** Next.js 16 (App Router, `next build --webpack`), React 19, Tailwind CSS v4, framer-motion, next-intl, Supabase (Postgres, Storage, Realtime).
- **Live site:** https://hopeclinic.koume.org, deployed by Vercel on every push to `main`.

## What works without a database

Everything public renders from built-in content in `src/data/*` and `src/lib/site-settings.ts`: pages, doctors, staff, blog posts, gallery, network map and the campaign pop-up. When Supabase is configured, the content you edit in the CMS replaces the built-in content and syncs live (Supabase Realtime).

These features need the database: saving bookings, contact messages and newsletter sign-ups, tracking appointments, and every CMS edit. Without it, booking falls back to WhatsApp or a phone call, and the admin dashboard shows a warning banner.

## Setup

1. **Create a Supabase project** at supabase.com.
2. **Create the schema:** in the SQL Editor, run [`supabase/migrations/20261203000000_hope_clinic_schema.sql`](supabase/migrations/20261203000000_hope_clinic_schema.sql). You can run it more than once. It creates all the tables, row-level security (anon can read only published content), realtime, and the public storage bucket `hope-clinic-media`.
3. **Set the environment variables** in Vercel (Project → Settings → Environment Variables) and in `.env.local` for local development. See [`.env.example`](.env.example):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_JWT_SECRET`: a long random string (generate one with `openssl rand -base64 48`)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`: the bootstrap super-admin
   - `NEXT_PUBLIC_APP_URL`, for example `https://hopeclinic.koume.org`
   - Optional, for email: `RESEND_API_KEY`, `BOOKING_NOTIFY_EMAIL`, `RESEND_FROM` (see [Email notifications](#email-notifications))
4. **Redeploy** in Vercel so the new variables take effect.
5. **Optional: import the built-in content** into the database so you can edit it:
   `NEXT_PUBLIC_SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/seed-db.mjs`

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (webpack)
npx tsc --noEmit && npx eslint src
```

## Admin CMS (`/admin-hck-2025`)

Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then create named accounts under **Admin Users** (super admins only). Passwords are stored as bcrypt hashes. After 8 failed attempts, sign-in is blocked for 15 minutes.

| Section | What it controls |
| --- | --- |
| Campaign Pop-up | The animated campaign announcement, the homepage spotlight and the booking option. Settings: dates, flyer upload, texts, specialties, phones, call to action, frequency, and **Show again to all** |
| Homepage / About Page | Hero texts and slides, statistics, mission, vision, story, values |
| Settings | Phones, WhatsApp, email, address, map position, opening hours, social links (used site-wide) |
| Departments, Doctors, Staff, Blog, Gallery, Testimonials, Partners, News Bar, Network | Content lists |
| Appointments | Online bookings: confirm, cancel or complete; contact the patient by call, WhatsApp or email; keep notes; payment, language, reminder and feedback details; export CSV |
| Reception Calendar | Day and week view of bookings with one-click Confirm, Seen, No-show and Paid, plus a printable daily list (`/admin-hck-2025/print/day?date=YYYY-MM-DD`) |
| Schedule | What patients can book: opening days, time slots, patients per slot, daily and per-service limits, closed days (holidays), doctor leave, booking window and minimum notice. A preview shows a day's availability |
| Statistics | Bookings per day, by status and by service; no-show and cancellation rates; campaign, French-language and reminder counts; average patient rating; payments received |
| Payments (dormant) | **Off for now: online consultations are free.** While `PAYMENTS_LIVE` in `src/lib/site-settings.ts` is false, patients never see a payment box, the payment API is closed, and this page is hidden from the menu (`/admin-hck-2025/dashboard/payments`). When switched on: mobile money numbers (MTN MoMo, Orange Money) and fees shown to patients after booking, and payments patients report (confirm them in your MoMo account, then **Mark paid**). The website never takes money itself |
| Security | Two-step sign-in (authenticator app), run the daily job by hand, download backups, activity log of every admin change |
| Messages | Contact form messages and newsletter subscribers |

To preview the campaign pop-up at any time, open `/?campaign_preview=1`.

## Daily job, reminders and backups

A GitHub Actions schedule (`.github/workflows/daily-job.yml`) calls `/api/cron/daily` every day at 17:00 Bertoua time. It:

1. sends a reminder email (and SMS, if configured) for every active appointment tomorrow, once per appointment;
2. saves a JSON backup of all tables (without password hashes or 2FA secrets) to the private Supabase bucket `hope-clinic-backups`, keeping 30 days.

To lock the endpoint, set the same `CRON_SECRET` in Vercel (environment variable) and in GitHub (repository secret). An admin can also run either step from Admin → Security.

When an appointment is marked **Seen** (Completed), the patient gets a feedback email. Ratings of 4–5 with a comment, where the patient agrees, arrive as hidden testimonials ready to approve.

## SMS and WhatsApp

`src/lib/sms.ts` sends booking, status and reminder texts in the patient's language through Africa's Talking or Twilio (SMS or WhatsApp). Nothing is sent until the provider variables in `.env.example` are set in Vercel. Every attempt is logged in `email_log` with kind `sms:*`.

## Patients

- **Booking** (`/booking`): no account needed. The patient gets a reference such as `HC-261203-AB12`. Prefill links work: `/booking?doctor=<id>`, `/booking?department=<slug>`, `/booking?campaign=<campaign_id>`.
- **Availability:** the time picker shows live availability. Slots, capacity, closed days, doctor leave and daily limits come from Admin → Schedule (defaults in `src/lib/booking.ts`), and a named doctor can't be double-booked. Slots in the past, or starting within the minimum notice, are hidden; all times are clinic time (Africa/Douala). Campaign bookings are limited to the campaign days. The server re-checks all of this, so two people can't take the last spot at once, and a double-clicked or resubmitted booking returns the existing reference.
- **Tracking** (`/dashboard`): the patient enters the reference and email to see the booking status. From there they can add the appointment to Google, Apple or Outlook calendar, or cancel it. A cancellation frees the slot, is noted in the admin notes, and emails the clinic.
- **Abuse protection:** a hidden honeypot field, plus per-IP rate limits on booking, tracking and cancelling.

## Email notifications

Email goes through [Resend](https://resend.com) (`src/lib/email.ts`). It is sent after the response, so a mail failure never blocks a booking. Without `RESEND_API_KEY`, nothing is sent.

| Event | Recipient | Needs a verified domain |
| --- | --- | --- |
| New booking (campaign bookings are labelled) | Clinic (`BOOKING_NOTIFY_EMAIL`); replying goes to the patient | No |
| New booking with a named doctor; the doctor is assigned, or the booking is confirmed, cancelled (by the clinic or the patient) or moved | That doctor, at the private **Booking notification email** on their profile in Admin → Doctors (or their public email if that is empty). The clinic inbox (`BOOKING_NOTIFY_EMAIL`) is copied on every one of these: it gets its own email for new bookings and patient cancellations (saying whether the doctor was reached), and is CC'd on the others. Replying goes to the clinic. Patient contact details are not included, and only the clinic emails patients | Yes |
| New contact message | Clinic; replying goes to the sender | No |
| Booking receipt with tracking link | Patient | Yes |
| Admin sets an appointment to Confirmed, Cancelled or Rescheduled | Patient | Yes |

Resend's test sender (`onboarding@resend.dev`) can only deliver to the email of your Resend account, so `BOOKING_NOTIFY_EMAIL` must be that address until you verify a domain. To email patients, verify a domain such as `hopeclinic.koume.org` in Resend (Domains → Add, then add the DNS records it shows), and set `RESEND_FROM="Hope Clinic Koumé <bookings@hopeclinic.koume.org>"`.

## Languages

Content is written in English. The language switcher (`/fr/...`, `/es/...`, and so on) translates pages automatically with Google's website translator.

The booking flow, the appointment tracker, the feedback page, all patient emails and texts, and the service and doctor names are written properly in French (`src/lib/i18n-booking.ts`, `src/lib/fr-content.ts`, `src/lib/email.ts`). The patient's language is saved with the booking, so every later email and reminder uses it.

## Installable app (PWA)

The site installs as an app on Android, iPhone/iPad (Safari → Share → Add to Home Screen), Windows, Mac and ChromeOS. Patients download it from **/app** (French: /fr/app); the page shows the install button, the steps for each platform and a QR code.

- **App mode:** when opened from the home screen (or previewed with `?app=1`, turned off with `?app=0`), the website header, news bar and footer are hidden. The app has its own top bar (back, share, emergency call) and a bottom tab bar: Home, Doctors, Book, My visits, More. On a computer the tabs sit in the top bar. The CSS is in `globals.css` under `html[data-app]`; the shell is `src/components/app/AppShell.tsx`.
- **Screens:**
  - an app home (`AppHome.tsx`) with quick actions, the next appointment, the live campaign, services, doctors and news;
  - **My appointments** (`/my-appointments`): bookings saved on the device, with live status;
  - **More** (`/more`): links, notification settings, language, install and share.
- **Sync:** every booking made or tracked on a device is saved in My appointments. Statuses refresh when the app opens, when it returns to the foreground, when a notification arrives, and across open tabs.
- **Push notifications** (`src/lib/push.ts`, `public/sw.js`):
  - Patients turn them on for a booking ("Notify me") or in More.
  - They receive confirmations, changes, cancellations, the day-before reminder, the feedback request after the visit, and clinic news.
  - Admin → **Notifications** turns on staff alerts (new bookings and patient cancellations) on reception devices, and sends announcements in English and French.
  - Keys are generated automatically and stored in the private `app_secrets` table, so there is nothing to configure.
  - On iPhone, notifications need iOS 16.4+ and the app installed on the home screen.
- **Offline and updates:** the service worker keeps recent pages, build files and images. Pages load from the network first (4 s), then the saved copy, then `/offline.html`. When a new release is out, the app shows an **Update** button.
- **Shortcuts:** long-press the app icon for Book, My visits, Doctors and Contact.

### Google Play (Android)

The Play Store app (`org.koume.hopeclinic`) is a Trusted Web Activity: it shows the live site full screen, so it never needs an update for content changes.

- **Project:** `android/`. **Build:** the GitHub Actions workflow *Android app (Google Play)* produces an `.aab` and an `.apk`.
- **Site verification:** `/.well-known/assetlinks.json`. The Play signing fingerprint and the Play link are set in Admin → Notifications → Google Play app.
- **Step-by-step publishing guide:** [android/PLAY-STORE.md](android/PLAY-STORE.md).
- **Visibility:** "Get the app" buttons appear in the top bar, the main menu, the homepage section *Hope Clinic in your pocket* and the phone footer.
- **Phone footer:** on phones the website uses a compact footer.
- **App extras:** pull to refresh, an offline banner, haptic tab bar, and live refresh of the home screen when admins change content.

## AI assistant: ministry knowledge

The assistant answers questions about CMFI/CMCI, the ZTF Foundation, Mercy Works and the Christian
faith from public pages, with links to its sources. Clinic questions still use the site's own content.

1. `npm run knowledge:crawl` reads the pages listed in `scripts/knowledge/sources.ts` (Playwright, at most
   one page per second, robots.txt respected). Snapshots go to `data/knowledge/raw`, which is not committed.
2. `npm run knowledge:ingest` cleans and cuts them into pieces, and sends the index to the site. It is kept in a
   private Supabase bucket (`hope-clinic-knowledge`); the server then embeds new pieces with the Gemini key.
   Add `-- --dry` to build the index without sending it.
3. `npm run knowledge:eval -- --url http://localhost:3000` asks the questions of `scripts/knowledge/eval.json`.

The *Ministry knowledge refresh* workflow does 1 and 2 every Monday; use *Run workflow* to start it by hand.
Admin → Ministry Knowledge shows the sources, failures and unanswered questions. Hand-checked basics are in
`data/knowledge/curated.md` and `curated.fr.md`: edit both together. ZTF Books and the Mercy Works site are not
crawled because their terms forbid it; do not add them without their written permission.

## Tests, monitoring and offline

- `npm test` runs unit tests for booking rules, calendar files, French messages, phone numbers and SMS texts (`tests/`). CI runs them on every push.
- `.github/workflows/uptime.yml` checks the live site every 30 minutes. A failure emails the repository owner.
- `public/sw.js` keeps the last pages a visitor opened and shows `public/offline.html` (phone numbers and address) without a connection. It never caches the admin area or the API.
- Google Business Profile content: `docs/google-business-profile.md`.

## Security notes

- The server uses the new Supabase `sb_secret_…` key and the browser uses the `sb_publishable_…` key. Turn off the legacy JWT-based keys in Supabase (Project Settings → API Keys), because an old legacy service key is visible in this repository's git history.
- Only the secret key can write. API routes validate input and check the admin session before every write. The publishable key can read only published content (see `supabase/migrations`).
- Admins can turn on two-step sign-in (Admin → Security). A super admin can reset it for another admin. Every sign-in and every change is recorded in the activity log.
- Admin sessions are signed with `ADMIN_JWT_SECRET`, or with a key derived from `SUPABASE_SERVICE_ROLE_KEY` when that isn't set.
- `supabase/content/` holds one-off content updates, such as the December 2026 image and campaign refresh.

## Live page editor (Admin → Website Content → Homepage, and Admin → Website Pages)

Every text, photo, button, list, section and block of the homepage, the About, Services, Doctors, Staff, Gallery, Network, Contact and Blog pages, the article and doctor pages, booking, booking tracker, feedback, privacy policy, the app download page and the app screens My appointments and More, the app's top and bottom bars and messages, the booking notification and Mobile Money boxes, the top bar, the footer, the app home screen and the Google previews is edited here, with a live preview (click a section in it to open its form).

- **Publish** puts the changes online. Until then they are a draft kept on that device. **Versions** keeps the last 20 publications.
- **English / Français**: an empty French field uses the automatic translation.
- Doctors, departments, articles, testimonials, partners, news bar, hours: edited in the same forms but saved at once, as they are shared with other pages.
- Article and doctor pages share one design: the article or profile itself is written in Admin → Blog / Doctors; the editor holds the words around it.
- Booking, tracker, feedback, privacy and app screens: every word is a field, labelled with its original English text. A text such as “{1} slots” keeps its {1}: it is replaced by the real value. An emptied word goes back to the original.
- Network page → **World map and colours**: the map key (Active, Planned, In construction, Historical, Occasional / Outreach), each key's colour, new keys, the map height. A clinic's *Status* picks its key; regions are free codes, and clinics can be added in the editor (set latitude/longitude).
- Homepage → **App bars & messages** and **Booking: notifications & payment boxes** hold the words of the installed app and of those boxes. The “Get the app” section looks the same on phones, tablets and computers (background photo, phone, QR code); A different phone photo is used only when *Use a different photo on phones and tablets* is on.
- Photos are made lighter in the browser before upload (`src/lib/upload-image.ts`).

For developers: `src/lib/home-content.ts` is the single schema for the website, the forms and the server check. To make something new editable, add a field with its default there and read it in the component (`useSection`). `src/lib/pages.ts` lists the edited pages and how to add one (sections in `src/lib/about-content.ts`, `src/lib/more-pages.ts` and `src/lib/other-pages.ts`, display in `src/components/pages/`). Words written in code (`src/lib/i18n-booking.ts`, `src/lib/app-i18n.ts`, `src/lib/page-texts.ts`) become editable with `words()` (`src/lib/page-words.ts`) and are read with `useWords`. Content is stored in `site_settings` (`home_page`, `about_page`, `services_page`…), versions in `homepage_history`, `aboutpage_history`…; no migration is needed.
