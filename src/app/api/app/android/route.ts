export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { DEFAULT_APK_URL } from '@/lib/site-settings';

/**
 * "Download for Android": sends the visitor to the signed .apk.
 * Order: the link set in Admin → Notifications & app (apk_url), else the latest CI build
 * published to the GitHub release "android-latest". If neither exists yet, the /app page
 * (install from the browser) is shown instead, so the button never leads to an error.
 */
let cache: { at: number; ok: boolean } | null = null;

async function releaseExists(): Promise<boolean> {
  if (cache && Date.now() - cache.at < 10 * 60_000) return cache.ok;
  let ok = false;
  try {
    const r = await fetch(DEFAULT_APK_URL, { method: 'HEAD', redirect: 'manual', cache: 'no-store' });
    ok = r.status === 302 || r.status === 301 || r.status === 200;
  } catch { ok = false; }
  cache = { at: Date.now(), ok };
  return ok;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  let custom = '';
  if (isAdminDbConfigured()) {
    try {
      const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'android_app').maybeSingle();
      const v = (data?.value as { apk_url?: unknown } | null)?.apk_url;
      if (typeof v === 'string' && /^https:\/\//.test(v)) custom = v;
    } catch { /* fall back to the release */ }
  }
  const target = custom || ((await releaseExists()) ? DEFAULT_APK_URL : '');
  if (url.searchParams.has('check')) {
    return NextResponse.json({ available: Boolean(target) }, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
  }
  const lang = url.searchParams.get('lang') === 'fr' ? '/fr' : '';
  return NextResponse.redirect(target || new URL(`${lang}/app`, url.origin), 302);
}
