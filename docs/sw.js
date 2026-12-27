const CACHE_NAME = 'exame-consciencia-v17-1649055c';
const STATIC_ASSETS = [
  './',
  'index.html',
  'fonts.css',
  'manifest.webmanifest',
  'favicon.ico',
  'apple-touch-icon.png',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/carlo-acutis.png',
  'fonts/cinzel-normal-latin-ext.woff2',
  'fonts/cinzel-normal-latin.woff2',
  'fonts/eb-garamond-italic-latin-ext.woff2',
  'fonts/eb-garamond-italic-latin.woff2',
  'fonts/eb-garamond-normal-latin-ext.woff2',
  'fonts/eb-garamond-normal-latin.woff2',
  'fonts/plus-jakarta-sans-normal-latin-ext.woff2',
  'fonts/plus-jakarta-sans-normal-latin.woff2'
];

// Pre-cache static shell + self-hosted fonts on install
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Clean up old caches on activate
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// Cache-First with background revalidation (Stale-While-Revalidate) for instant offline open
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      const matchReq = event.request.mode === 'navigate' ? 'index.html' : event.request;
      return cache.match(matchReq, { ignoreSearch: true }).then((cachedResponse) => {
        const networkPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            cache.put(matchReq, networkResponse.clone());
          }
          return networkResponse;
        }).catch(() => cachedResponse || new Response('', { status: 504, statusText: 'Offline' }));

        return cachedResponse || networkPromise;
      });
    })
  );
});
