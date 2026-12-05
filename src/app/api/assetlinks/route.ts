export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { supabaseAdmin, isAdminDbConfigured } from '@/lib/supabase';
import { ANDROID_PACKAGE, ANDROID_UPLOAD_SHA256, normalizeFingerprint } from '@/lib/site-settings';

/**
 * Digital Asset Links, served at /.well-known/assetlinks.json (see next.config.ts).
 * Lets the Google Play app open this site full screen, without a browser bar.
 * Fingerprints: the upload key (built in) + any added in Admin → Notifications & app
 * (the Play "App signing key" certificate) + ANDROID_SHA256_CERT_FINGERPRINTS (optional).
 */
export async function GET() {
  const prints = new Set<string>([ANDROID_UPLOAD_SHA256]);
  for (const v of (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? '').split(',')) {
    const f = normalizeFingerprint(v);
    if (f) prints.add(f);
  }
  if (isAdminDbConfigured()) {
    try {
      const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'android_app').maybeSingle();
      const list = (data?.value as { sha256?: unknown } | null)?.sha256;
      if (Array.isArray(list)) for (const v of list) { const f = typeof v === 'string' ? normalizeFingerprint(v) : null; if (f) prints.add(f); }
    } catch { /* serve the built-in key */ }
  }
  const body = [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: [...prints] },
  }];
  return NextResponse.json(body, { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } });
}
