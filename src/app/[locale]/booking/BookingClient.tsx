'use client';
import { BRAND } from '@/lib/brand';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import MobileMoneyBox from '@/components/booking/MobileMoneyBox';
import NotifyMe from '@/components/app/NotifyMe';
import { useParams } from 'next/navigation';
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
  DEFAULT_BOOKING_RULES, CLINIC_LOCATION, addDaysISO, clinicNow, dateProblem, isSlotPast, publicRules,
  downloadIcs, googleCalendarUrl, type CalendarEvent, type PublicBookingRules,
} from '@/lib/booking';
import { BK, patientLang, localePrefix, dateLocale, localizeMessage } from '@/lib/i18n-booking';
import { DEPARTMENTS_FR, specialtyFr } from '@/lib/fr-content';
import { bgUrl, useSection } from '@/components/home/HomeContent';
import { Sections, useWords } from '@/components/pages/PageParts';

const STEP_ICONS = [Heart, User, Calendar, ClipboardList, CheckCircle];

type SlotState = { time: string; available: boolean; reason?: 'past' | 'full' | 'doctor_busy'; left?: number };
const DRAFT_KEY = 'hc-booking-draft';

interface DeptOption { id: string; slug: string; name: string; description: string; color: string; isCampaign?: boolean; nameFr?: string; descriptionFr?: string }
interface DoctorOption { id: string; name: string; titlePrefix: string; specialization: string; specializationFr?: string; imageUrl: string; experience: number; departmentId?: string; departmentSlug?: string; availableDays: string[] }

const SEED_DEPT_OPTIONS: DeptOption[] = SEED_DEPTS.filter(d => d.isActive).map(d => ({ id: d.id, slug: d.slug, name: d.name, description: d.description, color: d.color, nameFr: DEPARTMENTS_FR[d.slug]?.name, descriptionFr: DEPARTMENTS_FR[d.slug]?.description }));
const SEED_DOCTOR_OPTIONS: DoctorOption[] = SEED_DOCTORS.filter(d => d.isActive).map(d => ({
  id: d.id, name: d.name, titlePrefix: d.titlePrefix, specialization: d.specialization, specializationFr: specialtyFr(d.specialization), imageUrl: d.imageUrl,
  experience: d.experience, departmentSlug: d.departmentSlug, availableDays: d.availableDays,
}));

const EMPTY = { department: '', doctor: '', date: '', time: '', reason: '', name: '', email: '', phone: '' };
const ANY_DOCTOR = 'any';

const fmtDate = (d: string, loc: string) => new Date(`${d}T12:00:00`).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const trFr = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>).fr : undefined) as string | undefined;

function BookingForm() {
  const { campaign } = useCampaign();
  const info = useSiteInfo();
  const campaignLive = campaignStatus(campaign).live;
  const params = useParams<{ locale?: string }>();
  const lang = patientLang(params?.locale);
  const t = useWords('booking_form', BK[lang]);
  const banner = useSection('booking_form').s('image') || '/images/site/page-booking.webp';
  const lp = localePrefix(lang);
  const prettyDate = (d: string) => fmtDate(d, dateLocale(lang));
  const steps = t.steps.map((label, i) => ({ n: i + 1, label, icon: STEP_ICONS[i] }));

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
  const [rules, setRules] = useState<PublicBookingRules>(() => publicRules(DEFAULT_BOOKING_RULES));
  const [dayClosedMsg, setDayClosedMsg] = useState<string | null>(null);

  // Opening days, closed dates and slots from Admin → Schedule
  useEffect(() => {
    fetch('/api/appointments/availability', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.rules?.slots?.length) setRules(d.rules); })
      .catch(() => { /* defaults */ });
  }, []);

  // Restore an unfinished booking after a refresh (same tab only)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      const hasLinkPrefill = /[?&](doctor|department|campaign|reason)=/.test(window.location.search);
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
        id: String(r.id), slug: String(r.slug ?? r.id), name: String(r.name ?? ''), description: String(r.description ?? ''), color: String(r.color ?? BRAND.blue600),
        nameFr: trFr(r.name_translations) ?? DEPARTMENTS_FR[String(r.slug)]?.name, descriptionFr: trFr(r.description_translations) ?? DEPARTMENTS_FR[String(r.slug)]?.description,
      }));
      if (liveDepts.length) setDepts(liveDepts);
      const liveDocs = (doc ?? []).filter(r => r.is_active !== false).map(r => ({
        id: String(r.id), name: String(r.name ?? ''), titlePrefix: String(r.title_prefix ?? 'Dr.'),
        specialization: String(r.specialization ?? r.role ?? ''), specializationFr: trFr(r.specialization_translations) ?? specialtyFr(String(r.specialization ?? r.role ?? '')), imageUrl: String(r.image_url ?? ''),
        experience: Number(r.experience_years ?? 0), departmentId: r.department_id ? String(r.department_id) : undefined,
        availableDays: Array.isArray(r.available_days) ? (r.available_days as string[]) : [],
      }));
      if (liveDocs.length) setDoctors(liveDocs);
    })();
  }, []);

  // Prefill from links: /booking?doctor=…, ?department=…, ?campaign=…, ?reason=… (AI assistant pre-consultation)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const doctor = q.get('doctor');
    const department = q.get('department');
    const camp = q.get('campaign');
    const reason = (q.get('reason') ?? '').slice(0, 600);
    if (reason) setSelected(s => ({ ...s, reason }));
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
        description: `${campaign.highlight} ${campaign.highlight_accent} · ${t.specialties(campaign.services.length)}`,
        color: BRAND.blue600, isCampaign: true,
      }, ...depts]
    : depts, [campaignLive, campaign, depts, t]);

  const selectedDept = deptOptions.find(d => d.slug === selected.department || d.id === selected.department);
  const filteredDoctors = useMemo(() => {
    if (!selectedDept || selectedDept.isCampaign) return doctors;
    const list = doctors.filter(d => d.departmentId === selectedDept.id || d.departmentSlug === selectedDept.slug);
    return list.length ? list : doctors;
  }, [doctors, selectedDept]);
  const selectedDoctor = doctors.find(d => d.id === selected.doctor);
  const deptName = (d?: DeptOption) => (d ? (lang === 'fr' && d.nameFr ? d.nameFr : d.name) : '');
  const deptDesc = (d: DeptOption) => (lang === 'fr' && d.descriptionFr ? d.descriptionFr : d.description);
  const docSpec = (d: DoctorOption) => (lang === 'fr' && d.specializationFr ? d.specializationFr : d.specialization);

  const today = clinicNow().date;
  // Campaign bookings are limited to the campaign days
  const minDate = selectedDept?.isCampaign && campaign.start_date > today ? campaign.start_date : today;
  const maxDate = selectedDept?.isCampaign ? campaign.end_date : addDaysISO(today, rules.max_days_ahead);
  const localDateErr = selected.date
    ? (dateProblem(selected.date, new Date(), rules) ?? (selected.date < minDate || selected.date > maxDate
        ? t.campaignOnly(prettyDate(campaign.start_date), prettyDate(campaign.end_date))
        : null))
    : null;
  // The server may also close a day (doctor on leave, day or service fully booked)
  const dateErr = (localDateErr ?? dayClosedMsg) ? localizeMessage(lang, String(localDateErr ?? dayClosedMsg)) : null;
  const isSunday = selected.date ? new Date(`${selected.date}T12:00:00`).getDay() === 0 : false;
  const dayName = selected.date ? new Date(`${selected.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }) : '';
  const doctorUnavailable = Boolean(selectedDoctor && selected.date && selectedDoctor.availableDays.length && !selectedDoctor.availableDays.includes(dayName));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(selected.email.trim());
  const phoneOk = !selected.phone.trim() || selected.phone.replace(/\D/g, '').length >= 6;

  // Live slot availability for the chosen date (and doctor)
  const doctorParam = selectedDoctor ? selectedDoctor.id : '';
  const deptParam = selectedDept && !selectedDept.isCampaign ? selectedDept.id : '';
  useEffect(() => {
    setDayClosedMsg(null);
    if (!selected.date || localDateErr) { setSlots(null); return; }
    const ctrl = new AbortController();
    setSlotsLoading(true);
    const q = new URLSearchParams({ date: selected.date, ...(doctorParam ? { doctor: doctorParam } : {}), ...(deptParam ? { department: deptParam } : {}) });
    fetch(`/api/appointments/availability?${q}`, { signal: ctrl.signal, cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.closed) { setDayClosedMsg(String(d.message ?? 'This date is not available.')); setSlots(null); return; }
        setSlots(Array.isArray(d?.slots) && d.slots.length ? d.slots : null);
      })
      .catch(() => { if (!ctrl.signal.aborted) setSlots(null); })
      .finally(() => { if (!ctrl.signal.aborted) setSlotsLoading(false); });
    return () => ctrl.abort();
  }, [selected.date, doctorParam, deptParam, localDateErr, slotsRefresh]);

  // Fallback when availability can't be loaded: hide only past slots
  const slotList: SlotState[] = slots ?? rules.slots.map(time => (
    selected.date && isSlotPast(selected.date, time, new Date(), rules.min_lead_minutes) ? { time, available: false, reason: 'past' } : { time, available: true }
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

  const doctorLabel = selectedDoctor ? `${selectedDoctor.titlePrefix} ${selectedDoctor.name}` : t.any;

  const summaryText = [
    t.summaryTitle,
    selectedDept && `${t.lService}: ${deptName(selectedDept)}`,
    `${t.lDoctor}: ${doctorLabel}`,
    `${t.lDate}: ${selected.date} ${t.at} ${selected.time}`,
    `${t.lName}: ${selected.name}`,
    selected.phone && `${t.lPhone}: ${selected.phone}`,
    `${t.lEmail}: ${selected.email}`,
    `${t.lReason}: ${selected.reason}`,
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
          website, language: lang,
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
      setError(localizeMessage(lang, data.error || t.errGeneric));
    } catch {
      setOffline(true);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => { setStep(1); setReference(''); setSelected(EMPTY); setOffline(false); setError(''); setDuplicate(false); };

  const calEvent: CalendarEvent = {
    reference, date: selected.date, time: selected.time,
    title: t.calTitle,
    details: t.calDetails(reference, deptName(selectedDept), doctorLabel, `https://hopeclinic.koume.org${lp}/dashboard?ref=${reference}`),
    location: CLINIC_LOCATION,
  };

  /* ── Success ── */
  if (reference) {
    return (
      <div className={`min-h-screen bg-surface-soft flex items-center justify-center py-12 px-4 ${lang === 'fr' ? 'notranslate' : ''}`} translate={lang === 'fr' ? 'no' : undefined}>
        <div className="bg-white rounded-2xl shadow-xl p-8 sm:p-10 max-w-md w-full text-center border border-brand-blue-100">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-brand-ink mb-2" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.received}</h1>
          <p className="text-brand-body mb-5 text-sm">
            {duplicate
              ? <>{t.dup}</>
              : null}
            {t.confirmBy1}<strong>{selected.email}</strong>{t.confirmBy2}
          </p>
          <div className="bg-brand-blue-700 text-white rounded-xl p-4 mb-5">
            <p className="text-xs uppercase tracking-widest text-brand-yellow-300">{t.refLabel}</p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="text-2xl font-black tracking-wider tabular-nums">{reference}</span>
              <button onClick={() => { navigator.clipboard?.writeText(reference); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                className="p-1.5 rounded-md hover:bg-white/10" aria-label={t.copy}>
                <Copy className="w-4 h-4" />
              </button>
            </div>
            {copied && <p className="text-xs text-brand-yellow-300 mt-1">{t.copied}</p>}
          </div>
          <div className="bg-surface-soft rounded-xl p-4 text-left space-y-1.5 mb-6 text-sm">
            {selectedDept && <p><span className="text-brand-muted">{t.lService} :</span> <strong>{deptName(selectedDept)}</strong></p>}
            <p><span className="text-brand-muted">{t.lDoctor} :</span> <strong>{doctorLabel}</strong></p>
            <p><span className="text-brand-muted">{t.lDate} :</span> <strong>{prettyDate(selected.date)} · {selected.time}</strong></p>
          </div>
          <div className="mb-5 space-y-3">
            <NotifyMe lang={lang} reference={reference} email={selected.email} date={selected.date} time={selected.time} label={selectedDept ? deptName(selectedDept) : doctorLabel} />
            <MobileMoneyBox lang={lang} reference={reference} email={selected.email} campaign={Boolean(selectedDept?.isCampaign)} />
          </div>
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            <a href={googleCalendarUrl(calEvent)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-brand-blue-100 px-3 py-2 rounded-lg text-xs font-semibold text-brand-ink hover:border-brand-blue-600">
              <CalendarPlus className="w-4 h-4" /> {lang === 'fr' ? 'Google Agenda' : 'Google Calendar'}
            </a>
            <button onClick={() => downloadIcs(calEvent)}
              className="inline-flex items-center gap-1.5 border border-brand-blue-100 px-3 py-2 rounded-lg text-xs font-semibold text-brand-ink hover:border-brand-blue-600">
              <Download className="w-4 h-4" /> Apple / Outlook
            </button>
            <a href={waHref(info.whatsapp, t.waMsg(reference, selected.date, selected.time))}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-success text-success-ink px-3 py-2 rounded-lg text-xs font-semibold hover:brightness-105">
              <MessageCircle className="w-4 h-4" /> {t.waUs}
            </a>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Link href={`${lp}/dashboard?ref=${encodeURIComponent(reference)}`} className="border-2 border-brand-blue-600 text-brand-ink py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-50 transition-colors text-center">
              {t.track}
            </Link>
            <button onClick={reset} className="bg-brand-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 transition-colors">
              {t.another}
            </button>
          </div>
        </div>
      </div>
    );
  }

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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <ol className="flex items-start mb-8" aria-label={t.stepsAria}>
          {steps.map(({ n, label, icon: Icon }, i) => (
            <li key={n} className={`flex items-start ${i < steps.length - 1 ? 'flex-1' : ''}`}>
              <div className="flex flex-col items-center w-16 sm:w-24 shrink-0">
                <div aria-current={n === step ? 'step' : undefined} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  n < step ? 'bg-green-500 text-white' : n === step ? 'bg-brand-blue-600 text-white ring-4 ring-brand-yellow-400' : 'bg-white border-2 border-brand-blue-100 text-brand-muted'
                }`}>
                  {n < step ? <CheckCircle className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span className={`text-[11px] sm:text-xs mt-1 font-medium text-center leading-tight ${n === step ? 'text-brand-ink' : 'text-brand-muted'}`}>{label}</span>
              </div>
              {i < steps.length - 1 && <div aria-hidden="true" className={`h-0.5 flex-1 min-w-2 mt-5 -mx-2 sm:-mx-4 transition-all ${n < step ? 'bg-green-500' : 'bg-brand-blue-100'}`} />}
            </li>
          ))}
        </ol>

        <div className="relative bg-white rounded-2xl shadow-md p-6 sm:p-8 border border-brand-blue-100">
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-brand-ink mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.need}</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {deptOptions.map(dept => {
                  const active = selected.department === dept.slug || selected.department === dept.id;
                  return (
                    <button key={dept.id} onClick={() => setSelected(s => ({ ...s, department: dept.slug, doctor: '' }))}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${dept.isCampaign ? 'sm:col-span-2 bg-gradient-to-r from-brand-blue-700/5 to-brand-yellow-400/10' : ''} ${
                        active ? 'border-brand-blue-600 bg-brand-blue-600/5' : dept.isCampaign ? 'border-brand-blue-600/40 hover:border-brand-blue-600' : 'border-brand-blue-100 hover:border-brand-blue-600/50'
                      }`}>
                      <span className="w-10 h-10 rounded-lg flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: `${dept.color}1A`, color: dept.color }}>
                        {dept.isCampaign ? <Sparkles className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
                      </span>
                      <span className="min-w-0">
                        <span className={`block font-semibold text-sm ${active ? 'text-brand-ink' : 'text-brand-ink'}`}>{deptName(dept)}</span>
                        <span className="block text-brand-muted text-xs line-clamp-1">{deptDesc(dept)}</span>
                      </span>
                      {active && <CheckCircle className="w-5 h-5 text-brand-ink ml-auto flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-brand-ink mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.chooseDoctor}</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <button onClick={() => setSelected(s => ({ ...s, doctor: ANY_DOCTOR }))}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${selected.doctor === ANY_DOCTOR ? 'border-brand-blue-600 bg-brand-blue-600/5' : 'border-brand-blue-100 hover:border-brand-blue-600/50'}`}>
                  <span className="w-14 h-14 rounded-full bg-brand-blue-50 flex items-center justify-center flex-shrink-0"><User className="w-6 h-6 text-brand-ink" /></span>
                  <span>
                    <span className="block font-semibold text-sm text-brand-ink">{t.any}</span>
                    <span className="block text-xs text-brand-muted">{t.fastest}</span>
                  </span>
                  {selected.doctor === ANY_DOCTOR && <CheckCircle className="w-5 h-5 text-brand-ink ml-auto" />}
                </button>
                {filteredDoctors.map(doctor => (
                  <button key={doctor.id} onClick={() => setSelected(s => ({ ...s, doctor: doctor.id }))}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${selected.doctor === doctor.id ? 'border-brand-blue-600 bg-brand-blue-600/5' : 'border-brand-blue-100 hover:border-brand-blue-600/50'}`}>
                    <span className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0 bg-brand-blue-700 flex items-center justify-center text-white font-bold">
                      {doctor.imageUrl ? <Image src={doctor.imageUrl} alt={doctor.name} fill className="object-cover object-top" sizes="56px" /> : initials(doctor.name)}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-sm text-brand-ink">{doctor.titlePrefix} {doctor.name}</span>
                      <span className="block text-brand-muted text-xs truncate">{docSpec(doctor)}</span>
                      {doctor.experience > 0 && <span className="block text-brand-muted text-xs">{t.yearsExp(doctor.experience)}</span>}
                    </span>
                    {selected.doctor === doctor.id && <CheckCircle className="w-5 h-5 text-brand-ink flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold text-brand-ink mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.selectDT}</h2>
              <div className="mb-6">
                <label htmlFor="bk-date" className="block text-sm font-medium text-brand-body mb-2">{t.dateLbl}</label>
                <input id="bk-date" type="date" min={minDate} max={maxDate} value={selected.date}
                  onChange={e => { setError(''); setSelected(s => ({ ...s, date: e.target.value })); }}
                  className="w-full sm:w-64 border border-brand-blue-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 bg-white" />
                {selectedDept?.isCampaign && (
                  <p className="mt-2 text-xs text-brand-blue-700 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> {t.campaignDays(prettyDate(campaign.start_date), prettyDate(campaign.end_date))}</p>
                )}
                {dateErr && (
                  <p className="mt-2 text-sm text-brand-red-500 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {dateErr}{isSunday ? t.emergCall(info.emergency_phone) : ''}</p>
                )}
                {doctorUnavailable && !dateErr && (
                  <p className="mt-2 text-sm text-amber-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {t.usuallyConsults(doctorLabel, selectedDoctor?.availableDays.join(', ') ?? '')}</p>
                )}
              </div>
              {selected.date && !dateErr && (
                <div>
                  <div className="flex items-center justify-between mb-3 gap-2">
                    <p className="text-sm font-medium text-brand-body">{t.timeSlot}</p>
                    <span className="text-xs text-brand-muted flex items-center gap-1.5">
                      {slotsLoading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> {t.checking}</> : t.slotsAvail(openSlots)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {slotList.map(sl => {
                      const active = selected.time === sl.time;
                      const label = sl.reason === 'past' ? t.passed : sl.reason === 'doctor_busy' ? t.busy : sl.reason === 'full' ? t.full : sl.left === 1 ? t.last : '';
                      return (
                        <button key={sl.time} type="button" disabled={!sl.available}
                          onClick={() => { setError(''); setSelected(s => ({ ...s, time: sl.time })); }} aria-pressed={active}
                          title={!sl.available ? label : undefined}
                          className={`flex flex-col items-center justify-center px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                            !sl.available ? 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed line-through decoration-gray-300'
                              : active ? 'bg-brand-blue-600 border-brand-blue-600 text-white'
                                : 'bg-white border-brand-blue-100 text-brand-body hover:border-brand-blue-600 hover:text-brand-ink'
                          }`}>
                          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{sl.time}</span>
                          {label && <span className={`text-[10px] leading-tight no-underline ${active ? 'text-white' : sl.available ? 'text-amber-700' : 'text-gray-400'}`}>{label}</span>}
                        </button>
                      );
                    })}
                  </div>
                  {!slotsLoading && openSlots === 0 && (
                    <p className="mt-3 text-sm text-amber-700 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {t.noSlots}</p>
                  )}
                </div>
              )}
              {!selected.date && <p className="text-sm text-brand-muted">{t.chooseDate}</p>}
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-xl font-bold text-brand-ink mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.details}</h2>
              <div className="space-y-4">
                <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
                  <label>Website <input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-sm font-medium text-brand-body mb-1.5">{t.fullName}</label>
                    <input id="bk-name" type="text" autoComplete="name" value={selected.name} onChange={e => setSelected(s => ({ ...s, name: e.target.value }))} placeholder={t.fullNamePh}
                      className="w-full border border-brand-blue-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600" />
                  </div>
                  <div>
                    <label htmlFor="bk-email" className="block text-sm font-medium text-brand-body mb-1.5">{t.emailLbl}</label>
                    <input id="bk-email" type="email" autoComplete="email" value={selected.email} onChange={e => setSelected(s => ({ ...s, email: e.target.value }))} placeholder={t.emailPh}
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 ${selected.email && !emailOk ? 'border-brand-red-500' : 'border-brand-blue-100'}`} />
                    {selected.email && !emailOk && <p className="text-xs text-brand-red-500 mt-1">{t.emailBad}</p>}
                  </div>
                </div>
                <div>
                  <label htmlFor="bk-phone" className="block text-sm font-medium text-brand-body mb-1.5">{t.phoneLbl}</label>
                  <input id="bk-phone" type="tel" autoComplete="tel" value={selected.phone} onChange={e => setSelected(s => ({ ...s, phone: e.target.value }))} placeholder="+237 6XX XX XX XX"
                    className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 ${phoneOk ? 'border-brand-blue-100' : 'border-brand-red-500'}`} />
                  {phoneOk
                    ? <p className="text-xs text-brand-muted mt-1">{t.phoneHint}</p>
                    : <p className="text-xs text-brand-red-500 mt-1">{t.phoneBad}</p>}
                </div>
                <div>
                  <label htmlFor="bk-reason" className="block text-sm font-medium text-brand-body mb-1.5">{t.reasonLbl}</label>
                  <textarea id="bk-reason" rows={4} value={selected.reason} onChange={e => setSelected(s => ({ ...s, reason: e.target.value }))}
                    placeholder={t.reasonPh}
                    className="w-full border border-brand-blue-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue-600/20 focus:border-brand-blue-600 resize-none" />
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="text-xl font-bold text-brand-ink mb-4" style={{ fontFamily: 'Cormorant Garamond, serif' }}>{t.confirmTitle}</h2>
              <dl className="bg-surface-soft rounded-xl p-6 space-y-3 text-sm mb-6">
                {([
                  [t.lService, deptName(selectedDept)],
                  [t.lDoctor, doctorLabel],
                  [t.lDate, selected.date && prettyDate(selected.date)],
                  [t.lTime, selected.time],
                  [t.lPatient, selected.name],
                  [t.lContact, [selected.email, selected.phone].filter(Boolean).join(' · ')],
                  [t.lReason, selected.reason],
                ] as [string, string | undefined][]).filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-brand-blue-100 last:border-0 pb-3 last:pb-0">
                    <dt className="text-brand-muted">{k}</dt>
                    <dd className="font-semibold text-brand-ink text-right max-w-[65%] break-words">{v}</dd>
                  </div>
                ))}
              </dl>

              {offline && (
                <div role="alert" className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm">
                  <p className="font-semibold text-amber-800 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> {t.offline1}</p>
                  <p className="text-amber-800/90 mt-1">{t.offline2}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <a href={waHref(info.whatsapp, summaryText)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-success text-success-ink px-4 py-2 rounded-lg font-semibold hover:brightness-105">
                      <MessageCircle className="w-4 h-4" /> {t.sendWa}
                    </a>
                    <a href={telHref(info.phones[1]?.number ?? info.emergency_phone)}
                      className="inline-flex items-center gap-2 bg-brand-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-brand-blue-700">
                      <Phone className="w-4 h-4" /> {t.call} {info.phones[1]?.number ?? info.emergency_phone}
                    </a>
                  </div>
                </div>
              )}

              <p className="text-brand-muted text-xs">
                {t.policy}
              </p>
            </div>
          )}

          {error && (step === 5 || step === 3) && (
            <div role="alert" className="mt-6 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
            </div>
          )}

          <div className="flex justify-between mt-8 pt-6 border-t border-brand-blue-100">
            {step > 1 ? (
              <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-2 text-brand-body border border-brand-blue-100 px-5 py-2.5 rounded-xl text-sm font-semibold hover:border-brand-blue-600 hover:text-brand-ink transition-all">
                <ArrowLeft className="w-4 h-4" /> {t.back}
              </button>
            ) : <div />}

            {step < 5 ? (
              <button onClick={() => setStep(s => s + 1)} disabled={!canNext}
                className="flex items-center gap-2 bg-brand-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-brand-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {t.next} <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={submit} disabled={submitting}
                className="flex items-center gap-2 bg-green-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors disabled:opacity-60">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {submitting ? t.sending : t.confirmBtn}
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-brand-muted">
          {t.already}{' '}
          <Link href={`${lp}/dashboard`} className="text-brand-ink font-semibold hover:underline">{t.trackLink}</Link>
          {' '}· {t.emergency} <a href={telHref(info.emergency_phone)} className="text-brand-red-500 font-semibold">{info.emergency_phone}</a>
        </p>
      </div>
    </div>
  );
}

export default function BookingClient() {
  return <Sections view={{ booking_form: BookingForm }} />;
}
