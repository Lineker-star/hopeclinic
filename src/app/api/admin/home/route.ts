export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';

// Homepage / About content blocks stored as site_settings rows `home_<section>`.
export async function GET(req: NextRequest) {
  const section = (req.nextUrl.searchParams.get('section') ?? 'hero').replace(/[^a-z0-9_]/gi, '');
  try {
    const { data, error } = await supabaseAdmin.from('site_settings').select('*').eq('key', `home_${section}`).maybeSingle();
    if (error) return dbError(error);
    return NextResponse.json(data ?? null);
  } catch (e) {
    return dbError(e);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const { section, content } = await req.json() as { section?: string; content?: unknown };
    if (!section || !/^[a-z0-9_]{2,40}$/.test(section)) return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
    const { data, error } = await supabaseAdmin.from('site_settings')
      .upsert({ key: `home_${section}`, value: content, updated_at: new Date().toISOString() }, { onConflict: 'key' })
      .select().single();
    if (error) return dbError(error);
    return NextResponse.json(data);
  } catch (e) {
    return dbError(e);
  }
}
