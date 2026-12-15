'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { TR, patientLang, localePrefix, dateLocale, localizeMessage } from '@/lib/i18n-booking';
import { Search, Calendar, Clock, CheckCircle, AlertCircle, XCircle, Loader2, Phone, MessageCircle, CalendarPlus, Download } from 'lucide-react';
import { CLINIC_LOCATION, clinicNow, downloadIcs, googleCalendarUrl, type CalendarEvent } from '@/lib/booking';
import { useSiteInfo } from '@/hooks/useSiteSettings';
import { telHref, waHref } from '@/lib/site-settings';
import MobileMoneyBox from '@/components/booking/MobileMoneyBox';
import NotifyMe from '@/components/app/NotifyMe';
import { bgUrl, useSection } from '@/components/home/HomeContent';
import { Sections, useWords } from '@/components/pages/PageParts';

interface Result {
  reference_number: string;
  patient_name: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  reason?: string;
  notes?: string | null;
  created_at?: string;
  campaign?: string | null;
  payment_status?: string | null;
}

const STATUS: Record<string, { label: string; color: string; bg: string; icon: typeof CheckCircle; text: string }> = {
  PENDING: { label: 'Pending confirmation', color: '#B45309', bg: '#FEF3C7', icon: AlertCircle, text: 'We have received your request. Our team will call or email you to confirm.' },
  CONFIRMED: { label: 'Confirmed', color: '#15803D', bg: '#DCFCE7', icon: CheckCircle, text: 'Your appointment is confirmed. Please arrive 15 minutes early with any previous medical records.' },
  COMPLETED: { label: 'Completed', color: '#4B5563', bg: '#F3F4F6', icon: CheckCircle, text: 'This appointment has taken place. Thank you for trusting Hope Clinic.' },
  CANCELLED: { label: 'Cancelled', color: '#B91C1C', bg: '#FEE2E2', icon: XCircle, text: 'This appointment was cancelled. You can book a new one at any time.' },
  RESCHEDULED: { label: 'Rescheduled', color: '#1D4ED8', bg: '#DBEAFE', icon: Calendar, text: 'Your appointment was moved to the date and time below. Contact us if it does not suit you.' },
  NO_SHOW: { label: 'Missed', color: '#B91C1C', bg: '#FEE2E2', icon: XCircle, text: 'This appointment was missed. Please book again if you still need care.' },
};

function Tracker() {
  const info = useSiteInfo();
  const params = useParams<{ locale?: string }>();
  const lang = patientLang(params?.locale);
  const t = useWords('tracker_main', TR[lang]);
  const banner = useSection('tracker_main').s('image') || '/images/site/page-booking.webp';
  const lp = localePrefix(lang);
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
      else setCancelError(localizeMessage(lang, data.error || t.cancelErr));
    } catch {
      setCancelError(t.cancelNet);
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
      else if (res.status >= 500) setError(t.unavailable);
      else setError(localizeMessage(lang, data.error || t.notFound));
    } catch {
      setError(t.network);
    } finally {
      setLoading(false);
    }
  };

  const s0 = result ? STATUS[result.status] ?? STATUS.PENDING : null;
  const s = s0 && result ? { ...s0, label: (t.status[result.status] ?? t.status.PENDING)[0], text: (t.status[result.status] ?? t.status.PENDING)[1] } : null;
  const upcoming = Boolean(result && ['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(result.status) && result.appointment_date >= clinicNow().date);
  const calEvent: CalendarEvent | null = result ? {
    reference: result.reference_number, date: result.appointment_date, time: String(result.appointment_time).slice(0, 5),
    title: t.calTitle,
    details: t.calDetails(result.reference_number, info.emergency_phone),
    location: CLINIC_LOCATION,
  } : null;

  return (
    <div className={`bg-surface-soft min-h-screen ${lang === 'fr' ? 'notranslate' : ''}`} translate={lang === 'fr' ? 'no' : undefined}>
      <div className="page-hero relative py-14 bg-cover bg-center" style={{ backgroundImage: bgUrl(banner) }}>
        <div className="absolute inset-0 hero-overlay" />
        <div className="relative text-center text-white px-4">
          <span className="brand-kicker">{t.kicker}</span>
          <h1 className="text-3xl sm:text-4xl font-bold mt-1" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.title}</h1>
          <p className="text-brand-blue-50 text-sm mt-1">{t.sub}</p>
        </div>
      </div>

      <div className="max-w-xl mx-auto px-4 py-10">
        <form onSubmit={lookup} className="bg-white rounded-2xl shadow-md border border-brand-blue-100 p-6 sm:p-8 space-y-4">
          <div>
            <label htmlFor="tr-ref" className="block text-sm font-medium text-brand-body mb-1.5">{t.refLbl}</label>
            <input id="tr-ref" required value={reference} onChange={e => setReference(e.target.value.toUpperCase())} placeholder="HC-261203-AB12"
              className="w-full border border-brand-blue-100 rounded-xl px-4 py-2.5 text-sm tracking-wider focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600" />
          </div>
          <div>
            <label htmlFor="tr-email" className="block text-sm font-medium text-brand-body mb-1.5">{t.emailLbl}</label>
            <input id="tr-email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder={t.emailPh}
              className="w-full border border-brand-blue-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-brand-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-brand-blue-700 transition-colors disabled:opacity-60">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} {t.check}
          </button>
          {error && <p role="alert" className="text-sm text-brand-red-500 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}
        </form>

        {result && s && (
          <div className="mt-6 bg-white rounded-2xl shadow-md border border-brand-blue-100 p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs uppercase tracking-widest text-brand-muted">{t.reference}</p>
                <p className="text-xl font-black text-brand-ink tracking-wider">{result.reference_number}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold" style={{ color: s.color, backgroundColor: s.bg }}>
                <s.icon className="w-4 h-4" /> {s.label}
              </span>
            </div>
            <p className="mt-4 text-sm text-brand-body">{s.text}</p>
            <div className="mt-5 grid sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2 bg-surface-soft rounded-xl p-3"><Calendar className="w-4 h-4 text-brand-ink" />
                {new Date(`${result.appointment_date}T12:00:00`).toLocaleDateString(dateLocale(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
              <div className="flex items-center gap-2 bg-surface-soft rounded-xl p-3"><Clock className="w-4 h-4 text-brand-ink" /> {String(result.appointment_time).slice(0, 5)}</div>
            </div>
            {result.notes && <p className="mt-3 text-xs text-brand-muted">{result.notes}</p>}
            {upcoming && calEvent && (
              <div className="mt-5 pt-5 border-t border-brand-blue-100 space-y-3">
                <NotifyMe lang={lang} reference={result.reference_number} email={email.trim()} date={result.appointment_date} time={String(result.appointment_time)} status={result.status} />
                {result.status !== 'CANCELLED' && (
                  <MobileMoneyBox lang={lang} reference={result.reference_number} email={email.trim()} campaign={Boolean(result.campaign)} paymentStatus={result.payment_status} />
                )}
                <div className="flex flex-wrap gap-2">
                  <a href={googleCalendarUrl(calEvent)} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-brand-blue-100 px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
                    <CalendarPlus className="w-4 h-4" /> {t.gcal}
                  </a>
                  <button type="button" onClick={() => downloadIcs(calEvent)}
                    className="inline-flex items-center gap-2 border border-brand-blue-100 px-3 py-2 rounded-lg text-sm font-semibold text-brand-ink hover:border-brand-blue-600">
                    <Download className="w-4 h-4" /> {t.ics}
                  </button>
                  {!cancelOpen && (
                    <button type="button" onClick={() => setCancelOpen(true)}
                      className="inline-flex items-center gap-2 border border-red-200 px-3 py-2 rounded-lg text-sm font-semibold text-brand-red-500 hover:bg-red-50 sm:ml-auto">
                      <XCircle className="w-4 h-4" /> {t.cancel}
                    </button>
                  )}
                </div>
                {cancelOpen && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
                    <p className="text-sm font-semibold text-brand-red-500">{t.cancelQ}</p>
                    <label htmlFor="tr-cancel-reason" className="block text-xs text-brand-body">{t.cancelReason}</label>
                    <input id="tr-cancel-reason" value={cancelReason} maxLength={500} onChange={e => setCancelReason(e.target.value)}
                      placeholder={t.cancelPh}
                      className="w-full border border-red-200 bg-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-200" />
                    {cancelError && <p role="alert" className="text-sm text-brand-red-500">{cancelError}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={cancel} disabled={cancelling}
                        className="inline-flex items-center gap-2 bg-brand-red-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-red-600 disabled:opacity-60">
                        {cancelling && <Loader2 className="w-4 h-4 animate-spin" />} {t.yesCancel}
                      </button>
                      <button type="button" onClick={() => setCancelOpen(false)} className="px-4 py-2 rounded-lg text-sm font-semibold text-brand-body hover:bg-white">
                        {t.keep}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {result.status === 'CANCELLED' && (
              <Link href={`${lp}/booking`} className="mt-5 inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-blue-700">
                <Calendar className="w-4 h-4" /> {t.newBooking}
              </Link>
            )}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-brand-body space-y-3">
          <p>{t.change}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <a href={telHref(info.phones[1]?.number ?? info.emergency_phone)} className="inline-flex items-center gap-2 border border-brand-blue-100 bg-white px-4 py-2 rounded-lg font-semibold text-brand-ink hover:border-brand-blue-600">
              <Phone className="w-4 h-4" /> {info.phones[1]?.number ?? info.emergency_phone}
            </a>
            <a href={waHref(info.whatsapp, reference ? t.waText(reference) : undefined)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-success text-success-ink px-4 py-2 rounded-lg font-semibold hover:brightness-105">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          </div>
          <p>{t.noBooking} <Link href={`${lp}/booking`} className="text-brand-ink font-semibold hover:underline">{t.book}</Link></p>
        </div>
      </div>
    </div>
  );
}

export default function AppointmentTracker() {
  return <Sections view={{ tracker_main: Tracker }} />;
}
