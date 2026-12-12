'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, WifiOff, Wifi } from 'lucide-react';
import type { AppStrings } from '@/lib/app-i18n';

/**
 * Ask every live view to reload its data now (pull-to-refresh, back online…).
 * Listeners: useSupabaseRealtime, useSiteSettings, AppHome, My appointments.
 */
export function triggerRefresh() {
  window.dispatchEvent(new Event('hc-refresh'));
}

/** Short vibration on supported phones, like native tab bars. */
export function haptic(ms = 8) {
  try { (navigator as Navigator & { vibrate?: (p: number) => boolean }).vibrate?.(ms); } catch { /* not supported */ }
}

const THRESHOLD = 72;

/** Native-style pull to refresh (app mode, touch screens). */
export function PullToRefresh({ t }: { t: AppStrings }) {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    if (document.documentElement.dataset.app !== '1') return;
    const onStart = (e: TouchEvent) => {
      // Only from the very top, and not inside a scrollable panel or a form field
      const target = e.target as HTMLElement | null;
      if (window.scrollY > 0 || busy || target?.closest('input, textarea, select, [data-no-pull], .overflow-y-auto, .overflow-auto')) { start.current = null; return; }
      start.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current === null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) { pullRef.current = 0; setPull(0); return; }
      const v = Math.min(120, dy * 0.5);
      if (pullRef.current < THRESHOLD && v >= THRESHOLD) haptic(10);
      pullRef.current = v;
      setPull(v);
    };
    const onEnd = async () => {
      if (start.current === null) return;
      start.current = null;
      if (pullRef.current >= THRESHOLD) {
        setBusy(true);
        setPull(THRESHOLD);
        triggerRefresh();
        router.refresh();
        await new Promise(r => setTimeout(r, 900));
        setBusy(false);
      }
      pullRef.current = 0;
      setPull(0);
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [busy, router]);

  if (!pull && !busy) return null;
  const ready = pull >= THRESHOLD;
  return (
    <div className="app-ptr fixed left-1/2 z-[55] -translate-x-1/2 pointer-events-none" style={{ transform: `translate(-50%, ${Math.min(pull, THRESHOLD) - 12}px)` }} aria-live="polite">
      <div className="flex items-center gap-2 bg-white text-brand-ink rounded-full shadow-lg border border-brand-blue-100 pl-2.5 pr-3.5 py-2 text-xs font-bold">
        <RefreshCw className={`w-4 h-4 text-brand-blue-600 ${busy ? 'animate-spin' : ''}`} style={busy ? undefined : { transform: `rotate(${pull * 3}deg)` }} />
        {busy ? t.refreshing : ready ? t.release : t.pull}
      </div>
    </div>
  );
}

/** "You are offline" strip; refreshes everything when the connection comes back. */
export function OfflineBanner({ t }: { t: AppStrings }) {
  const [state, setState] = useState<'online' | 'offline' | 'back'>('online');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = () => { clearTimeout(timer); setState('offline'); };
    const on = () => { setState('back'); triggerRefresh(); timer = setTimeout(() => setState('online'), 2500); };
    if (!navigator.onLine) off();
    window.addEventListener('offline', off);
    window.addEventListener('online', on);
    return () => { clearTimeout(timer); window.removeEventListener('offline', off); window.removeEventListener('online', on); };
  }, []);
  if (state === 'online') return null;
  return (
    <div role="status" className={`app-offline fixed inset-x-0 z-[49] text-center text-xs font-semibold py-1.5 ${state === 'offline' ? 'bg-brand-muted text-white' : 'bg-emerald-600 text-white'}`}>
      <span className="inline-flex items-center gap-1.5">
        {state === 'offline' ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
        {state === 'offline' ? t.offline : t.backOnline}
      </span>
    </div>
  );
}
