/* Quarter Game Station - Service Worker untuk memuat game dari cache lokal tanpa lag */
const STATIC_CACHE = 'qgs-shell-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Jangan intercept service worker sendiri atau halaman HTML utama agar pembaruan tetap masuk
  if (url.pathname.endsWith('/sw.js')) return;

  event.respondWith((async () => {
    // Cek semua cache game (qgs-game-*) terlebih dahulu untuk akses instan tanpa lag
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;

    try {
      const resp = await fetch(req);
      return resp;
    } catch (err) {
      return cached || new Response('Offline: file belum diunduh.', { status: 503 });
    }
  })());
});
