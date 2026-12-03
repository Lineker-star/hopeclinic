const DEV_FALLBACK_SECRET = 'hope-clinic-dev-only-secret-change-me-in-production';

/**
 * Single source of truth for the admin JWT signing secret.
 * Every place that signs or verifies a session uses this (login, /me, proxy,
 * API guards). Previously each file had its own fallback string, so sessions
 * signed in one place could fail verification in another.
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.length >= 16) return new TextEncoder().encode(secret);
  if (process.env.NODE_ENV === 'production') {
    console.warn('[auth] ADMIN_JWT_SECRET is missing or too short — using an insecure fallback. Set it in your hosting env vars.');
  }
  return new TextEncoder().encode(DEV_FALLBACK_SECRET);
}
