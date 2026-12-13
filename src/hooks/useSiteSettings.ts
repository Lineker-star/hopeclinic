'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  DEFAULT_SITE_INFO, DEFAULT_CAMPAIGN, DEFAULT_ABOUT, DEFAULT_PAYMENTS, DEFAULT_ANDROID_APP,
  type SiteInfo, type CampaignConfig, type AboutContent, type PublicSettingKey, type PaymentsConfig, type AndroidAppConfig,
} from '@/lib/site-settings';

type SettingsMap = Partial<Record<PublicSettingKey, unknown>>;

// One shared request per page load, however many components ask.
let cache: Promise<SettingsMap> | null = null;
const listeners = new Set<(m: SettingsMap) => void>();
const ALL_KEYS = 'site_info,campaign_popup,home_page,home_hero,home_hero_images,home_stats,home_about_page,payments,android_app';

function load(force = false): Promise<SettingsMap> {
  if (!cache || force) {
    // After a change, skip the copy kept for a few seconds by the CDN
    cache = fetch(`/api/settings?keys=${ALL_KEYS}${force ? `&v=${Math.floor(Date.now() / 3000)}` : ''}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    cache.then(m => listeners.forEach(l => l(m)));
  }
  return cache;
}

let realtimeStarted = false;
function startRealtime() {
  if (realtimeStarted || typeof window === 'undefined') return;
  realtimeStarted = true;
  const sb = createClient();
  if (!sb) return;
  try {
    sb.channel('rt_site_settings_shared')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => load(true))
      .subscribe();
  } catch { /* ignore */ }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(true); });
  window.addEventListener('hc-refresh', () => load(true));
}

export function useSettingsMap() {
  const [map, setMap] = useState<SettingsMap>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const l = (m: SettingsMap) => { if (alive) { setMap(m); setReady(true); } };
    listeners.add(l);
    load().then(l);
    startRealtime();
    return () => { alive = false; listeners.delete(l); };
  }, []);
  return { map, ready };
}

function merge<T extends object>(defaults: T, value: unknown): T {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const out = { ...defaults } as Record<string, unknown>;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== null && v !== undefined && v !== '') out[k] = v;
  }
  return out as T;
}

export function useSiteInfo(): SiteInfo {
  const { map } = useSettingsMap();
  return merge(DEFAULT_SITE_INFO, map.site_info);
}

export function useCampaign(): { campaign: CampaignConfig; ready: boolean } {
  const { map, ready } = useSettingsMap();
  return { campaign: merge(DEFAULT_CAMPAIGN, map.campaign_popup), ready };
}

export function useAboutContent(): AboutContent {
  const { map } = useSettingsMap();
  return merge(DEFAULT_ABOUT, map.home_about_page);
}

export function usePayments(): PaymentsConfig {
  const { map } = useSettingsMap();
  return merge(DEFAULT_PAYMENTS, map.payments);
}

/** Google Play listing link (empty until published). */
export function useAndroidApp(): AndroidAppConfig {
  const { map } = useSettingsMap();
  const v = map.android_app as Partial<AndroidAppConfig> | undefined;
  return { play_url: typeof v?.play_url === 'string' ? v.play_url : DEFAULT_ANDROID_APP.play_url, sha256: Array.isArray(v?.sha256) ? v.sha256 : [] };
}
