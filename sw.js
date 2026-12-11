const cacheName = 'rheum-clinical-scores-v6.0-aosd-1';
const indexUrl = new URL('./index.html', self.registration.scope).href;
const assets = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']
  .map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('rheum-clinical-scores-v6.0-aosd-') && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const entry = url.href === self.registration.scope || url.href === indexUrl;
  if (request.mode === 'navigate' && entry) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(indexUrl, response.clone());
        return response;
      } catch {
        return (await cache.match(indexUrl)) || Response.error();
      }
    })());
  } else if (assets.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(request)) || fetch(request);
    })());
  }
});
