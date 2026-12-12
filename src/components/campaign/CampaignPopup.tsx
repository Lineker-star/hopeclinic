'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  X, CalendarDays, MapPin, Phone, MessageCircle, Share2, CheckCircle2,
  Stethoscope, Sparkles, ArrowRight, Navigation, HeartPulse,
} from 'lucide-react';
import Image from '@/components/ui/SafeImage';
import { useCampaign } from '@/hooks/useSiteSettings';
import { campaignStatus, telHref, waHref, type CampaignConfig } from '@/lib/site-settings';

/* ───────────────────────── helpers ───────────────────────── */

const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

function parseDay(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function storageKey(c: CampaignConfig) {
  return `hc_campaign_seen_${c.campaign_id}`;
}

/** Will the main campaign open by itself for this visitor? (the publicity rotation waits for it) */
export function shouldAutoOpen(c: CampaignConfig): boolean {
  try {
    const key = storageKey(c);
    switch (c.frequency) {
      case 'always': return true;
      case 'once': return !localStorage.getItem(key);
      case 'daily': {
        const t = Number(localStorage.getItem(key) || 0);
        return Date.now() - t > 24 * 60 * 60 * 1000;
      }
      case 'session':
      default: return !sessionStorage.getItem(key);
    }
  } catch {
    return true;
  }
}

function markSeen(c: CampaignConfig) {
  try {
    const key = storageKey(c);
    if (c.frequency === 'session') sessionStorage.setItem(key, '1');
    else localStorage.setItem(key, String(Date.now()));
  } catch { /* private mode */ }
}

function useCountdown(target: Date | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [target]);
  if (!target) return null;
  const diff = Math.max(0, +target - now);
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

/* ───────────────────────── decorative bits ───────────────────────── */

function FloatingCrosses({ reduced }: { reduced: boolean }) {
  const crosses = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({
      left: `${(i * 37) % 100}%`,
      size: 10 + ((i * 7) % 16),
      delay: (i * 0.7) % 6,
      duration: 9 + ((i * 3) % 7),
      color: i % 3 === 0 ? 'var(--brand-rose-300)' : i % 3 === 1 ? 'var(--brand-yellow-400)' : 'var(--brand-white)',
    })),
    [],
  );
  if (reduced) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {crosses.map((c, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 24 24"
          width={c.size}
          height={c.size}
          className="absolute"
          style={{ left: c.left, bottom: -30 }}
          initial={{ y: 0, opacity: 0, rotate: 0 }}
          animate={{ y: -900, opacity: [0, 0.55, 0.55, 0], rotate: 180 }}
          transition={{ duration: c.duration, delay: c.delay, repeat: Infinity, ease: 'linear' }}
        >
          <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill={c.color} />
        </motion.svg>
      ))}
    </div>
  );
}

function HeartbeatLine({ reduced }: { reduced: boolean }) {
  return (
    <svg viewBox="0 0 600 60" className="w-full h-8 sm:h-10" aria-hidden preserveAspectRatio="none">
      <motion.path
        d="M0 30 H150 L170 30 L185 8 L200 52 L215 18 L228 30 H330 L345 30 L360 4 L377 56 L392 22 L404 30 H600"
        fill="none"
        stroke="url(#hb)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 2.2, repeat: Infinity, repeatDelay: 0.6, ease: 'easeInOut' }}
      />
      <defs>
        <linearGradient id="hb" x1="0" x2="1">
          <stop offset="0" stopColor="var(--brand-yellow-400)" stopOpacity="0" />
          <stop offset="0.35" stopColor="var(--brand-yellow-300)" />
          <stop offset="0.65" stopColor="var(--brand-rose-300)" />
          <stop offset="1" stopColor="var(--brand-rose-300)" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/10 border border-white/15 backdrop-blur flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: -18, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 18, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="text-xl sm:text-2xl font-extrabold tabular-nums text-white"
          >
            {String(value).padStart(2, '0')}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-[10px] uppercase tracking-wider text-white/95">{label}</span>
    </div>
  );
}

/* ───────────────────────── main component ───────────────────────── */

export default function CampaignPopup() {
  const { campaign: c, ready } = useCampaign();
  const reduced = useReducedMotion() ?? false;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [badgeVisible, setBadgeVisible] = useState(false);
  const [badgeHidden, setBadgeHidden] = useState(false);
  const [shared, setShared] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  const [preview, setPreview] = useState(false);
  useEffect(() => {
    setPreview(new URLSearchParams(window.location.search).has('campaign_preview'));
  }, []);

  const status = campaignStatus(c);
  const active = preview || status.live;

  const start = parseDay(c.start_date);
  const end = parseDay(c.end_date);
  const countdownTarget = !active ? null
    : status.phase === 'upcoming' ? start
    : new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59);
  const countdown = useCountdown(open ? countdownTarget : null);

  // Auto-open after the configured delay (once settings have loaded)
  useEffect(() => {
    if (!ready || !active) return;
    if (pathname?.includes('/booking')) { setBadgeVisible(c.show_floating_badge); return; }
    if (!preview && !shouldAutoOpen(c)) { setBadgeVisible(c.show_floating_badge); return; }
    const t = setTimeout(() => setOpen(true), Math.max(0, (preview ? 0.3 : c.show_after_seconds) * 1000));
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, active, preview, c.campaign_id]);

  // Other components can open the pop-up: window.dispatchEvent(new Event('hc:open-campaign'))
  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener('hc:open-campaign', openIt);
    return () => window.removeEventListener('hc:open-campaign', openIt);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    markSeen(c);
    window.dispatchEvent(new Event('hc:campaign-closed'));
    if (c.show_floating_badge) setBadgeVisible(true);
    lastFocus.current?.focus?.();
  }, [c]);

  // Announce + scroll lock + focus, once per opening (not on every countdown re-render)
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new Event('hc:campaign-opened'));
    lastFocus.current = document.activeElement as HTMLElement;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => closeBtn.current?.focus(), 50);
    return () => { document.body.style.overflow = prev; clearTimeout(t); };
  }, [open]);

  // Esc closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const share = async () => {
    const url = `${window.location.origin}/?campaign=${encodeURIComponent(c.campaign_id)}`;
    const text = `${c.title} ${c.title_accent} — Hope Clinic Koumé · ${c.subtitle}`;
    try {
      if (navigator.share) await navigator.share({ title: text, text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); setShared(true); setTimeout(() => setShared(false), 2500); }
    } catch { /* user cancelled */ }
  };

  if (!active) return null;

  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  const dayLabel = (d: Date) => (d.getDate() === 1 ? '1er' : String(d.getDate()));
  const primaryPhone = c.phones[0] ?? '';
  const waNumber = (c.phones[1] ?? primaryPhone).replace(/\D/g, '');
  const waText = `Bonjour Hope Clinic, je souhaite participer à la ${c.title} ${c.title_accent} (${c.subtitle}).`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Hope Clinic Koumé, ${c.location}, Cameroun`)}`;

  const statusPill = status.phase === 'upcoming'
    ? `Starts in ${status.daysToStart} day${status.daysToStart === 1 ? '' : 's'}`
    : status.phase === 'ongoing'
      ? (status.daysLeft === 1 ? 'Last day — today!' : `Ongoing · ${status.daysLeft} days left`)
      : 'Preview';

  return (
    <>
      {/* ── Floating re-open badge ── */}
      <AnimatePresence>
        {badgeVisible && !open && !badgeHidden && (
          <motion.div
            initial={{ opacity: 0, x: -40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -40, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="campaign-pill fixed bottom-5 left-4 z-[55] flex items-center"
          >
            <button
              onClick={() => { setOpen(true); }}
              className="group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-blue-700 to-brand-blue-600 pl-2 pr-4 py-2 text-white shadow-2xl ring-2 ring-brand-yellow-400/70 hover:scale-[1.03] transition-transform"
              aria-label={`Open: ${c.title} ${c.title_accent}`}
            >
              {!reduced && <span className="absolute inset-0 rounded-full ring-2 ring-brand-yellow-400 animate-ping opacity-30" />}
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-brand-yellow-400 text-brand-ink">
                <HeartPulse className="h-5 w-5" />
              </span>
              <span className="relative text-left leading-tight">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-yellow-300">{statusPill}</span>
                <span className="block text-sm font-bold">{c.title} {c.title_accent}</span>
              </span>
            </button>
            <button
              onClick={() => setBadgeHidden(true)}
              className="ml-1 h-6 w-6 rounded-full bg-white text-brand-ink shadow flex items-center justify-center hover:bg-gray-100"
              aria-label="Hide campaign badge"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Modal ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-title"
          >
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-brand-blue-700/70 backdrop-blur-md"
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            {/* Card */}
            <motion.div
              className="relative w-full max-w-5xl max-h-[94vh] overflow-y-auto overflow-x-hidden rounded-3xl shadow-[0_30px_120px_-20px_rgb(23_105_224/0.6)] bg-gradient-to-br from-brand-blue-700 via-brand-blue-700 to-brand-blue-600 text-white"
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.82, y: 60, rotateX: 12 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0, rotateX: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 40 }}
              transition={{ type: 'spring', stiffness: 210, damping: 22 }}
              style={{ transformPerspective: 1200 }}
            >
              {/* Glows */}
              <div className="pointer-events-none absolute -top-32 -right-24 h-80 w-80 rounded-full bg-brand-yellow-400/25 blur-3xl mix-blend-screen" aria-hidden />
              <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-brand-rose-300/30 blur-3xl" aria-hidden />
              <FloatingCrosses reduced={reduced} />

              {/* Close */}
              <button
                ref={closeBtn}
                onClick={close}
                className="absolute top-3 right-3 z-20 h-10 w-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-yellow-400"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-0">
                {/* ── Flyer column ── */}
                <div className="relative p-5 sm:p-7 md:pr-3 flex items-center justify-center">
                  <motion.div
                    className="relative w-full max-w-[300px] sm:max-w-[340px] md:max-w-none"
                    initial={reduced ? false : { rotate: -8, x: -40, opacity: 0 }}
                    animate={reduced ? undefined : { rotate: -2.5, x: 0, opacity: 1, y: [0, -8, 0] }}
                    transition={reduced ? undefined : {
                      rotate: { type: 'spring', stiffness: 120, damping: 14, delay: 0.15 },
                      x: { type: 'spring', stiffness: 120, damping: 14, delay: 0.15 },
                      opacity: { duration: 0.4, delay: 0.15 },
                      y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 },
                    }}
                  >
                    <div className="relative aspect-[1414/2000] w-full overflow-hidden rounded-2xl ring-4 ring-white/90 shadow-2xl bg-white">
                      <Image
                        src={c.flyer_url}
                        alt={`${c.title} ${c.title_accent} — ${c.subtitle}`}
                        fill
                        sizes="(max-width: 768px) 80vw, 420px"
                        className="object-cover"
                        priority
                      />
                      {/* Shine sweep */}
                      {!reduced && (
                        <motion.div
                          className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-20deg]"
                          animate={{ x: ['0%', '320%'] }}
                          transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 3.2, ease: 'easeInOut', delay: 0.8 }}
                          aria-hidden
                        />
                      )}
                    </div>
                    {/* Date seal */}
                    <motion.div
                      className="absolute -bottom-5 -right-3 sm:-right-5 rounded-full bg-white text-brand-blue-700 shadow-xl ring-4 ring-brand-yellow-400 w-24 h-24 sm:w-28 sm:h-28 flex flex-col items-center justify-center text-center"
                      initial={reduced ? false : { scale: 0, rotate: -90 }}
                      animate={reduced ? undefined : { scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.55 }}
                    >
                      <CalendarDays className="h-5 w-5 mb-0.5" />
                      <span className="text-[11px] font-bold leading-none">DU {dayLabel(start)}</span>
                      <span className="text-lg sm:text-xl font-black leading-none">AU {end.getDate()}</span>
                      <span className="text-[10px] font-extrabold uppercase tracking-wide">
                        {sameMonth ? MONTHS_FR[end.getMonth()] : `${MONTHS_FR[start.getMonth()]}–${MONTHS_FR[end.getMonth()]}`} {end.getFullYear()}
                      </span>
                    </motion.div>
                  </motion.div>
                </div>

                {/* ── Content column ── */}
                <div className="relative p-5 pt-8 sm:p-8 md:pl-4 flex flex-col">
                  <motion.div
                    initial="hidden"
                    animate="show"
                    variants={{ show: { transition: { staggerChildren: reduced ? 0 : 0.07, delayChildren: reduced ? 0 : 0.2 } } }}
                    className="flex flex-col"
                  >
                    <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="flex flex-wrap items-center gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-yellow-400 text-brand-ink px-3 py-1 text-xs font-bold uppercase tracking-wider shadow">
                        <span className="relative flex h-2 w-2">
                          {!reduced && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />}
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-rose-500" />
                        </span>
                        {statusPill}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-white/90">
                        <Sparkles className="h-3.5 w-3.5 text-brand-yellow-300" /> Hope Clinic · CMFI Health Care
                      </span>
                    </motion.div>

                    <motion.h2
                      id="campaign-title"
                      variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                      className="font-black uppercase leading-[0.92] tracking-tight text-4xl sm:text-5xl lg:text-6xl"
                    >
                      {c.title}{' '}
                      <span className="bg-gradient-to-r from-brand-yellow-300 via-brand-yellow-400 to-brand-yellow-500 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(255,214,10,0.35)]">
                        {c.title_accent}
                      </span>
                    </motion.h2>
                    <motion.p variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mt-2 text-sm sm:text-base font-semibold text-white/95">
                      {c.subtitle}
                    </motion.p>

                    <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-4 rounded-2xl bg-white/95 text-brand-ink px-4 py-3 shadow-lg">
                      <p className="text-[11px] font-black uppercase tracking-[0.2em] text-brand-ink/70">Thème · Theme</p>
                      <p className="text-base sm:text-lg font-bold text-brand-blue-700 leading-snug">{c.theme}</p>
                      {c.theme_translation && <p className="text-xs italic text-brand-body">{c.theme_translation}</p>}
                    </motion.div>

                    <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
                      <HeartbeatLine reduced={reduced} />
                    </motion.div>

                    {/* Countdown */}
                    {countdown && (
                      <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="flex items-end gap-3 flex-wrap">
                        <div className="mr-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-yellow-300">
                            {status.phase === 'upcoming' ? 'Starts in' : 'Ends in'}
                          </p>
                          <p className="text-xs text-white/95">{status.phase === 'upcoming' ? 'Commence dans' : 'Se termine dans'}</p>
                        </div>
                        <TimeBox value={countdown.days} label="days" />
                        <TimeBox value={countdown.hours} label="hrs" />
                        <TimeBox value={countdown.minutes} label="min" />
                        <TimeBox value={countdown.seconds} label="sec" />
                      </motion.div>
                    )}

                    {/* Highlight ribbon */}
                    <motion.div
                      variants={{ hidden: { opacity: 0, scale: 0.9 }, show: { opacity: 1, scale: 1 } }}
                      className="mt-5 inline-flex self-start items-center gap-2 rounded-2xl border-2 border-brand-yellow-400 bg-brand-blue-700/70 px-4 py-2 shadow-[0_0_30px_rgba(255,214,10,0.25)]"
                    >
                      <Stethoscope className="h-5 w-5 text-brand-yellow-300" />
                      <span className="text-sm sm:text-base font-bold">{c.highlight}</span>
                      <span className="text-sm sm:text-base font-black uppercase text-brand-yellow-300">{c.highlight_accent}</span>
                    </motion.div>

                    {/* Services */}
                    <motion.ul
                      variants={{ show: { transition: { staggerChildren: reduced ? 0 : 0.035 } } }}
                      className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5"
                    >
                      {c.services.map(s => (
                        <motion.li
                          key={s}
                          variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}
                          className="flex items-center gap-2 text-sm text-white/90"
                        >
                          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-brand-yellow-300" /> {s}
                        </motion.li>
                      ))}
                    </motion.ul>

                    {c.badge_text && (
                      <motion.p variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mt-3 text-xs font-bold uppercase tracking-wider text-brand-blue-50">
                        ✚ {c.badge_text}
                      </motion.p>
                    )}

                    {/* Location */}
                    <motion.div variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="mt-4 flex items-start gap-3 rounded-2xl bg-white/10 border border-white/15 p-3">
                      <div className="h-9 w-9 rounded-xl bg-brand-yellow-400 text-brand-ink flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold uppercase tracking-wide">{c.location}</p>
                        <p className="text-xs text-white/95">{c.location_detail}</p>
                      </div>
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                        className="self-center inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1.5 text-xs font-semibold transition-colors">
                        <Navigation className="h-3.5 w-3.5" /> Directions
                      </a>
                    </motion.div>

                    {/* CTAs */}
                    <motion.div variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                      <Link
                        href={c.cta_url || '/booking'}
                        onClick={close}
                        className="group relative inline-flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-brand-yellow-400 to-brand-yellow-500 px-5 py-3.5 font-extrabold text-brand-ink shadow-lg hover:shadow-[0_10px_30px_rgba(255,214,10,0.45)] transition-shadow"
                      >
                        {!reduced && (
                          <motion.span
                            className="absolute inset-y-0 -left-1/3 w-1/3 bg-white/50 skew-x-[-20deg]"
                            animate={{ x: ['0%', '450%'] }}
                            transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2.4 }}
                            aria-hidden
                          />
                        )}
                        <span className="relative">{c.cta_label}</span>
                        <ArrowRight className="relative h-5 w-5 group-hover:translate-x-1 transition-transform" />
                      </Link>
                      {primaryPhone && (
                        <a href={telHref(primaryPhone)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-brand-blue-700 px-4 py-3.5 font-bold hover:bg-gray-100 transition-colors">
                          <Phone className="h-5 w-5" /> <span className="sm:hidden lg:inline">Call</span>
                        </a>
                      )}
                      {waNumber && (
                        <a href={waHref(waNumber, waText)} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-success text-success-ink px-4 py-3.5 font-bold hover:brightness-105 transition-colors">
                          <MessageCircle className="h-5 w-5" /> <span className="sm:hidden lg:inline">WhatsApp</span>
                        </a>
                      )}
                    </motion.div>

                    {/* Footer row */}
                    <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-white/95">
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {c.phones.map(p => (
                          <a key={p} href={telHref(p)} className="hover:text-brand-yellow-300 font-semibold tabular-nums">{p}</a>
                        ))}
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={share} className="inline-flex items-center gap-1 hover:text-brand-yellow-300 font-semibold">
                          <Share2 className="h-3.5 w-3.5" /> {shared ? 'Link copied!' : 'Share'}
                        </button>
                        <button onClick={close} className="underline underline-offset-2 hover:text-white">Not now</button>
                      </div>
                    </motion.div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
