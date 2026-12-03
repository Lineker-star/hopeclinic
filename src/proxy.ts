import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { jwtVerify } from 'jose';
import { routing } from '@/i18n/routing';
import { getJwtSecret } from '@/lib/admin/secret';

/**
 * Next.js 16 "proxy" (formerly middleware). Only one file is allowed, at the
 * same level as `app/`. Previously there were two middleware files: the root
 * one (with admin protection) was silently ignored because the app lives in
 * `src/`, so the admin dashboard was only protected client-side.
 */
const intl = createIntlMiddleware(routing);

const ADMIN_BASE = '/admin-hck-2025';
const PUBLIC_ADMIN_PATHS = new Set([ADMIN_BASE, `${ADMIN_BASE}/verify-otp`]);

async function hasValidSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get('admin_session')?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, getJwtSecret());
    return true;
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === ADMIN_BASE || pathname.startsWith(`${ADMIN_BASE}/`)) {
    const normalized = pathname.replace(/\/$/, '') || '/';
    if (PUBLIC_ADMIN_PATHS.has(normalized)) {
      // Already signed in? Skip the login screen.
      if (normalized === ADMIN_BASE && (await hasValidSession(req))) {
        return NextResponse.redirect(new URL(`${ADMIN_BASE}/dashboard`, req.url));
      }
      return NextResponse.next();
    }
    if (!(await hasValidSession(req))) {
      const url = new URL(ADMIN_BASE, req.url);
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  return intl(req);
}

export const config = {
  matcher: [
    // Admin panel (auth-protected)
    '/admin-hck-2025/:path*',
    // Everything else except API routes, Next internals and static files (i18n)
    '/((?!api|_next|_vercel|admin-hck-2025|.*\\..*).*)',
  ],
};
