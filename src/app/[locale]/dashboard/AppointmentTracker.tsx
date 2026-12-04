'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Calendar, Clock, CheckCircle, AlertCircle, XCircle, Loader2, Phone, MessageCircle, CalendarPlus, Download } from 'lucide-react';
import { CLINIC_LOCATION, clinicNow, downloadIcs, googleCalendarUrl, type CalendarEvent } from '@/lib/booking';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';

interface Result {
  reference_number: string;
  patient_name: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  reason?: string;
  notes?: string | null;
  created_at?: string;
}

const STATUS: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle; text: string }> = {
  PENDING: { label: 'Pending confirmation', color: '#B45309', bg: '#FEF3C7', icon: AlertCircle, text: 'We have received your request. Our team will call or email you to confirm.' },
  CONFIRMED: { label: 'Confirmed', color: '#15803D', bg: '#DCFCE7', icon: CheckCircle, text: 'Your appointment is confirmed. Please arrive 15 minutes early with any previous medical records.' },
  COMPLETED: { label: 'Completed', color: '#4B5563', bg: '#F3F4F6', icon: CheckCircle, text: 'This appointment has taken place. Thank you for trusting Hope Clinic.' },
  CANCELLED: { label: 'Cancelled', color: '#B91C1C', bg: '#FEE2E2', icon: XCircle, text: 'This appointment was cancelled. You can book a new one at any time.' },
  RESCHEDULED: { label: 'Rescheduled', color: '#1D4ED8', bg: '#DBEAFE', icon: Calendar, text: 'Your appointment was moved to the date and time below. Contact us if it does not suit you.' },
  NO_SHOW: { label: 'Missed', color: '#B91C1C', bg: '#FEE2E2', icon: XCircle, text: 'This appointment was missed. Please book again if you still need care.' },
};

export default function AppointmentTracker() {
  const info = useSiteInfo();
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const cancel = async () => {
    if (!result) return;
    setCancelling(true); setCancelError('');
    try {
      const res = await fetch('/api/appointments/cancel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: result.reference_number, email, reason: cancelReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) { setResult({ ...result, status: 'CANCELLED' }); setCancelOpen(false); }
      else setCancelError(data.error || 'Could not cancel. Please call or WhatsApp us.');
    } catch {
      setCancelError('Network error. Please try again, or call or WhatsApp us.');
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) setReference(ref.toUpperCase());
  }, []);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(''); setResult(null); setCancelOpen(false); setCancelError('');
    try {
      const res = await fetch('/api/appointments/lookup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setResult(data);
      else if (res.status >= 500) setError('Online tracking is temporarily unavailable. Please call or WhatsApp us with your reference.');
      else setError(data.error || 'No appointment found.');
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const s = result ? STATUS[result.status] ?? STATUS.PENDING : null;
  const upcoming = Boolean(result && ['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(result.status) && result.appointment_date >= clinicNow().date);
  const calEvent: CalendarEvent | null = result ? {
    reference: result.reference_number, date: result.appointment_date, time: String(result.appointment_time).slice(0, 5),
    title: 'Hope Clinic Koumé appointment',
    details: `Booking reference: ${result.reference_number}\nPlease arrive 15 minutes early. Emergency 24/7: ${info.emergency_phone}`,
    location: CLINIC_LOCATION,
  } : null;

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <div className="relative py-14 bg-cover bg-center" style={{ backgroundImage: "url('/images/site/page-booking.webp')" }}>
        <div className="absolute inset-0 bg-[#0F2340]/85" />
        <div className="relative text-center text-white px-4">
          <span className="text-[#D4A017] font-semibold text-sm uppercase tracking-widest">Patients</span>
          <h1 className="text-3xl sm:text-4xl font-bold mt-1" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Track My Appointment</h1>
          <p className="text-white/75 text-sm mt-1">Enter the reference you received when booking</p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 py-10">
        <form onSubmit={lookup} className="bg-white rounded-2xl shadow-md border border-[#D1DCF5] p-6 sm:p-8 space-y-4">
          <div>
            <label htmlFor="tr-ref" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Booking reference *</label>
            <input id="tr-ref" required value={reference} onChange={e => setReference(e.target.value.toUpperCase())} placeholder="HC-261203-AB12"
              className="w-full border border-[#D1DCF5] rounded-xl px-4 py-2.5 text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340]" />
          </div>
          <div>
            <label htmlFor="tr-email" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Email used for booking *</label>
            <input id="tr-email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com"
              className="w-full border border-[#D1DCF5] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340]" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[#0F2340] text-white py-3 rounded-xl font-semibold hover:bg-[#1B3A6B] transition-colors disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Check status
          </button>
          {error && <p role="alert" className="text-sm text-[#C8102E] bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}
        </form>

        {result && s && (
          <div className="mt-6 bg-white rounded-2xl shadow-md border border-[#D1DCF5] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#8896B3]">Reference</p>
                <p className="text-xl font-black text-[#0F2340] tracking-wider">{result.reference_number}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold" style={{ color: s.color, backgroundColor: s.bg }}>
                <s.icon className="w-4 h-4" /> {s.label}
              </span>
            </div>
            <p className="mt-4 text-sm text-[#4A5568]">{s.text}</p>
            <div className="mt-5 grid sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 bg-[#F8FAFF] rounded-xl p-3"><Calendar className="w-4 h-4 text-[#0F2340]" />
                {new Date(`${result.appointment_date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
              <div className="flex items-center gap-2 bg-[#F8FAFF] rounded-xl p-3"><Clock className="w-4 h-4 text-[#0F2340]" /> {String(result.appointment_time).slice(0, 5)}</div>
            </div>
            {result.notes && <p className="mt-3 text-xs text-[#8896B3]">{result.notes}</p>}
            {upcoming && calEvent && (
              <div className="mt-5 pt-5 border-t border-[#D1DCF5] space-y-3">
                <div className="flex flex-wrap gap-2">
                  <a href={googleCalendarUrl(calEvent)} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-[#D1DCF5] px-3 py-2 rounded-lg text-sm font-semibold text-[#0F2340] hover:border-[#0F2340]">
                    <CalendarPlus className="w-4 h-4" /> Google Calendar
                  </a>
                  <button type="button" onClick={() => downloadIcs(calEvent)}
                    className="inline-flex items-center gap-2 border border-[#D1DCF5] px-3 py-2 rounded-lg text-sm font-semibold text-[#0F2340] hover:border-[#0F2340]">
                    <Download className="w-4 h-4" /> Apple / Outlook (.ics)
                  </button>
                  {!cancelOpen && (
                    <button type="button" onClick={() => setCancelOpen(true)}
                      className="inline-flex items-center gap-2 border border-red-200 px-3 py-2 rounded-lg text-sm font-semibold text-[#C8102E] hover:bg-red-50 sm:ml-auto">
                      <XCircle className="w-4 h-4" /> Cancel appointment
                    </button>
                  )}
                </div>
                {cancelOpen && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-[#C8102E]">Cancel this appointment?</p>
                    <label htmlFor="tr-cancel-reason" className="block text-xs text-[#4A5568]">Reason (optional), so we can help you better</label>
                    <input id="tr-cancel-reason" value={cancelReason} maxLength={500} onChange={e => setCancelReason(e.target.value)}
                      placeholder="e.g. I can't come on that day"
                      className="w-full border border-red-200 bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200" />
                    {cancelError && <p role="alert" className="text-sm text-[#C8102E]">{cancelError}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={cancel} disabled={cancelling}
                        className="inline-flex items-center gap-2 bg-[#C8102E] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#a50d26] disabled:opacity-60">
                        {cancelling && <Loader2 className="w-4 h-4 animate-spin" />} Yes, cancel it
                      </button>
                      <button type="button" onClick={() => setCancelOpen(false)} className="px-4 py-2 rounded-lg text-sm font-semibold text-[#4A5568] hover:bg-white">
                        Keep my appointment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {result.status === 'CANCELLED' && (
              <Link href="/booking" className="mt-5 inline-flex items-center gap-2 bg-[#0F2340] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#1B3A6B]">
                <Calendar className="w-4 h-4" /> Book a new appointment
              </Link>
            )}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-[#4A5568] space-y-3">
          <p>Need to change your appointment? Contact us with your reference:</p>
          <div className="flex flex-wrap justify-center gap-2">
            <a href={telHref(info.phones[1]?.number ?? info.emergency_phone)} className="inline-flex items-center gap-2 border border-[#D1DCF5] bg-white px-4 py-2 rounded-lg font-semibold text-[#0F2340] hover:border-[#0F2340]">
              <Phone className="w-4 h-4" /> {info.phones[1]?.number ?? info.emergency_phone}
            </a>
            <a href={waHref(info.whatsapp, reference ? `Hello Hope Clinic, about my appointment ${reference}` : undefined)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#1eb957]">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          </div>
          <p>No booking yet? <Link href="/booking" className="text-[#0F2340] font-semibold hover:underline">Book an appointment</Link></p>
        </div>
      </div>
    </div>
  );
}
