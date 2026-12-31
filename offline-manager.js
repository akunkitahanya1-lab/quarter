/* Quarter Game Station - Manajer Unduh & Cache Game Lokal */
(() => {
  'use strict';

  const STORAGE_KEY = 'qgs_downloaded_games_v1';
  const CACHE_PREFIX = 'qgs-v4-game-';

  function loadMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveMap(map) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function formatSize(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes >= 1024 * 1024) {
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    }
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }

  function getInfo(id) {
    const manifest = window.QGS_MANIFEST || {};
    return manifest[id] || { files: [], sizeBytes: 0 };
  }

  function isDownloaded(id) {
    const map = loadMap();
    return Boolean(map[id] && map[id].done);
  }

  async function downloadGame(id, onProgress) {
    const info = getInfo(id);
    const files = info.files || [];
    if (!files.length) return { ok: true, count: 0 };

    const canCache = 'caches' in window;
    let cache = null;
    if (canCache) {
      try {
        cache = await caches.open(CACHE_PREFIX + id);
      } catch (_) {
        cache = null;
      }
    }

    let loaded = 0;
    let okCount = 0;
    for (const rel of files) {
      try {
        const url = new URL(rel, document.baseURI).href;
        const resp = await fetch(url, { cache: 'reload' });
        if (resp && resp.ok) {
          if (cache) await cache.put(url, resp.clone());
          okCount += 1;
        }
      } catch (_) {}
      loaded += 1;
      if (typeof onProgress === 'function') {
        onProgress(Math.round((loaded / files.length) * 100), loaded, files.length);
      }
    }

    if (okCount === 0 && files.length > 0) {
      return { ok: false, error: 'Gagal mengunduh file game. Periksa koneksi internet.' };
    }

    const map = loadMap();
    map[id] = { done: true, sizeBytes: info.sizeBytes, count: okCount, ts: Date.now() };
    saveMap(map);
    return { ok: true, count: okCount, sizeBytes: info.sizeBytes };
  }

  async function removeGame(id) {
    if ('caches' in window) {
      try {
        await caches.delete(CACHE_PREFIX + id);
      } catch (_) {}
    }
    const map = loadMap();
    delete map[id];
    saveMap(map);
    return true;
  }

  function registerSW() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  window.QGSOffline = {
    formatSize,
    getInfo,
    isDownloaded,
    downloadGame,
    removeGame,
    registerSW
  };

  registerSW();
})();
