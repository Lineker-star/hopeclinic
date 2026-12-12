'use client';
import { BRAND } from '@/lib/brand';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Calendar, Mail, UserCheck, Users, FileText, Image as ImageIcon, MapPin, Clock,
  RefreshCw, Star, Megaphone, CalendarCheck, Newspaper, ArrowRight, Eye,
} from 'lucide-react';
import { useAdmin } from '@/components/admin/AdminContext';
import { useCampaign } from '@/hooks/useSiteSettings';
import { campaignStatus } from '@/lib/site-settings';
import { formatDate } from '@/lib/utils';
import { pubPhase, isShowing, type Publicity } from '@/lib/publicity';

interface RecentAppt { id: string; reference_number?: string; patient_name: string; appointment_date: string; appointment_time: string; status: string }
interface RecentMsg { id: string; name: string; subject?: string; is_read: boolean; created_at: string }
interface Stats {
  appointments: number; appointmentsThisMonth: number; appointmentsToday: number; pendingAppointments: number;
  unreadMessages: number; newsletterSubscribers: number; doctors: number; staff: number; publishedPosts: number;
  galleryItems: number; locations: number; testimonials: number;
  recentAppointments: RecentAppt[]; recentMessages: RecentMsg[]; database?: string;
}

const EMPTY: Stats = {
  appointments: 0, appointmentsThisMonth: 0, appointmentsToday: 0, pendingAppointments: 0, unreadMessages: 0,
  newsletterSubscribers: 0, doctors: 0, staff: 0, publishedPosts: 0, galleryItems: 0, locations: 0, testimonials: 0,
  recentAppointments: [], recentMessages: [],
};

const BASE = '/admin-hck-2025/dashboard';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800', CONFIRMED: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-gray-100 text-gray-700', CANCELLED: 'bg-red-100 text-red-700', NO_SHOW: 'bg-red-100 text-red-700',
};

export default function DashboardPage() {
  const me = useAdmin();
  const { campaign } = useCampaign();
  const cs = campaignStatus(campaign);
  const [stats, setStats] = useState<Stats>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState<Date | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    fetch('/api/admin/dashboard-stats')
      .then(r => (r.ok ? r.json() : EMPTY))
      .then((d: Partial<Stats>) => { setStats({ ...EMPTY, ...d }); setUpdated(new Date()); })
      .catch(() => setStats(EMPTY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, [refresh]);

  const cards = [
    { label: 'Appointments today', value: stats.appointmentsToday, icon: CalendarCheck, color: BRAND.blue600, href: 'appointments' },
    { label: 'Pending confirmation', value: stats.pendingAppointments, icon: Clock, color: '#D97706', href: 'appointments' },
    { label: 'Appointments this month', value: stats.appointmentsThisMonth, icon: Calendar, color: BRAND.blue700, href: 'appointments', sub: `${stats.appointments} total` },
    { label: 'Unread messages', value: stats.unreadMessages, icon: Mail, color: BRAND.red500, href: 'contact' },
    { label: 'Newsletter subscribers', value: stats.newsletterSubscribers, icon: Newspaper, color: '#0891B2', href: 'contact' },
    { label: 'Doctors', value: stats.doctors, icon: UserCheck, color: '#16A34A', href: 'doctors' },
    { label: 'Staff', value: stats.staff, icon: Users, color: '#2563EB', href: 'staff' },
    { label: 'Published posts', value: stats.publishedPosts, icon: FileText, color: '#7C3AED', href: 'blog' },
    { label: 'Gallery items', value: stats.galleryItems, icon: ImageIcon, color: '#B45309', href: 'gallery' },
    { label: 'Testimonials', value: stats.testimonials, icon: Star, color: '#DB2777', href: 'testimonials' },
    { label: 'Network clinics', value: stats.locations, icon: MapPin, color: '#0E7490', href: 'network' },
  ];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            {greeting}{me?.name ? `, ${me.name.split(' ')[0]}` : ''}
          </h1>
          <p className="text-sm text-brand-muted">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            {updated && ` · updated ${updated.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </div>
        <button onClick={refresh} disabled={loading}
          className="flex items-center gap-2 bg-white border border-brand-blue-100 text-brand-ink px-4 py-2 rounded-lg text-sm font-semibold hover:border-brand-blue-600 disabled:opacity-60">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Campaign status */}
      <div className="rounded-2xl p-5 bg-gradient-to-r from-brand-blue-700 via-brand-blue-700 to-brand-blue-600 text-white flex flex-wrap items-center gap-4 justify-between">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center"><Megaphone className="w-6 h-6 text-brand-yellow-300" /></span>
          <div>
            <p className="text-xs uppercase tracking-widest text-white font-bold">Campaign pop-up</p>
            <p className="font-bold text-lg leading-tight">{campaign.title} {campaign.title_accent} · {formatDate(campaign.start_date)} – {formatDate(campaign.end_date)}</p>
            <p className="text-sm text-brand-blue-50">
              {cs.phase === 'ongoing' && `Live now — ${cs.daysLeft} day${cs.daysLeft === 1 ? '' : 's'} left. Shown to every visitor (${campaign.frequency}).`}
              {cs.phase === 'upcoming' && `Starts in ${cs.daysToStart} day${cs.daysToStart === 1 ? '' : 's'} — already promoted to visitors.`}
              {cs.phase === 'ended' && 'Campaign ended — the pop-up is hidden automatically.'}
              {cs.phase === 'disabled' && 'Pop-up is turned off.'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <a href="/?campaign_preview=1" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-white/30 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-white/10">
            <Eye className="w-4 h-4" /> Preview
          </a>
          <Link href={`${BASE}/campaign`} className="inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-yellow-300">
            Manage <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <PublicitySummary />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {cards.map(({ label, value, icon: Icon, color, href, sub }) => (
          <Link key={label} href={`${BASE}/${href}`}
            className="bg-white rounded-xl p-4 border border-brand-blue-100 hover:shadow-md hover:border-brand-blue-600/30 transition-all group">
            <div className="flex items-center justify-between mb-2">
              <span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}15`, color }}>
                <Icon className="w-5 h-5" />
              </span>
              <ArrowRight className="w-4 h-4 text-brand-blue-100 group-hover:text-brand-ink transition-colors" />
            </div>
            <p className="text-2xl font-bold text-brand-ink tabular-nums">{loading && !updated ? '…' : value.toLocaleString()}</p>
            <p className="text-xs text-brand-muted font-medium">{label}</p>
            {sub && <p className="text-[11px] text-brand-muted/80">{sub}</p>}
          </Link>
        ))}
      </div>

      {/* Recent activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-brand-blue-100">
          <div className="flex items-center justify-between px-5 py-4 border-b border-brand-blue-100">
            <h2 className="font-bold text-brand-ink">Latest appointment requests</h2>
            <Link href={`${BASE}/appointments`} className="text-xs font-semibold text-brand-blue-700 hover:underline">View all</Link>
          </div>
          {stats.recentAppointments.length === 0 ? (
            <p className="px-5 py-8 text-sm text-center text-brand-muted">No appointments yet.</p>
          ) : (
            <ul className="divide-y divide-brand-blue-100">
              {stats.recentAppointments.map(a => (
                <li key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-brand-ink truncate">{a.patient_name}</p>
                    <p className="text-xs text-brand-muted">{a.reference_number} · {formatDate(a.appointment_date)} {String(a.appointment_time).slice(0, 5)}</p>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_STYLE[a.status] ?? STATUS_STYLE.PENDING}`}>{a.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-xl border border-brand-blue-100">
          <div className="flex items-center justify-between px-5 py-4 border-b border-brand-blue-100">
            <h2 className="font-bold text-brand-ink">Latest messages</h2>
            <Link href={`${BASE}/contact`} className="text-xs font-semibold text-brand-blue-700 hover:underline">View all</Link>
          </div>
          {stats.recentMessages.length === 0 ? (
            <p className="px-5 py-8 text-sm text-center text-brand-muted">No messages yet.</p>
          ) : (
            <ul className="divide-y divide-brand-blue-100">
              {stats.recentMessages.map(m => (
                <li key={m.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`text-sm truncate ${m.is_read ? 'text-brand-body' : 'font-bold text-brand-ink'}`}>{m.name}</p>
                    <p className="text-xs text-brand-muted truncate">{m.subject || 'General enquiry'}</p>
                  </div>
                  <span className="text-[11px] text-brand-muted whitespace-nowrap">{formatDate(m.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Quick actions */}
      <section className="bg-white rounded-xl border border-brand-blue-100 p-5">
        <h2 className="font-bold text-brand-ink mb-3">Quick actions</h2>
        <div className="flex flex-wrap gap-2">
          {[
            ['Edit campaign pop-up', 'campaign'], ['New publicity', 'publicities/new'], ['Manage appointments', 'appointments'], ['New blog post', 'blog'],
            ['Add doctor', 'doctors'], ['Update news bar', 'news-bar'], ['Upload to gallery', 'gallery'],
            ['Contact details & hours', 'settings'], ['Homepage hero', 'home'],
          ].map(([label, href]) => (
            <Link key={href} href={`${BASE}/${href}`} className="px-4 py-2 rounded-lg text-sm font-semibold bg-brand-blue-50 text-brand-ink hover:bg-brand-blue-600 hover:text-white transition-colors">
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

/** Publicities showing on the site right now, with their numbers. */
function PublicitySummary() {
  const [ads, setAds] = useState<Publicity[] | null>(null);
  useEffect(() => {
    fetch('/api/admin/publicities', { cache: 'no-store' }).then(r => (r.ok ? r.json() : { ads: [] })).then(d => setAds(d.ads ?? [])).catch(() => setAds([]));
  }, []);
  if (!ads) return <div className="h-24 bg-white rounded-2xl animate-pulse" />;
  const showing = ads.filter(a => isShowing(pubPhase(a)));
  const scheduled = ads.filter(a => pubPhase(a) === 'scheduled').length;
  return (
    <div className="bg-white rounded-2xl border border-brand-blue-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-brand-red-500 font-bold">Publicities</p>
          <p className="font-bold text-brand-ink">{showing.length} showing now{scheduled ? ` · ${scheduled} scheduled` : ''}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`${BASE}/publicities/new`} className="inline-flex items-center gap-1.5 border border-brand-blue-100 px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink">+ New</Link>
          <Link href={`${BASE}/publicities`} className="inline-flex items-center gap-1.5 bg-brand-blue-600 text-white px-3 py-2 rounded-lg text-sm font-semibold">Manage <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
      {showing.length > 0 && (
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {showing.map(a => (
            <li key={a.id}>
              <Link href={`${BASE}/publicities/${a.id}`} className="flex gap-3 rounded-xl border border-brand-blue-100 p-2.5 hover:border-brand-blue-600/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {a.content.image_url ? <img src={a.content.image_url} alt="" className="w-14 h-14 rounded-lg object-cover object-top shrink-0" /> : <span className="w-14 h-14 rounded-lg bg-surface-soft shrink-0" />}
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-brand-ink truncate">{a.name}</span>
                  <span className="block text-xs text-brand-muted">until {formatDate(a.end_date ?? '')}</span>
                  <span className="block text-xs text-brand-body tabular-nums">{a.views ?? 0} views · {a.clicks ?? 0} clicks</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
