export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';

/** Patients check their booking status with reference + email (both required). */
export async function POST(req: NextRequest) {
  if (tooManyRequests(`lookup:${clientIp(req)}`, 20, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 });
  }
  let ref = '', email = '';
  try {
    const b = await req.json();
    ref = String(b.reference ?? '').trim().toUpperCase();
    email = String(b.email ?? '').trim().toLowerCase();
  } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  if (!ref || !email) return NextResponse.json({ error: 'Reference number and email are required' }, { status: 400 });

  try {
    const { data, error } = await supabaseAdmin.from('appointments')
      .select('reference_number, patient_name, patient_email, appointment_date, appointment_time, status, reason, notes, created_at, payment_status')
      .eq('reference_number', ref)
      .maybeSingle();
    if (error) return dbError(error);
    if (!data || String(data.patient_email).toLowerCase() !== email) {
      return NextResponse.json({ error: 'No appointment matches this reference and email' }, { status: 404 });
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { patient_email, ...safe } = data;
    // Campaign bookings carry "Campaign: <id>" in their notes
    const campaign = /Campaign:\s*(\S+)/i.exec(String(data.notes ?? ''))?.[1] ?? null;
    return NextResponse.json({ ...safe, campaign }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}
