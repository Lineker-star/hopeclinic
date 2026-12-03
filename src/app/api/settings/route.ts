export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { PUBLIC_SETTING_KEYS } from '@/lib/site-settings';

/** Public, read-only access to whitelisted site settings: /api/settings?keys=a,b */
export async function GET(req: NextRequest) {
  const requested = (req.nextUrl.searchParams.get('keys') ?? '').split(',').map(s => s.trim()).filter(Boolean);
  const keys = requested.filter(k => (PUBLIC_SETTING_KEYS as readonly string[]).includes(k));
  if (keys.length === 0) return NextResponse.json({});
  if (!isAdminDbConfigured()) return NextResponse.json({}, { headers: { 'X-DB': 'not-configured' } });
  try {
    const { data, error } = await supabaseAdmin.from('site_settings').select('key, value').in('key', keys);
    if (error) return NextResponse.json({}, { headers: { 'X-DB': 'error' } });
    const out: Record<string, unknown> = {};
    for (const row of data ?? []) out[row.key] = row.value;
    return NextResponse.json(out, { headers: { 'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=60' } });
  } catch {
    return NextResponse.json({}, { headers: { 'X-DB': 'unreachable' } });
  }
}
