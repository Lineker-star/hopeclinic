'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';
import { splitPath } from '@/components/app/AppShell';
import { useCampaign } from '@/hooks/useSiteSettings';
import { campaignStatus } from '@/lib/site-settings';
import { shouldAutoOpen } from '@/components/campaign/CampaignPopup';
import {
  normalizePublicity, normalizeSettings, matchesTarget, isBlocking, seenKey, dueByFrequency, sortPublicities,
  DEFAULT_PUB_SETTINGS, type Publicity, type PublicitySettings,
} from '@/lib/publicity';
import PublicityView from './PublicityView';

type Feed = { settings: PublicitySettings; ads: Publicity[] };

const COUNT_KEY = 'hc_pub_count';

function readStored(p: Publicity) {
  try { return { local: localStorage.getItem(seenKey(p)), session: sessionStorage.getItem(seenKey(p)) }; } catch { return { local: null, session: null }; }
}
function markSeen(p: Publicity) {
  try {
    if (p.rules.frequency === 'session') sessionStorage.setItem(seenKey(p), '1');
    else if (p.rules.frequency !== 'always') localStorage.setItem(seenKey(p), String(Date.now()));
    sessionStorage.setItem(COUNT_KEY, String(Number(sessionStorage.getItem(COUNT_KEY) ?? '0') + 1));
  } catch { /* private mode */ }
}
function shownThisVisit() {
  try { return Number(sessionStorage.getItem(COUNT_KEY) ?? '0'); } catch { return 0; }
}

/** ?pub_debug=1 logs every rotation decision to the console (for support) */
let debugOn = false;
const dbg = (...a: unknown[]) => { if (debugOn) console.log('[pub]', Math.round(performance.now() / 100) / 10, ...a); };

const tracked = new Set<string>();
function track(id: string, kind: 'view' | 'click' | 'close') {
  const k = `${id}:${kind}`;
  if (kind !== 'click' && tracked.has(k)) return;
  tracked.add(k);
  fetch('/api/publicities/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, kind }), keepalive: true }).catch(() => {});
}

/**
 * Shows the publicities created in Admin → Publicities, one after the other (sequence)
 * or together in a slideshow (carousel), after the main campaign pop-up has been closed.
 * Preview from the admin: ?ad_preview=<id> (that publicity) or ?ad_preview=all.
 */
export default function PublicityManager() {
  const pathname = usePathname() ?? '/';
  const { path, locale } = splitPath(pathname);
  const lang = locale === 'fr' ? 'fr' : 'en';
  const { campaign, ready: campaignReady } = useCampaign();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [ctx, setCtx] = useState<{ app: boolean; mobile: boolean } | null>(null);
  const [current, setCurrent] = useState<Publicity | null>(null);
  const [carousel, setCarousel] = useState<{ list: Publicity[]; index: number } | null>(null);
  const started = useRef(false);
  const detach = useRef<(() => void) | null>(null);
  const [finished, setFinished] = useState(false);
  const [reopenHidden, setReopenHidden] = useState(false);
  const shown = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const repeating = useRef(false);               // reminder rounds ignore "already seen"
  const pathRef = useRef(path);
  const roundRef = useRef<((first: boolean) => void) | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { pathRef.current = path; }, [path]);
  // Is the main campaign pop-up open, or already closed on this page load? (it can open before our feed loads)
  const mainState = useRef<'none' | 'open' | 'closed'>('none');
  useEffect(() => {
    const o = () => { mainState.current = 'open'; };
    const c = () => { mainState.current = 'closed'; };
    window.addEventListener('hc:campaign-opened', o);
    window.addEventListener('hc:campaign-closed', c);
    return () => { window.removeEventListener('hc:campaign-opened', o); window.removeEventListener('hc:campaign-closed', c); };
  }, []);

  // Load the feed (and again on pull-to-refresh / back online)
  useEffect(() => {
    debugOn = new URLSearchParams(window.location.search).has('pub_debug');
    dbg('mount');
    const pid = new URLSearchParams(window.location.search).get('ad_preview');
    setPreviewId(pid);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device facts after mount
    setCtx({ app: document.documentElement.dataset.app === '1', mobile: window.matchMedia('(max-width: 767px)').matches });
    const load = async () => {
      try {
        if (pid) {
          // Admins can preview drafts and paused publicities too
          const r = await fetch('/api/admin/publicities', { cache: 'no-store' });
          if (r.ok) {
            const d = await r.json() as { ads: unknown[] };
            const pub = await fetch('/api/publicities').then(x => x.json()).catch(() => ({}));
            const ads = (d.ads ?? []).map(normalizePublicity);
            setFeed({ settings: normalizeSettings(pub.settings), ads: pid === 'all' ? ads.filter(a => a.status === 'active') : ads.filter(a => a.id === pid) });
            return;
          }
        }
        const r = await fetch('/api/publicities', { cache: 'no-store' });
        const d = await r.json() as { settings?: unknown; ads?: unknown[] };
        setFeed({ settings: normalizeSettings(d.settings ?? DEFAULT_PUB_SETTINGS), ads: sortPublicities((d.ads ?? []).map(normalizePublicity)) });
      } catch { /* no publicities */ }
    };
    load();
    window.addEventListener('hc-refresh', load);
    return () => window.removeEventListener('hc-refresh', load);
  }, []);

  const settings = feed?.settings ?? DEFAULT_PUB_SETTINGS;
  const isPreview = Boolean(previewId);

  // Publicities meant for this page and device
  const eligible = useMemo(() => {
    if (!feed || !ctx) return [];
    if (isPreview) return feed.ads;
    return feed.ads.filter(a => matchesTarget(a, { path, locale, app: ctx.app, mobile: ctx.mobile }));
  }, [feed, ctx, path, locale, isPreview]);

  const clearTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };

  /** Show the next due publicity (sequence mode). */
  const showNext = useCallback(() => {
    clearTimer();
    if (!feed) return;
    const endRound = () => {
      setFinished(true);
      // Reminder: the whole round (main campaign + publicities) again after N minutes
      if (!isPreview && settings.repeat_minutes > 0) timer.current = setTimeout(() => roundRef.current?.(false), settings.repeat_minutes * 60_000);
    };
    if (!isPreview && !repeating.current && settings.max_per_visit > 0 && shownThisVisit() >= settings.max_per_visit) { endRound(); return; }
    const next = eligible.find(a => !shown.current.has(a.id) && (isPreview || repeating.current || dueByFrequency(a.rules.frequency, readStored(a))));
    dbg('showNext', next?.name ?? 'none left', { repeating: repeating.current, eligible: eligible.length });
    if (!next) { endRound(); return; }
    shown.current.add(next.id);
    if (!isPreview) { markSeen(next); track(next.id, 'view'); }
    setCurrent(next);
  }, [eligible, feed, isPreview, settings.max_per_visit, settings.repeat_minutes]);

  /** Show every due blocking publicity in one slideshow (carousel mode). */
  const openCarousel = useCallback((all: boolean) => {
    clearTimer();
    const list = eligible.filter(a => isBlocking(a.design.layout) && (all || isPreview || (!shown.current.has(a.id) && dueByFrequency(a.rules.frequency, readStored(a)))));
    if (!list.length) { if (!all) showNext(); return; }
    list.forEach(a => { shown.current.add(a.id); if (!isPreview && !all) markSeen(a); });
    if (!isPreview) track(list[0].id, 'view');
    setCarousel({ list, index: 0 });
  }, [eligible, isPreview, showNext]);

  /**
   * One round: the main campaign pop-up (when it is live and included, or when it opens by itself),
   * then the publicities one after the other. first = the round that starts when the page loads.
   */
  const startRound = useCallback((first: boolean) => {
    clearTimer();
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    detach.current?.(); detach.current = null;
    const onBooking = pathRef.current.startsWith('/booking');
    if (!first) {
      // Never interrupt a booking, and wait until the visitor is back on the tab
      if (onBooking) { timer.current = setTimeout(() => roundRef.current?.(false), 30_000); return; }
      if (document.hidden) {
        const back = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', back); roundRef.current?.(false); } };
        document.addEventListener('visibilitychange', back);
        detach.current = () => document.removeEventListener('visibilitychange', back);
        return;
      }
      repeating.current = true;
      shown.current.clear();
      setFinished(false);
      setReopenHidden(false);
    }
    const begin = () => (settings.mode === 'carousel' ? openCarousel(false) : showNext());
    if (isPreview) { timer.current = setTimeout(begin, 400); return; }
    const live = campaignStatus(campaign).live && !onBooking;
    const autoOpens = first && live && shouldAutoOpen(campaign);
    const includeMain = settings.include_main_campaign && live;
    const firstDelay = (eligible[0]?.rules.delay_seconds ?? 4) * 1000;
    dbg('round', { first, main: mainState.current, live, autoOpens, includeMain, frequency: campaign.frequency, ads: eligible.length });
    if (first && mainState.current === 'closed') {
      // The visitor already saw and closed the main campaign before we were ready: go on with the publicities
      timer.current = setTimeout(begin, Math.max(3, settings.gap_seconds / 2) * 1000);
      return;
    }
    if (first && mainState.current === 'open') {
      const onClosedNow = () => { clearTimer(); timer.current = setTimeout(begin, Math.max(3, settings.gap_seconds / 2) * 1000); };
      window.addEventListener('hc:campaign-closed', onClosedNow, { once: true });
      detach.current = () => window.removeEventListener('hc:campaign-closed', onClosedNow);
      return;
    }
    if (!includeMain && !(settings.wait_for_main_campaign && autoOpens)) { timer.current = setTimeout(begin, first ? firstDelay : 500); return; }
    let opened = false;
    const onOpened = () => { opened = true; clearTimer(); dbg('main opened'); };
    const onClosed = () => { dbg('main closed'); clearTimer(); timer.current = setTimeout(begin, Math.max(3, settings.gap_seconds / 2) * 1000); };
    window.addEventListener('hc:campaign-opened', onOpened);
    window.addEventListener('hc:campaign-closed', onClosed, { once: true });
    detach.current = () => { window.removeEventListener('hc:campaign-opened', onOpened); window.removeEventListener('hc:campaign-closed', onClosed); };
    const openAfter = first ? campaign.show_after_seconds : 0;
    // The main campaign takes part in every round, even when it would not open by itself
    if (includeMain && !autoOpens) openTimer.current = setTimeout(() => { if (!first || mainState.current === 'none') { dbg('open main'); window.dispatchEvent(new Event('hc:open-campaign')); } }, openAfter * 1000 + 300);
    // If the campaign pop-up never opens (blocked, already open), go on anyway
    timer.current = setTimeout(() => { if (!opened) begin(); }, (openAfter + 6) * 1000);
  }, [settings, isPreview, campaign, eligible, openCarousel, showNext]);
  useEffect(() => { roundRef.current = startRound; }, [startRound]);

  // Start once everything has loaded
  useEffect(() => {
    if (started.current || !feed || !ctx || !campaignReady || (!settings.enabled && !isPreview)) return;
    const mainInRound = settings.include_main_campaign && campaignStatus(campaign).live;
    if (!eligible.length && !(mainInRound && settings.repeat_minutes > 0)) return;
    started.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first round sets no state synchronously
    startRound(true);
  }, [feed, ctx, campaignReady, settings, eligible, isPreview, campaign, startRound]);

  useEffect(() => () => { dbg('unmount'); clearTimer(); if (openTimer.current) clearTimeout(openTimer.current); detach.current?.(); }, []);

  /* Closing → next one after the gap */
  const closeCurrent = useCallback((clicked: boolean) => {
    if (current && !isPreview) track(current.id, clicked ? 'click' : 'close');
    setCurrent(null);
    clearTimer();
    timer.current = setTimeout(showNext, Math.max(1, settings.gap_seconds) * 1000);
  }, [current, isPreview, settings.gap_seconds, showNext]);

  // Auto-close
  useEffect(() => {
    if (!current || !current.rules.auto_close_seconds) return;
    const t = setTimeout(() => closeCurrent(false), current.rules.auto_close_seconds * 1000);
    return () => clearTimeout(t);
  }, [current, closeCurrent]);

  /* Carousel controls */
  const go = useCallback((delta: number) => setCarousel(c => {
    if (!c) return c;
    const index = (c.index + delta + c.list.length) % c.list.length;
    if (!isPreview) track(c.list[index].id, 'view');
    return { ...c, index };
  }), [isPreview]);
  const select = (i: number) => setCarousel(c => (c ? { ...c, index: i } : c));
  useEffect(() => {
    if (!carousel || carousel.list.length < 2 || !settings.carousel_seconds) return;
    const t = setTimeout(() => go(1), settings.carousel_seconds * 1000);
    return () => clearTimeout(t);
  }, [carousel, settings.carousel_seconds, go]);
  const closeCarousel = (clicked: boolean) => {
    if (carousel && !isPreview) track(carousel.list[carousel.index].id, clicked ? 'click' : 'close');
    setCarousel(null);
    // Then the non-blocking ones (corner cards, banners) one after the other
    clearTimer();
    timer.current = setTimeout(showNext, Math.max(1, settings.gap_seconds) * 1000);
  };

  // Body scroll lock while a blocking pop-up is open
  const blockingOpen = Boolean(carousel) || Boolean(current && isBlocking(current.design.layout));
  useEffect(() => {
    if (!blockingOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [blockingOpen]);

  const reopenable = eligible.filter(a => isBlocking(a.design.layout));
  const showReopen = settings.show_reopen_button && settings.enabled && finished && !current && !carousel && !reopenHidden && reopenable.length > 0 && !path.startsWith('/booking');

  const slide = carousel ? carousel.list[carousel.index] : null;

  return (
    <>
      <AnimatePresence mode="wait">
        {slide && (
          <PublicityView key={`c-${slide.id}`} ad={slide} lang={lang} onClose={() => closeCarousel(false)} onClick={() => closeCarousel(true)}
            index={carousel!.index} total={carousel!.list.length} onPrev={() => go(-1)} onNext={() => go(1)} onSelect={select} />
        )}
        {!slide && current && (
          <PublicityView key={`s-${current.id}`} ad={current} lang={lang} onClose={() => closeCurrent(false)} onClick={() => closeCurrent(true)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReopen && (
          <motion.div className="pub-reopen fixed left-4 z-[54] flex items-center" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <button type="button" onClick={() => openCarousel(true)}
              className="flex items-center gap-2 rounded-full bg-white text-brand-ink pl-1.5 pr-3.5 py-1.5 shadow-xl ring-2 ring-brand-yellow-400 text-sm font-bold">
              <span className="relative w-8 h-8 rounded-full bg-brand-yellow-400 text-brand-ink flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-brand-yellow-400 text-brand-ink text-[10px] font-black flex items-center justify-center px-1">{reopenable.length}</span>
              </span>
              {lang === 'fr' ? 'Annonces' : 'Announcements'}
            </button>
            <button type="button" onClick={() => setReopenHidden(true)} aria-label="Hide" className="ml-1 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-brand-ink"><X className="w-3.5 h-3.5" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
