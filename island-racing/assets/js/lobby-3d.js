// Live 3D Main Menu for Island Racing
// Reuses the actual Island Racing 3D island track (SoloScene + TRACKS)
// and showcases a random genuine 3D vehicle model (CARS + buildCarModel).
// Zero characters, zero drivers, zero external backdrop images.
import * as THREE from 'https://esm.sh/three@0.180.0';
import { TRACKS, buildTrack, pointAt } from './solo-core.js';
import { SoloScene } from './solo-scene.js';
import { CARS } from './cars.js';
import { buildCarModel } from './car-models.js';

// ---- Shared Performance Utilities (Visibility, DPR Cap, FPS Cap, Dev Stats) ----
const __isCoarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const __irPixelRatio = () => {
  const g = typeof window !== 'undefined' ? window.__irSettings?.graphics : null;
  const userCap = (g && Number.isFinite(g.renderScale)) ? g.renderScale : (__isCoarse ? 1.5 : 1.75);
  return Math.max(0.5, Math.min(window.devicePixelRatio || 1, userCap));
};
const __irMinFrameMs = () => {
  const fps = Number(window.__irSettings?.graphics?.fpsLimit);
  if (!Number.isFinite(fps) || fps <= 0) return 0; // unlimited
  return 1000 / Math.max(24, Math.min(144, fps));
};
let __irPageHidden = typeof document !== 'undefined' ? document.hidden : false;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { __irPageHidden = document.hidden; });
}
const __irPerfStats = (typeof window !== 'undefined') ? (window.__irPerfStats = {
  activeView: 'none', drawCalls: 0, triangles: 0, cachedCars: 0, pixelRatio: 1
}) : { activeView: 'none', drawCalls: 0, triangles: 0, cachedCars: 0, pixelRatio: 1 };
const __recordRenderStats = (view, renderer) => {
  if (!renderer?.info?.render) return;
  __irPerfStats.activeView = view;
  __irPerfStats.drawCalls = renderer.info.render.calls;
  __irPerfStats.triangles = renderer.info.render.triangles;
  __irPerfStats.pixelRatio = renderer.getPixelRatio();
};


function ensureMenuChrome() {
  const menu = document.getElementById('menuScreen');
  if (!menu) return;

  // Replace title block with bold retro-arcade ISLAND RACING emblem (upper-left)
  const logo = document.getElementById('logo');
  if (logo && logo.dataset.arcadeStyled !== '1') {
    logo.dataset.arcadeStyled = '1';
    logo.innerHTML =
      '<div class="ir-logo-wrap" aria-label="Island Racing">' +
        '<svg class="ir-flag ir-flag-l" viewBox="0 0 60 56" aria-hidden="true">' +
          '<defs><clipPath id="irFlagClipL"><rect x="10" y="6" width="44" height="30" rx="4"/></clipPath></defs>' +
          '<line x1="8" y1="6" x2="8" y2="52" stroke="#06142e" stroke-width="6" stroke-linecap="round"/>' +
          '<line x1="8" y1="6" x2="8" y2="52" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>' +
          '<g clip-path="url(#irFlagClipL)">' +
            '<rect x="10" y="6" width="44" height="30" fill="#ffffff"/>' +
            '<rect x="10" y="6" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="32" y="6" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="21" y="16" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="43" y="16" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="10" y="26" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="32" y="26" width="11" height="10" fill="#0b1730"/>' +
          '</g>' +
          '<rect x="10" y="6" width="44" height="30" rx="4" fill="none" stroke="#06142e" stroke-width="3.5"/>' +
        '</svg>' +
        '<svg class="ir-logo-svg" viewBox="0 0 420 148" role="img" aria-label="ISLAND RACING">' +
          '<defs>' +
            '<linearGradient id="irGoldGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#fffef2"/>' +
              '<stop offset="50%" stop-color="#ffe645"/>' +
              '<stop offset="100%" stop-color="#ff9f14"/>' +
            '</linearGradient>' +
            '<linearGradient id="irFireGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#ffe84d"/>' +
              '<stop offset="48%" stop-color="#ff7d14"/>' +
              '<stop offset="100%" stop-color="#e62b12"/>' +
            '</linearGradient>' +
            '<filter id="irLogoShadow" x="-10%" y="-10%" width="120%" height="135%">' +
              '<feDropShadow dx="0" dy="6" stdDeviation="0" flood-color="#06142e" flood-opacity="1"/>' +
              '<feDropShadow dx="0" dy="10" stdDeviation="6" flood-color="#000000" flood-opacity="0.45"/>' +
            '</filter>' +
          '</defs>' +
          '<g filter="url(#irLogoShadow)">' +
            '<text x="210" y="62" text-anchor="middle" font-family="Titan One, Fredoka, Poppins, sans-serif" font-size="60" font-weight="900" letter-spacing="2" fill="url(#irGoldGrad)" stroke="#06142e" stroke-width="14" stroke-linejoin="round" paint-order="stroke fill">ISLAND</text>' +
            '<text x="210" y="128" text-anchor="middle" font-family="Titan One, Fredoka, Poppins, sans-serif" font-size="70" font-weight="900" letter-spacing="2" fill="url(#irFireGrad)" stroke="#06142e" stroke-width="16" stroke-linejoin="round" paint-order="stroke fill">RACING</text>' +
          '</g>' +
        '</svg>' +
        '<svg class="ir-flag ir-flag-r" viewBox="0 0 60 56" aria-hidden="true">' +
          '<defs><clipPath id="irFlagClipR"><rect x="6" y="6" width="44" height="30" rx="4"/></clipPath></defs>' +
          '<line x1="52" y1="6" x2="52" y2="52" stroke="#06142e" stroke-width="6" stroke-linecap="round"/>' +
          '<line x1="52" y1="6" x2="52" y2="52" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>' +
          '<g clip-path="url(#irFlagClipR)">' +
            '<rect x="6" y="6" width="44" height="30" fill="#ffffff"/>' +
            '<rect x="6" y="6" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="28" y="6" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="17" y="16" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="39" y="16" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="6" y="26" width="11" height="10" fill="#0b1730"/>' +
            '<rect x="28" y="26" width="11" height="10" fill="#0b1730"/>' +
          '</g>' +
          '<rect x="6" y="6" width="44" height="30" rx="4" fill="none" stroke="#06142e" stroke-width="3.5"/>' +
        '</svg>' +
      '</div>';
  }

  // Smooth vector SVG icons (non-pixelated)
  const SMOOTH_ICONS = {
    playBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3v18"/><path d="M5 4h11l-2.2 4.5L16 13H5z" fill="currentColor" fill-opacity="0.22"/></svg>',
    garageBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-3v-7H7v7H4a1 1 0 0 1-1-1z"/><path d="M10 17h4" stroke-width="2.2"/><path d="M9.5 14h5" stroke-width="1.8"/></svg>',
    settingsBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 .92-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 .92 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51.92H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51.92z"/></svg>',
    qgsMenuExitBtn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>'
  };

  // Menu utama: strictly 4 buttons (PLAY RACE, GARAGE, SETTINGS, EXIT)
  for (const id of ['trackBtn', 'createRoomBtn', 'boardBtn', 'exitBtn']) {
    const el = $(id);
    if (el) el.remove();
  }
  const exitBtn = $('qgsMenuExitBtn');
  if (exitBtn && !exitBtn.dataset.irWired) {
    exitBtn.dataset.irWired = '1';
    exitBtn.addEventListener('click', () => {
      if (window.parent !== window) window.parent.postMessage({ type: 'qgs-exit' }, '*');
      else { window.close(); history.back(); }
    });
  }
  for (const [id, svg] of Object.entries(SMOOTH_ICONS)) {
    const btn = $(id);
    if (!btn) continue;
    btn.classList.add('ir-rbtn');
    if (id === 'playBtn') btn.classList.add('is-primary');
    if (id === 'qgsMenuExitBtn') btn.classList.add('is-exit');
    const ico = btn.querySelector('.ico');
    if (ico) {
      ico.classList.add('ir-ico-smooth');
      ico.innerHTML = svg;
    }
    const labelSpan = btn.querySelector(':scope > span');
    if (labelSpan) {
      const small = labelSpan.querySelector('small');
      if (small) small.remove();
      labelSpan.classList.add('ir-rbtn-label');
    }
  }
}

// Satu renderer untuk semua layar menu; kanvas dipindah ke layar yang sedang aktif.
const SCREENS = ['sheetTracks','sheetBoard','lobbyScreen','mpSetupScreen','menuScreen'];
const $ = id => document.getElementById(id);
const LIST = Object.entries(TRACKS).map(([k, v]) => ({ ...v, id: k, theme: v.theme || k }));
function initStage() {
  const menu = $('menuScreen');
  if (!menu || menu.dataset.live3d) return;
  menu.dataset.live3d = '1';
  ensureMenuChrome();
  $('playBtn')?.parentElement.classList.add('ir-nav');
  const canvas = document.createElement('canvas');
  canvas.className = 'ir-stage';
  let world, track, trackId, room, roomCars, cars = [], key = '', spin = .6, drag = null;
  const norm = v => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, ""), byName = (list, text) => list.find(x => norm(x.name || x.id) === norm(text)) || list[0];
  const showroom = () => {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x0a1224); sc.environment = world.scene.environment;
    const add = (geo, o, y = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(o)); m.position.y = y; sc.add(m); return m; };
    add(new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2), { color: 0x18223a, metalness: .85, roughness: .22 }, -.42);
    add(new THREE.CylinderGeometry(5.6, 5.9, .4, 64), { color: 0x222c44, metalness: .7, roughness: .25 }, -.2);
    for (const [r, y] of [[5.65, .02], [6.6, -.38], [13, 7]]) add(new THREE.TorusGeometry(r, .07, 8, 96).rotateX(Math.PI / 2), { emissive: 0x1f8bff, emissiveIntensity: 2 }, y);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; add(new THREE.BoxGeometry(.7, 8, .7), { color: 0x2b3650, metalness: .6, roughness: .4 }, 3.5).position.set(Math.cos(a) * 16, 3.5, Math.sin(a) * 16); }
    const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(6, 12, 8);
    const blue = new THREE.PointLight(0x2f8cff, 90); blue.position.set(-7, 4, -5);
    sc.add(new THREE.HemisphereLight(0xbcd4ff, 0x101828, 1.1), sun, blue);
    return sc;
  };
  (window.__irRelease ||= []).push(() => {
    cars.forEach(c => c.removeFromParent()); cars = []; world?.dispose(); world = track = room = null; trackId = ''; key = '';
  });
  const loadWorld = t => {
    cars.forEach(c => c.removeFromParent()); cars = []; world?.dispose();
    track = buildTrack(t); trackId = t.id; room = null;
    world = new SoloScene(canvas, track, t.theme || t.id);
    world.scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x7c6a4a, .8));
  };
  const idx = () => Math.floor(track.N * .14);
  const point = () => pointAt(track, idx());
  const place = (mode, ids) => {
    cars.forEach(c => c.removeFromParent());
    const p = point(), [tx, tz] = track.tan[idx()], rx = tz, rz = -tx, yaw = Math.atan2(tx, tz);
    cars = ids.map((c, i) => {
      const g = buildCarModel(c);
      if (mode === 'show') { room.add(g); return g; }
      const off = mode === 'multi' ? (i - 1.5) * 3.9 : mode === 'board' ? [0, -4.6, 4.6][i] : 0;
      const high = mode === 'board' ? [2.2, 1.4, 1][i] : 0, y = (p.y || 0) + .08;
      g.position.set(p.x + rx * off, y + high, p.z + rz * off);
      g.rotation.y = yaw + Math.PI + (mode === 'main' ? .7 : .25);
      if (high) { const box = new THREE.Mesh(new THREE.BoxGeometry(4.2, high, 5), new THREE.MeshStandardMaterial({ color: [0xd9a62e, 0xaab4c2, 0xb4713d][i], roughness: .5 })); box.position.y = -high / 2; g.add(box); }
      world.scene.add(g); return g;
    });
  };
  // Garage drag rotation is handled exclusively by initGarage3DStudio on #garage3DCanvas.
  addEventListener('pointermove', e => { if (drag !== null) { spin += (e.clientX - drag) * .01; drag = e.clientX; } });
  addEventListener('pointerup', () => drag = null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0, w = 0, h = 0, warmupFrames = 0, loaderDone = false;
  const loader = window.__irLoader;
  const tick = now => {
    requestAnimationFrame(tick);
    if (__irPageHidden || window.__irBusy) return;
    const garageOpen = ($('sheetGarage') && !$('sheetGarage').classList.contains('hidden')) || ($('sheetSettings') && !$('sheetSettings').classList.contains('hidden')) || ($('sheetSolo') && !$('sheetSolo').classList.contains('hidden'));
    if (garageOpen) {
      if (canvas.style.display !== 'none') canvas.style.display = 'none';
      return;
    }
    if (canvas.style.display === 'none') canvas.style.display = '';
    const id = SCREENS.find(s => $(s) && !$(s).classList.contains('hidden'));
    if (!id || now - last < 30) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const host = $(id);
    if (canvas.parentElement !== host) { host.prepend(canvas); w = 0; }
    const t = byName(LIST, $('chipTrack')?.textContent);
    if (t.id !== trackId) {
      loader?.set(84, 'MEMBANGUN SIRKUIT 3D...');
      loadWorld(t); key = ''; w = 0;
      canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], 500);
    }
    const mode = id === 'sheetGarage' || id === 'sheetSettings' ? 'show' : id === 'sheetBoard' ? 'board' : /lobby|mp/.test(id) ? 'multi' : 'main';
    const car = byName(CARS, id === 'sheetGarage' ? $('gName')?.textContent : $('chipCar')?.textContent);
    const list = mode === 'multi' || mode === 'board' ? [car, ...CARS.filter(c => c !== car)].slice(0, mode === 'multi' ? 4 : 3) : [car];
    const next = mode + list.map(c => c.id);
    if (next !== key) {
      key = next; room ||= showroom(); place(mode, list);
      if (!loaderDone) {
        loader?.set(92, 'MENYIAPKAN SHADER & MOBIL...');
        try { world.renderer.compile(world.scene, world.camera); } catch (_) {}
      }
    }
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) { w = canvas.clientWidth; h = canvas.clientHeight; world.resize(); }
    const cam = world.camera, tall = h > w;
    cam.fov = tall ? 62 : 46; cam.updateProjectionMatrix();
    const sway = calm ? 0 : Math.sin(now / 2400) * .4;
    if (mode === 'show') {
      if (drag === null && !calm) spin += dt * .18;
      cars[0].rotation.y = spin;
      cam.position.set(sway, 4.6, tall ? 21 : 14.5); cam.lookAt(0, tall ? -3 : -2.2, 0);
    } else {
      const p = point(), [tx, tz] = track.tan[idx()], rx = tz, rz = -tx;
      const back = (mode === 'main' ? 12.6 : 18) + (tall ? 8 : 0), side = sway, look = mode === 'main' && !tall ? 2.1 : 0;
      cam.position.set(p.x - tx * back + rx * side, (p.y || 0) + (mode === 'main' ? 4 : 5.5), p.z - tz * back + rz * side);
      cam.lookAt(p.x + rx * look, (p.y || 0) + (mode === 'main' ? 1.2 : .4), p.z + rz * look);
    }
    world.renderer.render(mode === 'show' ? room : world.scene, cam);
    if (!loaderDone) {
      warmupFrames++;
      if (warmupFrames === 1) loader?.set(97, 'OPTIMASI PERFORMA...');
      if (warmupFrames >= 2) {
        loaderDone = true;
        loader?.set(100, 'SIAP BALAPAN!');
        setTimeout(() => loader?.done(), 260);
      }
    }
  };
  requestAnimationFrame(tick);
  menu.classList.add('has-live-3d');
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initStage, { once: true });
else initStage();

// mathematically framed full-car visibility (65-75%), smooth drag inertia & idle rotation.
function initGarage3DStudio() {
  const canvas = document.getElementById('garage3DCanvas');
  const sheet = document.getElementById('sheetGarage');
  if (!canvas || !sheet || canvas.dataset.wired) return;
  canvas.dataset.wired = '1';

  let renderer = null, scene = null, camera = null, platform = null, carHolder = null;
  let currentCarId = '', desiredCar = CARS[0], currentFitSpan = 10.6;
  const carCache = new Map();
  const fitSpanCache = new Map();
  let spin = 0.66, vel = 0, dragging = false, lastX = 0, lastInteract = 0;
  let swapT = 1, lastW = 0, lastH = 0, built = false;
  const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const findCar = () => {
    const label = document.getElementById('gName')?.textContent || '';
    const k = norm(label);
    return CARS.find(c => norm(c.name) === k || norm(c.id) === k) || CARS[0];
  };

  // Procedural deep-navy architectural cyclorama gradient with subtle warm-red/blue horizon depth
  const makeCycloramaTex = () => {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 512;
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#050e1c');
    g.addColorStop(0.30, '#0b1e38');
    g.addColorStop(0.58, '#133156');
    g.addColorStop(0.75, '#193d68');
    g.addColorStop(0.89, '#0d1e36');
    g.addColorStop(1.0, '#071426');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 512);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Procedural dark metallic exhibition floor with subtle dual-tone pool reflection & seam rings
  const makeFloorTex = () => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(256, 256, 44, 256, 256, 256);
    g.addColorStop(0.0, '#1e426e');
    g.addColorStop(0.32, '#132a48');
    g.addColorStop(0.64, '#09182c');
    g.addColorStop(1.0, '#061120');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // Whisper of racing red ambient bounce on one rear quadrant
    const rg = ctx.createRadialGradient(340, 175, 10, 340, 175, 155);
    rg.addColorStop(0.0, 'rgba(229, 57, 53, 0.14)');
    rg.addColorStop(1.0, 'rgba(229, 57, 53, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 512);
    // Refined concentric architectural floor seam lines
    ctx.strokeStyle = 'rgba(191, 200, 211, 0.09)';
    ctx.lineWidth = 1.5;
    for (const r of [122, 174, 224]) {
      ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Exact aspect-aware camera distance so full car + stage ALWAYS fit cleanly without cropping
  const updateCamera = (w, h, force = false) => {
    if (!camera || !renderer) return;
    if (!force && w === lastW && h === lastH) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    const aspect = Math.max(0.65, w / Math.max(1, h));
    camera.aspect = aspect;
    const fov = aspect < 0.95 ? 40 : 34;
    camera.fov = fov;
    const halfFovTan = Math.tan(THREE.MathUtils.degToRad(fov) * 0.5);
    const distForWidth = (currentFitSpan * 0.5) / (halfFovTan * aspect);
    const distForHeight = 12.6;
    const dist = Math.max(distForHeight, distForWidth);
    camera.position.set(0, dist * 0.25, dist);
    camera.lookAt(0, 0.85, 0);
    camera.updateProjectionMatrix();
  };

  const ensureStudio = () => {
    if (built) return true;
    built = true;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      console.warn('[Garage3D] WebGL unavailable:', e);
      return false;
    }
    renderer.setPixelRatio(__irPixelRatio());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    // Selective shadow casting (key light + hero car + stage floor only)
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x081629);
    scene.fog = new THREE.FogExp2(0x081629, 0.014);

    camera = new THREE.PerspectiveCamera(34, 1.3, 0.1, 120);

    // Ambient + Hemisphere minimum fill + Directional key + Electric Blue & Racing Red rim accents
    scene.add(new THREE.AmbientLight(0x1f3350, 0.4));
    scene.add(new THREE.HemisphereLight(0xe6effa, 0x0d2038, 1.15));

    const key = new THREE.DirectionalLight(0xfffaf2, 2.55);
    key.position.set(6.5, 13, 9.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 32;
    key.shadow.camera.left = -7;
    key.shadow.camera.right = 7;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.bias = -0.0005;
    key.shadow.radius = 3;
    scene.add(key);

    const fillBlue = new THREE.DirectionalLight(0x88c1ff, 1.15);
    fillBlue.position.set(-9, 5, 6);
    scene.add(fillBlue);

    const rimBlue = new THREE.DirectionalLight(0x348fea, 1.45);
    rimBlue.position.set(-6, 5.5, -9);
    scene.add(rimBlue);

    // Subtle Racing Red accent rim light for AAA showroom contrast
    const rimRed = new THREE.PointLight(0xe53935, 36, 22, 1.6);
    rimRed.position.set(7.5, 3.2, -6.2);
    scene.add(rimRed);

    // Seamless deep-navy curved cyclorama
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 28, 20, 64, 1, true),
      new THREE.MeshBasicMaterial({ map: makeCycloramaTex(), side: THREE.BackSide })
    );
    wall.position.y = 8.6;
    scene.add(wall);

    // Dark metallic architectural studio floor (receives selective shadows)
    const studioFloor = new THREE.Mesh(
      new THREE.CircleGeometry(30, 72).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: makeFloorTex(), metalness: 0.48, roughness: 0.34 })
    );
    studioFloor.position.y = -0.22;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor);

    // Overhead architectural LED canopy (main softbox + twin subtle linear accents)
    const mainBox = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 3.6).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xecf4ff })
    );
    mainBox.position.set(0, 7.6, -0.5);
    scene.add(mainBox);

    const stripBlue = new THREE.Mesh(
      new THREE.PlaneGeometry(12.6, 0.18).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x7cbbfa, transparent: true, opacity: 0.72 })
    );
    stripBlue.position.set(0, 7.52, -4.1);
    scene.add(stripBlue);

    const stripRed = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 0.12).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe53935, transparent: true, opacity: 0.65 })
    );
    stripRed.position.set(0, 7.52, 2.9);
    scene.add(stripRed);

    // Hairline silver horizon accents along distant curved studio wall
    const archSilver = new THREE.MeshBasicMaterial({ color: 0xbfc8d3, transparent: true, opacity: 0.22 });
    for (const y of [1.9, 5.2]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(22.5, 0.026, 6, 96).rotateX(Math.PI / 2), archSilver);
      arc.position.y = y;
      scene.add(arc);
    }

    // Layered metallic circular rotating exhibition stage (balanced, never overpowers car)
    platform = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(4.68, 4.92, 0.13, 72),
      new THREE.MeshStandardMaterial({ color: 0x0b1c32, metalness: 0.76, roughness: 0.28 })
    );
    baseDisc.position.y = -0.15;
    baseDisc.receiveShadow = true;
    platform.add(baseDisc);

    const topDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(4.36, 4.46, 0.08, 72),
      new THREE.MeshStandardMaterial({ color: 0x122a48, metalness: 0.78, roughness: 0.24 })
    );
    topDisc.position.y = -0.04;
    topDisc.receiveShadow = true;
    platform.add(topDisc);

    // Brushed metallic silver outer & inner bezel rings
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xbfc8d3, metalness: 0.9, roughness: 0.22 });
    const outerBezel = new THREE.Mesh(new THREE.TorusGeometry(4.38, 0.028, 8, 84).rotateX(Math.PI / 2), silverMat);
    outerBezel.position.y = 0.005;
    platform.add(outerBezel);
    const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.015, 8, 84).rotateX(Math.PI / 2), silverMat);
    innerTrim.position.y = 0.004;
    platform.add(innerTrim);

    // Subtle Electric Blue primary recessed stage ring
    const blueRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.52, 0.024, 8, 84).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x348fea, emissive: 0x348fea, emissiveIntensity: 0.85 })
    );
    blueRing.position.y = -0.068;
    platform.add(blueRing);

    // Restrained Racing Red arc accents flanking front/rear edges of the stage
    const redRingMat = new THREE.MeshStandardMaterial({ color: 0xe53935, emissive: 0xe53935, emissiveIntensity: 0.95 });
    for (const rotZ of [0.35, Math.PI + 0.35]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(4.69, 0.022, 8, 36, Math.PI * 0.26).rotateX(Math.PI / 2), redRingMat);
      arc.position.y = -0.105;
      arc.rotation.y = rotZ;
      platform.add(arc);
    }

    carHolder = new THREE.Group();
    platform.add(carHolder);
    scene.add(platform);
    return true;
  };

  const swapCar = car => {
    if (!carHolder || !car || car.id === currentCarId) return;
    currentCarId = car.id;
    while (carHolder.children.length) carHolder.remove(carHolder.children[0]);
    let model = carCache.get(car.id);
    if (!model) {
      model = buildCarModel(car);
      model.traverse(obj => {
        if (obj.isMesh && obj.userData?.blob !== 'car') obj.castShadow = true;
      });
      const box = new THREE.Box3().setFromObject(model);
      if (isFinite(box.min.y)) model.position.y -= box.min.y;
      const size = new THREE.Vector3();
      box.getSize(size);
      fitSpanCache.set(car.id, Math.max(10.6, Math.hypot(size.x, size.z) * 1.24));
      carCache.set(car.id, model);
      __irPerfStats.cachedCars = carCache.size;
    }
    currentFitSpan = fitSpanCache.get(car.id) || 10.6;
    carHolder.add(model);
    swapT = 0;
    if (lastW > 0 && lastH > 0) updateCamera(lastW, lastH, true);
  };

  // Pointer drag rotation with smooth exponential inertia (mouse + touch)
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    lastX = e.clientX;
    vel = 0;
    lastInteract = performance.now();
    canvas.style.cursor = 'grabbing';
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    const step = dx * 0.011;
    spin += step;
    vel = step * 0.88;
    lastInteract = performance.now();
  });
  const endDrag = () => { dragging = false; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const gNameEl = document.getElementById('gName');
  if (gNameEl) {
    new MutationObserver(() => {
      desiredCar = findCar();
      if (built) swapCar(desiredCar);
    }).observe(gNameEl, { childList: true, characterData: true, subtree: true });
  }
  let roW = 0, roH = 0;
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(entries => {
      const cr = entries[0]?.contentRect;
      if (cr && cr.width > 0 && cr.height > 0) { roW = Math.round(cr.width); roH = Math.round(cr.height); }
    }).observe(canvas);
  }

  let lastTime = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = now => {
    requestAnimationFrame(tick);
    if (__irPageHidden || sheet.classList.contains('hidden')) return;
    const minMs = __irMinFrameMs();
    if (minMs > 0 && now - lastTime < minMs - 1) return;
    if (!ensureStudio() || !renderer) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000 || 0.016));
    lastTime = now;

    // Live graphics quality sync without recreating renderer
    const targetPr = __irPixelRatio();
    if (Math.abs(renderer.getPixelRatio() - targetPr) > 0.05) {
      renderer.setPixelRatio(targetPr);
      lastW = 0;
    }
    const wantShadows = (window.__irSettings?.graphics?.shadowQuality || 'low') !== 'off';
    if (renderer.shadowMap.enabled !== wantShadows) renderer.shadowMap.enabled = wantShadows;

    if (desiredCar && desiredCar.id !== currentCarId) swapCar(desiredCar);

    const w = roW || canvas.clientWidth || 640;
    const h = roH || canvas.clientHeight || 480;
    updateCamera(w, h);

    if (!dragging) {
      if (Math.abs(vel) > 0.0002) {
        spin += vel;
        vel *= Math.pow(0.04, dt);
      } else if (!calm && now - lastInteract > 2400) {
        spin += dt * 0.2;
      }
    }
    platform.rotation.y = spin;

    if (swapT < 1) {
      swapT = Math.min(1, swapT + dt * 3.6);
      const ease = 1 - Math.pow(1 - swapT, 3);
      carHolder.scale.setScalar(0.95 + 0.05 * ease);
    }

    renderer.render(scene, camera);
    __recordRenderStats('garage', renderer);
  };
  requestAnimationFrame(tick);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGarage3DStudio, { once: true });
else initGarage3DStudio();
