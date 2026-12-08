export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { isUuid } from '@/lib/admin/crud';

/** Public: count a view, click or close of a publicity. Body { id, kind }. */
export async function POST(req: NextRequest) {
  try {
    const { id, kind } = await req.json() as { id?: string; kind?: string };
    if (!isUuid(id) || !['view', 'click', 'close'].includes(String(kind))) return NextResponse.json({ ok: false }, { status: 400 });
    if (isAdminDbConfigured()) await supabaseAdmin.rpc('track_publicity', { p_id: id, p_kind: kind });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
