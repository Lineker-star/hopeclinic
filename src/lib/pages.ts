/**
 * Pages edited with the live editor (src/components/admin/PageEditor.tsx).
 * To add one: describe its sections (like about-content.ts), list it here, and draw it with <PageProvider>.
 */
import { SECTIONS, legacySettings, normalizeHome, normalizePage, resolveHome, type HomeContent, type SectionDef } from './home-content.ts';
import { ABOUT_SECTIONS, legacyAbout, normalizeAbout, resolveAbout } from './about-content.ts';
import { APP_PAGE, ARTICLE_PAGE, BOOKING_PAGE, DOCTOR_PAGE, FEEDBACK_PAGE, MORE_PAGE, PRIVACY_PAGE, TRACKER_PAGE, VISITS_PAGE } from './other-pages.ts';
import { BLOG, CONTACT, DOCTORS, GALLERY, NETWORK, SERVICES, STAFF } from './more-pages.ts';

export interface EditablePage {
  title: string;
  /** Address on the website */
  path: string;
  /** Row of `site_settings` holding the content (readable by visitors) */
  setting: string;
  /** Row holding the published versions (admins only: never add it to PUBLIC_SETTING_KEYS) */
  history: string;
  /** Older rows used until the first publication, and refreshed at each one */
  older: string[];
  sections: SectionDef[];
  normalize: (raw: unknown) => HomeContent;
  resolve: (map: Record<string, unknown> | null | undefined) => HomeContent;
  legacy: (c: HomeContent) => { key: string; value: unknown }[];
}

/** A page with nothing older to take over. Its name must not start with `home_`. */
const page = (id: string, title: string, path: string, sections: SectionDef[]): EditablePage => ({
  title, path, sections, setting: `${id}_page`, history: `${id}page_history`, older: [],
  normalize: raw => normalizePage(sections, raw), resolve: map => normalizePage(sections, map?.[`${id}_page`]), legacy: () => [],
});

export const PAGES = {
  home: { title: 'Homepage', path: '/', setting: 'home_page', history: 'homepage_history', older: ['home_hero', 'home_hero_images', 'home_stats'], sections: SECTIONS, normalize: normalizeHome, resolve: resolveHome, legacy: legacySettings },
  about: { title: 'About page', path: '/about', setting: 'about_page', history: 'aboutpage_history', older: ['home_about_page'], sections: ABOUT_SECTIONS, normalize: normalizeAbout, resolve: resolveAbout, legacy: legacyAbout },
  services: page('services', 'Services page', '/services', SERVICES),
  doctors: page('doctors', 'Doctors page', '/doctors', DOCTORS),
  staff: page('staff', 'Staff page', '/staff', STAFF),
  gallery: page('gallery', 'Gallery page', '/gallery', GALLERY),
  network: page('network', 'Network page', '/hope-clinics-network', NETWORK),
  contact: page('contact', 'Contact page', '/contact', CONTACT),
  blog: page('blog', 'Blog page', '/blog', BLOG),
  // Pages shared by every article / doctor: the preview shows the newest article and the first doctor
  article: page('article', 'Article pages', '/blog/latest', ARTICLE_PAGE),
  doctor: page('doctor', 'Doctor profiles', '/doctors/first', DOCTOR_PAGE),
  booking: page('booking', 'Booking page', '/booking', BOOKING_PAGE),
  tracker: page('tracker', 'Track a booking', '/dashboard', TRACKER_PAGE),
  feedback: page('feedback', 'Feedback page', '/feedback', FEEDBACK_PAGE),
  privacy: page('privacy', 'Privacy policy', '/privacy', PRIVACY_PAGE),
  app: page('app', 'App download page', '/app', APP_PAGE),
  visits: page('visits', 'App: My appointments', '/my-appointments', VISITS_PAGE),
  more: page('more', 'App: More', '/more', MORE_PAGE),
} satisfies Record<string, EditablePage>;
export type PageId = keyof typeof PAGES;
export const isPageId = (v: unknown): v is PageId => typeof v === 'string' && Object.hasOwn(PAGES, v);
