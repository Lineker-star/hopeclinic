/**
 * Hope Clinic AI assistant — shared types, defaults and pure helpers
 * (used by the chat widget, the API routes, the admin page and the unit tests).
 * No `@/` imports here: the unit tests load this file directly.
 */

export type ChatLang = 'en' | 'fr';
export type ChatModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';
export type ChatEffort = 'low' | 'medium' | 'high';
export type ChatProvider = 'claude' | 'gemini' | 'openrouter' | 'custom';
export const PROVIDERS: ChatProvider[] = ['claude', 'gemini', 'openrouter', 'custom'];

export interface FaqEntry { q: string; a: string; lang: 'en' | 'fr' | 'all'; tags?: string }

export interface ChatbotConfig {
  enabled: boolean;
  name: string;
  greeting: Record<ChatLang, string>;
  suggestions: Record<ChatLang, string[]>;
  model: ChatModel;
  effort: ChatEffort;
  /** Which AI answers first (kept in step with order[0]). */
  primary: ChatProvider;
  /** Engines in the order they are tried; the next one takes over when one fails or runs out (if fallback is on). */
  order: ChatProvider[];
  fallback: boolean;
  /** OpenRouter model id — "openrouter/free" picks a free model automatically. */
  openrouter_model: string;
  /** Any other OpenAI-compatible service (Requesty, Groq, CoArena…): https base URL ending in /v1, model id, display name. */
  custom: { label: string; base_url: string; model: string };
  /** Gemini model id, e.g. gemini-3.5-flash-lite (Admin → AI Assistant lists the ones the key can use). */
  gemini_model: string;
  /** Extra instructions from the admin (tone, topics to push, things to avoid). */
  instructions: string;
  /** Admin-written answers the assistant must prefer (and the only source when no AI key is set). */
  faq: FaqEntry[];
  features: { preconsultation: boolean; health_education: boolean; site_guide: boolean; ministry: boolean };
  show_on: { website: boolean; app: boolean; booking_page: boolean };
  /** Open the chat bubble by itself once per visit after N seconds (0 = never). */
  auto_open_seconds: number;
  /** Save conversations for supervision in the admin. */
  save_conversations: boolean;
  retention_days: number;
  /** Messages a visitor may send per day. */
  daily_limit: number;
  disclaimer: Record<ChatLang, string>;
}

export const CHAT_MODELS: { id: ChatModel; label: string; hint: string }[] = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', hint: 'Most capable — best answers (default)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', hint: 'Fast and very capable — about half the cost' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', hint: 'Fastest and cheapest — simpler answers' },
];

export const DEFAULT_CHATBOT: ChatbotConfig = {
  enabled: true,
  name: 'Hope Assistant',
  greeting: {
    en: 'Hello! I’m Hope Assistant, the AI assistant of Hope Clinic Koumé. Ask me about the clinic, your health, our ministry (CMFI, ZTF Foundation, Mercy Works) or your questions about faith. How can I help?',
    fr: 'Bonjour ! Je suis Hope Assistant, l’assistant IA de Hope Clinic Koumé. Posez-moi vos questions sur la clinique, la santé, notre ministère (CMCI, Fondation ZTF, Mercy Works) ou la foi. Comment puis-je vous aider ?',
  },
  suggestions: {
    en: ['Book an appointment', 'Emergency', 'What is CMFI?', 'Tell me about the ZTF Foundation', 'Books on prayer and fasting', 'How can I know Christ?', 'Learn about Christ’s mercy', 'Faith and healing'],
    fr: ['Prendre rendez-vous', 'Urgence', 'Qu’est-ce que la CMCI ?', 'Parlez-moi de la Fondation ZTF', 'Livres sur la prière et le jeûne', 'Comment connaître Christ ?', 'Découvrir la miséricorde de Christ', 'Foi et guérison'],
  },
  model: 'claude-opus-5-5',
  effort: 'low',
  primary: 'claude',
  order: ['claude', 'gemini', 'openrouter', 'custom'],
  fallback: true,
  openrouter_model: 'openrouter/free',
  custom: { label: 'Other AI service', base_url: '', model: '' },
  gemini_model: 'gemini-3.5-flash-lite',
  instructions: '',
  faq: [],
  features: { preconsultation: true, health_education: true, site_guide: true, ministry: true },
  show_on: { website: true, app: true, booking_page: false },
  auto_open_seconds: 0,
  save_conversations: true,
  retention_days: 90,
  daily_limit: 60,
  disclaimer: {
    en: 'AI assistant. Not a substitute for professional medical advice. In an emergency call +237 650 441 422.',
    fr: 'Assistant IA. Ne remplace pas l’avis d’un professionnel de santé. En cas d’urgence, appelez le +237 650 441 422.',
  },
};

/**
 * Default texts of earlier versions. The admin page saves every field, so a saved copy of an old
 * default is not a choice the clinic made: it is replaced by the new default.
 */
const OLD_DEFAULTS = new Set([
  'Hello! I’m Hope Assistant, the AI assistant of Hope Clinic Koumé. I can answer your questions about the clinic, explain health topics, help you prepare a consultation and guide you around the site. How can I help?',
  'Bonjour ! Je suis Hope Assistant, l’assistant IA de Hope Clinic Koumé. Je réponds à vos questions sur la clinique, j’explique des sujets de santé, je vous aide à préparer une consultation et je vous guide sur le site. Comment puis-je vous aider ?',
  'How do I book an appointment?|What services do you offer?|I have a fever and headache — what should I do?|Tell me about the health campaign',
  'Comment prendre rendez-vous ?|Quels services proposez-vous ?|J’ai de la fièvre et mal à la tête — que faire ?|Parlez-moi de la campagne de santé',
  'AI assistant — information only, not a medical diagnosis. In an emergency, call the clinic.',
  'Assistant IA — information uniquement, pas un diagnostic médical. En cas d’urgence, appelez la clinique.',
]);

const isObj = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, d: string, max = 4000) => (typeof v === 'string' && !OLD_DEFAULTS.has(v) ? v.slice(0, max) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const num = (v: unknown, d: number, min: number, max: number) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : d;
};
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const langs = (v: unknown, d: Record<ChatLang, string>, max = 1000): Record<ChatLang, string> => {
  const o = isObj(v) ? v : {};
  return { en: str(o.en, d.en, max), fr: str(o.fr, d.fr, max) };
};
const list = (v: unknown, d: string[]) => (Array.isArray(v) && !OLD_DEFAULTS.has(v.join('|')) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map(x => x.slice(0, 160)).slice(0, 8) : d);

/** Gemini models that never answer on free keys (tested Dec 2026) — replaced by the working default. */
export const GEMINI_BROKEN = new Set(['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro']);
function geminiModel(v: unknown): string {
  if (typeof v !== 'string') return DEFAULT_CHATBOT.gemini_model;
  const m = v.trim().replace(/^models\//, '');
  return /^[a-z0-9][a-z0-9.\-]{2,63}$/.test(m) && !GEMINI_BROKEN.has(m) ? m : DEFAULT_CHATBOT.gemini_model;
}

/** Engine order: a full, de-duplicated list; old settings with only "primary" keep that engine first. */
function engineOrder(c: Record<string, unknown>): { primary: ChatProvider; order: ChatProvider[] } {
  const given = Array.isArray(c.order) ? c.order.filter((p): p is ChatProvider => PROVIDERS.includes(p as ChatProvider)) : [];
  const first = PROVIDERS.includes(c.primary as ChatProvider) ? (c.primary as ChatProvider) : null;
  const seq = given.length ? given : first ? [first] : [];
  const order = [...new Set([...seq, ...DEFAULT_CHATBOT.order])];
  return { primary: order[0], order };
}

/** https URL of an OpenAI-compatible API (no credentials, no local/private hosts); trailing slash removed. */
export function safeBaseUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const u = new URL(v.trim());
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) || u.hostname.endsWith('.internal') || u.hostname.endsWith('.local')) return null;
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}`;
  } catch { return null; }
}

export function normalizeChatbot(raw: unknown): ChatbotConfig {
  const c = isObj(raw) ? raw : {};
  const D = DEFAULT_CHATBOT;
  const sug = isObj(c.suggestions) ? c.suggestions : {};
  const feat = isObj(c.features) ? c.features : {};
  const show = isObj(c.show_on) ? c.show_on : {};
  return {
    enabled: bool(c.enabled, D.enabled),
    name: str(c.name, D.name, 40).trim() || D.name,
    greeting: langs(c.greeting, D.greeting),
    suggestions: { en: list(sug.en, D.suggestions.en), fr: list(sug.fr, D.suggestions.fr) },
    model: pick(c.model, CHAT_MODELS.map(m => m.id), D.model),
    effort: pick(c.effort, ['low', 'medium', 'high'] as const, D.effort),
    ...engineOrder(c),
    fallback: bool(c.fallback, D.fallback),
    openrouter_model: typeof c.openrouter_model === 'string' && /^[a-z0-9][a-z0-9._\-/:]{2,100}$/i.test(c.openrouter_model.trim()) ? c.openrouter_model.trim() : D.openrouter_model,
    custom: (() => {
      const x = isObj(c.custom) ? c.custom : {};
      return { label: str(x.label, D.custom.label, 40).trim() || D.custom.label, base_url: safeBaseUrl(x.base_url) ?? '', model: str(x.model, '', 120).trim() };
    })(),
    gemini_model: geminiModel(c.gemini_model),
    instructions: str(c.instructions, D.instructions, 6000),
    faq: (Array.isArray(c.faq) ? c.faq : []).filter(isObj).map(f => ({
      q: str(f.q, '', 300).trim(), a: str(f.a, '', 3000).trim(),
      lang: pick(f.lang, ['en', 'fr', 'all'] as const, 'all'), tags: str(f.tags, '', 200),
    })).filter(f => f.q && f.a).slice(0, 200),
    features: {
      preconsultation: bool(feat.preconsultation, D.features.preconsultation),
      health_education: bool(feat.health_education, D.features.health_education),
      site_guide: bool(feat.site_guide, D.features.site_guide),
      ministry: bool(feat.ministry, D.features.ministry),
    },
    show_on: { website: bool(show.website, D.show_on.website), app: bool(show.app, D.show_on.app), booking_page: bool(show.booking_page, D.show_on.booking_page) },
    auto_open_seconds: num(c.auto_open_seconds, D.auto_open_seconds, 0, 600),
    save_conversations: bool(c.save_conversations, D.save_conversations),
    retention_days: num(c.retention_days, D.retention_days, 1, 730),
    daily_limit: num(c.daily_limit, D.daily_limit, 5, 1000),
    disclaimer: langs(c.disclaimer, D.disclaimer, 300),
  };
}

/** What the public widget needs (no instructions, no FAQ, no model settings). */
export interface PublicChatConfig {
  enabled: boolean; ai: boolean; name: string;
  greeting: Record<ChatLang, string>; suggestions: Record<ChatLang, string[]>; disclaimer: Record<ChatLang, string>;
  show_on: ChatbotConfig['show_on']; auto_open_seconds: number; save_conversations: boolean;
  /** Ministry and faith questions, and the “Ask for prayer” button. */
  ministry: boolean;
}
export const toPublicChat = (c: ChatbotConfig, ai: boolean): PublicChatConfig => ({
  enabled: c.enabled, ai, name: c.name, greeting: c.greeting, suggestions: c.suggestions, disclaimer: c.disclaimer,
  show_on: c.show_on, auto_open_seconds: c.auto_open_seconds, save_conversations: c.save_conversations, ministry: c.features.ministry,
});

/* ── Text helpers ── */

/** Lower-case, strip accents and punctuation: "Réserver un RDV ?" → "reserver un rdv" */
export function fold(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

const STOP = new Set('the a an is are to of and or in on for with how what when where who do does can i my me you your it this that be at by from est le la les un une des de du et ou en au aux pour avec comment quoi quand ou qui je mon ma mes vous votre vos il elle ce cette sur par dans pas ne se sa son'.split(' '));
const words = (s: string) => fold(s).split(' ').filter(w => w.length > 2 && !STOP.has(w));

/**
 * Best admin FAQ answer for a question (used when no AI key is configured, and as a hint).
 * Score = share of the FAQ question's keywords found in the visitor's question.
 */
export function matchFaq(question: string, faq: FaqEntry[], lang: ChatLang): { entry: FaqEntry; score: number } | null {
  const qw = new Set(words(question));
  if (!qw.size) return null;
  let best: { entry: FaqEntry; score: number } | null = null;
  for (const entry of faq) {
    if (entry.lang !== 'all' && entry.lang !== lang) continue;
    const fw = [...new Set(words(`${entry.q} ${entry.tags ?? ''}`))];
    if (!fw.length) continue;
    const hits = fw.filter(w => qw.has(w) || [...qw].some(x => x.length > 4 && (x.startsWith(w) || w.startsWith(x)))).length;
    const score = hits / Math.min(fw.length, Math.max(qw.size, 3));
    if (!best || score > best.score) best = { entry, score };
  }
  return best && best.score >= 0.5 ? best : null;
}

/** Red-flag phrases that call for the emergency line at once (English and French). */
const URGENT = [
  'chest pain', 'douleur thoracique', 'douleur poitrine', 'mal a la poitrine', 'cant breathe', 'can t breathe', 'cannot breathe', 'difficulty breathing', 'short of breath',
  'du mal a respirer', 'difficulte a respirer', 'essouffle', 'unconscious', 'inconscient', 'evanoui', 'fainted', 'seizure', 'convulsion', 'stroke', 'avc',
  'paralys', 'heavy bleeding', 'saigne beaucoup', 'hemorragie', 'saignement abondant', 'suicid', 'kill myself', 'me tuer', 'overdose', 'poison', 'empoisonn',
  'snake bite', 'morsure de serpent', 'severe burn', 'brulure grave', 'not breathing', 'ne respire plus', 'baby not moving', 'bebe ne bouge plus', 'accident',
  'it is an emergency', 'this is an emergency', 'c est une urgence', 'coughing blood', 'vomiting blood', 'crache du sang', 'vomit du sang', 'bleeding and pregnant', 'enceinte et je saigne', 'pregnant and bleeding',
];
/** Words that point to suicide or self-harm: urgent, and answered with special care. */
const SELF_HARM = [
  'suicid', 'kill myself', 'killing myself', 'want to die', 'wish i was dead', 'wish i were dead', 'end my life', 'ending my life', 'take my own life', 'hurt myself', 'harm myself', 'no reason to live', 'better off dead',
  'me tuer', 'me suicider', 'envie de mourir', 'veux mourir', 'mettre fin a mes jours', 'mettre fin a ma vie', 'en finir avec la vie', 'me faire du mal', 'plus envie de vivre', 'plus de raison de vivre',
];
export function looksSelfHarm(text: string): boolean {
  const t = ` ${fold(text)} `;
  return SELF_HARM.some(k => t.includes(` ${k}`));
}
export function looksUrgent(text: string): boolean {
  const t = ` ${fold(text)} `;
  return /^ (an? )?(emergency|urgences?|help) $/.test(t) || looksSelfHarm(text) || URGENT.some(k => t.includes(` ${k}`));
}

/** Links the assistant may produce: site paths, phone, WhatsApp, Google Maps and the ministry's own sites. Anything else is dropped. */
/** Pages that exist: an assistant sometimes invents a path, which would lead visitors to an error page. */
const SITE_PAGE = /^\/(?:api\/app\/android|(?:(?:en|fr)(?=[/?#]|$)\/?)?(?:(?:about|app|auth\/(?:login|register)|blog(?:\/[\w-]+)?|booking|contact|dashboard|doctors(?:\/[\w-]+)?|feedback|gallery|hope-clinics-network|more|my-appointments|privacy|services|staff)\/?)?)(?:[?#]|$)/;

export function safeHref(href: string): string | null {
  const h = href.trim();
  if (/^\/(?!\/)[\w\-./?=&%#:+,~]*$/.test(h)) return SITE_PAGE.test(h) ? h : null;
  if (/^tel:\+?[\d\s()-]{6,20}$/.test(h)) return h.replace(/\s/g, '');
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com|www\.google\.com\/maps|maps\.google\.com|hopeclinic\.koume\.org|(?:www\.)?cmfinternational\.org|(?:www\.)?ztffoundation\.org|(?:www\.)?mercyworks\.site|web\.ztfbooks\.com|www\.bible\.com)(\/|$)/.test(h)) return h;
  return null;
}

/** Some engines write HTML links or leave a bare [tel:…] mark: turn them into Markdown, or drop them. */
export const tidyAnswer = (t: string) => t
  .replace(/<a\s[^>]*?href=["']([^"'\s]+)["'][^>]*>([^<]{1,200})<\/a>/gi, '[$2]($1)')
  .replace(/\s?\[tel:[^\]]{1,30}\](?!\()/g, '')
  .replace(/<\/?(?:b|i|p|strong|em|br|ul|li)\s*\/?>/gi, '');

/** Visitor message limits. */
export const MAX_MESSAGE_CHARS = 2000;
export const MAX_TURNS_SENT = 24;

/* ── Built-in answers (used when no AI key is set and no admin FAQ matches) ── */

export interface ClinicBasics {
  clinic_name: string; emergency_phone: string; whatsapp: string; email: string;
  phones: { number: string; label: string }[]; address_lines: string[];
  hours: { days: string; hours: string; emergency?: boolean }[];
  map_lat?: number; map_lng?: number;
}

const INTENTS: { id: string; keys: string[] }[] = [
  { id: 'book', keys: ['book', 'booking', 'appointment', 'rendez', 'rdv', 'reserver', 'reservation', 'consultation', 'consulter'] },
  { id: 'hours', keys: ['hour', 'hours', 'open', 'opening', 'close', 'closed', 'time', 'horaire', 'ouvert', 'ouverture', 'ferme', 'heure', 'dimanche', 'sunday', 'samedi', 'saturday'] },
  { id: 'where', keys: ['where', 'address', 'location', 'locate', 'direction', 'map', 'ou se trouve', 'adresse', 'situe', 'localisation', 'itineraire', 'plan', 'trouver'] },
  { id: 'contact', keys: ['phone', 'call', 'number', 'contact', 'whatsapp', 'email', 'mail', 'telephone', 'appeler', 'numero', 'joindre'] },
  { id: 'doctors', keys: ['doctor', 'doctors', 'physician', 'specialist', 'medecin', 'medecins', 'docteur', 'specialiste'] },
  { id: 'services', keys: ['service', 'services', 'department', 'departments', 'offer', 'treat', 'speciality', 'specialite', 'soins', 'proposez', 'traitez'] },
  { id: 'track', keys: ['my appointment', 'status', 'cancel', 'reschedule', 'mon rendez', 'annuler', 'reporter', 'suivre', 'track'] },
  { id: 'app', keys: ['app', 'application', 'install', 'download', 'android', 'iphone', 'installer', 'telecharger'] },
];

/** A useful answer from the clinic's own details for the most common questions, or null. */
export function builtinAnswer(question: string, lang: ChatLang, c: ClinicBasics): string | null {
  const t = ` ${fold(question)} `;
  const hit = INTENTS.find(i => i.keys.some(k => t.includes(` ${k} `) || t.includes(` ${k}s `)));
  if (!hit) return null;
  const fr = lang === 'fr';
  const p = fr ? '/fr' : '';
  const tel = (n: string) => `[${n}](tel:${n.replace(/\s/g, '')})`;
  const hours = c.hours.map(h => `- **${h.days}**: ${h.hours}`).join('\n');
  const map = c.map_lat && c.map_lng ? `https://www.google.com/maps/dir/?api=1&destination=${c.map_lat},${c.map_lng}` : null;
  switch (hit.id) {
    case 'book': return fr
      ? `Vous pouvez prendre rendez-vous en ligne en 1 minute : [Prendre rendez-vous](${p}/booking). Choisissez le service, la date et l’heure ; vous recevez une confirmation. Vous pouvez aussi appeler le ${tel(c.phones.find(x => /appoint/i.test(x.label))?.number ?? c.emergency_phone)}.`
      : `You can book online in about a minute: [Book an appointment](${p}/booking). Choose the service, date and time and you will get a confirmation. You can also call ${tel(c.phones.find(x => /appoint/i.test(x.label))?.number ?? c.emergency_phone)}.`;
    case 'hours': return `${fr ? 'Nos horaires' : 'Our opening hours'}:\n${hours}\n\n${fr ? `Urgences : ${tel(c.emergency_phone)}` : `Emergencies: ${tel(c.emergency_phone)}`}`;
    case 'where': return `${fr ? 'Nous sommes ici' : 'You will find us at'}: **${c.address_lines.join(', ')}**.${map ? `\n\n[${fr ? 'Itinéraire Google Maps' : 'Directions on Google Maps'}](${map})` : ''}\n\n${fr ? 'Voir aussi' : 'See also'}: [${fr ? 'Contact' : 'Contact page'}](${p}/contact)`;
    case 'contact': return `${c.phones.map(x => `- ${x.label}: ${tel(x.number)}`).join('\n')}\n- WhatsApp: [${fr ? 'Écrire sur WhatsApp' : 'Message us'}](https://wa.me/${c.whatsapp})\n- Email: ${c.email}\n\n[${fr ? 'Page contact' : 'Contact page'}](${p}/contact)`;
    case 'doctors': return fr
      ? `Découvrez nos médecins, leurs spécialités et prenez rendez-vous directement avec eux : [Nos médecins](${p}/doctors).`
      : `Meet our doctors, see their specialties and book with them directly: [Our doctors](${p}/doctors).`;
    case 'services': return fr
      ? `Tous nos services et départements sont présentés ici : [Nos services](${p}/services). Touchez un service pour réserver directement.`
      : `All our services and departments are listed here: [Our services](${p}/services). Tap a service to book it straight away.`;
    case 'track': return fr
      ? `Retrouvez, suivez ou annulez votre rendez-vous ici : [Mes rendez-vous](${p}/my-appointments) (avec votre référence).`
      : `Find, follow or cancel your appointment here: [My appointments](${p}/my-appointments) (with your reference).`;
    case 'app': return fr
      ? `Installez l’application gratuite de la clinique (Android et iPhone), elle se met à jour toute seule : [Installer l’application](${p}/app).`
      : `Install the clinic’s free app (Android and iPhone) — it updates itself: [Get the app](${p}/app).`;
  }
  return null;
}
