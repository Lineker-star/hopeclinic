export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError, parseId } from '@/lib/admin/crud';
import { hashPassword } from '@/lib/admin/auth';

type Params = Promise<{ id: string }>;
const SAFE_COLUMNS = 'id, email, name, role, permissions, is_active, last_login, created_at, totp_enabled';

export async function PUT(req: NextRequest, { params }: { params: Params }) {
  const { session, error: authErr } = await requireSuperAdmin();
  if (authErr) return authErr;
  const id = await parseId(params);
  try {
    const b = await req.json() as Record<string, unknown>;
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof b.name === 'string') patch.name = b.name.trim();
    if (b.role === 'admin' || b.role === 'super_admin') {
      if (id === session?.adminId && b.role !== 'super_admin') return NextResponse.json({ error: 'You cannot demote yourself' }, { status: 400 });
      patch.role = b.role;
    }
    if (typeof b.is_active === 'boolean') {
      if (id === session?.adminId && !b.is_active) return NextResponse.json({ error: 'You cannot deactivate yourself' }, { status: 400 });
      patch.is_active = b.is_active;
    }
    if (typeof b.password === 'string' && b.password) {
      if (b.password.length < 10) return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 });
      patch.password_hash = await hashPassword(b.password);
    }
    if (b.permissions && typeof b.permissions === 'object') patch.permissions = b.permissions;
    const { data, error } = await supabaseAdmin.from('admin_users').update(patch).eq('id', id).select(SAFE_COLUMNS).single();
    if (error) return dbError(error);
    return NextResponse.json(data);
  } catch (e) {
    return dbError(e);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Params }) {
  const { session, error: authErr } = await requireSuperAdmin();
  if (authErr) return authErr;
  const id = await parseId(params);
  if (id === session?.adminId) return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
  try {
    const { error } = await supabaseAdmin.from('admin_users').delete().eq('id', id);
    if (error) return dbError(error);
    return NextResponse.json({ success: true });
  } catch (e) {
    return dbError(e);
  }
}
