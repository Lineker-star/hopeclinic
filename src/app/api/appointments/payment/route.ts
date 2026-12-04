export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';
import { notifyClinicOfPayment } from '@/lib/email';
import { PAYMENTS_LIVE } from '@/lib/site-settings';

const METHODS: Record<string, string> = { mtn: 'MTN Mobile Money', orange: 'Orange Money' };

/**
 * A patient reports a mobile money payment: reference + booking email + method + transaction ID.
 * No money moves through the website; the clinic checks the transaction and marks it paid.
 */
export async function POST(req: NextRequest) {
  if (!PAYMENTS_LIVE) return NextResponse.json({ error: 'Online payment is not available. Consultations booked online are free of charge for now.' }, { status: 403 });
  if (tooManyRequests(`payment:${clientIp(req)}`, 10, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 });
  }
  let ref = '', email = '', method = '', tx = '', amount: number | null = null;
  try {
    const b = await req.json();
    ref = String(b.reference ?? '').trim().toUpperCase();
    email = String(b.email ?? '').trim().toLowerCase();
    method = String(b.method ?? '').toLowerCase();
    tx = String(b.transaction_id ?? '').trim().slice(0, 60);
    const a = Number(b.amount);
    amount = Number.isFinite(a) && a > 0 ? Math.round(a) : null;
  } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  if (!ref || !email) return NextResponse.json({ error: 'Reference number and email are required' }, { status: 400 });
  if (!METHODS[method]) return NextResponse.json({ error: 'Choose MTN Mobile Money or Orange Money' }, { status: 400 });
  if (!/^[A-Za-z0-9.\-_/ ]{4,60}$/.test(tx)) return NextResponse.json({ error: 'Enter the transaction ID from your confirmation SMS' }, { status: 400 });

  try {
    const { data, error } = await supabaseAdmin.from('appointments')
      .select('id, reference_number, patient_name, patient_email, appointment_date, status, payment_status')
      .eq('reference_number', ref).maybeSingle();
    if (error) return dbError(error);
    if (!data || String(data.patient_email).toLowerCase() !== email) {
      return NextResponse.json({ error: 'No appointment matches this reference and email' }, { status: 404 });
    }
    if (data.payment_status === 'PAID' || data.payment_status === 'WAIVED') {
      return NextResponse.json({ ok: true, payment_status: data.payment_status });
    }
    if (data.status === 'CANCELLED') return NextResponse.json({ error: 'This appointment was cancelled' }, { status: 409 });

    const { error: upErr } = await supabaseAdmin.from('appointments')
      .update({ payment_status: 'PENDING', payment_method: method, payment_reference: tx, ...(amount ? { payment_amount: amount } : {}) })
      .eq('id', data.id);
    if (upErr) return dbError(upErr);

    after(() => notifyClinicOfPayment({
      reference_number: data.reference_number, patient_name: data.patient_name, patient_email: data.patient_email,
      method: METHODS[method], transaction_id: tx, amount, appointment_date: data.appointment_date,
    }).catch(() => {}));
    return NextResponse.json({ ok: true, payment_status: 'PENDING' });
  } catch (e) {
    return dbError(e);
  }
}
