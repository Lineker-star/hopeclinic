export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireAdmin, dbError } from '@/lib/admin/crud';

const BUCKET = 'hope-clinic-media';

/** Every picture uploaded from the admin, newest first (for the photo picker). */
export async function GET() {
  const auth = await requireAdmin();
  if (auth) return auth;
  try {
    const bucket = supabaseAdmin.storage.from(BUCKET);
    const opts = { limit: 500, sortBy: { column: 'created_at', order: 'desc' } };
    const { data: top, error } = await bucket.list('', opts);
    if (error) return dbError(error);
    const folders = (top ?? []).filter(f => !f.id).map(f => f.name).slice(0, 40); // folders have no id
    const lists = await Promise.all(folders.map(async f => ({ f, files: (await bucket.list(f, opts)).data ?? [] })));
    const all = [{ f: '', files: (top ?? []).filter(f => f.id) }, ...lists].flatMap(({ f, files }) => files
      .filter(x => x.id && /\.(jpe?g|png|webp|gif)$/i.test(x.name))
      .map(x => ({ url: bucket.getPublicUrl(f ? `${f}/${x.name}` : x.name).data.publicUrl, folder: f || 'general', at: x.created_at ?? '' })));
    all.sort((a, b) => b.at.localeCompare(a.at));
    return NextResponse.json(all.slice(0, 600), { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return dbError(e); }
}
