/* ===========================================================
   LABIRIN LAPAR - game.js (Retro Pixel Art Edition)
   Isi: data, pembuat labirin, logika game, audio chiptune,
   render pixel art penuh layar dengan detail arsitektur &
   dekorasi tiap tema, joystick analog kiri, dan antarmuka.
   =========================================================== */
(function () {
'use strict';
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], TAU = Math.PI * 2;
const FONT = "'Press Start 2P','VT323','Courier New',monospace";

/* ---------- data ---------- */
// [nama, warna dinding, warna latar, warna aksen, [3 makanan], gaya tema]
const TH = [
  ['PADANG HIJAU', '#3fd05a', '#173d1c', '#ff7ab8', [0, 1, 2], 'grass'],
  ['KERAJAAN PERMEN', '#ff6fb5', '#4a1740', '#ffe066', [6, 4, 7], 'candy'],
  ['REROMBAKAN KUNO', '#d9b26a', '#2b2418', '#ffd27a', [3, 5, 7], 'ruin'],
  ['LEMBAH ES', '#7fd6ff', '#10294a', '#ffffff', [0, 3, 6], 'ice'],
  ['PENJARA LAVA', '#ff6a3a', '#2a0d08', '#ffb000', [5, 1, 2], 'lava'],
  ['HUTAN ANGKER', '#9a7ad8', '#0f0a1a', '#7dff9a', [0, 2, 7], 'forest'],
  ['DESA JAMUR', '#ff6a5a', '#2a3a1a', '#ffffff', [0, 1, 7], 'shroom'],
  ['GUA KRISTAL', '#b46bff', '#1a1040', '#6bf0ff', [2, 6, 4], 'crystal'],
  ['KUIL GURUN', '#f0b94a', '#4a3418', '#ff6a3a', [0, 1, 2], 'desert'],
  ['KOTA NEON', '#00e5ff', '#0a0a24', '#ff2bd6', [5, 4, 3], 'cyber'],
  ['DUNIA BAWAH LAUT', '#3fb0ff', '#06284a', '#ff8a6a', [3, 2, 1], 'ocean'],
  ['KERAJAAN AWAN', '#bcd4ff', '#2a3f70', '#ffd34d', [6, 7, 4], 'cloud'],
  ['RAWA BERACUN', '#9ae030', '#16260c', '#c8ff3a', [0, 3, 2], 'swamp'],
  ['BENTENG GELAP', '#8a90b0', '#14141c', '#ff9a2a', [5, 3, 7], 'castle'],
  ['LABIRIN SIBER', '#2bff88', '#021a10', '#2b9bff', [5, 4, 6], 'cyber'],
  ['BENTENG BEKU', '#a8e6ff', '#18325a', '#ffffff', [6, 4, 7], 'ice'],
  ['INTI MAGMA', '#ff5a1a', '#240804', '#ffe04a', [1, 5, 2], 'lava'],
  ['DIMENSI BAYANGAN', '#a05bff', '#08050f', '#ff4bd0', [2, 6, 3], 'crystal'],
  ['LABORATORIUM HILANG', '#8fe0b8', '#101a18', '#b6ff3a', [4, 7, 0], 'lab'],
  ['MIMPI BURUK AKHIR', '#ff2a50', '#060006', '#ffffff', [5, 7, 3], 'castle']
];
const CHR = [['KLASIK', '#ffd400'], ['BARA', '#ff7a1a'], ['BAYANGAN', '#b46bff'], ['SALJU', '#4bc8ff'], ['RACUN', '#4fe05a']];
const GCOL = ['#ff3b3b', '#ff85d0', '#3be8ff'];
const DF = [
  { n: 'MUDAH',  cw: 11, ch: 7,  br: .52, st: .2, fd: 11, tm: 165, gh: 1, gs: 2.8, chase: .30, ds: ['Jalur lebih luas', '1 hantu lambat', 'Waktu longgar'] },
  { n: 'NORMAL', cw: 14, ch: 9,  br: .22, st: .4, fd: 17, tm: 195, gh: 2, gs: 3.5, chase: .50, ds: ['Banyak persimpangan', '2 hantu', 'Perlu strategi'] },
  { n: 'SULIT',  cw: 18, ch: 11, br: .03, st: .6, fd: 25, tm: 255, gh: 3, gs: 4.1, chase: .70, ds: ['Labirin luas & rumit', '3 hantu pemburu', 'Banyak jalan buntu'] }
];
const DCLS = ['e', 'm', 'h'], DCOL = ['#4fe05a', '#ffd400', '#ff4757'];
const PSPEED = 5.5;

/* ---------- warna ---------- */
const hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const rgb = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const p = hx(a), q = hx(b); return rgb(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); };
const lum = h => { const c = hx(h); return .3 * c[0] + .59 * c[1] + .11 * c[2]; };
const wallCol = i => { const c = TH[i][1]; return lum(c) < 110 ? mix(c, '#ffffff', .35) : c; };
const floorCol = i => mix(TH[i][2], '#05030f', .45);
const fmtNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* ---------- penyimpanan ---------- */
const DEF = { mv: .5, sv: .8, ch: 0, js: 1, jz: 1, plays: 0, prog: {} };
let S = JSON.parse(JSON.stringify(DEF));
try { const o = JSON.parse(localStorage.getItem('LL_SAVE2')); if (o) Object.assign(S, o); } catch (e) {}
try { const n = JSON.parse(localStorage.getItem('LL_SAVE3')); if (n) Object.assign(S, n); } catch (e) {}
if (!S.prog) S.prog = {};
const save = () => { try { localStorage.setItem('LL_SAVE3', JSON.stringify(S)); } catch (e) {} };

/* ---------- labirin & dekorasi ---------- */
function rng(s) {
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function gen(si, di) {
  const d = DF[di], r = rng(si * 977 + di * 7919 + 13), cw = d.cw + si % 3 - 1, ch = d.ch + si % 2, W = 2 * cw + 1, H = 2 * ch + 1, g = [];
  for (let y = 0; y < H; y++) g.push(new Array(W).fill(1));
  const seen = new Set([0]), st = [[0, 0]]; let ld = -1; g[1][1] = 0;
  while (st.length) {
    const [cx, cy] = st[st.length - 1], op = [];
    for (let q = 0; q < 4; q++) {
      const nx = cx + DX[q], ny = cy + DY[q];
      if (nx >= 0 && ny >= 0 && nx < cw && ny < ch && !seen.has(ny * cw + nx)) op.push(q);
    }
    if (!op.length) { st.pop(); ld = -1; continue; }
    const q = (op.includes(ld) && r() < d.st + .3) ? ld : op[r() * op.length | 0], nx = cx + DX[q], ny = cy + DY[q];
    seen.add(ny * cw + nx); g[2 * cy + 1 + DY[q]][2 * cx + 1 + DX[q]] = 0; g[2 * ny + 1][2 * nx + 1] = 0; st.push([nx, ny]); ld = q;
  }
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    const op = [], cl = [];
    for (let q = 0; q < 4; q++) {
      const nx = cx + DX[q], ny = cy + DY[q];
      if (g[2 * cy + 1 + DY[q]][2 * cx + 1 + DX[q]] === 0) op.push(q);
      else if (nx >= 0 && ny >= 0 && nx < cw && ny < ch) cl.push(q);
    }
    if (op.length === 1 && cl.length && r() < d.br) {
      const q = cl[r() * cl.length | 0];
      g[2 * cy + 1 + DY[q]][2 * cx + 1 + DX[q]] = 0;
    }
  }
  const dist = []; for (let y = 0; y < H; y++) dist.push(new Array(W).fill(-1));
  dist[1][1] = 0; const qu = [[1, 1]]; let ex = 1, ey = 1, md = 0;
  for (let i = 0; i < qu.length; i++) {
    const [x, y] = qu[i];
    for (let q = 0; q < 4; q++) {
      const nx = x + DX[q], ny = y + DY[q];
      if (g[ny][nx] === 0 && dist[ny][nx] < 0) {
        dist[ny][nx] = dist[y][x] + 1; qu.push([nx, ny]);
        if (dist[ny][nx] > md) { md = dist[ny][nx]; ex = nx; ey = ny; }
      }
    }
  }
  const fl = qu.filter(([x, y]) => !(x === 1 && y === 1) && !(x === ex && y === ey));
  for (let i = fl.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [fl[i], fl[j]] = [fl[j], fl[i]]; }
  const foods = fl.slice(0, d.fd + (si >> 1)).map(([x, y]) => ({ x, y, t: TH[si][4][r() * 3 | 0] }));
  const far = fl.filter(([x, y]) => dist[y][x] >= md * .45 && !foods.some(f => f.x === x && f.y === y));

  // Precompute detail dekorasi dinding (obor, banner, retakan, permata, pilar) & lantai
  const torches = [], wallProps = [], floorProps = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const h = ((x * 73856093) ^ (y * 19349663) ^ (si * 83492791)) >>> 0;
      if (g[y][x] === 1) {
        const openDown = (y + 1 < H && g[y + 1][x] === 0);
        if (openDown && !(x === ex && y + 1 === ey)) {
          if (h % 9 === 1) torches.push({ x, y, phase: (h % 17) * .37 });
          else if (h % 11 === 3) wallProps.push({ x, y, kind: h % 4 });
        } else {
          if (h % 5 === 0) wallProps.push({ x, y, kind: 10 + (h % 4) });
        }
      } else {
        if (!(x === 1 && y === 1) && !(x === ex && y === ey) && (h % 4 === 0)) {
          floorProps.push({ x, y, kind: h % 5 });
        }
      }
    }
  }

  return { g, W, H, ex, ey, foods, dist, md, cells: qu, far, torches, wallProps, floorProps };
}
const valid = m => m.dist[m.ey][m.ex] > 0 && m.foods.every(f => m.dist[f.y][f.x] > 0);

/* ---------- audio (chiptune) ---------- */
const A = {};
function ac() {
  if (!A.c) { try { A.c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (A.c && A.c.state === 'suspended') A.c.resume();
  return A.c;
}
function tone(f, d, ty, v, at) {
  const c = ac(); if (!c || v <= 0) return;
  const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + (at || 0);
  o.type = ty || 'square'; o.frequency.value = f;
  g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d);
}
function sfx(n) {
  const v = S.sv * .22, T = (a, t, d) => a.forEach((f, i) => tone(f, d || .1, t || 'square', v, i * .08));
  if (n === 'click') tone(660, .05, 'square', v);
  else if (n === 'pel') tone(320, .03, 'square', v * .35);
  else if (n === 'eat') T([880, 1320]);
  else if (n === 'unlock') T([440, 660, 880, 1320]);
  else if (n === 'win') T([523, 659, 784, 1046, 1318], 'square', .14);
  else if (n === 'hit') T([500, 380, 260, 160], 'sawtooth', .12);
  else if (n === 'over') T([400, 300, 200, 110], 'sawtooth', .18);
}
const MEL = {
  menu: [262, 330, 392, 523, 392, 330, 294, 349, 440, 587, 440, 349],
  game: [196, 196, 294, 262, 196, 196, 330, 294, 220, 220, 330, 294, 247, 247, 370, 330]
};
let mi = 0, mt = null;
function music(n) {
  if (mt) { clearInterval(mt); mt = null; }
  if (n === 'off') return;
  mi = 0;
  mt = setInterval(() => {
    if (L.paused) return;
    const a = MEL[n];
    tone(a[mi++ % a.length], .16, 'triangle', S.mv * .1);
    if (mi % 2 === 0) tone(a[0] / 2, .2, 'square', S.mv * .03);
  }, n === 'menu' ? 240 : 170);
}

/* ---------- logika game ---------- */
const L = { paused: false, cb: {}, booted: false };
let G = null;
const cb = L.cb;
const hudUp = () => cb.hud && G && cb.hud({ score: G.score, lives: G.lives, left: G.left, total: G.total, time: Math.ceil(G.time), si: G.si, di: G.di });

function mkGhost(i, c) {
  return { sx: c[0], sy: c[1], px: c[0], py: c[1], tx: c[0], ty: c[1], mv: 0, dir: 2, col: GCOL[i], delay: 2.2 + i * 1.2, i };
}
function start(si, di) {
  const m = gen(si, di); if (!valid(m)) return false;
  const d = DF[di], tm = d.tm + (m.md * .2 | 0);
  G = {
    si, di, m, d, state: 'ready', rdy: 1.7, t: 0, score: 0, lives: 3, time: tm, tmax: tm,
    left: m.foods.length, total: m.foods.length,
    p: { px: 1, py: 1, tx: 1, ty: 1, mv: 0, dir: 0, want: -1, mode: 'idle', anim: 0 },
    fm: new Map(), pel: new Set(), gh: [], inv: 0, parts: [], pops: [],
    eat: 0, open: false, oa: 0, end: 0, bg: null, flash: 0, sid: Date.now()
  };
  m.foods.forEach(f => G.fm.set(f.y * m.W + f.x, f));
  m.cells.forEach(([x, y]) => {
    if (!G.fm.has(y * m.W + x) && !(x === 1 && y === 1) && !(x === m.ex && y === m.ey)) G.pel.add(y * m.W + x);
  });
  for (let i = 0; i < d.gh; i++) G.gh.push(mkGhost(i, m.far[(i * 7) % m.far.length] || [m.ex, m.ey]));
  S.last = [si, di]; S.plays = (S.plays || 0) + 1; save(); L.paused = false; hudUp(); music('game'); return true;
}
function setDir(d) {
  if (!G || (G.state !== 'play' && G.state !== 'ready')) return;
  const p = G.p; p.want = d;
  if (d >= 0 && p.mv && d === (p.dir + 2) % 4) {
    const a = p.tx, b = p.ty; p.tx = p.ox; p.ty = p.oy; p.ox = a; p.oy = b; p.dir = d;
  }
}
function tryDir(d) {
  const p = G.p, nx = Math.round(p.px) + DX[d], ny = Math.round(p.py) + DY[d];
  if (G.m.g[ny] && G.m.g[ny][nx] === 0) {
    p.ox = Math.round(p.px); p.oy = Math.round(p.py); p.tx = nx; p.ty = ny; p.mv = 1; p.dir = d; return true;
  }
  return false;
}
function arrive() {
  const p = G.p, m = G.m, k = p.py * m.W + p.px, f = G.fm.get(k);
  if (G.pel.delete(k)) { G.score += 2; sfx('pel'); }
  if (f) {
    G.fm.delete(k); G.score += 50; G.left--; G.eat = .3; sfx('eat');
    G.pops.push({ x: p.px + .5, y: p.py + .2, l: .9, t: '+50' });
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * TAU, s = 1.2 + Math.random() * 2.5;
      G.parts.push({ x: p.px + .5, y: p.py + .5, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: .48, c: i % 2 ? TH[G.si][3] : '#ffd400' });
    }
    if (!G.left) { G.open = true; G.oa = G.t; sfx('unlock'); cb.open && cb.open(); }
    hudUp();
  }
  if (G.open && p.px === m.ex && p.py === m.ey) {
    G.state = 'win'; p.mode = 'win'; p.mv = 0;
    const tb = Math.floor(G.time) * 5, lb = G.lives * 100, base = G.score; G.score += tb + lb;
    const k2 = G.si + '-' + G.di, prev = S.prog[k2], rec = prev == null || prev < G.score;
    if (rec) S.prog[k2] = G.score;
    save();
    const stars = 1 + (G.lives >= 2 ? 1 : 0) + (G.time / G.tmax >= .35 ? 1 : 0);
    G.info = { score: G.score, base, tb, lb, best: S.prog[k2], rec, stars, si: G.si, di: G.di };
    G.end = 0; sfx('win'); music('off'); hudUp();
  }
}
function stepper(o, speed, dt, pick, onArrive) {
  let s = speed * dt;
  while (s > 0 && G.state === 'play') {
    if (!o.mv) { if (!pick(o)) break; }
    const dx = o.tx - o.px, dy = o.ty - o.py, d = Math.abs(dx) + Math.abs(dy);
    if (s < d) { o.px += Math.sign(dx) * s; o.py += Math.sign(dy) * s; s = 0; }
    else { s -= d; o.px = o.tx; o.py = o.ty; o.mv = 0; onArrive && onArrive(o); }
  }
}
function ghostPick(g) {
  const m = G.m, p = G.p, op = [];
  for (let q = 0; q < 4; q++) if (m.g[g.py + DY[q]] && m.g[g.py + DY[q]][g.px + DX[q]] === 0) op.push(q);
  let c = op.filter(q => q !== (g.dir + 2) % 4);
  if (!c.length) c = op;
  if (!c.length) return false;
  let q;
  if (Math.random() < G.d.chase) {
    let b = 1e9;
    c.forEach(k => {
      const dd = Math.abs(g.px + DX[k] - Math.round(p.px)) + Math.abs(g.py + DY[k] - Math.round(p.py));
      if (dd < b) { b = dd; q = k; }
    });
  } else q = c[Math.random() * c.length | 0];
  g.dir = q; g.tx = g.px + DX[q]; g.ty = g.py + DY[q]; g.mv = 1; return true;
}
function hit() {
  G.lives--; G.flash = .35; sfx('hit'); const p = G.p;
  if (G.lives <= 0) { G.state = 'dead'; p.mode = 'dead'; p.mv = 0; G.end = 0; G.why = 'hantu'; music('off'); sfx('over'); hudUp(); return; }
  Object.assign(p, { px: 1, py: 1, tx: 1, ty: 1, mv: 0, dir: 0, want: -1 }); G.inv = 2.4;
  G.gh.forEach(g => { Object.assign(g, { px: g.sx, py: g.sy, tx: g.sx, ty: g.sy, mv: 0, delay: 1.8 + g.i * .8 }); });
  hudUp();
}
function update(dt) {
  if (!G) return;
  G.t += dt; const p = G.p; p.anim += dt;
  if (G.flash > 0) G.flash -= dt;
  if (G.eat > 0) G.eat -= dt;
  if (G.inv > 0) G.inv -= dt;
  if (G.state === 'ready') { G.rdy -= dt; p.mode = 'idle'; if (G.rdy <= 0) G.state = 'play'; }
  else if (G.state === 'play') {
    const c = Math.ceil(G.time); G.time -= dt;
    if (Math.ceil(G.time) !== c) hudUp();
    if (G.time <= 0) { G.time = 0; G.state = 'dead'; p.mode = 'dead'; p.mv = 0; G.end = 0; G.why = 'waktu'; music('off'); sfx('over'); hudUp(); }
    else {
      stepper(p, PSPEED, dt, o => { if (o.want < 0) return false; return tryDir(o.want) || tryDir(o.dir); }, arrive);
      if (G.state === 'play') {
        p.mode = G.eat > 0 ? 'eat' : p.mv ? 'walk' : 'idle';
        G.gh.forEach(g => {
          if (g.delay > 0) { g.delay -= dt; return; }
          stepper(g, G.d.gs, dt, ghostPick);
          if (G.inv <= 0 && Math.hypot(g.px - p.px, g.py - p.py) < .62 && G.state === 'play') hit();
        });
      }
    }
  } else {
    G.end += dt;
    if (G.end > 1.7 && !G.fired) {
      G.fired = 1;
      (G.state === 'win' ? cb.win && cb.win(G.info) : cb.lose && cb.lose(G.why));
    }
  }
  G.parts = G.parts.filter(q => { q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt; return q.l > 0; });
  G.pops = G.pops.filter(q => { q.y -= dt * .9; q.l -= dt; return q.l > 0; });
}

/* ===========================================================
   Render kanvas RETRO PIXEL ART (100% crisp pixel grid)
   =========================================================== */
const V = { w: 960, h: 540, dpr: 1, rem: 16, key: '' };
const topReserve = () => V.rem * 5.2;
function layout(m) {
  const top = topReserve(), pad = Math.max(8, V.rem * .55);
  const aw = V.w - pad * 2, ah = V.h - top - pad;
  const ts = Math.max(10, Math.floor(Math.min(aw / m.W, ah / m.H)));
  return {
    ts,
    ox: Math.floor((V.w - ts * m.W) / 2),
    oy: Math.floor(top + (ah - ts * m.H) / 2)
  };
}
function newCanvas() {
  const cv = document.createElement('canvas');
  cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
  const c = cv.getContext('2d');
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  c.imageSmoothingEnabled = false;
  return [cv, c];
}
function pxRect(c, x, y, w, h, col) {
  if (col) c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}
function drawSprite(c, cx, cy, size, grid, pal, flipX, rotQuad) {
  const rows = grid.length, cols = grid[0].length;
  const p = Math.max(1, Math.floor(size / Math.max(rows, cols)));
  const w = cols * p, h = rows * p;
  const ox = Math.round(cx - w / 2), oy = Math.round(cy - h / 2);
  for (let r = 0; r < rows; r++) {
    const line = grid[r];
    for (let k = 0; k < cols; k++) {
      let sr = r, sk = k;
      if (rotQuad === 1) { sr = cols - 1 - k; sk = r; }
      else if (rotQuad === 3) { sr = k; sk = rows - 1 - r; }
      if (flipX) sk = cols - 1 - sk;
      const ch = grid[sr][sk];
      const col = pal[ch];
      if (col) {
        c.fillStyle = col;
        c.fillRect(ox + k * p, oy + r * p, p, p);
      }
    }
  }
}

/* Sprite Pixel Art Karakter (12x12) */
const PAC_OPEN = [
  '....OOOO....',
  '..OOHHHHOO..',
  '.OHHMMMMMHO.',
  '.OHMMEMMM...',
  'OHMMMMMMMM..',
  'OHMMMMMM....',
  'OHMMMMMM....',
  'OHMMMMMMMM..',
  '.OHMMMMMMM..',
  '.ODMMMMMMDO.',
  '..OODDDDOO..',
  '....OOOO....'
];
const PAC_HALF = [
  '....OOOO....',
  '..OOHHHHOO..',
  '.OHHMMMMMHO.',
  '.OHMMEMMMMO.',
  'OHMMMMMMMM..',
  'OHMMMMMM....',
  'OHMMMMMMMM..',
  'OHMMMMMMMMO.',
  '.OHMMMMMMHO.',
  '.ODMMMMMMDO.',
  '..OODDDDOO..',
  '....OOOO....'
];
const PAC_SHUT = [
  '....OOOO....',
  '..OOHHHHOO..',
  '.OHHMMMMMHO.',
  '.OHMMEMMMMO.',
  'OHMMMMMMMMMO',
  'OHMMMMMMMMMO',
  'OHMMMMOOOOOO',
  'OHMMMMMMMMMO',
  '.OHMMMMMMHO.',
  '.ODMMMMMMDO.',
  '..OODDDDOO..',
  '....OOOO....'
];
function drawPac(c, cx, cy, size, ci, dir, mode, t, sc, alpha) {
  let frame = PAC_HALF;
  if (mode === 'walk') {
    const f = Math.floor(t * 14) % 4;
    frame = f === 0 ? PAC_SHUT : f === 2 ? PAC_OPEN : PAC_HALF;
  } else if (mode === 'idle') {
    frame = Math.floor(t * 3) % 2 ? PAC_SHUT : PAC_HALF;
  } else if (mode === 'eat' || mode === 'win') {
    frame = Math.floor(t * 10) % 2 ? PAC_OPEN : PAC_HALF;
  } else if (mode === 'dead') {
    frame = PAC_OPEN;
  }
  const base = CHR[ci][1];
  const pal = {
    O: '#090614',
    M: base,
    H: mix(base, '#ffffff', .52),
    D: mix(base, '#000000', .42),
    E: '#ffffff'
  };
  const yo = mode === 'win' ? -Math.abs(Math.floor(Math.sin(t * 8) * 3)) * Math.max(1, Math.floor(size / 12)) : 0;
  c.save();
  if (alpha != null) c.globalAlpha = alpha;
  if (ci === 2 && mode !== 'dead') {
    const p = Math.max(1, Math.floor(size / 12));
    pxRect(c, cx - p * 5, cy + yo - p * 5, p * 10, p * 10, 'rgba(192,112,255,.22)');
  }
  const flipX = dir === 2;
  const rotQuad = dir === 1 ? 1 : dir === 3 ? 3 : 0;
  drawSprite(c, cx, cy + yo, size * (sc || 1), frame, pal, flipX, rotQuad);
  c.restore();
}

/* Sprite Pixel Art Hantu (12x12, 2 frame kaki bergelombang) */
const GHOST_A = [
  '....OOOO....',
  '..OOHHHHOO..',
  '.OHHMMMMMHO.',
  '.OHMMMMMMMO.',
  'OHWWMMWWMMMO',
  'OHWBMMWBMMMO',
  'OHWWMMWWMMMO',
  'OHMMMMMMMMMO',
  'OHMMMMMMMMMO',
  'ODMMMMMMMMDO',
  'ODMMODMMODMO',
  'OO..OO..OO..'
];
const GHOST_B = [
  '....OOOO....',
  '..OOHHHHOO..',
  '.OHHMMMMMHO.',
  '.OHMMMMMMMO.',
  'OHWWMMWWMMMO',
  'OHWBMMWBMMMO',
  'OHWWMMWWMMMO',
  'OHMMMMMMMMMO',
  'OHMMMMMMMMMO',
  'ODMMMMMMMMDO',
  '.ODMMOODMMO.',
  '..OO....OO..'
];
function drawGhost(c, cx, cy, size, col, dir, t) {
  const frame = Math.floor(t * 7) % 2 ? GHOST_A : GHOST_B;
  const pal = {
    O: '#090614',
    M: col,
    H: mix(col, '#ffffff', .45),
    D: mix(col, '#000000', .42),
    W: '#ffffff',
    B: '#1525c7'
  };
  drawSprite(c, cx, cy, size, frame, pal, dir === 2, 0);
}

/* Sprite Pixel Art Makanan (10x10) */
const FOOD_SPRITES = [
  { // 0: apel
    g: [
      '.....OO...',
      '....OGGO..',
      '..OOOTOOO.',
      '.OHRRRRRRO',
      'OHHRRRRRRO',
      'OHRRRRRRRO',
      'ORRRRRRRDO',
      '.ORRRRRDO.',
      '.OODDDDOO.',
      '...OOOO...'
    ],
    p: { O: '#0a0612', R: '#e8262a', H: '#ff8a80', D: '#96121d', G: '#4fe05a', T: '#7a4419' }
  },
  { // 1: stroberi
    g: [
      '...OOOO...',
      '..OGGGGO..',
      '.OGGGGGGO.',
      'ORRYRRYRRO',
      'ORRRRRRRRO',
      '.ORYRRYRO.',
      '.ORRRRRDO.',
      '..ORYRDO..',
      '...ODDO...',
      '....OO....'
    ],
    p: { O: '#0a0612', R: '#ff3b5c', D: '#a81432', G: '#4fe05a', Y: '#ffe066' }
  },
  { // 2: ceri
    g: [
      '.....OOO..',
      '....OGGGO.',
      '...OT..TO.',
      '..OT....TO',
      '.OOO...OOO',
      'OHRRO.OHRR',
      'ORRDO.ORRD',
      '.OOO...OOO',
      '..........',
      '..........'
    ],
    p: { O: '#0a0612', R: '#e62239', H: '#ff9aa8', D: '#8c0e20', G: '#4fe05a', T: '#3d8f29' }
  },
  { // 3: pizza
    g: [
      '.OOOOOOOO.',
      'OCCCCCCCCO',
      'OCCCCCCCCO',
      '.OYYYYYYO.',
      '.OYYRRYYO.',
      '..OYYYYO..',
      '..OYYRYO..',
      '...OYYO...',
      '....OO....',
      '..........'
    ],
    p: { O: '#0a0612', C: '#d9822b', Y: '#ffd43b', R: '#d62828' }
  },
  { // 4: donat
    g: [
      '..OOOOOO..',
      '.ODDDDDDO.',
      'ODPPPPPPDO',
      'OPWPOOPBPO',
      'OPPO..OPPO',
      'OPBO..OYPO',
      'ODPPPPPPDO',
      '.ODDDDDDO.',
      '..OOOOOO..',
      '..........'
    ],
    p: { O: '#0a0612', D: '#d98a3c', P: '#ff6fb5', W: '#ffffff', B: '#4deeea', Y: '#ffe066' }
  },
  { // 5: burger
    g: [
      '..OOOOOO..',
      '.OBBBBBBO.',
      'OBYBBBBYBO',
      'OBBBBBBBBO',
      'OGGGGGGGGO',
      'OYYYYYYYYO',
      'OMMMMMMMMO',
      '.OBBBBBBO.',
      '..OOOOOO..',
      '..........'
    ],
    p: { O: '#0a0612', B: '#e09132', Y: '#ffe66d', G: '#4fe05a', M: '#6e351a' }
  },
  { // 6: permen
    g: [
      'OO..OO..OO',
      'OPOOPPOOPO',
      'OPPWPPWPPO',
      '.OPWPPWPO.',
      '.OPPWPPWO.',
      'OPPWPPWPPO',
      'OPOOPPOOPO',
      'OO..OO..OO',
      '..........',
      '..........'
    ],
    p: { O: '#0a0612', P: '#ff4da6', W: '#ffffff' }
  },
  { // 7: kue
    g: [
      '....OO....',
      '....OR....',
      '..OOOOOO..',
      '.OPPPPPPO.',
      'OPPPPPPPPO',
      'OWWWWWWWWO',
      'OPPPPPPPPO',
      'OWWWWWWWWO',
      '.OOOOOOOO.',
      '..........'
    ],
    p: { O: '#0a0612', R: '#ff2a4b', P: '#ff7ab8', W: '#fff2cc' }
  }
];
function drawFood(c, t, cx, cy, size) {
  const sp = FOOD_SPRITES[t % FOOD_SPRITES.length];
  drawSprite(c, cx, cy, size, sp.g, sp.p, false, 0);
}

/* Pintu keluar (gerbang batu piksel) */
function drawDoor(c, x, y, ts, open, t) {
  const p = Math.max(1, Math.floor(ts / 8));
  const X = Math.round(x), Y = Math.round(y);
  // Bingkai lengkung batu piksel
  pxRect(c, X + p, Y + p, ts - p * 2, ts - p, '#454863');
  pxRect(c, X + p * 2, Y, ts - p * 4, ts, '#7c81a6');
  pxRect(c, X + p, Y + p, ts - p * 2, p, '#a9afd6');
  if (open) {
    const blink = Math.floor(t * 8) % 2;
    pxRect(c, X + p * 2, Y + p * 2, ts - p * 4, ts - p * 2, blink ? '#ffe45a' : '#ffb703');
    pxRect(c, X + p * 3, Y + p * 3, ts - p * 6, ts - p * 3, '#fff9c4');
  } else {
    pxRect(c, X + p * 2, Y + p * 2, ts - p * 4, ts - p * 2, '#141026');
    // Jeruji besi + gembok emas piksel
    for (let gx = X + p * 3; gx < X + ts - p * 2; gx += p * 2) {
      pxRect(c, gx, Y + p * 2, p, ts - p * 2, '#5e6385');
    }
    const lx = X + Math.floor(ts / 2) - p, ly = Y + Math.floor(ts * .52);
    pxRect(c, lx, ly, p * 2, p * 2, '#ffd400');
    pxRect(c, lx, ly - p, p * 2, p, '#b8860b');
  }
}

/* Detail dekorasi dinding berdasarkan tema stage */
function drawWallDetail(c, x, y, ts, p, si, kind, wc, wTop, wFront, wDark, wEdge) {
  const style = TH[si][5];
  const X = Math.round(x), Y = Math.round(y);

  // Dekorasi pada muka dinding depan (kind < 10)
  if (kind === 0) {
    // Banner kain kecil / panji kerajaan
    const bx = X + Math.floor(ts * .32), by = Y + Math.floor(ts * .65);
    const bw = Math.max(p * 2, Math.floor(ts * .36)), bh = Math.max(p * 2, Math.floor(ts * .32));
    pxRect(c, bx, by, bw, bh, TH[si][3]);
    pxRect(c, bx + p, by + p, Math.max(1, bw - p * 2), Math.max(1, bh - p * 2), mix(TH[si][3], '#000000', .3));
  } else if (kind === 1) {
    // Jendela jeruji kecil / ventilasi penjara bawah tanah
    const wx = X + Math.floor(ts * .34), wy = Y + Math.floor(ts * .68);
    const ww = Math.max(p * 2, Math.floor(ts * .32)), wh = Math.max(p * 2, Math.floor(ts * .24));
    pxRect(c, wx, wy, ww, wh, '#090612');
    pxRect(c, wx + Math.floor(ww / 2), wy, p, wh, wEdge);
  } else if (kind === 2) {
    // Pilar batu vertikal / ukiran
    pxRect(c, X + p, Y + p, p * 2, ts - p * 2, mix(wTop, '#ffffff', .2));
    pxRect(c, X + ts - p * 3, Y + p, p * 2, ts - p * 2, wDark);
  } else if (kind === 3) {
    // Tanaman rambat / lumut / kristal menggantung di dinding
    const mossCol = (style === 'ice') ? '#d9f7ff'
      : (style === 'lava') ? '#ff9e00'
      : (style === 'cyber' || style === 'lab') ? '#35e0ff'
      : (style === 'candy') ? '#fff0f6'
      : '#4fe05a';
    pxRect(c, X + p * 2, Y + p, p * 2, p * 3, mossCol);
    pxRect(c, X + ts - p * 4, Y + p, p * 2, p * 4, mossCol);
  } else if (kind >= 10) {
    // Tekstur bagian atas tembok (bata, retakan, panel sirkuit, permata)
    const sub = kind - 10;
    if (sub === 0) {
      pxRect(c, X + p * 2, Y + p * 2, p * 3, p, mix(wTop, '#ffffff', .22));
      pxRect(c, X + p * 2, Y + p * 3, p, p, wDark);
    } else if (sub === 1) {
      pxRect(c, X + ts - p * 4, Y + p * 3, p * 2, p * 2, wDark);
      pxRect(c, X + ts - p * 3, Y + p * 3, p, p, mix(wTop, '#000000', .5));
    } else if (sub === 2 && (style === 'crystal' || style === 'cyber' || style === 'lab')) {
      pxRect(c, X + Math.floor(ts / 2) - p, Y + Math.floor(ts / 2) - p, p * 2, p * 2, TH[si][3]);
    } else if (sub === 3 && (style === 'grass' || style === 'forest' || style === 'shroom' || style === 'swamp')) {
      pxRect(c, X + p * 2, Y + ts - p * 3, p * 2, p * 2, '#32a846');
      pxRect(c, X + p * 3, Y + ts - p * 3, p, p, '#80ff72');
    }
  }
}

/* Render Labirin Pixel Retro dengan kedalaman 2.5D, bata, nat, & dekorasi */
function drawMaze(c, m, si, ox, oy, ts) {
  c.imageSmoothingEnabled = false;
  const wc = wallCol(si);
  const wTop = mix(wc, '#ffffff', .16);
  const wTopShade = mix(wc, '#000000', .14);
  const wFront = mix(wc, '#070414', .46);
  const wDark = mix(wc, '#03010a', .74);
  const wEdge = mix(wc, '#ffffff', .52);
  const W = m.W, H = m.H;
  const wl = (x, y) => (y < 0 || x < 0 || y >= H || x >= W ? 1 : m.g[y][x]);
  const p = Math.max(1, Math.floor(ts / 8));
  const faceH = Math.max(p * 2, Math.floor(ts * .28));

  // 1. Bayangan jatuh piksel di lantai tepat di bawah tembok
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!m.g[y][x] && wl(x, y - 1)) {
        pxRect(c, ox + x * ts, oy + y * ts, ts, Math.min(ts * .4, p * 3), 'rgba(0,0,0,.45)');
      }
    }
  }

  // 2. Blok tembok bertekstur bata/panel + sisi muka depan (front wall face)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!m.g[y][x]) continue;
      const X = ox + x * ts, Y = oy + y * ts;
      const openDown = !wl(x, y + 1);
      const topH = openDown ? Math.max(p * 2, ts - faceH) : ts;

      // Permukaan atas tembok
      pxRect(c, X, Y, ts, topH, wTop);
      // Garis nat bata horizontal & vertikal di permukaan atas
      if (ts >= 12) {
        const midY = Y + Math.floor(topH / 2);
        pxRect(c, X, midY, ts, p, wTopShade);
        const shift = (y % 2) ? Math.floor(ts * .35) : Math.floor(ts * .7);
        pxRect(c, X + shift, Y, p, midY - Y, wTopShade);
        pxRect(c, X + Math.floor(ts * .25), midY, p, topH - (midY - Y), wTopShade);
      }

      // Sisi muka depan tembok (jika di bawahnya adalah lorong)
      if (openDown) {
        const fy = Y + topH, fh = ts - topH;
        pxRect(c, X, fy, ts, fh, wFront);
        pxRect(c, X, fy, ts, p, wDark);
        // Nat batu bata pada sisi depan
        const bx1 = X + Math.floor(ts * .33), bx2 = X + Math.floor(ts * .72);
        pxRect(c, bx1, fy + p, p, Math.max(1, fh - p), wDark);
        pxRect(c, bx2, fy + p, p, Math.max(1, fh - p), wDark);
      }

      // Bevel tepi luar piksel agar bentuk lorong tajam
      if (!wl(x, y - 1)) pxRect(c, X, Y, ts, p, wEdge);
      if (!wl(x, y + 1)) pxRect(c, X, Y + ts - p, ts, p, wDark);
      if (!wl(x - 1, y)) pxRect(c, X, Y, p, ts, wEdge);
      if (!wl(x + 1, y)) pxRect(c, X + ts - p, Y, p, ts, wDark);
    }
  }

  // 3. Ornamen/dekorasi spesifik tema pada dinding
  if (ts >= 12 && m.wallProps) {
    m.wallProps.forEach(wp => {
      drawWallDetail(c, ox + wp.x * ts, oy + wp.y * ts, ts, p, si, wp.kind, wc, wTop, wFront, wDark, wEdge);
    });
  }
}

/* Latar level di-cache (lantai batu/ubin berpola + dekorasi lantai + tembok) */
function mkbg() {
  const m = G.m, { ts, ox, oy } = layout(m), [cv, c] = newCanvas();
  const base = floorCol(G.si), wc = wallCol(G.si), style = TH[G.si][5];
  const p = Math.max(1, Math.floor(ts / 8));

  // Latar belakang luar labirin berpola piksel
  pxRect(c, 0, 0, V.w, V.h, mix(base, '#000000', .55));
  const bgStep = Math.max(16, p * 6);
  const bgDot = mix(base, wc, .16);
  for (let y = 0; y < V.h; y += bgStep) {
    for (let x = ((y / bgStep | 0) % 2) * (bgStep / 2); x < V.w; x += bgStep) {
      pxRect(c, x, y, p * 2, p * 2, bgDot);
    }
  }

  // Bingkai luar arena labirin
  pxRect(c, ox - p * 3, oy - p * 3, ts * m.W + p * 6, ts * m.H + p * 6, '#05030d');
  pxRect(c, ox - p * 2, oy - p * 2, ts * m.W + p * 4, ts * m.H + p * 4, mix(wc, '#ffffff', .25));

  // Lantai ubin piksel di dalam lorong
  const tileA = mix(base, '#ffffff', .04);
  const tileB = mix(base, '#000000', .14);
  const grout = mix(base, '#000000', .32);
  for (let y = 0; y < m.H; y++) {
    for (let x = 0; x < m.W; x++) {
      if (m.g[y][x]) continue;
      const X = ox + x * ts, Y = oy + y * ts;
      pxRect(c, X, Y, ts, ts, (x + y) & 1 ? tileA : tileB);
      if (ts >= 12) {
        // Garis nat ubin
        pxRect(c, X, Y, ts, 1, grout);
        pxRect(c, X, Y, 1, ts, grout);
      }
    }
  }

  // Detail dekorasi lantai sesuai tema (kerikil, rumput kecil, kristal lantai, ubin retak)
  if (ts >= 12 && m.floorProps) {
    const dec1 = mix(base, wc, .28);
    const dec2 = mix(base, TH[G.si][3], .35);
    m.floorProps.forEach(fp => {
      const X = ox + fp.x * ts, Y = oy + fp.y * ts;
      if (fp.kind === 0) {
        pxRect(c, X + p * 2, Y + p * 5, p * 2, p, dec1);
        pxRect(c, X + p * 5, Y + p * 2, p, p, dec1);
      } else if (fp.kind === 1) {
        pxRect(c, X + p * 2, Y + p * 2, ts - p * 4, ts - p * 4, grout);
        pxRect(c, X + p * 3, Y + p * 3, ts - p * 6, ts - p * 6, tileA);
      } else if (fp.kind === 2) {
        pxRect(c, X + p * 2, Y + p * 6, p, p, dec2);
        if (style === 'grass' || style === 'forest' || style === 'shroom') {
          pxRect(c, X + p * 2, Y + p * 5, p, p, '#5ce66c');
        }
      } else if (fp.kind === 3) {
        pxRect(c, X + p * 4, Y + p * 3, p * 2, p, grout);
        pxRect(c, X + p * 5, Y + p * 4, p, p * 2, grout);
      }
    });
  }

  // Tembok berdetail
  drawMaze(c, m, G.si, ox, oy, ts);
  G.bg = cv; G.bgKey = V.key;
}

function drawGame(c) {
  if (!G) return;
  if (!G.bg || G.bgKey !== V.key) mkbg();
  c.imageSmoothingEnabled = false;
  const m = G.m, th = TH[G.si], { ts, ox, oy } = layout(m), p = G.p;
  const px = Math.max(1, Math.floor(ts / 8));
  c.drawImage(G.bg, 0, 0, V.w, V.h);

  // Obor / lentera dinding animasi piksel berkedip
  if (ts >= 12 && m.torches) {
    m.torches.forEach(tc => {
      const tx = ox + tc.x * ts + Math.floor(ts / 2);
      const ty = oy + tc.y * ts + Math.floor(ts * .72);
      const flick = Math.floor(G.t * 10 + tc.phase * 5) % 3;
      // Cahaya hangat piksel di lantai bawah obor
      pxRect(c, tx - px * 3, ty + px * 2, px * 6, px * 4, 'rgba(255,190,60,.14)');
      // Gagang obor
      pxRect(c, tx - Math.floor(px / 2), ty, px, px * 2, '#5c3416');
      // Api piksel 3 warna
      pxRect(c, tx - px, ty - px * 2, px * 2, px * 2, '#ff5400');
      pxRect(c, tx - Math.floor(px / 2), ty - px * (2 + (flick === 1 ? 1 : 0)), px, px * 2, '#ffd400');
      if (flick !== 2) pxRect(c, tx - Math.floor(px / 2), ty - px, px, px, '#ffffff');
    });
  }

  // Titik skor (pellet kotak piksel)
  const ps = Math.max(2, Math.floor(ts * .14));
  G.pel.forEach(k => {
    const x = Math.round(ox + (k % m.W + .5) * ts - ps / 2);
    const y = Math.round(oy + ((k / m.W | 0) + .5) * ts - ps / 2);
    pxRect(c, x, y, ps, ps, '#ffe89e');
  });

  // Pintu keluar
  drawDoor(c, ox + m.ex * ts, oy + m.ey * ts, ts, G.open, G.t);

  // Makanan piksel dengan animasi naik-turun stepped
  G.fm.forEach(f => {
    const bob = (Math.floor(G.t * 4 + f.x + f.y) % 2) * px;
    const fx = ox + (f.x + .5) * ts;
    const fy = oy + (f.y + .5) * ts - bob;
    // Bayangan lantai di bawah makanan
    pxRect(c, fx - px * 2, oy + (f.y + .82) * ts, px * 4, px, 'rgba(0,0,0,.4)');
    drawFood(c, f.t, fx, fy, ts * .82);
  });

  // Hantu piksel
  G.gh.forEach(g => {
    if (g.delay > 0 && Math.floor(G.t * 8) % 2) return;
    drawGhost(c, ox + (g.px + .5) * ts, oy + (g.py + .5) * ts, ts * .88, g.col, g.dir, G.t);
  });

  // Partikel piksel kotak
  G.parts.forEach(q => {
    c.globalAlpha = Math.min(1, q.l * 2);
    const sz = Math.max(2, Math.floor(ts * .14));
    pxRect(c, ox + q.x * ts - sz / 2, oy + q.y * ts - sz / 2, sz, sz, q.c);
  });
  c.globalAlpha = 1;

  // Pemain piksel
  const over = p.mode === 'win' || p.mode === 'dead', tt = over ? G.end : G.t;
  if (!(G.inv > 0 && Math.floor(G.inv * 10) % 2)) {
    drawPac(
      c,
      ox + (p.px + .5) * ts,
      oy + (p.py + .5) * ts,
      ts * .9,
      S.ch,
      p.dir,
      p.mode,
      tt,
      p.mode === 'dead' ? Math.max(.25, 1 - G.end * .5) : 1,
      p.mode === 'dead' ? Math.max(0, 1 - G.end * .5) : null
    );
  }

  // Popup skor piksel
  c.font = '700 ' + Math.max(9, Math.floor(ts * .38)) + 'px ' + FONT;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  G.pops.forEach(q => {
    c.globalAlpha = Math.min(1, q.l * 2);
    const tx = Math.round(ox + q.x * ts), ty = Math.round(oy + q.y * ts);
    c.fillStyle = '#000'; c.fillText(q.t, tx + 2, ty + 2);
    c.fillStyle = '#ffd400'; c.fillText(q.t, tx, ty);
  });
  c.globalAlpha = 1;

  // Efek flash merah piksel saat terkena hantu
  if (G.flash > 0) {
    c.fillStyle = 'rgba(255, 45, 65, ' + Math.min(.42, G.flash * 1.4) + ')';
    c.fillRect(0, 0, V.w, V.h);
  }
}

/* Latar menu: labirin retro pixel + Pacman dikejar hantu + makanan melayang */
let MBG = null, MKEY = '';
function mkMenuBg() {
  const [cv, c] = newCanvas();
  pxRect(c, 0, 0, V.w, V.h, '#090714');
  const m = gen(2, 1), ts = Math.ceil(Math.max(V.w / m.W, V.h / m.H) * 1.05);
  const ox = Math.floor((V.w - ts * m.W) / 2), oy = Math.floor((V.h - ts * m.H) / 2);
  c.save(); c.globalAlpha = .34; drawMaze(c, m, 2, ox, oy, ts); c.restore();
  // Scanline retro tipis
  c.fillStyle = 'rgba(0,0,0,.28)';
  for (let y = 0; y < V.h; y += 4) c.fillRect(0, y, V.w, 2);
  MBG = cv; MKEY = V.key;
}
const MFOOD = [
  [.05, .2, 0], [.95, .24, 3], [.05, .5, 2], [.95, .52, 4], [.05, .78, 5],
  [.95, .78, 1], [.13, .36, 6], [.87, .38, 7], [.13, .64, 1], [.87, .66, 0]
];
function drawMenu(c, t) {
  if (!MBG || MKEY !== V.key) mkMenuBg();
  c.imageSmoothingEnabled = false;
  c.drawImage(MBG, 0, 0, V.w, V.h);
  const fs = Math.max(24, Math.min(V.h * .085, 56)), wide = V.w > 1000;
  MFOOD.forEach(([fx, fy, ft], i) => {
    if (i >= 6 && !wide) return;
    c.globalAlpha = .9;
    const bob = (Math.floor(t * 3 + i) % 2) * 4;
    drawFood(c, ft, V.w * fx, V.h * fy - bob, fs * (i < 6 ? 1 : .75));
  });
  c.globalAlpha = 1;
  const sz = Math.max(26, Math.min(V.h * .075, 52)), ly = V.h - V.rem * 3.8 - sz * .6;
  const sp = 160 * Math.max(.8, V.h / 700), px = ((t * sp) % (V.w + sz * 8)) - sz * 2.5, gap = sz * .55;
  for (let x = sz * .5; x < V.w; x += gap * 1.2) {
    if (x > px + sz * .5) pxRect(c, x - 3, ly - 3, 6, 6, '#ffe9a0');
  }
  GCOL.forEach((col, i) => {
    const gy = ly + ((Math.floor(t * 6 + i) % 2) ? -2 : 2);
    drawGhost(c, px - sz * (1.35 + i * 1.15), gy, sz * .94, col, 0, t + i);
  });
  drawPac(c, px, ly, sz, S.ch, 0, 'walk', t, 1);
}

/* ===========================================================
   Antarmuka: DOM, kontrol, joystick, loop utama
   =========================================================== */
const IC = {
  pause: '<svg viewBox="0 0 16 16"><rect x="3" y="2" width="4" height="12"/><rect x="9" y="2" width="4" height="12"/></svg>',
  heart: '<svg class="hrt" viewBox="0 0 16 16"><path d="M2 3h4v1h1v1h2V4h1V3h4v1h1v4h-1v2h-2v2h-2v2H9v1H7v-1H5v-2H3v-2H2V8H1V4h1V3z"/></svg>',
  full: '<svg viewBox="0 0 16 16"><path d="M2 2h5v2H4v3H2V2zm7 0h5v5h-2V4H9V2zM2 9h2v3h3v2H2V9zm10 0h2v5H9v-2h3V9z"/></svg>',
  lock: '<svg viewBox="0 0 16 16"><path d="M5 2h6v2h1v3h2v7H2V7h2V4h1V2zm1 2v3h4V4H6zm1 5v3h2V9H7z"/></svg>',
  star: '<svg viewBox="0 0 16 16"><path d="M7 1h2v4h5v2h-3v2h1v5H9v-2H7v2H4V9h1V7H2V5h5V1z"/></svg>'
};
const isTouch = () => (window.matchMedia && matchMedia('(pointer:coarse)').matches) || navigator.maxTouchPoints > 0;
const PCT = { cleared: () => Object.keys(S.prog).length, total: DF.length * TH.length };
const pctDone = () => Math.round(PCT.cleared() / PCT.total * 100);

function boot() {
  document.title = 'LABIRIN LAPAR';
  const vp = document.querySelector('meta[name=viewport]') || Object.assign(document.createElement('meta'), { name: 'viewport' });
  vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  if (!vp.parentNode) document.head.appendChild(vp);
  const app = document.createElement('div'); app.id = 'll'; document.body.appendChild(app);
  const cv = document.createElement('canvas'); cv.id = 'stage'; app.appendChild(cv);
  const ctx = cv.getContext('2d');

  function resize() {
    V.dpr = Math.min(2, window.devicePixelRatio || 1);
    V.w = window.innerWidth; V.h = window.innerHeight;
    V.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 14;
    cv.width = Math.round(V.w * V.dpr); cv.height = Math.round(V.h * V.dpr);
    V.key = V.w + 'x' + V.h + 'x' + V.dpr + 'x' + V.rem;
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 120));
  resize();

  const scr = {};
  let ret = 'menu';
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const mk = (id, c) => { const s = el('div', 'scr ' + (c || '')); s.id = id; app.appendChild(s); scr[id] = s; return s; };
  const btn = (p, t, f, c) => { const b = el('button', 'btn ' + (c || ''), t); b.type = 'button'; b.onclick = () => { sfx('click'); f(); }; p.append(b); return b; };
  const hdr = (p, back, title, side) => {
    const h = el('div', 'hdr'); const l = el('div');
    h.append(l); h.append(el('h2', '', title)); h.append(el('div', 'side', side || ''));
    p.append(h); btn(l, 'Kembali', back, 'sm'); l.replaceWith(l.firstChild); return h;
  };
  let started = false;
  const kick = () => { if (!started) { started = true; ac(); if (!G) music('menu'); } };
  addEventListener('pointerdown', kick); addEventListener('keydown', kick);

  function show(ids) {
    for (const k in scr) scr[k].classList.toggle('on', ids.includes(k));
    app.classList.toggle('pl', ids.includes('hud'));
    if (!ids.includes('hud') && !G && started) music('menu');
    if (ids.includes('stages')) buildStages();
    if (ids.includes('settings')) syncSettings();
    if (ids.includes('menu')) syncMenu();
    const f = scr[ids[ids.length - 1]];
    const b = f && f.querySelector('.btn.pri,.btn,.dc:not(.lock),.card:not(.lock)');
    if (b && !(ids.length === 1 && ids[0] === 'hud')) setTimeout(() => b.focus({ preventScroll: true }), 30);
  }
  const unlocked = (si, di) => si === 0 || ((si - 1) + '-' + di) in S.prog;
  const best = (si, di) => S.prog[si + '-' + di];
  const toMenu = () => { G = null; L.paused = false; hideBanner(); show(['menu']); };

  /* --- menu --- */
  const menu = mk('menu');
  menu.innerHTML = '<div class="menu"><div class="brand"><h1 class="logo"><span class="l1">LABIRIN</span><span class="l2">LAPAR</span></h1><p class="tag">Kumpulkan makanan, hindari hantu, keluar dari labirin</p></div><div class="actions"></div></div>' +
    '<div class="menu-foot"><div class="prog"><span class="lbl">Progres</span><div class="bar"><i id="mpb"></i></div><b id="mpp">0%</b></div><span class="credit">Dibuat oleh Ilham Adiansyah</span></div>';
  const acts = menu.querySelector('.actions');
  btn(acts, 'Main', () => { if (isTouch()) fs(true); show(['stages']); }, 'pri');
  btn(acts, 'Cara Bermain', () => show(['help']));
  btn(acts, 'Pengaturan', () => { ret = 'menu'; show(['settings']); });
  btn(acts, 'Keluar', () => ask('Keluar dari game?', () => { try { window.close(); } catch (e) {} setTimeout(() => show(['bye']), 200); }, ['menu']), 'danger');
  const fsb = el('button', 'ibtn', IC.full); fsb.id = 'fsBtn'; fsb.type = 'button'; fsb.title = 'Layar penuh'; fsb.setAttribute('aria-label', 'Layar penuh');
  fsb.onclick = () => { sfx('click'); fs(); };
  menu.append(fsb);
  function syncMenu() { const p = pctDone(); menu.querySelector('#mpb').style.width = p + '%'; menu.querySelector('#mpp').textContent = p + '%'; }

  const bye = mk('bye', 'glass');
  bye.append(el('h2', '', 'Terima kasih'), el('p', '', 'Sudah bermain LABIRIN LAPAR. Tutup tab ini untuk keluar.'));
  bye.firstChild.style.cssText = 'margin:0;font-size:1.5rem;letter-spacing:.1em;color:var(--gold);text-transform:uppercase;text-shadow:3px 3px 0 #000';
  bye.lastChild.style.cssText = 'margin:0;color:#e4e1ff;font-size:.82rem;line-height:1.6';
  btn(bye, 'Kembali', () => show(['menu']), 'sm');

  /* --- cara bermain --- */
  const help = mk('help', 'glass top'); hdr(help, () => show(['menu']), 'Cara Bermain', '');
  const hb = el('div', 'body'); help.append(hb);
  hb.innerHTML = '<div class="hgrid">' +
    '<div class="hc"><h3>Tujuan</h3><p>Kumpulkan seluruh makanan di labirin. Setelah semua makanan terambil, pintu keluar terbuka. Masuk ke pintu itu sebelum waktu habis untuk menyelesaikan stage.</p></div>' +
    '<div class="hc"><h3>Kontrol</h3><ul><li><b>Layar sentuh:</b> geser joystick di kiri bawah ke arah yang diinginkan.</li><li><b>Keyboard:</b> tombol panah atau W A S D.</li><li><b>Jeda:</b> tombol di kiri atas, atau tombol P dan Esc.</li></ul></div>' +
    '<div class="hc"><h3>Hantu & Nyawa</h3><p>Kamu punya 3 nyawa. Setiap kali tertangkap hantu, satu nyawa hilang dan kamu kembali ke titik awal sebentar dilindungi. Kehabisan nyawa atau waktu berarti game over.</p></div>' +
    '<div class="hc"><h3>Skor</h3><ul><li>Titik kecil: <b>+2</b></li><li>Makanan: <b>+50</b></li><li>Sisa waktu: <b>+5</b> per detik</li><li>Sisa nyawa: <b>+100</b> per nyawa</li></ul></div>' +
    '<div class="hc"><h3>Tingkat Kesulitan</h3><p>Mudah: 1 hantu lambat dan waktu longgar. Normal: 2 hantu. Sulit: 3 hantu pemburu dan labirin luas. Tiap tingkat membuka stage berikutnya sendiri-sendiri.</p></div>' +
    '<div class="hc"><h3>Progres</h3><p>Ada 20 stage dengan 3 tingkat kesulitan, total 60 tantangan. Progres 100 persen tercapai saat seluruhnya selesai. Skor terbaik tiap stage tersimpan otomatis.</p></div></div>';

  /* --- pilih stage --- */
  const stg = mk('stages', 'glass top'); const sh = hdr(stg, () => show(['menu']), 'Pilih Stage', '');
  const sbody = el('div', 'body'); stg.append(sbody); const grid = el('div', 'grid'); sbody.append(grid);
  function thumb(cvs, i) {
    const m = gen(i, 0), w = 360, h = 135; cvs.width = w; cvs.height = h;
    const c = cvs.getContext('2d'); c.imageSmoothingEnabled = false;
    const ts = Math.max(4, Math.floor(Math.min((w - 12) / m.W, (h - 12) / m.H)));
    pxRect(c, 0, 0, w, h, floorCol(i));
    drawMaze(c, m, i, Math.floor((w - ts * m.W) / 2), Math.floor((h - ts * m.H) / 2), ts);
  }
  function buildStages() {
    sh.querySelector('.side').textContent = PCT.cleared() + '/' + PCT.total + ' (' + pctDone() + '%)';
    grid.innerHTML = '';
    TH.forEach((t, i) => {
      const ok = unlocked(i, 0), bs = [0, 1, 2].map(d => best(i, d)).filter(v => v != null);
      const c = el('div', 'card' + (ok ? '' : ' lock')), cvs = document.createElement('canvas');
      thumb(cvs, i); c.tabIndex = ok ? 0 : -1;
      const th = el('div', 'thumb'); th.append(cvs); th.append(el('span', 'num', String(i + 1).padStart(2, '0')));
      if (!ok) th.append(el('div', 'lockic', IC.lock));
      c.append(th, el('div', 'cn', t[0]));
      c.lastChild.title = t[0];
      const pips = [0, 1, 2].map(d => '<i class="pip ' + DCLS[d] + (best(i, d) != null ? ' on' : '') + '"></i>').join('');
      c.append(el('div', 'crow', '<span class="st' + (bs.length ? ' best' : '') + '">' + (!ok ? 'Terkunci' : bs.length ? 'Terbaik ' + fmtNum(Math.max(...bs)) : 'Belum dimainkan') + '</span><span class="pips">' + pips + '</span>'));
      c.onclick = () => { if (ok) { sfx('click'); pick(i); } };
      c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.onclick(); } };
      grid.append(c);
    });
  }

  /* --- pilih tingkat --- */
  const dif = mk('diff', 'glass');
  function pick(si) {
    dif.innerHTML = '';
    dif.append(el('div', 'dhead', '<h2>Stage ' + String(si + 1).padStart(2, '0') + '</h2><div class="sub">' + TH[si][0] + '</div><div class="hint">Pilih tingkat kesulitan</div>'));
    const dg = el('div', 'dgrid'); dif.append(dg);
    DF.forEach((d, di) => {
      const ok = unlocked(si, di), bs = best(si, di);
      const b = el('button', 'dc ' + DCLS[di] + (ok ? '' : ' lock')); b.type = 'button';
      b.innerHTML = '<div class="dn">' + d.n + '</div><ul>' + d.ds.map(x => '<li>' + x + '</li>').join('') + '</ul><div class="meta"><span>Waktu ' + fmtTime(d.tm) + '</span><span>' + d.gh + ' hantu</span></div>' +
        '<div class="best">' + (!ok ? IC.lock + 'Terkunci' : bs != null ? 'Terbaik ' + fmtNum(bs) : 'Belum dimainkan') + '</div>';
      b.onclick = () => { if (ok) { sfx('click'); go(si, di); } };
      dg.append(b);
    });
    btn(dif, 'Kembali', () => show(['stages']), 'sm'); show(['diff']);
    setTimeout(() => { const f = dg.querySelector('.dc:not(.lock)'); f && f.focus({ preventScroll: true }); }, 40);
  }
  function go(si, di) { hideBanner(); lastSt = null; show(['hud']); start(si, di); }

  /* --- pengaturan --- */
  const se = mk('settings', 'glass top');
  hdr(se, () => show(ret === 'pause' ? ['hud', 'pause'] : ['menu']), 'Pengaturan', '');
  const sb = el('div', 'body'); se.append(sb); const sp = el('div', 'panel'); sb.append(sp);
  const sync = [];
  const slider = (label, key, min, max, step, fmt) => {
    const r = el('div', 'row', '<span class="rl">' + label + '</span>'), i = el('input'), v = el('span', 'rv');
    i.type = 'range'; i.min = min; i.max = max; i.step = step; i.setAttribute('aria-label', label);
    const upd = () => { i.style.setProperty('--p', ((i.value - min) / (max - min) * 100) + '%'); v.textContent = fmt(+i.value); };
    i.oninput = () => { S[key] = +i.value; upd(); apply(); save(); };
    i.onchange = () => sfx('click');
    r.append(i, v); sp.append(r); sync.push(() => { i.value = S[key]; upd(); });
  };
  slider('Musik', 'mv', 0, 1, .05, v => Math.round(v * 100) + '%');
  slider('Efek suara', 'sv', 0, 1, .05, v => Math.round(v * 100) + '%');
  const jr = el('div', 'row two', '<span class="rl">Joystick</span>'), jt = el('button', 'btn sm');
  jt.type = 'button'; jt.style.justifySelf = 'start';
  jt.onclick = () => { S.js = S.js ? 0 : 1; save(); sfx('click'); apply(); sync.forEach(f => f()); };
  jr.append(jt); sp.append(jr); sync.push(() => { jt.textContent = S.js ? 'Aktif' : 'Mati'; });
  slider('Ukuran joystick', 'jz', .7, 1.4, .05, v => Math.round(v * 100) + '%');
  sp.append(el('hr', 'sep'), el('div', 'sect', 'Pilih karakter'));
  const chs = el('div', 'chars'); sp.append(chs);
  CHR.forEach((c, i) => {
    const d = el('button', 'chc'), cc = document.createElement('canvas');
    d.type = 'button'; cc.width = cc.height = 96; cc.dataset.c = i;
    d.append(cc, el('span', 'cname', c[0]), el('span', 'csel', 'DIPILIH'));
    d.onclick = () => { S.ch = i; save(); sfx('click'); sync.forEach(f => f()); };
    chs.append(d);
  });
  sync.push(() => [...chs.children].forEach((d, i) => d.classList.toggle('sel', S.ch === i)));
  sp.append(el('hr', 'sep'));
  const sr = el('div', 'btnrow'); sp.append(sr);
  btn(sr, 'Layar penuh', () => fs(), 'sm');
  btn(sr, 'Reset progres', () => ask('Hapus semua progres dan skor?', () => {
    const keep = { mv: S.mv, sv: S.sv, ch: S.ch, js: S.js, jz: S.jz };
    S = Object.assign(JSON.parse(JSON.stringify(DEF)), keep);
    save(); show(['settings']);
  }, ['settings']), 'sm danger');
  const syncSettings = () => sync.forEach(f => f());
  function apply() { app.style.setProperty('--js', S.jz); app.classList.toggle('nojoy', !S.js); }
  function fs(only) {
    const d = document, e = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      if (!only) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      return;
    }
    const rq = e.requestFullscreen || e.webkitRequestFullscreen;
    if (!rq) return;
    const p = rq.call(e); p && p.catch && p.catch(() => {});
    try { screen.orientation.lock('landscape').catch(() => {}); } catch (x) {}
  }
  addEventListener('fullscreenchange', () => setTimeout(resize, 80));

  /* --- HUD --- */
  const hud = el('div', ''); hud.id = 'hud'; app.appendChild(hud);
  hud.innerHTML = '<div class="hg"><button type="button" class="ibtn" id="pb" aria-label="Jeda" title="Jeda">' + IC.pause + '</button><div class="chip lives" id="hl"></div></div>' +
    '<div class="hg mid"><div class="chip score"><span class="lbl">Skor</span><span class="val" id="hs">0</span></div>' +
    '<div class="chip food"><div class="top"><span class="lbl">Makanan</span><span class="pct" id="hp">0%</span></div><span class="val"><span id="hf">0</span><small>/<span id="ht2">0</span></small></span><div class="bar"><i id="hb"></i></div></div>' +
    '<div class="chip time" id="htc"><span class="lbl">Waktu</span><span class="val" id="ht">0:00</span></div></div>' +
    '<div class="hg"><div class="chip stage"><span class="sn" id="hn">STAGE 1</span><span class="sd" id="hd">MUDAH</span></div></div>';
  const $ = id => hud.querySelector('#' + id); let lastLives = -1;
  cb.hud = h => {
    if (h.lives !== lastLives) {
      lastLives = h.lives;
      $('hl').innerHTML = [0, 1, 2].map(i => i < h.lives ? IC.heart : IC.heart.replace('class="hrt"', 'class="hrt off"')).join('');
    }
    const done = h.total - h.left, pc = h.total ? Math.round(done / h.total * 100) : 0;
    $('hs').textContent = fmtNum(h.score);
    $('hf').textContent = done; $('ht2').textContent = h.total;
    $('hp').textContent = pc + '%'; $('hb').style.width = pc + '%';
    $('ht').textContent = fmtTime(h.time);
    $('htc').classList.toggle('low', h.time <= 15);
    $('hn').textContent = 'STAGE ' + String(h.si + 1).padStart(2, '0') + ' ' + TH[h.si][0];
    $('hn').title = TH[h.si][0];
    const d = $('hd'); d.textContent = DF[h.di].n; d.style.color = DCOL[h.di];
  };
  const pb = $('pb'); pb.onclick = () => { sfx('click'); pb.blur(); pause(); };
  function pause() { if (!G || G.state !== 'play') return; releaseJoy(); L.paused = true; show(['hud', 'pause']); }

  /* --- banner tengah --- */
  const bn = el('div', ''); bn.id = 'banner'; app.appendChild(bn); let bnT = 0;
  function banner(t, sub, ms) {
    bn.innerHTML = '<h3>' + t + '</h3>' + (sub ? '<p>' + sub + '</p>' : '');
    bn.classList.add('show'); clearTimeout(bnT);
    bnT = setTimeout(() => bn.classList.remove('show'), ms);
  }
  function hideBanner() { clearTimeout(bnT); bn.classList.remove('show'); }
  cb.open = () => banner('PINTU TERBUKA', 'Semua makanan terkumpul. Menuju pintu keluar!', 2400);
  let lastSt = null;
  function watchState() {
    if (!G) { lastSt = null; return; }
    if (G.state === lastSt) return;
    lastSt = G.state;
    if (G.state === 'ready') banner('SIAP', 'Kumpulkan semua makanan, lalu masuk ke pintu keluar.' + (S.plays <= 3 ? '<br>' + (isTouch() ? 'Geser joystick di kiri untuk bergerak.' : 'Gunakan tombol panah atau W A S D.') : ''), 1700);
    else if (G.state === 'play') banner('MULAI', '', 700);
    else hideBanner();
  }

  /* --- modal: jeda, menang, kalah, konfirmasi --- */
  const modal = (id, title, cls) => {
    const s = mk(id, 'dim'), b = el('div', 'modal');
    s.append(b); b.append(el('h2', cls || '', title)); return b;
  };
  const pbx = modal('pause', 'Jeda'), pst = el('div', 'stack'); pbx.append(pst);
  btn(pst, 'Lanjut', () => { L.paused = false; show(['hud']); }, 'pri');
  btn(pst, 'Ulangi stage', () => go(G.si, G.di));
  btn(pst, 'Pengaturan', () => { ret = 'pause'; show(['settings']); });
  btn(pst, 'Menu utama', () => ask('Kembali ke menu utama? Progres stage ini hilang.', toMenu, ['hud', 'pause']));

  const wi = mk('win', 'dim'), lo = mk('lose', 'dim');
  cb.win = i => {
    wi.innerHTML = ''; const b = el('div', 'modal'); wi.append(b);
    b.append(el('h2', '', 'Stage selesai'));
    b.append(el('div', 'stars', [0, 1, 2].map(k => IC.star.replace('<svg', '<svg class="' + (k < i.stars ? 'on' : '') + '"')).join('')));
    if (i.rec) b.append(el('span', 'rec', 'REKOR BARU'));
    b.append(el('div', 'rows', '<div class="r"><span>Skor stage</span><b>' + fmtNum(i.base) + '</b></div><div class="r"><span>Bonus waktu</span><b>+' + fmtNum(i.tb) + '</b></div><div class="r"><span>Bonus nyawa</span><b>+' + fmtNum(i.lb) + '</b></div><div class="r tot"><span>Total</span><b>' + fmtNum(i.score) + '</b></div><div class="r bst"><span>Skor terbaik</span><b>' + fmtNum(i.best) + '</b></div>'));
    if (i.si >= 19) b.append(el('p', '', 'Selamat, kamu menamatkan stage terakhir pada tingkat ' + DF[i.di].n + '.'));
    const st = el('div', 'stack'); b.append(st);
    if (i.si < 19) btn(st, 'Stage berikutnya', () => go(i.si + 1, i.di), 'pri');
    btn(st, 'Ulangi', () => go(i.si, i.di), i.si < 19 ? '' : 'pri');
    btn(st, 'Pilih stage', () => { G = null; show(['stages']); });
    show(['hud', 'win']);
  };
  cb.lose = why => {
    lo.innerHTML = ''; const b = el('div', 'modal'); lo.append(b); const g = G;
    b.append(el('h2', 'bad', 'Game over'), el('p', '', why === 'waktu' ? 'Waktu habis sebelum kamu sampai di pintu keluar.' : 'Kamu tertangkap hantu dan kehabisan nyawa.'));
    const st = el('div', 'stack'); b.append(st);
    btn(st, 'Coba lagi', () => go(g.si, g.di), 'pri');
    btn(st, 'Pilih stage', () => { G = null; show(['stages']); });
    btn(st, 'Menu utama', toMenu);
    show(['hud', 'lose']);
  };
  const cf = mk('confirm', 'dim'), cbx = el('div', 'modal'); cf.append(cbx);
  const cft = el('p', ''); cbx.append(el('h2', '', 'Konfirmasi'), cft);
  let cfFn = null, cfBack = ['menu'];
  const cr = el('div', 'pair'); cbx.append(cr);
  btn(cr, 'Ya', () => { const f = cfFn; show(cfBack); f && f(); }, 'pri');
  btn(cr, 'Batal', () => show(cfBack));
  function ask(t, f, back) { cft.textContent = t; cfFn = f; cfBack = back; show(back.concat('confirm')); }

  /* --- putar perangkat --- */
  const rot = el('div', ''); rot.id = 'rot';
  rot.innerHTML = '<div class="ph"></div><p>Putar perangkat ke mode landscape agar labirin tampil penuh.</p>';
  app.appendChild(rot);

  /* --- joystick analog (kiri, transparan) --- */
  const joy = el('div', 'joy'); joy.dataset.d = -1;
  joy.innerHTML = '<div class="jb"><i class="jm u"></i><i class="jm r"></i><i class="jm d"></i><i class="jm l"></i><div class="jk"></div></div>';
  app.appendChild(joy);
  const jb = joy.firstChild, jk = jb.querySelector('.jk');
  let jp = null, jdir = -1, ks = [];
  const heldDir = () => ks.length ? ks[ks.length - 1] : -1;
  function jset(e) {
    const r = jb.getBoundingClientRect(), R = r.width / 2;
    const dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const dist = Math.hypot(dx, dy), mx = R * .56, k = dist > mx ? mx / dist : 1;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    jk.style.transform = 'translate(' + Math.round(dx * k) + 'px,' + Math.round(dy * k) + 'px)';
    let nd;
    if (dist < R * .16) nd = -1;
    else if (jdir < 0) nd = ax > ay ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    else if (jdir % 2 === 0) nd = ay > ax * 1.25 ? (dy > 0 ? 1 : 3) : (dx > 0 ? 0 : 2);
    else nd = ax > ay * 1.25 ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
    if (nd !== jdir) { jdir = nd; joy.dataset.d = nd; setDir(nd < 0 ? heldDir() : nd); }
  }
  function releaseJoy() {
    if (jp == null && jdir < 0) return;
    jp = null; jdir = -1; joy.dataset.d = -1; joy.classList.remove('act');
    jk.style.transform = ''; setDir(heldDir());
  }
  jb.addEventListener('pointerdown', e => {
    if (jp != null) return;
    e.preventDefault(); jp = e.pointerId;
    try { jb.setPointerCapture(jp); } catch (x) {}
    joy.classList.add('act'); jset(e);
  });
  jb.addEventListener('pointermove', e => { if (e.pointerId === jp) { e.preventDefault(); jset(e); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => jb.addEventListener(n, e => { if (e.pointerId === jp) releaseJoy(); }));

  /* --- keyboard --- */
  const K = { ArrowRight: 0, d: 0, ArrowDown: 1, s: 1, ArrowLeft: 2, a: 2, ArrowUp: 3, w: 3 };
  addEventListener('keydown', e => {
    const k = e.key.length > 1 ? e.key : e.key.toLowerCase();
    if (app.classList.contains('pl')) {
      if (k === 'Escape' || k === 'p') {
        e.preventDefault();
        if (L.paused) { if (scr.pause.classList.contains('on')) { L.paused = false; show(['hud']); } }
        else pause();
        return;
      }
      if (k in K && !L.paused && !scr.win.classList.contains('on') && !scr.lose.classList.contains('on')) {
        e.preventDefault(); ks = ks.filter(x => x !== K[k]); ks.push(K[k]); setDir(K[k]);
      }
    } else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowLeft') {
      if (document.activeElement && document.activeElement.type === 'range') return;
      const on = Object.values(scr).filter(s => s.classList.contains('on')).pop();
      if (!on) return;
      const items = [...on.querySelectorAll('.btn,.card:not(.lock),.dc:not(.lock),.chc,.ibtn')];
      if (!items.length) return;
      e.preventDefault();
      let i = items.indexOf(document.activeElement);
      const f = (k === 'ArrowDown' || k === 'ArrowRight') ? 1 : -1;
      i = i < 0 ? 0 : (i + f + items.length) % items.length;
      items[i].focus({ preventScroll: false });
    }
  });
  addEventListener('keyup', e => {
    const k = e.key.length > 1 ? e.key : e.key.toLowerCase();
    if (k in K) { ks = ks.filter(x => x !== K[k]); if (jdir < 0) setDir(heldDir()); }
  });
  addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('blur', () => { ks = []; });

  /* --- loop --- */
  let last = performance.now();
  (function frame(n) {
    const dt = Math.min(.05, (n - last) / 1000); last = n; const t = n / 1000;
    if (G && !L.paused) update(dt);
    watchState();
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (G && app.classList.contains('pl')) drawGame(ctx); else drawMenu(ctx, t);
    if (scr.settings.classList.contains('on')) {
      document.querySelectorAll('#ll canvas[data-c]').forEach(c => {
        const x = c.getContext('2d');
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.imageSmoothingEnabled = false;
        x.clearRect(0, 0, 96, 96);
        drawPac(x, 48, 48, 84, +c.dataset.c, 0, 'walk', t, 1);
      });
    }
    requestAnimationFrame(frame);
  })(last);
  apply(); show(['menu']);
  Object.assign(L, { go, show, pause, resize }); L.booted = true;
}

Object.assign(L, { S, TH, DF, gen, valid, start, setDir, update });
Object.defineProperty(L, 'G', { get: () => G });
window.LabirinLapar = L;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
