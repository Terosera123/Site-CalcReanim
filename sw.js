/* Service worker: makes the entire calculator available offline. */
const CACHE = 'shkala-kom-glazgo-v33';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css?v=31',
  './js/i18n-data.js',
  './js/i18n-en.js',
  './js/i18n-de.js',
  './js/i18n-fr.js',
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
  './js/history-pdf.js',
  './js/examples.js',
  './js/app.js?v=31',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png',
  './assets/favicon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS))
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

  // Navigations stay network-first so a fresh index.html picks up a new cache
  // version; versioned static assets are served from the precache immediately.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put('./index.html', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then(cached => cached || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
      }
      return response;
    }))
  );
});

self.addEventListener('message', event => { if (event.data && event.data.type === 'APPLY_UPDATE') self.skipWaiting(); });
