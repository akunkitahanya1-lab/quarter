import { RaceAudio } from './audio.js';
import { TRACKS, buildTrack, GRID_SLOTS, pointAt, SoloRace, DIFF } from './solo-core.js';
import { SoloScene } from './solo-scene.js';
import { drawShowroom } from './garage-2d.js';
import { thumb, pauseThumbs, resumeThumbs } from './thumbs.js';
import { connectRoom, makeRoomCode, formatGamePin, makePlayerId, loadCatalog, saveResult } from './network.js';
import { CARS, mergeCarCatalog, getCarById, isManualCar } from './cars.js';

const $ = id => document.getElementById(id);
const audio = new RaceAudio();
const screens = ['menuScreen', 'mpSetupScreen', 'lobbyScreen', 'gameScreen'];

let G = null;
(async () => {
  try { G = (await import('https://esm.sh/gsap@3.13.0')).gsap; } catch { G = null; }
})();

function animIn(el, opts = {}) {
  if (!el) return;
  if (G && typeof G.fromTo === 'function') {
    G.fromTo(
      el,
      { opacity: 0, y: opts.y ?? 18, scale: opts.scale ?? 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: opts.duration ?? 0.36, ease: 'power2.out', clearProps: 'transform,opacity' }
    );
  }
}

function show(id) {
  screens.forEach(s => {
    const el = $(s);
    if (el) el.classList.toggle('hidden', s !== id);
  });
  if (id === 'lobbyScreen') { try { resumeThumbs(); } catch {} renderLobbyArenas(); }
  if (id === 'mpSetupScreen') animIn($('mpSetupCard'), { y: 22, scale: 0.95, duration: 0.38 });
  if (id === 'lobbyScreen') animIn($('lobbyScreen')?.querySelector('.mp-lobby-layout'), { y: 16, scale: 0.98, duration: 0.36 });
}

const DEFAULT_TRACKS = [
  { id: 'goy-city', name: 'Goy City' },
  { id: 'coastline-loop', name: 'Coastline Loop' },
  { id: 'volcano-drift', name: 'Volcano Drift' },
  { id: 'coral-harbor', name: 'Coral Harbor' },
  { id: 'palm-sprint', name: 'Palm Sprint' }
];
const RACE_MODES = [
  { id: 'grand-prix', name: 'GRAND PRIX' },
  { id: 'time-trial', name: 'TIME TRIAL' },
  { id: 'knockout', name: 'KNOCKOUT' },
  { id: 'drift-battle', name: 'DRIFT BATTLE' }
];
const SLOT_COLORS = [0xff6b4a, 0x35d0f0, 0xf2c12e, 0x3ee080];

let net = null;
let room = '';
const hostId = makePlayerId();
const players = new Map();
let captainId = null;
let phase = 'lobby';
let catalog = { tracks: DEFAULT_TRACKS.slice(), cars: CARS.map(c => ({ ...c })) };
let scene = null;
let mpTrack = null;
let mpRace = null;
let mpRaces = new Map(); // id -> { race, player, carObj, slot, color }
let mpBots = [];
let mpMapCache = null;
let mpLaps = 3;
let raf = 0;
let lastSend = 0;
let startAt = 0;
let paused = false;
let finished = false;
let elapsed = 0;

// Room setup config chosen on #mpSetupScreen
let maxPlayers = 4;
let useBots = true;
let botCountCfg = 3;
let startPosCfg = 1;
let countdownActive = false;
let countdownTimer = 0;
let botDiff = 'normal'; // 'easy' | 'normal' | 'hard' (same as Stage Solo DIFF)
let trackId = 'goy-city';
let modeId = 'grand-prix';
let carId = 'sunray-gt';

const input = { steer: 0, throttle: 0, brake: 0, clutch: 0, drift: false, nitro: false, shift: 0 };
const car = { position: { x: 57, z: 0 }, yaw: Math.PI / 2, speedKmh: 0, gear: 1, rpm: 0, lap: 1, lastAngle: 0, progress: 0 };

try {
  const _cat = await loadCatalog();
  catalog = {
    tracks: DEFAULT_TRACKS.slice(),
    cars: mergeCarCatalog(_cat.cars || [])
  };
} catch (e) { console.warn(e); }

function populate() {
  if ($('trackSelect') && catalog.tracks.length) {
    $('trackSelect').innerHTML = catalog.tracks.map(x => `<option value="${x.id}">${x.name}</option>`).join('');
    $('trackSelect').value = trackId;
  }
  if ($('carSelect') && catalog.cars.length) {
    $('carSelect').innerHTML = catalog.cars.map(x => `<option value="${x.id}">${x.name} · ${x.top_speed} KM/H (${isManualCar(x) ? 'MANUAL' : 'AUTO'})</option>`).join('');
    $('carSelect').value = carId;
  }
}
populate();

function makeControllerUrl(code) {
  try {
    const u = new URL('../quarter-controller/controller.html', document.baseURI || location.href);
    u.searchParams.set('game', 'island-racing');
    u.searchParams.set('room', formatGamePin(code));
    return u.href;
  } catch {
    return `../quarter-controller/controller.html?game=island-racing&room=${encodeURIComponent(formatGamePin(code))}`;
  }
}
function renderQrSafe(el, text) {
  if (!el) return;
  el.innerHTML = '';
  try {
    if (typeof QRCode !== 'undefined') new QRCode(el, { text, width: 136, height: 136 });
  } catch (e) { console.warn('QR fallback:', e); }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getNextSlot() {
  const used = new Set(Array.from(players.values()).map(p => p.slot));
  for (let i = 1; i <= maxPlayers; i++) if (!used.has(i)) return i;
  return null;
}

function ensureCaptain() {
  if (captainId && players.has(captainId)) return;
  const sorted = Array.from(players.values()).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  captainId = sorted.length ? sorted[0].id : null;
}

function getTakenCarMap(excludePlayerId = null) {
  const map = {};
  players.forEach(p => {
    if (p.id !== excludePlayerId && p.carId) map[p.carId] = p.slot;
  });
  return map;
}

function pickNextFreeCar(currentCarId, playerId, dir = 1) {
  const taken = getTakenCarMap(playerId);
  const startIdx = Math.max(0, catalog.cars.findIndex(c => c.id === currentCarId));
  for (let step = 1; step <= catalog.cars.length; step++) {
    const idx = (startIdx + dir * step + catalog.cars.length) % catalog.cars.length;
    const candidate = catalog.cars[idx];
    if (!taken[candidate.id]) return candidate.id;
  }
  return currentCarId;
}

function getFirstFreeCar(preferredId, playerId = null) {
  const taken = getTakenCarMap(playerId);
  if (preferredId && !taken[preferredId]) return getCarById(preferredId).id;
  const found = catalog.cars.find(c => !taken[c.id]);
  return found ? found.id : catalog.cars[0].id;
}

function getTakenPosMap(excludePlayerId = null) {
  const map = {};
  players.forEach(p => {
    if (p.id !== excludePlayerId && p.startPos) map[p.startPos] = p.slot;
  });
  return map;
}
function getFirstFreePos(preferred = 1, excludePlayerId = null) {
  const taken = getTakenPosMap(excludePlayerId);
  if (preferred >= 1 && preferred <= 4 && !taken[preferred]) return preferred;
  for (let i = 1; i <= 4; i++) if (!taken[i]) return i;
  return preferred || 1;
}
function pickNextFreePos(curr, playerId, dir = 1) {
  const taken = getTakenPosMap(playerId);
  for (let step = 1; step <= 4; step++) {
    const cand = ((Math.max(1, curr || 1) - 1 + dir * step + 40) % 4) + 1;
    if (!taken[cand]) return cand;
  }
  return curr || 1;
}

function getTrackIndex() {
  const i = catalog.tracks.findIndex(t => t.id === trackId);
  return i >= 0 ? i : 0;
}
function getModeIndex() {
  const i = RACE_MODES.findIndex(m => m.id === modeId);
  return i >= 0 ? i : 0;
}

function buildLobbySnapshot() {
  ensureCaptain();
  const list = Array.from(players.values())
    .sort((a, b) => (a.slot || 9) - (b.slot || 9))
    .map(p => {
      const c = getCarById(p.carId || carId);
      return {
        id: p.id,
        name: p.name,
        slot: p.slot,
        isCaptain: p.id === captainId,
        carId: c.id,
        carName: c.name,
        startPos: p.startPos || p.slot || 1,
        topSpeed: c.top_speed,
        transmission: c.transmission,
        color: c.color,
        ready: !!p.ready
      };
    });
  const track = catalog.tracks[getTrackIndex()] || DEFAULT_TRACKS[0];
  const mode = RACE_MODES[getModeIndex()] || RACE_MODES[0];
  return {
    room,
    hostId,
    captainId,
    maxPlayers,
    useBots,
    botDiff,
    trackId: track.id,
    trackName: track.name,
    modeId: mode.id,
    modeName: mode.name,
    phase,
    takenCars: getTakenCarMap(null),
    takenPositions: getTakenPosMap(null),
    players: list
  };
}

function broadcastLobby() {
  refreshPlayers();
  if (net) net.send('lobby-state', buildLobbySnapshot());
}

function refreshPlayers() {
  ensureCaptain();
  const sorted = Array.from(players.values()).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  const bySlot = new Map(sorted.map(p => [p.slot, p]));
  const mode = RACE_MODES[getModeIndex()] || RACE_MODES[0];
  const track = catalog.tracks[getTrackIndex()] || DEFAULT_TRACKS[0];

  if ($('playerCount')) $('playerCount').textContent = `${sorted.length}/${maxPlayers} PLAYER`;
  renderLobbyArenas();
  if ($('lobbySummary')) {
    const botTxt = useBots ? `${botCountCfg} BOT (${botDiff.toUpperCase()})` : 'TANPA BOT';
    $('lobbySummary').textContent = `${maxPlayers}P · ${botTxt} · ${mpLaps} LAP · ${track.name.toUpperCase()}`;
  }

  const grid = $('mpSlotGrid');
  if (grid) {
    const cards = [];
    for (let slot = 1; slot <= 4; slot++) {
      const p = bySlot.get(slot);
      if (slot > maxPlayers) {
        cards.push(
          `<div class="mp-slot empty" data-slot="${slot}">` +
          `<div class="mp-slot-top"><span class="mp-slot-num">P${slot}</span><span class="mp-slot-badge" style="color:#6b84a8">OFF</span></div>` +
          `<div class="mp-empty-txt">DIKUNCI</div>` +
          `<div class="mp-empty-sub">Maks. ${maxPlayers} player</div>` +
          `</div>`
        );
        continue;
      }
      if (p) {
        const c = getCarById(p.carId || carId);
        const isHost = p.id === captainId;
        const badge = isHost ? 'HOST' : (p.ready ? 'READY' : 'PILIH MOBIL');
        cards.push(
          `<div class="mp-slot joined ${isHost ? 'host' : ''}" data-slot="${slot}">` +
          `<div class="mp-slot-top"><span class="mp-slot-num">P${slot}</span><span class="mp-slot-badge">${badge}</span></div>` +
          `<div class="mp-slot-canvas-wrap"><img id="slotImg${slot}" class="mp-slot-img" alt="${escapeHtml(c.name)}" decoding="async"><canvas id="slotCv${slot}" class="mp-slot-fallback" width="280" height="148"></canvas></div>` +
          `<div class="mp-slot-meta">` +
          `<div class="mp-slot-name">${escapeHtml(p.name)}</div>` +
          `<div class="mp-slot-car">START P${p.startPos || p.slot} · ${escapeHtml(c.name)} · ${isManualCar(c) ? 'MAN' : 'AUTO'} · ${c.top_speed} KM/H</div>` +
          `</div></div>`
        );
      } else {
        cards.push(
          `<div class="mp-slot empty" data-slot="${slot}">` +
          `<div class="mp-slot-top"><span class="mp-slot-num">P${slot}</span></div>` +
          `<div class="mp-empty-txt">KOSONG</div>` +
          `<div class="mp-empty-sub">Scan QR / masukkan PIN<br>di HP untuk gabung</div>` +
          `</div>`
        );
      }
    }
    grid.innerHTML = cards.join('');

    // Render crisp 2D retro pixel car preview inside each occupied/bot slot box
    for (let slot = 1; slot <= 4; slot++) {
      const cv = $(`slotCv${slot}`);
      if (!cv) continue;
      const p = bySlot.get(slot);
      if (!p) continue;
      const c = getCarById(p.carId || carId);
      try { drawShowroom(cv, c, { t: slot * 0.7 }); } catch (e) { console.warn(e); }
      const slotImg = $(`slotImg${slot}`);
      if (slotImg) {
        try {
          thumb('car', c, url => {
            if (url && slotImg.isConnected) {
              slotImg.src = url;
              slotImg.classList.add('is-loaded');
              cv.style.opacity = '0';
            }
          });
        } catch (e) { console.warn(e); }
      }
    }
    if (G && typeof G.fromTo === 'function') {
      G.fromTo('#mpSlotGrid .mp-slot', { opacity: 0.7, y: 10 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.05, clearProps: 'transform,opacity' });
    }
  }

  // Keep legacy #playerList updated just in case
  if ($('playerList')) {
    $('playerList').innerHTML = sorted.map(p => {
      const c = getCarById(p.carId || carId);
      return `<div class="player-row"><span>P${p.slot} ${escapeHtml(p.name)} · ${escapeHtml(c.name)}</span><span>${p.id === captainId ? 'HOST' : (p.ready ? 'READY' : 'LOBBY')}</span></div>`;
    }).join('');
  }
}

let lobbyCtrlFocus = 'car';
function updateLobbyFocusUI() {
  const sg = $('mpSlotGrid');
  const ag = $('lobbyArenaGrid');
  const pg = $('optStartPos');
  if (sg) sg.classList.toggle('is-ctrl-focus', lobbyCtrlFocus === 'car');
  if (ag) ag.classList.toggle('is-ctrl-focus', lobbyCtrlFocus === 'arena');
  if (pg) pg.classList.toggle('is-ctrl-focus', lobbyCtrlFocus === 'pos');
}

function handleControllerNav(p) {
  const player = players.get(p.id);
  if (!player) return;
  const isCap = p.id === captainId;
  const action = p.action;
  const focus = p.focus || lobbyCtrlFocus || 'car';
  if (focus === 'car' || focus === 'arena' || focus === 'pos') {
    lobbyCtrlFocus = focus;
  }

  if (focus === 'car') {
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      player.carId = pickNextFreeCar(player.carId, player.id, dir);
    } else if (p.carId) {
      player.carId = getFirstFreeCar(p.carId, player.id);
    } else if (action === 'select' || action === 'ok') {
      if (isCap) {
        lobbyCtrlFocus = 'arena';
      } else {
        player.ready = !player.ready;
        lobbyCtrlFocus = 'pos';
      }
    }
    if (isCap) {
      carId = player.carId;
      if ($('carSelect')) $('carSelect').value = carId;
    }
  } else if (focus === 'arena') {
    if (!isCap) { updateLobbyFocusUI(); broadcastLobby(); return; }
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      trackId = catalog.tracks[(getTrackIndex() + dir + catalog.tracks.length) % catalog.tracks.length].id;
      if ($('trackSelect')) $('trackSelect').value = trackId;
    } else if (action === 'select' || action === 'ok') {
      lobbyCtrlFocus = 'pos';
    }
  } else if (focus === 'pos') {
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      player.startPos = pickNextFreePos(player.startPos || player.slot, player.id, dir);
    } else if (p.startPos) {
      player.startPos = getFirstFreePos(Number(p.startPos), player.id);
    } else if (action === 'select' || action === 'ok') {
      if (isCap && phase === 'lobby') {
        startRace(true);
        return;
      }
      player.ready = !player.ready;
    }
    if (isCap) startPosCfg = player.startPos;
  } else if (focus === 'start' && (action === 'ok' || action === 'select')) {
    if (!isCap) return;
    if (phase === 'lobby') startRace(true);
    return;
  } else if (action === 'ready') {
    player.ready = !player.ready;
  }
  updateLobbyFocusUI();
  broadcastLobby();
}

function openMpSetup() {
  show('mpSetupScreen');
}

function bindSegGroup(containerId, onSelect) {
  const box = $(containerId);
  if (!box) return;
  box.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      box.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onSelect(btn.dataset.val);
      if (G && typeof G.fromTo === 'function') {
        G.fromTo(btn, { scale: 0.9 }, { scale: 1, duration: 0.16, ease: 'back.out(2)' });
      }
    });
  });
}

bindSegGroup('optMaxPlayers', val => { maxPlayers = Number(val) || 4; });
bindSegGroup('optUseBot', val => {
  useBots = val === '1';
  $('botCountGroup')?.classList.toggle('disabled', !useBots);
  $('botDiffGroup')?.classList.toggle('disabled', !useBots);
});
bindSegGroup('optBotCount', val => { botCountCfg = Number(val) || 1; });
bindSegGroup('optStartPos', val => { startPosCfg = Math.max(1, Math.min(4, Number(val) || 1)); });
bindSegGroup('optBotDiff', val => { botDiff = (val === 'easy' || val === 'hard') ? val : 'normal'; });
bindSegGroup('optLaps', val => { mpLaps = Number(val) || 3; });
bindSegGroup('optMapGrid', val => {
  trackId = val || 'goy-city';
  if ($('trackSelect')) $('trackSelect').value = trackId;
});

async function createRoom() {
  room = makeRoomCode();
  players.clear();
  captainId = null;
  phase = 'lobby';
  try {
  net = connectRoom(room, (type, p) => {
    if (type === 'join') {
      if (!p?.id || p.id === hostId) return;
      if (players.has(p.id)) {
        const ex = players.get(p.id);
        ex.name = p.name || ex.name;
        if (p.carId) ex.carId = getFirstFreeCar(p.carId, p.id);
        broadcastLobby();
        return;
      }
      if (players.size >= maxPlayers) {
        net.send('room-full', { id: p.id, maxPlayers, message: `Room penuh (maks. ${maxPlayers} player).` });
        return;
      }
      const slot = getNextSlot() || 1;
      const assignedCarId = getFirstFreeCar(p.carId || carId, p.id);
      const assignedCar = getCarById(assignedCarId);
      const assignedPos = getFirstFreePos(Number(p.startPos) || slot, p.id);
      players.set(p.id, {
        id: p.id,
        name: p.name || `RACER ${slot}`,
        slot,
        startPos: assignedPos,
        carId: assignedCar.id,
        ready: false,
        joinedAt: Date.now(),
        input: { steer: 0, throttle: 0, brake: 0, clutch: 0, drift: false, nitro: false, shift: 0 },
        color: SLOT_COLORS[(slot - 1) % SLOT_COLORS.length]
      });
      if (!captainId) captainId = p.id;
      broadcastLobby();
      net.send('player-state', {
        targetId: p.id,
        id: p.id,
        name: p.name || `RACER ${slot}`,
        carId: assignedCar.id,
        carName: assignedCar.name,
        topSpeed: assignedCar.top_speed,
        transmission: assignedCar.transmission,
        speedKmh: 0,
        gear: 1,
        rpm: 0
      });
    }
    if (type === 'leave') {
      if (p?.id && players.has(p.id)) {
        players.delete(p.id);
        if (captainId === p.id) captainId = null;
        ensureCaptain();
        broadcastLobby();
      }
    }
    if (type === 'nav') {
      handleControllerNav(p || {});
    }
    if (type === 'input' && p?.id && players.has(p.id)) {
      const pl = players.get(p.id);
      const pi = p.input || {};
      const prevShift = pl.input?.shift || 0;
      pl.input = {
        steer: Number(pi.steer) || 0,
        throttle: pi.throttle ? 1 : 0,
        brake: pi.brake ? 1 : 0,
        clutch: pi.clutch ? 1 : 0,
        drift: !!pi.drift,
        nitro: !!pi.nitro,
        shift: (pi.shift === 1 || pi.shift === -1) ? pi.shift : prevShift
      };
    }
    if (type === 'state' && p?.id && p.id !== hostId && players.has(p.id)) {
      Object.assign(players.get(p.id), p);
    }
    if (type === 'pause') {
      paused = !!p.paused;
      phase = paused ? 'paused' : 'racing';
      broadcastLobby();
    }
    if (type === 'start' && $('gameScreen').classList.contains('hidden')) {
      startRace(false);
    }
  });

  } catch (err) { console.warn('connectRoom fallback:', err); }
  if ($('roomCode')) $('roomCode').textContent = formatGamePin(room);
  const urlHref = makeControllerUrl(room);
  if ($('controllerUrl')) $('controllerUrl').textContent = urlHref;
  renderQrSafe($('qrBox'), urlHref);
  refreshPlayers();
  show('lobbyScreen');
  if ($('lobbyStatus')) $('lobbyStatus').textContent = `Room siap! Maks. ${maxPlayers} player. Yang join duluan otomatis jadi HOST.`;
}

function quickDemo() {
  openMpSetup();
}


function buildMpMap(T) {
  const w = 136, h = 92;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  let a = 1e9, b = -1e9, d = 1e9, e = -1e9;
  T.pts.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); d = Math.min(d, p[1]); e = Math.max(e, p[1]); });
  const s = Math.min((w - 22) / (b - a), (h - 20) / (e - d));
  const ox = w / 2 - (a + b) / 2 * s, oz = h / 2 - (d + e) / 2 * s;
  const P = p => [p[0] * s + ox, p[1] * s + oz];
  const path = () => { x.beginPath(); T.pts.forEach((p, i) => { const q = P(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); };
  x.lineJoin = 'round';
  path(); x.strokeStyle = '#ff5a3c'; x.lineWidth = 8; x.stroke();
  path(); x.strokeStyle = '#2d3748'; x.lineWidth = 5.5; x.stroke();
  path(); x.strokeStyle = '#d7f3ff'; x.lineWidth = 1.6; x.stroke();
  const q0 = P(T.pts[0]); x.fillStyle = '#fff'; x.fillRect(q0[0] - 4, q0[1] - 2, 8, 4);
  return { c, P };
}

function spawnMpBots(activeCar) {
  mpBots = [];
  if (!useBots || !mpTrack) return;
  const humanCount = Math.max(1, players.size);
  const botCount = Math.max(0, Math.min(botCountCfg, maxPlayers - humanCount));
  const skillBase = botDiff === 'easy' ? 0.68 : botDiff === 'hard' ? 0.94 : 0.80;
  const taken = new Set([activeCar.id, ...Array.from(players.values()).map(p => p.carId)]);
  const availCars = catalog.cars.filter(c => !taken.has(c.id));
  const botNames = ['BOT KAI', 'BOT ZORA', 'BOT REX', 'BOT NOVA'];

  const openSlots = GRID_SLOTS.filter(sl => sl.pos !== startPosCfg);
  for (let i = 0; i < botCount; i++) {
    const bc = availCars[i % availCars.length] || catalog.cars[(i + 1) % catalog.cars.length];
    const slot = openSlots[i] || { pos: 5 + i, fOff: -7.5 - Math.ceil((i + 1) / 2) * 3.5, lane: (i % 2 === 0 ? -3.8 : 3.8) };
    const lane = slot.lane;
    const cum = slot.fOff;
    const fStart = ((mpTrack.N + cum) % mpTrack.N + mpTrack.N) % mpTrack.N;
    const sp = pointAt(mpTrack, fStart, lane);
    const bx = sp.x, bz = sp.z, byaw = sp.yaw;
    mpBots.push({
      id: `bot-${i + 1}`,
      name: botNames[i % botNames.length],
      car: bc,
      lane,
      cum,
      speed: 0,
      skill: skillBase + (i - 1) * 0.03,
      x: bx,
      z: bz,
      yaw: byaw
    });
    scene?.placeCar(`bot-${i + 1}`, bx, bz, byaw, bc.color || '#35d0f0', 0, bc);
  }
}

function stepMpBots(dt, racing) {
  if (!mpTrack || !mpBots.length) return;
  const T = mpTrack;
  for (const b of mpBots) {
    if (!racing) {
      scene?.placeCar(b.id, b.x, b.z, b.yaw, b.car.color || '#35d0f0', 0, b.car);
      continue;
    }
    const maxV = (b.car.top_speed || 185) / 3.6;
    const fi = ((b.cum % T.N) + T.N) % T.N;
    const ahead = Math.floor(fi + 12) % T.N;
    const cornerCap = Math.sqrt(28 / Math.max(T.curv[ahead] || 0, 1e-4)) * 0.9;
    const target = Math.min(maxV * b.skill, cornerCap);
    b.speed += (target - b.speed) * Math.min(1, dt * (target > b.speed ? 1.1 : 2.6));
    b.cum += (b.speed * dt) / T.ds;
    const idx = ((Math.floor(b.cum) % T.N) + T.N) % T.N;
    b.x = T.pts[idx][0] + T.tan[idx][1] * b.lane;
    b.z = T.pts[idx][1] - T.tan[idx][0] * b.lane;
    b.yaw = Math.atan2(T.tan[idx][0], T.tan[idx][1]);
    scene?.placeCar(b.id, b.x, b.z, b.yaw, b.car.color || '#35d0f0', 0, b.car);
  }
}

function setMpLoader(showLoader, pctVal = 0, statusTxt = '') {
  const box = $('irLoadingScreen');
  if (!box) return;
  if (showLoader) {
    box.classList.remove('is-done');
    box.style.display = '';
    box.style.opacity = '1';
    box.style.pointerEvents = 'auto';
    box.setAttribute('aria-hidden', 'false');
    const p = Math.max(0, Math.min(100, Math.round(pctVal)));
    const f = $('irLoaderFill'); if (f) f.style.width = p + '%';
    const pc = $('irLoaderPct'); if (pc) pc.textContent = p + '%';
    const st = $('irLoaderStatus'); if (st && statusTxt) st.textContent = statusTxt;
  } else {
    const f = $('irLoaderFill'); if (f) f.style.width = '100%';
    const pc = $('irLoaderPct'); if (pc) pc.textContent = '100%';
    box.style.transition = 'opacity 0.28s ease';
    box.style.opacity = '0';
    box.style.pointerEvents = 'none';
    setTimeout(() => {
      box.classList.add('is-done');
      box.style.display = 'none';
      box.setAttribute('aria-hidden', 'true');
    }, 300);
  }
}
const nextFrameYield = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 16)));
let mpStarting = false;

async function startRace(broadcast = true) {
  if (mpStarting) return;
  mpStarting = true;
  try {
    setMpLoader(true, 12, 'MEMPERSIAPKAN LINTASAN 3D...');
    await nextFrameYield();

  trackId = ($('trackSelect')?.value && TRACKS[$('trackSelect').value]) ? $('trackSelect').value : trackId;
  const sortedHumans = Array.from(players.values()).sort((a, b) => (a.slot || 9) - (b.slot || 9));
  const cap = captainId ? players.get(captainId) : sortedHumans[0];
  carId = (cap && cap.carId) || $('carSelect')?.value || carId;
  const activeCar = getCarById(carId);
  phase = 'racing';
  if (broadcast && net) {
    const playerCars = {};
    sortedHumans.forEach(pl => { playerCars[pl.id] = { carId: pl.carId, startPos: pl.startPos || pl.slot }; });
    net.send('race-start', {
      trackId,
      modeId,
      useBots,
      botDiff,
      laps: mpLaps,
      playerCars,
      captainId
    });
    broadcastLobby();
  }
  show('gameScreen');
  if ($('trackHud')) $('trackHud').textContent = `${trackId.replaceAll('-', ' ').toUpperCase()} · ${mpLaps} LAP`;
  $('finishOverlay').classList.add('hidden');
  $('pauseOverlay').classList.add('hidden');
  try { pauseThumbs(); } catch {}
  scene?.dispose();
  const trackDef = TRACKS[trackId] || TRACKS['goy-city'];
  setMpLoader(true, 34, 'MEMBANGUN SIRKUIT & LINGKUNGAN...');
  await nextFrameYield();
  mpTrack = buildTrack({ ...trackDef, id: trackId });
  mpMapCache = buildMpMap(mpTrack);
  setMpLoader(true, 56, 'MENYIAPKAN ARENA 3D & KENDARAAN...');
  await nextFrameYield();
  scene = new SoloScene($('gameCanvas'), mpTrack, trackDef.theme || 'city');

  // Create one real SoloRace instance per human player (100% Stage Solo physics!)
  mpRaces = new Map();
  const usedPos = new Set();
  const humanList = sortedHumans.length
    ? sortedHumans
    : [{ id: hostId, name: 'HOST', slot: 1, startPos: startPosCfg, carId: activeCar.id, input: {} }];

  humanList.forEach((pl, idx) => {
    const cObj = getCarById(pl.carId || carId);
    let sp = Number(pl.startPos) || (idx + 1);
    while (usedPos.has(sp) && sp <= 4) sp++;
    if (usedPos.has(sp)) sp = Math.min(4, idx + 1);
    usedPos.add(sp);
    const raceInst = new SoloRace({
      track: mpTrack,
      car: cObj,
      laps: mpLaps,
      difficulty: botDiff,
      traffic: idx === 0 ? useBots : false,
      test: false,
      startPos: sp
    });
    if (idx === 0) {
      if (!useBots) {
        raceInst.rivals = [];
      } else {
        // ALWAYS spawn botCountCfg bots when BERMAIN DENGAN BOT = YA
        const targetBots = Math.max(1, botCountCfg || 1);
        raceInst.rivals = [];
        const openSlots = GRID_SLOTS.filter(sl => !usedPos.has(sl.pos));
        const d = DIFF[botDiff] || DIFF.normal;
        for (let b = 0; b < targetBots; b++) {
          const sl = openSlots[b] || {
            fOff: -9.5 - Math.floor((b - openSlots.length) / 2) * 3.8,
            lane: (b % 2 === 0 ? -3.8 : 3.8)
          };
          const f0 = ((mpTrack.N + sl.fOff) % mpTrack.N + mpTrack.N) % mpTrack.N;
          const pt = pointAt(mpTrack, f0, sl.lane);
          const bc = catalog.cars[(humanList.length + b) % catalog.cars.length];
          raceInst.rivals.push({
            id: `bot-${b + 1}`,
            x: pt.x, z: pt.z, yaw: pt.yaw,
            lane: sl.lane, cum: sl.fOff, speed: 0,
            skill: d.skill + ((b % 3) - 1) * 0.04,
            color: bc.color || ['#3e9bd2','#e5b64a','#4ddb7a','#b79cff'][b % 4],
            _carObj: bc
          });
        }
      }
    }
    mpRaces.set(pl.id, {
      id: pl.id,
      slot: pl.slot || (idx + 1),
      name: pl.name || `P${idx + 1}`,
      player: pl,
      carObj: cObj,
      race: raceInst,
      color: cObj.color || SLOT_COLORS[idx % SLOT_COLORS.length]
    });
    scene.placeCar(idx === 0 ? 'player' : ('pl_' + pl.id), raceInst.p.x, raceInst.p.z, raceInst.p.yaw, cObj.color || '#ff6b4a', 0, cObj);
  });

  const entries = Array.from(mpRaces.values());
  mpRace = entries[0].race;
  mpBots = mpRace.rivals || [];
  mpRace.rivals.forEach((r, i) => {
    const bc = r._carObj || catalog.cars[(i + 1) % catalog.cars.length];
    scene.placeCar('r' + i, r.x, r.z, r.yaw, bc.color || r.color || '#35d0f0', 0, bc);
  });
  scene.snapCamera(mpRace.p);

  setMpLoader(true, 78, 'MENGOMPILASI SHADER AGAR MULUS 60 FPS...');
  await nextFrameYield();
  try {
    if (scene.renderer && scene.scene && scene.camera) {
      if (entries.length >= 2) {
        scene.renderer.setPixelRatio(Math.min(1.0, window.devicePixelRatio || 1));
      }
      scene.renderer.compile(scene.scene, scene.camera);
      scene.renderer.render(scene.scene, scene.camera);
    }
  } catch (e) { console.warn('shader warmup skipped:', e); }

  setMpLoader(true, 96, 'MENYINKRONKAN SEMUA PEMAIN...');
  await nextFrameYield();

  if ($('mpRpmSeg') && $('mpRpmSeg').children.length !== 12) $('mpRpmSeg').innerHTML = '<i></i>'.repeat(12);
  if ($('mpNitroSeg') && $('mpNitroSeg').children.length !== 10) $('mpNitroSeg').innerHTML = '<i></i>'.repeat(10);
  try { audio.start(activeCar.engine_profile || 'sport', trackId); } catch (e) { console.warn('audio start skipped:', e); }

  elapsed = 0;
  startAt = performance.now();
  paused = false;
  finished = false;
  countdownActive = true;
  setMpLoader(false, 100, 'SIAP BALAPAN!');
  $('countdown').classList.remove('hidden');
  let n = 3;
  $('countdown').textContent = n;
  clearInterval(countdownTimer);
  const timer = countdownTimer = setInterval(() => {
    n--;
    if (n <= 0) {
      countdownActive = false;
      mpRaces.forEach(e => { e.race.phase = 'racing'; });
      clearInterval(timer);
      $('countdown').classList.add('hidden');
    } else {
      $('countdown').textContent = n;
    }
  }, 800);
  try { pauseThumbs(); } catch {}
  cancelAnimationFrame(raf);
  loop.last = performance.now();
  loop();
  } finally {
    mpStarting = false;
  }
}

function drawMpMinimap(activeCar) {
  const cv = $('mpMap');
  if (!cv) return;
  const g = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#0d1930';
  g.fillRect(0, 0, w, h);

  if (!mpMapCache) return;
  g.drawImage(mpMapCache.c, 0, 0, w, h);
  const sx = w / mpMapCache.c.width, sy = h / mpMapCache.c.height;
  const toMap = (wx, wz) => { const q = mpMapCache.P([wx, wz]); return [q[0] * sx, q[1] * sy]; };

  // Bots
  mpBots.forEach(bot => {
    const [bx, by] = toMap(bot.x, bot.z);
    g.fillStyle = '#ffd23f';
    g.strokeStyle = '#111524';
    g.lineWidth = 1;
    g.beginPath(); g.arc(bx, by, 3.2, 0, Math.PI * 2); g.fill(); g.stroke();
  });

  // Other human players
  players.forEach(p => {
    if (p.id === captainId || p.x === undefined) return;
    const [px2, py2] = toMap(p.x, p.z);
    g.fillStyle = '#35d0f0';
    g.beginPath(); g.arc(px2, py2, 3.4, 0, Math.PI * 2); g.fill();
  });

  const [px, py] = toMap(car.position.x, car.position.z);
  g.save();
  g.translate(px, py);
  g.rotate(Math.atan2(Math.cos(car.yaw), Math.sin(car.yaw)) + Math.PI / 2);
  g.fillStyle = activeCar?.color || '#ff5a3c';
  g.strokeStyle = '#fff';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(0, -6);
  g.lineTo(4.5, 4.5);
  g.lineTo(0, 2);
  g.lineTo(-4.5, 4.5);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

function setMpSeg(el, n) {
  if (!el) return;
  for (let i = 0; i < el.children.length; i++) el.children[i].classList.toggle('on', i < n);
}

function drawMpSplitMap(idx, list) {
  const cv = $('mpSpMap' + idx);
  if (!cv || !mpMapCache) return;
  const g = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  g.drawImage(mpMapCache.c, 0, 0, w, h);
  const sx = w / mpMapCache.c.width, sy = h / mpMapCache.c.height;
  (mpRace?.rivals || []).forEach(r => {
    const q = mpMapCache.P([r.x, r.z]);
    g.fillStyle = '#35d0f0';
    g.fillRect(q[0] * sx - 2, q[1] * sy - 2, 4, 4);
  });
  list.forEach((p, j) => {
    const q = mpMapCache.P([p.x, p.z]);
    g.fillStyle = p.color || '#ffd23f';
    g.strokeStyle = j === idx ? '#fff' : '#070b18';
    g.lineWidth = j === idx ? 1.4 : 0.8;
    g.beginPath();
    g.arc(q[0] * sx, q[1] * sy, j === idx ? 3.2 : 2.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  });
}

function loop(now = performance.now()) {
  if (!scene || !mpRace || finished) return;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.04, Math.max(0.001, (now - (loop.last || now)) / 1000));
  loop.last = now;
  loop.frameCount = (loop.frameCount || 0) + 1;
  const entries = Array.from(mpRaces.values());
  const sharedRivals = mpRace.rivals || [];

  if (!paused) {
    entries.forEach((entry, idx) => {
      const r = entry.race;
      const pInp = entry.player.input || {};
      const inp = idx === 0 ? {
        steer: Math.abs(pInp.steer || 0) > 0.04 ? (Number(pInp.steer) || 0) : (Number(input.steer) || 0),
        throttle: (pInp.throttle || input.throttle) ? 1 : 0,
        brake: (pInp.brake || input.brake) ? 1 : 0,
        drift: !!(pInp.drift || input.drift),
        nitro: !!(pInp.nitro || input.nitro),
        clutch: !!(pInp.clutch || input.clutch),
        shift: pInp.shift || input.shift || 0
      } : pInp;
      const isMan = isManualCar(entry.carObj);
      if (isMan && !countdownActive) {
        if (inp.shift === 1) { r.shiftUp(!!inp.clutch); inp.shift = 0; }
        if (inp.shift === -1) { r.shiftDown(!!inp.clutch); inp.shift = 0; }
      }
      r.step(dt, {
        steer: Number(inp.steer) || 0,
        throttle: inp.throttle ? 1 : 0,
        brake: inp.brake ? 1 : 0,
        drift: !!inp.drift,
        nitro: !!inp.nitro,
        clutch: !!inp.clutch
      });
      if (r.phase === 'finished' && !finished) finished = true;
    });
    if (!countdownActive) elapsed = now - startAt;
  }

  // Update 3D car meshes for ALL human players + ALL bots
  const viewPlayers = entries.map((entry, idx) => {
    const p = entry.race.p;
    const isMan = isManualCar(entry.carObj);
    scene.placeCar(idx === 0 ? 'player' : ('pl_' + entry.id), p.x, p.z, p.yaw, entry.color, Math.max(-0.14, Math.min(0.14, -(p.slip || 0) * 0.012)), entry.carObj);
    if (idx === 0) scene.setNitro(!!p.nitroOn);
    return {
      id: entry.id,
      slot: entry.slot,
      x: p.x, z: p.z, yaw: p.yaw,
      speedKmh: p.speed * 3.6,
      gear: p.gear,
      rpm: p.rpm,
      nitro: (p.nitro || 0) / 100,
      lap: Math.min(mpLaps, (p.lapsDone || 0) + 1),
      isMan,
      color: entry.color,
      topSpeed: entry.carObj.top_speed || 188,
      cum: p.cum || 0,
      carObj: entry.carObj,
      p
    };
  });

  sharedRivals.forEach((rv, i) => {
    const bc = rv._carObj || catalog.cars[(i + 1) % catalog.cars.length];
    scene.placeCar('r' + i, rv.x, rv.z, rv.yaw, bc.color || rv.color || '#35d0f0', 0, bc);
  });

  const lead = viewPlayers[0];
  car.position.x = lead.x;
  car.position.z = lead.z;
  car.yaw = lead.yaw;
  car.speedKmh = lead.speedKmh;
  car.gear = lead.gear;
  car.rpm = lead.rpm;
  car.lap = lead.lap;

  const isSplit = viewPlayers.length >= 2 && typeof scene.renderSplitScreen === 'function';
  $('mpSingleHud')?.classList.toggle('hidden', isSplit);
  const splitEl = $('mpSplitHud');
  if (splitEl) {
    splitEl.classList.toggle('hidden', !isSplit);
    splitEl.classList.toggle('two', viewPlayers.length === 2);
    splitEl.classList.toggle('three', viewPlayers.length === 3);
  }

  const tStr = formatTime(elapsed);
  const totalRacers = viewPlayers.length + sharedRivals.length;
  if (isSplit) {
    scene.renderSplitScreen(viewPlayers, paused ? 0 : dt);
    for (let i = 0; i < 4; i++) {
      const camEl = $('mpSplitCam' + i);
      if (camEl) camEl.style.display = i < viewPlayers.length ? '' : 'none';
      const vp = viewPlayers[i];
      if (!vp) continue;
      if ($('mpSpP' + i)) {
        $('mpSpP' + i).textContent = `P${vp.slot}`;
        $('mpSpP' + i).style.background = vp.color;
      }
      const ahead = sharedRivals.filter(r => r.cum > vp.cum).length + viewPlayers.filter(o => o.id !== vp.id && o.cum > vp.cum).length;
      if ($('mpSpPos' + i)) $('mpSpPos' + i).textContent = String(1 + ahead);
      if ($('mpSpLap' + i)) $('mpSpLap' + i).textContent = String(Math.min(mpLaps, vp.lap));
      if ($('mpSpTim' + i)) $('mpSpTim' + i).textContent = tStr;
      if ($('mpSpSpd' + i)) $('mpSpSpd' + i).textContent = String(Math.round(vp.speedKmh));
      if ($('mpSpGear' + i)) $('mpSpGear' + i).innerHTML = vp.isMan ? `<b>MAN</b><em>${vp.gear}</em>` : `<b>AUTO</b><em>D</em>`;
      fillExSegs($('mpSpRpm' + i), vp.rpm, true);
      fillExSegs($('mpSpN2o' + i), vp.nitro, false);
      if ((loop.frameCount & 3) === 0) drawMpSplitMap(i, viewPlayers);
    }
  } else {
    scene.frame(lead.p, paused ? 0 : dt, mpRace.car.vmax);
    if ((loop.frameCount & 2) === 0) drawMpMinimap(lead.carObj);
    if ($('mpTransTag')) $('mpTransTag').textContent = lead.isMan ? 'MAN' : 'AUTO';
    if ($('mpGear')) $('mpGear').textContent = lead.isMan ? String(lead.gear) : 'D';
    setMpSeg($('mpRpmSeg'), Math.round((lead.rpm || 0) * 12));
    setMpSeg($('mpNitroSeg'), Math.round((lead.nitro || 0) * 10));
    $('speedHud').textContent = String(Math.round(lead.speedKmh));
    $('lapHud').textContent = `${lead.lap}/${mpLaps}`;
    $('timeHud').textContent = tStr;
    const ahead = sharedRivals.filter(r => r.cum > lead.cum).length;
    $('positionHud').innerHTML = `${1 + ahead}<sup>/${totalRacers}</sup>`;
  }

  try {
    audio.update({
      rpm: lead.rpm,
      throttle: lead.p.throttle || 0,
      braking: !!(players.size === 0 ? input.brake : entries[0]?.player?.input?.brake),
      drifting: !!lead.p.drifting,
      speed: lead.p.speed,
      paused
    });
  } catch {}

  if (finished) {
    finishRace();
    return;
  }

  // Send isolated per-player state map so each phone ONLY updates its own car!
  if (net && now - lastSend > 100) {
    lastSend = now;
    const states = {};
    viewPlayers.forEach(vp => {
      states[vp.id] = {
        id: vp.id,
        carId: vp.carObj.id,
        speedKmh: Math.round(vp.speedKmh),
        speed: vp.p.speed,
        gear: vp.gear,
        rpm: vp.rpm,
        lap: vp.lap
      };
    });
    net.send('player-state', { states });
  }
}

function formatTime(ms) {
  const t = Math.max(0, ms) / 1000;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t % 1) * 10)}`;
}

async function finishRace() {
  finished = true;
  phase = 'finished';
  cancelAnimationFrame(raf);
  $('finishTitle').textContent = 'RACE COMPLETE';
  $('finishTime').textContent = formatTime(elapsed);
  $('finishOverlay').classList.remove('hidden');
  await saveResult({ player_name: 'HOST RACER', track_id: trackId, car_id: carId, finish_ms: Math.max(1, Math.round(elapsed)), laps: 3 });
  net?.send('race-finish', { winner: captainId || hostId, time: elapsed });
  broadcastLobby();
}

// Button bindings
window.__irOpenMpSetup = openMpSetup;
if ($('createRoomBtn')) $('createRoomBtn').onclick = openMpSetup;
$('setupBackBtn').onclick = () => show('menuScreen');
$('confirmCreateRoomBtn').onclick = () => { audio.unlock(); createRoom(); };
$('quickDemoBtn').onclick = quickDemo;
$('backMenuBtn').onclick = () => { net?.close(); show('menuScreen'); };
$('startRaceBtn').onclick = () => startRace(true);
$('pauseBtn').onclick = () => { audio.update({ paused: true }); paused = true; phase = 'paused'; $('pauseOverlay').classList.remove('hidden'); net?.send('race-pause', { paused: true }); broadcastLobby(); };
$('resumeBtn').onclick = () => { paused = false; phase = 'racing'; $('pauseOverlay').classList.add('hidden'); net?.send('race-pause', { paused: false }); broadcastLobby(); };
$('restartRaceBtn')?.addEventListener('click', () => { audio.stop(); cancelAnimationFrame(raf); $('pauseOverlay').classList.add('hidden'); paused = false; startRace(true); });
$('exitRaceBtn').onclick = () => { audio.stop(); cancelAnimationFrame(raf); scene?.dispose(); scene = null; mpRaces.clear(); phase = 'lobby'; show('lobbyScreen'); broadcastLobby(); };
$('menuExitBtn')?.addEventListener('click', () => { audio.stop(); cancelAnimationFrame(raf); scene?.dispose(); scene = null; mpRaces.clear(); net?.close(); phase = 'menu'; show('menuScreen'); });
$('returnLobbyBtn').onclick = () => { audio.stop(); scene?.dispose(); scene = null; phase = 'lobby'; show('lobbyScreen'); broadcastLobby(); };
$('copyUrlBtn').onclick = () => navigator.clipboard?.writeText($('controllerUrl').textContent);

// Keyboard Enter creates room on Setup screen + driving keys in race
window.addEventListener('keydown', e => {
  if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && !$('gameScreen')?.classList.contains('hidden') && !finished) {
    e.preventDefault();
    paused = !paused;
    phase = paused ? 'paused' : 'racing';
    $('pauseOverlay')?.classList.toggle('hidden', !paused);
    try { audio.update({ paused }); } catch {}
    net?.send('race-pause', { paused });
    broadcastLobby();
    return;
  }
  if (e.key === 'Enter' && !$('mpSetupScreen')?.classList.contains('hidden')) {
    e.preventDefault();
    createRoom();
    return;
  }
  if (e.key === 'ArrowLeft' || e.key === 'a') input.steer = -1;
  if (e.key === 'ArrowRight' || e.key === 'd') input.steer = 1;
  if (e.key === 'ArrowUp' || e.key === 'w') input.throttle = 1;
  if (e.key === 'ArrowDown' || e.key === 's') input.brake = 1;
  if (e.key === ' ') input.nitro = true;
});
window.addEventListener('keyup', e => {
  if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) input.steer = 0;
  if (['ArrowUp', 'w'].includes(e.key)) input.throttle = 0;
  if (['ArrowDown', 's'].includes(e.key)) input.brake = 0;
  if (e.key === ' ') input.nitro = false;
});

show('menuScreen');


function arenaThumbSVG(id) {
  const R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const P = (p, f) => `<polygon points="${p}" fill="${f}"/>`;
  const road = R(0,29,64,6,'#3b4157')+R(0,29,64,1,'#ff4a3a')+R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  const palm = (x, y) => R(x,y+4,2,12,'#8a5a2b')+R(x-5,y+2,12,3,'#1f8f3d')+R(x-3,y,8,2,'#4fd16a');
  let b;
    if (id === 'goy-city') {
    b = R(0,0,64,18,'#060a18')+R(0,18,64,11,'#0d1633')+R(50,3,6,6,'#dbeafe')+R(10,5,1,1,'#fff')+R(26,3,1,1,'#fff')+R(40,6,1,1,'#67e8f9')+
      R(3,10,9,19,'#141b30')+R(5,12,2,2,'#ffe27a')+R(8,16,2,2,'#35d0f0')+R(5,20,2,2,'#ffe27a')+R(8,24,2,2,'#ff5ea8')+
      R(14,6,11,23,'#1b223a')+R(16,9,2,2,'#7dd3fc')+R(20,9,2,2,'#ffe27a')+R(16,14,2,2,'#ff5ea8')+R(20,18,2,2,'#ffe27a')+R(14,5,11,1,'#35d0f0')+
      R(27,13,12,16,'#182038')+R(28,22,10,2,'#ff4757')+R(29,24,8,4,'#ffe27a')+R(29,19,8,2,'#ff5ea8')+
      R(41,8,10,21,'#11182c')+R(43,11,2,2,'#ffe27a')+R(47,15,2,2,'#35d0f0')+R(43,19,2,2,'#67e8f9')+R(41,7,10,1,'#ff5ea8')+
      R(53,16,9,13,'#1a2238')+R(54,22,7,2,'#4ddb7a')+R(55,24,5,4,'#7dd3fc')+
      R(0,29,64,6,'#181c28')+R(0,29,64,1,'#35d0f0')+R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  } else if (id === 'volcano-drift' || id === 'volcano-run') {
    b = R(0,0,64,11,'#c83e2b')+R(0,11,64,9,'#ff7b2e')+R(0,20,64,6,'#ffb84d')+R(48,3,8,8,'#fff0a8')+
      P('8,26 24,6 38,6 54,26','#4a2c24')+P('38,6 54,26 32,26','#2e1a16')+
      R(24,5,14,2,'#ff4518')+R(29,7,3,7,'#ff8c26')+R(30,14,4,6,'#ff5e1a')+R(28,20,7,6,'#ff7a22')+
      R(25,1,6,3,'#787482')+R(31,0,5,3,'#5c5966')+
      R(0,26,64,3,'#3a2a30')+R(0,29,64,6,'#28242e')+R(0,29,64,1,'#ff5a2a')+
      R(5,32,7,1,'#ff9a3c')+R(21,32,7,1,'#ff9a3c')+R(37,32,7,1,'#ff9a3c')+R(53,32,7,1,'#ff9a3c');
  } else if (id === 'coral-harbor' || id === 'palm-bay') {
    b = R(0,0,64,10,'#21608a')+R(0,10,64,9,'#4298b8')+R(0,19,64,7,'#11b5b5')+R(0,24,64,2,'#7ff3ee')+
      R(10,16,18,2,'#8a5a2b')+R(12,18,2,5,'#6b3f1d')+R(22,18,2,5,'#6b3f1d')+
      R(46,7,6,15,'#fff4d6')+R(46,10,6,3,'#ff5a3c')+R(46,16,6,3,'#ff5a3c')+R(47,5,4,2,'#ffd23f')+
      R(40,21,16,5,'#5f6f7f')+R(0,26,64,3,'#d9c698')+R(0,29,64,6,'#2c3b4f')+R(0,29,64,1,'#35d0f0')+
      R(4,32,8,1,'#fff4d6')+R(20,32,8,1,'#fff4d6')+R(36,32,8,1,'#fff4d6')+R(52,32,8,1,'#fff4d6');
  } else if (id === 'palm-sprint') {
    b = R(0,0,64,10,'#38b6ff')+R(0,10,64,8,'#9ce8ff')+R(8,3,7,7,'#ffe45e')+
      P('0,24 14,13 28,24','#39b54a')+P('20,24 38,11 56,24','#279c3f')+P('44,24 58,14 64,20 64,24','#4fd16a')+
      R(0,23,64,3,'#25c29a')+R(0,26,64,3,'#ffe28a')+palm(14,10)+palm(48,9)+
      R(0,29,64,6,'#3a4254')+R(0,29,64,1,'#4ddb7a')+
      R(4,32,8,1,'#ffe27a')+R(20,32,8,1,'#ffe27a')+R(36,32,8,1,'#ffe27a')+R(52,32,8,1,'#ffe27a');
  } else {
    b = R(0,0,64,12,'#2b8ff0')+R(0,12,64,10,'#7cc8ff')+R(46,4,8,8,'#ffd23f')+R(0,20,64,9,'#1fa6e0')+
      R(6,23,6,1,'#fff')+R(30,25,8,1,'#fff')+R(48,22,6,1,'#fff')+R(0,26,64,3,'#f6dc94')+palm(10,8)+road;
  }
  return `<svg viewBox="0 0 64 36" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${b}</svg>`;
}

function renderLobbyArenas() {
  const box = $('lobbyArenaGrid');
  if (!box) return;
  box.innerHTML = '';
  const list = (catalog?.tracks && catalog.tracks.length) ? catalog.tracks : DEFAULT_TRACKS;
  list.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mp-arena-card' + (t.id === trackId ? ' active' : '');
    btn.dataset.track = t.id;
    const svgWrap = document.createElement('div');
    svgWrap.className = 'mp-arena-media';
    svgWrap.innerHTML = arenaThumbSVG(t.id);
    const img = document.createElement('img');
    img.className = 'mp-arena-thumb-img';
    img.alt = String(t.name || t.id);
    img.decoding = 'async';
    svgWrap.appendChild(img);
    const label = document.createElement('span');
    label.textContent = String(t.name || t.id).toUpperCase();
    btn.append(svgWrap, label);
    btn.onclick = () => {
      trackId = t.id;
      if ($('trackSelect')) $('trackSelect').value = trackId;
      renderLobbyArenas();
      broadcastLobby();
    };
    box.appendChild(btn);
    try {
      thumb('track', t, url => {
        if (url && img.isConnected) {
          img.src = url;
          img.classList.add('is-loaded');
        }
      });
    } catch (e) { console.warn(e); }
  });
  updateLobbyFocusUI();
}



// === EXAMPLE: Real 3D 4-Player Split-Screen Simulation with Full Compact Solo HUD (No Pause/Controls) ===
let mpExRaf = 0, mpExRunning = false, mpExScene = null, mpExT = 0;
function stopMpExample() {
  mpExRunning = false;
  cancelAnimationFrame(mpExRaf);
  try { mpExScene?.dispose?.(); } catch {}
  mpExScene = null;
  $('mpExampleOverlay')?.classList.add('hidden');
}
function fillExSegs(el, frac, isRpm) {
  if (!el) return;
  if (el.children.length !== 10) el.innerHTML = '<i></i>'.repeat(10);
  const n = Math.max(0, Math.min(10, Math.round(frac * 10)));
  for (let k = 0; k < 10; k++) {
    const cls = k < n ? (isRpm ? (k >= 8 ? 'on r' : k >= 6 ? 'on o' : k >= 3 ? 'on g' : 'on') : 'on') : '';
    el.children[k].className = cls;
  }
}
function drawExMap(mapCache, sim, idx) {
  const cv = $('mpExMap' + idx);
  if (!cv || !mapCache) return;
  const g = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  g.drawImage(mapCache.c, 0, 0, w, h);
  const sx = w / mapCache.c.width, sy = h / mapCache.c.height;
  sim.forEach((c, j) => {
    const q = mapCache.P([c.x, c.z]);
    g.fillStyle = c.car.color || '#ffd23f';
    g.strokeStyle = j === idx ? '#ffffff' : '#070b18';
    g.lineWidth = j === idx ? 1.4 : 0.8;
    g.beginPath();
    g.arc(q[0] * sx, q[1] * sy, j === idx ? 3.2 : 2.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  });
}
function startMpExample() {
  const ov = $('mpExampleOverlay');
  if (!ov) return;
  ov.classList.remove('hidden');
  mpExRunning = true;
  const tid = ($('trackSelect')?.value && TRACKS[$('trackSelect').value]) ? $('trackSelect').value : trackId;
  const trackDef = TRACKS[tid] || TRACKS['goy-city'];
  const T = buildTrack({ ...trackDef, id: tid });
  const mapCache = buildMpMap(T);
  if ($('mpExampleTitle')) $('mpExampleTitle').textContent = `${tid.replaceAll('-', ' ').toUpperCase()} — 4 PLAYER 3D`;
  const cv = $('mpExampleCanvas3d');
  if (!cv) return;
  try { mpExScene?.dispose?.(); } catch {}
  mpExScene = new SoloScene(cv, T, trackDef.theme || 'city');
  const exCars = [
    catalog.cars[0] || { id: 'sunray-gt', color: '#ff5a3c', top_speed: 188, transmission: 'manual' },
    catalog.cars[1] || { id: 'monsoon-x', color: '#ffd23f', top_speed: 194, transmission: 'manual' },
    catalog.cars[2] || { id: 'viper-r',   color: '#4ddb7a', top_speed: 215, transmission: 'manual' },
    catalog.cars[3] || { id: 'reef-rs',   color: '#35d0f0', top_speed: 178, transmission: 'automatic' }
  ];
  const slots = [
    { fOff: -2.2, lane: -3.8, speed: 46 },
    { fOff: -3.9, lane:  3.8, speed: 44 },
    { fOff: -5.8, lane: -3.8, speed: 43 },
    { fOff: -7.5, lane:  3.8, speed: 42 }
  ];
  const sim = slots.map((sl, i) => {
    const f = ((T.N + sl.fOff) % T.N + T.N) % T.N;
    const sp = pointAt(T, f, sl.lane);
    const carObj = exCars[i];
    mpExScene.placeCar('ex' + i, sp.x, sp.z, sp.yaw, carObj.color || '#ff5a3c', 0, carObj);
    const pb = $('mpExP' + i);
    if (pb) pb.style.background = carObj.color || '#ffd23f';
    return { id: 'ex' + i, car: carObj, cum: sl.fOff, lane: sl.lane, baseSpd: sl.speed, speedKmh: 0, x: sp.x, z: sp.z, yaw: sp.yaw };
  });
  let last = performance.now();
  mpExT = 0;
  function tick(now) {
    if (!mpExRunning || !mpExScene) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    mpExT += dt;
    const tStr = `${String(Math.floor(mpExT / 60)).padStart(2, '0')}:${String(Math.floor(mpExT % 60)).padStart(2, '0')}.${Math.floor((mpExT % 1) * 10)}`;
    sim.forEach((c, i) => {
      const fi = ((Math.floor(c.cum) % T.N) + T.N) % T.N;
      const ahead = (fi + 10) % T.N;
      const cornerCap = Math.sqrt(32 / Math.max(T.curv[ahead] || 0, 1e-4)) * 0.92;
      const surge = 1 + 0.14 * Math.sin(mpExT * (0.9 + i * 0.25) + i * 1.4);
      const spd = Math.min(c.baseSpd * surge, cornerCap);
      c.cum += (spd * dt) / T.ds;
      c.speedKmh = spd * 3.6;
      const f = ((T.N + c.cum) % T.N + T.N) % T.N;
      const sp = pointAt(T, f, c.lane + Math.sin(mpExT * 0.8 + i * 2) * 1.2);
      c.x = sp.x; c.z = sp.z; c.yaw = sp.yaw;
      mpExScene.placeCar(c.id, c.x, c.z, c.yaw, c.car.color || '#ff5a3c', 0, c.car);
    });
    mpExScene.renderSplitScreen4(sim, dt);
    sim.forEach((c, i) => {
      const rank = 1 + sim.filter(o => o.cum > c.cum).length;
      const lap = Math.min(3, Math.max(1, Math.floor(Math.max(0, c.cum) / T.N) + 1));
      const vmax = c.car.top_speed || 188;
      const spd = Math.round(c.speedKmh);
      const isMan = String(c.car.transmission || '').toLowerCase().startsWith('man');
      const gear = Math.max(1, Math.min(6, Math.ceil((spd / vmax) * 6)));
      const rpm = Math.min(1, ((spd % (vmax / 6 + 1)) / (vmax / 6 + 1)) * 0.65 + (spd / vmax) * 0.45);
      const n2o = 0.45 + 0.45 * Math.sin(mpExT * 0.6 + i);
      if ($('mpExPos' + i)) $('mpExPos' + i).textContent = String(rank);
      if ($('mpExLap' + i)) $('mpExLap' + i).textContent = String(lap);
      if ($('mpExTim' + i)) $('mpExTim' + i).textContent = tStr;
      if ($('mpExSpd' + i)) $('mpExSpd' + i).textContent = String(spd);
      const gEl = $('mpExGear' + i);
      if (gEl) gEl.innerHTML = isMan ? `<b>MAN</b><em>${gear}</em>` : `<b>AUTO</b><em>D</em>`;
      fillExSegs($('mpExRpm' + i), rpm, true);
      fillExSegs($('mpExN2o' + i), n2o, false);
      drawExMap(mapCache, sim, i);
    });
    mpExRaf = requestAnimationFrame(tick);
  }
  cancelAnimationFrame(mpExRaf);
  mpExRaf = requestAnimationFrame(tick);
}
$('mpExampleBtn')?.addEventListener('click', startMpExample);
$('mpExampleCloseBtn')?.addEventListener('click', stopMpExample);


const openCtrlGuide = () => $('ctrlGuideModal')?.classList.remove('hidden');
const closeCtrlGuide = () => $('ctrlGuideModal')?.classList.add('hidden');
$('lobbyCtrlGuideBtn')?.addEventListener('click', openCtrlGuide);
$('pauseCtrlGuideBtn')?.addEventListener('click', openCtrlGuide);
$('closeCtrlGuideBtn')?.addEventListener('click', closeCtrlGuide);
$('ctrlGuideModal')?.addEventListener('click', e => { if (e.target?.id === 'ctrlGuideModal') closeCtrlGuide(); });
