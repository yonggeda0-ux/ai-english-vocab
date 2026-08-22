// Service Worker for AI英语词卡 - Network-first strategy (dev-friendly)
// Caches serve as offline fallback only. Always try network first so dev edits
// show up on next page load.
const CACHE_NAME = 'ai-english-cards-v12';

// Resources to pre-cache on install
const PRE_CACHE_URLS = [
  './ai-english-cards.html',
  './pronunciations.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './lib/vendor/lucide.js',
  './vocab-data.js',
  './lib/storage.js',
  './lib/minimax.js',
  './lib/streak.js',
  './lib/contexts.js',
  './lib/mining.js',
  './lib/settings.js',
  './lib/concept.js'
];

// Install: pre-cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Pre-caching static assets');
      return cache.addAll(PRE_CACHE_URLS);
    })
  );
  // Activate immediately, don't wait for old SW to close
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  // Take control of all clients immediately
  self.clients.claim();
});

// Fetch: network-first strategy (dev-friendly).
// Try the network first so fresh edits show up immediately. If network fails
// (offline / flaky), fall back to the cache so the app still loads.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache API requests — always network pass-through. This includes
  // both third-party endpoints and our own /api/* TTS proxy. Caching MP3
  // responses or stale health probes would mislead the UI (e.g. "后端
  // 不可达" stuck on screen after the server comes back up).
  if (
    url.pathname.indexOf('/api/') === 0 ||
    url.hostname === 'api.minimaxi.com' ||
    url.hostname === 'api.mymemory.translated.net'
  ) {
    return;
  }

  // Only handle same-origin requests and known resource extensions.
  const isCacheable =
    url.origin === self.location.origin &&
    (url.pathname.endsWith('.html') ||
     url.pathname.endsWith('.js') ||
     url.pathname.endsWith('.json') ||
     url.pathname.endsWith('.css') ||
     url.pathname.endsWith('.svg') ||
     url.pathname.endsWith('.png') ||
     url.pathname.endsWith('.ico') ||
     url.pathname === '/' ||
     url.pathname.endsWith('/ai-english-cards.html') ||
     url.pathname.endsWith('/pronunciations.js') ||
     url.pathname.endsWith('/manifest.json') ||
     url.pathname.includes('/js/'));

  if (!isCacheable) {
    // External APIs / unknown schemes — just pass through.
    return;
  }

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        // Only cache valid basic responses (skip opaque / errored).
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Network failed — try the cache as offline fallback.
        return caches.match(request).then((cachedResponse) => {
          if (cachedResponse) {
            console.log('[SW] Network failed, serving from cache:', request.url);
            return cachedResponse;
          }
          // Nothing in cache either — give up.
          console.log('[SW] Network failed, no cache match:', request.url);
          return new Response('', { status: 504, statusText: 'Offline (no cache)' });
        });
      })
  );
});