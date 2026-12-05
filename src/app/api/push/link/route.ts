export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse, after } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';
import { pushToEndpoint } from '@/lib/push';

/**
 * Follow (or stop following) an appointment on this device.
 * Body: { endpoint, reference, email, follow? } — the booking email proves the appointment is theirs.
 */
export async function POST(req: NextRequest) {
  if (tooManyRequests(`push-link:${clientIp(req)}`, 30, 10 * 60_000)) return NextResponse.json({ error: 'Too many attempts. Please wait a few minutes and try again.' }, { status: 429 });
  const b = await req.json().catch(() => null) as Record<string, unknown> | null;
  const endpoint = typeof b?.endpoint === 'string' ? b.endpoint : '';
  const ref = String(b?.reference ?? '').trim().toUpperCase();
  const email = String(b?.email ?? '').trim().toLowerCase();
  const follow = b?.follow !== false;
  if (!endpoint || !ref || !email) return NextResponse.json({ error: 'Reference number and email are required' }, { status: 400 });
  try {
    const { data: appt } = await supabaseAdmin.from('appointments').select('patient_email, appointment_date, appointment_time, status').eq('reference_number', ref).maybeSingle();
    if (!appt || String(appt.patient_email).toLowerCase() !== email) {
      return NextResponse.json({ error: 'No appointment matches this reference and email' }, { status: 404 });
    }
    const { data: sub, error } = await supabaseAdmin.from('push_subscriptions').select('id, appointment_refs').eq('endpoint', endpoint).maybeSingle();
    if (error) return dbError(error);
    if (!sub) return NextResponse.json({ error: 'Turn on notifications first' }, { status: 409 });
    const refs = new Set((sub.appointment_refs as string[]) ?? []);
    if (follow) refs.add(ref); else refs.delete(ref);
    const list = [...refs].slice(-30);
    const { error: upErr } = await supabaseAdmin.from('push_subscriptions').update({ appointment_refs: list, last_seen_at: new Date().toISOString() }).eq('id', sub.id);
    if (upErr) return dbError(upErr);
    // Instant proof on the device that notifications work for this booking
    if (follow) {
      const when = `${String(appt.appointment_date)} ${String(appt.appointment_time).slice(0, 5)}`;
      after(() => pushToEndpoint(endpoint, lang => ({
        title: lang === 'fr' ? '🔔 Notifications activées' : '🔔 Notifications are on',
        body: lang === 'fr' ? `Nous vous avertirons ici pour le rendez-vous ${ref} (${when}).` : `We will notify you here about appointment ${ref} (${when}).`,
        url: `${lang === 'fr' ? '/fr' : ''}/my-appointments?ref=${encodeURIComponent(ref)}`,
        tag: `appt-${ref}`,
      })).then(() => undefined));
    }
    return NextResponse.json({ ok: true, following: follow });
  } catch (e) {
    return dbError(e);
  }
}
