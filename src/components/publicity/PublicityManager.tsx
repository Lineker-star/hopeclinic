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

  // Load the feed (and again on pull-to-refresh / back online)
  useEffect(() => {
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
    if (!isPreview && settings.max_per_visit > 0 && shownThisVisit() >= settings.max_per_visit) { setFinished(true); return; }
    const next = eligible.find(a => !shown.current.has(a.id) && (isPreview || dueByFrequency(a.rules.frequency, readStored(a))));
    if (!next) { setFinished(true); return; }
    shown.current.add(next.id);
    if (!isPreview) { markSeen(next); track(next.id, 'view'); }
    setCurrent(next);
  }, [eligible, feed, isPreview, settings.max_per_visit]);

  /** Show every due blocking publicity in one slideshow (carousel mode). */
  const openCarousel = useCallback((all: boolean) => {
    clearTimer();
    const list = eligible.filter(a => isBlocking(a.design.layout) && (all || isPreview || (!shown.current.has(a.id) && dueByFrequency(a.rules.frequency, readStored(a)))));
    if (!list.length) { if (!all) showNext(); return; }
    list.forEach(a => { shown.current.add(a.id); if (!isPreview && !all) markSeen(a); });
    if (!isPreview) track(list[0].id, 'view');
    setCarousel({ list, index: 0 });
  }, [eligible, isPreview, showNext]);

  // Start: after the main campaign pop-up (if it opens), else after the first delay
  useEffect(() => {
    if (started.current || !feed || !ctx || !campaignReady || (!settings.enabled && !isPreview)) return;
    if (!eligible.length) return;
    started.current = true;
    const begin = () => (settings.mode === 'carousel' ? openCarousel(false) : showNext());
    if (isPreview) { timer.current = setTimeout(begin, 400); return; }
    const first = eligible[0];
    const campaignWillOpen = settings.wait_for_main_campaign && campaignStatus(campaign).live && !path.startsWith('/booking') && shouldAutoOpen(campaign);
    if (!campaignWillOpen) { timer.current = setTimeout(begin, first.rules.delay_seconds * 1000); return; }
    let opened = false;
    const onOpened = () => { opened = true; clearTimer(); };
    const onClosed = () => { clearTimer(); timer.current = setTimeout(begin, Math.max(3, settings.gap_seconds / 2) * 1000); };
    window.addEventListener('hc:campaign-opened', onOpened);
    window.addEventListener('hc:campaign-closed', onClosed, { once: true });
    detach.current = () => { window.removeEventListener('hc:campaign-opened', onOpened); window.removeEventListener('hc:campaign-closed', onClosed); };
    // If the campaign pop-up never opens (blocked, already closed elsewhere), go on anyway
    timer.current = setTimeout(() => { if (!opened) begin(); }, (campaign.show_after_seconds + 6) * 1000);
  }, [feed, ctx, campaignReady, settings, eligible, isPreview, campaign, path, showNext, openCarousel]);

  useEffect(() => () => { clearTimer(); detach.current?.(); }, []);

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
              className="flex items-center gap-2 rounded-full bg-white text-[#0F2340] pl-1.5 pr-3.5 py-1.5 shadow-xl ring-2 ring-[#C8102E]/60 text-sm font-bold">
              <span className="relative w-8 h-8 rounded-full bg-[#C8102E] text-white flex items-center justify-center">
                <Megaphone className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-[#F5C842] text-[#0F2340] text-[10px] font-black flex items-center justify-center px-1">{reopenable.length}</span>
              </span>
              {lang === 'fr' ? 'Annonces' : 'Announcements'}
            </button>
            <button type="button" onClick={() => setReopenHidden(true)} aria-label="Hide" className="ml-1 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-[#0F2340]"><X className="w-3.5 h-3.5" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
