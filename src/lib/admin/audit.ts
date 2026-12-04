import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase';
import { getAdminSession, type AdminSession } from './auth';

/**
 * Records an admin action in admin_audit (best effort; never throws).
 * Pass `who` when there is no session cookie yet (e.g. at sign-in).
 */
export async function audit(
  action: string,
  entity: string | null,
  entityId: string | null,
  summary: string | null,
  who?: Pick<AdminSession, 'adminId' | 'email'> | null,
) {
  try {
    const session = who ?? await getAdminSession();
    let ip: string | null = null;
    try { ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? null; } catch { /* outside a request */ }
    await supabaseAdmin.from('admin_audit').insert({
      admin_id: session?.adminId ?? null,
      admin_email: session?.email ?? null,
      action, entity, entity_id: entityId, summary: summary?.slice(0, 500) ?? null, ip,
    });
  } catch { /* logging must never break the action */ }
}

/** Short human summary of which fields changed. */
export function describeChange(body: Record<string, unknown>) {
  const keys = Object.keys(body ?? {}).filter(k => !['id', 'created_at', 'updated_at'].includes(k));
  if ('status' in (body ?? {})) return `status → ${String(body.status)}${keys.length > 1 ? ` (+${keys.length - 1} field${keys.length > 2 ? 's' : ''})` : ''}`;
  return keys.length ? `fields: ${keys.slice(0, 8).join(', ')}${keys.length > 8 ? '…' : ''}` : null;
}
