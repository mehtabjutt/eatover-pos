/* ═══════════════════════════════════════════════════════════════
   EatOver Cafe POS – Service Worker
   Strategy:
     • App shell (HTML/CSS/JS) → Cache First (always offline)
     • API calls → Network First, fall back to cache
     • Images → Cache First with network update
   ═══════════════════════════════════════════════════════════════ */

const CACHE_NAME  = 'eatover-v2';
const API_CACHE   = 'eatover-api-v2';

// App shell files to cache on install
const SHELL_URLS = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.chunk.css',
  '/manifest.json',
  '/icon-192.svg',
  '/icon-512.svg',
];

// ── Install: cache the app shell ─────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Add what we can; don't fail install if some assets are missing
      return Promise.allSettled(
        SHELL_URLS.map(url => cache.add(url).catch(() => {}))
      );
    })
  );
  self.skipWaiting();
});

// ── Activate: clean old caches ────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME && k !== API_CACHE).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch ─────────────────────────────────────────────────────────
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // Skip non-GET and cross-origin except our ngrok tunnel
  if (event.request.method !== 'GET') return;
  if (url.origin !== location.origin && !url.hostname.includes('ngrok')) return;

  // API calls → Network First
  if (url.pathname.startsWith('/RestuarantBilling/apis/')) {
    event.respondWith(networkFirstApi(event.request));
    return;
  }

  // App shell → Cache First
  event.respondWith(cacheFirstShell(event.request));
});

async function networkFirstApi(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      // Cache successful API responses for offline fallback
      const cache = await caches.open(API_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (_) {
    // Offline — return cached API response if available
    const cached = await caches.match(request);
    if (cached) return cached;
    // Return empty JSON arrays for list endpoints so app doesn't crash offline
    return new Response('[]', {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function cacheFirstShell(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch (_) {
    // Return root index.html for navigation requests (SPA fallback)
    if (request.mode === 'navigate') {
      return caches.match('/');
    }
    return new Response('Offline', { status: 503 });
  }
}

// ── Background sync for offline orders ───────────────────────────
// When offline orders are queued, sync them when connection returns
self.addEventListener('sync', event => {
  if (event.tag === 'sync-orders') {
    event.waitUntil(syncOfflineOrders());
  }
});

async function syncOfflineOrders() {
  // Offline orders stored in IndexedDB by the app
  // This function is called by the browser automatically when back online
  const clients = await self.clients.matchAll();
  clients.forEach(client => {
    client.postMessage({ type: 'SYNC_ORDERS' });
  });
}
