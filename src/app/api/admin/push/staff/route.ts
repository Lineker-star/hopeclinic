export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';
import { getAdminSession } from '@/lib/admin/auth';
import { parseSubscription } from '@/lib/push-validate';
import { pushToStaff } from '@/lib/push';
import { audit } from '@/lib/admin/audit';

/** Staff alerts on this device: new bookings and patient cancellations. POST {subscription} to turn on. */
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (body?.test) {
    const r = await pushToStaff({ title: 'Hope Clinic staff alerts ✅', body: `Test sent by ${session.name}. Alerts work on this device.`, url: '/admin-hck-2025/dashboard/calendar', tag: 'staff-test' });
    return NextResponse.json(r);
  }
  const sub = parseSubscription(body?.subscription);
  if (!sub) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  const { error } = await supabaseAdmin.from('push_subscriptions').upsert({
    endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, admin_id: session.adminId,
    lang: 'en', user_agent: (req.headers.get('user-agent') ?? '').slice(0, 200), failures: 0, last_seen_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' });
  if (error) return dbError(error);
  await audit('settings', 'push_subscriptions', session.adminId, 'Turned on staff alerts on a device');
  return NextResponse.json({ ok: true });
}

/** Turn staff alerts off for this device. Body {endpoint}. */
export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await req.json().catch(() => null) as { endpoint?: unknown } | null;
  if (typeof b?.endpoint !== 'string') return NextResponse.json({ error: 'endpoint is required' }, { status: 400 });
  const { error } = await supabaseAdmin.from('push_subscriptions').update({ admin_id: null }).eq('endpoint', b.endpoint);
  if (error) return dbError(error);
  return NextResponse.json({ ok: true });
}
