export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { notifyClinicOfBooking, sendBookingReceipt, type BookingInfo } from '@/lib/email';
import { smsPatient } from '@/lib/sms';
import { emailDoctor } from '@/lib/doctor-notify';
import { pushToStaff } from '@/lib/push';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError, isUuid } from '@/lib/admin/crud';
import { generateReference } from '@/lib/utils';
import { validateAppointment, isHoneypotTripped, str } from '@/lib/validation';
import { ACTIVE_STATUSES } from '@/lib/booking';
import { getDayAvailability } from '@/lib/booking-server';
import { getCampaignServer } from '@/lib/server-content';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';

const SELECT = 'reference_number, appointment_date, appointment_time';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Public booking endpoint: validates, prevents double bookings, saves, then emails. */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }

  if (isHoneypotTripped(body)) return json({ success: true, reference_number: generateReference() }, 201);
  if (tooManyRequests(`book:${clientIp(req)}`, 8, 10 * 60_000)) {
    return json({ error: 'Too many booking attempts. Please wait a few minutes, or call or WhatsApp us.' }, 429);
  }

  const { errors, value } = validateAppointment(body);
  if (errors.length) return json({ error: errors[0], errors }, 400);

  const doctorId = isUuid(body.doctor_id) ? String(body.doctor_id) : null;
  const doctorLabel = str(body.doctor_name, 120);
  const deptLabel = str(body.department_name, 120);
  const campaign = str(body.campaign, 80);

  if (campaign) {
    const c = await getCampaignServer();
    if (c.campaign_id === campaign && (value.appointment_date < c.start_date || value.appointment_date > c.end_date)) {
      return json({ error: `Campaign consultations take place from ${c.start_date} to ${c.end_date}. Please choose a date in that period.`, field: 'date' }, 400);
    }
  }

  const notes = [
    deptLabel && `Department: ${deptLabel}`,
    doctorLabel && `Doctor: ${doctorLabel}`,
    campaign && `Campaign: ${campaign}`,
  ].filter(Boolean).join(' · ');

  try {
    // Who already holds this slot?
    const { data: sameSlot, error: slotErr } = await supabaseAdmin.from('appointments')
      .select('reference_number, patient_email, doctor_id, appointment_date, appointment_time')
      .eq('appointment_date', value.appointment_date)
      .eq('appointment_time', value.appointment_time)
      .in('status', [...ACTIVE_STATUSES]);
    if (slotErr) return dbError(slotErr);

    // Same patient, same slot (double click, resubmission): return the existing booking.
    const mine = sameSlot?.find(r => String(r.patient_email).toLowerCase() === value.patient_email);
    if (mine) return json({ success: true, duplicate: true, reference_number: mine.reference_number, appointment_date: mine.appointment_date, appointment_time: mine.appointment_time }, 200);

    // Opening days, closed dates, doctor leave, daily limits, capacity (Admin → Schedule)
    const day = await getDayAvailability(value.appointment_date, { doctorId, departmentId: isUuid(body.department_id) ? String(body.department_id) : null });
    if (day.closed) return json({ error: day.message ?? 'This date is not available. Please choose another date.', field: 'date' }, 409);
    const slot = day.slots.find(s => s.time === value.appointment_time);
    if (!slot) return json({ error: 'Please choose one of the available time slots.', field: 'time' }, 400);
    if (!slot.available) {
      const msg = slot.reason === 'past' ? 'This time has already passed. Please choose a later slot.'
        : slot.reason === 'doctor_busy' ? `${doctorLabel || 'This doctor'} is already booked at ${value.appointment_time}. Please choose another time.`
          : `The ${value.appointment_time} slot just filled up. Please choose another time.`;
      return json({ error: msg, field: 'time' }, 409);
    }

    const base: Record<string, unknown> = {
      ...value,
      status: 'PENDING',
      language: body.language === 'fr' ? 'fr' : 'en',
      notes: notes || null,
      doctor_id: doctorId,
      department_id: isUuid(body.department_id) ? body.department_id : null,
    };

    let data: { reference_number: string; appointment_date: string; appointment_time: string } | null = null;
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 3 && !data; attempt++) {
      const row = { ...base, reference_number: generateReference() };
      let res = await supabaseAdmin.from('appointments').insert(row).select(SELECT).single();
      if (res.error && /foreign key/i.test(res.error.message)) {
        // Unknown doctor/department id: keep the booking, drop the link.
        base.doctor_id = null; base.department_id = null;
        res = await supabaseAdmin.from('appointments').insert({ ...row, doctor_id: null, department_id: null }).select(SELECT).single();
      }
      if (!res.error) data = res.data;
      else if (/duplicate key|unique/i.test(res.error.message)) lastError = res.error; // reference collision: retry
      else return dbError(res.error);
    }
    if (!data) return dbError(lastError);

    // Emails go out after the response so a slow mail API never delays the booking.
    const info: BookingInfo = {
      reference_number: data.reference_number,
      patient_name: value.patient_name,
      patient_email: value.patient_email,
      patient_phone: value.patient_phone,
      appointment_date: String(data.appointment_date),
      appointment_time: String(data.appointment_time),
      reason: value.reason,
      notes: notes || null,
      campaign: campaign || null,
      lang: String(base.language),
    };
    const bookedDoctor = (base.doctor_id as string | null) ?? null;
    after(async () => {
      // Doctor first, so the clinic's copy can say whether the doctor was reached
      const doctorNotified = await emailDoctor(bookedDoctor, 'new', info);
      await Promise.all([
        notifyClinicOfBooking({ ...info, doctor_notified: doctorNotified }), sendBookingReceipt(info), smsPatient('received', info),
        pushToStaff({
          title: `${campaign ? '🩺 Campaign booking' : '📅 New booking'} · ${info.appointment_date} ${info.appointment_time}`,
          body: `${info.patient_name} — ${info.reason?.slice(0, 80) ?? ''}`,
          url: `/admin-hck-2025/dashboard/calendar?date=${info.appointment_date}`, tag: `staff-${info.reference_number}`,
        }),
      ]);
    });
    return json({ success: true, ...data }, 201);
  } catch (e) {
    return dbError(e);
  }
}
