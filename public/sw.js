/* SALT-PRO service worker: cache shell resources and apply releases safely. */
const CACHE_PREFIX = 'salt-pro-cache-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const SHELL = ['/','/manifest.webmanifest'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL)).catch(()=>{}));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Network-first for navigations/API; static assets use cache-first with network fallback.
  if (req.mode === 'navigate' || new URL(req.url).pathname.startsWith('/api/')) {
    event.respondWith(fetch(req).catch(()=>caches.match(req).then(r=>r || caches.match('/'))));
    return;
  }
  event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
    if (res.ok && res.type === 'basic') caches.open(CACHE_NAME).then(cache=>cache.put(req,res.clone()));
    return res;
  })));
});
