'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Stethoscope, CalendarPlus, CalendarCheck, LayoutGrid, ChevronLeft, Phone, Share2, Download, X, RefreshCw } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { APP, appLang } from '@/lib/app-i18n';
import { useHomeWords } from '@/components/home/HomeContent';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { isStandalone, isIos } from '@/lib/push-client';
import { loadAppointments, nextAppointment } from '@/lib/my-appointments';
import { BUILD_ID } from '@/lib/build';
import { PullToRefresh, OfflineBanner, haptic } from './AppExtras';

/** "/fr/doctors/x" → { locale: 'fr', path: '/doctors/x', prefix: '/fr' } */
export function splitPath(pathname: string) {
  const seg = pathname.split('/')[1] ?? '';
  if ((routing.locales as readonly string[]).includes(seg)) {
    const prefix = seg === routing.defaultLocale ? '' : `/${seg}`;
    return { locale: seg, path: pathname.slice(seg.length + 1) || '/', prefix };
  }
  return { locale: routing.defaultLocale as string, path: pathname || '/', prefix: '' };
}

const TABS = ['/', '/doctors', '/booking', '/my-appointments', '/more'];

/* ── Install prompt (Chrome / Edge / Android) shared across components ── */
type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferredPrompt: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e as BIPEvent; listeners.forEach(l => l()); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; localStorage.setItem('hc_installed', '1'); listeners.forEach(l => l()); });
}
export function useInstallPrompt() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force(n => n + 1); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  return {
    canPrompt: Boolean(deferredPrompt),
    prompt: async () => {
      if (!deferredPrompt) return false;
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null; listeners.forEach(l => l());
      return outcome === 'accepted';
    },
  };
}

/** Page titles for the app bar. */
function titleFor(path: string, t: typeof APP.en) {
  const map: Record<string, string> = {
    '/doctors': t.nav.doctors, '/booking': t.quick.book, '/my-appointments': t.myTitle, '/more': t.moreTitle,
    '/services': t.services, '/about': t.aboutClinic, '/staff': t.staff, '/gallery': t.gallery, '/blog': t.blog,
    '/hope-clinics-network': t.network, '/contact': t.contact, '/dashboard': t.myTitle, '/app': t.install, '/feedback': '⭐', '/privacy': t.privacy,
  };
  const base = '/' + (path.split('/')[1] ?? '');
  return map[path] ?? map[base] ?? 'Hope Clinic Koumé';
}

/**
 * The installed-app chrome: compact top bar and bottom tab bar. Shown only in app mode
 * (installed / standalone, or previewed with ?app=1). The website header and footer are
 * hidden in app mode by CSS (see globals.css, html[data-app]).
 */
export default function AppShell() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { path, prefix, locale } = splitPath(pathname);
  const lang = appLang(locale);
  const t = useHomeWords('app_bar', APP[lang]);
  const info = useSiteInfo();
  const [canShare, setCanShare] = useState(false);
  const [hasUpcoming, setHasUpcoming] = useState(false);
  const [webViewInApp, setWebViewInApp] = useState(false);

  // App mode flag (installed app, or ?app=1 preview kept for the session)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('app');
    const ss = sessionStorage;
    if (q === '1') { ss.setItem('hc_app_preview', '1'); ss.removeItem('hc_web_view'); }
    if (q === '0') { ss.removeItem('hc_app_preview'); ss.setItem('hc_web_view', '1'); }
    const on = (isStandalone() && ss.getItem('hc_web_view') !== '1') || ss.getItem('hc_app_preview') === '1';
    document.documentElement.dataset.app = on ? '1' : '0';
    setWebViewInApp(isStandalone() && !on);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability check after mount
    setCanShare(typeof navigator.share === 'function');
  }, []);

  useEffect(() => {
    const check = () => setHasUpcoming(Boolean(nextAppointment(loadAppointments())));
    check();
    window.addEventListener('hc-appointments', check);
    return () => window.removeEventListener('hc-appointments', check);
  }, [pathname]);

  // Clear the app icon badge when the app is opened
  useEffect(() => {
    (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.().catch(() => {});
  }, [pathname]);

  const isTab = TABS.includes(path);
  const active = (tab: string) => (tab === '/' ? path === '/' : path === tab || path.startsWith(`${tab}/`) || (tab === '/my-appointments' && path === '/dashboard'));
  const share = () => navigator.share?.({ title: document.title, url: window.location.href }).catch(() => {});

  const items = [
    { href: '/', label: t.nav.home, icon: Home },
    { href: '/doctors', label: t.nav.doctors, icon: Stethoscope },
    { href: '/booking', label: t.nav.book, icon: CalendarPlus, primary: true },
    { href: '/my-appointments', label: t.nav.visits, icon: CalendarCheck, dot: hasUpcoming },
    { href: '/more', label: t.nav.more, icon: LayoutGrid },
  ];

  if (webViewInApp) {
    // Installed app showing the full website: offer the way back
    return (
      <a href={`${prefix || '/'}?app=1`} className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] flex items-center gap-2 bg-brand-blue-600 text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-2xl">
        <LayoutGrid className="w-4 h-4" /> {lang === 'fr' ? 'Retour à l’application' : 'Back to the app'}
      </a>
    );
  }

  return (
    <div className="app-only" translate={lang === 'fr' ? 'no' : undefined}>
      <PullToRefresh t={t} />
      <OfflineBanner t={t} />
      {/* Top app bar */}
      <header className="app-topbar fixed top-0 inset-x-0 z-50 bg-brand-blue-600/95 backdrop-blur-md text-white shadow-[0_1px_0_rgba(255,255,255,0.06)]">
        <div className="h-14 max-w-6xl mx-auto flex items-center gap-2 px-3">
          {isTab ? (
            <Link href={prefix || '/'} className="flex items-center gap-2 shrink-0" aria-label="Hope Clinic Koumé">
              <span className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-sm">
                <Image src="/icons/icon-192.png" alt="" width={26} height={26} priority unoptimized />
              </span>
            </Link>
          ) : (
            <button type="button" onClick={() => (window.history.length > 1 ? router.back() : router.push(prefix || '/'))}
              className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center hover:bg-white/10 active:bg-white/20" aria-label={t.back}>
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}
          <h1 className="flex-1 min-w-0 truncate text-[17px] font-bold tracking-tight lg:flex-none lg:mr-6">{path === '/' ? 'Hope Clinic Koumé' : titleFor(path, t)}</h1>

          {/* Desktop app: tabs in the bar */}
          <nav className="hidden lg:flex flex-1 items-center gap-1" aria-label="App">
            {items.map(it => (
              <Link key={it.href} href={`${prefix}${it.href === '/' ? '' : it.href}` || '/'}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${active(it.href) ? 'bg-white text-brand-ink' : 'text-brand-blue-50 hover:bg-white/10'}`}>
                <it.icon className="w-4 h-4" /> {it.label}
              </Link>
            ))}
          </nav>

          {canShare && !isTab && (
            <button type="button" onClick={share} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10" aria-label={t.share}>
              <Share2 className="w-5 h-5" />
            </button>
          )}
          <a href={telHref(info.emergency_phone)} className="flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full bg-brand-red-500 text-white text-xs font-bold shadow-md active:scale-95 transition-transform" aria-label={`${t.emergency} ${info.emergency_phone}`}>
            <Phone className="w-4 h-4" /> <span>{t.emergency}</span>
          </a>
        </div>
      </header>

      {/* Bottom tab bar (phones and tablets) */}
      <nav className="app-tabbar lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-brand-blue-100 shadow-[0_-8px_24px_rgb(23_105_224/0.12)]" aria-label="App">
        <ul className="grid grid-cols-5 h-16 max-w-xl mx-auto">
          {items.map(it => {
            const on = active(it.href);
            const href = `${prefix}${it.href === '/' ? '' : it.href}` || '/';
            if (it.primary) {
              return (
                <li key={it.href} className="flex justify-center">
                  <Link href={href} onClick={() => { haptic(); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="-mt-5 flex flex-col items-center gap-0.5" aria-current={on ? 'page' : undefined}>
                    <span className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-yellow-500/40 ring-4 ring-white active:scale-95 transition-transform ${on ? 'bg-brand-blue-600 text-white' : 'bg-gradient-to-br from-brand-yellow-400 to-brand-yellow-500 text-brand-ink'}`}>
                      <it.icon className="w-6 h-6" />
                    </span>
                    <span className={`text-[11px] font-bold ${on ? 'text-brand-blue-700' : 'text-brand-ink'}`}>{it.label}</span>
                  </Link>
                </li>
              );
            }
            return (
              <li key={it.href}>
                <Link href={href} onClick={() => { haptic(); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-current={on ? 'page' : undefined}
                  className={`relative h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${on ? 'text-brand-blue-700' : 'text-brand-muted'}`}>
                  <span className={`relative flex items-center justify-center w-12 h-7 rounded-full transition-colors ${on ? 'bg-brand-blue-100' : ''}`}>
                    <it.icon className="w-[22px] h-[22px]" strokeWidth={on ? 2.4 : 2} />
                    {it.dot && <span className="absolute top-0.5 right-2.5 w-2 h-2 rounded-full bg-brand-rose-500 ring-2 ring-white" />}
                  </span>
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Website only: a small invitation to install the app (phones, after the second page view). */
export function InstallBanner() {
  const pathname = usePathname() ?? '/';
  const { locale, prefix } = splitPath(pathname);
  const t = useHomeWords('app_bar', APP[appLang(locale)]);
  const { canPrompt, prompt } = useInstallPrompt();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isStandalone() || pathname.includes('/app') || pathname.startsWith('/admin')) { setShow(false); return; }
    const views = Number(sessionStorage.getItem('hc_views') ?? '0') + 1;
    sessionStorage.setItem('hc_views', String(views));
    const snoozed = Number(localStorage.getItem('hc_install_snooze') ?? '0') > Date.now();
    const small = window.matchMedia('(max-width: 768px)').matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- depends on browser storage and screen size
    setShow(views >= 2 && !snoozed && small && localStorage.getItem('hc_installed') !== '1');
  }, [pathname]);

  if (!show) return null;
  const dismiss = () => { localStorage.setItem('hc_install_snooze', String(Date.now() + 14 * 86_400_000)); setShow(false); };
  return (
    <div className="web-only fixed inset-x-3 bottom-3 z-[60] md:hidden" translate={locale === 'fr' ? 'no' : undefined}>
      <div className="flex items-center gap-3 bg-brand-blue-600 text-white rounded-2xl p-3 shadow-2xl">
        <span className="w-11 h-11 rounded-xl bg-white flex items-center justify-center shrink-0">
          <Image src="/icons/icon-192.png" alt="" width={30} height={30} />
        </span>
        <p className="flex-1 text-xs leading-snug">{t.banner}</p>
        {canPrompt && !isIos() ? (
          <button type="button" onClick={async () => { if (await prompt()) setShow(false); }} className="bg-brand-yellow-400 text-brand-ink text-xs font-bold px-3 py-2 rounded-lg">{t.bannerBtn}</button>
        ) : (
          <Link href={`${prefix}/app`} className="bg-brand-yellow-400 text-brand-ink text-xs font-bold px-3 py-2 rounded-lg inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />{t.bannerBtn}</Link>
        )}
        <button type="button" onClick={dismiss} className="p-1.5 text-brand-blue-50 hover:text-white" aria-label={t.later}><X className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

/**
 * Keeps installed apps up to date without reinstalling:
 *  - checks for a new service worker and a new deployment when the app is opened or
 *    brought back to the screen, and every 20 minutes while it stays open;
 *  - applies the update by reloading at a safe moment: at once if the app was just
 *    reopened, otherwise on the next screen change — never in the middle of a booking.
 */
export function UpdateToast() {
  const pathname = usePathname() ?? '/';
  const t = useHomeWords('app_bar', APP[appLang(splitPath(pathname).locale)]);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const firstPath = useRef(pathname);

  useEffect(() => {
    let reg: ServiceWorkerRegistration | undefined;
    let resumedAt = Date.now();
    let reloaded = false;
    const reload = () => { if (!reloaded) { reloaded = true; window.location.reload(); } };
    const busy = () => {
      const el = document.activeElement as HTMLInputElement | null;
      const typing = Boolean(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && el.value);
      return typing || window.location.pathname.includes('/booking') || document.querySelector('[role=dialog]') !== null;
    };
    const apply = () => {
      if (document.hidden || (Date.now() - resumedAt < 4000 && !busy())) { reload(); return; }
      pendingRef.current = true;
      setPending(true);
    };
    const checkBuild = async () => {
      try {
        const r = await fetch('/api/version', { cache: 'no-store' });
        const { build } = await r.json() as { build?: string };
        if (build && BUILD_ID !== 'dev' && build !== BUILD_ID) apply();
      } catch { /* offline */ }
    };
    const check = () => { reg?.update().catch(() => {}); checkBuild(); };

    const hadController = 'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);
    // A new worker took over (only an update; the very first install must not reload the page)
    const onChange = () => { if (hadController) apply(); };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration('/').then(r => { reg = r; });
      navigator.serviceWorker.addEventListener('controllerchange', onChange);
    }
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      resumedAt = Date.now();
      if (pendingRef.current && !busy()) { reload(); return; }
      check();
    };
    document.addEventListener('visibilitychange', onVisible);
    const first = setTimeout(checkBuild, 3000);
    const every = setInterval(check, 20 * 60_000);
    return () => {
      clearTimeout(first); clearInterval(every);
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Pending update: apply it on the next screen change (a natural pause), except during a booking
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    if (pendingRef.current && !pathname.includes('/booking')) window.location.reload();
  }, [pathname]);

  if (!pending) return null;
  return (
    <div className="fixed inset-x-3 z-[70] app-toast" role="status">
      <div className="max-w-md mx-auto flex items-center gap-3 bg-brand-blue-600 text-white rounded-2xl px-4 py-3 shadow-2xl">
        <RefreshCw className="w-5 h-5 text-brand-yellow-400 shrink-0" />
        <p className="flex-1 text-sm">{t.updateReady}</p>
        <button type="button" onClick={() => window.location.reload()} className="bg-white text-brand-ink text-sm font-bold px-3 py-1.5 rounded-lg">{t.updateBtn}</button>
        <button type="button" onClick={() => setPending(false)} className="p-1 text-brand-blue-50" aria-label={t.later}><X className="w-4 h-4" /></button>
      </div>
    </div>
  );
}
