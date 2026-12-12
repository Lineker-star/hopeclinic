/* Hope Clinic Koumé — service worker for the installable app.
 * - Push notifications (appointment updates, reminders, clinic news, staff alerts)
 * - Page loads: network first (4 s), then the last saved copy, then /offline.html
 * - Build assets (/_next/static) and icons: cache first; images: stale-while-revalidate
 * - Never caches the admin area, the API or the feedback page.
 * Updates apply themselves: a new worker activates at once and open apps reload at a
 * safe moment (see UpdateToast), so installed apps never need to be reinstalled. */
const VERSION = 'hck-v5';
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const IMAGES = `${VERSION}-images`;
const OFFLINE = '/offline.html';
const PRECACHE = [OFFLINE, '/icons/icon-192.png', '/icons/badge-96.png', '/', '/booking', '/my-appointments', '/more'];
const MAX_PAGES = 40;
const MAX_IMAGES = 80;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PAGES);
    // Each page on its own, so one failure does not block the install
    await Promise.all(PRECACHE.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    // Activate at once, first install and updates alike (no "Update" tap needed)
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

const privatePath = p => /^\/(admin-hck-2025|api)(\/|$)/.test(p) || /(^|\/)feedback(\/|$)/.test(p);

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

const timeout = (ms, p) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || privatePath(url.pathname)) return;

  // Page loads
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(PAGES);
      const key = url.pathname;
      try {
        const preload = event.preloadResponse ? await event.preloadResponse : null;
        const res = preload || await timeout(4000, fetch(req));
        if (res.ok && (res.type === 'basic' || res.type === 'default')) {
          cache.put(key, res.clone()).then(() => trim(PAGES, MAX_PAGES)).catch(() => {});
        }
        return res;
      } catch {
        // Slow or offline: last saved copy of this page, else the offline page.
        const hit = await cache.match(key);
        if (hit) {
          // Keep trying the network in the background so the next visit is fresh
          event.waitUntil(fetch(req).then(r => (r.ok ? cache.put(key, r) : null)).catch(() => {}));
          return hit;
        }
        try { return await fetch(req); } catch { return (await cache.match(OFFLINE)) || Response.error(); }
      }
    })());
    return;
  }

  // Build assets are content-hashed: cache first
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }

  // Images: show the saved copy at once, refresh in the background
  if (req.destination === 'image' || url.pathname.startsWith('/images/') || url.pathname.startsWith('/_next/image')) {
    event.respondWith((async () => {
      const cache = await caches.open(IMAGES);
      const hit = await cache.match(req);
      const net = fetch(req).then(res => {
        if (res.ok) cache.put(req, res.clone()).then(() => trim(IMAGES, MAX_IMAGES)).catch(() => {});
        return res;
      }).catch(() => hit);
      return hit || net;
    })());
  }
});

/* ── Push notifications ── */
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = { body: event.data ? event.data.text() : '' }; }
  const title = d.title || 'Hope Clinic Koumé';
  event.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: d.body || '',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: d.tag || undefined,
      renotify: Boolean(d.tag),
      lang: d.lang || 'en',
      vibrate: [80, 40, 80],
      timestamp: Date.now(),
      data: { url: d.url || '/' },
    });
    // Tell open windows (they refresh "My appointments") and mark the app icon
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    wins.forEach(w => w.postMessage({ type: 'push', payload: d }));
    if (self.navigator && self.navigator.setAppBadge) self.navigator.setAppBadge().catch(() => {});
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin && 'focus' in w) {
        await w.focus();
        if ('navigate' in w) await w.navigate(target).catch(() => {});
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});

// The browser rotated this device's push keys: subscribe again and move the links
self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil((async () => {
    try {
      const { publicKey } = await fetch('/api/push/key').then(r => r.json());
      const pad = '='.repeat((4 - (publicKey.length % 4)) % 4);
      const raw = atob((publicKey + pad).replace(/-/g, '+').replace(/_/g, '/'));
      const key = Uint8Array.from(raw, c => c.charCodeAt(0));
      const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await fetch('/api/push/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), oldEndpoint: event.oldSubscription && event.oldSubscription.endpoint }),
      });
    } catch { /* the app re-subscribes on next open */ }
  })());
});
