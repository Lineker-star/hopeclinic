export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const items = await req.json() as Array<{ id: string; order_index: number }>;
    const results = await Promise.all(items.map(({ id, order_index }) =>
      supabaseAdmin.from('news_bar').update({ order_index }).eq('id', id)));
    const failed = results.find(r => r.error);
    if (failed?.error) return dbError(failed.error);
    return NextResponse.json({ success: true });
  } catch (e) {
    return dbError(e);
  }
}
