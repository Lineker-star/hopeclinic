'use client';
import { BRAND } from '@/lib/brand';
import { useEffect, useState } from 'react';
import { BarChart3, Table2, Loader2 } from 'lucide-react';

interface Stats {
  days: number; from: string; to: string; total: number;
  perDay: { date: string; count: number }[];
  byStatus: Record<string, number>;
  byService: { name: string; count: number }[];
  campaign: number; reminders: number; french: number;
  noShowRate: number | null; cancelRate: number | null;
  avgRating: number | null; ratingCount: number;
  paidCount: number; paidTotal: number;
}

const BAR = BRAND.blue600;          // single series hue (validated vs white surface)
const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending', CONFIRMED: 'Confirmed', RESCHEDULED: 'Rescheduled', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No-show',
};
const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
const fmtDay = (d: string, long = false) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-white rounded-xl border border-brand-blue-100 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">{label}</p>
      <p className="text-2xl font-bold text-brand-ink mt-1 tabular-nums">{value}</p>
      {hint && <p className="text-xs text-brand-muted mt-0.5">{hint}</p>}
    </div>
  );
}

/** Vertical bars, one series: bookings per day. Hover/focus shows the value; a table view is available. */
function DailyBars({ data }: { data: Stats['perDay'] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map(d => d.count));
  const ticks = [max, Math.round(max / 2), 0].filter((v, i, a) => a.indexOf(v) === i);
  const labelEvery = Math.ceil(data.length / 10);
  return (
    <div className="relative">
      <div className="flex">
        <div className="flex flex-col justify-between h-48 pr-2 text-[11px] text-brand-muted tabular-nums text-right w-8">
          {ticks.map(t => <span key={t}>{t}</span>)}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" aria-hidden>
            {ticks.map(t => <div key={t} className="border-t border-brand-blue-100" />)}
          </div>
          <div className="relative h-48 flex items-end" style={{ gap: 2 }} onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => (
              <button key={d.date} type="button"
                className="relative flex-1 h-full flex items-end focus:outline-none group"
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                aria-label={`${fmtDay(d.date, true)}: ${d.count} booking${d.count === 1 ? '' : 's'}`}>
                <span className="w-full transition-opacity group-focus-visible:ring-2 group-focus-visible:ring-brand-blue-600"
                  style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 2 : 0, background: BAR, borderRadius: '4px 4px 0 0', opacity: active === null || active === i ? 1 : 0.55 }} />
              </button>
            ))}
            {active !== null && data[active] && (
              <div role="status" className="absolute -top-2 -translate-y-full bg-brand-blue-600 text-white rounded-lg px-2.5 py-1.5 text-xs shadow-lg pointer-events-none whitespace-nowrap"
                style={{ left: `${((active + 0.5) / data.length) * 100}%`, transform: 'translate(-50%, -100%)' }}>
                <strong className="text-sm tabular-nums">{data[active].count}</strong> <span className="opacity-80">{fmtDay(data[active].date, true)}</span>
              </div>
            )}
          </div>
          <div className="flex mt-1 text-[10px] text-brand-muted" style={{ gap: 2 }}>
            {data.map((d, i) => <span key={d.date} className="flex-1 text-center truncate">{i % labelEvery === 0 ? fmtDay(d.date) : ''}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Horizontal bars, one series, labelled with name and value. */
function HBars({ data }: { data: { name: string; count: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.count));
  return (
    <ul className="space-y-2">
      {data.map(d => (
        <li key={d.name} className="grid grid-cols-[minmax(0,10rem)_1fr_2.5rem] items-center gap-3 text-sm" title={`${d.name}: ${d.count}`}>
          <span className="truncate text-brand-ink">{d.name}</span>
          <span className="h-3 bg-brand-blue-50 rounded-r"><span className="block h-3 rounded-r" style={{ width: `${(d.count / max) * 100}%`, background: BAR }} /></span>
          <span className="tabular-nums text-right font-semibold text-brand-ink">{d.count}</span>
        </li>
      ))}
    </ul>
  );
}

export default function StatsPage() {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [table, setTable] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    fetch(`/api/admin/stats?days=${days}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(d => { if (alive) setStats(d); })
      .catch(() => { if (alive) setError('Could not load statistics.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [days]);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <BarChart3 className="w-6 h-6" /> Statistics
          </h1>
          <p className="text-sm text-brand-muted">Online bookings by appointment date{stats ? ` · ${fmtDay(stats.from)} – ${fmtDay(stats.to)}` : ''}</p>
        </div>
        <div className="flex gap-1 bg-white border border-brand-blue-100 rounded-lg p-1" role="group" aria-label="Period">
          {[7, 30, 90, 365].map(d => (
            <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold ${days === d ? 'bg-brand-blue-600 text-white' : 'text-brand-body hover:bg-brand-blue-50'}`}>
              {d === 365 ? '1 year' : `${d} days`}
            </button>
          ))}
        </div>
      </div>

      {loading && <div className="flex items-center gap-2 text-sm text-brand-muted"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>}
      {error && <p role="alert" className="text-sm text-brand-red-500">{error}</p>}

      {stats && !loading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile label="Bookings" value={String(stats.total)} hint={`${stats.campaign} campaign`} />
            <Tile label="Completed" value={String(stats.byStatus.COMPLETED ?? 0)} hint={`No-show rate ${pct(stats.noShowRate)}`} />
            <Tile label="Cancelled" value={pct(stats.cancelRate)} hint={`${stats.byStatus.CANCELLED ?? 0} bookings`} />
            <Tile label="Patient rating" value={stats.avgRating === null ? '—' : `${stats.avgRating.toFixed(1)} / 5`} hint={`${stats.ratingCount} review${stats.ratingCount === 1 ? '' : 's'}`} />
            <Tile label="Reminders sent" value={String(stats.reminders)} />
            <Tile label="Payments recorded" value={`${stats.paidTotal.toLocaleString('fr-FR')} XAF`} hint={`${stats.paidCount} paid`} />
            <Tile label="Booked in French" value={String(stats.french)} />
            <Tile label="Pending now" value={String(stats.byStatus.PENDING ?? 0)} hint="in this period" />
          </div>

          <section className="bg-white rounded-xl border border-brand-blue-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-brand-ink">Bookings per day</h2>
              <button type="button" onClick={() => setTable(t => !t)} className="flex items-center gap-1.5 text-sm text-brand-blue-700 hover:underline">
                <Table2 className="w-4 h-4" /> {table ? 'Show chart' : 'Show table'}
              </button>
            </div>
            {table ? (
              <div className="max-h-72 overflow-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-brand-muted"><th className="py-1 font-medium">Date</th><th className="py-1 font-medium text-right">Bookings</th></tr></thead>
                  <tbody>{stats.perDay.map(d => <tr key={d.date} className="border-t border-brand-blue-100"><td className="py-1">{fmtDay(d.date, true)}</td><td className="py-1 text-right tabular-nums">{d.count}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <DailyBars data={stats.perDay} />}
          </section>

          <div className="grid lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-xl border border-brand-blue-100 p-5">
              <h2 className="font-semibold text-brand-ink mb-4">By service</h2>
              {stats.byService.length ? <HBars data={stats.byService.slice(0, 10)} /> : <p className="text-sm text-brand-muted">No bookings in this period.</p>}
            </section>
            <section className="bg-white rounded-xl border border-brand-blue-100 p-5">
              <h2 className="font-semibold text-brand-ink mb-4">By status</h2>
              <HBars data={Object.keys(STATUS_LABEL).map(k => ({ name: STATUS_LABEL[k], count: stats.byStatus[k] ?? 0 }))} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
