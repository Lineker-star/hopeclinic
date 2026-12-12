'use client';

import { BRAND } from '@/lib/brand';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import { X, CalendarDays, Clock, MapPin, Phone, MessageCircle, Share2, CheckCircle2, ArrowRight, Navigation, ChevronLeft, ChevronRight, Megaphone } from 'lucide-react';
import { themeOf, pubPhase, clinicToday, type Publicity, type PubEffect, type PubTheme } from '@/lib/publicity';

/* ── helpers ── */

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;
const wa = (p: string, text: string) => `https://wa.me/${p.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const isExternal = (u: string) => /^https?:\/\//i.test(u);

const L = {
  en: { call: 'Call', whatsapp: 'WhatsApp', directions: 'Directions', share: 'Share', copied: 'Link copied', close: 'Close', later: 'Not now', endsIn: 'Ends in', startsIn: 'Starts in', d: 'days', h: 'hrs', m: 'min', s: 'sec', of: 'of', prev: 'Previous', next: 'Next', lastDay: 'Last day!', daysLeft: (n: number) => `${n} days left` },
  fr: { call: 'Appeler', whatsapp: 'WhatsApp', directions: 'Itinéraire', share: 'Partager', copied: 'Lien copié', close: 'Fermer', later: 'Plus tard', endsIn: 'Se termine dans', startsIn: 'Commence dans', d: 'jours', h: 'h', m: 'min', s: 's', of: 'sur', prev: 'Précédent', next: 'Suivant', lastDay: 'Dernier jour !', daysLeft: (n: number) => `Plus que ${n} jours` },
};
export type PubLang = keyof typeof L;

function entrance(effect: PubEffect, reduced: boolean, side: 'left' | 'right' = 'left'): { initial: TargetAndTransition; animate: TargetAndTransition; exit: TargetAndTransition; transition: object } {
  const spring = { type: 'spring', stiffness: 220, damping: 22 };
  if (reduced || effect === 'none') return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
  switch (effect) {
    case 'slide-up': return { initial: { opacity: 0, y: 120 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 80 }, transition: spring };
    case 'slide-side': { const x = side === 'right' ? 160 : -160; return { initial: { opacity: 0, x }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x }, transition: spring }; }
    case 'fade': return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.45 } };
    case 'flip': return { initial: { opacity: 0, rotateY: -75, scale: 0.9 }, animate: { opacity: 1, rotateY: 0, scale: 1 }, exit: { opacity: 0, rotateY: 60 }, transition: { type: 'spring', stiffness: 140, damping: 18 } };
    case 'bounce': return { initial: { opacity: 0, scale: 0.3, y: -60 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.8 }, transition: { type: 'spring', stiffness: 320, damping: 11 } };
    default: return { initial: { opacity: 0, scale: 0.82, y: 40 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.9, y: 30 }, transition: spring };
  }
}

function useCountdown(target: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return null;
  const diff = Math.max(0, target - now);
  return { d: Math.floor(diff / 86_400_000), h: Math.floor((diff / 3_600_000) % 24), m: Math.floor((diff / 60_000) % 60), s: Math.floor((diff / 1000) % 60) };
}

function Particles({ color }: { color: string }) {
  const items = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    left: `${(i * 41) % 100}%`, size: 9 + ((i * 7) % 14), delay: (i * 0.8) % 6, duration: 9 + ((i * 3) % 7),
    fill: i % 3 === 0 ? color : i % 3 === 1 ? '#ffffff' : BRAND.rose300,
  })), [color]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((c, i) => (
        <motion.svg key={i} viewBox="0 0 24 24" width={c.size} height={c.size} className="absolute" style={{ left: c.left, bottom: -30 }}
          initial={{ y: 0, opacity: 0 }} animate={{ y: -900, opacity: [0, 0.5, 0.5, 0], rotate: 180 }}
          transition={{ duration: c.duration, delay: c.delay, repeat: Infinity, ease: 'linear' }}>
          <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill={c.fill} />
        </motion.svg>
      ))}
    </div>
  );
}

function Shine() {
  return (
    <motion.div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-20deg]"
      animate={{ x: ['0%', '320%'] }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3.4, ease: 'easeInOut', delay: 0.8 }} aria-hidden />
  );
}

/* ── pieces ── */

interface Props {
  ad: Publicity;
  lang?: PubLang;
  /** Inside the admin editor: drawn in its container instead of over the page */
  preview?: boolean;
  onClose: () => void;
  onClick?: () => void;
  /** Carousel controls */
  index?: number;
  total?: number;
  onPrev?: () => void;
  onNext?: () => void;
  onSelect?: (i: number) => void;
}

function Title({ ad, theme, size }: { ad: Publicity; theme: PubTheme; size: 'lg' | 'md' | 'sm' }) {
  const c = ad.content;
  if (!c.title && !c.title_accent) return null;
  const cls = size === 'lg' ? 'text-3xl sm:text-4xl lg:text-5xl' : size === 'md' ? 'text-2xl sm:text-3xl' : 'text-lg';
  return (
    <h2 className={`font-black uppercase leading-[0.95] tracking-tight ${cls}`} style={{ color: theme.text }}>
      {c.title}{c.title && c.title_accent ? ' ' : ''}
      {c.title_accent && <span style={{ color: theme.accent }}>{c.title_accent}</span>}
    </h2>
  );
}

function StatusPill({ ad, t }: { ad: Publicity; theme?: PubTheme; t: typeof L.en }) {
  const today = clinicToday();
  const phase = pubPhase(ad, today);
  let text = '';
  if (phase === 'promoting' && ad.start_date) {
    const n = Math.round((Date.parse(`${ad.start_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
    text = `${t.startsIn} ${n} ${t.d}`;
  } else if (ad.end_date) {
    const n = Math.round((Date.parse(`${ad.end_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) + 1;
    if (n === 1) text = t.lastDay; else if (n > 1 && n <= 14) text = t.daysLeft(n);
  }
  if (!text) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow" style={{ background: BRAND.yellow400, color: BRAND.ink }}>
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-white" /></span>
      {text}
    </span>
  );
}

function Countdown({ ad, theme, t }: { ad: Publicity; theme: PubTheme; t: typeof L.en }) {
  const phase = pubPhase(ad);
  const target = !ad.design.countdown ? null
    : phase === 'promoting' && ad.start_date ? Date.parse(`${ad.start_date}T00:00:00+01:00`)
    : ad.end_date ? Date.parse(`${ad.end_date}T23:59:59+01:00`) : null;
  const cd = useCountdown(target);
  if (!cd) return null;
  return (
    <div className="flex items-end gap-2 flex-wrap">
      <p className="text-[11px] font-bold uppercase tracking-wider mr-1 pb-1" style={{ color: theme.accent }}>{phase === 'promoting' ? t.startsIn : t.endsIn}</p>
      {([[cd.d, t.d], [cd.h, t.h], [cd.m, t.m], [cd.s, t.s]] as const).map(([v, l]) => (
        <div key={l} className="flex flex-col items-center">
          <span className="w-11 h-11 rounded-xl flex items-center justify-center text-lg font-extrabold tabular-nums" style={{ background: theme.panel, color: theme.text }}>{String(v).padStart(2, '0')}</span>
          <span className="mt-0.5 text-[9px] uppercase tracking-wider" style={{ color: theme.muted }}>{l}</span>
        </div>
      ))}
    </div>
  );
}

function InfoChips({ ad, theme }: { ad: Publicity; theme: PubTheme }) {
  const c = ad.content;
  const items = [[CalendarDays, c.date_text], [Clock, c.time_text], [MapPin, c.place_text]].filter(([, v]) => v) as [typeof CalendarDays, string][];
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(([I, v]) => (
        <span key={v} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-bold" style={{ background: theme.panel, color: theme.text }}>
          <I className="w-4 h-4 shrink-0" style={{ color: theme.accent }} /> {v}
        </span>
      ))}
    </div>
  );
}

function Buttons({ ad, theme, t, onClick, onClose, compact }: { ad: Publicity; theme: PubTheme; t: typeof L.en; onClick?: () => void; onClose: () => void; compact?: boolean }) {
  const b = ad.buttons;
  const reduced = useReducedMotion() ?? false;
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.origin + (b.cta_url && !isExternal(b.cta_url) ? b.cta_url : '/');
    const text = [ad.content.title, ad.content.title_accent].filter(Boolean).join(' ') + (ad.content.date_text ? ` — ${ad.content.date_text}` : '') + ' · Hope Clinic Koumé';
    try {
      if (navigator.share) await navigator.share({ title: text, text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2500); }
    } catch { /* cancelled */ }
  };
  const pad = compact ? 'px-3 py-2.5 text-sm' : 'px-4 py-3';
  const click = () => onClick?.();
  return (
    <div className="flex flex-wrap gap-2">
      {b.cta_label && b.cta_url && (
        <Link href={b.cta_url} target={isExternal(b.cta_url) ? '_blank' : undefined} onClick={() => { click(); onClose(); }}
          className={`group relative inline-flex flex-1 min-w-[12rem] items-center justify-center gap-2 overflow-hidden rounded-xl font-extrabold shadow-lg ${pad}`}
          style={{ background: theme.accent, color: theme.accentText }}>
          {ad.design.pulse_cta && !reduced && <motion.span className="absolute inset-y-0 -left-1/3 w-1/3 bg-white/40 skew-x-[-20deg]" animate={{ x: ['0%', '450%'] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.2 }} aria-hidden />}
          <span className="relative">{b.cta_label}</span>
          <ArrowRight className="relative h-5 w-5 group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
      {b.phone && (
        <a href={tel(b.phone)} onClick={click} className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-white text-brand-ink border border-black/5 ${pad}`}>
          <Phone className="h-4 w-4" /> {t.call}
        </a>
      )}
      {b.whatsapp && (
        <a href={wa(b.whatsapp, b.whatsapp_message)} target="_blank" rel="noopener noreferrer" onClick={click} className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold bg-success text-success-ink ${pad}`}>
          <MessageCircle className="h-4 w-4" /> {t.whatsapp}
        </a>
      )}
      {!compact && (b.show_directions || b.show_share) && (
        <div className="flex w-full gap-3 text-xs font-semibold pt-1" style={{ color: theme.muted }}>
          {b.show_directions && (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.directions_query)}`} target="_blank" rel="noopener noreferrer" onClick={click} className="inline-flex items-center gap-1 hover:underline">
              <Navigation className="h-3.5 w-3.5" /> {t.directions}
            </a>
          )}
          {b.show_share && <button type="button" onClick={share} className="inline-flex items-center gap-1 hover:underline"><Share2 className="h-3.5 w-3.5" /> {copied ? t.copied : t.share}</button>}
          {ad.rules.dismissible && <button type="button" onClick={onClose} className="ml-auto underline underline-offset-2">{t.later}</button>}
        </div>
      )}
    </div>
  );
}

function FlyerImage({ ad, className = '', rounded = 'rounded-2xl' }: { ad: Publicity; className?: string; sizes?: string; rounded?: string }) {
  const reduced = useReducedMotion() ?? false;
  const c = ad.content;
  if (!c.image_url) return null;
  return (
    <motion.div className={`relative w-full overflow-hidden ${rounded} bg-white shadow-2xl ${className}`} style={{ aspectRatio: String(c.image_ratio) }}
      animate={ad.design.float_image && !reduced ? { y: [0, -6, 0] } : undefined} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- admin-provided URLs (Supabase or /images) at their natural ratio */}
      <img src={c.image_url} alt={c.image_alt || c.title} className="absolute inset-0 h-full w-full object-cover" loading="eager" decoding="async" />
      {ad.design.shine && !reduced && <Shine />}
    </motion.div>
  );
}

function DateSeal({ ad, theme }: { ad: Publicity; theme: PubTheme }) {
  if (!ad.design.date_seal || !ad.end_date) return null;
  const s = ad.start_date ? new Date(`${ad.start_date}T12:00:00Z`) : null;
  const e = new Date(`${ad.end_date}T12:00:00Z`);
  const mon = e.toLocaleDateString('fr-FR', { month: 'short', timeZone: 'UTC' });
  return (
    <motion.div className="absolute -bottom-4 -right-3 z-10 w-24 h-24 rounded-full bg-white shadow-xl flex flex-col items-center justify-center text-center"
      style={{ boxShadow: `0 0 0 4px ${theme.accent}`, color: BRAND.ink }}
      initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.5 }}>
      <CalendarDays className="h-4 w-4 mb-0.5" style={{ color: theme.accent === '#ffffff' ? BRAND.blue600 : theme.accent }} />
      {s && <span className="text-[10px] font-bold leading-none">DU {s.getUTCDate()}</span>}
      <span className="text-lg font-black leading-none">AU {e.getUTCDate()}</span>
      <span className="text-[10px] font-extrabold uppercase">{mon} {e.getUTCFullYear()}</span>
    </motion.div>
  );
}

function CarouselNav({ index = 0, total = 1, onPrev, onNext, onSelect, theme, t }: Pick<Props, 'index' | 'total' | 'onPrev' | 'onNext' | 'onSelect'> & { theme: PubTheme; t: typeof L.en }) {
  if (total < 2) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-3">
      <button type="button" onClick={onPrev} aria-label={t.prev} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: theme.panel, color: theme.text }}><ChevronLeft className="w-5 h-5" /></button>
      <div className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <button key={i} type="button" onClick={() => onSelect?.(i)} aria-label={`${i + 1} ${t.of} ${total}`} aria-current={i === index}
            className="h-2 rounded-full transition-all" style={{ width: i === index ? 22 : 8, background: i === index ? theme.accent : theme.muted, opacity: i === index ? 1 : 0.5 }} />
        ))}
      </div>
      <button type="button" onClick={onNext} aria-label={t.next} className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: theme.panel, color: theme.text }}><ChevronRight className="w-5 h-5" /></button>
    </div>
  );
}

/* ── main ── */

export default function PublicityView(props: Props) {
  const { ad, lang = 'fr', preview = false, onClose, onClick } = props;
  const reduced = useReducedMotion() ?? false;
  const theme = themeOf(ad.design);
  const t = L[lang];
  const c = ad.content;
  const layout = ad.design.layout;
  const anim = entrance(ad.design.effect, reduced, ad.design.position);
  const pos = preview ? 'absolute' : 'fixed';

  // Esc closes blocking pop-ups (not in the editor)
  useEffect(() => {
    if (preview || !ad.rules.dismissible || layout === 'corner' || layout === 'banner') return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [preview, ad.rules.dismissible, layout, onClose]);

  const closeBtn = ad.rules.dismissible && (
    <button type="button" onClick={onClose} aria-label={t.close}
      className="absolute top-3 right-3 z-20 h-10 w-10 rounded-full flex items-center justify-center border transition-colors"
      style={{ background: theme.panel, color: theme.text, borderColor: 'rgba(127,127,127,0.25)' }}>
      <X className="h-5 w-5" />
    </button>
  );

  /* Corner card */
  if (layout === 'corner') {
    return (
      <motion.aside key={ad.id} role="complementary" aria-label={c.title || ad.name}
        className={`${pos} z-[90] bottom-4 w-[min(340px,calc(100%-2rem))] rounded-2xl overflow-hidden shadow-2xl pub-float ${ad.design.position === 'right' ? 'right-4' : 'left-4'}`}
        style={{ background: theme.bg, color: theme.text }} initial={anim.initial} animate={anim.animate} exit={anim.exit} transition={anim.transition}>
        {c.image_url && (
          <div className="relative">
            <div className="relative w-full overflow-hidden" style={{ aspectRatio: String(Math.max(1.2, c.image_ratio)) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image_url} alt={c.image_alt || c.title} className="absolute inset-0 h-full w-full object-cover object-top" />
              {ad.design.shine && !reduced && <Shine />}
            </div>
          </div>
        )}
        {ad.rules.dismissible && (
          <button type="button" onClick={onClose} aria-label={t.close} className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/45 text-white flex items-center justify-center"><X className="h-4 w-4" /></button>
        )}
        <div className="p-4 space-y-2.5">
          {c.kicker && <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: theme.accent }}>{c.kicker}</p>}
          <Title ad={ad} theme={theme} size="sm" />
          {c.date_text && <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: theme.muted }}><CalendarDays className="w-3.5 h-3.5" />{c.date_text}</p>}
          <Buttons ad={ad} theme={theme} t={t} onClick={onClick} onClose={onClose} compact />
        </div>
      </motion.aside>
    );
  }

  /* Bottom banner */
  if (layout === 'banner') {
    return (
      <motion.aside key={ad.id} role="complementary" aria-label={c.title || ad.name}
        className={`${pos} z-[90] inset-x-0 bottom-0 pub-banner shadow-[0_-10px_40px_rgba(0,0,0,0.25)]`} style={{ background: theme.bg, color: theme.text }}
        initial={reduced ? { opacity: 0 } : { y: 140 }} animate={reduced ? { opacity: 1 } : { y: 0 }} exit={reduced ? { opacity: 0 } : { y: 140 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}>
        <div className="max-w-6xl mx-auto flex items-center gap-3 px-3 sm:px-5 py-3">
          {c.image_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.image_url} alt="" className="h-14 w-14 sm:h-16 sm:w-16 rounded-xl object-cover object-top shrink-0 shadow" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-sm sm:text-base leading-tight truncate">{c.title} <span style={{ color: theme.accent }}>{c.title_accent}</span></p>
            <p className="text-xs truncate" style={{ color: theme.muted }}>{[c.date_text, c.time_text, c.place_text].filter(Boolean).join(' · ') || c.subtitle}</p>
          </div>
          {ad.buttons.cta_label && ad.buttons.cta_url && (
            <Link href={ad.buttons.cta_url} onClick={() => { onClick?.(); onClose(); }} className="shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 sm:px-4 py-2.5 text-sm font-extrabold" style={{ background: theme.accent, color: theme.accentText }}>
              <span className="hidden sm:inline">{ad.buttons.cta_label}</span><ArrowRight className="w-4 h-4" />
            </Link>
          )}
          {ad.rules.dismissible && <button type="button" onClick={onClose} aria-label={t.close} className="shrink-0 p-2 rounded-full" style={{ background: theme.panel }}><X className="w-4 h-4" /></button>}
        </div>
      </motion.aside>
    );
  }

  /* Blocking pop-ups: split, flyer, fullscreen */
  const landscape = c.image_ratio > 1.05;
  const width = layout === 'fullscreen' ? 'w-full h-full max-w-none rounded-none'
    : layout === 'flyer' ? (landscape ? 'w-full max-w-4xl rounded-3xl' : 'w-full max-w-lg rounded-3xl')
    : (landscape ? 'w-full max-w-4xl rounded-3xl' : 'w-full max-w-5xl rounded-3xl');

  return (
    <motion.div key={ad.id} className={`${pos} inset-0 z-[100] flex items-center justify-center ${layout === 'fullscreen' ? '' : 'p-3 sm:p-6'}`}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      role="dialog" aria-modal={preview ? undefined : true} aria-label={[c.title, c.title_accent].filter(Boolean).join(' ') || ad.name}>
      <div className="absolute inset-0 bg-brand-ink/80 backdrop-blur-md" onClick={ad.rules.dismissible ? onClose : undefined} aria-hidden />
      <motion.div
        className={`relative ${width} max-h-full overflow-y-auto overflow-x-hidden`}
        style={{ background: theme.bg, color: theme.text, boxShadow: ad.design.glow ? `0 30px 120px -20px ${theme.accent}99` : '0 25px 60px rgba(0,0,0,0.35)', transformPerspective: 1200 }}
        initial={anim.initial} animate={anim.animate} exit={anim.exit} transition={anim.transition}>
        {layout === 'fullscreen' && c.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.image_url} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover blur-2xl scale-110 opacity-40" />
        )}
        {ad.design.glow && <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full blur-3xl opacity-30" style={{ background: theme.accent }} aria-hidden />}
        {ad.design.particles && !reduced && <Particles color={theme.accent} />}
        {closeBtn}

        {layout === 'flyer' ? (
          <div className="relative p-4 sm:p-6 space-y-4">
            {(c.kicker || ad.end_date) && (
              <div className="flex flex-wrap items-center gap-2 pr-12">
                <StatusPill ad={ad} theme={theme} t={t} />
                {c.kicker && <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.muted }}>{c.kicker}</span>}
              </div>
            )}
            <FlyerImage ad={ad} sizes="(max-width: 900px) 92vw, 860px" />
            {c.note && <p className="text-sm font-semibold text-center" style={{ color: theme.muted }}>{c.note}</p>}
            <Countdown ad={ad} theme={theme} t={t} />
            <Buttons ad={ad} theme={theme} t={t} onClick={onClick} onClose={onClose} />
            <CarouselNav {...props} theme={theme} t={t} />
          </div>
        ) : (
          <div className={`relative grid ${layout === 'fullscreen' ? 'min-h-full content-center max-w-6xl mx-auto' : ''} ${c.image_url ? (landscape ? 'grid-cols-1' : 'md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]') : 'grid-cols-1'}`}>
            {c.image_url && (
              <div className={`relative p-5 sm:p-7 ${landscape ? 'pb-0' : 'md:pr-2'} flex items-center justify-center`}>
                <div className={`relative w-full ${landscape ? '' : 'max-w-[300px] sm:max-w-[340px] md:max-w-none'}`}>
                  <FlyerImage ad={ad} sizes="(max-width: 768px) 80vw, 440px" className={landscape ? '' : 'ring-4 ring-white/80'} />
                  <DateSeal ad={ad} theme={theme} />
                </div>
              </div>
            )}
            <div className="relative p-5 pt-6 sm:p-8 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2 pr-12">
                <StatusPill ad={ad} theme={theme} t={t} />
                {c.kicker && (
                  <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ background: theme.panel, color: theme.text }}>
                    <Megaphone className="h-3.5 w-3.5" style={{ color: theme.accent }} /> {c.kicker}
                  </span>
                )}
              </div>
              <Title ad={ad} theme={theme} size={layout === 'fullscreen' ? 'lg' : 'md'} />
              {c.subtitle && <p className="text-base sm:text-lg font-bold" style={{ color: theme.muted }}>{c.subtitle}</p>}
              {c.body && <p className="text-sm leading-relaxed" style={{ color: theme.muted }}>{c.body}</p>}
              {c.bullets.length > 0 && (
                <motion.ul className="space-y-2" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: reduced ? 0 : 0.08, delayChildren: 0.25 } } }}>
                  {c.bullets.map(b => (
                    <motion.li key={b} variants={{ h: { opacity: 0, x: -10 }, s: { opacity: 1, x: 0 } }} className="flex items-start gap-2 text-sm font-medium" style={{ color: theme.text }}>
                      <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: theme.accent }} /> {b}
                    </motion.li>
                  ))}
                </motion.ul>
              )}
              <InfoChips ad={ad} theme={theme} />
              <Countdown ad={ad} theme={theme} t={t} />
              {c.note && <p className="text-xs font-semibold" style={{ color: theme.muted }}>{c.note}</p>}
              <Buttons ad={ad} theme={theme} t={t} onClick={onClick} onClose={onClose} />
              <CarouselNav {...props} theme={theme} t={t} />
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Animate between publicities (carousel / sequence). */
export function PublicityPresence({ children }: { children: React.ReactNode }) {
  return <AnimatePresence mode="wait">{children}</AnimatePresence>;
}
