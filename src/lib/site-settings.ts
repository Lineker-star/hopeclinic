/**
 * Site-wide settings stored in the `site_settings` table (key → JSON value),
 * with built-in defaults so the site works even without a database.
 * Edited from the admin CMS (Settings, Campaign Pop-up, Homepage, About).
 */

export interface PhoneEntry { number: string; label: string }
export interface HoursEntry { days: string; hours: string; emergency?: boolean }

export interface SiteInfo {
  clinic_name: string;
  tagline: string;
  emergency_phone: string;
  whatsapp: string;           // digits only, international format, e.g. 237650441422
  phones: PhoneEntry[];
  email: string;
  address_lines: string[];
  map_lat: number;
  map_lng: number;
  hours: HoursEntry[];
  facebook_url: string;
  instagram_url: string;
}

export const DEFAULT_SITE_INFO: SiteInfo = {
  clinic_name: 'Hope Clinic Koumé',
  tagline: 'Healthcare for Everyone — Healing Body, Mind & Spirit',
  emergency_phone: '+237 650 441 422',
  whatsapp: '237650441422',
  phones: [
    { number: '+237 650 441 422', label: 'Main / Emergency 24/7' },
    { number: '+237 694 86 66 54', label: 'Appointments' },
    { number: '+237 679 42 41 30', label: 'Information' },
    { number: '+237 673 18 45 59', label: 'Information' },
  ],
  email: 'hopeclinicbertoua@gmail.com',
  address_lines: ['Hope Clinic Koumé', 'Koumé-Bonis, opposite the Technical Inspection centre', 'Bertoua, East Region', 'Cameroon'],
  map_lat: 4.5753,
  map_lng: 13.6856,
  hours: [
    { days: 'Monday – Friday', hours: '08:00 – 17:00' },
    { days: 'Saturday', hours: '08:00 – 17:00' },
    { days: 'Sunday', hours: 'Closed' },
    { days: 'Emergency (all days)', hours: '24/7', emergency: true },
  ],
  facebook_url: 'https://web.facebook.com/people/Hope-Clinic-koume/61562753151873/',
  instagram_url: 'https://www.instagram.com/hopeclinickoume',
};

export interface CampaignConfig {
  enabled: boolean;
  campaign_id: string;        // change it to show the pop-up again to past visitors
  title: string;
  title_accent: string;
  subtitle: string;
  theme: string;
  theme_translation: string;
  start_date: string;         // YYYY-MM-DD (inclusive)
  end_date: string;           // YYYY-MM-DD (inclusive)
  flyer_url: string;
  highlight: string;
  highlight_accent: string;
  badge_text: string;
  services: string[];
  location: string;
  location_detail: string;
  phones: string[];
  email: string;
  cta_label: string;
  cta_url: string;
  show_after_seconds: number;
  frequency: 'once' | 'session' | 'daily' | 'always';
  show_floating_badge: boolean;
  show_on_admin_preview?: boolean;
}

export const DEFAULT_CAMPAIGN: CampaignConfig = {
  enabled: true,
  campaign_id: 'campagne-sante-dec-2026',
  title: 'Campagne de',
  title_accent: 'Santé',
  subtitle: 'Health Campaign · 1 – 10 December 2026',
  theme: 'La Miséricorde Bénévole de Dieu',
  theme_translation: 'The Benevolent Mercy of God',
  start_date: '2026-12-01',
  end_date: '2026-12-10',
  flyer_url: '/images/campaign/campagne-sante-dec-2026.webp',
  highlight: 'Consultation',
  highlight_accent: 'Gériatrique',
  badge_text: 'Bilan de santé disponible · Health check-ups available',
  services: [
    'Chirurgie générale', 'Chirurgie orthopédique', 'Neurochirurgie', 'Gynécologie obstétrique',
    'Pédiatrie et néonatologie', 'Anesthésie-réanimation', 'Ophtalmologie', 'Odontostomatologie',
    'Neurologie', 'Kinésithérapie', 'Médecine générale', 'Médecine gériatrique', 'Médecine spirituelle',
  ],
  location: 'Koumé-Bertoua',
  location_detail: 'Koumé-Bonis, opposite the Technical Inspection centre and the Bertoua Urban Community',
  phones: ['+237 679 42 41 30', '+237 694 86 66 54', '+237 673 18 45 59'],
  email: 'hopeclinicbertoua@gmail.com',
  cta_label: 'Book my consultation',
  cta_url: '/booking?campaign=campagne-sante-dec-2026',
  show_after_seconds: 2,
  frequency: 'session',
  show_floating_badge: true,
};

export interface AboutContent {
  mission: string;
  our_story: string;
  vision: string;
  core_values: string[];
  stats: { label: string; value: string }[];
}

export const DEFAULT_ABOUT: AboutContent = {
  mission: "To provide quality medical care in a modern and innovative setting, showing God's love to every person in need.",
  our_story: 'Hope Clinic Koumé was established in 2015 in Koumé-Bonis, Bertoua, under the Mercy Works Department of CMFI. Over 10 years, it has grown from a 7-day campaign into a 4-pavilion modern medical facility staffed by 87 dedicated professionals.',
  vision: 'To manifest the Kingdom of God by demonstrating His love and healing every person — body, mind and spirit — across Africa and the world.',
  core_values: ['Compassion', 'Excellence', 'Integrity', 'Innovation', 'Community', 'Faith'],
  stats: [
    { label: 'Patients (10 yrs)', value: '68,791' },
    { label: 'Surgeries', value: '1,135' },
    { label: 'Births', value: '1,576' },
    { label: 'Staff', value: '87' },
  ],
};

/** Keys anyone may read through the public settings endpoint. */
export const PUBLIC_SETTING_KEYS = [
  'site_info', 'campaign_popup', 'home_page', 'home_hero', 'home_hero_images', 'home_stats', 'home_about_page', 'payments', 'android_app',
] as const;
export type PublicSettingKey = (typeof PUBLIC_SETTING_KEYS)[number];

/** Is the campaign live on the given date (inclusive, local calendar day)? */
export function campaignStatus(c: Pick<CampaignConfig, 'enabled' | 'start_date' | 'end_date'>, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const start = parse(c.start_date);
  const end = parse(c.end_date);
  const dayMs = 86_400_000;
  if (!c.enabled) return { live: false, phase: 'disabled' as const, daysLeft: 0, daysToStart: 0 };
  if (today < start) return { live: true, phase: 'upcoming' as const, daysLeft: 0, daysToStart: Math.round((+start - +today) / dayMs) };
  if (today > end) return { live: false, phase: 'ended' as const, daysLeft: 0, daysToStart: 0 };
  return { live: true, phase: 'ongoing' as const, daysLeft: Math.round((+end - +today) / dayMs) + 1, daysToStart: 0 };
}

/**
 * True for an announcement that still invites people to book for the main campaign after it has ended.
 * Such announcements are hidden automatically, like the campaign pop-up. Recaps without a booking call stay.
 */
export function isExpiredCampaignNews(text: string, c: Pick<CampaignConfig, 'enabled' | 'start_date' | 'end_date' | 'title' | 'title_accent'>, now = new Date()) {
  const name = `${c.title} ${c.title_accent}`.trim().toLowerCase();
  return Boolean(name) && campaignStatus(c, now).phase === 'ended'
    && text.toLowerCase().includes(name) && /\bbook\b|réserve|rendez-vous/i.test(text);
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function waHref(number: string, text?: string) {
  const digits = number.replace(/\D/g, '');
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

/* ── Mobile money payments (Admin → Payments) ── */

/**
 * Master switch. While false the payment feature is dormant: patients are never asked
 * to pay, the payment API is closed and payment tools are hidden from reception.
 * Set to true (and turn it on in Admin → Payments) to start taking mobile money.
 */
export const PAYMENTS_LIVE = false;

export interface PaymentsConfig {
  enabled: boolean;
  consultation_fee: number;          // XAF, 0 = not shown
  campaign_fee: number;              // XAF for campaign bookings, 0 = free
  mtn_number: string;                // MTN Mobile Money number or merchant code
  mtn_name: string;                  // account name patients will see
  orange_number: string;             // Orange Money number or merchant code
  orange_name: string;
  note_en: string;
  note_fr: string;
}
export const DEFAULT_PAYMENTS: PaymentsConfig = {
  enabled: false, consultation_fee: 0, campaign_fee: 0,
  mtn_number: '', mtn_name: 'Hope Clinic Koumé', orange_number: '', orange_name: 'Hope Clinic Koumé',
  note_en: 'Paying in advance is optional. You can also pay at the clinic.',
  note_fr: 'Le paiement à l’avance est facultatif. Vous pouvez aussi payer à la clinique.',
};

/* ── Android app (Google Play) ── */

/** Android package name of the Google Play app (a Trusted Web Activity of this site). */
export const ANDROID_PACKAGE = 'org.koume.hopeclinic';
/** SHA-256 of the upload key the CI build signs with (public, safe to publish). */
export const ANDROID_UPLOAD_SHA256 = '7F:DD:54:04:68:AD:30:7F:06:46:8E:32:10:CC:8F:CE:E6:22:E0:29:C4:74:89:2D:D8:86:BB:7A:4B:D0:27:54';

export interface AndroidAppConfig {
  /** Google Play listing; empty until the app is published. Shows the "Get it on Google Play" badge. */
  play_url: string;
  /** Extra SHA-256 certificate fingerprints (Play Console → App integrity → App signing key). */
  sha256: string[];
  /** Optional direct .apk link; empty = the latest CI build (GitHub release "android-latest"). */
  apk_url?: string;
}
export const DEFAULT_ANDROID_APP: AndroidAppConfig = { play_url: '', sha256: [], apk_url: '' };
/** Where each signed CI build publishes the .apk (.github/workflows/android.yml). */
export const DEFAULT_APK_URL = 'https://github.com/Lineker-star/hopeclinic/releases/download/android-latest/hope-clinic-koume.apk';
/** Same-site link used by every "Download for Android" button (redirects to the .apk). */
export const APK_DOWNLOAD_PATH = '/api/app/android';

/** "aa:bb…" / "AABB…" → "AA:BB:…" (64 hex digits) or null. */
export function normalizeFingerprint(v: string): string | null {
  const hex = v.replace(/[^0-9a-f]/gi, '').toUpperCase();
  return hex.length === 64 ? hex.match(/.{2}/g)!.join(':') : null;
}
