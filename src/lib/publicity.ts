/**
 * Publicities (advert pop-ups) managed from Admin → Publicities.
 * Shared by the server (API), the website (PublicityManager) and the admin editor.
 * No "@/" imports: unit tests import this file directly.
 */

export type PubStatus = 'draft' | 'active' | 'paused';
export type PubLayout = 'split' | 'flyer' | 'fullscreen' | 'corner' | 'banner';
export type PubEffect = 'zoom' | 'slide-up' | 'slide-side' | 'fade' | 'flip' | 'bounce' | 'none';
export type PubFrequency = 'session' | 'daily' | 'once' | 'always';

export interface PubContent {
  kicker: string;          // small label above the title ("24e Campagne Internationale de Santé")
  title: string;
  title_accent: string;    // highlighted part of the title
  subtitle: string;
  body: string;
  bullets: string[];
  date_text: string;       // free text, e.g. "Du 06 au 10 décembre 2026"
  time_text: string;       // "08h00 – 16h00"
  place_text: string;      // "Hope Clinic Bertoua"
  note: string;            // small print, e.g. "Consultations sur rendez-vous"
  image_url: string;
  image_alt: string;
  image_ratio: number;     // width / height of the image (layout uses it)
}

export interface PubButtons {
  cta_label: string;
  cta_url: string;
  phone: string;
  whatsapp: string;
  whatsapp_message: string;
  show_share: boolean;
  show_directions: boolean;
  directions_query: string;
}

export interface PubDesign {
  layout: PubLayout;
  theme: string;           // key of PUB_THEMES
  accent: string;          // overrides the theme accent ('' = theme default)
  effect: PubEffect;
  position: 'left' | 'right';  // corner layout
  shine: boolean;          // light sweep over the image
  particles: boolean;      // floating crosses
  pulse_cta: boolean;      // pulsing main button
  glow: boolean;           // coloured glow behind the card
  float_image: boolean;    // image gently floats
  countdown: boolean;      // live countdown to the end (or start) date
  date_seal: boolean;      // round date badge over the image
}

export interface PubRules {
  frequency: PubFrequency;
  delay_seconds: number;
  auto_close_seconds: number;  // 0 = stays until closed
  dismissible: boolean;
  pages: 'all' | 'home' | 'custom';
  page_paths: string[];        // used when pages = custom, e.g. ["/services", "/doctors"]
  exclude_booking: boolean;
  audience: 'all' | 'web' | 'app';
  device: 'all' | 'mobile' | 'desktop';
  language: 'all' | 'en' | 'fr';
  promote_before_days: number; // show N days before the start date (with countdown); 0 = from start date
}

export interface Publicity {
  id: string;
  name: string;
  status: PubStatus;
  priority: number;
  start_date: string | null;   // YYYY-MM-DD, inclusive
  end_date: string | null;     // YYYY-MM-DD, inclusive
  version: number;             // bump to show again to visitors who closed it
  content: PubContent;
  buttons: PubButtons;
  design: PubDesign;
  rules: PubRules;
  views?: number;
  clicks?: number;
  closes?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PublicitySettings {
  enabled: boolean;
  mode: 'sequence' | 'carousel';
  gap_seconds: number;         // sequence: pause between two pop-ups
  carousel_seconds: number;    // carousel: time per slide (0 = manual)
  max_per_visit: number;       // sequence: at most N pop-ups per visit (0 = no limit)
  wait_for_main_campaign: boolean;
  show_reopen_button: boolean; // "Offers" button to see all current publicities again
  include_main_campaign: boolean; // the main campaign pop-up opens first in every round
  repeat_minutes: number;      // start the whole round again N minutes after it ends (0 = once per page load)
}

export const DEFAULT_PUB_SETTINGS: PublicitySettings = {
  enabled: true, mode: 'sequence', gap_seconds: 20, carousel_seconds: 8, max_per_visit: 0,
  wait_for_main_campaign: true, show_reopen_button: true, include_main_campaign: true, repeat_minutes: 0,
};

export const DEFAULT_CONTENT: PubContent = {
  kicker: '', title: '', title_accent: '', subtitle: '', body: '', bullets: [],
  date_text: '', time_text: '', place_text: '', note: '',
  image_url: '', image_alt: '', image_ratio: 0.75,
};
export const DEFAULT_BUTTONS: PubButtons = {
  cta_label: 'Prendre rendez-vous', cta_url: '/booking', phone: '', whatsapp: '', whatsapp_message: '',
  show_share: true, show_directions: false, directions_query: 'Hope Clinic Koumé, Bertoua',
};
export const DEFAULT_DESIGN: PubDesign = {
  layout: 'split', theme: 'royal', accent: '', effect: 'zoom', position: 'left',
  shine: true, particles: true, pulse_cta: true, glow: true, float_image: true, countdown: true, date_seal: false,
};
export const DEFAULT_RULES: PubRules = {
  frequency: 'session', delay_seconds: 4, auto_close_seconds: 0, dismissible: true,
  pages: 'all', page_paths: [], exclude_booking: true,
  audience: 'all', device: 'all', language: 'all', promote_before_days: 0,
};

/* ── Design presets ── */

export interface PubTheme {
  label: string;
  bg: string;        // CSS background
  text: string;
  muted: string;
  panel: string;     // cards inside the pop-up
  accent: string;
  accentText: string;
}

export const PUB_THEMES: Record<string, PubTheme> = {
  royal:    { label: 'Royal blue',  bg: 'linear-gradient(135deg,#0b1a8f 0%,#1027C9 45%,#0F2340 100%)', text: '#ffffff', muted: 'rgba(255,255,255,0.78)', panel: 'rgba(255,255,255,0.10)', accent: '#F5C842', accentText: '#0F2340' },
  sunshine: { label: 'Sunshine',    bg: 'linear-gradient(160deg,#ffffff 0%,#EEF4FF 55%,#FFF6D6 100%)', text: '#0B2A8A', muted: '#3B4A75', panel: 'rgba(11,42,138,0.06)', accent: '#1A47D8', accentText: '#ffffff' },
  burgundy: { label: 'Burgundy',    bg: 'linear-gradient(135deg,#5b0b23 0%,#8A1538 50%,#3d0718 100%)', text: '#ffffff', muted: 'rgba(255,255,255,0.8)', panel: 'rgba(255,255,255,0.10)', accent: '#27B6F0', accentText: '#ffffff' },
  crimson:  { label: 'Crimson',     bg: 'linear-gradient(135deg,#7a0717 0%,#C8102E 55%,#4a0410 100%)', text: '#ffffff', muted: 'rgba(255,255,255,0.8)', panel: 'rgba(255,255,255,0.12)', accent: '#FFD54A', accentText: '#4a0410' },
  emerald:  { label: 'Emerald',     bg: 'linear-gradient(135deg,#064e3b 0%,#047857 50%,#022c22 100%)', text: '#ffffff', muted: 'rgba(255,255,255,0.8)', panel: 'rgba(255,255,255,0.10)', accent: '#FDE68A', accentText: '#064e3b' },
  midnight: { label: 'Midnight',    bg: 'linear-gradient(135deg,#050d1c 0%,#0F2340 60%,#1B3A6B 100%)', text: '#ffffff', muted: 'rgba(255,255,255,0.75)', panel: 'rgba(255,255,255,0.08)', accent: '#D4A017', accentText: '#0F2340' },
  light:    { label: 'Clean white', bg: '#ffffff', text: '#0F2340', muted: '#4A5568', panel: '#F4F7FD', accent: '#C8102E', accentText: '#ffffff' },
};

export const PUB_LAYOUTS: { value: PubLayout; label: string; hint: string; blocking: boolean }[] = [
  { value: 'split', label: 'Flyer + text', hint: 'Pop-up with the image on one side and the details on the other', blocking: true },
  { value: 'flyer', label: 'Poster', hint: 'The image is the message: big flyer with buttons underneath', blocking: true },
  { value: 'fullscreen', label: 'Full screen', hint: 'Immersive takeover with a blurred background', blocking: true },
  { value: 'corner', label: 'Corner card', hint: 'Small card that slides in from a corner (does not block the page)', blocking: false },
  { value: 'banner', label: 'Bottom banner', hint: 'Slim bar at the bottom of the screen (does not block the page)', blocking: false },
];

export const PUB_EFFECTS: { value: PubEffect; label: string }[] = [
  { value: 'zoom', label: 'Zoom in' }, { value: 'slide-up', label: 'Slide up' }, { value: 'slide-side', label: 'Slide from the side' },
  { value: 'fade', label: 'Fade' }, { value: 'flip', label: '3D flip' }, { value: 'bounce', label: 'Bounce' }, { value: 'none', label: 'None' },
];

export const isBlocking = (layout: PubLayout) => PUB_LAYOUTS.find(l => l.value === layout)?.blocking ?? true;

export function themeOf(d: Pick<PubDesign, 'theme' | 'accent'>): PubTheme {
  const base = PUB_THEMES[d.theme] ?? PUB_THEMES.royal;
  return /^#[0-9a-f]{3,8}$/i.test(d.accent) ? { ...base, accent: d.accent } : base;
}

/* ── Normalisation (never trust stored / posted JSON) ── */

const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const num = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T): T => (allowed.includes(v as T) ? (v as T) : d);
const strList = (v: unknown, max = 30) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => (x as string).slice(0, 300)).slice(0, max) : []);
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function normalizePublicity(raw: unknown): Publicity {
  const r = obj(raw);
  const c = obj(r.content), b = obj(r.buttons), d = obj(r.design), u = obj(r.rules);
  return {
    id: str(r.id, 64),
    name: str(r.name, 120) || 'Untitled publicity',
    status: pick(r.status, ['draft', 'active', 'paused'] as const, 'draft'),
    priority: num(r.priority, 100, -9999, 9999),
    start_date: day(r.start_date),
    end_date: day(r.end_date),
    version: num(r.version, 1, 1, 1_000_000),
    content: {
      kicker: str(c.kicker, 160), title: str(c.title, 200), title_accent: str(c.title_accent, 200), subtitle: str(c.subtitle, 300),
      body: str(c.body, 1500), bullets: strList(c.bullets), date_text: str(c.date_text, 160), time_text: str(c.time_text, 120),
      place_text: str(c.place_text, 200), note: str(c.note, 300), image_url: str(c.image_url, 1000), image_alt: str(c.image_alt, 300),
      image_ratio: num(c.image_ratio, DEFAULT_CONTENT.image_ratio, 0.3, 4),
    },
    buttons: {
      cta_label: str(b.cta_label, 80), cta_url: str(b.cta_url, 500), phone: str(b.phone, 40), whatsapp: str(b.whatsapp, 40),
      whatsapp_message: str(b.whatsapp_message, 500), show_share: bool(b.show_share, true), show_directions: bool(b.show_directions, false),
      directions_query: str(b.directions_query, 200) || DEFAULT_BUTTONS.directions_query,
    },
    design: {
      layout: pick(d.layout, ['split', 'flyer', 'fullscreen', 'corner', 'banner'] as const, 'split'),
      theme: typeof d.theme === 'string' && PUB_THEMES[d.theme] ? d.theme : 'royal',
      accent: typeof d.accent === 'string' && /^#[0-9a-f]{3,8}$/i.test(d.accent) ? d.accent : '',
      effect: pick(d.effect, ['zoom', 'slide-up', 'slide-side', 'fade', 'flip', 'bounce', 'none'] as const, 'zoom'),
      position: pick(d.position, ['left', 'right'] as const, 'left'),
      shine: bool(d.shine, true), particles: bool(d.particles, true), pulse_cta: bool(d.pulse_cta, true), glow: bool(d.glow, true),
      float_image: bool(d.float_image, true), countdown: bool(d.countdown, true), date_seal: bool(d.date_seal, false),
    },
    rules: {
      frequency: pick(u.frequency, ['session', 'daily', 'once', 'always'] as const, 'session'),
      delay_seconds: num(u.delay_seconds, 4, 0, 120),
      auto_close_seconds: num(u.auto_close_seconds, 0, 0, 600),
      dismissible: bool(u.dismissible, true),
      pages: pick(u.pages, ['all', 'home', 'custom'] as const, 'all'),
      page_paths: strList(u.page_paths, 20).map(p => (p.startsWith('/') ? p : `/${p}`)),
      exclude_booking: bool(u.exclude_booking, true),
      audience: pick(u.audience, ['all', 'web', 'app'] as const, 'all'),
      device: pick(u.device, ['all', 'mobile', 'desktop'] as const, 'all'),
      language: pick(u.language, ['all', 'en', 'fr'] as const, 'all'),
      promote_before_days: num(u.promote_before_days, 0, 0, 60),
    },
    views: num(r.views, 0, 0, Number.MAX_SAFE_INTEGER),
    clicks: num(r.clicks, 0, 0, Number.MAX_SAFE_INTEGER),
    closes: num(r.closes, 0, 0, Number.MAX_SAFE_INTEGER),
    created_at: str(r.created_at, 40) || undefined,
    updated_at: str(r.updated_at, 40) || undefined,
  };
}

export function normalizeSettings(raw: unknown): PublicitySettings {
  const s = obj(raw);
  return {
    enabled: bool(s.enabled, DEFAULT_PUB_SETTINGS.enabled),
    mode: pick(s.mode, ['sequence', 'carousel'] as const, DEFAULT_PUB_SETTINGS.mode),
    gap_seconds: num(s.gap_seconds, DEFAULT_PUB_SETTINGS.gap_seconds, 0, 600),
    carousel_seconds: num(s.carousel_seconds, DEFAULT_PUB_SETTINGS.carousel_seconds, 0, 60),
    max_per_visit: num(s.max_per_visit, DEFAULT_PUB_SETTINGS.max_per_visit, 0, 50),
    wait_for_main_campaign: bool(s.wait_for_main_campaign, DEFAULT_PUB_SETTINGS.wait_for_main_campaign),
    show_reopen_button: bool(s.show_reopen_button, DEFAULT_PUB_SETTINGS.show_reopen_button),
    include_main_campaign: bool(s.include_main_campaign, DEFAULT_PUB_SETTINGS.include_main_campaign),
    repeat_minutes: num(s.repeat_minutes, DEFAULT_PUB_SETTINGS.repeat_minutes, 0, 1440),
  };
}

/* ── Schedule ── */

/** Today's date in Cameroon (UTC+1, no daylight saving) as YYYY-MM-DD. */
export function clinicToday(now = new Date()): string {
  return new Date(now.getTime() + 3600_000).toISOString().slice(0, 10);
}

const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export type PubPhase = 'draft' | 'paused' | 'scheduled' | 'promoting' | 'live' | 'ended';

/** Where a publicity stands today. "promoting" = before the start date but already shown (countdown). */
export function pubPhase(p: Pick<Publicity, 'status' | 'start_date' | 'end_date' | 'rules'>, today = clinicToday()): PubPhase {
  if (p.status === 'draft') return 'draft';
  if (p.status === 'paused') return 'paused';
  if (p.end_date && today > p.end_date) return 'ended';
  if (p.start_date && today < p.start_date) {
    return p.rules.promote_before_days > 0 && today >= addDays(p.start_date, -p.rules.promote_before_days) ? 'promoting' : 'scheduled';
  }
  return 'live';
}

export const isShowing = (phase: PubPhase) => phase === 'live' || phase === 'promoting';

export function daysLeft(p: Pick<Publicity, 'end_date'>, today = clinicToday()): number | null {
  return p.end_date ? daysBetween(today, p.end_date) + 1 : null;
}

/* ── Targeting ── */

export interface PubContext {
  path: string;                // without the locale prefix, e.g. "/" or "/services"
  locale: string;
  app: boolean;                // installed app / app mode
  mobile: boolean;
}

export function matchesTarget(p: Pick<Publicity, 'rules'>, ctx: PubContext): boolean {
  const r = p.rules;
  if (ctx.path.startsWith('/admin')) return false;
  if (r.exclude_booking && ctx.path.startsWith('/booking')) return false;
  if (r.pages === 'home' && ctx.path !== '/') return false;
  if (r.pages === 'custom' && !r.page_paths.some(x => (x === '/' ? ctx.path === '/' : ctx.path === x || ctx.path.startsWith(`${x}/`)))) return false;
  if (r.audience === 'web' && ctx.app) return false;
  if (r.audience === 'app' && !ctx.app) return false;
  if (r.device === 'mobile' && !ctx.mobile) return false;
  if (r.device === 'desktop' && ctx.mobile) return false;
  if (r.language !== 'all' && r.language !== (ctx.locale === 'fr' ? 'fr' : 'en')) return false;
  return true;
}

/** Display order: priority (low first), then the one ending soonest. */
export function sortPublicities<T extends Pick<Publicity, 'priority' | 'end_date' | 'name'>>(list: T[]): T[] {
  return [...list].sort((a, b) => a.priority - b.priority || (a.end_date ?? '9999').localeCompare(b.end_date ?? '9999') || a.name.localeCompare(b.name));
}

/** Storage key that remembers a visitor closed this publicity (changes with the version). */
export const seenKey = (p: Pick<Publicity, 'id' | 'version'>) => `hc_pub_${p.id}_v${p.version}`;

/** Should it open by itself, given what this visitor already saw? (storage = what was stored for seenKey) */
export function dueByFrequency(freq: PubFrequency, stored: { local: string | null; session: string | null }, now = Date.now()): boolean {
  switch (freq) {
    case 'always': return true;
    case 'once': return !stored.local;
    case 'daily': return now - Number(stored.local || 0) > 86_400_000;
    default: return !stored.session;
  }
}

/* ── Templates for "New publicity" ── */

export function newPublicity(layout: PubLayout = 'split', today = clinicToday()): Publicity {
  const end = addDays(today, 7);
  const base: Publicity = {
    id: '', name: 'New publicity', status: 'draft', priority: 100, start_date: today, end_date: end, version: 1,
    content: { ...DEFAULT_CONTENT, kicker: 'Hope Clinic Koumé', title: 'Votre titre', title_accent: 'ici', subtitle: 'Une phrase qui donne envie d’en savoir plus.' },
    buttons: { ...DEFAULT_BUTTONS },
    design: { ...DEFAULT_DESIGN, layout },
    rules: { ...DEFAULT_RULES },
  };
  switch (layout) {
    case 'flyer': return { ...base, name: 'New poster', design: { ...base.design, particles: false, float_image: false, effect: 'slide-up' } };
    case 'fullscreen': return { ...base, name: 'New full-screen publicity', design: { ...base.design, theme: 'midnight', effect: 'fade' } };
    case 'corner': return { ...base, name: 'New corner card', design: { ...base.design, theme: 'light', effect: 'slide-side', particles: false, glow: false, countdown: false }, rules: { ...base.rules, delay_seconds: 8 } };
    case 'banner': return { ...base, name: 'New banner', design: { ...base.design, theme: 'crimson', effect: 'slide-up', particles: false }, rules: { ...base.rules, delay_seconds: 6 } };
    default: return { ...base, content: { ...base.content, bullets: ['Premier avantage', 'Deuxième avantage', 'Troisième avantage'] } };
  }
}

/** The columns stored in the database (no id, counters or timestamps). */
export function toRow(p: Publicity) {
  return { name: p.name, status: p.status, priority: p.priority, start_date: p.start_date, end_date: p.end_date, version: p.version, content: p.content, buttons: p.buttons, design: p.design, rules: p.rules };
}

/** What the public feed returns (no statistics). */
export function toPublic(p: Publicity): Publicity {
  return { id: p.id, ...toRow(p) };
}
