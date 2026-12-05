export const dynamic = 'force-dynamic';
import { NextRequest, after } from 'next/server';
import { updateRow, deleteRow, parseId } from '@/lib/admin/crud';
import { supabaseAdmin } from '@/lib/supabase';
import { sendFeedbackRequest, sendStatusUpdate } from '@/lib/email';
import { smsPatient } from '@/lib/sms';
import { emailDoctor } from '@/lib/doctor-notify';
import { pushToAppointment, appointmentPush } from '@/lib/push';
import type { DoctorNotice } from '@/lib/email';

type Params = Promise<{ id: string }>;
type Row = Record<string, unknown>;

const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'WAIVED', 'REFUNDED'];

export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const id = await parseId(params);
  const body = (await req.json().catch(() => ({}))) as Row;

  // Payment fields: keep values valid and stamp the payment time
  if ('payment_status' in body && !PAYMENT_STATUSES.includes(String(body.payment_status))) delete body.payment_status;
  if (body.payment_status === 'PAID' && !body.paid_at) body.paid_at = new Date().toISOString();
  if ('payment_amount' in body) body.payment_amount = body.payment_amount === '' || body.payment_amount === null ? null : Math.max(0, Math.round(Number(body.payment_amount)) || 0);

  // Remember the old status/date so patients are notified only on real changes
  let before: Row | null = null;
  if (typeof body.status === 'string' || 'appointment_date' in body || 'appointment_time' in body || 'doctor_id' in body) {
    const { data } = await supabaseAdmin.from('appointments')
      .select('status, appointment_date, appointment_time, feedback_sent_at, feedback_token, doctor_id').eq('id', id).maybeSingle();
    before = data;
  }

  // Moving the date/time counts as a reschedule for the patient
  const moved = before && (('appointment_date' in body && body.appointment_date !== before.appointment_date) || ('appointment_time' in body && body.appointment_time !== before.appointment_time));
  if (moved && (!body.status || body.status === before?.status) && ['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(String(before?.status))) {
    body.status = 'RESCHEDULED';
  }

  // Feedback link token is created once, when the visit is completed
  if (body.status === 'COMPLETED' && before && !before.feedback_token) body.feedback_token = crypto.randomUUID().replace(/-/g, '');

  const res = await updateRow('appointments', id, body);
  if (!res.ok || !before) return res;

  const row = (await res.clone().json().catch(() => null)) as Row | null;
  if (!row?.patient_email) return res;
  const info = {
    status: String(row.status),
    reference_number: String(row.reference_number ?? ''),
    patient_name: String(row.patient_name ?? ''),
    patient_email: String(row.patient_email),
    patient_phone: (row.patient_phone as string | null) ?? null,
    appointment_date: String(row.appointment_date ?? ''),
    appointment_time: String(row.appointment_time ?? '').slice(0, 5),
    lang: (row.language as string | null) ?? 'en',
    reason: (row.reason as string | null) ?? null,
    campaign: /Campaign:\s*(\S+)/i.exec(String(row.notes ?? ''))?.[1] ?? null,
  };
  const doctorNow = (row.doctor_id as string | null) ?? null;
  const doctorBefore = (before.doctor_id as string | null) ?? null;
  const statusChanged = before.status !== row.status || Boolean(moved);

  after(async () => {
    // The booked doctor hears about new assignments, confirmations, cancellations and moves
    const active = ['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(info.status);
    if (doctorNow !== doctorBefore) {
      if (doctorNow && active) await emailDoctor(doctorNow, 'assigned', info);
      if (doctorBefore && ['PENDING', 'CONFIRMED', 'RESCHEDULED'].includes(String(before.status))) await emailDoctor(doctorBefore, 'cancelled', info);
    } else if (doctorNow && statusChanged && ['CONFIRMED', 'CANCELLED', 'RESCHEDULED'].includes(info.status)) {
      await emailDoctor(doctorNow, info.status.toLowerCase() as DoctorNotice, info);
    }
    if (statusChanged && ['CONFIRMED', 'CANCELLED', 'RESCHEDULED'].includes(info.status)) {
      await Promise.all([sendStatusUpdate(info), smsPatient(info.status as 'CONFIRMED', info), pushToAppointment(info.reference_number, appointmentPush(info.status as 'CONFIRMED', info))]);
    }
    if (info.status === 'COMPLETED' && before.status !== 'COMPLETED' && !before.feedback_sent_at && row.feedback_token) {
      const token = String(row.feedback_token);
      const build = appointmentPush('COMPLETED', info);
      await pushToAppointment(info.reference_number, lang => ({ ...build(lang), url: `${lang === 'fr' ? '/fr' : ''}/feedback?ref=${encodeURIComponent(info.reference_number)}&t=${encodeURIComponent(token)}` }));
      const ok = await sendFeedbackRequest({ ...info, token });
      if (ok) await supabaseAdmin.from('appointments').update({ feedback_sent_at: new Date().toISOString() }).eq('id', id);
    }
  });
  return res;
}

export const DELETE = async (_: NextRequest, { params }: { params: Params }) => deleteRow('appointments', await parseId(params));
