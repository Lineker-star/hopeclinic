/** Shape check for a browser PushSubscription sent by the app. */
export interface SubscriptionInput { endpoint: string; keys: { p256dh: string; auth: string } }

export function parseSubscription(raw: unknown): SubscriptionInput | null {
  const s = raw as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\/[^\s]{10,800}$/.test(s.endpoint)) return null;
  const p = s.keys?.p256dh, a = s.keys?.auth;
  if (typeof p !== 'string' || typeof a !== 'string' || !/^[A-Za-z0-9_\-=+/]{40,200}$/.test(p) || !/^[A-Za-z0-9_\-=+/]{10,60}$/.test(a)) return null;
  return { endpoint: s.endpoint, keys: { p256dh: p, auth: a } };
}

export const cleanTopics = (t: unknown): string[] => {
  const list = Array.isArray(t) ? t.filter((x): x is string => x === 'updates' || x === 'news') : ['updates', 'news'];
  return [...new Set(list)];
};
