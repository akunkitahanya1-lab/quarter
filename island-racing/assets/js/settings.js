// Persistent Advanced Settings Manager for Island Racing
// Single source of truth stored in localStorage ('ir_settings_v1').
// Syncs cleanly with legacy keys ('ir_rm', 'ir-quality', 'ir_solo_sens_v1').

export const STORAGE_KEY = 'ir_settings_v1';

export const DEFAULT_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  throttle: 'KeyW',
  brake: 'KeyS',
  drift: 'Space',
  nitro: 'ShiftLeft',
  clutch: 'KeyZ'
};

export const GRAPHICS_PRESETS = {
  low:    { renderScale: 1.0, shadowQuality: 'off',  postProcessing: false, waterQuality: 'off',  lightingQuality: 'off',  rainDensity: 0,   fpsLimit: 60 },
  medium: { renderScale: 1.25, shadowQuality: 'low', postProcessing: false, waterQuality: 'off',  lightingQuality: 'low',  rainDensity: 30,  fpsLimit: 60 },
  high:   { renderScale: 1.6, shadowQuality: 'low',  postProcessing: true,  waterQuality: 'low',  lightingQuality: 'low',  rainDensity: 50,  fpsLimit: 60 },
  ultra:  { renderScale: 2.0, shadowQuality: 'high', postProcessing: true,  waterQuality: 'high', lightingQuality: 'high', rainDensity: 100, fpsLimit: 120 }
};

export const SETTINGS_DEFAULTS = {
  gameplay: {
    difficulty: 'normal',       // easy | normal | hard | expert
    aiCount: 5,                 // 1..7
    laps: 3,                    // 1 | 3 | 5 | 7
    startPos: 1,                // 1..6
    traffic: true,
    transmission: 'auto'        // auto | manual (clutchMode preference)
  },
  ai: {
    botPreset: 'amateur',       // beginner | amateur | professional | expert | adaptive
    skillScale: 100             // 50..115 (%)
  },
  audio: {
    master: 80,
    masterMuted: false,
    music: 65,
    musicMuted: false,
    engine: 85,
    engineMuted: false,
    sfx: 80,
    sfxMuted: false
  },
  graphics: {
    preset: 'high',             // low | medium | high | ultra | custom
    renderScale: 1.6,           // 0.5..2.0
    shadowQuality: 'low',       // off | low | high
    postProcessing: true,
    waterQuality: 'low',        // off | low | high
    lightingQuality: 'low',     // off | low | high
    rainDensity: 50,            // 0..100
    fpsLimit: 60                // 30 | 60 | 90 | 120 | 0 (unlimited)
  },
  controls: {
    steeringSensitivity: 1.0,   // 0.5..2.0
    steeringDeadzone: 4,        // 0..25 (%)
    vibration: true,
    touchControls: matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window,
    touchSize: 'standard',      // compact | standard | large
    keys: { ...DEFAULT_KEYS }
  },
  accessibility: {
    interfaceScale: 100,        // 90..115 (%)
    highContrast: false,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    cameraShake: true,
    colorAssist: 'none'         // none | protanopia | deuteranopia | tritanopia
  },
  ui: {
    speedUnit: 'kmh',           // kmh | mph
    hudVisible: true,
    menuAnimation: true,
    cameraView: 'near'          // near | far
  }
};

const listeners = new Set();

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function mergeDefaults(def, raw) {
  if (typeof def !== 'object' || def === null) return raw === undefined ? def : raw;
  const out = {};
  for (const k of Object.keys(def)) {
    const dv = def[k];
    const rv = raw && typeof raw === 'object' ? raw[k] : undefined;
    if (typeof dv === 'object' && dv !== null && !Array.isArray(dv)) {
      out[k] = mergeDefaults(dv, rv);
    } else if (typeof dv === 'boolean') {
      out[k] = typeof rv === 'boolean' ? rv : dv;
    } else if (typeof dv === 'number') {
      out[k] = (typeof rv === 'number' && Number.isFinite(rv)) ? rv : dv;
    } else if (typeof dv === 'string') {
      out[k] = typeof rv === 'string' ? rv : dv;
    } else {
      out[k] = dv;
    }
  }
  return out;
}

function loadSettings() {
  let saved = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch (_) {}
  const s = mergeDefaults(SETTINGS_DEFAULTS, saved);
  // Migrate legacy keys on first load if not yet saved in ir_settings_v1
  if (!saved || !saved.accessibility) {
    try {
      const legacyRm = localStorage.getItem('ir_rm');
      if (legacyRm !== null) s.accessibility.reducedMotion = legacyRm === '1';
    } catch (_) {}
  }
  if (!saved || !saved.graphics) {
    try {
      const legacyQ = localStorage.getItem('ir-quality');
      if (legacyQ && GRAPHICS_PRESETS[legacyQ]) {
        s.graphics = { preset: legacyQ, ...GRAPHICS_PRESETS[legacyQ] };
      }
    } catch (_) {}
  }
  if (!saved || !saved.controls) {
    try {
      const legacySens = Number(localStorage.getItem('ir_solo_sens_v1'));
      if (Number.isFinite(legacySens) && legacySens >= 0.5 && legacySens <= 2.0) {
        s.controls.steeringSensitivity = legacySens;
      }
    } catch (_) {}
  }
  return s;
}

let state = loadSettings();
window.__irSettings = state;

function persistAndEmit(changedPath = '') {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    // Mirror legacy keys so existing modules always stay in sync
    localStorage.setItem('ir_rm', state.accessibility.reducedMotion ? '1' : '0');
    localStorage.setItem('ir_solo_sens_v1', String(state.controls.steeringSensitivity));
    if (GRAPHICS_PRESETS[state.graphics.preset]) {
      localStorage.setItem('ir-quality', state.graphics.preset);
    }
  } catch (_) {}
  window.__irSettings = state;
  applySettingsToDOM(state);
  listeners.forEach(fn => { try { fn(state, changedPath); } catch (_) {} });
}

export function getSettings() {
  return state;
}

export function setSetting(path, value) {
  const parts = String(path).split('.');
  let cur = state;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') return;
    cur = cur[parts[i]];
  }
  const key = parts[parts.length - 1];
  cur[key] = value;
  // Auto-mark graphics preset as 'custom' when an individual graphics option changes
  if (parts[0] === 'graphics' && key !== 'preset') {
    state.graphics.preset = 'custom';
  }
  persistAndEmit(path);
}

export function applyGraphicsPreset(preset) {
  const p = GRAPHICS_PRESETS[preset];
  if (!p) return;
  state.graphics = { preset, ...p };
  persistAndEmit('graphics.preset');
}

export function resetCategory(cat) {
  if (!SETTINGS_DEFAULTS[cat]) return;
  state[cat] = deepClone(SETTINGS_DEFAULTS[cat]);
  persistAndEmit(cat);
}

export function resetAllSettings() {
  state = deepClone(SETTINGS_DEFAULTS);
  persistAndEmit('*');
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applySettingsToDOM(s = state) {
  const body = document.body;
  const root = document.documentElement;
  if (!body || !root) return;
  const rm = !!s.accessibility.reducedMotion || !s.ui.menuAnimation;
  body.classList.toggle('rm', rm);
  body.classList.toggle('ir-hc', !!s.accessibility.highContrast);
  body.classList.toggle('ir-hud-off', !s.ui.hudVisible);
  root.style.setProperty('--ir-ui-scale', String((s.accessibility.interfaceScale || 100) / 100));
  const ts = s.controls.touchSize === 'compact' ? '0.86' : s.controls.touchSize === 'large' ? '1.16' : '1';
  root.style.setProperty('--ir-touch-scale', ts);
  body.dataset.colorAssist = s.accessibility.colorAssist || 'none';
}

// Apply immediately on import
if (document.body) applySettingsToDOM(state);
else document.addEventListener('DOMContentLoaded', () => applySettingsToDOM(state), { once: true });
