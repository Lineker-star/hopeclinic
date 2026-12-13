'use client';
import { BRAND } from '@/lib/brand';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  CalendarPlus, CalendarCheck, Phone, MessageCircle, Stethoscope, HeartPulse, MapPin, Mail, ChevronRight, Clock,
  Sparkles, BellRing, Newspaper, Megaphone, Bot,
} from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { useSiteInfo, useCampaign } from '@/hooks/useSiteSettings';
import { telHref, waHref, campaignStatus } from '@/lib/site-settings';
import { fetchList } from '@/lib/public-api';
import { loadAppointments, nextAppointment, type SavedAppointment } from '@/lib/my-appointments';
import { departments as seedDepts } from '@/data/departments';
import { DEPARTMENTS_FR } from '@/lib/fr-content';
import { splitPath } from './AppShell';
import { haptic } from './AppExtras';
import { createClient } from '@/lib/supabase/client';
import { useSection, SmartLink } from '@/components/home/HomeContent';

interface Dept { id: string; slug: string; name: string; color: string }

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const frName = (t: unknown) => (t && typeof t === 'object' ? str((t as Record<string, unknown>).fr) : '') || undefined;

/** Bertoua time (UTC+1): open Mon–Sat 08:00–17:00 for consultations. */
function openNow() {
  const d = new Date(Date.now() + 3600_000);
  const day = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { open: day !== 0 && m >= 480 && m < 1020, hour: d.getUTCHours() };
}

/**
 * The app's home screen (shown instead of the website homepage in app mode).
 * Built to fit one phone screen: the main actions are big buttons and tiles,
 * everything else is one tap away through the tab bar.
 */
export default function AppHome() {
  const pathname = usePathname() ?? '/';
  const { prefix: lp, locale } = splitPath(pathname);
  const lang = appLang(locale);
  const t = APP[lang];
  const info = useSiteInfo();
  const home = useSection('app_home'); // Admin → Homepage → App home screen
  const { campaign } = useCampaign();
  const live = campaignStatus(campaign).live;

  const [next, setNext] = useState<SavedAppointment | null>(null);
  const [clock, setClock] = useState<{ open: boolean; hour: number } | null>(null);
  const [depts, setDepts] = useState<Dept[]>(() => seedDepts.map(d => ({ id: d.id, slug: d.slug, name: lang === 'fr' ? DEPARTMENTS_FR[d.slug]?.name ?? d.name : d.name, color: d.color })));

  useEffect(() => {
    const refresh = () => setNext(nextAppointment(loadAppointments()));
    refresh();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- time-of-day depends on the device clock
    setClock(openNow());
    window.addEventListener('hc-appointments', refresh);
    const loadContent = async () => {
      const d = await fetchList<Record<string, unknown>>('departments');
      if (d?.length) setDepts(d.filter(r => r.is_active !== false).map(r => ({
        id: str(r.id), slug: str(r.slug), color: str(r.color) || BRAND.blue600,
        name: (lang === 'fr' ? frName(r.name_translations) ?? DEPARTMENTS_FR[str(r.slug)]?.name : undefined) ?? str(r.name),
      })));
    };
    loadContent();
    // Stay in sync with the website: admin edits show up here without reopening the app
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => { clearTimeout(timer); timer = setTimeout(loadContent, 300); };
    const onVisible = () => { if (document.visibilityState === 'visible') { soon(); setClock(openNow()); refresh(); } };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('hc-refresh', soon);
    const sb = createClient();
    const ch = sb?.channel(`rt_app_home_${Math.random().toString(36).slice(2, 8)}`);
    try {
      ch?.on('postgres_changes', { event: '*', schema: 'public', table: 'departments' }, soon);
      ch?.subscribe();
    } catch { /* realtime unavailable: focus + pull-to-refresh still work */ }
    return () => {
      clearTimeout(timer);
      window.removeEventListener('hc-appointments', refresh);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('hc-refresh', soon);
      if (sb && ch) sb.removeChannel(ch);
    };
  }, [lang]);

  const maps = `https://www.google.com/maps/dir/?api=1&destination=${info.map_lat},${info.map_lng}`;
  const tiles = useMemo(() => ([
    { id: 'doctors', href: `${lp}/doctors`, label: t.quick.doctors, icon: Stethoscope, tint: 'text-brand-blue-700 bg-brand-blue-50' },
    { id: 'services', href: `${lp}/services`, label: t.quick.services, icon: Sparkles, tint: 'text-[#7C3AED] bg-[#F1EAFE]' },
    { id: 'emergency', href: telHref(info.emergency_phone), label: t.emergency, icon: HeartPulse, tint: 'text-brand-red-500 bg-brand-rose-100', ext: true },
    { id: 'whatsapp', href: waHref(info.whatsapp), label: t.whatsapp, icon: MessageCircle, tint: 'text-[#128C4B] bg-[#E3F9EC]', ext: true },
    { id: 'map', href: maps, label: t.quick.map, icon: MapPin, tint: 'text-[#B45309] bg-[#FEF3C7]', ext: true },
    { id: 'news', href: `${lp}/blog`, label: t.tiles.news, icon: Newspaper, tint: 'text-[#0E7490] bg-[#E0F7FA]' },
    { id: 'contact', href: `${lp}/contact`, label: t.quick.contact, icon: Mail, tint: 'text-brand-blue-700 bg-brand-blue-50' },
    { id: 'chat', href: '#assistant', label: lang === 'fr' ? 'Assistant IA' : 'Ask AI', icon: Bot, tint: 'text-white bg-gradient-to-br from-brand-blue-600 to-brand-blue-700', chat: true },
  ] as { id: string; href: string; label: string; icon: typeof Bot; tint: string; ext?: boolean; chat?: boolean }[]).filter(x => home.on(`tile_${x.id}`)), [lp, t, info, maps, lang, home]);

  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const tap = () => haptic();

  return (
    <div className="app-screen bg-surface-soft min-h-full pb-4" translate={lang === 'fr' ? 'no' : undefined}>
      {/* Greeting */}
      <section className="relative overflow-hidden brand-band text-white px-5 pt-4 pb-14 rounded-b-[28px]">
        <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-brand-yellow-400/30 blur-3xl mix-blend-screen" aria-hidden />
        <div className="relative max-w-3xl mx-auto flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] text-brand-blue-50">{clock ? t.greeting(clock.hour) : t.greeting(10)} 👋</p>
            <h2 className="text-[22px] font-bold leading-tight" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{home.has('welcome') ? home.t('welcome') : t.welcome}</h2>
          </div>
          {clock && (
            <span className={`shrink-0 mt-1 inline-flex items-center gap-1.5 text-[11px] font-bold rounded-full px-2.5 py-1 ${clock.open ? 'bg-white text-emerald-800' : 'bg-white text-amber-800'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${clock.open ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {clock.open ? t.openNow : t.today}
            </span>
          )}
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 -mt-10 space-y-3 relative">
        {/* Next appointment (or opening hours) */}
        {next ? (
          <Link href={`${lp}/my-appointments?ref=${encodeURIComponent(next.reference)}`} onClick={tap} className="flex items-center gap-3 bg-white rounded-2xl p-3 shadow-md border border-brand-blue-100 active:scale-[.99] transition-transform">
            <div className="w-12 h-14 rounded-xl bg-brand-blue-600 text-white flex flex-col items-center justify-center shrink-0">
              <span className="text-[9px] uppercase text-white font-bold">{new Date(`${next.date}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</span>
              <span className="text-xl font-black leading-none">{next.date.slice(8, 10)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted">{t.upcoming}</p>
              <p className="font-bold text-brand-ink capitalize truncate text-sm">{fmt(next.date)} · {next.time}</p>
              <span className={`inline-block text-[10px] font-bold rounded-full px-2 py-0.5 ${next.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{t.status[next.status] ?? next.status}</span>
            </div>
            {next.notify ? <BellRing className="w-5 h-5 text-emerald-600 shrink-0" aria-label={t.notifyOn} /> : <ChevronRight className="w-5 h-5 text-brand-muted shrink-0" />}
          </Link>
        ) : (
          <div className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3 shadow-md border border-brand-blue-100">
            <Clock className="w-5 h-5 text-brand-blue-700 shrink-0" />
            <p className="flex-1 text-xs text-brand-body leading-snug">
              <span className="font-bold text-brand-ink">{clock?.open ? t.openNow : t.closedNow}</span>
              {clock?.open ? ' · 08:00–17:00' : ''}<br />{t.noUpcoming}
            </p>
          </div>
        )}

        {home.has('message') && (
          <SmartLink href={home.s('message_href')} className="block rounded-2xl bg-brand-yellow-50 border border-brand-yellow-400 px-4 py-3 text-sm font-semibold text-brand-ink whitespace-pre-line">{home.t('message')}</SmartLink>
        )}

        {/* Primary actions */}
        <div className="grid grid-cols-2 gap-3">
          <Link href={`${lp}/booking`} onClick={tap} className="relative overflow-hidden flex items-center gap-3 rounded-2xl p-3.5 bg-gradient-to-br from-brand-yellow-400 to-brand-yellow-500 text-brand-ink shadow-lg shadow-brand-yellow-500/30 active:scale-[.98] transition-transform">
            <span className="w-11 h-11 rounded-xl bg-white/60 flex items-center justify-center shrink-0"><CalendarPlus className="w-6 h-6" /></span>
            <span className="text-sm font-bold leading-tight">{t.quick.book}</span>
          </Link>
          <Link href={`${lp}/my-appointments`} onClick={tap} className="relative overflow-hidden flex items-center gap-3 rounded-2xl p-3.5 bg-gradient-to-br from-brand-blue-600 to-brand-blue-700 text-white shadow-lg shadow-brand-blue-600/25 active:scale-[.98] transition-transform">
            <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0"><CalendarCheck className="w-6 h-6" /></span>
            <span className="text-sm font-bold leading-tight">{t.quick.visits}</span>
          </Link>
        </div>

        {/* Health campaign */}
        {live && home.on('campaign') && (
          <Link href={`${lp}/booking?campaign=${encodeURIComponent(campaign.campaign_id)}`} onClick={tap}
            className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-blue-700 to-brand-blue-600 text-white p-2.5 pr-3 shadow-lg active:scale-[.99] transition-transform">
            <span className="relative w-12 h-14 rounded-xl overflow-hidden bg-white/15 shrink-0">
              {campaign.flyer_url ? <Image src={campaign.flyer_url} alt="" fill sizes="48px" className="object-cover object-top" /> : <Megaphone className="w-6 h-6 m-3" />}
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-white">{t.campaignLive}</span>
              <span className="block font-bold leading-tight truncate">{campaign.title} {campaign.title_accent}</span>
              <span className="block text-[11px] text-brand-blue-50 truncate">{campaign.subtitle}</span>
            </span>
            <ChevronRight className="w-5 h-5 shrink-0" />
          </Link>
        )}

        {/* Tiles */}
        {home.on('tiles') && tiles.length > 0 && <div className="grid grid-cols-4 gap-2.5">
          {tiles.map(q => {
            const inner = (
              <>
                <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${q.tint}`}><q.icon className="w-[22px] h-[22px]" /></span>
                <span className="text-[11px] font-semibold text-brand-ink leading-tight text-center line-clamp-2">{q.label}</span>
              </>
            );
            const cls = 'flex flex-col items-center gap-1.5 rounded-2xl bg-white py-2.5 px-1 shadow-sm border border-brand-blue-100 active:scale-95 transition-transform';
            if (q.chat) return <button key={q.label} type="button" onClick={() => { tap(); window.dispatchEvent(new CustomEvent('hc:open-chat', { detail: {} })); }} className={cls}>{inner}</button>;
            return q.ext
              ? <a key={q.label} href={q.href} onClick={tap} target={q.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={cls}>{inner}</a>
              : <Link key={q.label} href={q.href} onClick={tap} className={cls}>{inner}</Link>;
          })}
        </div>}

        {/* Services: one swipeable row → book straight into that service */}
        {home.on('services') && <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-sm font-bold text-brand-ink">{t.departments}</h3>
            <Link href={`${lp}/services`} className="text-xs font-bold text-brand-blue-700 flex items-center gap-0.5">{t.seeAll} <ChevronRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1">
            {depts.slice(0, 14).map(d => (
              <Link key={d.id} href={`${lp}/booking?department=${encodeURIComponent(d.slug)}`} onClick={tap}
                className="shrink-0 inline-flex items-center gap-2 bg-white rounded-full pl-2 pr-3.5 py-2 text-xs font-semibold text-brand-ink border border-brand-blue-100 shadow-sm active:scale-95 transition-transform">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />{d.name}
              </Link>
            ))}
          </div>
        </section>}

        {/* Emergency line */}
        {home.on('emergency') && <a href={telHref(info.emergency_phone)} className="flex items-center gap-3 bg-brand-red-500 text-white rounded-2xl px-3.5 py-2.5 shadow-lg shadow-brand-red-500/25 active:scale-[.99] transition-transform">
          <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center"><Phone className="w-5 h-5" /></span>
          <span className="flex-1 text-[11px] font-bold uppercase tracking-wider text-white">{t.quick.emergency}</span>
          <span className="text-base font-black tabular-nums">{info.emergency_phone}</span>
        </a>}
      </div>
    </div>
  );
}
