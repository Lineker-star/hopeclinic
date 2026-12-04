export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError } from '@/lib/admin/crud';

/** Admin activity log (super admins only). ?limit=…&action=… */
export async function GET(req: NextRequest) {
  const { error: denied } = await requireSuperAdmin();
  if (denied) return denied;
  const limit = Math.min(500, Math.max(10, Number(req.nextUrl.searchParams.get('limit')) || 200));
  const action = req.nextUrl.searchParams.get('action');
  try {
    let q = supabaseAdmin.from('admin_audit').select('*').order('created_at', { ascending: false }).limit(limit);
    if (action) q = q.eq('action', action);
    const { data, error } = await q;
    if (error) return dbError(error);
    return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { return dbError(e); }
}
