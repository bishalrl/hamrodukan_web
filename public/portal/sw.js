const CACHE_VERSION = 'hamro-dukan-v2';
const APP_SHELL = [
  './',
  './index.html',
  './owner.html',
  './store.html',
  './create-shop.html',
  './privacy.html',
  './offline.html',
  './manifest.json',
  './css/base.css',
  './css/landing.css',
  './css/store.css',
  './css/owner.css',
  './css/pwa.css',
  './js/catalog-data.js',
  './js/owner-config.js',
  './js/owner-store.js',
  './js/owner-views.js',
  './js/owner-app.js',
  './js/store.js',
  './js/builder.js',
  './js/pwa.js',
  './assets/app_icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations so updates roll out immediately
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./offline.html')))
    );
    return;
  }

  // Stale-while-revalidate for assets, CSS, JS, and loose-item PNG images
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
