export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import {
  signAdminToken, sessionCookieOptions, SESSION_COOKIE, verifyPassword, safeEqual,
  getBootstrapAdmin, isRateLimited, recordFailedAttempt, clearAttempts, type AdminSession,
} from '@/lib/admin/auth';

const INVALID = () => NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'Too many attempts. Please wait 15 minutes and try again.' }, { status: 429 });
  }

  let email = '', password = '';
  try {
    const body = await req.json();
    email = String(body.email ?? '').trim().toLowerCase();
    password = String(body.password ?? '');
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  if (!email || !password) return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });

  let session: AdminSession | null = null;

  // 1) Database admin users (bcrypt hash, or legacy pgcrypto RPC)
  if (isAdminDbConfigured()) {
    try {
      const { data: admin } = await supabaseAdmin
        .from('admin_users')
        .select('id, name, email, role, permissions, password_hash, is_active')
        .ilike('email', email)
        .maybeSingle();
      if (admin && admin.is_active !== false) {
        let ok = await verifyPassword(password, admin.password_hash);
        if (!ok) {
          const { data: rpcOk } = await supabaseAdmin.rpc('verify_admin_password', { input_email: admin.email, input_password: password });
          ok = rpcOk === true;
        }
        if (ok) {
          session = {
            adminId: admin.id, email: admin.email, name: admin.name || 'Admin',
            role: admin.role === 'super_admin' ? 'super_admin' : 'admin',
            permissions: admin.permissions ?? {},
          };
          await supabaseAdmin.from('admin_users').update({ last_login: new Date().toISOString() }).eq('id', admin.id);
        }
      }
    } catch (e) {
      console.error('[login] database check failed:', e instanceof Error ? e.message : e);
    }
  }

  // 2) Bootstrap super admin from env vars (works even if the DB is down)
  if (!session) {
    const boot = getBootstrapAdmin();
    if (boot && safeEqual(email, boot.email) && safeEqual(password, boot.password)) {
      session = { adminId: 'bootstrap', email: boot.email, name: boot.name, role: 'super_admin', permissions: {} };
    }
  }

  if (!session) {
    recordFailedAttempt(ip);
    return INVALID();
  }

  clearAttempts(ip);
  const token = await signAdminToken(session);
  const res = NextResponse.json({ success: true, name: session.name });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
