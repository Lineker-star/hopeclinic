'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { CalendarPlus, CalendarCheck, Phone, MessageCircle, Stethoscope, HeartPulse, MapPin, Mail, ChevronRight, Clock, Sparkles, BellRing, ArrowRight } from 'lucide-react';
import { APP, appLang } from '@/lib/app-i18n';
import { useSiteInfo, useCampaign } from '@/hooks/useSiteSettings';
import { telHref, waHref, campaignStatus } from '@/lib/site-settings';
import { fetchList } from '@/lib/public-api';
import { loadAppointments, nextAppointment, type SavedAppointment } from '@/lib/my-appointments';
import { departments as seedDepts } from '@/data/departments';
import { doctors as seedDoctors } from '@/data/doctors';
import { recentPosts } from '@/data/blog-posts';
import { DEPARTMENTS_FR } from '@/lib/fr-content';
import { splitPath } from './AppShell';
import { createClient } from '@/lib/supabase/client';

interface Dept { id: string; slug: string; name: string; image: string; color: string }
interface Doc { id: string; name: string; spec: string; image: string }
interface Post { slug: string; title: string; image: string; date: string }

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const frName = (t: unknown) => (t && typeof t === 'object' ? str((t as Record<string, unknown>).fr) : '') || undefined;

/** Bertoua time (UTC+1): open Mon–Sat 08:00–17:00 for consultations. */
function openNow() {
  const d = new Date(Date.now() + 3600_000);
  const day = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes();
  return { open: day !== 0 && m >= 480 && m < 1020, hour: d.getUTCHours() };
}

/** The app's home screen (shown instead of the website homepage in app mode). */
export default function AppHome() {
  const pathname = usePathname() ?? '/';
  const { prefix, locale } = splitPath(pathname);
  const lang = appLang(locale);
  const t = APP[lang];
  const lp = prefix;
  const info = useSiteInfo();
  const { campaign } = useCampaign();
  const live = campaignStatus(campaign).live;

  const [next, setNext] = useState<SavedAppointment | null>(null);
  const [clock, setClock] = useState<{ open: boolean; hour: number } | null>(null);
  const [depts, setDepts] = useState<Dept[]>(() => seedDepts.map(d => ({ id: d.id, slug: d.slug, name: d.name, image: d.imageUrl, color: d.color })));
  const [docs, setDocs] = useState<Doc[]>(() => seedDoctors.map(d => ({ id: d.id, name: `${d.titlePrefix} ${d.name}`, spec: d.specialization, image: d.imageUrl })));
  const [posts, setPosts] = useState<Post[]>(() => recentPosts.map(p => ({ slug: p.slug, title: p.title, image: p.coverImage, date: p.publishedAt })));

  useEffect(() => {
    const refresh = () => setNext(nextAppointment(loadAppointments()));
    refresh();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- time-of-day depends on the device clock
    setClock(openNow());
    window.addEventListener('hc-appointments', refresh);
    const loadContent = async () => {
      const [d, doc, b] = await Promise.all([fetchList<Record<string, unknown>>('departments'), fetchList<Record<string, unknown>>('doctors'), fetchList<Record<string, unknown>>('blog_posts')]);
      if (d?.length) setDepts(d.filter(r => r.is_active !== false).map(r => ({
        id: str(r.id), slug: str(r.slug), color: str(r.color) || '#0F2340',
        name: (lang === 'fr' ? frName(r.name_translations) ?? DEPARTMENTS_FR[str(r.slug)]?.name : undefined) ?? str(r.name),
        image: str(r.image_url) || seedDepts.find(s => s.slug === r.slug)?.imageUrl || '/images/site/hero-surgery.webp',
      })));
      if (doc?.length) setDocs(doc.filter(r => r.is_active !== false).map(r => ({
        id: str(r.id), name: `${str(r.title_prefix) || 'Dr.'} ${str(r.name)}`,
        spec: (lang === 'fr' ? frName(r.specialization_translations) : undefined) ?? str(r.specialization ?? r.role), image: str(r.image_url),
      })));
      if (b?.length) setPosts(b.filter(r => r.is_published !== false).slice(0, 5).map(r => ({
        slug: str(r.slug), title: str(r.title), image: str(r.cover_image_url ?? r.coverImage), date: str(r.published_at ?? r.created_at),
      })));
    };
    loadContent();
    // Stay in sync with the website: admin edits show up here without reopening the app
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => { clearTimeout(timer); timer = setTimeout(loadContent, 300); };
    const onVisible = () => { if (document.visibilityState === 'visible') { soon(); setClock(openNow()); } };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('hc-refresh', soon);
    const sb = createClient();
    const ch = sb?.channel(`rt_app_home_${Math.random().toString(36).slice(2, 8)}`);
    try {
      for (const table of ['departments', 'doctors', 'blog_posts']) ch?.on('postgres_changes', { event: '*', schema: 'public', table }, soon);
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

  const quick = useMemo(() => [
    { href: `${lp}/booking`, label: t.quick.book, icon: CalendarPlus, cls: 'bg-gradient-to-br from-[#C8102E] to-[#E8485F] text-white shadow-[#C8102E]/25' },
    { href: `${lp}/my-appointments`, label: t.quick.visits, icon: CalendarCheck, cls: 'bg-gradient-to-br from-[#0F2340] to-[#1B3A6B] text-white shadow-[#0F2340]/25' },
    { href: telHref(info.emergency_phone), label: t.quick.emergency, icon: HeartPulse, cls: 'bg-[#FDE8EB] text-[#C8102E]', ext: true },
    { href: waHref(info.whatsapp), label: t.quick.whatsapp, icon: MessageCircle, cls: 'bg-[#E3F9EC] text-[#128C4B]', ext: true },
    { href: `${lp}/doctors`, label: t.quick.doctors, icon: Stethoscope, cls: 'bg-white text-[#0F2340]' },
    { href: `${lp}/services`, label: t.quick.services, icon: Sparkles, cls: 'bg-white text-[#0F2340]' },
    { href: `https://www.google.com/maps/dir/?api=1&destination=${info.map_lat},${info.map_lng}`, label: t.quick.map, icon: MapPin, cls: 'bg-white text-[#0F2340]', ext: true },
    { href: `${lp}/contact`, label: t.quick.contact, icon: Mail, cls: 'bg-white text-[#0F2340]' },
  ], [lp, t, info]);

  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <div className="app-screen bg-[#F4F7FD] min-h-screen pb-6" translate={lang === 'fr' ? 'no' : undefined}>
      {/* Greeting */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0F2340] via-[#16305A] to-[#1B3A6B] text-white px-5 pt-5 pb-16 rounded-b-[32px]">
        <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-[#C8102E]/25 blur-3xl" aria-hidden />
        <div className="relative max-w-3xl mx-auto">
          <p className="text-sm text-white/70">{clock ? t.greeting(clock.hour) : t.greeting(10)} 👋</p>
          <h2 className="text-2xl font-bold mt-0.5 leading-snug" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.welcome}</h2>
          {clock && (
            <p className="mt-3 inline-flex items-center gap-2 text-xs font-semibold bg-white/10 border border-white/15 rounded-full px-3 py-1">
              <span className={`w-2 h-2 rounded-full ${clock.open ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {clock.open ? `${t.openNow} · 08:00–17:00` : t.closedNow}
            </p>
          )}
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 -mt-11 space-y-6 relative">
        {/* Quick actions */}
        <div className="grid grid-cols-4 lg:grid-cols-8 gap-2.5">
          {quick.map(q => {
            const inner = (
              <>
                <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><q.icon className="w-5 h-5" /></span>
                <span className="text-[11px] font-bold leading-tight text-center">{q.label}</span>
              </>
            );
            const cls = `flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 aspect-square shadow-md active:scale-95 transition-transform ${q.cls}`;
            return q.ext
              ? <a key={q.label} href={q.href} target={q.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={cls}>{inner}</a>
              : <Link key={q.label} href={q.href} className={cls}>{inner}</Link>;
          })}
        </div>

        {/* Next appointment */}
        <section className="bg-white rounded-3xl p-4 shadow-sm border border-[#E3E9F7]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#8896B3]">{t.upcoming}</h3>
            <Link href={`${lp}/my-appointments`} className="text-xs font-bold text-[#C8102E] flex items-center gap-0.5">{t.seeAll} <ChevronRight className="w-3.5 h-3.5" /></Link>
          </div>
          {next ? (
            <Link href={`${lp}/my-appointments?ref=${encodeURIComponent(next.reference)}`} className="mt-3 flex items-center gap-3">
              <div className="w-14 h-16 rounded-2xl bg-[#0F2340] text-white flex flex-col items-center justify-center">
                <span className="text-[10px] uppercase text-[#D4A017]">{new Date(`${next.date}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</span>
                <span className="text-2xl font-black leading-none">{next.date.slice(8, 10)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#0F2340] capitalize truncate">{fmt(next.date)}</p>
                <p className="text-sm text-[#4A5568] flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {next.time} · {next.reference}</p>
                <span className={`mt-1 inline-block text-[11px] font-bold rounded-full px-2 py-0.5 ${next.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{t.status[next.status] ?? next.status}</span>
              </div>
              {next.notify && <BellRing className="w-5 h-5 text-emerald-600" aria-label={t.notifyOn} />}
            </Link>
          ) : (
            <div className="mt-3 flex items-center gap-3">
              <p className="flex-1 text-sm text-[#4A5568]">{t.noUpcoming}</p>
              <Link href={`${lp}/booking`} className="shrink-0 bg-[#C8102E] text-white text-sm font-bold px-4 py-2.5 rounded-xl">{t.bookNow}</Link>
            </div>
          )}
        </section>

        {/* Campaign */}
        {live && (
          <Link href={`${lp}/booking?campaign=${encodeURIComponent(campaign.campaign_id)}`} className="block relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#1027C9] to-[#3B5BFF] text-white p-5 shadow-lg">
            <div className="absolute -right-6 -bottom-8 w-32 h-32 rounded-full bg-white/10" aria-hidden />
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD966]">{t.campaignLive}</p>
            <p className="text-xl font-bold mt-1" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{campaign.title} {campaign.title_accent}</p>
            <p className="text-sm text-white/80">{campaign.subtitle}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 bg-white text-[#1027C9] text-sm font-bold px-4 py-2 rounded-xl">{t.campaignCta} <ArrowRight className="w-4 h-4" /></span>
          </Link>
        )}

        {/* Services */}
        <section>
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-lg font-bold text-[#0F2340]">{t.departments}</h3>
            <Link href={`${lp}/services`} className="text-xs font-bold text-[#C8102E] flex items-center gap-0.5">{t.seeAll} <ChevronRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 pb-1">
            {depts.slice(0, 12).map(d => (
              <Link key={d.id} href={`${lp}/booking?department=${encodeURIComponent(d.slug)}`} className="snap-start shrink-0 w-36 bg-white rounded-2xl overflow-hidden shadow-sm border border-[#E3E9F7] active:scale-[.98] transition-transform">
                <div className="relative h-24 bg-[#EBF0FB]">
                  {d.image && <Image src={d.image} alt="" fill sizes="144px" className="object-cover" />}
                  <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: d.color }} />
                </div>
                <p className="p-2.5 text-xs font-bold text-[#0F2340] leading-tight line-clamp-2">{d.name}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Doctors */}
        <section>
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-lg font-bold text-[#0F2340]">{t.featuredDoctors}</h3>
            <Link href={`${lp}/doctors`} className="text-xs font-bold text-[#C8102E] flex items-center gap-0.5">{t.seeAll} <ChevronRight className="w-3.5 h-3.5" /></Link>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 pb-1">
            {docs.slice(0, 10).map(d => (
              <Link key={d.id} href={`${lp}/doctors/${encodeURIComponent(d.id)}`} className="snap-start shrink-0 w-32 bg-white rounded-2xl p-3 text-center shadow-sm border border-[#E3E9F7]">
                <div className="relative w-20 h-20 mx-auto rounded-full overflow-hidden bg-[#EBF0FB] ring-4 ring-[#F4F7FD]">
                  {d.image ? <Image src={d.image} alt="" fill sizes="80px" className="object-cover" /> : <Stethoscope className="w-8 h-8 m-6 text-[#8896B3]" />}
                </div>
                <p className="mt-2 text-xs font-bold text-[#0F2340] leading-tight line-clamp-2">{d.name}</p>
                <p className="text-[10px] text-[#8896B3] leading-tight line-clamp-2 mt-0.5">{d.spec}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* News */}
        {posts.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-lg font-bold text-[#0F2340]">{t.news}</h3>
              <Link href={`${lp}/blog`} className="text-xs font-bold text-[#C8102E] flex items-center gap-0.5">{t.seeAll} <ChevronRight className="w-3.5 h-3.5" /></Link>
            </div>
            <ul className="space-y-2.5">
              {posts.slice(0, 3).map(p => (
                <li key={p.slug}>
                  <Link href={`${lp}/blog/${encodeURIComponent(p.slug)}`} className="flex gap-3 bg-white rounded-2xl p-2.5 shadow-sm border border-[#E3E9F7]">
                    <div className="relative w-20 h-16 rounded-xl overflow-hidden bg-[#EBF0FB] shrink-0">
                      {p.image && <Image src={p.image} alt="" fill sizes="80px" className="object-cover" />}
                    </div>
                    <p className="text-sm font-semibold text-[#0F2340] leading-snug line-clamp-3 self-center">{p.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Emergency */}
        <a href={telHref(info.emergency_phone)} className="flex items-center gap-3 bg-[#C8102E] text-white rounded-3xl p-4 shadow-lg shadow-[#C8102E]/25">
          <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center"><Phone className="w-6 h-6" /></span>
          <span className="flex-1">
            <span className="block text-xs font-bold uppercase tracking-wider text-white/80">{t.quick.emergency}</span>
            <span className="block text-lg font-black tabular-nums">{info.emergency_phone}</span>
          </span>
          <ChevronRight className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
}
