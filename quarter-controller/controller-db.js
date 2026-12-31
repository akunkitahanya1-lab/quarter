/* QUARTER CONTROLLER — Local IndexedDB Database Module
 * Persists controller configurations, custom layouts, appearance metadata,
 * and full-resolution custom background images without hitting localStorage's 5MB limit.
 */

(function (global) {
  'use strict';

  const DB_NAME = 'quarter_controller_db';
  const DB_VERSION = 1;
  const STORE_CONFIGS = 'configs';
  const STORE_BACKGROUNDS = 'backgrounds';
  const CONFIG_KEY = 'default';

  class QuarterDatabase {
    constructor() {
      this._dbPromise = null;
      this.available = typeof indexedDB !== 'undefined';
    }

    open() {
      if (!this.available) return Promise.resolve(null);
      if (this._dbPromise) return this._dbPromise;
      this._dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(DB_NAME, DB_VERSION);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_CONFIGS)) {
              db.createObjectStore(STORE_CONFIGS, { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains(STORE_BACKGROUNDS)) {
              db.createObjectStore(STORE_BACKGROUNDS, { keyPath: 'id' });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
          req.onblocked = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return this._dbPromise;
    }

    async saveConfig(bundle) {
      const db = await this.open();
      if (!db || !bundle) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_CONFIGS, 'readwrite');
          const store = tx.objectStore(STORE_CONFIGS);
          const record = Object.assign({}, bundle, {
            id: CONFIG_KEY,
            updatedAt: bundle.updatedAt || new Date().toISOString()
          });
          store.put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }

    async loadConfig() {
      const db = await this.open();
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_CONFIGS, 'readonly');
          const req = tx.objectStore(STORE_CONFIGS).get(CONFIG_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
    }

    async saveBackground(entry) {
      const db = await this.open();
      if (!db || !entry || !entry.id) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_BACKGROUNDS, 'readwrite');
          const store = tx.objectStore(STORE_BACKGROUNDS);
          store.put({
            id: entry.id,
            name: entry.name || 'Custom Background',
            type: 'custom',
            url: entry.url,
            baseColor: entry.baseColor || '#000000',
            storagePath: entry.storagePath || null,
            transform: Object.assign({}, entry.transform || {}),
            uploadedAt: entry.uploadedAt || new Date().toISOString()
          });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }

    async loadBackgrounds() {
      const db = await this.open();
      if (!db) return [];
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_BACKGROUNDS, 'readonly');
          const req = tx.objectStore(STORE_BACKGROUNDS).getAll();
          req.onsuccess = () => {
            const list = Array.isArray(req.result) ? req.result : [];
            list.sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
            resolve(list);
          };
          req.onerror = () => resolve([]);
        } catch (_) {
          resolve([]);
        }
      });
    }

    async deleteBackground(id) {
      const db = await this.open();
      if (!db || !id) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_BACKGROUNDS, 'readwrite');
          tx.objectStore(STORE_BACKGROUNDS).delete(id);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }
  }

  global.QuarterDB = new QuarterDatabase();
})(window);
