'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Download, Smartphone } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { isIos, isStandalone } from '@/lib/push-client';
import { useAndroidApp } from '@/hooks/useSiteSettings';
import { APK_DOWNLOAD_PATH } from '@/lib/site-settings';
import { splitPath, useInstallPrompt } from './AppShell';

const isAndroid = () => typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

/* Is a signed .apk published yet? Asked once per page load and shared by every button. */
let apkCheck: Promise<boolean> | null = null;
export function useApkAvailable() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    apkCheck ??= fetch(`${APK_DOWNLOAD_PATH}?check=1`).then(r => r.json()).then(d => Boolean(d.available)).catch(() => false);
    let alive = true;
    apkCheck.then(v => { if (alive) setOk(v); });
    return () => { alive = false; };
  }, []);
  return ok;
}

/** The Android robot head (the lucide set has no Android logo). */
export function AndroidIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.6 9.48l1.84-3.18a.38.38 0 0 0-.66-.38l-1.87 3.23A11.4 11.4 0 0 0 12 8.1c-1.77 0-3.43.39-4.91 1.05L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52ZM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
    </svg>
  );
}

/**
 * What "Get the app" does on this device:
 *  - Android with a published Google Play listing → Google Play
 *  - Chrome / Edge / Samsung Internet → the browser's one-tap install dialog
 *  - Android without that dialog → the signed .apk (when published)
 *  - otherwise (iPhone Safari, Firefox…) → the /app page with the steps
 * The buttons are shown to every visitor and hidden only inside the installed app itself.
 */
export function useInstallAction() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { prefix, locale } = splitPath(pathname);
  const lang = appLang(locale);
  const t = APP[lang];
  const { canPrompt, prompt } = useInstallPrompt();
  const { play_url } = useAndroidApp();
  const apk = useApkAvailable();
  const [env, setEnv] = useState({ standalone: false, android: false, ios: false });

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser detection after mount
    setEnv({ standalone: isStandalone(), android: isAndroid(), ios: isIos() });
  }, []);

  const appPage = `${prefix}/app`;
  const apkHref = `${APK_DOWNLOAD_PATH}${lang === 'fr' ? '?lang=fr' : ''}`;
  const run = async () => {
    if (env.android && play_url) { window.open(play_url, '_blank', 'noopener'); return; }
    if (canPrompt && !env.ios) { await prompt(); return; }
    if (env.android && apk) { window.location.href = apkHref; return; }
    router.push(appPage);
  };
  return { t, lang, run, appPage, apkHref, apk, playUrl: play_url, hidden: env.standalone, standalone: env.standalone, android: env.android, ios: env.ios };
}

/** "Get the app" buttons for the website header (top bar, desktop nav, phone nav). */
export default function InstallAppButton({ variant }: { variant: 'topbar' | 'nav' | 'icon' }) {
  const { t, run, hidden } = useInstallAction();
  if (hidden) return null;
  if (variant === 'topbar') {
    return (
      <button type="button" onClick={run}
        className="inline-flex items-center gap-1.5 bg-brand-yellow-400 text-brand-ink font-bold text-xs rounded-full pl-2 pr-2.5 py-0.5 hover:bg-brand-yellow-500 transition-colors whitespace-nowrap">
        <Smartphone className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{t.getApp}</span><span className="sm:hidden">{t.getAppShort}</span>
      </button>
    );
  }
  if (variant === 'icon') {
    // Phones: a labelled pill next to the menu button, always in view
    return (
      <button type="button" onClick={run} aria-label={t.getApp}
        className="md:hidden relative inline-flex items-center gap-1.5 bg-brand-yellow-400 text-brand-ink font-bold text-xs rounded-full pl-2.5 pr-3 py-1.5 shadow-md active:scale-95 transition">
        <Download className="w-4 h-4" /> {t.getAppShort}
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-brand-rose-500 ring-2 ring-white animate-pulse" aria-hidden />
      </button>
    );
  }
  return (
    <button type="button" onClick={run}
      className="hidden md:flex items-center whitespace-nowrap gap-1.5 bg-brand-yellow-400 text-brand-ink px-3 py-2 rounded-lg text-sm font-bold hover:bg-brand-yellow-500 hover:-translate-y-0.5 transition-all shadow-md">
      <Download className="w-4 h-4" /> <span className="hidden 2xl:inline">{t.getApp}</span><span className="2xl:hidden">{t.getAppShort}</span>
    </button>
  );
}

/** "Download for Android" — the signed .apk (shown once a build has been published). */
export function AndroidApkButton({ tone = 'dark', className = '' }: { tone?: 'dark' | 'light' | 'glass'; className?: string }) {
  const { t, apk, apkHref, standalone } = useInstallAction();
  if (!apk || standalone) return null;
  const cls = tone === 'light' ? 'bg-white text-brand-ink hover:bg-surface-soft'
    : tone === 'glass' ? 'bg-white/15 backdrop-blur-sm text-white border border-white/30 hover:bg-white/25'
    : 'bg-success text-success-ink hover:brightness-105';
  return (
    <a href={apkHref} rel="nofollow" className={`inline-flex items-center gap-2.5 rounded-2xl pl-3.5 pr-5 py-2.5 font-bold shadow-lg active:scale-95 transition ${cls} ${className}`}>
      <AndroidIcon className="w-6 h-6" />
      <span className="leading-tight text-left">
        <span className="block text-[10px] font-semibold uppercase tracking-wider">{t.apkTop}</span>
        <span className="block text-sm">{t.apkBtn}</span>
      </span>
    </a>
  );
}

/** "Get it on Google Play" badge (shown once the Play listing link is set in the admin). */
export function PlayBadge({ href, label, top, className = '' }: { href: string; label: string; top: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
      className={`inline-flex items-center gap-3 bg-black text-white rounded-xl pl-3 pr-5 py-2 border border-white/20 hover:bg-[#111] transition-colors ${className}`}>
      <svg viewBox="0 0 24 26" className="w-6 h-7" aria-hidden>
        <path d="M1 1.2 13.4 13 1 24.8c-.4-.3-.6-.8-.6-1.4V2.6c0-.6.2-1.1.6-1.4Z" fill="#00D7FE" />
        <path d="m17.6 8.8-4.2 4.2L1 1.2c.2-.1.4-.2.7-.2.3 0 .6.1.9.2l15 7.6Z" fill="#00F076" />
        <path d="M17.6 17.2 2.6 24.8c-.3.1-.6.2-.9.2-.3 0-.5-.1-.7-.2L13.4 13l4.2 4.2Z" fill="#FF3A44" />
        <path d="M22.4 11.4c.7.4 1 1 1 1.6s-.3 1.2-1 1.6l-4.8 2.6-4.2-4.2 4.2-4.2 4.8 2.6Z" fill="#FFD500" />
      </svg>
      <span className="leading-none text-left">
        <span className="block text-[9px] tracking-wider text-brand-blue-50">{top}</span>
        <span className="block text-lg font-semibold -mt-0.5">Google Play</span>
      </span>
    </a>
  );
}

/** Small app buttons inside the landing-page hero (first thing every visitor sees). */
export function HeroAppButtons() {
  const { t, run, hidden, apk, apkHref, ios } = useInstallAction();
  if (hidden) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
      {apk && !ios && (
        <a href={apkHref} rel="nofollow" className="inline-flex items-center gap-2 bg-success text-success-ink px-4 py-2 rounded-full text-sm font-bold shadow-lg hover:brightness-105 active:scale-95 transition">
          <AndroidIcon className="w-4 h-4" /> {t.apkBtn}
        </a>
      )}
      <button type="button" onClick={run} className="inline-flex items-center gap-2 bg-white text-brand-blue-700 shadow-lg px-4 py-2 rounded-full text-sm font-bold hover:bg-brand-blue-50 active:scale-95 transition">
        <Smartphone className="w-4 h-4" /> {ios ? t.installIphone : t.installBtn}
      </button>
    </div>
  );
}

/** Big install buttons used on the landing-page app section. */
export function InstallHeroButton() {
  const { t, run, hidden, standalone, appPage, playUrl } = useInstallAction();
  if (standalone) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {playUrl && <PlayBadge href={playUrl} label={t.googlePlay} top={t.googlePlayTop} />}
      <AndroidApkButton />
      {!hidden && (
        <button type="button" onClick={run}
          className="inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-6 py-3.5 rounded-2xl font-bold shadow-xl hover:bg-brand-yellow-500 active:scale-95 transition">
          <Download className="w-5 h-5" /> {t.installBtn}
        </button>
      )}
      <Link href={appPage} className="text-sm font-bold text-brand-blue-700 underline underline-offset-4 hover:text-brand-blue-600">{t.promoMore}</Link>
    </div>
  );
}
