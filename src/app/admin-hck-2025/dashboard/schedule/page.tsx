'use client';
import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Plus, Trash2, Wand2, Eye, Loader2 } from 'lucide-react';
import { DEFAULT_BOOKING_RULES, clinicNow, type BookingRules } from '@/lib/booking';
import { Card, Field, SaveButton, StatusMessage, Toggle, inputCls, useSetting } from '@/components/admin/ui';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
interface Option { id: string; name: string }

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Opening days, time slots, capacity, closed days, doctor leave and daily limits for online booking. */
export default function ScheduleManager() {
  const { value: r, setValue, loading, saving, status, save } = useSetting<BookingRules>('booking_rules', DEFAULT_BOOKING_RULES);
  const set = <K extends keyof BookingRules>(k: K, v: BookingRules[K]) => setValue(prev => ({ ...prev, [k]: v }));

  const [doctors, setDoctors] = useState<Option[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  useEffect(() => {
    const load = (url: string, map: (x: Record<string, unknown>) => Option) =>
      fetch(url).then(res => (res.ok ? res.json() : [])).then((rows: Record<string, unknown>[]) => (Array.isArray(rows) ? rows.map(map) : [])).catch(() => []);
    load('/api/admin/doctors', d => ({ id: String(d.id), name: `${d.title_prefix ?? 'Dr.'} ${d.name}` })).then(setDoctors);
    load('/api/admin/departments', d => ({ id: String(d.id), name: String(d.name) })).then(setDepartments);
  }, []);

  // Slot generator
  const [gen, setGen] = useState({ from: '08:00', to: '17:00', every: 30, breakFrom: '12:00', breakTo: '13:00' });
  const generate = () => {
    const out: string[] = [];
    for (let m = toMin(gen.from); m + gen.every <= toMin(gen.to); m += gen.every) {
      if (gen.breakFrom && gen.breakTo && m >= toMin(gen.breakFrom) && m < toMin(gen.breakTo)) continue;
      out.push(toHHMM(m));
    }
    if (out.length) set('slots', out);
  };
  const [newSlot, setNewSlot] = useState('');

  // Closed dates / leave inputs
  const [closed, setClosed] = useState({ date: '', label: '' });
  const [leave, setLeave] = useState({ doctor_id: '', from: '', to: '', note: '' });

  // Preview a day (reads the saved rules)
  const [preview, setPreview] = useState({ date: clinicNow().date, loading: false, text: '' });
  const runPreview = async () => {
    setPreview(p => ({ ...p, loading: true, text: '' }));
    try {
      const d = await fetch(`/api/appointments/availability?date=${preview.date}`, { cache: 'no-store' }).then(res => res.json());
      const text = d.closed ? `Closed: ${d.message}` :
        `${d.slots.filter((s: { available: boolean }) => s.available).length} of ${d.slots.length} slots open — ` +
        d.slots.map((s: { time: string; available: boolean; reason?: string; left?: number }) => `${s.time} ${s.available ? `(${s.left} left)` : `[${s.reason}]`}`).join(', ');
      setPreview(p => ({ ...p, loading: false, text }));
    } catch {
      setPreview(p => ({ ...p, loading: false, text: 'Could not load availability.' }));
    }
  };

  const upcomingClosed = useMemo(() => [...r.closed_dates].sort((a, b) => a.date.localeCompare(b.date)), [r.closed_dates]);

  if (loading) return <div className="h-64 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <CalendarClock className="w-6 h-6" /> Booking Schedule
          </h1>
          <p className="text-sm text-brand-muted">Controls what patients can book online. Changes apply to new bookings within a minute. All times are clinic time (Bertoua).</p>
        </div>
        <SaveButton saving={saving} onClick={() => save()} />
      </div>
      <StatusMessage status={status} />

      <Card title="Opening days" description="Days when patients can book consultations online. Emergencies are always received 24/7.">
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d, i) => {
            const on = r.open_days.includes(i);
            return (
              <button key={d} type="button" onClick={() => set('open_days', on ? r.open_days.filter(x => x !== i) : [...r.open_days, i].sort())}
                className={`px-4 py-2 rounded-lg border text-sm font-semibold ${on ? 'bg-brand-blue-600 text-white border-brand-blue-600' : 'bg-white text-brand-muted border-brand-blue-100'}`}>
                {d}
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Time slots" description="Start times patients can choose. Generate them from opening hours, or add and remove single times.">
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
          <Field label="From"><input type="time" className={inputCls} value={gen.from} onChange={e => setGen({ ...gen, from: e.target.value })} /></Field>
          <Field label="Until"><input type="time" className={inputCls} value={gen.to} onChange={e => setGen({ ...gen, to: e.target.value })} /></Field>
          <Field label="Every (min)"><input type="number" min={5} step={5} className={inputCls} value={gen.every} onChange={e => setGen({ ...gen, every: Math.max(5, Number(e.target.value) || 30) })} /></Field>
          <Field label="Break from"><input type="time" className={inputCls} value={gen.breakFrom} onChange={e => setGen({ ...gen, breakFrom: e.target.value })} /></Field>
          <Field label="Break until"><input type="time" className={inputCls} value={gen.breakTo} onChange={e => setGen({ ...gen, breakTo: e.target.value })} /></Field>
          <button type="button" onClick={generate} className="flex items-center justify-center gap-1.5 bg-brand-blue-50 text-brand-ink px-3 py-2 rounded-lg text-sm font-semibold hover:bg-brand-blue-100">
            <Wand2 className="w-4 h-4" /> Generate
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.slots.map(t => (
            <span key={t} className="inline-flex items-center gap-1 bg-surface-soft border border-brand-blue-100 rounded-lg pl-3 pr-1 py-1 text-sm">
              {t}
              <button type="button" onClick={() => set('slots', r.slots.filter(x => x !== t))} className="p-1 text-brand-muted hover:text-brand-red-500" aria-label={`Remove ${t}`}><Trash2 className="w-3.5 h-3.5" /></button>
            </span>
          ))}
        </div>
        <div className="flex gap-2 max-w-xs">
          <input type="time" className={inputCls} value={newSlot} onChange={e => setNewSlot(e.target.value)} />
          <button type="button" onClick={() => { if (newSlot && !r.slots.includes(newSlot)) set('slots', [...r.slots, newSlot].sort()); setNewSlot(''); }}
            className="flex items-center gap-1 bg-brand-blue-600 text-white px-3 rounded-lg text-sm font-semibold"><Plus className="w-4 h-4" /> Add</button>
        </div>
      </Card>

      <Card title="Capacity and limits">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Patients per time slot" hint="All doctors together. A named doctor can never be double-booked.">
            <input type="number" min={1} max={50} className={inputCls} value={r.slot_capacity} onChange={e => set('slot_capacity', Number(e.target.value) || 1)} />
          </Field>
          <Field label="Maximum bookings per day" hint="0 = no limit">
            <input type="number" min={0} className={inputCls} value={r.daily_limit} onChange={e => set('daily_limit', Number(e.target.value) || 0)} />
          </Field>
          <Field label="Book up to (days ahead)">
            <input type="number" min={1} max={365} className={inputCls} value={r.max_days_ahead} onChange={e => set('max_days_ahead', Number(e.target.value) || 90)} />
          </Field>
          <Field label="Minimum notice (minutes)" hint="A slot today must start at least this long after booking.">
            <input type="number" min={0} step={15} className={inputCls} value={r.min_lead_minutes} onChange={e => set('min_lead_minutes', Number(e.target.value) || 0)} />
          </Field>
        </div>
        <Toggle checked={r.enforce_doctor_days} onChange={v => set('enforce_doctor_days', v)}
          label="Only allow a named doctor on their consultation days (set on each doctor's profile)" />
      </Card>

      <Card title="Closed days" description="Holidays, retreats or any day without consultations.">
        <div className="flex flex-wrap gap-2 items-end">
          <Field label="Date"><input type="date" className={inputCls} value={closed.date} onChange={e => setClosed({ ...closed, date: e.target.value })} /></Field>
          <div className="flex-1 min-w-[180px]"><Field label="Reason (shown to patients)"><input className={inputCls} value={closed.label} placeholder="e.g. Christmas" onChange={e => setClosed({ ...closed, label: e.target.value })} /></Field></div>
          <button type="button" disabled={!closed.date}
            onClick={() => { set('closed_dates', [...r.closed_dates.filter(c => c.date !== closed.date), closed]); setClosed({ date: '', label: '' }); }}
            className="flex items-center gap-1 bg-brand-blue-600 text-white px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"><Plus className="w-4 h-4" /> Add</button>
        </div>
        {upcomingClosed.length === 0 ? <p className="text-sm text-brand-muted">No closed days.</p> : (
          <ul className="divide-y divide-brand-blue-100">
            {upcomingClosed.map(c => (
              <li key={c.date} className="flex items-center justify-between py-2 text-sm">
                <span><strong>{new Date(`${c.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</strong>{c.label && <span className="text-brand-muted"> · {c.label}</span>}</span>
                <button type="button" onClick={() => set('closed_dates', r.closed_dates.filter(x => x.date !== c.date))} className="p-1 text-brand-muted hover:text-brand-red-500" aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Doctor leave" description="Patients can't book this doctor on these dates; they can still choose “Any available doctor”.">
        <div className="grid sm:grid-cols-5 gap-2 items-end">
          <div className="sm:col-span-2"><Field label="Doctor">
            <select className={inputCls} value={leave.doctor_id} onChange={e => setLeave({ ...leave, doctor_id: e.target.value })}>
              <option value="">Choose…</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field></div>
          <Field label="From"><input type="date" className={inputCls} value={leave.from} onChange={e => setLeave({ ...leave, from: e.target.value })} /></Field>
          <Field label="To"><input type="date" className={inputCls} value={leave.to} min={leave.from} onChange={e => setLeave({ ...leave, to: e.target.value })} /></Field>
          <button type="button" disabled={!leave.doctor_id || !leave.from || !leave.to || leave.to < leave.from}
            onClick={() => {
              set('doctor_leave', [...r.doctor_leave, { ...leave, doctor_name: doctors.find(d => d.id === leave.doctor_id)?.name ?? '' }]);
              setLeave({ doctor_id: '', from: '', to: '', note: '' });
            }}
            className="flex items-center justify-center gap-1 bg-brand-blue-600 text-white px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"><Plus className="w-4 h-4" /> Add</button>
        </div>
        <Field label="Note (optional, shown to patients)"><input className={inputCls} value={leave.note} placeholder="e.g. on mission" onChange={e => setLeave({ ...leave, note: e.target.value })} /></Field>
        {r.doctor_leave.length === 0 ? <p className="text-sm text-brand-muted">No leave planned.</p> : (
          <ul className="divide-y divide-brand-blue-100">
            {r.doctor_leave.map((l, i) => (
              <li key={`${l.doctor_id}-${l.from}-${i}`} className="flex items-center justify-between py-2 text-sm">
                <span><strong>{l.doctor_name || doctors.find(d => d.id === l.doctor_id)?.name || 'Doctor'}</strong> · {l.from} → {l.to}{l.note && <span className="text-brand-muted"> · {l.note}</span>}</span>
                <button type="button" onClick={() => set('doctor_leave', r.doctor_leave.filter((_, j) => j !== i))} className="p-1 text-brand-muted hover:text-brand-red-500" aria-label="Remove"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Daily limit per service" description="Maximum online bookings per day for a department. Leave 0 for no limit.">
        {departments.length === 0 ? <p className="text-sm text-brand-muted">No departments in the database yet.</p> : (
          <div className="grid sm:grid-cols-2 gap-3">
            {departments.map(d => (
              <label key={d.id} className="flex items-center justify-between gap-3 text-sm border border-brand-blue-100 rounded-lg px-3 py-2">
                <span className="text-brand-ink">{d.name}</span>
                <input type="number" min={0} className={`${inputCls} w-24`} value={r.department_daily_limits[d.id] ?? 0}
                  onChange={e => set('department_daily_limits', { ...r.department_daily_limits, [d.id]: Number(e.target.value) || 0 })} />
              </label>
            ))}
          </div>
        )}
      </Card>

      <Card title="Check a day" description="Shows what patients see for a date, using the saved schedule (save first).">
        <div className="flex flex-wrap gap-2 items-end">
          <Field label="Date"><input type="date" className={inputCls} value={preview.date} onChange={e => setPreview({ ...preview, date: e.target.value })} /></Field>
          <button type="button" onClick={runPreview} className="flex items-center gap-1.5 bg-brand-blue-50 text-brand-ink px-3 py-2 rounded-lg text-sm font-semibold hover:bg-brand-blue-100">
            {preview.loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} Check
          </button>
        </div>
        {preview.text && <p className="text-sm text-brand-body bg-surface-soft rounded-lg p-3">{preview.text}</p>}
      </Card>
    </div>
  );
}
