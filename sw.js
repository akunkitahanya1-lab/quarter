/* Quarter Game Station - Service Worker v4 (Auto-Clear Stale Cache + Always Fresh UI) */
const SW_VERSION = 'qgs-v4';
const CACHE_PREFIX = 'qgs-v4-';
const CORE_FILES = ['/index.html', '/intro.js', '/frame-launcher.js', '/offline-manager.js', '/game-manifest.js', '/catalog.js'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith('qgs-') && !k.startsWith(CACHE_PREFIX))
        .map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const isCore = url.pathname === '/' || CORE_FILES.some((f) => url.pathname.endsWith(f));
  const isUpgradedApp = url.pathname.includes('/island-racing/') || url.pathname.includes('/quarter-controller/');

  // File inti, Island Racing, & Quarter Controller selalu prioritaskan versi terbaru dari server
  // agar upgrade tampilan & bug fix langsung aktif tanpa tertahan cache lama.
  if (isCore || isUpgradedApp) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(async (res) => {
          if (res && res.ok && isUpgradedApp) {
            try {
              const cache = await caches.open(CACHE_PREFIX + 'game-island-racing');
              cache.put(req, res.clone());
            } catch (_) {}
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }

  // Aset game lain yang sudah diunduh dilayani dari cache lokal untuk performa cepat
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
