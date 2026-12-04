export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError } from '@/lib/admin/crud';
import { audit } from '@/lib/admin/audit';

/** Daily backups in the private bucket, with 10-minute download links (super admins only). */
export async function GET() {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  try {
    const { data, error } = await supabaseAdmin.storage.from('hope-clinic-backups').list('daily', { limit: 60, sortBy: { column: 'name', order: 'desc' } });
    if (error) return dbError(error);
    const files = (data ?? []).filter(f => f.name.endsWith('.json'));
    const out = await Promise.all(files.map(async f => {
      const { data: signed } = await supabaseAdmin.storage.from('hope-clinic-backups').createSignedUrl(`daily/${f.name}`, 600, { download: true });
      return { name: f.name, size: (f.metadata as { size?: number } | null)?.size ?? null, url: signed?.signedUrl ?? null };
    }));
    await audit('backups_listed', 'backups', null, `${out.length} files`);
    return NextResponse.json(out, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return dbError(e); }
}
