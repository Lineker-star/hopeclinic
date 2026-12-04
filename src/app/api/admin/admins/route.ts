export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireSuperAdmin, dbError } from '@/lib/admin/crud';
import { hashPassword } from '@/lib/admin/auth';
import { isValidEmail } from '@/lib/utils';

const SAFE_COLUMNS = 'id, email, name, role, permissions, is_active, last_login, created_at, totp_enabled';

export async function GET() {
  const { error: authErr } = await requireSuperAdmin();
  if (authErr) return authErr;
  try {
    const { data, error } = await supabaseAdmin.from('admin_users').select(SAFE_COLUMNS).order('created_at', { ascending: true });
    if (error) return dbError(error);
    return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return dbError(e);
  }
}

export async function POST(req: NextRequest) {
  const { error: authErr } = await requireSuperAdmin();
  if (authErr) return authErr;
  try {
    const b = await req.json() as Record<string, unknown>;
    const email = String(b.email ?? '').trim().toLowerCase();
    const name = String(b.name ?? '').trim();
    const password = String(b.password ?? '');
    const role = b.role === 'super_admin' ? 'super_admin' : 'admin';
    if (!isValidEmail(email)) return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    if (name.length < 2) return NextResponse.json({ error: 'Name required' }, { status: 400 });
    if (password.length < 10) return NextResponse.json({ error: 'Password must be at least 10 characters' }, { status: 400 });
    const { data, error } = await supabaseAdmin.from('admin_users').insert({
      email, name, role, password_hash: await hashPassword(password), permissions: b.permissions ?? {}, is_active: true,
    }).select(SAFE_COLUMNS).single();
    if (error) return dbError(/duplicate|unique/i.test(error.message) ? { message: 'An admin with this email already exists' } : error, 400);
    return NextResponse.json(data, { status: 201 });
  } catch (e) {
    return dbError(e);
  }
}
