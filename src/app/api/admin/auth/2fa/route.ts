export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getAdminSession, generateTotpSecret, getTotpUri, generateQrCodeDataUrl, verifyTotpToken } from '@/lib/admin/auth';
import { audit } from '@/lib/admin/audit';

const json = (b: unknown, status = 200) => NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

/** Two-step sign-in status for the signed-in admin. */
export async function GET() {
  const s = await getAdminSession();
  if (!s) return json({ error: 'Unauthorized' }, 401);
  if (s.adminId === 'bootstrap') return json({ available: false, enabled: false, reason: 'bootstrap' });
  const { data } = await supabaseAdmin.from('admin_users').select('totp_enabled').eq('id', s.adminId).maybeSingle();
  return json({ available: true, enabled: Boolean(data?.totp_enabled) });
}

/**
 * POST { action: 'setup' }            → new secret + QR code (not active yet)
 * POST { action: 'enable', code }     → turns it on after checking a code
 * POST { action: 'disable', code }    → turns it off (needs a current code)
 * POST { action: 'reset', adminId }   → super admin turns it off for someone who lost their phone
 */
export async function POST(req: NextRequest) {
  const s = await getAdminSession();
  if (!s) return json({ error: 'Unauthorized' }, 401);
  const b = (await req.json().catch(() => ({}))) as { action?: string; code?: string; adminId?: string };

  if (b.action === 'reset') {
    if (s.role !== 'super_admin') return json({ error: 'Super admin only' }, 403);
    if (!b.adminId) return json({ error: 'adminId is required' }, 400);
    const { data, error } = await supabaseAdmin.from('admin_users').update({ totp_enabled: false, totp_secret: null }).eq('id', b.adminId).select('email').maybeSingle();
    if (error) return json({ error: error.message }, 500);
    await audit('2fa_reset', 'admin_users', b.adminId, data?.email ?? null);
    return json({ success: true });
  }

  if (s.adminId === 'bootstrap') {
    return json({ error: 'The bootstrap account (from Vercel settings) cannot use two-step sign-in. Create a named account under Admin Users and use that.' }, 400);
  }
  const { data: admin } = await supabaseAdmin.from('admin_users').select('id, email, totp_secret, totp_enabled').eq('id', s.adminId).maybeSingle();
  if (!admin) return json({ error: 'Account not found' }, 404);
  const code = String(b.code ?? '').replace(/\s/g, '');

  if (b.action === 'setup') {
    if (admin.totp_enabled) return json({ error: 'Two-step sign-in is already on. Turn it off first to set up a new phone.' }, 409);
    const secret = await generateTotpSecret();
    await supabaseAdmin.from('admin_users').update({ totp_secret: secret, totp_enabled: false }).eq('id', admin.id);
    const uri = await getTotpUri(secret, admin.email);
    return json({ secret, qr: await generateQrCodeDataUrl(uri) });
  }
  if (b.action === 'enable') {
    if (!admin.totp_secret) return json({ error: 'Start the setup first.' }, 400);
    if (!(await verifyTotpToken(String(admin.totp_secret), code))) return json({ error: 'That code is not correct. Try the newest code in your app.' }, 400);
    await supabaseAdmin.from('admin_users').update({ totp_enabled: true }).eq('id', admin.id);
    await audit('2fa_enabled', 'admin_users', admin.id, admin.email);
    return json({ success: true, enabled: true });
  }
  if (b.action === 'disable') {
    if (!admin.totp_enabled || !admin.totp_secret) return json({ success: true, enabled: false });
    if (!(await verifyTotpToken(String(admin.totp_secret), code))) return json({ error: 'That code is not correct.' }, 400);
    await supabaseAdmin.from('admin_users').update({ totp_enabled: false, totp_secret: null }).eq('id', admin.id);
    await audit('2fa_disabled', 'admin_users', admin.id, admin.email);
    return json({ success: true, enabled: false });
  }
  return json({ error: 'Unknown action' }, 400);
}
