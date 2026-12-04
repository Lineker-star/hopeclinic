export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { safeEqual } from '@/lib/admin/auth';
import { str, isHoneypotTripped } from '@/lib/validation';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';
import { notifyClinicOfFeedback } from '@/lib/email';

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** The link in the feedback email carries the booking reference and a one-off token. */
async function findByToken(ref: string, token: string) {
  if (!ref || !token || token.length < 16) return null;
  const { data, error } = await supabaseAdmin.from('appointments')
    .select('id, reference_number, patient_name, patient_email, appointment_date, feedback_token, feedback_rating, feedback_comment')
    .eq('reference_number', ref.toUpperCase()).maybeSingle();
  if (error) throw error;
  if (!data?.feedback_token || !safeEqual(String(data.feedback_token), token)) return null;
  return data;
}

export async function GET(req: NextRequest) {
  if (tooManyRequests(`fb-get:${clientIp(req)}`, 30, 10 * 60_000)) return json({ error: 'Too many requests' }, 429);
  try {
    const a = await findByToken(str(req.nextUrl.searchParams.get('ref'), 40), str(req.nextUrl.searchParams.get('t'), 80));
    if (!a) return json({ error: 'This feedback link is not valid.' }, 404);
    return json({
      first_name: String(a.patient_name).split(' ')[0],
      appointment_date: a.appointment_date,
      submitted: a.feedback_rating !== null,
      rating: a.feedback_rating,
    });
  } catch (e) { return dbError(e); }
}

export async function POST(req: NextRequest) {
  if (tooManyRequests(`fb-post:${clientIp(req)}`, 10, 10 * 60_000)) return json({ error: 'Too many requests' }, 429);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json({ error: 'Invalid request' }, 400); }
  if (isHoneypotTripped(b)) return json({ success: true });
  const rating = Math.round(Number(b.rating));
  if (!(rating >= 1 && rating <= 5)) return json({ error: 'Please choose a rating from 1 to 5' }, 400);
  const comment = str(b.comment, 1500);
  const publish = Boolean(b.publish);
  const displayName = str(b.display_name, 80);

  try {
    const a = await findByToken(str(b.ref, 40), str(b.t, 80));
    if (!a) return json({ error: 'This feedback link is not valid.' }, 404);
    const first = a.feedback_rating === null;
    const { error } = await supabaseAdmin.from('appointments').update({
      feedback_rating: rating, feedback_comment: comment || null, feedback_at: new Date().toISOString(),
    }).eq('id', a.id);
    if (error) return dbError(error);

    // Good reviews the patient agreed to share wait for approval in Admin → Testimonials
    if (first && publish && rating >= 4 && comment.length >= 10) {
      await supabaseAdmin.from('testimonials').insert({
        patient_name: displayName || String(a.patient_name).split(' ')[0],
        patient_location: 'Bertoua',
        content: comment, rating, is_active: false, is_featured: false, order_index: 100,
        source: 'patient_feedback', appointment_ref: a.reference_number,
      });
    }
    if (first) {
      after(() => notifyClinicOfFeedback({
        reference_number: String(a.reference_number), patient_name: String(a.patient_name), patient_email: String(a.patient_email),
        rating, comment, publish,
      }));
    }
    return json({ success: true });
  } catch (e) { return dbError(e); }
}
