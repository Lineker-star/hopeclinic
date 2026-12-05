export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { dbError } from '@/lib/admin/crud';

/** Forget this device (the endpoint itself is the secret). */
export async function POST(req: NextRequest) {
  const b = await req.json().catch(() => null) as { endpoint?: unknown } | null;
  if (typeof b?.endpoint !== 'string') return NextResponse.json({ error: 'endpoint is required' }, { status: 400 });
  const { error } = await supabaseAdmin.from('push_subscriptions').delete().eq('endpoint', b.endpoint).is('admin_id', null);
  if (error) return dbError(error);
  return NextResponse.json({ ok: true });
}
