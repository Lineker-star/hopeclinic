export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { str } from '@/lib/validation';
import { clinicNow } from '@/lib/booking';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';
import { notifyClinicOfCancellation, sendStatusUpdate } from '@/lib/email';
import { emailDoctor } from '@/lib/doctor-notify';
import { pushToStaff } from '@/lib/push';

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Patients cancel their own upcoming appointment with reference + email. */
export async function POST(req: NextRequest) {
  if (tooManyRequests(`cancel:${clientIp(req)}`, 10, 10 * 60_000)) return json({ error: 'Too many attempts. Please try again later.' }, 429);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  const ref = str(b.reference, 40).toUpperCase();
  const email = str(b.email, 160).toLowerCase();
  const reason = str(b.reason, 500);
  if (!ref || !email) return json({ error: 'Reference number and email are required' }, 400);

  try {
    const { data: appt, error } = await supabaseAdmin.from('appointments')
      .select('id, reference_number, patient_name, patient_email, patient_phone, appointment_date, appointment_time, status, admin_notes, language, doctor_id, reason, notes')
      .eq('reference_number', ref).maybeSingle();
    if (error) return dbError(error);
    if (!appt || String(appt.patient_email).toLowerCase() !== email) return json({ error: 'No appointment matches this reference and email' }, 404);
    if (appt.status === 'CANCELLED') return json({ success: true, status: 'CANCELLED' });
    if (!['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(String(appt.status))) {
      return json({ error: 'This appointment can no longer be cancelled online. Please contact us.' }, 409);
    }
    if (String(appt.appointment_date) < clinicNow().date) return json({ error: 'This appointment date has passed.' }, 409);

    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const note = `[${stamp} UTC] Cancelled by patient online${reason ? `: ${reason}` : ''}`;
    const { error: upErr } = await supabaseAdmin.from('appointments').update({
      status: 'CANCELLED',
      admin_notes: appt.admin_notes ? `${appt.admin_notes}\n${note}` : note,
      updated_at: new Date().toISOString(),
    }).eq('id', appt.id);
    if (upErr) return dbError(upErr);

    const info = {
      reference_number: String(appt.reference_number), patient_name: String(appt.patient_name), patient_email: String(appt.patient_email),
      patient_phone: appt.patient_phone as string | null, appointment_date: String(appt.appointment_date), appointment_time: String(appt.appointment_time).slice(0, 5), lang: appt.language as string | null,
    };
    after(async () => { await Promise.all([notifyClinicOfCancellation({ ...info, cancel_reason: reason || null }), sendStatusUpdate({ ...info, status: 'CANCELLED' }),
      pushToStaff({ title: '❌ Cancelled by patient', body: `${info.patient_name} · ${info.appointment_date} ${info.appointment_time} (${info.reference_number})`, url: `/admin-hck-2025/dashboard/calendar?date=${info.appointment_date}`, tag: `staff-${info.reference_number}` }),
      emailDoctor(appt.doctor_id as string | null, 'cancelled_by_patient', { ...info, reason: appt.reason as string | null, campaign: /Campaign:\s*(\S+)/i.exec(String(appt.notes ?? ''))?.[1] ?? null, cancel_reason: reason || null }),
    ]); });
    return json({ success: true, status: 'CANCELLED' });
  } catch (e) {
    return dbError(e);
  }
}
