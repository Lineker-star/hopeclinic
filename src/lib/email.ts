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

interface SendArgs { to: string[]; subject: string; html: string; text: string; replyTo?: string; tag?: string }

export async function sendEmail({ to, subject, html, text, replyTo, tag }: SendArgs): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || to.length === 0) return false;
  const from = sender();
  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to, subject, html, text,
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(tag ? { tags: [{ name: 'type', value: tag }] } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const raw = await res.text();
    if (!res.ok) {
      console.error(`[email] Resend rejected "${subject}": ${res.status} ${raw.slice(0, 300)}`);
      await logEmail({ kind: tag, subject, to, from, ok: false, status: res.status, error: raw.slice(0, 500) });
      return false;
    }
    let id: string | undefined;
    try { id = (JSON.parse(raw) as { id?: string }).id; } catch { /* ignore */ }
    await logEmail({ kind: tag, subject, to, from, ok: true, status: res.status, id });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[email] send failed:', msg);
    await logEmail({ kind: tag, subject, to, from, ok: false, error: msg.slice(0, 500) });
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

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#F0F4FF;font-family:Arial,Helvetica,sans-serif;color:#1A1A2E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0F2340;padding:18px 24px;color:#ffffff">
  <div style="font-size:12px;letter-spacing:2px;color:#D4A017;font-weight:bold">HOPE CLINIC KOUMÉ</div>
  <div style="font-size:20px;font-weight:bold;margin-top:4px">${e(title)}</div>
</td></tr>
<tr><td style="padding:22px 24px;font-size:14px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:14px 24px;background:#F8FAFF;font-size:12px;color:#8896B3">
  Hope Clinic Koumé · Koumé-Bonis, Bertoua, Cameroon · Emergency 24/7: +237 650 441 422<br>
  <a href="${SITE}" style="color:#1B3A6B">${SITE.replace(/^https?:\/\//, '')}</a>
</td></tr></table></td></tr></table></body></html>`;
}

function rows(pairs: [string, unknown][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:12px 0">${pairs
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `<tr><td style="padding:7px 0;border-bottom:1px solid #EBF0FB;color:#8896B3;width:38%;vertical-align:top">${e(k)}</td><td style="padding:7px 0;border-bottom:1px solid #EBF0FB;font-weight:bold">${e(v).replace(/\n/g, '<br>')}</td></tr>`)
    .join('')}</table>`;
}

const textRows = (pairs: [string, unknown][]) =>
  pairs.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([k, v]) => `${k}: ${v}`).join('\n');

const prettyDate = (d: string) => {
  const date = new Date(`${d}T12:00:00`);
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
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
}

const button = (href: string, label: string, color = '#0F2340') =>
  `<a href="${href}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:bold;margin:4px 6px 4px 0">${e(label)}</a>`;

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
  ];
  const phone = (b.patient_phone ?? '').replace(/[^\d+]/g, '');
  const actions = [
    button(`${SITE}/admin-hck-2025/dashboard/appointments`, 'Open in admin'),
    phone ? button(`https://wa.me/${phone.replace(/\D/g, '')}`, 'WhatsApp patient', '#25D366') : '',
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
  const track = `${SITE}/dashboard?ref=${encodeURIComponent(b.reference_number)}`;
  const pairs: [string, unknown][] = [
    ['Reference', b.reference_number],
    ['Date', prettyDate(b.appointment_date)],
    ['Time', b.appointment_time],
    ['Details', b.notes],
  ];
  await sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: 'booking_receipt',
    subject: `We received your appointment request — ${b.reference_number}`,
    html: layout('Appointment request received', `<p>Dear ${e(b.patient_name)},</p><p>Thank you for choosing Hope Clinic Koumé. We have received your request and our team will contact you to <strong>confirm</strong> it.</p>${rows(pairs)}<p>${button(track, 'Track my appointment')}</p><p style="color:#8896B3;font-size:12px">For emergencies, call +237 650 441 422 (24/7). To change or cancel, reply to this email or WhatsApp us with your reference.</p>`),
    text: `Dear ${b.patient_name},\n\nWe received your appointment request.\n\n${textRows(pairs)}\n\nTrack it: ${track}\nEmergency 24/7: +237 650 441 422`,
  });
}

const STATUS_COPY: Record<string, { title: string; line: string }> = {
  CONFIRMED: { title: 'Your appointment is confirmed', line: 'Your appointment is <strong>confirmed</strong>. Please arrive 15 minutes early and bring any previous medical records.' },
  CANCELLED: { title: 'Your appointment was cancelled', line: 'Your appointment has been <strong>cancelled</strong>. You can book a new one at any time on our website.' },
  RESCHEDULED: { title: 'Your appointment was rescheduled', line: 'Your appointment has been <strong>rescheduled</strong>. The new date and time are below.' },
};

/** Admin changed the status → tell the patient (only with a verified sender domain). */
export async function sendStatusUpdate(b: BookingInfo & { status: string }) {
  const copy = STATUS_COPY[b.status];
  if (!copy || !canEmailPatients()) return;
  const track = `${SITE}/dashboard?ref=${encodeURIComponent(b.reference_number)}`;
  const pairs: [string, unknown][] = [['Reference', b.reference_number], ['Date', prettyDate(b.appointment_date)], ['Time', b.appointment_time]];
  await sendEmail({
    to: [b.patient_email],
    replyTo: clinicInboxes()[0],
    tag: `status_${b.status.toLowerCase()}`,
    subject: `${copy.title} — ${b.reference_number}`,
    html: layout(copy.title, `<p>Dear ${e(b.patient_name)},</p><p>${copy.line}</p>${rows(pairs)}<p>${button(track, 'View my appointment')}</p>`),
    text: `Dear ${b.patient_name},\n\n${copy.line.replace(/<[^>]+>/g, '')}\n\n${textRows(pairs)}\n\n${track}`,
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
