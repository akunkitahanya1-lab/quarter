/* Quarter Game Station - Service Worker v2 (Anti-Stale Shell + Cache-First Game Assets) */
const SW_VERSION = 'qgs-v2';
const CORE_FILES = ['/index.html', '/intro.js', '/frame-launcher.js', '/offline-manager.js', '/game-manifest.js', '/catalog.js'];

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
  if (url.pathname.endsWith('/sw.js')) return;

  // File inti & halaman utama selalu ambil terbaru dari server agar bug fix langsung aktif
  const isCore = url.pathname === '/' || CORE_FILES.some((f) => url.pathname.endsWith(f));
  if (isCore) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Aset game yang sudah diunduh dilayani dari cache lokal untuk performa cepat tanpa lag
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      return await fetch(req);
    } catch (_) {
      return new Response('Offline: file belum diunduh.', { status: 503 });
    }
  })());
});
