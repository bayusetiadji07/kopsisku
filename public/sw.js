// Only answers when the page itself cannot be fetched: the game always comes
// from the network, so a new release is never hidden behind an old copy.
// Chrome closes an Android app of this kind that shows it no page offline.
const CACHE = 'koperasi-juara-luring-v1';
const FILES = ['/luring.html', '/icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('/luring.html')));
  } else if (new URL(request.url).pathname === '/icons/icon-192.png') {
    e.respondWith(fetch(request).catch(() => caches.match('/icons/icon-192.png')));
  }
});
