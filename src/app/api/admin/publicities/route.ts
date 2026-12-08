export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError, insertRow } from '@/lib/admin/crud';
import { normalizePublicity, clinicToday, toRow } from '@/lib/publicity';

/** Admin: every publicity with its last 30 days of daily statistics. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const since = new Date(Date.parse(`${clinicToday()}T00:00:00Z`) - 29 * 86_400_000).toISOString().slice(0, 10);
    const [{ data: rows, error }, { data: stats }] = await Promise.all([
      supabaseAdmin.from('publicities').select('*').order('priority', { ascending: true }).order('created_at', { ascending: true }),
      supabaseAdmin.from('publicity_stats').select('publicity_id, day, views, clicks, closes').gte('day', since),
    ]);
    if (error) return dbError(error);
    return NextResponse.json({ ads: (rows ?? []).map(normalizePublicity), stats: stats ?? [], since }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

/** Admin: create a publicity. */
export async function POST(req: NextRequest) {
  return insertRow('publicities', toRow(normalizePublicity(await req.json())));
}
