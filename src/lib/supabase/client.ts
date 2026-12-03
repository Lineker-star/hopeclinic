import { createClient as _createClient, type SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;
let _checked = false;

/** True when the public Supabase env vars look usable. */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  return url.startsWith('https://') && key.length > 20;
}

/**
 * Browser/anon Supabase client (singleton).
 * Returns `null` instead of throwing when Supabase is not configured, so the
 * site keeps working on its built-in content.
 */
export function createClient(): SupabaseClient | null {
  if (_checked) return _client;
  _checked = true;
  if (!isSupabaseConfigured()) return null;
  try {
    _client = _createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { realtime: { params: { eventsPerSecond: 5 } } },
    );
  } catch {
    _client = null;
  }
  return _client;
}
