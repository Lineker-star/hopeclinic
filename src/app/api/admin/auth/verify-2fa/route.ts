export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import {
  SESSION_COOKIE, TWO_FACTOR_COOKIE, sessionCookieOptions, signAdminToken, verifyPendingTwoFactor, verifyTotpToken,
  isRateLimited, recordFailedAttempt, clearAttempts,
} from '@/lib/admin/auth';
import { audit } from '@/lib/admin/audit';

/** Second sign-in step: the 6-digit code from the admin's authenticator app. */
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const key = `2fa:${ip}`;
  if (isRateLimited(key)) return NextResponse.json({ error: 'Too many attempts. Please wait 15 minutes and try again.' }, { status: 429 });

  const adminId = await verifyPendingTwoFactor(req.cookies.get(TWO_FACTOR_COOKIE)?.value);
  if (!adminId) return NextResponse.json({ error: 'Your sign-in expired. Please enter your password again.', restart: true }, { status: 401 });

  const code = String((await req.json().catch(() => ({}))).code ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) return NextResponse.json({ error: 'Enter the 6-digit code from your authenticator app.' }, { status: 400 });

  const { data: admin } = await supabaseAdmin.from('admin_users')
    .select('id, name, email, role, permissions, is_active, totp_secret, totp_enabled').eq('id', adminId).maybeSingle();
  if (!admin || admin.is_active === false || !admin.totp_enabled || !admin.totp_secret) {
    return NextResponse.json({ error: 'Your sign-in expired. Please enter your password again.', restart: true }, { status: 401 });
  }
  if (!(await verifyTotpToken(String(admin.totp_secret), code))) {
    recordFailedAttempt(key);
    await audit('login_2fa_failed', 'auth', admin.id, null, { adminId: admin.id, email: admin.email });
    return NextResponse.json({ error: 'That code is not correct. Check the time on your phone and try again.' }, { status: 401 });
  }

  clearAttempts(key);
  const session = {
    adminId: admin.id, email: admin.email, name: admin.name || 'Admin',
    role: admin.role === 'super_admin' ? 'super_admin' as const : 'admin' as const,
    permissions: admin.permissions ?? {},
  };
  await supabaseAdmin.from('admin_users').update({ last_login: new Date().toISOString() }).eq('id', admin.id);
  await audit('login', 'auth', admin.id, 'with two-step code', session);
  const res = NextResponse.json({ success: true, name: session.name });
  res.cookies.set(SESSION_COOKIE, await signAdminToken(session), sessionCookieOptions());
  res.cookies.delete(TWO_FACTOR_COOKIE);
  return res;
}
