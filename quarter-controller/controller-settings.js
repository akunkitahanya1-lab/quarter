/* QUARTER CONTROLLER — Settings Persistence Module (Updated)
 * Stores global settings, layout config, appearance/studio transform,
 * button identity & shape, label visibility/typography, material, and gamepad mapping.
 */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'qc_config_v2';

  const DEFAULT_SETTINGS = {
    buttonSize: 1.0,
    analogSize: 1.0,
    buttonOpacity: 0.95,
    analogSensitivity: 1.0,
    analogDeadzone: 0.12,
    haptics: true,
    soundEnabled: true,
    soundVolume: 0.65,
    landscapeLock: false,
    showTelemetry: false,
    hideVirtualOnGamepad: false,
    gameProfile: 'universal',

    // Button Identity & Shape
    buttonIdentity: 'quarter', // 'quarter' | 'playstation' | 'xbox'
    buttonShape: 'quarter_signature', // 'classic_circle' | 'double_ring' | 'soft_square' | 'octagon' | 'quarter_signature'
    buttonStyle: {
      borderThickness: 1.5, // 1 to 3 px
      borderOpacity: 62,    // 15 to 100 %
      fillOpacity: 8,       // 0 to 40 %
      innerShadow: 48,      // 0 to 100 %
      symbolSize: 44        // 28 to 64 %
    },

    // Controller Material
    material: 'smoked_glass', // 'matte_black' | 'smoked_glass' | 'frosted_glass' | 'metallic_graphite' | 'transparent_outline'

    // Controller Labels Visibility & Typography
    labels: {
      mode: 'all', // 'all' | 'none' | 'custom'
      items: {
        leftAnalog: true,
        rightAnalog: true,
        dpad: true,
        primary: true,
        secondary: true,
        special: true,
        utility: true
      },
      fontSize: 8.5,      // 7 to 13 px
      opacity: 62,        // 15 to 100 %
      letterSpacing: 0.15, // 0.04 to 0.28 em
      position: 'below'   // 'below' | 'above'
    }
  };

  function mergeDeep(base, extra) {
    const out = Object.assign({}, base);
    if (!extra || typeof extra !== 'object') return out;
    Object.keys(extra).forEach((k) => {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && typeof extra[k] === 'object') {
        out[k] = mergeDeep(base[k], extra[k]);
      } else {
        out[k] = extra[k];
      }
    });
    return out;
  }

  class QuarterSettingsManager {
    constructor() {
      this.values = mergeDeep(DEFAULT_SETTINGS, {});
      this.supabase = null;
    }

    attachSupabase(client) {
      this.supabase = client;
    }

    loadLocal() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed.settings) {
          this.values = mergeDeep(DEFAULT_SETTINGS, parsed.settings);
        }
        return parsed;
      } catch (_) {
        return null;
      }
    }

    async loadFromDB() {
      if (!global.QuarterDB || typeof global.QuarterDB.loadConfig !== 'function') return null;
      try {
        const parsed = await global.QuarterDB.loadConfig();
        if (!parsed) return null;
        if (parsed.settings) {
          this.values = mergeDeep(DEFAULT_SETTINGS, parsed.settings);
        }
        return parsed;
      } catch (_) {
        return null;
      }
    }

    saveAll(payload) {
      const bundle = {
        version: 2,
        updatedAt: new Date().toISOString(),
        settings: mergeDeep({}, this.values),
        layout: payload.layout || null,
        appearance: payload.appearance || null,
        gamepadMapping: payload.gamepadMapping || null
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
      } catch (_) { /* ignore quota */ }

      if (global.QuarterDB && typeof global.QuarterDB.saveConfig === 'function') {
        global.QuarterDB.saveConfig(bundle).catch(() => {});
      }

      this.syncToSupabase(bundle);
      return bundle;
    }

    async syncToSupabase(bundle) {
      if (!this.supabase) return false;
      try {
        const { data: userData } = await this.supabase.auth.getUser();
        if (!userData || !userData.user) return false;
        await this.supabase
          .from('quarter_controller_configs')
          .upsert({
            user_id: userData.user.id,
            preset_id: (bundle.layout && bundle.layout.presetId) || 'CLASSIC',
            settings_json: bundle.settings,
            layout_json: bundle.layout,
            appearance_json: bundle.appearance,
            gamepad_mapping_json: bundle.gamepadMapping,
            updated_at: bundle.updatedAt
          }, { onConflict: 'user_id' });
        return true;
      } catch (_) {
        return false;
      }
    }

    async applyLandscapeLock(enabled) {
      this.values.landscapeLock = Boolean(enabled);
      if (enabled) {
        try {
          if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
          if (screen.orientation && typeof screen.orientation.lock === 'function') {
            await screen.orientation.lock('landscape');
            return { ok: true, message: 'Landscape lock active.' };
          }
          return { ok: false, message: 'Orientation lock is not supported in this browser.' };
        } catch (_) {
          return { ok: false, message: 'Rotate device manually to landscape (lock blocked by browser).' };
        }
      } else {
        try {
          if (screen.orientation && typeof screen.orientation.unlock === 'function') {
            screen.orientation.unlock();
          }
        } catch (_) { /* ignore */ }
        return { ok: true, message: 'Landscape lock released.' };
      }
    }
  }

  global.QuarterSettings = {
    DEFAULT_SETTINGS,
    QuarterSettingsManager
  };
})(window);
