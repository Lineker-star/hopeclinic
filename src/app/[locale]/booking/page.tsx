'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/ui/SafeImage';
import { departments as SEED_DEPTS } from '@/data/departments';
import { doctors as SEED_DOCTORS } from '@/data/doctors';
import { fetchList } from '@/lib/public-api';
import { useCampaign, useSiteInfo } from '@/hooks/useSiteSettings';
import { campaignStatus, telHref, waHref } from '@/lib/site-settings';
import { initials } from '@/lib/utils';
import {
  CheckCircle, ArrowRight, ArrowLeft, Calendar, Clock, User, ClipboardList, Heart,
  Copy, MessageCircle, Phone, AlertTriangle, Sparkles, Loader2, CalendarPlus, Download,
} from 'lucide-react';
import {
  TIME_SLOTS, MAX_DAYS_AHEAD, CLINIC_LOCATION, addDaysISO, clinicNow, dateProblem, isSlotPast,
  downloadIcs, googleCalendarUrl, type CalendarEvent,
} from '@/lib/booking';

const steps = [
  { n: 1, label: 'Service', icon: Heart },
  { n: 2, label: 'Doctor', icon: User },
  { n: 3, label: 'Date & Time', icon: Calendar },
  { n: 4, label: 'Your Details', icon: ClipboardList },
  { n: 5, label: 'Confirm', icon: CheckCircle },
];

type SlotState = { time: string; available: boolean; reason?: 'past' | 'full' | 'doctor_busy'; left?: number };
const DRAFT_KEY = 'hc-booking-draft';

interface DeptOption { id: string; slug: string; name: string; description: string; color: string; isCampaign?: boolean }
interface DoctorOption { id: string; name: string; titlePrefix: string; specialization: string; imageUrl: string; experience: number; departmentId?: string; departmentSlug?: string; availableDays: string[] }

const SEED_DEPT_OPTIONS: DeptOption[] = SEED_DEPTS.filter(d => d.isActive).map(d => ({ id: d.id, slug: d.slug, name: d.name, description: d.description, color: d.color }));
const SEED_DOCTOR_OPTIONS: DoctorOption[] = SEED_DOCTORS.filter(d => d.isActive).map(d => ({
  id: d.id, name: d.name, titlePrefix: d.titlePrefix, specialization: d.specialization, imageUrl: d.imageUrl,
  experience: d.experience, departmentSlug: d.departmentSlug, availableDays: d.availableDays,
}));

const EMPTY = { department: '', doctor: '', date: '', time: '', reason: '', name: '', email: '', phone: '' };
const ANY_DOCTOR = 'any';

const prettyDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function BookingPage() {
  const { campaign } = useCampaign();
  const info = useSiteInfo();
  const campaignLive = campaignStatus(campaign).live;

  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState(EMPTY);
  const [website, setWebsite] = useState(''); // honeypot
  const [depts, setDepts] = useState<DeptOption[]>(SEED_DEPT_OPTIONS);
  const [doctors, setDoctors] = useState<DoctorOption[]>(SEED_DOCTOR_OPTIONS);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [reference, setReference] = useState('');
  const [copied, setCopied] = useState(false);
  const [slots, setSlots] = useState<SlotState[] | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsRefresh, setSlotsRefresh] = useState(0);
  const [duplicate, setDuplicate] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  // Restore an unfinished booking after a refresh (same tab only)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      const hasLinkPrefill = /[?&](doctor|department|campaign)=/.test(window.location.search);
      if (raw && !hasLinkPrefill) {
        const d = JSON.parse(raw) as { selected?: typeof EMPTY; step?: number };
        if (d.selected) setSelected({ ...EMPTY, ...d.selected });
        if (d.step && d.step >= 1 && d.step <= 5) setStep(d.step);
      }
    } catch { /* ignore */ }
    setDraftReady(true);
  }, []);
  useEffect(() => {
    if (!draftReady) return;
    try {
      if (reference) sessionStorage.removeItem(DRAFT_KEY);
      else sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ selected, step }));
    } catch { /* ignore */ }
  }, [selected, step, reference, draftReady]);

  // Live departments/doctors from the CMS (fallback: built-in lists)
  useEffect(() => {
    (async () => {
      const [d, doc] = await Promise.all([fetchList<Record<string, unknown>>('departments'), fetchList<Record<string, unknown>>('doctors')]);
      const liveDepts = (d ?? []).filter(r => r.is_active !== false).map(r => ({
        id: String(r.id), slug: String(r.slug ?? r.id), name: String(r.name ?? ''), description: String(r.description ?? ''), color: String(r.color ?? '#0F2340'),
      }));
      if (liveDepts.length) setDepts(liveDepts);
      const liveDocs = (doc ?? []).filter(r => r.is_active !== false).map(r => ({
        id: String(r.id), name: String(r.name ?? ''), titlePrefix: String(r.title_prefix ?? 'Dr.'),
        specialization: String(r.specialization ?? r.role ?? ''), imageUrl: String(r.image_url ?? ''),
        experience: Number(r.experience_years ?? 0), departmentId: r.department_id ? String(r.department_id) : undefined,
        availableDays: Array.isArray(r.available_days) ? (r.available_days as string[]) : [],
      }));
      if (liveDocs.length) setDoctors(liveDocs);
    })();
  }, []);

  // Prefill from links: /booking?doctor=…, ?department=…, ?campaign=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const doctor = q.get('doctor');
    const department = q.get('department');
    const camp = q.get('campaign');
    if (!doctor && !department && !camp) return;
    setSelected(s => ({
      ...s,
      ...(doctor ? { doctor } : {}),
      ...(department ? { department } : {}),
      ...(camp ? { department: `campaign:${camp}` } : {}),
    }));
    setStep(doctor ? 3 : 2);
  }, []);

  const deptOptions = useMemo<DeptOption[]>(() => campaignLive
    ? [{
        id: `campaign:${campaign.campaign_id}`, slug: `campaign:${campaign.campaign_id}`,
        name: `${campaign.title} ${campaign.title_accent} (${campaign.subtitle.split('·').pop()?.trim()})`,
        description: `${campaign.highlight} ${campaign.highlight_accent} · ${campaign.services.length} specialties`,
        color: '#1027C9', isCampaign: true,
      }, ...depts]
    : depts, [campaignLive, campaign, depts]);

  const selectedDept = deptOptions.find(d => d.slug === selected.department || d.id === selected.department);
  const filteredDoctors = useMemo(() => {
    if (!selectedDept || selectedDept.isCampaign) return doctors;
    const list = doctors.filter(d => d.departmentId === selectedDept.id || d.departmentSlug === selectedDept.slug);
    return list.length ? list : doctors;
  }, [doctors, selectedDept]);
  const selectedDoctor = doctors.find(d => d.id === selected.doctor);

  const today = clinicNow().date;
  // Campaign bookings are limited to the campaign days
  const minDate = selectedDept?.isCampaign && campaign.start_date > today ? campaign.start_date : today;
  const maxDate = selectedDept?.isCampaign ? campaign.end_date : addDaysISO(today, MAX_DAYS_AHEAD);
  const dateErr = selected.date
    ? (dateProblem(selected.date) ?? (selected.date < minDate || selected.date > maxDate
        ? `Campaign consultations take place from ${prettyDate(campaign.start_date)} to ${prettyDate(campaign.end_date)}.`
        : null))
    : null;
  const isSunday = selected.date ? new Date(`${selected.date}T12:00:00`).getDay() === 0 : false;
  const dayName = selected.date ? new Date(`${selected.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }) : '';
  const doctorUnavailable = Boolean(selectedDoctor && selected.date && selectedDoctor.availableDays.length && !selectedDoctor.availableDays.includes(dayName));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(selected.email.trim());
  const phoneOk = !selected.phone.trim() || selected.phone.replace(/\D/g, '').length >= 6;

  // Live slot availability for the chosen date (and doctor)
  const doctorParam = selectedDoctor ? selectedDoctor.id : '';
  useEffect(() => {
    if (!selected.date || dateErr) { setSlots(null); return; }
    const ctrl = new AbortController();
    setSlotsLoading(true);
    const q = new URLSearchParams({ date: selected.date, ...(doctorParam ? { doctor: doctorParam } : {}) });
    fetch(`/api/appointments/availability?${q}`, { signal: ctrl.signal, cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => setSlots(Array.isArray(d?.slots) && d.slots.length ? d.slots : null))
      .catch(() => { if (!ctrl.signal.aborted) setSlots(null); })
      .finally(() => { if (!ctrl.signal.aborted) setSlotsLoading(false); });
    return () => ctrl.abort();
  }, [selected.date, doctorParam, dateErr, slotsRefresh]);

  // Fallback when availability can't be loaded: hide only past slots
  const slotList: SlotState[] = slots ?? TIME_SLOTS.map(time => (
    selected.date && isSlotPast(selected.date, time) ? { time, available: false, reason: 'past' } : { time, available: true }
  ));
  const timeOk = !!selected.time && slotList.some(sl => sl.time === selected.time && sl.available);
  const openSlots = slotList.filter(sl => sl.available).length;

  // Drop a chosen time that has become unavailable
  useEffect(() => {
    if (selected.time && slots && !slots.some(sl => sl.time === selected.time && sl.available)) {
      setSelected(s => ({ ...s, time: '' }));
    }
  }, [slots, selected.time]);

  const canNext =
    (step === 1 && !!selected.department) ||
    (step === 2 && !!selected.doctor) ||
    (step === 3 && !!selected.date && !dateErr && timeOk) ||
    (step === 4 && selected.name.trim().length >= 2 && emailOk && phoneOk && selected.reason.trim().length >= 3);

  const doctorLabel = selectedDoctor ? `${selectedDoctor.titlePrefix} ${selectedDoctor.name}` : 'Any available doctor';

  const summaryText = [
    'Hope Clinic Koumé — appointment request',
    selectedDept && `Service: ${selectedDept.name}`,
    `Doctor: ${doctorLabel}`,
    `Date: ${selected.date} at ${selected.time}`,
    `Name: ${selected.name}`,
    selected.phone && `Phone: ${selected.phone}`,
    `Email: ${selected.email}`,
    `Reason: ${selected.reason}`,
  ].filter(Boolean).join('\n');

  const submit = async () => {
    setSubmitting(true);
    setError('');
    setOffline(false);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_name: selected.name, patient_email: selected.email, patient_phone: selected.phone,
          appointment_date: selected.date, appointment_time: selected.time, reason: selected.reason,
          doctor_id: selectedDoctor?.id, doctor_name: doctorLabel,
          department_id: selectedDept?.isCampaign ? undefined : selectedDept?.id, department_name: selectedDept?.name,
          campaign: selectedDept?.isCampaign ? campaign.campaign_id : undefined,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.reference_number) { setDuplicate(Boolean(data.duplicate)); setReference(data.reference_number); return; }
      if (res.status >= 500) { setOffline(true); return; }
      if (data.field === 'time' || data.field === 'date') {
        // Slot taken meanwhile (or campaign date): send the patient back to pick again
        setSelected(s => ({ ...s, time: '' }));
        setSlotsRefresh(n => n + 1);
        setStep(3);
      }
      setError(data.error || 'Could not book the appointment. Please check your details.');
    } catch {
      setOffline(true);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => { setStep(1); setReference(''); setSelected(EMPTY); setOffline(false); setError(''); setDuplicate(false); };

  const calEvent: CalendarEvent = {
    reference, date: selected.date, time: selected.time,
    title: 'Hope Clinic Koumé appointment',
    details: `Booking reference: ${reference}\nService: ${selectedDept?.name ?? ''}\nDoctor: ${doctorLabel}\nPending confirmation by the clinic. Track it: https://hopeclinic.koume.org/dashboard?ref=${reference}`,
    location: CLINIC_LOCATION,
  };

  /* ── Success ── */
  if (reference) {
    return (
      <div className="min-h-screen bg-[#F8FAFF] flex items-center justify-center py-12 px-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-10 max-w-md w-full text-center border border-[#D1DCF5]">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-[#0F2340] mb-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Request received!</h1>
          <p className="text-[#4A5568] mb-5 text-sm">
            {duplicate
              ? <>You had already booked this slot, so we kept your existing request. </>
              : null}
            Our team will confirm your appointment by phone or email (<strong>{selected.email}</strong>). Keep your reference to track it.
          </p>
          <div className="bg-[#0F2340] text-white rounded-xl p-4 mb-5">
            <p className="text-xs uppercase tracking-widest text-[#D4A017]">Booking reference</p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="text-2xl font-black tracking-wider tabular-nums">{reference}</span>
              <button onClick={() => { navigator.clipboard?.writeText(reference); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                className="p-1.5 rounded-md hover:bg-white/10" aria-label="Copy reference">
                <Copy className="w-4 h-4" />
              </button>
            </div>
            {copied && <p className="text-xs text-[#D4A017] mt-1">Copied!</p>}
          </div>
          <div className="bg-[#F8FAFF] rounded-xl p-4 text-left space-y-1.5 mb-6 text-sm">
            {selectedDept && <p><span className="text-[#8896B3]">Service:</span> <strong>{selectedDept.name}</strong></p>}
            <p><span className="text-[#8896B3]">Doctor:</span> <strong>{doctorLabel}</strong></p>
            <p><span className="text-[#8896B3]">Date:</span> <strong>{prettyDate(selected.date)} · {selected.time}</strong></p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            <a href={googleCalendarUrl(calEvent)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-[#D1DCF5] px-3 py-2 rounded-lg text-xs font-semibold text-[#0F2340] hover:border-[#0F2340]">
              <CalendarPlus className="w-4 h-4" /> Google Calendar
            </a>
            <button onClick={() => downloadIcs(calEvent)}
              className="inline-flex items-center gap-1.5 border border-[#D1DCF5] px-3 py-2 rounded-lg text-xs font-semibold text-[#0F2340] hover:border-[#0F2340]">
              <Download className="w-4 h-4" /> Apple / Outlook
            </button>
            <a href={waHref(info.whatsapp, `Hello Hope Clinic, I just booked an appointment online. Reference: ${reference} (${selected.date} at ${selected.time}).`)}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#25D366] text-white px-3 py-2 rounded-lg text-xs font-semibold hover:bg-[#1eb957]">
              <MessageCircle className="w-4 h-4" /> WhatsApp us
            </a>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Link href={`/dashboard?ref=${encodeURIComponent(reference)}`} className="border-2 border-[#0F2340] text-[#0F2340] py-2.5 rounded-xl text-sm font-semibold hover:bg-[#EBF0FB] transition-colors text-center">
              Track status
            </Link>
            <button onClick={reset} className="bg-[#0F2340] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#1B3A6B] transition-colors">
              Book another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <div className="relative py-14 bg-cover bg-center" style={{ backgroundImage: "url('/images/site/page-booking.webp')" }}>
        <div className="absolute inset-0 bg-[#0F2340]/85" />
        <div className="relative text-center text-white px-4">
          <span className="text-[#D4A017] font-semibold text-sm uppercase tracking-widest">Online Booking</span>
          <h1 className="text-3xl sm:text-4xl font-bold mt-1" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Book an Appointment</h1>
          <p className="text-white/75 text-sm mt-1">No account needed · You&apos;ll get a reference to track your booking</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ol className="flex items-center justify-between mb-8 overflow-x-auto pb-2" aria-label="Booking steps">
          {steps.map(({ n, label, icon: Icon }, i) => (
            <li key={n} className="flex items-center">
              <div className="flex flex-col items-center">
                <div aria-current={n === step ? 'step' : undefined} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  n < step ? 'bg-green-500 text-white' : n === step ? 'bg-[#0F2340] text-white ring-4 ring-[#D4A017]/30' : 'bg-white border-2 border-[#D1DCF5] text-[#8896B3]'
                }`}>
                  {n < step ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span className={`text-xs mt-1 font-medium whitespace-nowrap ${n === step ? 'text-[#0F2340]' : 'text-[#8896B3]'}`}>{label}</span>
              </div>
              {i < steps.length - 1 && <div className={`h-0.5 w-6 sm:w-16 mx-1 transition-all ${n < step ? 'bg-green-500' : 'bg-[#D1DCF5]'}`} />}
            </li>
          ))}
        </ol>

        <div className="relative bg-white rounded-2xl shadow-md p-6 sm:p-8 border border-[#D1DCF5]">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-[#0F2340] mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>What do you need?</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {deptOptions.map(dept => {
                  const active = selected.department === dept.slug || selected.department === dept.id;
                  return (
                    <button key={dept.id} onClick={() => setSelected(s => ({ ...s, department: dept.slug, doctor: '' }))}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${dept.isCampaign ? 'sm:col-span-2 bg-gradient-to-r from-[#1027C9]/5 to-[#F5C842]/10' : ''} ${
                        active ? 'border-[#0F2340] bg-[#0F2340]/5' : dept.isCampaign ? 'border-[#1027C9]/40 hover:border-[#1027C9]' : 'border-[#D1DCF5] hover:border-[#0F2340]/50'
                      }`}>
                      <span className="w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: `${dept.color}1A`, color: dept.color }}>
                        {dept.isCampaign ? <Sparkles className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
                      </span>
                      <span className="min-w-0">
                        <span className={`block font-semibold text-sm ${active ? 'text-[#0F2340]' : 'text-[#1A1A2E]'}`}>{dept.name}</span>
                        <span className="block text-[#8896B3] text-xs line-clamp-1">{dept.description}</span>
                      </span>
                      {active && <CheckCircle className="w-5 h-5 text-[#0F2340] ml-auto flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-[#0F2340] mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Choose a doctor</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button onClick={() => setSelected(s => ({ ...s, doctor: ANY_DOCTOR }))}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${selected.doctor === ANY_DOCTOR ? 'border-[#0F2340] bg-[#0F2340]/5' : 'border-[#D1DCF5] hover:border-[#0F2340]/50'}`}>
                  <span className="w-14 h-14 rounded-full bg-[#EBF0FB] flex items-center justify-center flex-shrink-0"><User className="w-6 h-6 text-[#0F2340]" /></span>
                  <span>
                    <span className="block font-semibold text-sm text-[#1A1A2E]">Any available doctor</span>
                    <span className="block text-xs text-[#8896B3]">Fastest — we assign the right specialist</span>
                  </span>
                  {selected.doctor === ANY_DOCTOR && <CheckCircle className="w-5 h-5 text-[#0F2340] ml-auto" />}
                </button>
                {filteredDoctors.map(doctor => (
                  <button key={doctor.id} onClick={() => setSelected(s => ({ ...s, doctor: doctor.id }))}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${selected.doctor === doctor.id ? 'border-[#0F2340] bg-[#0F2340]/5' : 'border-[#D1DCF5] hover:border-[#0F2340]/50'}`}>
                    <span className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0 bg-[#1B3A6B] flex items-center justify-center text-white font-bold">
                      {doctor.imageUrl ? <Image src={doctor.imageUrl} alt={doctor.name} fill className="object-cover object-top" sizes="56px" /> : initials(doctor.name)}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-sm text-[#1A1A2E]">{doctor.titlePrefix} {doctor.name}</span>
                      <span className="block text-[#8896B3] text-xs truncate">{doctor.specialization}</span>
                      {doctor.experience > 0 && <span className="block text-[#8896B3] text-xs">{doctor.experience}+ years experience</span>}
                    </span>
                    {selected.doctor === doctor.id && <CheckCircle className="w-5 h-5 text-[#0F2340] flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold text-[#0F2340] mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Select date &amp; time</h2>
              <div className="mb-6">
                <label htmlFor="bk-date" className="block text-sm font-medium text-[#2D2D2D] mb-2">Date *</label>
                <input id="bk-date" type="date" min={minDate} max={maxDate} value={selected.date}
                  onChange={e => { setError(''); setSelected(s => ({ ...s, date: e.target.value })); }}
                  className="w-full sm:w-64 border border-[#D1DCF5] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340] bg-white" />
                {selectedDept?.isCampaign && (
                  <p className="mt-2 text-xs text-[#1027C9] flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Campaign days: {prettyDate(campaign.start_date)} – {prettyDate(campaign.end_date)}</p>
                )}
                {dateErr && (
                  <p className="mt-2 text-sm text-[#C8102E] flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {dateErr}{isSunday ? ` For emergencies call ${info.emergency_phone}.` : ''}</p>
                )}
                {doctorUnavailable && !dateErr && (
                  <p className="mt-2 text-sm text-amber-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {doctorLabel} usually consults on {selectedDoctor?.availableDays.join(', ')}. We will propose the closest slot.</p>
                )}
              </div>
              {selected.date && !dateErr && (
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <p className="text-sm font-medium text-[#2D2D2D]">Time slot *</p>
                    <span className="text-xs text-[#8896B3] flex items-center gap-1.5">
                      {slotsLoading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking availability…</> : `${openSlots} slot${openSlots === 1 ? '' : 's'} available`}
                    </span>
                  </div>
                  <p className="text-xs text-[#8896B3] mb-3">Morning 08:00–12:00 · Afternoon 13:00–17:00</p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {slotList.map(sl => {
                      const active = selected.time === sl.time;
                      const label = sl.reason === 'past' ? 'Passed' : sl.reason === 'doctor_busy' ? 'Doctor busy' : sl.reason === 'full' ? 'Full' : sl.left === 1 ? 'Last spot' : '';
                      return (
                        <button key={sl.time} type="button" disabled={!sl.available}
                          onClick={() => { setError(''); setSelected(s => ({ ...s, time: sl.time })); }} aria-pressed={active}
                          title={!sl.available ? label : undefined}
                          className={`flex flex-col items-center justify-center px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                            !sl.available ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed line-through decoration-gray-300'
                              : active ? 'bg-[#0F2340] border-[#0F2340] text-white'
                                : 'bg-white border-[#D1DCF5] text-[#2D2D2D] hover:border-[#0F2340] hover:text-[#0F2340]'
                          }`}>
                          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{sl.time}</span>
                          {label && <span className={`text-[10px] leading-tight no-underline ${active ? 'text-[#D4A017]' : sl.available ? 'text-amber-600' : 'text-gray-400'}`}>{label}</span>}
                        </button>
                      );
                    })}
                  </div>
                  {!slotsLoading && openSlots === 0 && (
                    <p className="mt-3 text-sm text-amber-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> No slots left on this day. Please choose another date.</p>
                  )}
                </div>
              )}
              {!selected.date && <p className="text-sm text-[#8896B3]">Choose a date to see the available times.</p>}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold text-[#0F2340] mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Your details</h2>
              <div className="space-y-4">
                <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
                  <label>Website <input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Full name *</label>
                    <input id="bk-name" type="text" autoComplete="name" value={selected.name} onChange={e => setSelected(s => ({ ...s, name: e.target.value }))} placeholder="Your full name"
                      className="w-full border border-[#D1DCF5] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340]" />
                  </div>
                  <div>
                    <label htmlFor="bk-email" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Email *</label>
                    <input id="bk-email" type="email" autoComplete="email" value={selected.email} onChange={e => setSelected(s => ({ ...s, email: e.target.value }))} placeholder="your@email.com"
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340] ${selected.email && !emailOk ? 'border-[#C8102E]' : 'border-[#D1DCF5]'}`} />
                    {selected.email && !emailOk && <p className="text-xs text-[#C8102E] mt-1">Please enter a valid email</p>}
                  </div>
                </div>
                <div>
                  <label htmlFor="bk-phone" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Phone / WhatsApp</label>
                  <input id="bk-phone" type="tel" autoComplete="tel" value={selected.phone} onChange={e => setSelected(s => ({ ...s, phone: e.target.value }))} placeholder="+237 6XX XX XX XX"
                    className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340] ${phoneOk ? 'border-[#D1DCF5]' : 'border-[#C8102E]'}`} />
                  {phoneOk
                    ? <p className="text-xs text-[#8896B3] mt-1">Recommended: we confirm most appointments by phone or WhatsApp.</p>
                    : <p className="text-xs text-[#C8102E] mt-1">Please enter a valid phone number, or leave it empty</p>}
                </div>
                <div>
                  <label htmlFor="bk-reason" className="block text-sm font-medium text-[#2D2D2D] mb-1.5">Reason for visit *</label>
                  <textarea id="bk-reason" rows={4} value={selected.reason} onChange={e => setSelected(s => ({ ...s, reason: e.target.value }))}
                    placeholder="Briefly describe your symptoms or reason for the appointment..."
                    className="w-full border border-[#D1DCF5] rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2340]/20 focus:border-[#0F2340] resize-none" />
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="text-xl font-bold text-[#0F2340] mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>Confirm your appointment</h2>
              <dl className="bg-[#F8FAFF] rounded-xl p-6 space-y-3 text-sm mb-6">
                {([
                  ['Service', selectedDept?.name],
                  ['Doctor', doctorLabel],
                  ['Date', selected.date && new Date(`${selected.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })],
                  ['Time', selected.time],
                  ['Patient', selected.name],
                  ['Contact', [selected.email, selected.phone].filter(Boolean).join(' · ')],
                  ['Reason', selected.reason],
                ] as [string, string | undefined][]).filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-[#D1DCF5] last:border-0 pb-3 last:pb-0">
                    <dt className="text-[#8896B3]">{k}</dt>
                    <dd className="font-semibold text-[#1A1A2E] text-right max-w-[65%] break-words">{v}</dd>
                  </div>
                ))}
              </dl>

              {offline && (
                <div role="alert" className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm">
                  <p className="font-semibold text-amber-800 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Online booking is temporarily unavailable.</p>
                  <p className="text-amber-800/90 mt-1">Send your request in one tap — your details are already filled in:</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <a href={waHref(info.whatsapp, summaryText)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-[#25D366] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#1eb957]">
                      <MessageCircle className="w-4 h-4" /> Send via WhatsApp
                    </a>
                    <a href={telHref(info.phones[1]?.number ?? info.emergency_phone)}
                      className="inline-flex items-center gap-2 bg-[#0F2340] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#1B3A6B]">
                      <Phone className="w-4 h-4" /> Call {info.phones[1]?.number ?? info.emergency_phone}
                    </a>
                  </div>
                </div>
              )}

              <p className="text-[#8896B3] text-xs">
                Your request will be confirmed by our team. For cancellations, please let us know at least 24 hours in advance.
              </p>
            </div>
          )}

          {error && (step === 5 || step === 3) && (
            <div role="alert" className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
            </div>
          )}

          <div className="flex justify-between mt-8 pt-6 border-t border-[#D1DCF5]">
            {step > 1 ? (
              <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 text-[#4A5568] border border-[#D1DCF5] px-5 py-2.5 rounded-xl text-sm font-semibold hover:border-[#0F2340] hover:text-[#0F2340] transition-all">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : <div />}

            {step < 5 ? (
              <button onClick={() => setStep(s => s + 1)} disabled={!canNext}
                className="flex items-center gap-2 bg-[#0F2340] text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#1B3A6B] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={submit} disabled={submitting}
                className="flex items-center gap-2 bg-green-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-60">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {submitting ? 'Sending…' : 'Confirm appointment'}
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-[#8896B3]">
          Already booked?{' '}
          <Link href="/dashboard" className="text-[#0F2340] font-semibold hover:underline">Track your appointment</Link>
          {' '}· Emergency 24/7: <a href={telHref(info.emergency_phone)} className="text-[#C8102E] font-semibold">{info.emergency_phone}</a>
        </p>
      </div>
    </div>
  );
}
