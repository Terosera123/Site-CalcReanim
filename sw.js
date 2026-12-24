/* Service worker: makes the entire calculator available offline. */
const CACHE = 'shkala-kom-glazgo-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/i18n-data.js',
  './js/icons.js',
  './js/meta.js',
  './js/core.js',
  './js/search.js',
  './js/store.js',
  './js/scale-data-a.js',
  './js/scale-data-b.js',
  './js/scale-data-c.js',
  './js/scale-data-d.js',
  './js/scale-manual-a.js',
  './js/scale-manual-b.js',
  './js/scale-manual-c.js',
  './js/web-policies.js',
  './js/app.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          const key = request.mode === 'navigate' ? './index.html' : request;
          caches.open(CACHE).then(cache => cache.put(key, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request).then(cached => {
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('./index.html').then(r => r || caches.match('./'));
        }
        return Response.error();
      }))
  );
});
