import { supabaseAdmin } from './supabase';
import { notifyDoctor, type BookingInfo, type DoctorNotice } from './email';

const isEmail = (s: unknown): s is string => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** The doctor's private notification email (falls back to their public email), with their display name. */
export async function doctorContact(doctorId: string | null | undefined): Promise<{ email: string; name: string } | null> {
  if (!doctorId) return null;
  try {
    const { data } = await supabaseAdmin.from('doctors').select('name, title_prefix, email, notify_email').eq('id', doctorId).maybeSingle();
    if (!data) return null;
    const email = isEmail(data.notify_email) ? data.notify_email.trim() : isEmail(data.email) ? data.email.trim() : null;
    if (!email) return null;
    return { email, name: `${data.title_prefix ?? 'Dr.'} ${data.name}`.trim() };
  } catch {
    return null;
  }
}

/**
 * Email the booked doctor, if they have an address. Never throws.
 * Returns a line for the clinic's own notice, e.g. "Dr. Enoh (emailed)".
 */
export async function emailDoctor(doctorId: string | null | undefined, kind: DoctorNotice, b: BookingInfo & { cancel_reason?: string | null }): Promise<string | null> {
  if (!doctorId) return null;
  const c = await doctorContact(doctorId);
  if (!c) return 'No — this doctor has no notification email yet (Admin → Doctors)';
  await notifyDoctor(c.email, c.name, kind, b).catch(() => {});
  return `${c.name} (emailed)`;
}
