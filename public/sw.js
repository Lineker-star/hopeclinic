/* Hope Clinic Koumé — offline support.
 * Page loads: network first; if the network fails, the last copy of that page, else /offline.html.
 * Never caches the admin area, the API or the feedback page. */
const CACHE = 'hck-v1';
const OFFLINE = '/offline.html';
const PRECACHE = [OFFLINE, '/icon.png'];
const MAX_PAGES = 30;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const privatePath = p => /^\/(admin-hck-2025|api)(\/|$)/.test(p) || /(^|\/)feedback(\/|$)/.test(p);

async function trim(cache) {
  const keys = await cache.keys();
  const pages = keys.filter(r => !PRECACHE.includes(new URL(r.url).pathname));
  for (let i = 0; i < pages.length - MAX_PAGES; i++) await cache.delete(pages[i]);
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.mode !== 'navigate') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || privatePath(url.pathname)) return;

  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const cache = await caches.open(CACHE);
        cache.put(url.pathname, res.clone()).then(() => trim(cache)).catch(() => {});
      }
      return res;
    } catch {
      const cache = await caches.open(CACHE);
      return (await cache.match(url.pathname)) || (await cache.match(OFFLINE)) || Response.error();
    }
  })());
});
