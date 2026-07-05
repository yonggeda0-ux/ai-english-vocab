// Service Worker for AI英语词卡 - Cache-first strategy
const CACHE_NAME = 'ai-english-cards-v7';

// Resources to pre-cache on install
const PRE_CACHE_URLS = [
  './ai-english-cards.html',
  './pronunciations.js',
  './manifest.json',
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

// Fetch: cache-first strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache API requests - always network pass-through
  if (url.hostname === 'api.minimaxi.com' || url.hostname === 'api.mymemory.translated.net') {
    return;
  }

  // Only cache same-origin requests and our specific resources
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
    // For external APIs (like MyMemory translation), just pass through
    return;
  }

  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        // Return cached response immediately
        return cachedResponse;
      }

      // Not in cache: fetch from network and cache the response
      return fetch(request).then((networkResponse) => {
        // Only cache valid responses
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        // Clone the response (it can only be consumed once)
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Network failed and not in cache — could return an offline fallback here
        console.log('[SW] Fetch failed, no cache match:', request.url);
      });
    })
  );
});
