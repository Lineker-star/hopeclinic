/**
 * Transactional email through Resend (https://resend.com), using its REST API
 * directly so no SDK is needed. Every function is a safe no-op when
 * RESEND_API_KEY is missing, and never throws: a failed email must never
 * fail a booking.
 *
 * Environment:
 *   RESEND_API_KEY        required to send anything
 *   BOOKING_NOTIFY_EMAIL  clinic inbox(es), comma-separated (default: hopeclinicbertoua@gmail.com)
 *   RESEND_FROM           sender, e.g. "Hope Clinic Koumé <bookings@hopeclinic.koume.org>"
 *                         (default: Resend's test sender onboarding@resend.dev)
 *
 * Resend's test sender can only deliver to the email of the Resend account
 * owner. Patient emails are therefore sent only once RESEND_FROM uses a domain
 * you have verified in Resend.
 */
import { BRAND } from '@/lib/brand';
import { escapeHtml } from './utils';

const RESEND_URL = 'https://api.resend.com/emails';
const TEST_SENDER = 'Hope Clinic Koumé <onboarding@resend.dev>';
const SITE = (process.env.NEXT_PUBLIC_APP_URL || 'https://hopeclinic.koume.org').replace(/\/$/, '');

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY);
const sender = () => process.env.RESEND_FROM?.trim() || TEST_SENDER;
/** Patient-facing email needs a verified domain (the test sender only reaches the account owner). */
export const canEmailPatients = () => isEmailConfigured() && !/resend\.dev/i.test(sender());
const clinicInboxes = () =>
  (process.env.BOOKING_NOTIFY_EMAIL || 'hopeclinicbertoua@gmail.com').split(',').map(s => s.trim()).filter(Boolean);

interface SendArgs { to: string[]; cc?: string[]; subject: string; html: string; text: string; replyTo?: string; tag?: string }

export async function sendEmail({ to, cc, subject, html, text, replyTo, tag }: SendArgs): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || to.length === 0) return false;
  const from = sender();
  const logTo = cc?.length ? [...to, ...cc.map(c => `cc:${c}`)] : to;
  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to, subject, html, text,
        ...(cc?.length ? { cc } : {}),
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(tag ? { tags: [{ name: 'type', value: tag }] } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const raw = await res.text();
    if (!res.ok) {
      console.error(`[email] Resend rejected "${subject}": ${res.status} ${raw.slice(0, 300)}`);
      await logEmail({ kind: tag, subject, to: logTo, from, ok: false, status: res.status, error: raw.slice(0, 500) });
      return false;
    }
    let id: string | undefined;
    try { id = (JSON.parse(raw) as { id?: string }).id; } catch { /* ignore */ }
    await logEmail({ kind: tag, subject, to: logTo, from, ok: true, status: res.status, id });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[email] send failed:', msg);
    await logEmail({ kind: tag, subject, to: logTo, from, ok: false, error: msg.slice(0, 500) });
    return false;
  }
}

/** Records the outcome in the email_log table (best effort; never throws). */
async function logEmail(l: { kind?: string; subject: string; to: string[]; from: string; ok: boolean; status?: number; id?: string; error?: string }) {
  try {
    const { supabaseAdmin } = await import('./supabase');
    await supabaseAdmin.from('email_log').insert({
      kind: l.kind ?? null, subject: l.subject.slice(0, 300), recipients: l.to.join(', '), sender: l.from,
      ok: l.ok, status: l.status ?? null, provider_id: l.id ?? null, error: l.error ?? null,
    });
  } catch { /* logging must never break sending */ }
}

/** Non-secret summary for /api/health. */
export const emailStatus = () => ({ configured: isEmailConfigured(), patientEmails: canEmailPatients() });

/* ───────────────────────── templates ───────────────────────── */

const e = (v: unknown) => escapeHtml(String(v ?? ''));

type Lang = 'en' | 'fr';
const langOf = (b: { lang?: string | null }): Lang => (b.lang === 'fr' ? 'fr' : 'en');
const prefix = (lang: Lang) => (lang === 'fr' ? '/fr' : '');
const MAP_URL = 'https://www.google.com/maps/search/?api=1&query=4.5753,13.6856';

function layout(title: string, body: string, lang: Lang = 'en') {
  const foot = lang === 'fr'
    ? 'Hope Clinic Koumé · Koumé-Bonis, Bertoua, Cameroun · Urgences 24h/24 : +237 650 441 422'
    : 'Hope Clinic Koumé · Koumé-Bonis, Bertoua, Cameroon · Emergency 24/7: +237 650 441 422';
  return `<!doctype html><html lang="${lang}"><body style="margin:0;background:${BRAND.blue50};font-family:Arial,Helvetica,sans-serif;color:${BRAND.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${BRAND.blue600};padding:18px 24px;color:#ffffff">
  <div style="font-size:12px;letter-spacing:2px;color:#ffffff;font-weight:bold">HOPE CLINIC KOUMÉ</div>
  <div style="font-size:20px;font-weight:bold;margin-top:4px">${e(title)}</div>
</td></tr>
<tr><td style="padding:22px 24px;font-size:14px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:14px 24px;background:${BRAND.surfaceSoft};font-size:12px;color:${BRAND.muted}">
  ${foot}<br>
  <a href="${SITE}" style="color:${BRAND.blue700}">${SITE.replace(/^https?:\/\//, '')}</a>
</td></tr></table></td></tr></table></body></html>`;
}

function rows(pairs: [string, unknown][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:12px 0">${pairs
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `<tr><td style="padding:7px 0;border-bottom:1px solid ${BRAND.blue100};color:${BRAND.muted};width:38%;vertical-align:top">${e(k)}</td><td style="padding:7px 0;border-bottom:1px solid ${BRAND.blue100};font-weight:bold">${e(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>`;
}

const textRows = (pairs: [string, unknown][]) =>
  pairs.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([k, v]) => `${k}: ${v}`).join('\n');

const prettyDate = (d: string, lang: Lang = 'en') => {
  const date = new Date(`${d}T12:00:00`);
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

export interface BookingInfo {
  reference_number: string;
  patient_name: string;
  patient_email: string;
  patient_phone?: string | null;
  appointment_date: string;
  appointment_time: string;
  reason?: string | null;
  notes?: string | null;
  campaign?: string | null;
  lang?: string | null;
  /** Clinic copy only: which doctor was emailed about this booking. */
  doctor_notified?: string | null;
}

const button = (href: string, label: string, color: string = BRAND.blue600) =>
  `<a href="${href}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;margin:4px 6px 4px 0">${e(label)}</a>`;

/* Patient-facing wording, English and French */
const T = {
  en: {
    ref: 'Reference', date: 'Date', time: 'Time', details: 'Details', address: 'Address',
    dear: (n: string) => `Dear ${n},`,
    track: 'Track my appointment', view: 'View my appointment', change: 'Change or cancel', map: 'Directions', calendar: 'Add to calendar',
    receiptSubject: (r: string) => `We received your appointment request — ${r}`,
    receiptTitle: 'Appointment request received',
    receiptBody: 'Thank you for choosing Hope Clinic Koumé. We have received your request and our team will contact you to <strong>confirm</strong> it.',
    receiptNote: 'For emergencies, call +237 650 441 422 (24/7). To change or cancel, use the button above, reply to this email, or WhatsApp us with your reference.',
    status: {
      CONFIRMED: { title: 'Your appointment is confirmed', line: 'Your appointment is <strong>confirmed</strong>. Please arrive 15 minutes early and bring any previous medical records.' },
      CANCELLED: { title: 'Your appointment was cancelled', line: 'Your appointment has been <strong>cancelled</strong>. You can book a new one at any time on our website.' },
      RESCHEDULED: { title: 'Your appointment was rescheduled', line: 'Your appointment has been <strong>rescheduled</strong>. The new date and time are below.' },
    } as Record<string, { title: string; line: string }>,
    reminderSubject: (d: string, t: string) => `Reminder: your appointment tomorrow at ${t} — ${d}`,
    reminderTitle: 'See you tomorrow',
    reminderBody: (t: string) => `This is a reminder of your appointment at Hope Clinic Koumé <strong>tomorrow at ${t}</strong>. Please arrive 15 minutes early with your previous medical records and any medicines you are taking.`,
    reminderPending: 'Your request is still being confirmed by our team. If we have not called you yet, you can still come at this time, or contact us to confirm.',
    reminderCant: 'Can’t come? Please cancel or change it so another patient can take the slot.',
    addressValue: 'Koumé-Bonis, opposite the Technical Inspection centre, Bertoua',
    feedbackSubject: 'How was your visit to Hope Clinic Koumé?',
    feedbackTitle: 'How was your visit?',
    feedbackBody: 'Thank you for trusting Hope Clinic Koumé. Your opinion helps us care better for every patient. It takes less than a minute:',
    feedbackButton: 'Rate my visit',
    stars: 'Tap a rating:',
  },
  fr: {
    ref: 'Référence', date: 'Date', time: 'Heure', details: 'Détails', address: 'Adresse',
    dear: (n: string) => `Bonjour ${n},`,
    track: 'Suivre mon rendez-vous', view: 'Voir mon rendez-vous', change: 'Modifier ou annuler', map: 'Itinéraire', calendar: 'Ajouter au calendrier',
    receiptSubject: (r: string) => `Nous avons reçu votre demande de rendez-vous — ${r}`,
    receiptTitle: 'Demande de rendez-vous reçue',
    receiptBody: 'Merci d’avoir choisi Hope Clinic Koumé. Nous avons bien reçu votre demande et notre équipe vous contactera pour la <strong>confirmer</strong>.',
    receiptNote: 'En cas d’urgence, appelez le +237 650 441 422 (24h/24). Pour modifier ou annuler, utilisez le bouton ci-dessus, répondez à cet e-mail ou écrivez-nous sur WhatsApp avec votre référence.',
    status: {
      CONFIRMED: { title: 'Votre rendez-vous est confirmé', line: 'Votre rendez-vous est <strong>confirmé</strong>. Merci d’arriver 15 minutes à l’avance avec vos anciens documents médicaux.' },
      CANCELLED: { title: 'Votre rendez-vous a été annulé', line: 'Votre rendez-vous a été <strong>annulé</strong>. Vous pouvez en prendre un nouveau à tout moment sur notre site.' },
      RESCHEDULED: { title: 'Votre rendez-vous a été déplacé', line: 'Votre rendez-vous a été <strong>déplacé</strong>. La nouvelle date et l’heure figurent ci-dessous.' },
    } as Record<string, { title: string; line: string }>,
    reminderSubject: (d: string, t: string) => `Rappel : votre rendez-vous demain à ${t} — ${d}`,
    reminderTitle: 'À demain',
    reminderBody: (t: string) => `Nous vous rappelons votre rendez-vous à Hope Clinic Koumé <strong>demain à ${t}</strong>. Merci d’arriver 15 minutes à l’avance avec vos anciens documents médicaux et les médicaments que vous prenez.`,
    reminderPending: 'Votre demande est encore en cours de confirmation par notre équipe. Si nous ne vous avons pas encore appelé, vous pouvez venir à cette heure ou nous contacter pour confirmer.',
    reminderCant: 'Vous ne pouvez pas venir ? Merci d’annuler ou de modifier pour libérer la place pour un autre patient.',
    addressValue: 'Koumé-Bonis, en face du centre de contrôle technique, Bertoua',
    feedbackSubject: 'Comment s’est passée votre visite à Hope Clinic Koumé ?',
    feedbackTitle: 'Comment s’est passée votre visite ?',
    feedbackBody: 'Merci de votre confiance. Votre avis nous aide à mieux soigner chaque patient. Cela prend moins d’une minute :',
    feedbackButton: 'Donner mon avis',
    stars: 'Choisissez une note :',
  },
};

const trackUrl = (b: BookingInfo) => `${SITE}${prefix(langOf(b))}/dashboard?ref=${encodeURIComponent(b.reference_number)}`;

/** New booking → clinic inbox (reply goes straight to the patient). */
export async function notifyClinicOfBooking(b: BookingInfo) {
  if (!isEmailConfigured()) return;
  const pairs: [string, unknown][] = [
    ['Reference', b.reference_number],
    ['Patient', b.patient_name],
    ['Email', b.patient_email],
    ['Phone', b.patient_phone],
    ['Date', prettyDate(b.appointment_date)],
    ['Time', b.appointment_time],
    ['Details', b.notes],
    ['Reason', b.reason],
    ['Language', langOf(b) === 'fr' ? 'French' : 'English'],
    ['Doctor notified', b.doctor_notified],
  ];
  const phone = (b.patient_phone ?? '').replace(/[^\d+]/g, '');
  const actions = [
    button(`${SITE}/admin-hck-2025/dashboard/appointments`, 'Open in admin'),
    phone ? button(`https://wa.me/${phone.replace(/\D/g, '')}`, 'WhatsApp patient', '#15803D') : '',
  ].join('');
  await sendEmail({
    to: clinicInboxes(),
    replyTo: b.patient_email,
    tag: 'booking_clinic',
    subject: `${b.campaign ? '🩺 Campaign booking' : 'New booking'} ${b.reference_number} — ${b.patient_name}, ${b.appointment_date} ${b.appointment_time}`,
    html: layout(b.campaign ? 'New campaign booking' : 'New appointment request', `<p>A new appointment request was submitted on the website. It is <strong>pending confirmation</strong>.</p>${rows(pairs)}<p>${actions}</p>`),
    text: `New appointment request (pending confirmation)\n\n${textRows(pairs)}\n\nAdmin: ${SITE}/admin-hck-2025/dashboard/appointments`,
  });
}

/** New booking → patient receipt with tracking link (only with a verified sender domain). */
export async function sendBookingReceipt(b: BookingInfo) {
  if (!canEmailPatients()) return;
  const lang = langOf(b); const t = T[lang];
  const pairs: [string, unknown][] = [
    [t.ref, b.reference_number],
    [t.date, prettyDate(b.appointment_date, lang)],
    [t.time, b.appointment_time],
    [t.details, b.notes],
  ];
  await sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: 'booking_receipt',
    subject: t.receiptSubject(b.reference_number),
    html: layout(t.receiptTitle, `<p>${e(t.dear(b.patient_name))}</p><p>${t.receiptBody}</p>${rows(pairs)}<p>${button(trackUrl(b), t.track)}</p><p style="color:${BRAND.muted};font-size:12px">${t.receiptNote}</p>`, lang),
    text: `${t.dear(b.patient_name)}\n\n${t.receiptBody.replace(/<[^>]+>/g, '')}\n\n${textRows(pairs)}\n\n${t.track}: ${trackUrl(b)}`,
  });
}

/** Admin changed the status → tell the patient (only with a verified sender domain). */
export async function sendStatusUpdate(b: BookingInfo & { status: string }) {
  const lang = langOf(b); const t = T[lang];
  const copy = t.status[b.status];
  if (!copy || !canEmailPatients()) return;
  const pairs: [string, unknown][] = [[t.ref, b.reference_number], [t.date, prettyDate(b.appointment_date, lang)], [t.time, b.appointment_time]];
  await sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: `status_${b.status.toLowerCase()}`,
    subject: `${copy.title} — ${b.reference_number}`,
    html: layout(copy.title, `<p>${e(t.dear(b.patient_name))}</p><p>${copy.line}</p>${rows(pairs)}<p>${button(trackUrl(b), t.view)}</p>`, lang),
    text: `${t.dear(b.patient_name)}\n\n${copy.line.replace(/<[^>]+>/g, '')}\n\n${textRows(pairs)}\n\n${trackUrl(b)}`,
  });
}

/** Day-before reminder (patient). Returns true when Resend accepted it. */
export async function sendReminder(b: BookingInfo & { status: string; calendarUrl?: string }) {
  if (!canEmailPatients()) return false;
  const lang = langOf(b); const t = T[lang];
  const pairs: [string, unknown][] = [
    [t.ref, b.reference_number], [t.date, prettyDate(b.appointment_date, lang)], [t.time, b.appointment_time],
    [t.address, t.addressValue], [t.details, b.notes],
  ];
  const pendingNote = b.status === 'PENDING' ? `<p style="background:#FEF3C7;border-radius:8px;padding:10px 12px;color:#92400E">${t.reminderPending}</p>` : '';
  return sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: 'reminder',
    subject: t.reminderSubject(b.reference_number, b.appointment_time),
    html: layout(t.reminderTitle, `<p>${e(t.dear(b.patient_name))}</p><p>${t.reminderBody(e(b.appointment_time))}</p>${pendingNote}${rows(pairs)}<p>${button(MAP_URL, t.map, BRAND.blue700)}${b.calendarUrl ? button(b.calendarUrl, t.calendar, BRAND.blue700) : ''}</p><p style="font-size:13px">${t.reminderCant}</p><p>${button(trackUrl(b), t.change, '${BRAND.red500}')}</p>`, lang),
    text: `${t.dear(b.patient_name)}\n\n${t.reminderBody(b.appointment_time).replace(/<[^>]+>/g, '')}\n\n${textRows(pairs)}\n\n${t.change}: ${trackUrl(b)}\n${t.map}: ${MAP_URL}`,
  });
}

/** After a completed visit → ask the patient for a rating. Returns true when accepted. */
export async function sendFeedbackRequest(b: BookingInfo & { token: string }) {
  if (!canEmailPatients()) return false;
  const lang = langOf(b); const t = T[lang];
  const link = (stars?: number) => `${SITE}${prefix(lang)}/feedback?ref=${encodeURIComponent(b.reference_number)}&t=${encodeURIComponent(b.token)}${stars ? `&rating=${stars}` : ''}`;
  const starLinks = [1, 2, 3, 4, 5].map(n =>
    `<a href="${link(n)}" style="display:inline-block;text-decoration:none;font-size:28px;color:${BRAND.yellow500};margin:0 3px" aria-label="${n}/5">${'★'.repeat(1)}<span style="display:block;font-size:11px;color:${BRAND.muted};text-align:center">${n}</span></a>`).join('');
  return sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: 'feedback_request',
    subject: t.feedbackSubject,
    html: layout(t.feedbackTitle, `<p>${e(t.dear(b.patient_name))}</p><p>${t.feedbackBody}</p><p style="font-size:13px;color:${BRAND.muted};margin-bottom:4px">${t.stars}</p><p style="margin-top:0">${starLinks}</p><p>${button(link(), t.feedbackButton)}</p>`, lang),
    text: `${t.dear(b.patient_name)}\n\n${t.feedbackBody}\n\n${link()}`,
  });
}


/** Patient cancelled online → clinic inbox, so the slot can be offered to someone else. */
export async function notifyClinicOfCancellation(b: BookingInfo & { cancel_reason?: string | null }) {
  if (!isEmailConfigured()) return;
  const pairs: [string, unknown][] = [
    ['Reference', b.reference_number], ['Patient', b.patient_name], ['Email', b.patient_email], ['Phone', b.patient_phone],
    ['Date', prettyDate(b.appointment_date)], ['Time', b.appointment_time], ['Reason given', b.cancel_reason],
  ];
  await sendEmail({
    to: clinicInboxes(),
    replyTo: b.patient_email,
    tag: 'booking_cancelled_by_patient',
    subject: `Cancelled by patient: ${b.reference_number} — ${b.patient_name}, ${b.appointment_date} ${b.appointment_time}`,
    html: layout('Appointment cancelled by the patient', `<p>The patient cancelled this appointment from the website. The slot is free again.</p>${rows(pairs)}<p>${button(`${SITE}/admin-hck-2025/dashboard/appointments`, 'Open in admin')}</p>`),
    text: `Appointment cancelled by the patient\n\n${textRows(pairs)}`,
  });
}

/** New contact-form message → clinic inbox (reply goes to the sender). */
export async function notifyClinicOfMessage(m: { name: string; email: string; phone?: string | null; subject?: string | null; message: string }) {
  if (!isEmailConfigured()) return;
  const pairs: [string, unknown][] = [['From', m.name], ['Email', m.email], ['Phone', m.phone], ['Subject', m.subject], ['Message', m.message]];
  await sendEmail({
    to: clinicInboxes(),
    replyTo: m.email,
    tag: 'contact_message',
    subject: `Website message: ${m.subject || 'General Inquiry'} — ${m.name}`,
    html: layout('New website message', `${rows(pairs)}<p>${button(`${SITE}/admin-hck-2025/dashboard/contact`, 'Open messages')}</p>`),
    text: `New website message\n\n${textRows(pairs)}`,
  });
}

/** Patient left feedback → clinic inbox (low ratings flagged). */
export async function notifyClinicOfFeedback(f: { reference_number: string; patient_name: string; patient_email: string; rating: number; comment?: string | null; publish: boolean }) {
  if (!isEmailConfigured()) return;
  const stars = '★'.repeat(f.rating) + '☆'.repeat(5 - f.rating);
  const pairs: [string, unknown][] = [
    ['Reference', f.reference_number], ['Patient', f.patient_name], ['Rating', `${stars} (${f.rating}/5)`],
    ['Comment', f.comment], ['May be published', f.publish ? 'Yes (waiting for approval in Testimonials)' : 'No'],
  ];
  await sendEmail({
    to: clinicInboxes(),
    replyTo: f.patient_email,
    tag: 'feedback_received',
    subject: `${f.rating <= 2 ? '⚠️ Low rating' : 'Patient feedback'} ${f.rating}/5 — ${f.patient_name} (${f.reference_number})`,
    html: layout('Patient feedback', `${f.rating <= 2 ? `<p style="color:${BRAND.red500}"><strong>This patient was not satisfied. Consider calling them.</strong></p>` : ''}${rows(pairs)}<p>${button(`${SITE}/admin-hck-2025/dashboard/testimonials`, 'Open testimonials')}</p>`),
    text: `Patient feedback\n\n${textRows(pairs)}`,
  });
}

/** Clinic: a patient says they paid by mobile money — check it in the MoMo / Orange Money account. */
export async function notifyClinicOfPayment(p: { reference_number: string; patient_name: string; patient_email: string; method: string; transaction_id: string; amount?: number | null; appointment_date: string }) {
  if (!isEmailConfigured()) return;
  const pairs: [string, unknown][] = [
    ['Reference', p.reference_number], ['Patient', p.patient_name], ['Visit date', p.appointment_date],
    ['Method', p.method], ['Transaction ID', p.transaction_id], ['Amount stated', p.amount ? `${p.amount} XAF` : null],
  ];
  await sendEmail({
    to: clinicInboxes(),
    replyTo: p.patient_email,
    tag: 'payment_reported',
    subject: `Mobile money payment to check — ${p.patient_name} (${p.reference_number})`,
    html: layout('Payment reported', `<p>The patient says they paid. Check the transaction in your ${p.method} account, then mark it paid in the admin.</p>${rows(pairs)}<p>${button(`${SITE}/admin-hck-2025/dashboard/payments`, 'Open payments')}</p>`),
    text: `Payment reported — check it in your ${p.method} account\n\n${textRows(pairs)}`,
  });
}

export type DoctorNotice = 'new' | 'assigned' | 'confirmed' | 'cancelled' | 'cancelled_by_patient' | 'rescheduled';

/**
 * Doctor: a booking with them was made, assigned, confirmed, cancelled or moved.
 * Sent to the doctor's private notification email (Admin → Doctors). Patient contact
 * details are left out; the clinic team handles contact.
 */
export async function notifyDoctor(to: string, doctorName: string, kind: DoctorNotice, b: BookingInfo & { cancel_reason?: string | null }) {
  if (!canEmailPatients() || !to) return;
  const head: Record<DoctorNotice, [string, string]> = {
    new: ['New appointment request', 'A patient booked an appointment with you on the website. The clinic will confirm it with the patient.'],
    assigned: ['Appointment assigned to you', 'The clinic assigned this appointment to you.'],
    confirmed: ['Appointment confirmed', 'The clinic confirmed this appointment with the patient.'],
    cancelled: ['Appointment cancelled', 'The clinic cancelled this appointment. The time is free again.'],
    cancelled_by_patient: ['Appointment cancelled by the patient', 'The patient cancelled this appointment. The time is free again.'],
    rescheduled: ['Appointment moved', 'The clinic moved this appointment to a new date or time.'],
  };
  const [title, intro] = head[kind];
  const pairs: [string, unknown][] = [
    ['Reference', b.reference_number],
    ['Patient', b.patient_name],
    ['Date', prettyDate(b.appointment_date)],
    ['Time', b.appointment_time],
    ['Reason for visit', b.reason],
    ['Campaign', b.campaign],
    ['Cancellation reason', b.cancel_reason],
    ['Patient language', langOf(b) === 'fr' ? 'French' : 'English'],
  ];
  // New bookings and patient cancellations already reach the clinic in their own email.
  const copyClinic = kind !== 'new' && kind !== 'cancelled_by_patient';
  const cc = copyClinic ? clinicInboxes().filter(c => c.toLowerCase() !== to.toLowerCase()) : [];
  await sendEmail({
    to: [to],
    cc,
    replyTo: clinicInboxes()[0],
    tag: `doctor_${kind}`,
    subject: `${title}: ${b.appointment_date} ${b.appointment_time} — ${b.patient_name} (${b.reference_number})`,
    html: layout(title, `<p>Dear ${e(doctorName)},</p><p>${e(intro)}</p>${rows(pairs)}<p style="color:${BRAND.muted};font-size:13px">Questions about this appointment? Reply to this email to reach the clinic.</p>`),
    text: `Dear ${doctorName},\n\n${intro}\n\n${textRows(pairs)}`,
  });
}
