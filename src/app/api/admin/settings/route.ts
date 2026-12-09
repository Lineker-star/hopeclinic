export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';
import { normalizeRules } from '@/lib/booking';
import { normalizeChatbot } from '@/lib/chatbot';
import { invalidateBookingRules } from '@/lib/booking-server';
import { audit } from '@/lib/admin/audit';

/** Admin: read any setting — /api/admin/settings?key=site_info */
export async function GET(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  const key = req.nextUrl.searchParams.get('key');
  if (!key) return NextResponse.json({ error: 'key is required' }, { status: 400 });
  try {
    const { data, error } = await supabaseAdmin.from('site_settings').select('*').eq('key', key).maybeSingle();
    if (error) return dbError(error);
    return NextResponse.json(data ?? null, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

/** Admin: upsert a setting — body { key, value } */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const { key, value } = await req.json() as { key?: string; value?: unknown };
    if (!key || !/^[a-z0-9_]{2,60}$/.test(key)) return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
    if (value === undefined) return NextResponse.json({ error: 'value is required' }, { status: 400 });
    const stored = key === 'booking_rules' ? normalizeRules(value) : key === 'chatbot' ? normalizeChatbot(value) : value;
    const { data, error } = await supabaseAdmin.from('site_settings')
      .upsert({ key, value: stored, updated_at: new Date().toISOString() }, { onConflict: 'key' })
      .select().single();
    if (error) return dbError(error);
    if (key === 'booking_rules') invalidateBookingRules();
    await audit('settings', 'site_settings', key, `Updated ${key}`);
    return NextResponse.json(data);
  } catch (e) {
    return dbError(e);
  }
}
