import { renderSteeringWheel } from './steering-wheels.js';
import { connectRoom, makePlayerId } from './network.js';
import { CARS, getCarById, isManualCar } from './cars.js';

const $ = id => document.getElementById(id);
const TRACKS = [
  { id: 'goy-city', name: 'GOY CITY' },
  { id: 'coastline-loop', name: 'COASTLINE LOOP' },
  { id: 'volcano-drift', name: 'VOLCANO DRIFT' },
  { id: 'coral-harbor', name: 'CORAL HARBOR' },
  { id: 'palm-sprint', name: 'PALM SPRINT' }
];
const MODES = [
  { id: 'grand-prix', name: 'GRAND PRIX' },
  { id: 'time-trial', name: 'TIME TRIAL' },
  { id: 'knockout', name: 'KNOCKOUT' },
  { id: 'drift-battle', name: 'DRIFT BATTLE' }
];

let room = new URLSearchParams(location.search).get('room') || '';
let net = null;
const playerId = makePlayerId();
let name = 'RACER';
let speedKmh = 0;
let currentCar = CARS[0];
let steerMode = 'wheel'; // 'wheel' | 'arrows' | 'dpad'
let wheelPointer = null;
let arrowLeft = 0;
let arrowRight = 0;

// 4-player + 1-host & Captain lobby state
let mySlot = 1;
let myStartPos = 1;
let isCaptain = true; // Updated authoritatively by host lobby-state
let isReady = false;
let focusKey = 'car'; // 'car' | 'arena' | 'pos' | 'start'
let trackIdx = 0;
let modeIdx = 0;
let lobbyPlayers = [];
let takenCars = {}; // carId -> slot number
let takenPositions = {}; // startPos -> slot number

const state = {
  steer: 0,
  throttle: 0,
  brake: 0,
  clutch: 0,
  drift: false,
  nitro: false,
  shift: 0
};

if ($('roomInput')) $('roomInput').value = room;
const status = s => { const el = $('joinStatus'); if (el) el.textContent = s; };
const sendInput = () => {
  net?.send('player-input', { id: playerId, name, carId: currentCar.id, input: { ...state } });
};
const sendNav = (action, focus = focusKey) => {
  net?.send('controller-nav', { id: playerId, action, focus, carId: currentCar.id, startPos: myStartPos });
};

function applyCar(carOrId) {
  const c = typeof carOrId === 'string' ? getCarById(carOrId) : (carOrId || currentCar);
  currentCar = c;
  const isMan = isManualCar(c);

  // Sync unique per-car steering wheel design
  const _swEl = $('steerWheel');
  if (_swEl && typeof renderSteeringWheel === 'function') _swEl.innerHTML = renderSteeringWheel(c.id);

  // Sync transmission controls
  $('shiftRow')?.classList.toggle('hidden', !isMan);
  $('clutchBtn')?.classList.toggle('hidden', !isMan);
  if (!isMan) state.clutch = 0;

  // Sync exact per-car /KM/H readout & header badge
  if ($('carColorDot')) $('carColorDot').style.background = c.color || '#ff5a3c';
  if ($('carNameLabel')) $('carNameLabel').textContent = c.name.toUpperCase();
  if ($('speedMaxReadout')) $('speedMaxReadout').textContent = String(c.top_speed);
  if ($('gearReadout')) $('gearReadout').textContent = isMan ? 'G1' : 'D';
  updateSpeedUI(speedKmh);

  // Sync lobby card
  if ($('lpCarDot')) $('lpCarDot').style.background = c.color || '#ff5a3c';
  if ($('lpCarVal')) $('lpCarVal').textContent = c.name.toUpperCase();
  if ($('lpCarSpec')) $('lpCarSpec').textContent = `${isMan ? 'MAN' : 'AUTO'} · ${c.top_speed} KM/H`;
}

function updateSpeedUI(kmh) {
  speedKmh = Math.max(0, Number(kmh) || 0);
  const top = currentCar?.top_speed || 188;
  if ($('speedReadout')) $('speedReadout').textContent = String(Math.round(speedKmh)).padStart(3, '0');
  if ($('speedMaxReadout')) $('speedMaxReadout').textContent = String(top);
  if ($('speedBarFill')) $('speedBarFill').style.width = `${Math.min(100, (speedKmh / top) * 100).toFixed(1)}%`;
}

function renderLobbyUI() {
  if ($('slotBadge')) $('slotBadge').textContent = `P${mySlot}/4`;
  $('captainBadge')?.classList.toggle('hidden', !isCaptain);

  // Slot chips P1..P4
  const slotWrap = $('lpSlots');
  if (slotWrap) {
    const bySlot = new Map((lobbyPlayers || []).map(p => [p.slot, p]));
    const dots = [1, 2, 3, 4].map(i => {
      const p = bySlot.get(i);
      const cls = ['lp-dot'];
      if (p) cls.push('active');
      if (p?.isCaptain) cls.push('captain');
      return `<span class="${cls.join(' ')}">${p?.isCaptain ? '★' : ''}P${i}</span>`;
    }).join('');
    slotWrap.innerHTML = `<span class="lp-host">${isCaptain ? '★ HOST' : 'JOIN #1=HOST'}</span>${dots}`;
  }

  // Host: CAR + ARENA + POSITION | Non-host: CAR + POSITION
  $('rowArena')?.classList.toggle('hidden', !isCaptain);
  const rows = [
    ['rowCar', 'car', false],
    ['rowArena', 'arena', !isCaptain],
    ['rowPos', 'pos', false]
  ];
  for (const [id, key, locked] of rows) {
    const el = $(id);
    if (!el) continue;
    el.classList.toggle('focused', focusKey === key);
    el.classList.toggle('locked', locked);
  }
  if ($('lpArenaVal')) $('lpArenaVal').textContent = (TRACKS[trackIdx]?.name || 'GOY CITY');
  if ($('lpPosVal')) $('lpPosVal').textContent = `P${myStartPos}`;

  const cta = $('lpActionBtn');
  if (cta) {
    if (isCaptain) {
      cta.textContent = 'START RACE';
      cta.classList.remove('ready-mode');
    } else {
      cta.textContent = isReady ? 'READY ✓' : 'READY';
      cta.classList.toggle('ready-mode', isReady);
    }
  }
}

function applyLobbySnapshot(snap) {
  if (!snap) return;
  lobbyPlayers = snap.players || [];
  takenCars = snap.takenCars || {};
  takenPositions = snap.takenPositions || {};
  const me = lobbyPlayers.find(p => p.id === playerId);
  if (me) {
    mySlot = me.slot || mySlot;
    myStartPos = me.startPos || myStartPos;
    isCaptain = !!me.isCaptain;
    isReady = !!me.ready;
    if (me.carId && me.carId !== currentCar.id) applyCar(me.carId);
  } else {
    isCaptain = snap.captainId === playerId;
  }
  const ti = TRACKS.findIndex(t => t.id === snap.trackId);
  if (ti >= 0) trackIdx = ti;
  const mi = MODES.findIndex(m => m.id === snap.modeId);
  if (mi >= 0) modeIdx = mi;
  if (focusKey === 'mode' || (!isCaptain && focusKey === 'arena')) focusKey = 'car';
  renderLobbyUI();
}

// ---------- HOLD BUTTONS (no text, pure SVG) ----------
function bindHold(id, key, isBool = false) {
  const el = $(id);
  if (!el) return;
  const down = e => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    state[key] = isBool ? true : 1;
    el.classList.add('active');
    sendInput();
  };
  const up = () => {
    state[key] = isBool ? false : 0;
    el.classList.remove('active');
    sendInput();
  };
  el.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
bindHold('gasBtn', 'throttle');
bindHold('brakeBtn', 'brake');
bindHold('clutchBtn', 'clutch');
bindHold('driftBtn', 'drift', true);
bindHold('nitroBtn', 'nitro', true);

function bindShift(id, dir) {
  const el = $(id);
  if (!el) return;
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    if (!isManualCar(currentCar)) return;
    state.shift = dir;
    el.classList.add('active');
    sendInput();
    state.shift = 0;
  });
  const up = () => el.classList.remove('active');
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
bindShift('gearUpBtn', 1);
bindShift('gearDownBtn', -1);

// ---------- 3-WAY MODE SWITCH: WHEEL / ARROWS / D-PAD ----------
function setSteerMode(mode) {
  steerMode = ['wheel', 'arrows', 'dpad'].includes(mode) ? mode : 'wheel';
  $('steerWheelWrap')?.classList.toggle('hidden', steerMode !== 'wheel');
  $('steerArrows')?.classList.toggle('hidden', steerMode !== 'arrows');
  $('steerDpad')?.classList.toggle('hidden', steerMode !== 'dpad');
  $('drivePanel')?.classList.toggle('hidden', steerMode === 'dpad');
  $('lobbyPanel')?.classList.toggle('hidden', steerMode !== 'dpad');

  $('modeWheelBtn')?.classList.toggle('active', steerMode === 'wheel');
  $('modeArrowsBtn')?.classList.toggle('active', steerMode === 'arrows');
  $('modeDpadBtn')?.classList.toggle('active', steerMode === 'dpad');

  wheelPointer = null;
  arrowLeft = 0;
  arrowRight = 0;
  state.steer = 0;
  const sw = $('steerWheel');
  if (sw) sw.style.transform = 'rotate(0deg)';
  $('steerLeftBtn')?.classList.remove('active');
  $('steerRightBtn')?.classList.remove('active');
  sendInput();
}
$('modeWheelBtn')?.addEventListener('click', () => setSteerMode('wheel'));
$('modeArrowsBtn')?.addEventListener('click', () => setSteerMode('arrows'));
$('modeDpadBtn')?.addEventListener('click', () => setSteerMode('dpad'));

// ---------- GT STEERING WHEEL ----------
const wheel = $('steerWheel');
let wheelStartAng = 0;
let wheelDeg = 0;
const getWheelAng = e => {
  const r = wheel.getBoundingClientRect();
  return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
};
const applyWheelDeg = d => {
  wheelDeg = Math.max(-105, Math.min(105, d));
  wheel.style.transform = `rotate(${wheelDeg.toFixed(1)}deg)`;
  wheel.setAttribute('aria-valuenow', String(Math.round((wheelDeg / 105) * 100)));
  state.steer = wheelDeg / 105;
  sendInput();
};
if (wheel) {
  wheel.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (wheelPointer !== null) return;
    wheelPointer = e.pointerId;
    wheel.setPointerCapture?.(e.pointerId);
    wheelStartAng = getWheelAng(e) - wheelDeg;
  });
  wheel.addEventListener('pointermove', e => {
    if (wheelPointer !== e.pointerId) return;
    let d = getWheelAng(e) - wheelStartAng;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    applyWheelDeg(d);
  });
  const releaseWheel = e => {
    if (e.pointerId !== undefined && wheelPointer !== e.pointerId) return;
    wheelPointer = null;
    applyWheelDeg(0);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => wheel.addEventListener(ev, releaseWheel));
  wheel.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- LEFT / RIGHT ARROW ANALOG ----------
function bindArrow(id, isRight) {
  const el = $(id);
  if (!el) return;
  const sync = () => { state.steer = arrowRight - arrowLeft; sendInput(); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    if (isRight) arrowRight = 1; else arrowLeft = 1;
    el.classList.add('active');
    sync();
  });
  const up = () => {
    if (isRight) arrowRight = 0; else arrowLeft = 0;
    el.classList.remove('active');
    sync();
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('contextmenu', e => e.preventDefault());
}
bindArrow('steerLeftBtn', false);
bindArrow('steerRightBtn', true);

// ---------- ANALOG D-PAD (CAR / ARENA / MODE / READY / START) ----------
function getNavRows() {
  return isCaptain ? ['car', 'arena', 'pos'] : ['car', 'pos'];
}
function handleDpadAction(dir) {
  const rows = getNavRows();
  if (dir === 'up' || dir === 'down') {
    const idx = Math.max(0, rows.indexOf(focusKey));
    focusKey = rows[(idx + (dir === 'down' ? 1 : -1) + rows.length) % rows.length];
    renderLobbyUI();
    sendNav(dir, focusKey);
    return;
  }
  if (dir === 'left' || dir === 'right') {
    const step = dir === 'right' ? 1 : -1;
    if (focusKey === 'car') {
      const ci = Math.max(0, CARS.findIndex(c => c.id === currentCar.id));
      for (let i = 1; i <= CARS.length; i++) {
        const cand = CARS[(ci + step * i + CARS.length) % CARS.length];
        const ownerSlot = takenCars[cand.id];
        if (!ownerSlot || ownerSlot === mySlot) { applyCar(cand); break; }
      }
    } else if (focusKey === 'arena' && isCaptain) {
      trackIdx = (trackIdx + step + TRACKS.length) % TRACKS.length;
    } else if (focusKey === 'pos') {
      for (let i = 1; i <= 4; i++) {
        const cand = ((myStartPos - 1 + step * i + 40) % 4) + 1;
        const ownerSlot = takenPositions[cand];
        if (!ownerSlot || ownerSlot === mySlot) { myStartPos = cand; break; }
      }
    }
    renderLobbyUI();
    sendNav(dir, focusKey);
    return;
  }
  if (dir === 'ok') {
    if (isCaptain) {
      sendNav('ok', 'start');
    } else {
      isReady = !isReady;
      renderLobbyUI();
      sendNav('ready', focusKey);
    }
  }
}

[['dpadUp', 'up'], ['dpadDown', 'down'], ['dpadLeft', 'left'], ['dpadRight', 'right'], ['dpadOk', 'ok']].forEach(([id, dir]) => {
  const el = $(id);
  if (!el) return;
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('active');
    handleDpadAction(dir);
  });
  const up = () => el.classList.remove('active');
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, up));
  el.addEventListener('contextmenu', e => e.preventDefault());
});

// Direct tap on lobby rows
['rowCar', 'rowArena', 'rowPos'].forEach(id => {
  $(id)?.addEventListener('click', () => {
    const key = $(id).dataset.focus;
    if (!isCaptain && key === 'arena') return;
    focusKey = key;
    renderLobbyUI();
  });
});
$('lpActionBtn')?.addEventListener('click', () => handleDpadAction('ok'));

// ---------- CONNECTION ----------
function statusText(s) {
  $('joinScreen')?.classList.remove('hidden');
  $('controlScreen')?.classList.add('hidden');
  status(s);
}

applyCar(CARS[0]);
renderLobbyUI();

$('joinForm')?.addEventListener('submit', e => {
  e.preventDefault();
  room = $('roomInput').value.trim().toUpperCase();
  name = $('nameInput').value.trim() || 'RACER';
  if (room.length !== 6) { status('Kode room harus 6 karakter.'); return; }
  net = connectRoom(room, (type, p) => {
    if (type === 'room-full' && p?.id === playerId) {
      net?.close();
      net = null;
      statusText(p.message || 'Room penuh (maks. 4 player + 1 host).');
      return;
    }
    if (type === 'lobby') {
      applyLobbySnapshot(p);
    }
    if (type === 'state' && p) {
      const mine = p.targetId === playerId ? p : (p.states && p.states[playerId] ? p.states[playerId] : null);
      if (!mine) return;
      if (mine.carId && mine.carId !== currentCar.id) applyCar(mine.carId);
      const kmh = mine.speedKmh !== undefined ? mine.speedKmh : (mine.speed || 0) * 3.6;
      updateSpeedUI(kmh);
      if ($('gearReadout')) $('gearReadout').textContent = isManualCar(currentCar) ? `G${mine.gear || 1}` : 'D';
    }
    if (type === 'start') {
      const myInfo = p?.playerCars && p.playerCars[playerId];
      if (myInfo?.carId && myInfo.carId !== currentCar.id) applyCar(myInfo.carId);
      setSteerMode('wheel');
    }
    if (type === 'pause') { status(p.paused ? 'Race paused' : 'Race resumed'); }
    if (type === 'finish') { status('Race finished'); }
  }, connectionStatus => {
    if (connectionStatus === 'SUBSCRIBED') {
      net.send('player-join', { id: playerId, name, carId: currentCar.id, startPos: myStartPos });
      $('joinScreen').classList.add('hidden');
      $('controlScreen').classList.remove('hidden');
      $('connectedLabel').textContent = `CONNECTED · ${name.toUpperCase()}`;
      setSteerMode('dpad'); // Start in D-pad lobby mode so players can pick car/arena/mode right away
    } else if (connectionStatus === 'CHANNEL_ERROR' || connectionStatus === 'TIMED_OUT') {
      statusText('Koneksi gagal. Periksa internet dan kode room.');
    }
  });
});

const leaveRoom = () => { net?.send('player-leave', { id: playerId }); };
window.addEventListener('pagehide', leaveRoom);
$('pauseRemote')?.addEventListener('click', () => net?.send('race-pause', { paused: true, by: playerId }));
$('disconnectBtn')?.addEventListener('click', () => { leaveRoom(); net?.close(); location.href = 'controller.html'; });
setInterval(() => { if (net && steerMode !== 'dpad') sendInput(); }, 100);


/* === FULLSCREEN & LANDSCAPE GATE === */
(function initFullscreenGate() {
  const gate = document.getElementById('fsGate');
  const msg = document.getElementById('fsGateMsg');
  const skipBtn = document.getElementById('fsGateSkip');
  if (!gate) return;

  const isMobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  let userDismissed = false;
  let wasLandscape = window.innerWidth >= window.innerHeight;
  let busy = false;

  const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const isLandscape = () => window.innerWidth >= window.innerHeight;

  function updateGate() {
    if (!isMobile || userDismissed) {
      gate.classList.add('hidden');
      return;
    }
    const land = isLandscape();
    const fs = isFullscreen();
    if (land && fs) {
      gate.classList.add('hidden');
      return;
    }
    gate.classList.remove('hidden');
    if (!land && !fs) {
      msg.textContent = 'Sentuh layar untuk masuk fullscreen & putar HP ke posisi mendatar.';
    } else if (!land) {
      msg.textContent = 'Putar HP ke posisi mendatar (landscape) agar kendali tidak terpotong.';
    } else {
      msg.textContent = 'Sentuh layar untuk masuk mode fullscreen agar browser tidak mengganggu.';
    }
    skipBtn?.classList.remove('hidden');
  }

  async function requestFSAndLandscape() {
    if (busy) return;
    busy = true;
    try {
      const el = document.documentElement;
      if (!isFullscreen()) {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch (_) {}
    try {
      if (screen.orientation?.lock) await screen.orientation.lock('landscape');
    } catch (_) {}
    userDismissed = true;
    gate.classList.add('hidden');
    busy = false;
  }

  gate.addEventListener('click', (e) => {
    if (e.target === skipBtn) return;
    requestFSAndLandscape();
  });
  gate.addEventListener('touchend', (e) => {
    if (e.target === skipBtn) return;
    e.preventDefault();
    requestFSAndLandscape();
  }, { passive: false });
  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    userDismissed = true;
    gate.classList.add('hidden');
  });

  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => {
    document.addEventListener(ev, () => {
      if (!isFullscreen()) userDismissed = false;
      updateGate();
    });
  });
  ['orientationchange', 'resize'].forEach(ev => {
    window.addEventListener(ev, () => {
      const land = isLandscape();
      if (wasLandscape && !land) userDismissed = false;
      wasLandscape = land;
      updateGate();
    });
  });

  updateGate();
})();
