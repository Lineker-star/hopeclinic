'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CalendarPlus, Clock, RefreshCw, Trash2, Bell, BellRing, ChevronRight, Plus, Loader2, WifiOff, Search } from 'lucide-react';
import { APP, type AppLang } from '@/lib/app-i18n';
import { useHome } from '@/components/home/HomeContent';
import { Sections, useWords } from '@/components/pages/PageParts';
import { useMyAppointments, splitUpcoming, saveAppointment, removeAppointment, patchAppointment, fetchStatus, type SavedAppointment } from '@/lib/my-appointments';
import { followAppointment } from '@/lib/push-client';
import { localizeMessage } from '@/lib/i18n-booking';

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800', CONFIRMED: 'bg-emerald-100 text-emerald-800', RESCHEDULED: 'bg-blue-100 text-blue-800',
  CANCELLED: 'bg-red-100 text-red-700', COMPLETED: 'bg-slate-100 text-slate-700', NO_SHOW: 'bg-slate-100 text-slate-600',
};

function Screen() {
  const { fr } = useHome();
  const lang: AppLang = fr ? 'fr' : 'en';
  const t = useWords('visits_main', APP[lang]);
  const lp = lang === 'fr' ? '/fr' : '';
  const { list, syncing, sync } = useMyAppointments();
  const [online, setOnline] = useState(true);
  const [ref, setRef] = useState('');
  const [email, setEmail] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [highlight, setHighlight] = useState<string | null>(null);

  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read connection state after mount
    up();
    window.addEventListener('online', up); window.addEventListener('offline', up);
    const q = new URLSearchParams(window.location.search).get('ref');
    if (q) setHighlight(q.toUpperCase());
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', up); };
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true); setError('');
    try {
      const r = ref.trim().toUpperCase(), em = email.trim().toLowerCase();
      const s = await fetchStatus(r, em);
      if (!s) { setError(t.notFound); return; }
      saveAppointment({ reference: s.reference_number, email: em, date: s.appointment_date, time: String(s.appointment_time).slice(0, 5), status: s.status, updatedAt: new Date().toISOString() });
      setRef(''); setEmail('');
    } catch {
      setError(t.offline);
    } finally { setAdding(false); }
  };

  const toggleNotify = async (a: SavedAppointment) => {
    setBusy(a.reference); setNote('');
    try {
      const r = await followAppointment(lang, a.reference, a.email, !a.notify);
      if (r.ok) patchAppointment(a.reference, { notify: !a.notify });
      else setNote(r.state === 'ios-needs-install' ? t.pushIos : r.state === 'denied' ? t.pushDenied : r.state === 'unsupported' ? t.pushUnsupported : localizeMessage(lang, r.error ?? t.pushUnsupported));
    } catch { setNote(t.pushUnsupported); } finally { setBusy(null); }
  };

  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const { upcoming, past } = splitUpcoming(list);

  const card = (a: SavedAppointment) => (
    <li key={a.reference} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${highlight === a.reference ? 'border-brand-yellow-400 ring-2 ring-brand-yellow-400/30' : 'border-brand-blue-100'}`}>
      <div className="p-4 flex gap-3">
        <div className="w-14 shrink-0 rounded-xl bg-brand-blue-600 text-white flex flex-col items-center justify-center py-2">
          <span className="text-[10px] uppercase tracking-wider text-white font-bold">{new Date(`${a.date}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</span>
          <span className="text-xl font-black leading-none">{a.date.slice(8, 10)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_STYLE[a.status] ?? STATUS_STYLE.PENDING}`}>{t.status[a.status] ?? a.status}</span>
            <span className="text-[11px] font-mono text-brand-muted">{a.reference}</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-brand-ink flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {fmt(a.date)} · {a.time}</p>
          {a.label && <p className="text-xs text-brand-body truncate">{a.label}</p>}
        </div>
      </div>
      <div className="flex border-t border-brand-blue-100 text-xs font-semibold">
        <Link href={`${lp}/dashboard?ref=${encodeURIComponent(a.reference)}`} className="flex-1 flex items-center justify-center gap-1 py-3 text-brand-ink hover:bg-surface-soft">
          {t.track} <ChevronRight className="w-3.5 h-3.5" />
        </Link>
        {upcoming.includes(a) && (
          <button type="button" onClick={() => toggleNotify(a)} disabled={busy === a.reference}
            className={`flex-1 flex items-center justify-center gap-1.5 py-3 border-l border-brand-blue-100 ${a.notify ? 'text-emerald-700' : 'text-brand-ink'} hover:bg-surface-soft`}>
            {busy === a.reference ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : a.notify ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            {a.notify ? t.notifyOn : t.notifyOff}
          </button>
        )}
        <button type="button" onClick={() => { if (a.notify) followAppointment(lang, a.reference, a.email, false).catch(() => {}); removeAppointment(a.reference); }}
          className="px-4 flex items-center justify-center border-l border-brand-blue-100 text-brand-muted hover:text-brand-red-500" aria-label={t.remove} title={t.remove}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );

  return (
    <div className="app-screen max-w-2xl mx-auto px-4 py-6 space-y-5" translate={lang === 'fr' ? 'no' : undefined}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>
            <CalendarCheck className="w-6 h-6 text-brand-blue-600" /> {t.myTitle}
          </h1>
          <p className="text-sm text-brand-body mt-0.5">{t.mySub}</p>
        </div>
        <button type="button" onClick={() => sync()} disabled={syncing || !online} className="w-10 h-10 shrink-0 rounded-full bg-white border border-brand-blue-100 flex items-center justify-center text-brand-ink disabled:opacity-50" aria-label={t.refresh}>
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {!online && <p className="flex items-center gap-2 text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2"><WifiOff className="w-4 h-4" /> {t.offline}</p>}
      {note && <p className="text-sm bg-brand-blue-50 text-brand-ink rounded-xl px-3 py-2">{note}</p>}

      {list.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-brand-blue-100 p-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-blue-50 flex items-center justify-center mb-3"><CalendarPlus className="w-8 h-8 text-brand-ink" /></div>
          <p className="font-bold text-brand-ink">{t.empty}</p>
          <p className="text-sm text-brand-body mt-1">{t.emptyHint}</p>
          <Link href={`${lp}/booking`} className="mt-4 inline-flex items-center gap-2 bg-brand-yellow-400 text-brand-ink px-5 py-3 rounded-xl text-sm font-bold shadow-md"><CalendarPlus className="w-4 h-4" /> {t.bookNow}</Link>
        </div>
      ) : (
        <>
          {upcoming.length > 0 && <ul className="space-y-3">{upcoming.map(card)}</ul>}
          {past.length > 0 && (
            <details className="group" open={upcoming.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-brand-muted py-1">{lang === 'fr' ? 'Rendez-vous passés et annulés' : 'Past and cancelled'} ({past.length})</summary>
              <ul className="space-y-3 mt-3">{past.map(card)}</ul>
            </details>
          )}
        </>
      )}

      <form onSubmit={add} className="bg-white rounded-2xl border border-brand-blue-100 p-4 space-y-3">
        <p className="font-bold text-brand-ink flex items-center gap-2 text-sm"><Search className="w-4 h-4" /> {t.addTitle}</p>
        <input required value={ref} onChange={e => setRef(e.target.value)} placeholder={t.refPh} autoCapitalize="characters"
          className="w-full border border-brand-blue-100 rounded-xl px-3 py-3 text-sm uppercase placeholder:normal-case" />
        <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t.emailPh} autoComplete="email"
          className="w-full border border-brand-blue-100 rounded-xl px-3 py-3 text-sm" />
        {error && <p className="text-xs text-brand-red-500">{error}</p>}
        <button type="submit" disabled={adding} className="w-full flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-3 rounded-xl text-sm font-bold disabled:opacity-60">
          {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} {adding ? t.adding : t.add}
        </button>
      </form>
    </div>
  );
}

export default function MyAppointmentsClient() {
  return <Sections view={{ visits_main: Screen }} />;
}
