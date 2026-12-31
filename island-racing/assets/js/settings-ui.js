// Modular 7-Category Advanced Settings Dashboard for Island Racing
// Connects directly to settings.js (localStorage 'ir_settings_v1'), audio.js, perf.js, and solo.js.
import {
  getSettings, setSetting, applyGraphicsPreset, resetCategory, resetAllSettings,
  onSettingsChange, DEFAULT_KEYS
} from './settings.js';

const G = () => window.gsap;
const rmOn = () => !!getSettings().accessibility.reducedMotion || !getSettings().ui.menuAnimation;

const ICONS = {
  gameplay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
  ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/></svg>',
  audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  graphics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  controls: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>',
  accessibility: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>',
  ui: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>',
  credits: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
};

const CATS = [
  { id: 'graphics',      label: 'GRAPHICS' },
  { id: 'gameplay',      label: 'GAMEPLAY' },
  { id: 'ai',            label: 'AI & BOTS' },
  { id: 'audio',         label: 'AUDIO' },
  { id: 'controls',      label: 'CONTROLS' },
  { id: 'accessibility', label: 'ACCESSIBILITY' },
  { id: 'ui',            label: 'INTERFACE' },
  { id: 'credits',       label: 'CREDITS' }
];

const KEY_LABELS = {
  left: 'Steer Left',
  right: 'Steer Right',
  throttle: 'Accelerate',
  brake: 'Brake / Reverse',
  drift: 'Handbrake / Drift',
  nitro: 'Nitro Boost',
  clutch: 'Clutch (Manual)'
};

function fmtKey(code) {
  if (!code) return '-';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.replace('Arrow', '').replace('ShiftLeft', 'L-SHIFT').replace('ShiftRight', 'R-SHIFT').replace('Space', 'SPACE').toUpperCase();
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

function section(title) {
  const sec = el('div', 'ir-st-section');
  sec.appendChild(el('div', 'ir-st-sec-title', title));
  return sec;
}

function row(title, desc, badge) {
  const r = el('div', 'ir-st-row');
  const info = el('div', 'ir-st-info');
  const tWrap = el('div', 'ir-st-label-wrap');
  tWrap.appendChild(el('span', 'ir-st-label', title));
  if (badge) tWrap.appendChild(el('span', 'ir-st-badge', badge));
  info.appendChild(tWrap);
  if (desc) info.appendChild(el('small', 'ir-st-desc', desc));
  const ctrl = el('div', 'ir-st-ctrl');
  r.append(info, ctrl);
  return { r, ctrl };
}

function makeToggle(value, onChange) {
  const b = el('button', 'ir-st-toggle' + (value ? ' is-on' : ''));
  b.type = 'button';
  b.setAttribute('aria-pressed', String(!!value));
  b.appendChild(el('span', 'ir-st-knob'));
  b.onclick = () => {
    const next = !b.classList.contains('is-on');
    b.classList.toggle('is-on', next);
    b.setAttribute('aria-pressed', String(next));
    onChange(next);
  };
  return b;
}

function makeSlider(min, max, step, value, fmt, onChange) {
  const wrap = el('div', 'ir-st-slider-wrap');
  const inp = document.createElement('input');
  inp.type = 'range';
  inp.className = 'ir-st-range';
  inp.min = min; inp.max = max; inp.step = step; inp.value = value;
  const val = el('span', 'ir-st-val', fmt(value));
  const paint = v => {
    const pct = ((v - min) / (max - min)) * 100;
    inp.style.setProperty('--pct', pct + '%');
  };
  paint(value);
  inp.oninput = () => {
    const n = Number(inp.value);
    paint(n);
    val.textContent = fmt(n);
    onChange(n);
  };
  wrap.append(inp, val);
  return wrap;
}

function makeSegmented(options, value, onChange) {
  const grp = el('div', 'ir-st-seg');
  options.forEach(([k, lbl]) => {
    const b = el('button', 'ir-st-seg-btn' + (String(k) === String(value) ? ' is-active' : ''), lbl);
    b.type = 'button';
    b.onclick = () => {
      grp.querySelectorAll('.ir-st-seg-btn').forEach(x => x.classList.remove('is-active'));
      b.classList.add('is-active');
      onChange(k);
    };
    grp.appendChild(b);
  });
  return grp;
}

function makeSelect(options, value, onChange) {
  const sel = document.createElement('select');
  sel.className = 'ir-st-select';
  options.forEach(([k, lbl]) => {
    const o = document.createElement('option');
    o.value = k; o.textContent = lbl;
    if (String(k) === String(value)) o.selected = true;
    sel.appendChild(o);
  });
  sel.onchange = () => onChange(sel.value);
  return sel;
}

function makeUnavailableRow(title, desc, badge = 'NOT IN ENGINE') {
  const { r, ctrl } = row(title, desc, badge);
  r.classList.add('is-disabled');
  ctrl.appendChild(el('span', 'ir-st-na', 'Unavailable'));
  return r;
}

let activeCat = 'graphics';
let rebindKey = null;
let keyMsg = '';

function notifySideEffects(path) {
  if (!path || path.startsWith('graphics') || path === '*') window.__irApplyGraphics?.();
  if (!path || path.startsWith('gameplay') || path.startsWith('controls') || path.startsWith('ui') || path === '*') {
    window.__irSyncSoloSettings?.();
  }
}

function renderCategory(container, catId) {
  const s = getSettings();
  container.innerHTML = '';

  const head = el('div', 'ir-st-pane-head');
  const title = el('h3', 'ir-st-pane-title', CATS.find(c => c.id === catId)?.label || catId.toUpperCase());
  const resetBtn = el('button', 'ir-st-cat-reset', 'RESET SECTION');
  resetBtn.type = 'button';
  resetBtn.onclick = () => openConfirm(
    `Reset ${CATS.find(c => c.id === catId)?.label || catId}?`,
    'This restores only this section back to factory defaults.',
    () => { resetCategory(catId); notifySideEffects(catId); renderCategory(container, catId); showToast('Section restored to default'); }
  );
  head.append(title, resetBtn);
  container.appendChild(head);

  if (catId === 'gameplay') {
    const dSec = section('DIFFICULTY');
    const r1 = row('Race Difficulty', 'Sets baseline AI skill and pace in Single Player.');
    r1.ctrl.appendChild(makeSegmented([['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['expert', 'Expert']], s.gameplay.difficulty, v => { setSetting('gameplay.difficulty', v); notifySideEffects('gameplay.difficulty'); }));
    dSec.appendChild(r1.r);

    const rSec = section('RACE SETTINGS');
    const rOp = row('AI Opponents', 'Number of rival cars spawned on the grid.');
    rOp.ctrl.appendChild(makeSlider(1, 7, 1, s.gameplay.aiCount, v => `${v} CARS`, v => { setSetting('gameplay.aiCount', v); notifySideEffects('gameplay.aiCount'); }));
    const rLap = row('Race Length', 'Default lap count when starting a Solo race.');
    rLap.ctrl.appendChild(makeSegmented([[1, '1'], [3, '3'], [5, '5'], [7, '7']], s.gameplay.laps, v => { setSetting('gameplay.laps', Number(v)); notifySideEffects('gameplay.laps'); }));
    const rPos = row('Starting Position', 'Grid slot (1st = front, 6th = pack).');
    rPos.ctrl.appendChild(makeSlider(1, 6, 1, s.gameplay.startPos, v => `P${v}`, v => { setSetting('gameplay.startPos', v); notifySideEffects('gameplay.startPos'); }));
    const rTr = row('Traffic Cars', 'Enable oncoming/ambient traffic on circuits.');
    rTr.ctrl.appendChild(makeToggle(s.gameplay.traffic, v => { setSetting('gameplay.traffic', v); notifySideEffects('gameplay.traffic'); }));
    const rTm = row('Transmission Mode', 'Default clutch behavior for manual-gearbox cars.');
    rTm.ctrl.appendChild(makeSegmented([['auto', 'Automatic'], ['manual', 'Manual']], s.gameplay.transmission, v => { setSetting('gameplay.transmission', v); notifySideEffects('gameplay.transmission'); }));
    rSec.append(rOp.r, rLap.r, rPos.r, rTr.r, rTm.r);

    const aSec = section('DRIVING ASSISTS');
    aSec.append(
      makeUnavailableRow('Steering Assistance', 'Separate auto-steer assist is not implemented in current physics.'),
      makeUnavailableRow('Braking & Stability Assist', 'Per-wheel ABS/ESC toggles are not exposed by solo-core.js.')
    );
    container.append(dSec, rSec, aSec);
  }

  else if (catId === 'ai') {
    const bSec = section('BOT DIFFICULTY');
    const presets = { beginner: 70, amateur: 90, professional: 102, expert: 112, adaptive: 100 };
    const rP = row('Bot Preset', 'Scales AI pace factor inside solo-core.js.');
    rP.ctrl.appendChild(makeSelect([
      ['beginner', 'Beginner (70%)'],
      ['amateur', 'Amateur (90%)'],
      ['professional', 'Professional (102%)'],
      ['expert', 'Expert (112%)'],
      ['adaptive', 'Adaptive (100%)']
    ], s.ai.botPreset, v => {
      setSetting('ai.botPreset', v);
      setSetting('ai.skillScale', presets[v] || 100);
      renderCategory(container, 'ai');
    }));
    const rS = row('AI Skill Scale', 'Directly scales opponent speed and corner target factor.');
    rS.ctrl.appendChild(makeSlider(50, 115, 1, s.ai.skillScale, v => `${v}%`, v => setSetting('ai.skillScale', v)));
    bSec.append(rP.r, rS.r);

    const bhSec = section('ADVANCED BOT BEHAVIOR');
    bhSec.append(
      makeUnavailableRow('Aggression & Overtaking', 'Current AI uses a single scalar skill parameter.'),
      makeUnavailableRow('Reaction Speed & Braking', 'Sub-behavior sliders require separate AI modules.'),
      makeUnavailableRow('Racing Consistency & Cornering', 'Driven automatically by track spline curvature.')
    );
    container.append(bSec, bhSec);
  }

  else if (catId === 'audio') {
    const mSec = section('MIXER CHANNELS');
    const addChan = (title, desc, volKey, muteKey) => {
      const { r, ctrl } = row(title, desc);
      const muteBtn = el('button', 'ir-st-mute' + (s.audio[muteKey] ? ' is-muted' : ''), s.audio[muteKey] ? 'MUTED' : 'ON');
      muteBtn.type = 'button';
      muteBtn.onclick = () => {
        const next = !s.audio[muteKey];
        setSetting(`audio.${muteKey}`, next);
        muteBtn.classList.toggle('is-muted', next);
        muteBtn.textContent = next ? 'MUTED' : 'ON';
      };
      const sl = makeSlider(0, 100, 1, s.audio[volKey], v => `${v}%`, v => setSetting(`audio.${volKey}`, v));
      ctrl.append(muteBtn, sl);
      return r;
    };
    mSec.append(
      addChan('Master Volume', 'Controls overall output level across all buses.', 'master', 'masterMuted'),
      addChan('Background Music', 'Procedural arena soundtrack level.', 'music', 'musicMuted'),
      addChan('Engine Sounds', 'Motor harmonics, turbo, and tire skid volume.', 'engine', 'engineMuted'),
      addChan('Racing SFX', 'Gear shift, countdown, and collision cues.', 'sfx', 'sfxMuted')
    );
    const eSec = section('OTHER CHANNELS');
    eSec.append(
      makeUnavailableRow('Environment & UI Sounds', 'No separate ambient or menu SFX bus in audio.js.')
    );
    container.append(mSec, eSec);
  }

  else if (catId === 'graphics') {
    const pSec = section('QUALITY PRESET');
    const rPr = row('Graphics Preset', 'Changing individual controls switches preset to Custom.');
    rPr.ctrl.appendChild(makeSegmented([
      ['low', 'Low'], ['medium', 'Med'], ['high', 'High'], ['ultra', 'Ultra'], ['custom', 'Custom']
    ], s.graphics.preset, v => {
      if (v === 'custom') { setSetting('graphics.preset', 'custom'); return; }
      applyGraphicsPreset(v);
      notifySideEffects('graphics.preset');
      renderCategory(container, 'graphics');
      showToast(`Graphics preset: ${v.toUpperCase()}`);
    }));
    pSec.appendChild(rPr.r);

    const oSec = section('RENDERING OPTIONS');
    const rRs = row('Render Scale', 'Caps pixel ratio for sharper visuals or smoother FPS.');
    rRs.ctrl.appendChild(makeSlider(0.5, 2.0, 0.1, s.graphics.renderScale, v => `${v.toFixed(1)}x`, v => { setSetting('graphics.renderScale', v); notifySideEffects('graphics.renderScale'); }));
    const rSh = row('Shadow Quality', 'Controls post/shadow tier passed to perf.js.');
    rSh.ctrl.appendChild(makeSegmented([['off', 'Off'], ['low', 'Low'], ['high', 'High']], s.graphics.shadowQuality, v => { setSetting('graphics.shadowQuality', v); notifySideEffects('graphics.shadowQuality'); }));
    const rPp = row('Post Processing & Bloom', 'Toggles bloom glow pass in postfx.js.');
    rPp.ctrl.appendChild(makeToggle(s.graphics.postProcessing, v => { setSetting('graphics.postProcessing', v); notifySideEffects('graphics.postProcessing'); }));
    const rWa = row('Water Reflections', 'Sets water shader detail level.');
    rWa.ctrl.appendChild(makeSegmented([['off', 'Off'], ['low', 'Low'], ['high', 'High']], s.graphics.waterQuality, v => { setSetting('graphics.waterQuality', v); notifySideEffects('graphics.waterQuality'); }));
    const rLt = row('Lighting Quality', 'Adjusts dynamic lighting detail tier.');
    rLt.ctrl.appendChild(makeSegmented([['off', 'Off'], ['low', 'Low'], ['high', 'High']], s.graphics.lightingQuality, v => { setSetting('graphics.lightingQuality', v); notifySideEffects('graphics.lightingQuality'); }));
    const rRn = row('Rain & Particle Density', 'Scales weather line count for mobile performance.');
    rRn.ctrl.appendChild(makeSlider(0, 100, 10, s.graphics.rainDensity, v => `${v}%`, v => { setSetting('graphics.rainDensity', v); notifySideEffects('graphics.rainDensity'); }));
    const rFps = row('Target FPS Limit', 'Preferred frame rate cap (device-dependent).');
    rFps.ctrl.appendChild(makeSelect([
      ['30', '30 FPS'], ['60', '60 FPS'], ['90', '90 FPS'], ['120', '120 FPS'], ['0', 'Unlimited']
    ], String(s.graphics.fpsLimit), v => setSetting('graphics.fpsLimit', Number(v))));
    oSec.append(rRs.r, rSh.r, rPp.r, rWa.r, rLt.r, rRn.r, rFps.r);

    const bSec = section('DRIVER-MANAGED OPTIONS');
    bSec.append(
      makeUnavailableRow('V-Sync & Anti-Aliasing', 'Managed automatically by WebGL / browser compositor.', 'BROWSER'),
      makeUnavailableRow('Motion Blur & Ambient Occlusion', 'Not implemented in postfx.js.', 'NOT IN ENGINE')
    );
    container.append(pSec, oSec, bSec);
  }

  else if (catId === 'controls') {
    const tSec = section('STEERING & TOUCH');
    const rSens = row('Steering Sensitivity', 'Adjusts steering response speed in Solo races.');
    rSens.ctrl.appendChild(makeSlider(0.5, 2.0, 0.1, s.controls.steeringSensitivity, v => `${v.toFixed(1)}x`, v => { setSetting('controls.steeringSensitivity', v); notifySideEffects('controls.steeringSensitivity'); }));
    const rDz = row('Steering Deadzone', 'Ignores tiny center drift on touch wheel.');
    rDz.ctrl.appendChild(makeSlider(0, 25, 1, s.controls.steeringDeadzone, v => `${v}%`, v => setSetting('controls.steeringDeadzone', v)));
    const rTc = row('Mobile Touch Controls', 'Shows or hides on-screen steering and pedals.');
    rTc.ctrl.appendChild(makeToggle(s.controls.touchControls, v => { setSetting('controls.touchControls', v); notifySideEffects('controls.touchControls'); }));
    const rSz = row('Touch Button Size', 'Adjusts scale of mobile touch controls.');
    rSz.ctrl.appendChild(makeSegmented([['compact', 'Compact'], ['standard', 'Standard'], ['large', 'Large']], s.controls.touchSize, v => setSetting('controls.touchSize', v)));
    const rVb = row('Controller Vibration', 'Haptic pulses on supported mobile devices.');
    rVb.ctrl.appendChild(makeToggle(s.controls.vibration, v => setSetting('controls.vibration', v)));
    tSec.append(rSens.r, rDz.r, rTc.r, rSz.r, rVb.r);

    const kSec = section('KEYBOARD BINDINGS');
    if (keyMsg) {
      kSec.appendChild(el('div', 'ir-st-keymsg', keyMsg));
    }
    Object.keys(DEFAULT_KEYS).forEach(action => {
      const { r, ctrl } = row(KEY_LABELS[action], 'Click to rebind. Press Esc to cancel.');
      const isWait = rebindKey === action;
      const btn = el('button', 'ir-st-keybtn' + (isWait ? ' is-listening' : ''), isWait ? 'PRESS KEY...' : fmtKey(s.controls.keys[action]));
      btn.type = 'button';
      btn.onclick = () => {
        rebindKey = isWait ? null : action;
        keyMsg = '';
        renderCategory(container, 'controls');
      };
      ctrl.appendChild(btn);
      kSec.appendChild(r);
    });
    const resetK = el('button', 'ir-st-inline-btn', 'Reset Keys to Default');
    resetK.type = 'button';
    resetK.onclick = () => {
      setSetting('controls.keys', { ...DEFAULT_KEYS });
      rebindKey = null;
      keyMsg = 'Keyboard bindings reset to default.';
      notifySideEffects('controls.keys');
      renderCategory(container, 'controls');
    };
    kSec.appendChild(resetK);
    container.append(tSec, kSec);
  }

  else if (catId === 'accessibility') {
    const aSec = section('VISUAL & MOTION');
    const rSc = row('Interface Scale', 'Adjusts global menu scaling factor.');
    rSc.ctrl.appendChild(makeSlider(90, 115, 5, s.accessibility.interfaceScale, v => `${v}%`, v => setSetting('accessibility.interfaceScale', v)));
    const rHc = row('High Contrast Mode', 'Boosts text contrast and border clarity.');
    rHc.ctrl.appendChild(makeToggle(s.accessibility.highContrast, v => setSetting('accessibility.highContrast', v)));
    const rRm = row('Reduced Motion', 'Minimizes menu and transition animations.');
    rRm.ctrl.appendChild(makeToggle(s.accessibility.reducedMotion, v => setSetting('accessibility.reducedMotion', v)));
    const rSh = row('Camera Shake', 'Toggle impact shake feedback during collisions.');
    rSh.ctrl.appendChild(makeToggle(s.accessibility.cameraShake, v => setSetting('accessibility.cameraShake', v)));
    const rCa = row('Color Assistance', 'Applies gentle color-blindness compensation filter.');
    rCa.ctrl.appendChild(makeSelect([
      ['none', 'None'], ['protanopia', 'Protanopia'], ['deuteranopia', 'Deuteranopia'], ['tritanopia', 'Tritanopia']
    ], s.accessibility.colorAssist, v => setSetting('accessibility.colorAssist', v)));
    aSec.append(rSc.r, rHc.r, rRm.r, rSh.r, rCa.r);
    container.appendChild(aSec);
  }

  else if (catId === 'ui') {
    const uSec = section('DISPLAY & HUD');
    const rUn = row('Speedometer Unit', 'Switches live Solo race speedometer unit.');
    rUn.ctrl.appendChild(makeSegmented([['kmh', 'KM/H'], ['mph', 'MPH']], s.ui.speedUnit, v => { setSetting('ui.speedUnit', v); notifySideEffects('ui.speedUnit'); }));
    const rHu = row('HUD Visibility', 'Shows or hides in-race HUD overlays.');
    rHu.ctrl.appendChild(makeToggle(s.ui.hudVisible, v => setSetting('ui.hudVisible', v)));
    const rAn = row('Menu Animation', 'Enables smooth GSAP screen transitions.');
    rAn.ctrl.appendChild(makeToggle(s.ui.menuAnimation, v => setSetting('ui.menuAnimation', v)));
    const rCm = row('Default Camera View', 'Initial camera distance on race start.');
    rCm.ctrl.appendChild(makeSegmented([['near', 'Near'], ['far', 'Far']], s.ui.cameraView, v => { setSetting('ui.cameraView', v); notifySideEffects('ui.cameraView'); }));
    uSec.append(rUn.r, rHu.r, rAn.r, rCm.r);
    container.appendChild(uSec);
  }

  else if (catId === 'credits') {
    const infoSec = section('PANDUAN QUARTER CONTROLLER');
    const introCard = el('div', 'ir-st-credit-card');
    introCard.innerHTML =
      '<p class="ir-st-credit-lead">Hubungkan HP sebagai stik virtual lewat <strong>Quarter Controller</strong> dengan memindai <strong>QR Code</strong> di lobby multiplayer atau memasukkan <strong>PIN Room</strong> berformat <strong>IR-XXXXXX</strong>.</p>';
    infoSec.appendChild(introCard);

    const mapSec = section('TOMBOL SAAT BALAPAN');
    const mapWrap = el('div', 'ir-st-credit-table-wrap');
    mapWrap.innerHTML =
      '<table class="ir-st-credit-table">' +
      '<thead><tr><th>Tombol Kontroler</th><th>Fungsi</th></tr></thead>' +
      '<tbody>' +
      '<tr><td>Analog Kiri / D-Pad Kiri-Kanan</td><td>Setir (belok kiri dan kanan)</td></tr>' +
      '<tr><td>Bulat (O / B)</td><td>Maju / Gas / Akselerasi</td></tr>' +
      '<tr><td>Plus (Q / Cross / A) / L2</td><td>Rem / Mundur</td></tr>' +
      '<tr><td>R2 (fallback STAR / R1)</td><td>Boost Nitro (N2O)</td></tr>' +
      '<tr><td>DIAMOND (X / Square) / L1</td><td>Drift / Rem tangan</td></tr>' +
      '<tr><td>D-Pad Atas / Bawah</td><td>Naik / turun gigi (transmisi manual)</td></tr>' +
      '<tr><td>L3</td><td>Kopling (transmisi manual)</td></tr>' +
      '<tr><td>PAUSE / START</td><td>Jeda balapan</td></tr>' +
      '</tbody></table>';
    mapSec.appendChild(mapWrap);

    const lobSec = section('NAVIGASI LOBBY MULTIPLAYER');
    const lobWrap = el('div', 'ir-st-credit-table-wrap');
    lobWrap.innerHTML =
      '<table class="ir-st-credit-table">' +
      '<thead><tr><th>Tombol Kontroler</th><th>Fungsi di Lobby</th></tr></thead>' +
      '<tbody>' +
      '<tr><td>D-Pad Atas / Bawah</td><td>Pindah baris (Mobil / Arena / Posisi Start)</td></tr>' +
      '<tr><td>D-Pad Kiri / Kanan</td><td>Ganti pilihan mobil, arena, atau posisi</td></tr>' +
      '<tr><td>SELECT</td><td>Konfirmasi pilihan / Ready / Mulai (Host)</td></tr>' +
      '<tr><td>START</td><td>Mulai balapan (khusus Host)</td></tr>' +
      '</tbody></table>';
    lobSec.appendChild(lobWrap);

    const kbSec = section('KONTROL KEYBOARD (PC)');
    const kbWrap = el('div', 'ir-st-credit-table-wrap');
    kbWrap.innerHTML =
      '<table class="ir-st-credit-table">' +
      '<thead><tr><th>Tombol PC</th><th>Fungsi</th></tr></thead>' +
      '<tbody>' +
      '<tr><td>Panah / W A S D</td><td>Setir, Gas, dan Rem</td></tr>' +
      '<tr><td>Spasi</td><td>Boost Nitro (N2O)</td></tr>' +
      '<tr><td>Shift</td><td>Drift / Rem tangan</td></tr>' +
      '<tr><td>Esc / P</td><td>Jeda balapan</td></tr>' +
      '</tbody></table>';
    kbSec.appendChild(kbWrap);

    const devSec = section('KREDIT GAME');
    const devCard = el('div', 'ir-st-credit-card');
    devCard.innerHTML =
      '<div class="ir-st-credit-meta"><span>Game</span><strong>Island Racing</strong></div>' +
      '<div class="ir-st-credit-meta"><span>Platform</span><strong>Quarter Game Station</strong></div>' +
      '<div class="ir-st-credit-meta"><span>Kontroler</span><strong>Quarter Controller Realtime</strong></div>' +
      '<div class="ir-st-credit-meta"><span>Format PIN</span><strong>IR-XXXXXX</strong></div>';
    devSec.appendChild(devCard);

    container.append(infoSec, mapSec, lobSec, kbSec, devSec);
  }

  const g = G();
  if (g && !rmOn()) {
    g.fromTo(container.children, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.24, stagger: 0.03, ease: 'power3.out', clearProps: 'opacity,transform' });
  }
}

let toastTimer = 0;
function showToast(msg) {
  const t = document.getElementById('irStToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-show'), 1900);
}

let confirmCb = null;
function openConfirm(title, desc, onOk) {
  const m = document.getElementById('irStConfirm');
  if (!m) return onOk?.();
  document.getElementById('irStConfirmTitle').textContent = title;
  document.getElementById('irStConfirmDesc').textContent = desc;
  confirmCb = onOk;
  m.classList.remove('hidden');
}

function initSettingsUI() {
  const sheet = document.getElementById('sheetSettings');
  const nav = document.getElementById('irStNav');
  const pane = document.getElementById('irStPane');
  if (!sheet || !nav || !pane || sheet.dataset.wired) return;
  sheet.dataset.wired = '1';

  // Render category sidebar
  nav.innerHTML = '';
  CATS.forEach(c => {
    const b = el('button', 'ir-st-cat' + (c.id === activeCat ? ' is-active' : ''));
    b.type = 'button';
    b.dataset.cat = c.id;
    b.innerHTML = `<span class="ir-st-cat-ico">${ICONS[c.id]}</span><span>${c.label}</span>`;
    b.onclick = () => {
      activeCat = c.id;
      rebindKey = null;
      keyMsg = '';
      nav.querySelectorAll('.ir-st-cat').forEach(x => x.classList.toggle('is-active', x.dataset.cat === activeCat));
      renderCategory(pane, activeCat);
    };
    nav.appendChild(b);
  });

  renderCategory(pane, activeCat);

  // Global reset with inline modal (no alert/confirm)
  document.getElementById('irStResetAll')?.addEventListener('click', () => {
    openConfirm(
      'Reset All Settings?',
      'This restores every setting across all categories back to default values.',
      () => { resetAllSettings(); notifySideEffects('*'); renderCategory(pane, activeCat); showToast('All settings restored to default'); }
    );
  });

  document.getElementById('irStConfirmCancel')?.addEventListener('click', () => {
    confirmCb = null;
    document.getElementById('irStConfirm')?.classList.add('hidden');
  });
  document.getElementById('irStConfirmOk')?.addEventListener('click', () => {
    const fn = confirmCb;
    confirmCb = null;
    document.getElementById('irStConfirm')?.classList.add('hidden');
    fn?.();
  });

  // Keyboard rebinding capture with conflict detection
  addEventListener('keydown', e => {
    if (!rebindKey || sheet.classList.contains('hidden')) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape') {
      rebindKey = null;
      renderCategory(pane, 'controls');
      return;
    }
    const keys = { ...getSettings().controls.keys };
    const conflict = Object.entries(keys).find(([act, code]) => act !== rebindKey && code === e.code);
    if (conflict) {
      keyMsg = `Conflict: ${fmtKey(e.code)} is already bound to ${KEY_LABELS[conflict[0]]}.`;
    } else {
      keys[rebindKey] = e.code;
      setSetting('controls.keys', keys);
      notifySideEffects('controls.keys');
      keyMsg = `Bound ${KEY_LABELS[rebindKey]} to ${fmtKey(e.code)}.`;
      rebindKey = null;
    }
    renderCategory(pane, 'controls');
  }, true);

  // Keep legacy menu.js reduced motion button synced if triggered externally
  onSettingsChange((_, path) => {
    if (path === 'accessibility.reducedMotion' && activeCat === 'accessibility') {
      // avoid thrashing on slider drag; already updated inline
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSettingsUI, { once: true });
else initSettingsUI();
