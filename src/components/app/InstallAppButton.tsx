'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Download, Smartphone } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { isIos, isStandalone } from '@/lib/push-client';
import { useAndroidApp } from '@/hooks/useSiteSettings';
import { splitPath, useInstallPrompt } from './AppShell';

const isAndroid = () => typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

/**
 * What "Get the app" does on this device:
 *  - Android with a published Google Play listing → open Google Play
 *  - Chrome / Edge / Samsung Internet → the browser's install dialog
 *  - otherwise (iPhone Safari, Firefox…) → the /app page with the steps
 */
export function useInstallAction() {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { prefix, locale } = splitPath(pathname);
  const t = APP[appLang(locale)];
  const { canPrompt, prompt } = useInstallPrompt();
  const { play_url } = useAndroidApp();
  const [env, setEnv] = useState({ standalone: false, installed: false, android: false, ios: false });

  useEffect(() => {
    const read = () => setEnv({ standalone: isStandalone(), installed: localStorage.getItem('hc_installed') === '1', android: isAndroid(), ios: isIos() });
    read();
    window.addEventListener('appinstalled', read);
    return () => window.removeEventListener('appinstalled', read);
  }, []);

  const appPage = `${prefix}/app`;
  const run = async () => {
    if (env.android && play_url) { window.open(play_url, '_blank', 'noopener'); return; }
    if (canPrompt && !env.ios) { if (await prompt()) setEnv(e => ({ ...e, installed: true })); return; }
    router.push(appPage);
  };
  return { t, run, appPage, playUrl: play_url, hidden: env.standalone || env.installed, standalone: env.standalone };
}

/** Compact "Get the app" buttons for the website header. */
export default function InstallAppButton({ variant }: { variant: 'topbar' | 'nav' | 'icon' }) {
  const { t, run, hidden } = useInstallAction();
  if (hidden) return null;
  if (variant === 'topbar') {
    return (
      <button type="button" onClick={run}
        className="inline-flex items-center gap-1.5 bg-[#D4A017] text-[#0F2340] font-bold text-xs rounded-full pl-2 pr-2.5 py-0.5 hover:bg-[#F5C842] transition-colors whitespace-nowrap">
        <Smartphone className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{t.getApp}</span><span className="sm:hidden">{t.getAppShort}</span>
      </button>
    );
  }
  if (variant === 'icon') {
    return (
      <button type="button" onClick={run} aria-label={t.getApp} title={t.getApp}
        className="md:hidden relative p-2 rounded-md text-[#F5C842] hover:bg-white/10 transition-colors">
        <Download className="w-5 h-5" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C8102E] ring-2 ring-[#0F2340]" aria-hidden />
      </button>
    );
  }
  return (
    <button type="button" onClick={run}
      className="hidden md:flex items-center gap-1.5 border border-[#D4A017]/70 text-[#F5C842] px-3 py-2 rounded-lg text-sm font-bold hover:bg-[#D4A017] hover:text-[#0F2340] transition-colors">
      <Download className="w-4 h-4" /> <span className="hidden xl:inline">{t.getApp}</span><span className="xl:hidden">{t.getAppShort}</span>
    </button>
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
        <span className="block text-[9px] tracking-wider text-white/80">{top}</span>
        <span className="block text-lg font-semibold -mt-0.5">Google Play</span>
      </span>
    </a>
  );
}

/** Big install button used on the landing-page app section. */
export function InstallHeroButton() {
  const { t, run, hidden, standalone, appPage, playUrl } = useInstallAction();
  if (standalone) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {playUrl && <PlayBadge href={playUrl} label={t.googlePlay} top={t.googlePlayTop} />}
      {!hidden && (
        <button type="button" onClick={run}
          className="inline-flex items-center gap-2 bg-[#D4A017] text-[#0F2340] px-6 py-3.5 rounded-2xl font-bold shadow-xl hover:bg-[#F5C842] active:scale-95 transition">
          <Download className="w-5 h-5" /> {t.installBtn}
        </button>
      )}
      <Link href={appPage} className="text-sm font-semibold text-white/80 underline underline-offset-4 hover:text-white">{t.promoMore}</Link>
    </div>
  );
}
