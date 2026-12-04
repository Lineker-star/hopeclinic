export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { getAdminSession } from '@/lib/admin/auth';
import { isJwtSecretConfigured } from '@/lib/admin/secret';
import { emailStatus } from '@/lib/email';

/** Health check used by the admin dashboard banner and uptime monitors. */
export async function GET() {
  const started = Date.now();
  let database: 'ok' | 'not_configured' | 'unreachable' | 'error' = 'not_configured';
  let detail: string | undefined;
  if (isAdminDbConfigured()) {
    try {
      const { error } = await supabaseAdmin.from('site_settings').select('key', { head: true, count: 'exact' });
      if (error) { database = 'error'; detail = error.message; }
      else database = 'ok';
    } catch (e) {
      database = 'unreachable';
      detail = e instanceof Error ? e.message : String(e);
    }
  }
  const admin = (await getAdminSession()) !== null;
  return NextResponse.json({
    status: database === 'ok' ? 'ok' : 'degraded',
    database,
    email: emailStatus(),
    ...(admin ? {
      detail,
      jwtSecretConfigured: isJwtSecretConfigured(),
      bootstrapAdminConfigured: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD),
    } : {}),
    latencyMs: Date.now() - started,
    time: new Date().toISOString(),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
