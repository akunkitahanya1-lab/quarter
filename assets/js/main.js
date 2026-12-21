import { drawShowroom } from './garage-2d.js';
import { connectRoom, makeRoomCode, makePlayerId, loadCatalog, saveResult } from './network.js';
import { CARS, mergeCarCatalog, getCarById, isManualCar } from './cars.js';
import { IslandScene } from './scene.js';

const $ = id => document.getElementById(id);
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
  if (id === 'mpSetupScreen') animIn($('mpSetupCard'), { y: 22, scale: 0.95, duration: 0.38 });
  if (id === 'lobbyScreen') animIn($('lobbyScreen')?.querySelector('.mp-lobby-layout'), { y: 16, scale: 0.98, duration: 0.36 });
}

const DEFAULT_TRACKS = [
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
let raf = 0;
let lastSend = 0;
let startAt = 0;
let paused = false;
let finished = false;
let elapsed = 0;

// Room setup config chosen on #mpSetupScreen
let maxPlayers = 4;
let useBots = true;
let botDiff = 'medium'; // 'easy' | 'medium' | 'hard'
let trackId = 'coastline-loop';
let modeId = 'grand-prix';
let carId = 'sunray-gt';

const input = { steer: 0, throttle: 0, brake: 0, clutch: 0, drift: false, nitro: false, shift: 0 };
const car = { position: { x: 57, z: 0 }, yaw: Math.PI / 2, speedKmh: 0, gear: 1, rpm: 0, lap: 1, lastAngle: 0, progress: 0 };

try {
  const _cat = await loadCatalog();
  catalog = {
    tracks: (_cat.tracks && _cat.tracks.length) ? _cat.tracks : DEFAULT_TRACKS.slice(),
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
    const u = new URL('controller.html', location.href);
    u.searchParams.set('room', code);
    return u.href;
  } catch {
    return `controller.html?room=${encodeURIComponent(code)}`;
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
  if ($('lobbySummary')) {
    const botTxt = useBots ? `BOT: ${botDiff.toUpperCase()}` : 'TANPA BOT';
    $('lobbySummary').textContent = `${maxPlayers} PLAYER · ${botTxt} · ${track.name.toUpperCase()}`;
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
        const badge = isHost ? '★ HOST' : (p.ready ? 'READY ✓' : 'PILIH MOBIL');
        cards.push(
          `<div class="mp-slot joined ${isHost ? 'host' : ''}" data-slot="${slot}">` +
          `<div class="mp-slot-top"><span class="mp-slot-num">P${slot}</span><span class="mp-slot-badge">${badge}</span></div>` +
          `<div class="mp-slot-canvas-wrap"><canvas id="slotCv${slot}" width="280" height="148"></canvas></div>` +
          `<div class="mp-slot-meta">` +
          `<div class="mp-slot-name">${escapeHtml(p.name)}</div>` +
          `<div class="mp-slot-car">${escapeHtml(c.name)} · ${isManualCar(c) ? 'MAN' : 'AUTO'} · ${c.top_speed} KM/H</div>` +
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
    }
    if (G && typeof G.fromTo === 'function') {
      G.fromTo('#mpSlotGrid .mp-slot', { opacity: 0.7, y: 10 }, { opacity: 1, y: 0, duration: 0.25, stagger: 0.05, clearProps: 'transform,opacity' });
    }
  }

  // Keep legacy #playerList updated just in case
  if ($('playerList')) {
    $('playerList').innerHTML = sorted.map(p => {
      const c = getCarById(p.carId || carId);
      return `<div class="player-row"><span>P${p.slot} ${escapeHtml(p.name)} · ${escapeHtml(c.name)}</span><span>${p.id === captainId ? '★ HOST' : (p.ready ? 'READY' : 'LOBBY')}</span></div>`;
    }).join('');
  }
}

function handleControllerNav(p) {
  const player = players.get(p.id);
  if (!player) return;
  const isCap = p.id === captainId;
  const action = p.action;
  const focus = p.focus || 'car';

  if (focus === 'car') {
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      player.carId = pickNextFreeCar(player.carId, player.id, dir);
    } else if (p.carId) {
      player.carId = getFirstFreeCar(p.carId, player.id);
    } else if (action === 'ok') {
      player.ready = !player.ready;
    }
    if (isCap) {
      carId = player.carId;
      if ($('carSelect')) $('carSelect').value = carId;
    }
  } else if (focus === 'arena' && isCap) {
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      trackId = catalog.tracks[(getTrackIndex() + dir + catalog.tracks.length) % catalog.tracks.length].id;
      if ($('trackSelect')) $('trackSelect').value = trackId;
    }
  } else if (focus === 'mode' && isCap) {
    if (action === 'left' || action === 'right') {
      const dir = action === 'right' ? 1 : -1;
      modeId = RACE_MODES[(getModeIndex() + dir + RACE_MODES.length) % RACE_MODES.length].id;
    }
  } else if (focus === 'start' && isCap && action === 'ok') {
    if (phase === 'lobby') startRace(true);
    return;
  } else if (action === 'ready') {
    player.ready = !player.ready;
  }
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
  $('botDiffGroup')?.classList.toggle('disabled', !useBots);
});
bindSegGroup('optBotDiff', val => { botDiff = val || 'medium'; });
bindSegGroup('optMapGrid', val => {
  trackId = val || 'coastline-loop';
  if ($('trackSelect')) $('trackSelect').value = trackId;
});

async function createRoom() {
  room = makeRoomCode();
  players.clear();
  captainId = null;
  phase = 'lobby';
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
      players.set(p.id, {
        id: p.id,
        name: p.name || `RACER ${slot}`,
        slot,
        carId: assignedCar.id,
        ready: false,
        joinedAt: Date.now(),
        input: {},
        color: SLOT_COLORS[(slot - 1) % SLOT_COLORS.length]
      });
      if (!captainId) captainId = p.id;
      broadcastLobby();
      net.send('player-state', {
        id: hostId,
        name: 'HOST',
        x: car.position.x,
        z: car.position.z,
        yaw: car.yaw,
        color: 0xe85b45,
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
      pl.input = p.input || {};
      if (p.id === captainId || players.size === 1) Object.assign(input, p.input || {});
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

  if ($('roomCode')) $('roomCode').textContent = room;
  const urlHref = makeControllerUrl(room);
  if ($('controllerUrl')) $('controllerUrl').textContent = urlHref;
  renderQrSafe($('qrBox'), urlHref);
  refreshPlayers();
  show('lobbyScreen');
  if ($('lobbyStatus')) $('lobbyStatus').textContent = `Room siap! Maks. ${maxPlayers} player. Yang join duluan otomatis jadi ★ HOST.`;
}

function quickDemo() {
  openMpSetup();
}

function startRace(broadcast = true) {
  trackId = $('trackSelect')?.value || trackId;
  const cap = captainId ? players.get(captainId) : null;
  carId = (cap && cap.carId) || $('carSelect')?.value || carId;
  const activeCar = getCarById(carId);
  phase = 'racing';
  if (broadcast && net) {
    net.send('race-start', {
      trackId,
      modeId,
      useBots,
      botDiff,
      carId: activeCar.id,
      carName: activeCar.name,
      topSpeed: activeCar.top_speed,
      transmission: activeCar.transmission,
      captainId
    });
    broadcastLobby();
  }
  show('gameScreen');
  $('trackHud').textContent = `${trackId.replaceAll('-', ' ').toUpperCase()} · ${RACE_MODES[getModeIndex()].name}`;
  $('finishOverlay').classList.add('hidden');
  $('pauseOverlay').classList.add('hidden');
  scene?.dispose();
  scene = new IslandScene($('gameCanvas'));
  car.position = { x: 57, z: 0 };
  car.yaw = 0;
  car.speedKmh = 0;
  car.gear = 1;
  car.rpm = 0;
  car.lap = 1;
  car.progress = 0;
  car.lastAngle = 0;
  elapsed = 0;
  startAt = performance.now();
  paused = false;
  finished = false;
  $('countdown').classList.remove('hidden');
  let n = 3;
  $('countdown').textContent = n;
  const timer = setInterval(() => {
    n--;
    if (n <= 0) { clearInterval(timer); $('countdown').classList.add('hidden'); }
    else $('countdown').textContent = n;
  }, 800);
  cancelAnimationFrame(raf);
  loop();
}

function drawMpMinimap(activeCar) {
  const cv = $('mpMap');
  if (!cv) return;
  const g = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#0d1930';
  g.fillRect(0, 0, w, h);

  const cx = w / 2, cy = h / 2;
  const sx = (w * 0.39) / 57;
  const sy = (h * 0.38) / 43;

  g.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const x = cx + Math.cos(a) * 57 * sx;
    const y = cy + Math.sin(a) * 43 * sy;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.strokeStyle = '#ff5a3c';
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = '#3b4454';
  g.lineWidth = 7;
  g.stroke();
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 1;
  g.setLineDash([3, 3]);
  g.stroke();
  g.setLineDash([]);

  g.fillStyle = '#fff';
  g.fillRect(cx + 57 * sx - 5, cy - 2, 10, 4);

  players.forEach(p => {
    if (p.x === undefined) return;
    g.fillStyle = '#35d0f0';
    g.beginPath();
    g.arc(cx + p.x * sx, cy + p.z * sy, 3.2, 0, Math.PI * 2);
    g.fill();
  });

  const px = cx + car.position.x * sx;
  const py = cy + car.position.z * sy;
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

function loop(now = performance.now()) {
  if (!scene || finished) return;
  const dt = Math.min(0.04, (now - (loop.last || now)) / 1000);
  loop.last = now;
  const activeCar = getCarById(carId);
  const topSpeedKmh = activeCar.top_speed;
  const isMan = isManualCar(activeCar);

  if (!paused) {
    const maxEff = topSpeedKmh * (input.nitro ? 1.12 : 1.0);
    const accelRate = 28 + (activeCar.acceleration || 8) * 3.8;
    const brakeRate = 120 + (activeCar.handling || 8) * 8;
    if (isMan) {
      if (input.shift === 1) { car.gear = Math.min(6, car.gear + 1); input.shift = 0; }
      if (input.shift === -1) { car.gear = Math.max(1, car.gear - 1); input.shift = 0; }
      const gearCap = (topSpeedKmh / 6) * car.gear;
      const clutchMul = input.clutch ? 0.12 : 1;
      if (input.throttle) car.speedKmh += accelRate * clutchMul * dt;
      car.speedKmh -= (input.brake ? brakeRate : 22) * dt;
      car.speedKmh = Math.max(0, Math.min(Math.min(maxEff, gearCap * (input.nitro ? 1.12 : 1)), car.speedKmh));
    } else {
      if (input.throttle) car.speedKmh += accelRate * dt;
      car.speedKmh -= (input.brake ? brakeRate : 20) * dt;
      car.speedKmh = Math.max(0, Math.min(maxEff, car.speedKmh));
      car.gear = Math.max(1, Math.min(6, Math.ceil((car.speedKmh / topSpeedKmh) * 6)));
    }
    car.rpm = Math.min(1, (car.speedKmh % (topSpeedKmh / 6 + 0.1)) / (topSpeedKmh / 6 + 0.1) * 0.8 + (car.speedKmh / topSpeedKmh) * 0.25);

    const speedNorm = car.speedKmh / 4.2;
    const turn = (0.75 + speedNorm / 65) * input.steer * (input.drift ? 1.6 : 1);
    car.yaw -= turn * dt;
    car.position.x += Math.sin(car.yaw) * speedNorm * dt * 0.55;
    car.position.z += Math.cos(car.yaw) * speedNorm * dt * 0.55;

    const radial = Math.sqrt((car.position.x / 57) ** 2 + (car.position.z / 43) ** 2);
    if (radial > 1.35) { car.speedKmh *= 0.965; car.position.x *= 0.998; car.position.z *= 0.998; }
    const angle = Math.atan2(car.position.z / 43, car.position.x / 57);
    let delta = angle - car.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    if (delta > 0) car.progress += delta / (Math.PI * 2);
    car.lastAngle = angle;
    if (car.progress >= car.lap) {
      car.progress = 0;
      car.lap++;
      if (car.lap > 3) finishRace();
    }
    elapsed = now - startAt;
  }

  scene.render({ ...car, speed: car.speedKmh / 4.2, color: activeCar.color, carId: activeCar.id }, players);
  drawMpMinimap(activeCar);
  if ($('mpGear')) $('mpGear').textContent = isMan ? `G${car.gear}` : 'D';
  if ($('mpRpmFill')) $('mpRpmFill').style.width = `${Math.round(car.rpm * 100)}%`;
  $('speedHud').textContent = `${Math.round(car.speedKmh)} / ${topSpeedKmh} KM/H`;
  $('lapHud').textContent = Math.min(car.lap, 3) + '/3';
  $('timeHud').textContent = formatTime(elapsed);
  const totalRacers = useBots ? maxPlayers : Math.max(1, players.size);
  $('positionHud').innerHTML = `1<sup>/${totalRacers}</sup>`;

  if (net && now - lastSend > 100) {
    lastSend = now;
    net.send('player-state', {
      id: hostId,
      name: 'HOST',
      x: car.position.x,
      z: car.position.z,
      yaw: car.yaw,
      color: 0xe85b45,
      speed: car.speedKmh / 4.2,
      speedKmh: Math.round(car.speedKmh),
      topSpeed: topSpeedKmh,
      carId: activeCar.id,
      carName: activeCar.name,
      transmission: activeCar.transmission,
      gear: car.gear,
      rpm: car.rpm,
      lap: car.lap
    });
    players.forEach(p => { if (p.x !== undefined) scene.updateCar(p.id, p.x, p.z, p.yaw, p.color); });
  }
  raf = requestAnimationFrame(loop);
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
$('createRoomBtn').onclick = openMpSetup;
$('setupBackBtn').onclick = () => show('menuScreen');
$('confirmCreateRoomBtn').onclick = createRoom;
$('quickDemoBtn').onclick = quickDemo;
$('backMenuBtn').onclick = () => { net?.close(); show('menuScreen'); };
$('startRaceBtn').onclick = () => startRace(true);
$('pauseBtn').onclick = () => { paused = true; phase = 'paused'; $('pauseOverlay').classList.remove('hidden'); net?.send('race-pause', { paused: true }); broadcastLobby(); };
$('resumeBtn').onclick = () => { paused = false; phase = 'racing'; $('pauseOverlay').classList.add('hidden'); net?.send('race-pause', { paused: false }); broadcastLobby(); };
$('exitRaceBtn').onclick = () => { cancelAnimationFrame(raf); scene?.dispose(); scene = null; phase = 'lobby'; show('lobbyScreen'); broadcastLobby(); };
$('returnLobbyBtn').onclick = () => { scene?.dispose(); scene = null; phase = 'lobby'; show('lobbyScreen'); broadcastLobby(); };
$('copyUrlBtn').onclick = () => navigator.clipboard?.writeText($('controllerUrl').textContent);

// Keyboard Enter creates room on Setup screen + driving keys in race
window.addEventListener('keydown', e => {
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
