import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { getJwtSecret } from './secret';

export { getJwtSecret };

export const SESSION_COOKIE = 'admin_session';
export const SESSION_MAX_AGE = 8 * 60 * 60; // 8 hours

export interface AdminSession {
  adminId: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin';
  permissions: Record<string, boolean>;
}

export async function signAdminToken(payload: AdminSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_MAX_AGE,
    path: '/',
  };
}

/* ── Passwords ─────────────────────────────────────────────────────────── */

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.default.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash || !hash.startsWith('$2')) return false;
  try {
    const bcrypt = await import('bcryptjs');
    return await bcrypt.default.compare(password, hash);
  } catch {
    return false;
  }
}

/** Constant-time-ish string compare for the env bootstrap credentials. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Bootstrap super-admin defined in env vars (ADMIN_EMAIL / ADMIN_PASSWORD).
 * Lets the clinic sign in even before the database is (re)created.
 * Replaces the credentials that used to be hard-coded in the public repo.
 */
export function getBootstrapAdmin(): { email: string; password: string; name: string } | null {
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!email || password.length < 8) return null;
  return { email, password, name: process.env.ADMIN_NAME || 'Super Admin' };
}

/* ── Simple in-memory login rate limiter (best effort on serverless) ───── */

const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function isRateLimited(key: string): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now - rec.first > WINDOW_MS) return false;
  return rec.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string) {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now - rec.first > WINDOW_MS) attempts.set(key, { count: 1, first: now });
  else rec.count++;
}

export function clearAttempts(key: string) {
  attempts.delete(key);
}

/* ── TOTP helpers (kept for the optional 2FA setup route) ──────────────── */

export async function generateTotpSecret(): Promise<string> {
  const speakeasy = await import('speakeasy');
  return speakeasy.default.generateSecret({ length: 20 }).base32;
}

export async function verifyTotpToken(secret: string, token: string): Promise<boolean> {
  try {
    const speakeasy = await import('speakeasy');
    return speakeasy.default.totp.verify({ secret, encoding: 'base32', token: token.replace(/\s/g, ''), window: 1 });
  } catch {
    return false;
  }
}

export async function getTotpUri(secret: string, email: string): Promise<string> {
  return `otpauth://totp/HopeClinic:${encodeURIComponent(email)}?secret=${secret}&issuer=HopeClinic`;
}

export async function generateQrCodeDataUrl(uri: string): Promise<string> {
  const QRCode = await import('qrcode');
  return QRCode.default.toDataURL(uri, { width: 256, margin: 2 });
}

/* ── Two-step sign-in: short-lived "password OK, code pending" token ── */

export const TWO_FACTOR_COOKIE = 'admin_2fa_pending';
const TWO_FACTOR_MAX_AGE = 5 * 60;

export async function signPendingTwoFactor(adminId: string): Promise<string> {
  return new SignJWT({ adminId, purpose: '2fa' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${TWO_FACTOR_MAX_AGE}s`)
    .sign(getJwtSecret());
}

export async function verifyPendingTwoFactor(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload.purpose === '2fa' && typeof payload.adminId === 'string' ? payload.adminId : null;
  } catch {
    return null;
  }
}

export function pendingCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/', maxAge: TWO_FACTOR_MAX_AGE };
}
