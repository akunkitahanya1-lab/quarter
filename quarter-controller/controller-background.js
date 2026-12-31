/* QUARTER CONTROLLER — Background Studio & Non-Destructive Transform Engine
 * Keeps the original image source intact without repeated re-compression.
 * Stores transform parameters separately: fit, scale, posX, posY, rotation,
 * brightness, contrast, saturation, blur, overlayOpacity.
 */

(function (global) {
  'use strict';

  const PRESET_BACKGROUNDS = [
    {
      id: 'preset_black',
      name: 'Pure Black',
      type: 'preset',
      css: 'none',
      baseColor: '#000000'
    },
    {
      id: 'preset_graphite',
      name: 'Graphite',
      type: 'preset',
      css: 'radial-gradient(circle at 50% 42%, #24262b 0%, #121316 70%, #090a0c 100%)',
      baseColor: '#121316'
    },
    {
      id: 'preset_slate',
      name: 'Matte Slate',
      type: 'preset',
      css: 'linear-gradient(145deg, #1b1d22 0%, #101114 55%, #070809 100%)',
      baseColor: '#101114'
    },
    {
      id: 'preset_carbon',
      name: 'Fine Grid',
      type: 'preset',
      css: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px), radial-gradient(circle at center, #181a1f 0%, #060709 100%)',
      sizeOverride: '28px 28px, 28px 28px, cover',
      baseColor: '#0a0b0d'
    },
    {
      id: 'preset_brushed',
      name: 'Brushed Metal',
      type: 'preset',
      css: 'repeating-linear-gradient(115deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 4px), linear-gradient(180deg, #191b20 0%, #090a0c 100%)',
      baseColor: '#0c0d10'
    }
  ];

  const DEFAULT_TRANSFORM = {
    fit: 'cover',        // 'cover' | 'contain' | 'stretch' | 'custom'
    scale: 1.0,          // 0.3 to 3.5
    posX: 0,             // -50 to 50 (%)
    posY: 0,             // -50 to 50 (%)
    rotation: 0,         // -180 to 180 (deg)
    brightness: 100,     // 20 to 180 (%)
    contrast: 100,       // 40 to 180 (%)
    saturation: 100,     // 0 to 180 (%)
    blur: 0,             // 0 to 24 (px)
    overlayOpacity: 32   // 0 to 90 (%)
  };

  const STORAGE_KEY_GALLERY = 'qc_backgrounds_v2';

  class QuarterBackgroundManager {
    constructor() {
      this.activeId = 'preset_black';
      this.customItems = this.loadLocalGallery();
      this.params = Object.assign({}, DEFAULT_TRANSFORM);
      this.supabase = null;
    }

    attachSupabase(client) {
      this.supabase = client;
    }

    loadLocalGallery() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_GALLERY);
        return raw ? JSON.parse(raw) : [];
      } catch (_) {
        return [];
      }
    }

    saveLocalGallery() {
      try {
        localStorage.setItem(STORAGE_KEY_GALLERY, JSON.stringify(this.customItems.slice(0, 10)));
      } catch (_) { /* ignore storage quota; full-res stored in IndexedDB */ }
    }

    async loadFromDB() {
      if (!global.QuarterDB || typeof global.QuarterDB.loadBackgrounds !== 'function') return [];
      try {
        const dbItems = await global.QuarterDB.loadBackgrounds();
        if (!Array.isArray(dbItems) || !dbItems.length) return [];
        const byId = new Map();
        dbItems.forEach((it) => { if (it && it.id) byId.set(it.id, it); });
        this.customItems.forEach((it) => { if (it && it.id && !byId.has(it.id)) byId.set(it.id, it); });
        this.customItems = Array.from(byId.values());
        return this.customItems;
      } catch (_) {
        return [];
      }
    }

    getAllItems() {
      return PRESET_BACKGROUNDS.concat(this.customItems);
    }

    getItem(id) {
      return this.getAllItems().find((it) => it.id === id) || null;
    }

    getActiveItem() {
      return this.getItem(this.activeId) || PRESET_BACKGROUNDS[0];
    }

    getDefaultTransform() {
      return Object.assign({}, DEFAULT_TRANSFORM);
    }

    getSerialized() {
      return {
        activeId: this.activeId,
        params: Object.assign({}, this.params)
      };
    }

    loadSerialized(data) {
      if (!data) return;
      if (data.activeId) this.activeId = data.activeId;
      if (data.params) this.params = Object.assign({}, DEFAULT_TRANSFORM, data.params);
      this.apply(false);
    }

    setActive(id, animate, customTransform) {
      const item = this.getItem(id);
      if (!item) return;
      this.activeId = id;
      if (customTransform) {
        this.params = Object.assign({}, DEFAULT_TRANSFORM, customTransform);
        if (item.type === 'custom') {
          item.transform = Object.assign({}, this.params);
          this.saveLocalGallery();
          this.syncTransformToSupabase(id, this.params);
        }
      } else if (item.type === 'custom' && item.transform) {
        this.params = Object.assign({}, DEFAULT_TRANSFORM, item.transform);
      }
      this.apply(animate !== false);
      this.syncActiveToSupabase(id);
    }

    updateParams(partial) {
      Object.assign(this.params, partial);
      this.apply(false);
    }

    apply(animate) {
      const root = document.documentElement;
      const item = this.getActiveItem();
      const layer = document.getElementById('qc-bg-layer');
      const imgEl = document.getElementById('qc-bg-img');
      const overlayEl = document.getElementById('qc-bg-vignette');
      const p = this.params;

      root.style.setProperty('--qc-bg-base', item.baseColor || '#000000');
      const filterStr = `brightness(${(p.brightness / 100).toFixed(2)}) contrast(${(p.contrast / 100).toFixed(2)}) saturate(${(p.saturation / 100).toFixed(2)}) blur(${p.blur}px)`;

      if (item.type === 'custom' && item.url && imgEl) {
        layer.style.backgroundImage = 'none';
        layer.style.backgroundSize = '';
        imgEl.src = item.url;
        imgEl.style.display = 'block';
        imgEl.style.objectFit = p.fit === 'stretch' ? 'fill' : (p.fit === 'contain' ? 'contain' : 'cover');
        imgEl.style.transform = `translate3d(${p.posX}%, ${p.posY}%, 0) scale(${p.scale}) rotate(${p.rotation}deg)`;
        imgEl.style.filter = filterStr;
      } else {
        if (imgEl) {
          imgEl.style.display = 'none';
        }
        layer.style.backgroundImage = item.css || 'none';
        layer.style.backgroundSize = item.sizeOverride || 'cover';
        layer.style.filter = `brightness(${(p.brightness / 100).toFixed(2)}) contrast(${(p.contrast / 100).toFixed(2)}) saturate(${(p.saturation / 100).toFixed(2)}) blur(${p.blur}px)`;
      }

      if (overlayEl) {
        const op = Math.max(0, Math.min(0.92, (p.overlayOpacity || 0) / 100));
        overlayEl.style.background = `radial-gradient(circle at center, rgba(0,0,0,${(op * 0.65).toFixed(2)}) 0%, rgba(0,0,0,${Math.min(0.95, op + 0.22).toFixed(2)}) 100%)`;
      }

      if (animate && layer && typeof global.gsap !== 'undefined') {
        global.gsap.fromTo(layer, { opacity: 0.45 }, { opacity: 1, duration: 0.3, ease: 'power2.out' });
      }
    }

    /* Reads image as original unmodified data URL so Background Studio edits non-destructively */
    async readFileAsDraft(file) {
      if (!file || !file.type.startsWith('image/')) {
        throw new Error('Select a valid image file (PNG, JPG, WebP).');
      }
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      return {
        id: 'bg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name: (file.name || 'Custom Image').replace(/\.[^.]+$/, '').slice(0, 26),
        type: 'custom',
        url: dataUrl,
        file: file,
        baseColor: '#000000',
        transform: Object.assign({}, DEFAULT_TRANSFORM),
        uploadedAt: new Date().toISOString()
      };
    }

    async commitStudioItem(draft, transform) {
      const cleanTransform = Object.assign({}, DEFAULT_TRANSFORM, transform);
      const existing = this.customItems.find((it) => it.id === draft.id);

      if (existing) {
        existing.transform = cleanTransform;
        existing.name = draft.name || existing.name;
        this.saveLocalGallery();
        if (global.QuarterDB && typeof global.QuarterDB.saveBackground === 'function') {
          global.QuarterDB.saveBackground(existing).catch(() => {});
        }
        this.setActive(existing.id, true, cleanTransform);
        return existing;
      }

      const entry = {
        id: draft.id,
        name: draft.name,
        type: 'custom',
        url: draft.url,
        baseColor: '#000000',
        transform: cleanTransform,
        uploadedAt: draft.uploadedAt || new Date().toISOString()
      };

      // Upload original file once to Supabase Storage when authenticated
      if (this.supabase && draft.file) {
        try {
          const { data: userData } = await this.supabase.auth.getUser();
          if (userData && userData.user) {
            const safeName = (draft.file.name || 'image.png').replace(/[^a-zA-Z0-9._-]/g, '_');
            const path = `${userData.user.id}/${entry.id}_${safeName}`;
            const { error: upErr } = await this.supabase.storage
              .from('quarter-controller-backgrounds')
              .upload(path, draft.file, { upsert: true });

            if (!upErr) {
              const { data: pubData } = this.supabase.storage
                .from('quarter-controller-backgrounds')
                .getPublicUrl(path);
              if (pubData && pubData.publicUrl) {
                entry.url = pubData.publicUrl;
                entry.storagePath = path;
                await this.supabase.from('quarter_controller_backgrounds').insert({
                  user_id: userData.user.id,
                  background_id: entry.id,
                  name: entry.name,
                  image_url: entry.url,
                  transform_json: cleanTransform,
                  is_active: true
                });
              }
            }
          }
        } catch (_) { /* Fallback to local gallery */ }
      }

      this.customItems.unshift(entry);
      this.saveLocalGallery();
      if (global.QuarterDB && typeof global.QuarterDB.saveBackground === 'function') {
        global.QuarterDB.saveBackground(entry).catch(() => {});
      }
      this.setActive(entry.id, true, cleanTransform);
      return entry;
    }

    async removeItem(id) {
      const item = this.customItems.find((it) => it.id === id);
      if (!item) return;
      this.customItems = this.customItems.filter((it) => it.id !== id);
      this.saveLocalGallery();
      if (global.QuarterDB && typeof global.QuarterDB.deleteBackground === 'function') {
        global.QuarterDB.deleteBackground(id).catch(() => {});
      }

      if (this.supabase && item.storagePath) {
        try {
          await this.supabase.storage.from('quarter-controller-backgrounds').remove([item.storagePath]);
          await this.supabase.from('quarter_controller_backgrounds').delete().eq('background_id', id);
        } catch (_) { /* ignore */ }
      }
      if (this.activeId === id) {
        this.setActive('preset_black', true);
      }
    }

    async syncTransformToSupabase(id, transform) {
      if (!this.supabase) return;
      try {
        const { data: userData } = await this.supabase.auth.getUser();
        if (!userData || !userData.user) return;
        await this.supabase
          .from('quarter_controller_backgrounds')
          .update({ transform_json: transform })
          .eq('user_id', userData.user.id)
          .eq('background_id', id);
      } catch (_) { /* ignore */ }
    }

    async syncActiveToSupabase(activeId) {
      if (!this.supabase) return;
      try {
        const { data: userData } = await this.supabase.auth.getUser();
        if (!userData || !userData.user) return;
        await this.supabase.from('quarter_controller_backgrounds').update({ is_active: false }).eq('user_id', userData.user.id);
        await this.supabase.from('quarter_controller_backgrounds').update({ is_active: true }).eq('user_id', userData.user.id).eq('background_id', activeId);
      } catch (_) { /* ignore */ }
    }
  }

  global.QuarterBackground = {
    PRESET_BACKGROUNDS,
    DEFAULT_TRANSFORM,
    QuarterBackgroundManager
  };
})(window);
