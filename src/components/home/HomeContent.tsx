'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { viewportOnce } from '@/lib/animations';
import {
  Phone, Scissors, FlaskConical, Shield, Heart, HeartPulse, Stethoscope, Baby, Ambulance, Hospital, Pill, Syringe, Microscope, Brain, Eye, Bone, Activity, Users,
  HandHeart, Cross, BookOpen, Calendar, Clock, MapPin, Mail, MessageCircle, Star, Check, Award, Globe, Truck, Sparkles, Megaphone, Gift, Sun, Leaf, Home, GraduationCap, Smartphone, Info,
  type LucideIcon,
} from 'lucide-react';
import { useSettingsMap } from '@/hooks/useSiteSettings';
import { normalizeHome, type HomeContent, type ICONS, type Obj } from '@/lib/home-content';
import { applyWords } from '@/lib/page-words';
import { PAGES, type PageId } from '@/lib/pages';
import { splitPath } from '@/components/app/AppShell';

export const ICON_MAP: Record<(typeof ICONS)[number], LucideIcon> = {
  phone: Phone, scissors: Scissors, flask: FlaskConical, shield: Shield, heart: Heart, 'heart-pulse': HeartPulse, stethoscope: Stethoscope, baby: Baby, ambulance: Ambulance, hospital: Hospital,
  pill: Pill, syringe: Syringe, microscope: Microscope, brain: Brain, eye: Eye, bone: Bone, activity: Activity, users: Users, 'hand-heart': HandHeart, cross: Cross, book: BookOpen, calendar: Calendar,
  clock: Clock, 'map-pin': MapPin, mail: Mail, message: MessageCircle, star: Star, check: Check, award: Award, globe: Globe, truck: Truck, sparkles: Sparkles, megaphone: Megaphone, gift: Gift,
  sun: Sun, leaf: Leaf, home: Home, graduation: GraduationCap, smartphone: Smartphone, info: Info,
};

/* ── Reading one object (section, block or list item) in the visitor's language ── */
export interface Sec {
  /** Text for display: the admin's French when there is one, otherwise English (translated automatically) */
  t: (k: string) => ReactNode;
  /** The same as a plain string, for attributes */
  s: (k: string) => string;
  /** Is there anything to show? */
  has: (k: string) => boolean;
  n: (k: string) => number;
  on: (k: string) => boolean;
  list: (k: string) => Sec[];
}
function read(o: Obj, fr: boolean): Sec {
  const f = (k: string) => (fr ? o.fr?.[k] : undefined);
  const s = (k: string) => f(k) ?? (typeof o[k] === 'string' ? o[k] as string : '');
  return {
    s, has: k => s(k).trim() !== '', n: k => Number(o[k]) || 0, on: k => o[k] === true,
    t: k => (f(k) ? <span lang="fr" translate="no" className="notranslate">{f(k)}</span> : s(k)),
    list: k => (Array.isArray(o[k]) ? (o[k] as Obj[]).map(x => read(x, fr)) : []),
  };
}

/* ── Content for the whole page ── */
interface Ctx { content: HomeContent; editing: boolean; fr: boolean; /** The homepage content (header, footer, app bars), also inside another page */ home: HomeContent }
const HomeCtx = createContext<Ctx | null>(null);
const FALLBACK = normalizeHome(null);

/** Messages between the editor (Admin → Homepage, About Page) and the page shown in its preview frame. */
export const EDIT_PARAM = 'hc_edit';
const inEditor = () => { try { return window.parent !== window && new URLSearchParams(window.location.search).get(EDIT_PARAM) === '1'; } catch { return false; } };

/**
 * Gives the edited content to the page. The layout has one for the homepage (header and footer are on every page);
 * other edited pages put their own inside it (see src/lib/pages.ts). The server sends the saved content (`initial`),
 * so visitors never see old text flash; afterwards admin changes arrive live.
 * Inside the editor's preview frame it shows the unpublished draft instead.
 */
export function PageProvider({ page, initial, children }: { page: PageId; initial: Record<string, unknown> | null; children: ReactNode }) {
  const { map, ready } = useSettingsMap();
  const { locale } = splitPath(usePathname() ?? '/');
  const [draft, setDraft] = useState<HomeContent | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!inEditor()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setEditing(true);
    const root = document.documentElement; const here = window.location.origin;
    const tell = (m: object) => window.parent.postMessage(m, here);
    const show = (id: string) => {
      root.dataset.app = id === 'app_home' || id === 'app_bar' ? '1' : '0';
      requestAnimationFrame(() => document.querySelector(`[data-home="${CSS.escape(id)}"]`)?.scrollIntoView({ behavior: 'smooth', block: id === 'header' ? 'end' : 'start' }));
    };
    const mark = (id: string) => document.querySelectorAll('[data-home]').forEach(e => e.toggleAttribute('data-home-active', e.getAttribute('data-home') === id));
    const onDraft = (e: MessageEvent) => {
      const m = e.data as { type?: string; page?: string; content?: unknown };
      if (e.origin === here && e.source === window.parent && m?.type === 'hc-home' && m.page === page) setDraft(PAGES[page].normalize(m.content));
    };
    window.addEventListener('message', onDraft);
    // The inner page only needs its draft; selecting and clicking are handled once, by the layout's provider
    if (page !== 'home') { tell({ type: 'hc-ready' }); return () => window.removeEventListener('message', onDraft); }
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== here || e.source !== window.parent) return;
      const m = e.data as { type?: string; id?: string };
      if (m?.type === 'hc-focus' && m.id) { show(m.id); setTimeout(() => mark(m.id!), 60); }
    };
    // A click in the preview opens that section in the editor instead of following the link
    const onClick = (e: MouseEvent) => {
      e.preventDefault(); e.stopPropagation();
      const id = (e.target as Element | null)?.closest?.('[data-home]')?.getAttribute('data-home');
      if (id) { mark(id); tell({ type: 'hc-pick', id }); }
    };
    root.dataset.app = '0'; root.dataset.edit = '1';
    window.addEventListener('message', onMessage);
    document.addEventListener('click', onClick, true);
    tell({ type: 'hc-ready' });
    return () => { window.removeEventListener('message', onDraft); window.removeEventListener('message', onMessage); document.removeEventListener('click', onClick, true); };
  }, [page]);

  // The homepage content (header, footer) comes with the shared settings; another page asks for its own,
  // and again whenever those settings are read again (change in the admin, return to the tab)
  const [own, setOwn] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    if (page === 'home' || !ready) return;
    let alive = true;
    fetch(`/api/settings?keys=${[PAGES[page].setting, ...PAGES[page].older].join(',')}&v=${Math.floor(Date.now() / 10_000)}`)
      .then(r => (r.ok ? r.json() : null)).then(d => { if (alive && d && Object.keys(d).length) setOwn(d); }).catch(() => {});
    return () => { alive = false; };
  }, [page, ready, map]);

  const saved = useMemo(() => PAGES[page].resolve(page !== 'home' ? own ?? initial : ready && Object.keys(map).length ? map : initial), [page, own, ready, map, initial]);
  const outer = useContext(HomeCtx);
  const value = useMemo<Ctx>(() => { const content = draft ?? saved; return { content, editing, fr: locale === 'fr', home: page === 'home' ? content : outer?.home ?? content }; }, [draft, saved, editing, locale, page, outer?.home]);
  return <HomeCtx.Provider value={value}>{children}</HomeCtx.Provider>;
}
export const useHome = (): Ctx => useContext(HomeCtx) ?? { content: FALLBACK, editing: false, fr: false, home: FALLBACK };

/** Words written in code with the changes made in a section of the homepage editor (app bars, booking boxes). */
export function useHomeWords<T>(id: string, base: T): T {
  const { home, fr } = useHome();
  const o = home.sections[id];
  return useMemo(() => (o ? applyWords(base, p => (fr ? o.fr?.[p] : typeof o[p] === 'string' ? (o[p] as string) : undefined)) : base), [o, fr, base]);
}

/** One built-in section or added block, ready to read. */
export function useSection(id: string): Sec {
  const { content, fr } = useHome();
  const o = content.sections[id] ?? content.blocks[id];
  return useMemo(() => read(o ?? {}, fr), [o, fr]);
}

/** Pop-ups, chat and install banners would cover the preview: leave them out there. */
export function HiddenInEditor({ children }: { children: ReactNode }) {
  return useHome().editing ? null : children;
}

/** A text of a database row (doctor, article…): the French typed in the admin on French pages, otherwise the text itself. */
export function RowText({ row, k }: { row: object; k: string }) {
  const { fr } = useHome();
  const r = row as Record<string, unknown>;
  const own = fr ? (r[`${k}_translations`] as { fr?: string } | null)?.fr || (k === 'content' ? (r.content_fr as string) : '') : '';
  return own ? <span lang="fr" translate="no" className="notranslate">{own}</span> : <>{String(r[k] ?? '')}</>;
}

/* ── Small shared pieces ── */

/** A link from the admin: site page, website, phone, email or section (#…). */
export function SmartLink({ href, className, children, ...rest }: { href: string; className?: string; children: ReactNode; title?: string; 'aria-current'?: 'page' }) {
  if (!href) return <span className={className} {...rest}>{children}</span>;
  if (href.startsWith('/') && !href.startsWith('/api/')) return <Link href={href} className={className} {...rest}>{children}</Link>;
  return <a href={href} className={className} {...(/^https?:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{children}</a>;
}

/** Paragraphs separated by an empty line; single line breaks are kept. */
export function Paragraphs({ sec, k, className }: { sec: Sec; k: string; className?: string }) {
  const { fr } = useHome();
  const own = fr && typeof sec.t(k) !== 'string';
  return <>{sec.s(k).split(/\n\s*\n/).filter(p => p.trim()).map((p, i) => (
    <p key={i} className={`whitespace-pre-line ${className ?? ''}`} {...(own ? { lang: 'fr', translate: 'no' as const } : {})}>{p.trim()}</p>
  ))}</>;
}

const BTN: Record<'light' | 'dark', Record<string, string>> = {
  light: {
    primary: 'bg-brand-yellow-400 text-brand-ink hover:bg-brand-yellow-500 shadow-md', blue: 'bg-brand-blue-600 text-white hover:bg-brand-blue-700',
    secondary: 'border-2 border-brand-blue-600 text-brand-ink hover:bg-brand-blue-600 hover:text-white', red: 'bg-brand-red-500 text-white hover:bg-brand-red-600 shadow-md',
  },
  dark: {
    primary: 'bg-brand-yellow-400 text-brand-ink hover:bg-brand-yellow-500 shadow-lg', blue: 'bg-brand-blue-700 text-white border border-white/40 hover:bg-brand-ink',
    secondary: 'bg-white text-brand-blue-700 hover:bg-brand-blue-50 shadow-lg', red: 'bg-brand-red-500 text-white hover:bg-brand-red-600 shadow-lg',
  },
};
/** The section's buttons. `on`: the background they sit on. */
export function Buttons({ sec, on = 'light', className = '', size = 'px-8 py-3 rounded-xl', after }: { sec: Sec; on?: 'light' | 'dark'; className?: string; size?: string; after?: ReactNode }) {
  const list = sec.list('buttons').filter(b => b.has('label'));
  if (!list.length && !after) return null;
  return (
    <div className={`flex flex-wrap gap-3 sm:gap-4 ${className}`}>
      {list.map((b, i) => (
        <SmartLink key={i} href={b.s('href')} className={`inline-flex items-center justify-center gap-2 font-bold text-center transition-all ${size} ${BTN[on][b.s('style')] ?? BTN[on].primary}`}>{b.t('label')}</SmartLink>
      ))}
      {after}
    </div>
  );
}

/** Centred label + title + introduction used above card sections. */
export function Heading({ sec, className = 'mb-12', dark = false }: { sec: Sec; className?: string; dark?: boolean }) {
  if (!['eyebrow', 'title', 'text'].some(sec.has)) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.5 }} className={`text-center ${className}`}>
      {sec.has('eyebrow') && <span className={dark ? 'brand-kicker' : 'brand-eyebrow'}>{sec.t('eyebrow')}</span>}
      {sec.has('title') && <h2 className={`text-3xl sm:text-4xl font-bold mt-2 gold-underline gold-underline-center ${dark ? 'text-white' : 'text-brand-ink'}`} style={{ fontFamily: 'Cormorant Garamond, serif' }}>{sec.t('title')}</h2>}
      {sec.has('text') && <div className="mt-5 max-w-2xl mx-auto space-y-3"><Paragraphs sec={sec} k="text" className={dark ? 'text-brand-blue-50' : 'text-brand-body'} /></div>}
    </motion.div>
  );
}
/** CSS background for an admin picture (the address is already checked; quotes are escaped anyway). */
export const bgUrl = (src: string) => (src ? `url("${src.replace(/["\\\n]/g, encodeURIComponent)}")` : 'none');
