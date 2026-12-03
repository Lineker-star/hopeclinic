export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { notifyClinicOfBooking, sendBookingReceipt, type BookingInfo } from '@/lib/email';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError, isUuid } from '@/lib/admin/crud';
import { generateReference } from '@/lib/utils';
import { validateAppointment, isHoneypotTripped, str } from '@/lib/validation';

/**
 * Public booking endpoint. Previously the booking page never sent anything:
 * "Confirm" only flipped local state, so no appointment ever reached the admin.
 */
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }

  if (isHoneypotTripped(body)) return NextResponse.json({ success: true, reference_number: generateReference() }, { status: 201 });

  const { errors, value } = validateAppointment(body);
  if (errors.length) return NextResponse.json({ error: errors[0], errors }, { status: 400 });

  const doctorLabel = str(body.doctor_name, 120);
  const deptLabel = str(body.department_name, 120);
  const campaign = str(body.campaign, 80);
  const notes = [
    deptLabel && `Department: ${deptLabel}`,
    doctorLabel && `Doctor: ${doctorLabel}`,
    campaign && `Campaign: ${campaign}`,
  ].filter(Boolean).join(' · ');

  const row: Record<string, unknown> = {
    ...value,
    reference_number: generateReference(),
    status: 'PENDING',
    notes: notes || null,
    doctor_id: isUuid(body.doctor_id) ? body.doctor_id : null,
    department_id: isUuid(body.department_id) ? body.department_id : null,
  };

  try {
    let { data, error } = await supabaseAdmin.from('appointments').insert(row).select('reference_number, appointment_date, appointment_time').single();
    if (error && /foreign key|violates/i.test(error.message)) {
      // Unknown doctor/department id — keep the booking, drop the link.
      ({ data, error } = await supabaseAdmin.from('appointments')
        .insert({ ...row, doctor_id: null, department_id: null })
        .select('reference_number, appointment_date, appointment_time').single());
    }
    if (error) return dbError(error);
    // Emails go out after the response so a slow mail API never delays the booking.
    const info: BookingInfo = {
      reference_number: String(data?.reference_number ?? row.reference_number),
      patient_name: String(value.patient_name ?? ''),
      patient_email: String(value.patient_email ?? ''),
      patient_phone: (value.patient_phone as string | null | undefined) ?? null,
      appointment_date: String(data?.appointment_date ?? value.appointment_date ?? ''),
      appointment_time: String(data?.appointment_time ?? value.appointment_time ?? ''),
      reason: (value.reason as string | null | undefined) ?? null,
      notes: notes || null,
      campaign: campaign || null,
    };
    after(async () => { await Promise.all([notifyClinicOfBooking(info), sendBookingReceipt(info)]); });
    return NextResponse.json({ success: true, ...data }, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
