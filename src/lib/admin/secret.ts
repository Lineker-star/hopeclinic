const DEV_FALLBACK_SECRET = 'hope-clinic-dev-only-secret-change-me-in-production';

/**
 * Single source of truth for the admin JWT signing secret.
 * Every place that signs or verifies a session uses this (login, /me, proxy,
 * API guards).
 *
 * Order of preference:
 *  1. ADMIN_JWT_SECRET (recommended)
 *  2. derived from SUPABASE_SERVICE_ROLE_KEY — already a server-only secret, so
 *     sessions stay unforgeable even if ADMIN_JWT_SECRET was never configured
 *  3. development only: a fixed fallback. In production with neither variable,
 *     a random per-process secret is used so nobody can forge sessions with the
 *     (public) fallback string — sessions then simply don't survive restarts.
 */
let processSecret: Uint8Array | null = null;

export function getJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.length >= 16) return new TextEncoder().encode(secret);

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey && serviceKey.length >= 16) return new TextEncoder().encode(`hope-clinic-admin-session:${serviceKey}`);

  if (process.env.NODE_ENV !== 'production') return new TextEncoder().encode(DEV_FALLBACK_SECRET);

  if (!processSecret) {
    console.warn('[auth] Neither ADMIN_JWT_SECRET nor SUPABASE_SERVICE_ROLE_KEY is set — using a random per-instance secret.');
    processSecret = crypto.getRandomValues(new Uint8Array(48));
  }
  return processSecret;
}

/** True when sessions are signed with a stable, private secret. */
export function isJwtSecretConfigured(): boolean {
  return (process.env.ADMIN_JWT_SECRET ?? '').length >= 16 || (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').length >= 16;
}
