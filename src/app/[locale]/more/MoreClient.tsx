'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Info, Stethoscope, Users, Images, Newspaper, MapPinned, Mail, Bell, Globe, Download, Share2, ExternalLink, ChevronRight, Phone, MessageCircle, Navigation, Loader2, CheckCircle, ShieldCheck } from 'lucide-react';
import { APP, type AppLang } from '@/lib/app-i18n';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';
import { pushState, enablePush, disablePush, updateTopics, savedTopics, isStandalone, type PushState } from '@/lib/push-client';
import { useInstallPrompt } from '@/components/app/AppShell';

export default function MoreClient({ lang }: { lang: AppLang }) {
  const t = APP[lang];
  const lp = lang === 'fr' ? '/fr' : '';
  const info = useSiteInfo();
  const { canPrompt, prompt } = useInstallPrompt();
  const [state, setState] = useState<PushState | null>(null);
  const [topics, setTopics] = useState<string[]>(['updates', 'news']);
  const [busy, setBusy] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    pushState().then(setState);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser storage after mount
    setTopics(savedTopics());
    setInstalled(isStandalone());
    setCanShare(typeof navigator.share === 'function');
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      if (state === 'on') { await disablePush(); setState('off'); }
      else setState(await enablePush(lang, topics));
    } catch { setState(await pushState()); } finally { setBusy(false); }
  };
  const toggleTopic = async (k: string) => {
    const next = topics.includes(k) ? topics.filter(x => x !== k) : [...topics, k];
    setTopics(next);
    await updateTopics(lang, next).catch(() => {});
  };

  const links = [
    { href: '/services', label: t.services, icon: Stethoscope, tint: 'text-[#7C3AED] bg-[#F1EAFE]' },
    { href: '/about', label: t.tiles.about, icon: Info, tint: 'text-[#1B3A6B] bg-[#E8EEFB]' },
    { href: '/staff', label: t.tiles.staff, icon: Users, tint: 'text-[#0E7490] bg-[#E0F7FA]' },
    { href: '/blog', label: t.tiles.news, icon: Newspaper, tint: 'text-[#B45309] bg-[#FEF3C7]' },
    { href: '/gallery', label: t.tiles.gallery, icon: Images, tint: 'text-[#BE185D] bg-[#FCE7F3]' },
    { href: '/hope-clinics-network', label: t.tiles.network, icon: MapPinned, tint: 'text-[#128C4B] bg-[#E3F9EC]' },
    { href: '/contact', label: t.contactUs, icon: Mail, tint: 'text-[#1B3A6B] bg-[#E8EEFB]' },
    { href: '/privacy', label: t.privacy, icon: ShieldCheck, tint: 'text-[#475569] bg-[#EEF2F7]' },
  ];
  const row = 'flex items-center gap-3 px-4 py-3.5 active:bg-[#F3F6FC] hover:bg-[#F8FAFF] transition-colors';
  const icon = (I: typeof Info, bg = 'bg-[#EBF0FB] text-[#0F2340]') => <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${bg}`}><I className="w-[18px] h-[18px]" /></span>;
  const msg = state === 'ios-needs-install' ? t.pushIos : state === 'denied' ? t.pushDenied : state === 'unsupported' ? t.pushUnsupported : null;

  return (
    <div className="app-screen max-w-2xl mx-auto px-4 py-4 space-y-4" translate={lang === 'fr' ? 'no' : undefined}>
      {/* Contact strip */}
      <div className="grid grid-cols-3 gap-2">
        <a href={telHref(info.emergency_phone)} className="flex flex-col items-center gap-1.5 bg-[#C8102E] text-white rounded-2xl py-3 text-xs font-bold shadow-md"><Phone className="w-5 h-5" />{t.emergency}</a>
        <a href={waHref(info.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5 bg-[#25D366] text-white rounded-2xl py-3 text-xs font-bold shadow-md"><MessageCircle className="w-5 h-5" />{t.whatsapp}</a>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${info.map_lat},${info.map_lng}`} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5 bg-[#0F2340] text-white rounded-2xl py-3 text-xs font-bold shadow-md"><Navigation className="w-5 h-5" />{t.directions}</a>
      </div>

      {/* Explore: one tap to every section, no long list */}
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#8896B3] px-1">{t.explore}</h2>
      <ul className="grid grid-cols-4 gap-2.5">
        {links.map(l => (
          <li key={l.href}>
            <Link href={`${lp}${l.href}`} className="h-full flex flex-col items-center gap-1.5 rounded-2xl bg-white py-3 px-1 border border-[#E3E9F7] shadow-sm active:scale-95 transition-transform">
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${l.tint}`}><l.icon className="w-[22px] h-[22px]" /></span>
              <span className="text-[11px] font-semibold text-[#1A1A2E] leading-tight text-center line-clamp-2">{l.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Settings */}
      <h2 className="text-xs font-bold uppercase tracking-wider text-[#8896B3] px-1">{t.settings}</h2>
      <div className="bg-white rounded-2xl border border-[#E3E9F7] divide-y divide-[#EEF2FA] overflow-hidden">
        <div className="px-4 py-3.5">
          <div className="flex items-center gap-3">
            {icon(Bell, state === 'on' ? 'bg-emerald-100 text-emerald-700' : 'bg-[#EBF0FB] text-[#0F2340]')}
            <span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.pushTitle}</span>
            {state === null ? <Loader2 className="w-4 h-4 animate-spin text-[#8896B3]" /> : (state === 'on' || state === 'off') && (
              <button type="button" role="switch" aria-checked={state === 'on'} onClick={toggle} disabled={busy}
                className={`relative w-12 h-7 rounded-full transition-colors ${state === 'on' ? 'bg-emerald-500' : 'bg-[#D1DCF5]'} disabled:opacity-60`} aria-label={state === 'on' ? t.pushDisable : t.pushEnable}>
                <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${state === 'on' ? 'translate-x-5' : ''}`} />
              </button>
            )}
          </div>
          {msg && <p className="mt-2 text-xs text-[#4A5568] leading-relaxed">{msg}</p>}
          {state === 'on' && (
            <div className="mt-3 space-y-2 pl-12">
              {[['updates', t.topicUpdates], ['news', t.topicNews]].map(([k, label]) => (
                <label key={k} className="flex items-center gap-2 text-sm text-[#1A1A2E]">
                  <input type="checkbox" checked={topics.includes(k)} onChange={() => toggleTopic(k)} className="w-4 h-4 accent-[#0F2340]" /> {label}
                </label>
              ))}
            </div>
          )}
        </div>
        <div className={row}>
          {icon(Globe)}
          <span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.language}</span>
          <div className="flex bg-[#F3F6FC] rounded-lg p-0.5 text-xs font-bold">
            <Link href="/more" className={`px-3 py-1.5 rounded-md ${lang === 'en' ? 'bg-white shadow text-[#0F2340]' : 'text-[#8896B3]'}`}>EN</Link>
            <Link href="/fr/more" className={`px-3 py-1.5 rounded-md ${lang === 'fr' ? 'bg-white shadow text-[#0F2340]' : 'text-[#8896B3]'}`}>FR</Link>
          </div>
        </div>
        {installed ? (
          <div className={row}>{icon(CheckCircle, 'bg-emerald-100 text-emerald-700')}<span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.installed}</span></div>
        ) : canPrompt ? (
          <button type="button" onClick={() => prompt()} className={`${row} w-full text-left`}>{icon(Download)}<span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.install}</span><ChevronRight className="w-4 h-4 text-[#B8C4DE]" /></button>
        ) : (
          <Link href={`${lp}/app`} className={row}>{icon(Download)}<span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.install}</span><ChevronRight className="w-4 h-4 text-[#B8C4DE]" /></Link>
        )}
        {canShare && (
          <button type="button" onClick={() => navigator.share({ title: 'Hope Clinic Koumé', text: t.installSub, url: `${window.location.origin}${lp}/app` }).catch(() => {})} className={`${row} w-full text-left`}>
            {icon(Share2)}<span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.shareApp}</span><ChevronRight className="w-4 h-4 text-[#B8C4DE]" />
          </button>
        )}
        <a href={`${lp || '/'}?app=0`} className={row}>{icon(ExternalLink)}<span className="flex-1 text-sm font-semibold text-[#1A1A2E]">{t.website}</span></a>
      </div>

      <p className="text-center text-xs text-[#8896B3]">Hope Clinic Koumé · {t.version} {(process.env.NEXT_PUBLIC_BUILD_ID || 'dev').slice(0, 7)} · CMFI Mercy Works<br />{t.autoUpdate}</p>
    </div>
  );
}
