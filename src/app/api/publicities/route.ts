export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { normalizePublicity, normalizeSettings, pubPhase, isShowing, sortPublicities, clinicToday, toPublic, DEFAULT_PUB_SETTINGS } from '@/lib/publicity';

/** Public: rotation settings + the publicities showing today (no statistics). */
export async function GET() {
  if (!isAdminDbConfigured()) return NextResponse.json({ settings: DEFAULT_PUB_SETTINGS, ads: [] });
  try {
    const [{ data: rows }, { data: s }] = await Promise.all([
      supabaseAdmin.from('publicities').select('id, name, status, priority, start_date, end_date, version, content, buttons, design, rules').eq('status', 'active'),
      supabaseAdmin.from('site_settings').select('value').eq('key', 'publicity_settings').maybeSingle(),
    ]);
    const today = clinicToday();
    const ads = sortPublicities((rows ?? []).map(normalizePublicity).filter(p => isShowing(pubPhase(p, today))))
      .map(toPublic);
    return NextResponse.json({ settings: normalizeSettings(s?.value), ads }, {
      headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' },
    });
  } catch {
    return NextResponse.json({ settings: DEFAULT_PUB_SETTINGS, ads: [] });
  }
}
