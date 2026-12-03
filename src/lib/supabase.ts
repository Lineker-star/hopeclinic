import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

export { createClient, isSupabaseConfigured } from './supabase/client';

let _admin: SupabaseClient | null = null;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Database not configured: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    this.name = 'DatabaseNotConfiguredError';
  }
}

/** True when the server-side (service role) Supabase env vars are present. */
export function isAdminDbConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  return url.startsWith('https://') && svc.length > 20;
}

function adminClient(): SupabaseClient {
  if (!_admin) {
    if (!isAdminDbConfigured()) throw new DatabaseNotConfiguredError();
    _admin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
  }
  return _admin;
}

/**
 * Service-role client — server-side only, bypasses RLS.
 * Created lazily on first use so builds and pages never crash when the
 * env vars are missing (the call throws DatabaseNotConfiguredError instead).
 */
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_, p) {
    const client = adminClient() as unknown as Record<string | symbol, unknown>;
    const value = client[p];
    return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(client) : value;
  },
});
