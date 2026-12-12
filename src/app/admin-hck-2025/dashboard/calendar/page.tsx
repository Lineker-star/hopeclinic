'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, Printer, Phone, MessageCircle, Loader2, CheckCircle, XCircle, UserCheck, Banknote, RefreshCw } from 'lucide-react';
import { addDaysISO, clinicNow, dayOfWeek } from '@/lib/booking';
import { PAYMENTS_LIVE } from '@/lib/site-settings';

interface Appt {
  id: string; reference_number: string; patient_name: string; patient_phone?: string | null; patient_email: string;
  appointment_date: string; appointment_time: string; status: string; notes?: string | null; reason?: string | null;
  payment_status?: string | null; payment_amount?: number | null; language?: string | null;
  doctor?: { name?: string; title_prefix?: string } | null; department?: { name?: string } | null;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  CONFIRMED: { label: 'Confirmed', cls: 'bg-green-100 text-green-800' },
  RESCHEDULED: { label: 'Rescheduled', cls: 'bg-blue-100 text-blue-800' },
  COMPLETED: { label: 'Completed', cls: 'bg-gray-100 text-gray-700' },
  CANCELLED: { label: 'Cancelled', cls: 'bg-red-100 text-red-700' },
  NO_SHOW: { label: 'No-show', cls: 'bg-red-50 text-red-600' },
};
const fmt = (d: string, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', opts);
const startOfWeek = (d: string) => addDaysISO(d, -((dayOfWeek(d) + 6) % 7)); // Monday
const service = (a: Appt) => a.department?.name || a.notes?.match(/Department:\s*([^·]+)/)?.[1]?.trim() || (/Campaign:/.test(a.notes ?? '') ? 'Health campaign' : '');
const doctor = (a: Appt) => (a.doctor?.name ? `${a.doctor.title_prefix ?? 'Dr.'} ${a.doctor.name}` : a.notes?.match(/Doctor:\s*([^·]+)/)?.[1]?.trim() ?? '');

export default function CalendarPage() {
  const [date, setDate] = useState(clinicNow().date);
  // ?date=YYYY-MM-DD (links from staff push alerts) opens that day
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('date');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL after hydration
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) setDate(q);
  }, []);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [rows, setRows] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [hideCancelled, setHideCancelled] = useState(true);

  const range = useMemo(() => (view === 'day' ? { from: date, to: date } : { from: startOfWeek(date), to: addDaysISO(startOfWeek(date), 6) }), [date, view]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/admin/appointments?from=${range.from}&to=${range.to}`, { cache: 'no-store' });
      if (!res.ok) throw new Error();
      setRows(await res.json());
    } catch { setError('Could not load appointments.'); } finally { setLoading(false); }
  }, [range]);
  useEffect(() => { load(); }, [load]);

  const update = async (a: Appt, patch: Record<string, unknown>) => {
    setBusy(a.id);
    try {
      const res = await fetch(`/api/admin/appointments/${a.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      if (!res.ok) throw new Error();
      const row = await res.json();
      setRows(rs => rs.map(r => (r.id === a.id ? { ...r, ...row } : r)));
    } catch { setError('Could not update. Please try again.'); } finally { setBusy(null); }
  };

  const visible = rows.filter(r => !hideCancelled || r.status !== 'CANCELLED');
  const byDay = useMemo(() => {
    const m = new Map<string, Appt[]>();
    for (let i = 0; i < 7; i++) m.set(addDaysISO(range.from, i), []);
    for (const r of visible) m.get(r.appointment_date)?.push(r);
    return m;
  }, [visible, range.from]);
  const byTime = useMemo(() => {
    const m = new Map<string, Appt[]>();
    for (const r of visible) { const t = String(r.appointment_time).slice(0, 5); m.set(t, [...(m.get(t) ?? []), r]); }
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [visible]);

  const today = clinicNow().date;
  const counts = { total: visible.length, confirmed: visible.filter(r => r.status === 'CONFIRMED').length, pending: visible.filter(r => r.status === 'PENDING').length, done: visible.filter(r => r.status === 'COMPLETED').length };

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <CalendarDays className="w-6 h-6" /> Reception Calendar
          </h1>
          <p className="text-sm text-brand-muted">{counts.total} appointment{counts.total === 1 ? '' : 's'} · {counts.confirmed} confirmed · {counts.pending} pending · {counts.done} completed</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-white border border-brand-blue-100 rounded-lg p-1">
            {(['day', 'week'] as const).map(v => (
              <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
                className={`px-3 py-1.5 rounded-md text-sm font-semibold capitalize ${view === v ? 'bg-brand-blue-600 text-white' : 'text-brand-body'}`}>{v}</button>
            ))}
          </div>
          <button type="button" onClick={() => setDate(d => addDaysISO(d, view === 'day' ? -1 : -7))} className="p-2 bg-white border border-brand-blue-100 rounded-lg" aria-label="Previous"><ChevronLeft className="w-4 h-4" /></button>
          <input type="date" value={date} onChange={e => e.target.value && setDate(e.target.value)} className="border border-brand-blue-100 rounded-lg px-3 py-2 text-sm bg-white" />
          <button type="button" onClick={() => setDate(d => addDaysISO(d, view === 'day' ? 1 : 7))} className="p-2 bg-white border border-brand-blue-100 rounded-lg" aria-label="Next"><ChevronRight className="w-4 h-4" /></button>
          <button type="button" onClick={() => setDate(today)} className="px-3 py-2 bg-white border border-brand-blue-100 rounded-lg text-sm font-semibold">Today</button>
          <button type="button" onClick={load} className="p-2 bg-white border border-brand-blue-100 rounded-lg" aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
          <Link href={`/admin-hck-2025/print/day?date=${view === 'day' ? date : range.from}${view === 'week' ? `&to=${range.to}` : ''}`} target="_blank"
            className="flex items-center gap-1.5 px-3 py-2 bg-brand-blue-600 text-white rounded-lg text-sm font-semibold"><Printer className="w-4 h-4" /> Print list</Link>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-brand-body">
        <input type="checkbox" checked={hideCancelled} onChange={e => setHideCancelled(e.target.checked)} /> Hide cancelled
      </label>
      {error && <p role="alert" className="text-sm text-brand-red-500">{error}</p>}
      {loading && <div className="flex items-center gap-2 text-sm text-brand-muted"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>}

      {!loading && view === 'day' && (
        <section className="bg-white rounded-xl border border-brand-blue-100">
          <h2 className="px-5 py-3 border-b border-brand-blue-100 font-semibold text-brand-ink">{fmt(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{date === today && ' · Today'}</h2>
          {byTime.length === 0 ? <p className="p-5 text-sm text-brand-muted">No appointments on this day.</p> : (
            <ul className="divide-y divide-brand-blue-100">
              {byTime.map(([time, list]) => (
                <li key={time} className="grid sm:grid-cols-[4.5rem_1fr] gap-2 px-5 py-3">
                  <span className="font-bold text-brand-ink tabular-nums">{time}</span>
                  <div className="space-y-2">
                    {list.map(a => {
                      const s = STATUS[a.status] ?? STATUS.PENDING;
                      const phone = (a.patient_phone ?? '').replace(/\D/g, '');
                      return (
                        <div key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-surface-soft rounded-lg px-3 py-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-brand-ink">{a.patient_name} <span className="text-xs text-brand-muted font-normal">{a.reference_number}{a.language === 'fr' ? ' · FR' : ''}</span></p>
                            <p className="text-xs text-brand-body truncate">{[service(a), doctor(a), a.reason].filter(Boolean).join(' · ')}</p>
                          </div>
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>
                          {a.payment_status === 'PAID' && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Paid{a.payment_amount ? ` ${a.payment_amount.toLocaleString('fr-FR')} XAF` : ''}</span>}
                          <div className="flex items-center gap-1">
                            {phone && <a href={`tel:+${phone.length === 9 ? `237${phone}` : phone}`} className="p-1.5 rounded hover:bg-white" title="Call"><Phone className="w-4 h-4 text-brand-blue-700" /></a>}
                            {phone && <a href={`https://wa.me/${phone.length === 9 ? `237${phone}` : phone}`} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-white" title="WhatsApp"><MessageCircle className="w-4 h-4 text-[#25D366]" /></a>}
                            {busy === a.id ? <Loader2 className="w-4 h-4 animate-spin text-brand-muted mx-2" /> : (
                              <>
                                {a.status === 'PENDING' && <button type="button" onClick={() => update(a, { status: 'CONFIRMED' })} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 min-h-9 rounded bg-green-600 text-white"><CheckCircle className="w-3.5 h-3.5" /> Confirm</button>}
                                {['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(a.status) && <>
                                  <button type="button" onClick={() => update(a, { status: 'COMPLETED' })} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 min-h-9 rounded bg-brand-blue-600 text-white" title="Patient seen"><UserCheck className="w-3.5 h-3.5" /> Seen</button>
                                  <button type="button" onClick={() => update(a, { status: 'NO_SHOW' })} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 min-h-9 rounded border border-red-200 text-red-700" title="Did not come"><XCircle className="w-3.5 h-3.5" /> No-show</button>
                                </>}
                                {PAYMENTS_LIVE && a.payment_status !== 'PAID' && a.status !== 'CANCELLED' && (
                                  <button type="button" onClick={() => {
                                    const amount = window.prompt('Amount paid (XAF)', '');
                                    if (amount === null) return;
                                    const method = window.prompt('Method: MTN_MOMO, ORANGE_MONEY, CASH or OTHER', 'CASH');
                                    update(a, { payment_status: 'PAID', payment_amount: amount, payment_method: (method || 'CASH').toUpperCase() });
                                  }} className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 min-h-9 rounded border border-emerald-200 text-emerald-700" title="Record payment"><Banknote className="w-3.5 h-3.5" /> Paid</button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {!loading && view === 'week' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {[...byDay.entries()].map(([d, list]) => (
            <button key={d} type="button" onClick={() => { setDate(d); setView('day'); }}
              className={`text-left bg-white rounded-xl border p-3 min-h-32 hover:border-brand-blue-600 ${d === today ? 'border-brand-yellow-400 ring-2 ring-brand-yellow-400/30' : 'border-brand-blue-100'}`}>
              <p className="text-xs font-semibold text-brand-muted uppercase">{fmt(d, { weekday: 'short' })}</p>
              <p className="font-bold text-brand-ink">{fmt(d, { day: 'numeric', month: 'short' })}</p>
              <p className="text-xs text-brand-body mb-2">{list.length} appt{list.length === 1 ? '' : 's'}</p>
              <ul className="space-y-1">
                {list.slice(0, 6).map(a => (
                  <li key={a.id} className="text-xs truncate"><span className="tabular-nums font-semibold">{String(a.appointment_time).slice(0, 5)}</span> {a.patient_name}</li>
                ))}
                {list.length > 6 && <li className="text-xs text-brand-muted">+{list.length - 6} more</li>}
              </ul>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
