const CACHE_NAME = 'omar-portfolio-pwa-v8';
const APP_SHELL = [
  '/manifest.webmanifest',
  '/pwa-register.js',
  '/service-worker.js',
  '/',
  '/about/',
  '/projects/',
  '/notes/',
  '/contact/',
  '/more/',
  '/404.html',
  '/style.css',
  '/script.js',
  '/guide.js',
  '/i18n/core.js',
  '/i18n/en.js',
  '/i18n/ar.js',
  '/i18n/fr.js',
  '/i18n/de.js',
  '/i18n/es.js',
  '/i18n/it.js',
  '/i18n/tr.js',
  '/i18n/zh.js',
  '/i18n/more.js',
  '/i18n/update-dec.js',
  '/i18n/case-more.js',
  '/assets/ot-mark.png',
  '/assets/favicon.png',
  '/assets/favicon-32.png',
  '/assets/icon-180.png',
  '/assets/pwa-180.png',
  '/assets/pwa-192.png',
  '/assets/pwa-512.png',
  '/assets/pwa-512-maskable.png',
  '/assets/og-cover.png',
  '/assets/omar-photo-cutout.png',
  '/assets/4458b498-f843-4ae6-ad00-b07b93acf466.jpg',
  '/assets/vb.png',
  '/assets/vb.webp',
  '/assets/WhatsApp%20Image%202026-08-14%20at%209.05.34%20PM.jpeg',
  '/assets/Omar-Tarek-CV-ATS.pdf'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('omar-portfolio-pwa-') && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.url.startsWith('chrome-extension:')) return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-store' });
      if (response && (response.status === 200 || response.type === 'opaque')) {
        const cache = await caches.open(CACHE_NAME);
        try {
          await cache.put(request, response.clone());
        } catch (error) {
          // A caching failure must never replace a fresh network response.
        }
      }
      return response;
    } catch (error) {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;

      if (request.mode === 'navigate') {
        const requestedUrl = new URL(request.url);
        const cleanRequest = new Request(requestedUrl.origin + requestedUrl.pathname);
        const pathMatch = await cache.match(cleanRequest);
        if (pathMatch) return pathMatch;
        const home = await cache.match('/');
        if (home) return home;
      }

      return new Response('Offline and this page has not been cached yet.', {
        status: 503,
        statusText: 'Offline',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
