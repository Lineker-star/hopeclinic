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
| Appointments | Online bookings: confirm, cancel or complete; contact the patient by call, WhatsApp or email; keep notes; export CSV |
| Messages | Contact form messages and newsletter subscribers |

To preview the campaign pop-up at any time, open `/?campaign_preview=1`.

## Patients

- **Booking** (`/booking`): no account needed. The patient gets a reference such as `HC-261203-AB12`. Prefill links work: `/booking?doctor=<id>`, `/booking?department=<slug>`, `/booking?campaign=<campaign_id>`.
- **Availability:** the time picker shows live availability. Each 30-minute slot takes up to 3 bookings (`SLOT_CAPACITY` in `src/lib/booking.ts`), and a named doctor can't be double-booked. Slots in the past, or starting within the next 30 minutes, are hidden; all times are clinic time (Africa/Douala). Sundays are closed, bookings open up to 90 days ahead, and campaign bookings are limited to the campaign days. The server re-checks all of this, so two people can't take the last spot at once, and a double-clicked or resubmitted booking returns the existing reference.
- **Tracking** (`/dashboard`): the patient enters the reference and email to see the booking status. From there they can add the appointment to Google, Apple or Outlook calendar, or cancel it. A cancellation frees the slot, is noted in the admin notes, and emails the clinic.
- **Abuse protection:** a hidden honeypot field, plus per-IP rate limits on booking, tracking and cancelling.

## Email notifications

Email goes through [Resend](https://resend.com) (`src/lib/email.ts`). It is sent after the response, so a mail failure never blocks a booking. Without `RESEND_API_KEY`, nothing is sent.

| Event | Recipient | Needs a verified domain |
| --- | --- | --- |
| New booking (campaign bookings are labelled) | Clinic (`BOOKING_NOTIFY_EMAIL`); replying goes to the patient | No |
| New contact message | Clinic; replying goes to the sender | No |
| Booking receipt with tracking link | Patient | Yes |
| Admin sets an appointment to Confirmed, Cancelled or Rescheduled | Patient | Yes |

Resend's test sender (`onboarding@resend.dev`) can only deliver to the email of your Resend account, so `BOOKING_NOTIFY_EMAIL` must be that address until you verify a domain. To email patients, verify a domain such as `hopeclinic.koume.org` in Resend (Domains → Add, then add the DNS records it shows), and set `RESEND_FROM="Hope Clinic Koumé <bookings@hopeclinic.koume.org>"`.

## Languages

Content is written in English. The language switcher (`/fr/...`, `/es/...`, and so on) translates pages automatically with Google's website translator.

## Security notes

- The server uses the new Supabase `sb_secret_…` key and the browser uses the `sb_publishable_…` key. Turn off the legacy JWT-based keys in Supabase (Project Settings → API Keys), because an old legacy service key is visible in this repository's git history.
- Only the secret key can write. API routes validate input and check the admin session before every write. The publishable key can read only published content (see `supabase/migrations`).
- Admin sessions are signed with `ADMIN_JWT_SECRET`, or with a key derived from `SUPABASE_SERVICE_ROLE_KEY` when that isn't set.
- `supabase/content/` holds one-off content updates, such as the December 2026 image and campaign refresh.
