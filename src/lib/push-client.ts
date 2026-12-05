'use client';
/** Browser helpers for web push (subscribe, follow an appointment, staff alerts). */

export type PushState = 'unsupported' | 'ios-needs-install' | 'denied' | 'off' | 'on';

const TOPICS_KEY = 'hc_push_topics';

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: window-controls-overlay)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
    // opened from the home-screen icon or the Google Play app (kept for the session)
    || sessionStorage.getItem('hc_app_launch') === '1';
}

export const isIos = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);

export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (existing) return existing;
  try { return await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }); } catch { return null; }
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await registration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return isIos() && !isStandalone() ? 'ios-needs-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return (await currentSubscription()) ? 'on' : 'off';
}

export function savedTopics(): string[] {
  try { const t = JSON.parse(localStorage.getItem(TOPICS_KEY) ?? 'null'); if (Array.isArray(t)) return t; } catch { /* ignore */ }
  return ['updates', 'news'];
}

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function subscribeDevice(): Promise<PushSubscription> {
  const reg = await registration();
  if (!reg) throw new Error('unsupported');
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  const { publicKey } = await fetch('/api/push/key').then(r => r.json());
  if (!publicKey) throw new Error('unavailable');
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
}

/** Ask permission (must run from a tap), subscribe, and save the device on the server. */
export async function enablePush(lang: string, topics = savedTopics()): Promise<PushState> {
  if (!pushSupported()) return pushState();
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  const sub = await subscribeDevice();
  localStorage.setItem(TOPICS_KEY, JSON.stringify(topics));
  const res = await fetch('/api/push/subscribe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON(), lang: lang === 'fr' ? 'fr' : 'en', topics }),
  });
  if (!res.ok) throw new Error('save failed');
  return 'on';
}

export async function updateTopics(lang: string, topics: string[]) {
  localStorage.setItem(TOPICS_KEY, JSON.stringify(topics));
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch('/api/push/subscribe', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON(), lang: lang === 'fr' ? 'fr' : 'en', topics }),
  });
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

/** Turn on notifications (if needed) and follow one appointment on this device. */
export async function followAppointment(lang: string, reference: string, email: string, follow = true): Promise<{ ok: boolean; state: PushState; error?: string }> {
  let state = await pushState();
  if (follow && state === 'off') state = await enablePush(lang);
  if (state !== 'on') return { ok: false, state };
  const sub = await currentSubscription();
  if (!sub) return { ok: false, state: 'off' };
  const res = await fetch('/api/push/link', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: sub.endpoint, reference, email, follow }),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, state } : { ok: false, state, error: data.error };
}

/** Admin: staff alerts (new bookings, cancellations) on this device. */
export async function enableStaffAlerts(): Promise<PushState> {
  if (!pushSupported()) return pushState();
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return perm === 'denied' ? 'denied' : 'off';
  const sub = await subscribeDevice();
  const res = await fetch('/api/admin/push/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
  if (!res.ok) throw new Error('save failed');
  return 'on';
}

export async function disableStaffAlerts() {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch('/api/admin/push/staff', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) });
}
