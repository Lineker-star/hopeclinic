'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Stethoscope, CalendarPlus, CalendarCheck, LayoutGrid, ChevronLeft, Phone, Share2, Download, X, RefreshCw } from 'lucide-react';
import { routing } from '@/i18n/routing';
import { APP, appLang } from '@/lib/app-i18n';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref } from '@/lib/site-settings';
import { isStandalone, isIos } from '@/lib/push-client';
import { loadAppointments, nextAppointment } from '@/lib/my-appointments';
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
  const t = APP[lang];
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
      <a href={`${prefix || '/'}?app=1`} className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[80] flex items-center gap-2 bg-[#0F2340] text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-2xl">
        <LayoutGrid className="w-4 h-4" /> {lang === 'fr' ? 'Retour à l’application' : 'Back to the app'}
      </a>
    );
  }

  return (
    <div className="app-only" translate={lang === 'fr' ? 'no' : undefined}>
      <PullToRefresh t={t} />
      <OfflineBanner t={t} />
      {/* Top app bar */}
      <header className="app-topbar fixed top-0 inset-x-0 z-50 bg-[#0F2340]/95 backdrop-blur-md text-white shadow-[0_1px_0_rgba(255,255,255,0.06)]">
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
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${active(it.href) ? 'bg-white text-[#0F2340]' : 'text-white/80 hover:bg-white/10'}`}>
                <it.icon className="w-4 h-4" /> {it.label}
              </Link>
            ))}
          </nav>

          {canShare && !isTab && (
            <button type="button" onClick={share} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10" aria-label={t.share}>
              <Share2 className="w-5 h-5" />
            </button>
          )}
          <a href={telHref(info.emergency_phone)} className="flex items-center gap-1.5 h-9 pl-2.5 pr-3 rounded-full bg-[#C8102E] text-white text-xs font-bold shadow-md active:scale-95 transition-transform" aria-label={`${t.emergency} ${info.emergency_phone}`}>
            <Phone className="w-4 h-4" /> <span>{t.emergency}</span>
          </a>
        </div>
      </header>

      {/* Bottom tab bar (phones and tablets) */}
      <nav className="app-tabbar lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-[#E3E9F7] shadow-[0_-8px_24px_rgba(15,35,64,0.08)]" aria-label="App">
        <ul className="grid grid-cols-5 h-16 max-w-xl mx-auto">
          {items.map(it => {
            const on = active(it.href);
            const href = `${prefix}${it.href === '/' ? '' : it.href}` || '/';
            if (it.primary) {
              return (
                <li key={it.href} className="flex justify-center">
                  <Link href={href} onClick={() => { haptic(); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="-mt-5 flex flex-col items-center gap-0.5" aria-current={on ? 'page' : undefined}>
                    <span className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#C8102E]/30 ring-4 ring-white active:scale-95 transition-transform ${on ? 'bg-[#0F2340]' : 'bg-gradient-to-br from-[#C8102E] to-[#E8485F]'}`}>
                      <it.icon className="w-6 h-6" />
                    </span>
                    <span className={`text-[11px] font-bold ${on ? 'text-[#0F2340]' : 'text-[#C8102E]'}`}>{it.label}</span>
                  </Link>
                </li>
              );
            }
            return (
              <li key={it.href}>
                <Link href={href} onClick={() => { haptic(); if (on) window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-current={on ? 'page' : undefined}
                  className={`relative h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${on ? 'text-[#0F2340]' : 'text-[#8896B3]'}`}>
                  <span className={`relative flex items-center justify-center w-12 h-7 rounded-full transition-colors ${on ? 'bg-[#E8EEFB]' : ''}`}>
                    <it.icon className="w-[22px] h-[22px]" strokeWidth={on ? 2.4 : 2} />
                    {it.dot && <span className="absolute top-0.5 right-2.5 w-2 h-2 rounded-full bg-[#C8102E] ring-2 ring-white" />}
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
  const t = APP[appLang(locale)];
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
      <div className="flex items-center gap-3 bg-[#0F2340] text-white rounded-2xl p-3 shadow-2xl">
        <span className="w-11 h-11 rounded-xl bg-white flex items-center justify-center shrink-0">
          <Image src="/icons/icon-192.png" alt="" width={30} height={30} />
        </span>
        <p className="flex-1 text-xs leading-snug">{t.banner}</p>
        {canPrompt && !isIos() ? (
          <button type="button" onClick={async () => { if (await prompt()) setShow(false); }} className="bg-[#D4A017] text-[#0F2340] text-xs font-bold px-3 py-2 rounded-lg">{t.bannerBtn}</button>
        ) : (
          <Link href={`${prefix}/app`} className="bg-[#D4A017] text-[#0F2340] text-xs font-bold px-3 py-2 rounded-lg inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />{t.bannerBtn}</Link>
        )}
        <button type="button" onClick={dismiss} className="p-1.5 text-white/60 hover:text-white" aria-label={t.later}><X className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

/** Tells the user when a new version of the app is ready, and applies it on tap. */
export function UpdateToast() {
  const pathname = usePathname() ?? '/';
  const t = APP[appLang(splitPath(pathname).locale)];
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let reg: ServiceWorkerRegistration | undefined;
    const watch = (r: ServiceWorkerRegistration) => {
      if (r.waiting && navigator.serviceWorker.controller) setWaiting(r.waiting);
      r.addEventListener('updatefound', () => {
        const nw = r.installing;
        nw?.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(nw); });
      });
    };
    navigator.serviceWorker.getRegistration('/').then(r => { if (r) { reg = r; watch(r); } });
    let reloaded = false;
    // Reload only when a new version replaces an old one — not when the worker first takes
    // control on a first visit (that reload restarted the page and its pop-ups after ~10 s)
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onChange = () => { if (hadController && !reloaded) { reloaded = true; window.location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    // Check for a new version when the app comes back to the foreground
    const onVisible = () => { if (document.visibilityState === 'visible') reg?.update().catch(() => {}); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { navigator.serviceWorker.removeEventListener('controllerchange', onChange); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  if (!waiting) return null;
  return (
    <div className="fixed inset-x-3 z-[70] app-toast" role="status">
      <div className="max-w-md mx-auto flex items-center gap-3 bg-[#0F2340] text-white rounded-2xl px-4 py-3 shadow-2xl">
        <RefreshCw className="w-5 h-5 text-[#D4A017] shrink-0" />
        <p className="flex-1 text-sm">{t.updateReady}</p>
        <button type="button" onClick={() => waiting.postMessage({ type: 'SKIP_WAITING' })} className="bg-white text-[#0F2340] text-sm font-bold px-3 py-1.5 rounded-lg">{t.updateBtn}</button>
      </div>
    </div>
  );
}
