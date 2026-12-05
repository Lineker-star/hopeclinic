export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { clientIp, tooManyRequests } from '@/lib/rate-limit';
import { parseSubscription, cleanTopics } from '@/lib/push-validate';

/**
 * Save (or refresh) this device's push subscription.
 * Body: { subscription, lang, topics, oldEndpoint? } — oldEndpoint moves links when the browser rotates keys.
 */
export async function POST(req: NextRequest) {
  if (tooManyRequests(`push-sub:${clientIp(req)}`, 30, 10 * 60_000)) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const sub = parseSubscription(body?.subscription);
  if (!sub) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  const lang = body?.lang === 'fr' ? 'fr' : 'en';
  const topics = cleanTopics(body?.topics);
  try {
    let refs: string[] | undefined;
    const old = typeof body?.oldEndpoint === 'string' ? body.oldEndpoint : null;
    if (old && old !== sub.endpoint) {
      const { data } = await supabaseAdmin.from('push_subscriptions').select('appointment_refs').eq('endpoint', old).maybeSingle();
      refs = (data?.appointment_refs as string[] | undefined) ?? undefined;
      await supabaseAdmin.from('push_subscriptions').delete().eq('endpoint', old);
    }
    const { error } = await supabaseAdmin.from('push_subscriptions').upsert({
      endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, lang, topics,
      ...(refs ? { appointment_refs: refs } : {}),
      user_agent: (req.headers.get('user-agent') ?? '').slice(0, 200), failures: 0, last_seen_at: new Date().toISOString(),
    }, { onConflict: 'endpoint' });
    if (error) return dbError(error);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return dbError(e);
  }
}
