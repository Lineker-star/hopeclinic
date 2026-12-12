'use client';
import { useEffect, useState, useCallback } from 'react';
import { Calendar, User, CheckCircle, XCircle, AlertCircle, Download, Search, RefreshCw, Phone, MessageCircle, Mail } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import { telHref, waHref } from '@/lib/site-settings';

interface Appointment {
  id: string; reference_number: string;
  patient_name: string; patient_email: string; patient_phone?: string;
  appointment_date: string; appointment_time: string;
  reason?: string; status: string; admin_notes?: string; notes?: string | null;
  created_at: string;
  language?: string | null; reminder_sent_at?: string | null; feedback_rating?: number | null; feedback_comment?: string | null;
  payment_status?: string | null; payment_amount?: number | null; payment_method?: string | null; payment_reference?: string | null;
  doctor?: { name: string }; department?: { name: string };
}

const STATUS = {
  PENDING:     { label: 'Pending',     cls: 'bg-amber-100 text-amber-700',  icon: AlertCircle  },
  CONFIRMED:   { label: 'Confirmed',   cls: 'bg-green-100 text-green-800',  icon: CheckCircle  },
  COMPLETED:   { label: 'Completed',   cls: 'bg-gray-100  text-gray-600',   icon: CheckCircle  },
  CANCELLED:   { label: 'Cancelled',   cls: 'bg-red-100   text-red-700',    icon: XCircle      },
  RESCHEDULED: { label: 'Rescheduled', cls: 'bg-blue-100  text-blue-700',   icon: Calendar     },
  NO_SHOW:     { label: 'No-show',     cls: 'bg-red-50    text-red-700',    icon: XCircle      },
} as const;

type StatusKey = keyof typeof STATUS;


export default function AppointmentsManager() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search,    setSearch]    = useState('');
  const [campaignOnly, setCampaignOnly] = useState(false);
  const [selected,  setSelected]  = useState<Appointment | null>(null);
  const [noteText,  setNoteText]  = useState('');
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState('');

  const fetchAppointments = useCallback(async () => {
    const url = statusFilter === 'ALL' ? '/api/admin/appointments' : `/api/admin/appointments?status=${statusFilter}`;
    try {
      const r = await fetch(url, { cache: 'no-store' });
      const d = await r.json().catch(() => null);
      if (r.ok && Array.isArray(d)) { setAppointments(d); setError(''); }
      else setError(r.status === 503 ? 'Database not available — appointments cannot be loaded.' : (d?.error ?? 'Could not load appointments'));
    } catch { setError('Network error — could not load appointments.'); }
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => {
    fetchAppointments();
    // Real-time subscription for new bookings
    const sb = createClient();
    const channel = sb?.channel('appointments_admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => { fetchAppointments(); })
      .subscribe();
    // Fallback polling (realtime needs RLS read access, which appointments intentionally lack)
    const poll = setInterval(fetchAppointments, 30_000);
    return () => { clearInterval(poll); if (sb && channel) sb.removeChannel(channel); };
  }, [fetchAppointments]);

  const updateStatus = async (id: string, status: string) => {
    const before = appointments;
    setAppointments(p => p.map(a => a.id === id ? { ...a, status } : a));
    if (selected?.id === id) setSelected(s => s ? { ...s, status } : null);
    const res = await fetch(`/api/admin/appointments/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }).catch(() => null);
    if (!res?.ok) { setAppointments(before); setError('Status could not be saved. Please retry.'); }
  };

  const exportCsv = () => {
    const cols = ['reference_number', 'patient_name', 'patient_email', 'patient_phone', 'appointment_date', 'appointment_time', 'status', 'reason', 'notes', 'admin_notes', 'language', 'payment_status', 'payment_amount', 'payment_method', 'payment_reference', 'feedback_rating', 'created_at'] as const;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...filtered.map(a => cols.map(c => esc((a as unknown as Record<string, unknown>)[c])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `appointments-${new Date().toISOString().slice(0, 10)}.csv`; link.click();
    URL.revokeObjectURL(url);
  };

  const saveNote = async () => {
    if (!selected) return;
    setSaving(true);
    setAppointments(p => p.map(a => a.id === selected.id ? { ...a, admin_notes: noteText } : a));
    setSelected(s => s ? { ...s, admin_notes: noteText } : null);
    const res = await fetch(`/api/admin/appointments/${selected.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ admin_notes: noteText }) }).catch(() => null);
    if (!res?.ok) setError('Note could not be saved.');
    setSaving(false);
  };

  const isCampaign = (a: Appointment) => /Campaign:/i.test(a.notes ?? '');
  const campaignCount = appointments.filter(isCampaign).length;
  const filtered = appointments.filter(a => (!campaignOnly || isCampaign(a))).filter(a => !search || a.patient_name.toLowerCase().includes(search.toLowerCase()) || (a.patient_email ?? '').toLowerCase().includes(search.toLowerCase()) || (a.reference_number ?? '').toLowerCase().includes(search.toLowerCase()));

  const pending   = appointments.filter(a => a.status === 'PENDING').length;
  const confirmed = appointments.filter(a => a.status === 'CONFIRMED').length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Appointments</h1>
          <p className="text-brand-muted text-sm">{appointments.length} total · {pending} pending · {confirmed} confirmed</p>
        </div>
        <button onClick={exportCsv} disabled={filtered.length === 0} className="disabled:opacity-50 flex items-center gap-2 border border-brand-blue-100 text-brand-ink px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-50 transition-colors">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {error && <div role="alert" className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">{error}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {(['ALL', ...Object.keys(STATUS)] as const).map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${statusFilter === s ? 'bg-brand-blue-600 text-white' : 'bg-white text-brand-body border border-brand-blue-100 hover:border-brand-blue-600'}`}>
            {s === 'ALL' ? `All (${appointments.length})` : STATUS[s as StatusKey]?.label}
            {s === 'PENDING' && pending > 0 && <span className="ml-1 bg-brand-yellow-400 text-brand-ink text-[10px] px-1 rounded-full">{pending}</span>}
          </button>
        ))}
        <button onClick={() => setCampaignOnly(v => !v)} aria-pressed={campaignOnly}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${campaignOnly ? 'bg-brand-blue-700 text-white' : 'bg-white text-brand-blue-700 border border-brand-blue-600/40 hover:border-brand-blue-600'}`}>
          🩺 Campaign bookings ({campaignCount})
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-5 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-muted" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, email or ref…"
          className="w-full pl-9 pr-4 py-2.5 border border-brand-blue-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Table */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-brand-blue-100 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-brand-muted"><RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 opacity-40" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead className="bg-surface-soft border-b border-brand-blue-100">
                  <tr>{['Ref #', 'Patient', 'Date', 'Time', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-brand-body uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-brand-blue-100">
                  {filtered.map(apt => {
                    const cfg = STATUS[apt.status as StatusKey] ?? STATUS.PENDING;
                    const Icon = cfg.icon;
                    return (
                      <tr key={apt.id} onClick={() => {
                        setSelected(apt); setNoteText(apt.admin_notes ?? '');
                        // On phones the details sit below the table: bring them into view
                        if (window.innerWidth < 1024) requestAnimationFrame(() => document.getElementById('apt-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                      }}
                        className={`cursor-pointer transition-colors ${selected?.id === apt.id ? 'bg-brand-blue-50' : 'hover:bg-surface-soft'}`}>
                        <td className="px-4 py-3 font-mono text-[11px] text-brand-muted">{apt.reference_number}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-brand-ink text-sm">{apt.patient_name}{isCampaign(apt) && <span className="ml-1.5 align-middle text-[9px] font-bold uppercase bg-brand-blue-700 text-white px-1.5 py-0.5 rounded">Campaign</span>}</p>
                          <p className="text-brand-muted text-xs truncate max-w-[140px]">{apt.patient_email}</p>
                        </td>
                        <td className="px-4 py-3 text-brand-body text-xs whitespace-nowrap">
                          {formatDate(`${apt.appointment_date}T12:00:00`, 'en-GB', { day: 'numeric', month: 'short', year: '2-digit' })}
                        </td>
                        <td className="px-4 py-3 text-brand-body text-xs">{String(apt.appointment_time).slice(0, 5)}</td>
                        <td className="px-4 py-3">
                          <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full w-fit ${cfg.cls}`}>
                            <Icon className="w-3 h-3" />{cfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                            {apt.status === 'PENDING' && (
                              <button onClick={() => updateStatus(apt.id, 'CONFIRMED')}
                                className="text-[11px] bg-green-700 text-white px-2 py-1 rounded hover:bg-green-800 transition-colors">Confirm</button>
                            )}
                            {!['CANCELLED', 'COMPLETED'].includes(apt.status) && (
                              <button onClick={() => updateStatus(apt.id, 'CANCELLED')}
                                className="text-[11px] bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700 transition-colors">Cancel</button>
                            )}
                            {apt.status === 'CONFIRMED' && (
                              <button onClick={() => updateStatus(apt.id, 'COMPLETED')}
                                className="text-[11px] bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700 transition-colors">Done</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="p-10 text-center text-brand-muted text-sm">No appointments match your filter.</div>
              )}
            </div>
          )}
        </div>

        {/* Detail panel */}
        <div id="apt-detail" className="bg-white rounded-xl shadow-sm border border-brand-blue-100 p-5 scroll-mt-20 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          {selected ? (
            <>
              <h2 className="font-bold text-brand-ink mb-4 flex items-center gap-2"
                style={{ fontFamily: 'Cormorant Garamond, serif' }}>
                <User className="w-4 h-4 text-brand-blue-600" /> Appointment Details
              </h2>
              <div className="space-y-2 text-sm mb-4">
                {[
                  ['Reference', selected.reference_number],
                  ['Patient',   selected.patient_name],
                  ['Email',     selected.patient_email],
                  ['Phone',     selected.patient_phone ?? '—'],
                  ['Date',      formatDate(`${selected.appointment_date}T12:00:00`, 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })],
                  ['Time',      String(selected.appointment_time).slice(0, 5)],
                  ['Doctor / service', selected.doctor?.name ?? selected.department?.name ?? (selected.notes || '—')],
                  ['Reason',    selected.reason ?? '—'],
                  ['Language',  selected.language === 'fr' ? 'Français' : 'English'],
                  ['Payment',   [selected.payment_status ?? 'UNPAID', selected.payment_amount ? `${selected.payment_amount.toLocaleString('fr-FR')} XAF` : '', selected.payment_method ?? '', selected.payment_reference ? `#${selected.payment_reference}` : ''].filter(Boolean).join(' · ')],
                  ['Reminder',  selected.reminder_sent_at ? formatDate(selected.reminder_sent_at, 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'],
                  ...(selected.feedback_rating ? [['Feedback', `${'★'.repeat(selected.feedback_rating)} ${selected.feedback_comment ?? ''}`]] : []),
                  ['Received',  formatDate(selected.created_at, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2 border-b border-brand-blue-100 py-1.5 last:border-0">
                    <span className="text-brand-muted flex-shrink-0">{label}</span>
                    <span className="text-brand-ink font-medium text-right text-xs">{value}</span>
                  </div>
                ))}
              </div>

              {/* Contact the patient */}
              <div className="flex gap-2 mb-4">
                {selected.patient_phone && <a href={telHref(selected.patient_phone)} className="flex-1 inline-flex items-center justify-center gap-1 border border-brand-blue-100 rounded-lg py-2 text-xs font-semibold text-brand-ink hover:border-brand-blue-600"><Phone className="w-3.5 h-3.5" /> Call</a>}
                {selected.patient_phone && <a href={waHref(selected.patient_phone, `Hello ${selected.patient_name}, Hope Clinic Koumé about your appointment ${selected.reference_number} on ${selected.appointment_date} at ${String(selected.appointment_time).slice(0, 5)}.`)} target="_blank" rel="noopener noreferrer" className="flex-1 inline-flex items-center justify-center gap-1 bg-success text-success-ink rounded-lg py-2 text-xs font-semibold"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp</a>}
                <a href={`mailto:${selected.patient_email}?subject=${encodeURIComponent(`Your appointment ${selected.reference_number} — Hope Clinic Koumé`)}`} className="flex-1 inline-flex items-center justify-center gap-1 border border-brand-blue-100 rounded-lg py-2 text-xs font-semibold text-brand-ink hover:border-brand-blue-600"><Mail className="w-3.5 h-3.5" /> Email</a>
              </div>

              {/* Status actions */}
              <div className="flex flex-col gap-2 mb-4">
                {selected.status === 'PENDING' && (
                  <button onClick={() => updateStatus(selected.id, 'CONFIRMED')}
                    className="w-full bg-green-700 text-white py-2 rounded-lg text-sm font-semibold hover:bg-green-800 transition-colors flex items-center justify-center gap-2">
                    <CheckCircle className="w-4 h-4" /> Confirm Appointment
                  </button>
                )}
                {selected.status === 'CONFIRMED' && (
                  <button onClick={() => updateStatus(selected.id, 'COMPLETED')}
                    className="w-full bg-brand-blue-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
                    Mark as Completed
                  </button>
                )}
                {!['CANCELLED', 'COMPLETED'].includes(selected.status) && (
                  <button onClick={() => updateStatus(selected.id, 'CANCELLED')}
                    className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2">
                    <XCircle className="w-4 h-4" /> Cancel Appointment
                  </button>
                )}
              </div>

              {/* Admin notes */}
              <div>
                <label className="block text-xs font-semibold text-brand-ink mb-1">Admin Notes</label>
                <textarea value={noteText} onChange={e => setNoteText(e.target.value)} rows={3}
                  className="w-full border border-brand-blue-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 resize-none mb-2" />
                <button onClick={saveNote} disabled={saving}
                  className="w-full flex items-center justify-center gap-2 bg-brand-yellow-400 text-brand-ink py-2 rounded-lg text-sm font-bold hover:bg-brand-yellow-500 transition-colors disabled:opacity-60">
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
                  {saving ? 'Saving…' : 'Save Note'}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-10 text-brand-muted">
              <Calendar className="w-10 h-10 mb-3 opacity-25" />
              <p className="text-sm">Click an appointment to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
