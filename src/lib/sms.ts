/**
 * SMS / WhatsApp notifications. Inactive until a provider is configured, and
 * never throws: a failed message must never fail a booking.
 *
 * Africa's Talking (SMS, good coverage in Cameroon):
 *   AT_USERNAME, AT_API_KEY, optional AT_SENDER_ID (approved sender name).
 *   AT_USERNAME=sandbox uses their free test environment.
 * Twilio (SMS or WhatsApp):
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM (an SMS number like
 *   +1…, or a Messaging Service SID MG…). For WhatsApp set
 *   TWILIO_WHATSAPP_FROM=whatsapp:+… and MESSAGE_CHANNEL=whatsapp.
 *   Note: outside Twilio's sandbox, WhatsApp only delivers business-initiated
 *   messages that use templates approved by Meta.
 * Optional: SMS_PROVIDER=africastalking|twilio to choose when both are set.
 */

type Provider = 'africastalking' | 'twilio';

function provider(): Provider | null {
  const forced = process.env.SMS_PROVIDER?.toLowerCase();
  const at = Boolean(process.env.AT_USERNAME && process.env.AT_API_KEY);
  const tw = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && (process.env.TWILIO_FROM || process.env.TWILIO_WHATSAPP_FROM));
  if (forced === 'twilio' && tw) return 'twilio';
  if (forced === 'africastalking' && at) return 'africastalking';
  if (at) return 'africastalking';
  if (tw) return 'twilio';
  return null;
}

export const isSmsConfigured = () => provider() !== null;
export const smsChannel = () => (provider() === 'twilio' && process.env.MESSAGE_CHANNEL === 'whatsapp' && process.env.TWILIO_WHATSAPP_FROM ? 'whatsapp' : 'sms');

/** Normalise a phone number to E.164, assuming Cameroon (+237) for local numbers. */
export function toE164(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let s = raw.trim().replace(/[^\d+]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (s.startsWith('+')) return /^\+\d{8,15}$/.test(s) ? s : null;
  if (/^237\d{9}$/.test(s)) return `+${s}`;
  if (/^[62]\d{8}$/.test(s)) return `+237${s}`; // Cameroon mobile (6…) / fixed (2…)
  return null;
}

async function log(kind: string, to: string, ok: boolean, status?: number, id?: string, error?: string) {
  try {
    const { supabaseAdmin } = await import('./supabase');
    await supabaseAdmin.from('email_log').insert({
      kind: `sms:${kind}`, subject: null, recipients: to, sender: `${provider()}:${smsChannel()}`,
      ok, status: status ?? null, provider_id: id ?? null, error: error?.slice(0, 500) ?? null,
    });
  } catch { /* never break sending */ }
}

/** Sends one text message. Returns true when the provider accepted it. */
export async function sendSms(rawTo: string | null | undefined, message: string, kind = 'message'): Promise<boolean> {
  const p = provider();
  const to = toE164(rawTo);
  if (!p || !to) return false;
  const body = message.slice(0, 600);
  try {
    if (p === 'africastalking') {
      const sandbox = process.env.AT_USERNAME === 'sandbox';
      const form = new URLSearchParams({ username: String(process.env.AT_USERNAME), to, message: body });
      if (process.env.AT_SENDER_ID) form.set('from', process.env.AT_SENDER_ID);
      const res = await fetch(`https://api.${sandbox ? 'sandbox.' : ''}africastalking.com/version1/messaging`, {
        method: 'POST',
        headers: { apiKey: String(process.env.AT_API_KEY), Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form, signal: AbortSignal.timeout(10_000),
      });
      const raw = await res.text();
      let ok = res.ok, id: string | undefined;
      try {
        const r = JSON.parse(raw)?.SMSMessageData?.Recipients?.[0];
        id = r?.messageId; ok = ok && (r?.statusCode === 100 || r?.statusCode === 101 || r?.statusCode === 102 || /success/i.test(String(r?.status)));
      } catch { ok = false; }
      await log(kind, to, ok, res.status, id, ok ? undefined : raw);
      return ok;
    }
    // Twilio
    const sid = String(process.env.TWILIO_ACCOUNT_SID);
    const whatsapp = smsChannel() === 'whatsapp';
    const from = whatsapp ? String(process.env.TWILIO_WHATSAPP_FROM) : String(process.env.TWILIO_FROM ?? '');
    const form = new URLSearchParams({ To: whatsapp ? `whatsapp:${to}` : to, Body: body });
    if (!whatsapp && from.startsWith('MG')) form.set('MessagingServiceSid', from); else form.set('From', from);
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form, signal: AbortSignal.timeout(10_000),
    });
    const raw = await res.text();
    let id: string | undefined;
    try { id = JSON.parse(raw)?.sid; } catch { /* ignore */ }
    await log(kind, to, res.ok, res.status, id, res.ok ? undefined : raw);
    return res.ok;
  } catch (e) {
    await log(kind, to, false, undefined, undefined, e instanceof Error ? e.message : String(e));
    return false;
  }
}

/* ── Patient message templates (kept short for SMS) ── */

const SITE_SHORT = 'hopeclinic.koume.org';
const shortDate = (d: string, fr: boolean) =>
  new Date(`${d}T12:00:00`).toLocaleDateString(fr ? 'fr-FR' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export interface SmsBooking { reference_number: string; appointment_date: string; appointment_time: string; patient_phone?: string | null; lang?: string | null }

export function smsText(kind: 'received' | 'CONFIRMED' | 'CANCELLED' | 'RESCHEDULED' | 'reminder', b: SmsBooking) {
  const fr = b.lang === 'fr';
  const when = `${shortDate(b.appointment_date, fr)} ${b.appointment_time}`;
  const track = `${SITE_SHORT}${fr ? '/fr' : ''}/dashboard`;
  const t = fr ? {
    received: `Hope Clinic: demande ${b.reference_number} reçue pour le ${when}. Nous vous confirmerons bientôt. Suivi: ${track}`,
    CONFIRMED: `Hope Clinic: votre RDV ${b.reference_number} du ${when} est CONFIRMÉ. Arrivez 15 min avant. Urgences: 650441422`,
    CANCELLED: `Hope Clinic: votre RDV ${b.reference_number} du ${when} est annulé. Nouveau RDV: ${SITE_SHORT}/fr/booking`,
    RESCHEDULED: `Hope Clinic: votre RDV ${b.reference_number} est déplacé au ${when}. Détails: ${track}`,
    reminder: `Hope Clinic: rappel, RDV demain ${when} (réf ${b.reference_number}). Empêché ? Annulez: ${track}`,
  } : {
    received: `Hope Clinic: request ${b.reference_number} received for ${when}. We'll confirm soon. Track: ${track}`,
    CONFIRMED: `Hope Clinic: your appointment ${b.reference_number} on ${when} is CONFIRMED. Arrive 15 min early. Emergency: 650441422`,
    CANCELLED: `Hope Clinic: your appointment ${b.reference_number} on ${when} was cancelled. Book again: ${SITE_SHORT}/booking`,
    RESCHEDULED: `Hope Clinic: your appointment ${b.reference_number} moved to ${when}. Details: ${track}`,
    reminder: `Hope Clinic: reminder, appointment tomorrow ${when} (ref ${b.reference_number}). Can't come? Cancel: ${track}`,
  };
  return t[kind];
}

export async function smsPatient(kind: Parameters<typeof smsText>[0], b: SmsBooking) {
  if (!isSmsConfigured() || !b.patient_phone) return false;
  return sendSms(b.patient_phone, smsText(kind, b), kind.toLowerCase());
}
