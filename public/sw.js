// Service Worker for 100% Standalone Offline LAGOH PWA
// Cache-First with Background Revalidation, Font Pre-caching, and Instant Offline Fallback

const CACHE_VERSION = 'v9-offline-pure';
const STATIC_CACHE = `lagoh-static-${CACHE_VERSION}`;
const ASSET_CACHE = `lagoh-assets-${CACHE_VERSION}`;

// Complete precache asset inventory for instant offline availability
const APP_ICONS = [
  'alrajhi.svg', 'amazon.png', 'apple.png', 'binance.svg', 'chatgpt.png',
  'claude.svg', 'discord.png', 'facebook.png', 'github.png', 'gmail.png',
  'google.png', 'instagram.png', 'linkedin.png', 'microsoft.png', 'netflix.png',
  'noon.svg', 'openai.png', 'paypal.png', 'pinterest.png', 'reddit.png',
  'snapchat.png', 'soundcloud.svg', 'spotify.png', 'stcpay.svg', 'steam.png',
  'teams.png', 'telegram.png', 'tiktok.png', 'twitch.png', 'twitter.png',
  'uber.svg', 'urpay.svg', 'whatsapp.png', 'x.svg', 'x_twitter.png',
  'youtube.png', 'zoom.png'
].map((icon) => `/icons/apps/${icon}`);

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/icone.png',
  '/apple-emoji.png',
  '/screenshots/mobile-preview.svg',
  '/screenshots/desktop-preview.svg',
  ...APP_ICONS,
];

// Install: Precache all essential local resources and skip waiting
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(async (cache) => {
        // Cache individual items safely so a single missing asset does not abort the whole install
        await Promise.allSettled(
          PRECACHE_ASSETS.map(async (url) => {
            try {
              const res = await fetch(url, { cache: 'no-cache' });
              if (res && res.status === 200) {
                await cache.put(url, res);
              }
            } catch (err) {
              console.warn('[SW] Precache skipped for:', url, err);
            }
          })
        );
      })
      .catch((err) => {
        console.warn('[SW] Precache error:', err);
      })
  );
});

// Activate: Clean up all outdated caches and claim clients immediately
self.addEventListener('activate', (event) => {
  const currentCaches = [STATIC_CACHE, ASSET_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (!currentCaches.includes(name)) {
              return caches.delete(name);
            }
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Listen for direct SKIP_WAITING signal from clients
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch: 100% Offline-First routing strategy
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Only handle HTTP/HTTPS GET requests
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Ignore non-http schemes and Vite dev internal HMR routes
  if (!url.protocol.startsWith('http')) return;
  if (
    url.pathname.includes('/@vite') ||
    url.pathname.includes('/@fs') ||
    url.pathname.includes('/@react-refresh') ||
    url.search.includes('import') ||
    url.pathname.endsWith('.hot-update.json')
  ) {
    return;
  }

  // 1. Navigation (HTML Pages): Cache-First with Network Background Update & Absolute Offline Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        // Try matched cache or fallback to cached /index.html
        const cachedPage =
          (await caches.match(request)) ||
          (await caches.match('/index.html')) ||
          (await caches.match('/'));

        // Background update attempt if online
        const fetchPromise = fetch(request)
          .then(async (networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              const cache = await caches.open(STATIC_CACHE);
              cache.put(request, networkResponse.clone());
              cache.put('/index.html', networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => null);

        // If we have a cached page, serve it instantly without waiting for network
        if (cachedPage) {
          event.waitUntil(fetchPromise);
          return cachedPage;
        }

        // If not in cache, wait for network or fallback
        const networkResponse = await fetchPromise;
        if (networkResponse) return networkResponse;

        // Ultimate fallback
        const indexFallback = await caches.match('/index.html');
        return (
          indexFallback ||
          new Response(
            '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"/><title>LAGOH</title></head><body style="background:#070b16;color:#fff;font-family:sans-serif;text-align:center;padding:50px;"><h2>LAGOH</h2><p>التطبيق يعمل محلياً 100%</p></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          )
        );
      })()
    );
    return;
  }

  // 2. Static Scripts, Styles, Fonts (.woff2, .woff, .ttf, .otf), Images & JSON: Cache-First
  event.respondWith(
    (async () => {
      const cachedResponse = await caches.match(request);

      // Perform background network revalidation
      const networkFetch = fetch(request)
        .then(async (networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const cache = await caches.open(ASSET_CACHE);
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(() => null);

      if (cachedResponse) {
        event.waitUntil(networkFetch);
        return cachedResponse;
      }

      // If not cached, fetch from network
      const networkResponse = await networkFetch;
      if (networkResponse) {
        return networkResponse;
      }

      // Image fallback
      if (
        request.destination === 'image' ||
        /\.(png|jpg|jpeg|svg|webp|ico|gif)$/i.test(url.pathname)
      ) {
        const faviconFallback = await caches.match('/favicon.svg');
        if (faviconFallback) return faviconFallback;
      }

      return new Response('', { status: 408, statusText: 'Offline Asset Unavailable' });
    })()
  );
});
