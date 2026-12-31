// Single Player & shared driving physics engine.
// Pure logic (no DOM, no Three.js, no network) so it can be unit-tested in Node.
// Heading convention matches scene.js: forward = (sin yaw, cos yaw), right = (cos yaw, -sin yaw).
import { applyRoad, stepVertical, groundY, roadY, slopeAt, inGap } from './road.js';
export const TRACKS = {
  'coastline-loop': { theme: 'coast', scale: 1.3, pts: [[-200, 40], [-200, -40], [-195, -120], [-160, -165], [-90, -170], [-40, -130], [-20, -60], [10, -45], [35, -70], [40, -150], [80, -185], [150, -170], [190, -120], [170, -70], [110, -55], [100, -20], [125, 5], [190, 0], [220, 50], [195, 110], [130, 120], [90, 80], [50, 65], [25, 100], [40, 170], [0, 200], [-60, 180], [-65, 120], [-100, 90], [-130, 130], [-180, 130], [-205, 95]] },
  'goy-city': { theme: 'city', scale: 1.32, pts: [[-155, -95], [140, -95], [160, -70], [160, 0], [50, 0], [30, 20], [30, 95], [140, 95], [140, 145], [-60, 145], [-90, 120], [-90, 35], [-155, 35], [-170, 15], [-170, -75]] },
  'volcano-drift': { theme: 'volcano', scale: 1.3, pts: [[0, -160], [80, -150], [140, -100], [130, -40], [70, -10], [100, 50], [150, 90], [110, 150], [30, 140], [-30, 90], [-90, 120], [-150, 80], [-140, 10], [-80, -30], [-130, -90], [-70, -140]] },
  'coral-harbor': { theme: 'bay', scale: 1.3, pts: [[-160, -60], [-100, -120], [-20, -100], [40, -130], [120, -110], [170, -50], [150, 20], [90, 40], [40, 90], [70, 140], [0, 160], [-70, 130], [-60, 70], [-120, 40], [-170, 0]] },
  'palm-sprint': { theme: 'coast', scale: 1.3, pts: [[-170, -20], [-120, -100], [-40, -130], [60, -125], [145, -80], [175, 0], [140, 80], [50, 120], [-50, 115], [-140, 75]] },
  'volcano-run': { theme: 'volcano', scale: 1.3, pts: [[0, -160], [80, -150], [140, -100], [130, -40], [70, -10], [100, 50], [150, 90], [110, 150], [30, 140], [-30, 90], [-90, 120], [-150, 80], [-140, 10], [-80, -30], [-130, -90], [-70, -140]] },
  'palm-bay': { theme: 'bay', scale: 1.3, pts: [[-160, -60], [-100, -120], [-20, -100], [40, -130], [120, -110], [170, -50], [150, 20], [90, 40], [40, 90], [70, 140], [0, 160], [-70, 130], [-60, 70], [-120, 40], [-170, 0]] }
};
export const HALF_WIDTH = 11, WALL = 7, SPACING = 3;
export const GRID_SLOTS = [
  { pos: 1, fOff: -2.2, lane: -3.8 }, // P1: Front Left (Pole)
  { pos: 2, fOff: -3.9, lane:  3.8 }, // P2: Front Right
  { pos: 3, fOff: -5.8, lane: -3.8 }, // P3: Row 2 Left
  { pos: 4, fOff: -7.5, lane:  3.8 }  // P4: Row 2 Right
];
export const CLUTCH_MODES = {
  arcade:   { label: 'ARCADE',   biteLow: 0.22, biteHigh: 0.88, engageRate: 9.5,  pressRate: 14, missCut: 0.08, missTorque: 0.55, lugMin: 0.72 },
  standard: { label: 'STANDARD', biteLow: 0.28, biteHigh: 0.76, engageRate: 7.2,  pressRate: 13, missCut: 0.16, missTorque: 0.35, lugMin: 0.55 },
  advanced: { label: 'ADVANCED', biteLow: 0.34, biteHigh: 0.66, engageRate: 5.8,  pressRate: 12, missCut: 0.28, missTorque: 0.18, lugMin: 0.38 }
};

export const SURFACES = {
  rough:    { id: 'rough',    grip: 0.95, effSpeed: 0.97, rolling: 0.26, dragMul: 1.04, steerMul: 0.98, dust: null },
  concrete: { id: 'concrete', grip: 0.98, effSpeed: 1.00, rolling: 0.18, dragMul: 1.00, steerMul: 1.00, dust: null },
  rock:     { id: 'rock',     grip: 0.84, effSpeed: 0.90, rolling: 0.50, dragMul: 1.18, steerMul: 0.93, dust: '#9a938a' },
  asphalt: { id: 'asphalt', grip: 1.00, effSpeed: 1.00, rolling: 0.18, dragMul: 1.00, steerMul: 1.00, dust: null },
  grass:   { id: 'grass',   grip: 0.82, effSpeed: 0.90, rolling: 0.48, dragMul: 1.20, steerMul: 0.92, dust: '#4fd16a' },
  sand:    { id: 'sand',    grip: 0.74, effSpeed: 0.84, rolling: 0.72, dragMul: 1.35, steerMul: 0.88, dust: '#f0cf82' },
  dirt:    { id: 'dirt',    grip: 0.86, effSpeed: 0.92, rolling: 0.42, dragMul: 1.15, steerMul: 0.94, dust: '#a87046' },
  gravel:  { id: 'gravel',  grip: 0.78, effSpeed: 0.88, rolling: 0.60, dragMul: 1.28, steerMul: 0.90, dust: '#c0c6d0' }
};

export function detectSurfaceAt(T, d, i = 0) {
  const ad = Math.abs(d);
  if (ad <= (T.w?.[i] ?? T.hw)) return T.surf?.[i] || 'asphalt';
  const shoulder = T.hw + 3.2;
  if (T.theme === 'volcano') return ad <= shoulder ? 'dirt' : 'gravel';
  if (T.theme === 'city') return 'gravel';
  if (T.theme === 'bay') return ad <= shoulder ? 'sand' : 'grass';
  return ad <= shoulder ? 'grass' : 'sand'; // coast default
}

export function sampleWheelSurfaces(T, p) {
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = fz, rz = -fx;
  const hw = 1.05, hl = 1.95; // wheel track half-width & wheelbase half-length
  const offsets = [
    [ hl, -hw], // FL
    [ hl,  hw], // FR
    [-hl, -hw], // RL
    [-hl,  hw]  // RR
  ];
  const wheels = [];
  let grip = 0, effSpeed = 0, rolling = 0, dragMul = 0, steerMul = 0, offCount = 0;
  const counts = {};
  for (const [fOff, rOff] of offsets) {
    const wx = p.x + fx * fOff + rx * rOff;
    const wz = p.z + fz * fOff + rz * rOff;
    const L = locate(T, wx, wz, p.i === undefined ? -1 : p.i);
    const sid = detectSurfaceAt(T, L.d, L.i);
    const sf = SURFACES[sid] || SURFACES.asphalt;
    wheels.push(sid);
    counts[sid] = (counts[sid] || 0) + 1;
    if (Math.abs(L.d) > (T.w?.[L.i] ?? T.hw)) offCount++;
    grip += sf.grip;
    effSpeed += sf.effSpeed;
    rolling += sf.rolling;
    dragMul += sf.dragMul;
    steerMul += sf.steerMul;
  }
  let dom = 'asphalt', maxC = 0;
  for (const [k, v] of Object.entries(counts)) {
    if (v > maxC || (v === maxC && k !== 'asphalt')) { maxC = v; dom = k; }
  }
  return {
    wheels,
    dominant: dom,
    offCount,
    counts,
    grip: grip / 4,
    effSpeed: effSpeed / 4,
    rolling: rolling / 4,
    dragMul: dragMul / 4,
    steerMul: steerMul / 4
  };
}
const TAU = Math.PI * 2, wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / Math.max(e1 - e0, 1e-4), 0, 1);
  return t * t * (3 - 2 * t);
};

// Piecewise linear interpolation along 6 torque-curve control points across RPM [idle -> max].
export function sampleTorqueCurve(curve, rpmFrac) {
  const pts = curve || [0.7, 0.88, 1.0, 0.96, 0.84, 0.6];
  const n = pts.length - 1;
  const x = clamp(rpmFrac, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  return pts[i] + (pts[i + 1] - pts[i]) * f;
}

export const MAP_K = 1.8;
export function buildTrack(def, hw = HALF_WIDTH) {
  const B = def.pts.map(p => [p[0] * def.scale * MAP_K, p[1] * def.scale * MAP_K]), raw = [];
  // titik tengah bergeser selang-seling = S-curve baru (kecuali grid kota)
  const P = def.theme === 'city' ? B : B.flatMap((a, i) => {
    const b = B[(i + 1) % B.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), o = i && l > 90 ? (i % 2 ? 1 : -1) * Math.min(14, l * 0.09) : 0;
    return [a, [(a[0] + b[0]) / 2 - dz / l * o, (a[1] + b[1]) / 2 + dx / l * o]];
  }), n = P.length;
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, p0 = P[(i + n - 1) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    raw.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]);
  }
  const cum = [0];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[raw.length], N = Math.round(total / SPACING), ds = total / N, pts = [];
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const a = raw[j], b = raw[(j + 1) % raw.length], t = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  const tan = pts.map((_, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  });
  const head = tan.map(t => Math.atan2(t[0], t[1]));
  let curv = head.map((_, i) => Math.abs(wrapA(head[(i + 1) % N] - head[(i + N - 1) % N])) / (2 * ds));
  curv = curv.map((_, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += curv[(i + k + N) % N]; return s / 9; });
  return applyRoad({ id: def.id, theme: def.theme, pts, tan, head, curv, N, ds, length: total, hw });
}

export function locate(T, x, z, hint = -1) {
  const { N, pts } = T;
  let best = 1e18, bj = 0;
  const lo = hint < 0 ? 0 : -30, hi = hint < 0 ? N - 1 : 30;
  for (let k = lo; k <= hi; k++) {
    const j = hint < 0 ? k : (hint + k + N) % N, dx = x - pts[j][0], dz = z - pts[j][1], d = dx * dx + dz * dz;
    if (d < best) { best = d; bj = j; }
  }
  const seg = a => {
    const A = pts[a], B = pts[(a + 1) % N], sx = B[0] - A[0], sz = B[1] - A[1];
    return [A, sx, sz, ((x - A[0]) * sx + (z - A[1]) * sz) / (sx * sx + sz * sz)];
  };
  let a = bj, [A, sx, sz, t] = seg(a);
  if (t < 0) { a = (bj + N - 1) % N; [A, sx, sz, t] = seg(a); }
  t = clamp(t, 0, 1);
  const cx = A[0] + sx * t, cz = A[1] + sz * t, l = Math.hypot(sx, sz), tx = sx / l, tz = sz / l, rx = tz, rz = -tx;
  return { i: bj, f: a + t, d: (x - cx) * rx + (z - cz) * rz, tx, tz, rx, rz, cx, cz };
}

export function pointAt(T, f, off = 0) {
  const N = T.N, i = Math.floor(f), t = f - i;
  const a = T.pts[((i % N) + N) % N], b = T.pts[(((i + 1) % N) + N) % N], tn = T.tan[((i % N) + N) % N];
  return { x: a[0] + (b[0] - a[0]) * t + tn[1] * off, z: a[1] + (b[1] - a[1]) * t - tn[0] * off, yaw: T.head[((i % N) + N) % N] };
}

export const DIFF = { easy: { skill: 0.62, rivals: 3 }, normal: { skill: 0.76, rivals: 5 }, hard: { skill: 0.9, rivals: 7 }, expert: { skill: 1.0, rivals: 7 } };

export function carParams(c) {
  const transmission = String(c.transmission || 'automatic').toLowerCase() === 'manual' ? 'manual' : 'automatic';
  const e = c.engine || {};
  const gearRatios = Array.isArray(e.gearRatios) && e.gearRatios.length === 6
    ? e.gearRatios.slice()
    : [3.62, 2.38, 1.68, 1.26, 1.00, 0.82];
  return {
    id: c.id || 'sunray-gt',
    name: c.name || 'Car',
    transmission,
    isManual: transmission === 'manual',
    vmax: (Number(c.top_speed) || 180) / 3.6,
    accel: (Number(c.acceleration) || 8) * 1.75,
    steer: 1.35 + (Number(c.handling) || 7) * 0.09,
    grip: 7 + (Number(c.handling) || 7) * 0.35,
    brake: 32,
    engine: {
      idleRpm: Number(e.idleRpm) || 900,
      redlineRpm: Number(e.redlineRpm) || 7000,
      maxRpm: Number(e.maxRpm) || 7400,
      peakTorque: Number(e.peakTorque) || (210 + (Number(c.acceleration) || 8) * 28),
      mass: Number(e.mass) || 1300,
      wheelRadius: Number(e.wheelRadius) || 0.32,
      finalDrive: Number(e.finalDrive) || 3.9,
      gearRatios,
      reverseRatio: Number(e.reverseRatio) || 3.45,
      torqueCurve: Array.isArray(e.torqueCurve) ? e.torqueCurve.slice() : [0.72, 0.90, 1.00, 0.95, 0.84, 0.60],
      throttleResponse: Number(e.throttleResponse) || 11.5,
      engineBrake: Number(e.engineBrake) || 5.8,
      shiftTime: Number(e.shiftTime) || 0.16
    }
  };
}

// Compute engine RPM from wheel speed and gear ratio.
function wheelToRpm(speed, gearRatio, e) {
  const wheelRps = Math.abs(speed) / (TAU * e.wheelRadius);
  return wheelRps * 60 * gearRatio * e.finalDrive;
}

export class SoloRace {
  constructor({ track, car, laps = 3, difficulty = 'normal', traffic = true, test = false, clutchMode = 'arcade', startPos = 1 } = {}) {
    this.T = track;
    this.car = carParams(car);
    this.laps = laps;
    this.test = test;
    const _s = (typeof window !== 'undefined' && window.__irSettings) || null;
    const _base = DIFF[difficulty] || DIFF.normal;
    const _scale = _s?.ai?.skillScale ? Math.max(0.5, Math.min(1.15, _s.ai.skillScale / 100)) : 1;
    const _rivals = _s?.gameplay?.aiCount ? Math.max(1, Math.min(7, Math.round(_s.gameplay.aiCount))) : _base.rivals;
    this.diff = { skill: Math.max(0.45, Math.min(1.12, _base.skill * _scale)), rivals: _rivals };
    this.traffic = traffic && !test;
    this.clutchMode = CLUTCH_MODES[clutchMode] ? clutchMode : 'arcade';
    this.startPos = Math.max(1, Math.min(4, Math.floor(Number(startPos) || 1)));
    this.reset();
  }

  setClutchMode(mode) {
    if (CLUTCH_MODES[mode]) this.clutchMode = mode;
  }

  reset() {
    const T = this.T, N = T.N, e = this.car.engine;
    this.phase = 'countdown';
    this.t = 0;
    this.events = [];
    this.lapTimes = [];
    this.lastCross = 0;
    this.finishTime = 0;
    this.startPos = Math.max(1, Math.min(4, Math.floor(Number(this.startPos) || 1)));
    const pSlot = GRID_SLOTS[this.startPos - 1];
    const f0 = ((N + pSlot.fOff) % N + N) % N, s = pointAt(T, f0, pSlot.lane);
    this.p = {
      x: s.x, z: s.z, yaw: s.yaw, vx: 0, vz: 0, speed: 0, slip: 0, steer: 0,
      nitro: 100, nitroLock: false, nitroOn: false, drifting: false,
      d: pSlot.lane, f: f0, cum: pSlot.fOff, lapsDone: 0, wrongT: 0, wrong: false, offroad: false, bumpT: 0,
      // Engine & transmission telemetry
      gear: 1,
      gearLabel: this.car.isManual ? '1' : 'D',
      rpmValue: e.idleRpm,
      rpm: e.idleRpm / e.maxRpm,
      redline: false,
      gearZone: 'low',
      throttle: 0,
      clutch: false,
      clutchPos: 0,       // 0 = released (engaged), 1 = pressed (disengaged)
      clutchEngage: 1,    // 0 = disconnected, 1 = fully locked
      engineTorque: 0,    // Nm
      wheelTorque: 0,     // Nm
      shiftTimer: 0,      // active shift transition timer
      shiftCutMul: 1,     // torque cut multiplier during shift
      shiftCooldown: 0,   // prevents auto gear hunting
      shiftBonus: 0,      // small smooth-shift momentum reward
      shiftFlash: 0,      // UI indicator flash timer
      kickdown: false,
      kickdownTimer: 0,
      transmissionMode: this.car.isManual ? 'MANUAL' : 'AUTO',
      clutchMode: this.clutchMode,
      surface: 'asphalt', wheelSurfaces: ['asphalt','asphalt','asphalt','asphalt'], wheelsOffroad: 0, surfaceGrip: 1, surfaceEffSpeed: 1, surfaceRolling: 0.18, surfaceDragMul: 1, surfaceSteerMul: 1
    };
    this.rivals = [];
    if (this.traffic) {
      const n = this.diff.rivals;
      const openSlots = GRID_SLOTS.filter(sl => sl.pos !== this.startPos);
      for (let k = 0; k < n; k++) {
        let cum, lane, gridPos;
        if (k < openSlots.length) {
          cum = openSlots[k].fOff;
          lane = openSlots[k].lane;
          gridPos = openSlots[k].pos;
        } else {
          const ex = k - openSlots.length;
          const row = Math.floor(ex / 2) + 1;
          lane = ex % 2 === 0 ? -3.8 : 3.8;
          cum = -7.5 - row * 3.5;
          gridPos = 5 + ex;
        }
        this.rivals.push({ id: 'r' + k, gridPos, cum, lane, skill: this.diff.skill + (((k * 37) % 10) - 5) * 0.01, speed: 0, x: 0, z: 0, yaw: 0, slow: 0 });
      }
      this.rivals.forEach(r => this.placeRival(r));
    }
    this.m = { accelT: 0, accelRun: false, t100: null, brakeDist: null, braking: false, bd: 0 };
  }

  _canClutchShift() {
    const cm = CLUTCH_MODES[this.clutchMode] || CLUTCH_MODES.arcade;
    return this.p.clutchPos >= cm.biteLow || this.p.clutch;
  }

  shiftUp(withClutch = false) {
    if (!this.car.isManual || this.phase === 'finished') return false;
    if (this.p.gear < 6) {
      const cm = CLUTCH_MODES[this.clutchMode] || CLUTCH_MODES.arcade;
      const e = this.car.engine;
      const clutched = !!withClutch || this._canClutchShift();
      const prevGear = this.p.gear;
      this.p.gear++;
      this.p.gearLabel = String(this.p.gear);
      this.p.shiftFlash = 0.28;
      // Compute natural RPM drop proportional to ratio step
      const ratioDrop = e.gearRatios[this.p.gear - 1] / e.gearRatios[prevGear - 1];
      this.p.rpmValue = clamp(this.p.rpmValue * ratioDrop, e.idleRpm, e.maxRpm * 1.02);
      if (clutched) {
        this.p.shiftTimer = 0.06;
        this.p.shiftCutMul = 0.72;
        this.p.shiftBonus = this.clutchMode === 'arcade' ? 0.28 : 0.22;
      } else {
        // Clutchless shift: momentary torque dip & brief RPM jolt (car stays playable, never breaks)
        this.p.shiftTimer = cm.missCut;
        this.p.shiftCutMul = cm.missTorque;
        this.p.shiftBonus = 0;
        this.p.rpmValue = Math.min(e.maxRpm * 0.98, this.p.rpmValue * 1.08);
      }
      this.events.push({ type: 'shift', manual: true, up: true, gear: this.p.gear, clutch: clutched });
      return true;
    }
    return false;
  }

  shiftDown(withClutch = false) {
    if (!this.car.isManual || this.phase === 'finished') return false;
    if (this.p.gear > 1) {
      const cm = CLUTCH_MODES[this.clutchMode] || CLUTCH_MODES.arcade;
      const e = this.car.engine;
      const clutched = !!withClutch || this._canClutchShift();
      const prevGear = this.p.gear;
      this.p.gear--;
      this.p.gearLabel = String(this.p.gear);
      this.p.shiftFlash = 0.28;
      // Rev-up proportional to lower gear ratio
      const ratioUp = e.gearRatios[this.p.gear - 1] / e.gearRatios[prevGear - 1];
      this.p.rpmValue = clamp(this.p.rpmValue * ratioUp, e.idleRpm, e.maxRpm * 1.03);
      if (clutched) {
        this.p.shiftTimer = 0.06;
        this.p.shiftCutMul = 0.78;
        this.p.shiftBonus = 0.16;
      } else {
        this.p.shiftTimer = cm.missCut;
        this.p.shiftCutMul = cm.missTorque;
        this.p.shiftBonus = 0;
      }
      this.events.push({ type: 'shift', manual: true, up: false, gear: this.p.gear, clutch: clutched });
      return true;
    }
    return false;
  }

  placeRival(r) {
    const q = pointAt(this.T, ((r.cum % this.T.N) + this.T.N) % this.T.N, r.lane);
    r.x = q.x; r.z = q.z; r.yaw = q.yaw;
  }

  rank() {
    let r = 1;
    for (const v of this.rivals) if (v.cum > this.p.cum) r++;
    return r;
  }

  step(dt, inp) {
    const p = this.p, c = this.car, e = c.engine, T = this.T;
    const rawThrottle = clamp(Number(inp.throttle) || 0, 0, 1);
    const rawBrake = clamp(Number(inp.brake) || 0, 0, 1);

    // Smooth responsive throttle (supports both digital 0/1 and analog 0..1)
    const tRate = rawThrottle > p.throttle ? e.throttleResponse : e.throttleResponse * 1.25;
    p.throttle = clamp(p.throttle + (rawThrottle - p.throttle) * Math.min(1, dt * tRate), 0, 1);
    if (rawThrottle > 0.99 && p.throttle > 0.94) p.throttle = 1;
    if (rawThrottle < 0.01 && p.throttle < 0.04) p.throttle = 0;

    p.transmissionMode = c.isManual ? 'MANUAL' : 'AUTO';
    p.clutchMode = this.clutchMode;

    if (this.phase === 'countdown') {
      const targetRev = e.idleRpm + p.throttle * (e.redlineRpm * 0.62 - e.idleRpm);
      p.rpmValue += (targetRev - p.rpmValue) * Math.min(1, dt * 10);
      p.rpm = clamp(p.rpmValue / e.maxRpm, 0, 1.05);
      p.gearLabel = c.isManual ? String(p.gear) : 'D';
      p.engineTorque = 0;
      p.wheelTorque = 0;
      return;
    }

    if (this.phase === 'finished') inp = { steer: 0, throttle: 0, brake: 0.6, drift: false, nitro: false, clutch: false };
    else this.t += dt;

    // Timers
    if (p.shiftTimer > 0) p.shiftTimer = Math.max(0, p.shiftTimer - dt);
    else p.shiftCutMul = 1;
    if (p.shiftCooldown > 0) p.shiftCooldown = Math.max(0, p.shiftCooldown - dt);
    if (p.shiftBonus > 0) p.shiftBonus = Math.max(0, p.shiftBonus - dt);
    if (p.shiftFlash > 0) p.shiftFlash = Math.max(0, p.shiftFlash - dt);
    if (p.kickdownTimer > 0) { p.kickdownTimer = Math.max(0, p.kickdownTimer - dt); p.kickdown = p.kickdownTimer > 0; }
    else p.kickdown = false;

    // Nitro
    const wantN = !!inp.nitro && !p.nitroLock && p.nitro > 0;
    p.nitroOn = wantN;
    if (wantN) {
      p.nitro = Math.max(0, p.nitro - 30 * dt);
      if (p.nitro <= 0) p.nitroLock = true;
    } else {
      p.nitro = Math.min(100, p.nitro + (p.drifting ? 14 : 6) * dt);
      if (p.nitroLock && p.nitro >= 20) p.nitroLock = false;
    }

    // Steering (smoothed)
    p.steer += (clamp(inp.steer || 0, -1, 1) - p.steer) * Math.min(1, dt * 10);
    let fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = fz, rz = -fx;
    let vf = p.vx * fx + p.vz * fz;
    const sp = Math.abs(vf);
    p.drifting = !!inp.drift && sp > 14 && Math.abs(p.steer) > 0.25;
    const yawRate = p.steer * c.steer * (p.surfaceSteerMul || 1) * Math.min(1, sp / 6) * (vf < -0.5 ? -1 : 1) * (1 - Math.min(0.5, sp / (c.vmax * 2.4))) * (p.drifting ? 1.4 : 1) * (p.air ? 0.2 : 1);
    p.yaw -= yawRate * dt; // Right steer (+1) turns camera-right (-yaw in Three.js right-handed frame)
    fx = Math.sin(p.yaw); fz = Math.cos(p.yaw); rx = fz; rz = -fx;
    vf = p.vx * fx + p.vz * fz;
    let vl = p.vx * rx + p.vz * rz;

    const nitroMul = p.nitroOn ? 1.28 : 1;
    const sfEff = p.surfaceEffSpeed != null ? p.surfaceEffSpeed : 1;
    const sfGrip = p.surfaceGrip != null ? p.surfaceGrip : 1;
    const sfRoll = p.surfaceRolling != null ? p.surfaceRolling : 0.18;
    const sfDrag = p.surfaceDragMul != null ? p.surfaceDragMul : 1;
    const vmaxE = c.vmax * nitroMul * sfEff;
    const cm = CLUTCH_MODES[this.clutchMode] || CLUTCH_MODES.arcade;
    const reversing = vf < -0.45 || (vf <= 0.35 && rawBrake > 0.05 && rawThrottle < 0.05);

    // Clutch engagement (Manual uses smooth bite point; Auto uses torque-converter / DCT)
    if (c.isManual) {
      const targetClutch = clamp(Number(inp.clutch) ? (typeof inp.clutch === 'number' ? inp.clutch : 1) : 0, 0, 1);
      p.clutch = targetClutch > 0.1;
      const cRate = targetClutch > p.clutchPos ? cm.pressRate : cm.engageRate;
      p.clutchPos = clamp(p.clutchPos + (targetClutch - p.clutchPos) * Math.min(1, dt * cRate), 0, 1);
      // Bite point curve: 0 when clutchPos >= biteHigh, smooth S-curve through bite zone, 1 when <= biteLow
      p.clutchEngage = 1 - smoothstep(cm.biteLow, cm.biteHigh, p.clutchPos);
    } else {
      p.clutch = false;
      p.clutchPos = 0;
      p.clutchEngage = 1;
    }

    // Active gear ratio (forward 1..6 or reverse)
    const activeRatio = reversing ? e.reverseRatio : e.gearRatios[clamp(p.gear - 1, 0, 5)];
    const wRpm = Math.max(e.idleRpm, wheelToRpm(vf, activeRatio, e));

    // Automatic smart shifting (Auto 1-6 + Kickdown + Anti-hunt cooldown)
    if (!c.isManual && !reversing) {
      const prevG = p.gear;
      const rpmFracPre = wRpm / e.maxRpm;
      const upThr = 0.58 + p.throttle * 0.30;    // light press shifts earlier, full press revs high!
      const downThr = p.throttle > 0.75 ? 0.34 : 0.24;

      // Kickdown: heavy throttle at low/mid RPM drops 1 gear immediately if safe
      if (p.throttle >= 0.85 && rpmFracPre < 0.68 && p.gear > 1 && p.shiftCooldown <= 0 && vf > 5) {
        const nextRpm = wheelToRpm(vf, e.gearRatios[p.gear - 2], e);
        if (nextRpm < e.maxRpm * 0.90) {
          p.gear--;
          p.shiftTimer = e.shiftTime * 0.75;
          p.shiftCutMul = 0.82;
          p.shiftCooldown = 0.48;
          p.shiftFlash = 0.35;
          p.kickdownTimer = 0.55;
          p.kickdown = true;
          this.events.push({ type: 'shift', manual: false, up: false, gear: p.gear, kickdown: true });
        }
      } else if (p.shiftCooldown <= 0) {
        if (rpmFracPre > upThr && p.gear < 6 && vf > 4) {
          p.gear++;
          p.shiftTimer = e.shiftTime;
          p.shiftCutMul = 0.78;
          p.shiftCooldown = 0.36;
          p.shiftFlash = 0.28;
          this.events.push({ type: 'shift', manual: false, up: true, gear: p.gear, kickdown: false });
        } else if (rpmFracPre < downThr && p.gear > 1) {
          const nextRpm = wheelToRpm(vf, e.gearRatios[p.gear - 2], e);
          if (nextRpm < e.maxRpm * 0.86) {
            p.gear--;
            p.shiftTimer = e.shiftTime * 0.8;
            p.shiftCutMul = 0.85;
            p.shiftCooldown = 0.34;
            p.shiftFlash = 0.24;
            this.events.push({ type: 'shift', manual: false, up: false, gear: p.gear, kickdown: false });
          }
        }
      }
      // Always start in Gear 1 at very low speeds
      if (vf < 1.2 && p.gear !== 1) p.gear = 1;
    }

    // Recompute wheel RPM with possibly updated gear
    const finalRatio = reversing ? e.reverseRatio : e.gearRatios[clamp(p.gear - 1, 0, 5)];
    const coupledRpm = wheelToRpm(vf, finalRatio, e);

    // Free-rev target RPM (when clutch is pressed or launching from rest)
    const freeRevTarget = e.idleRpm + p.throttle * (e.maxRpm * 0.99 - e.idleRpm);
    // Launch slip keeps engine nicely in the power band during initial takeoff (no sluggish dead zone!)
    const launchBlend = !reversing && sp < 8 ? (1 - sp / 8) * (c.isManual ? (this.clutchMode === 'arcade' ? 0.65 : 0.45) : 0.78) : 0;
    const minLaunchRpm = p.throttle > 0.05 ? e.idleRpm + (e.redlineRpm * 0.42 - e.idleRpm) * p.throttle * launchBlend : e.idleRpm;
    const wheelDrivenRpm = Math.max(coupledRpm, minLaunchRpm);

    // Blend engine RPM between free-rev (disengaged) and wheel-coupled (engaged)
    const rpmBlend = p.clutchEngage;
    const targetRpm = freeRevTarget * (1 - rpmBlend) + wheelDrivenRpm * rpmBlend;
    const rpmRate = p.clutchEngage < 0.25 ? 14 : 11;
    p.rpmValue = clamp(p.rpmValue + (targetRpm - p.rpmValue) * Math.min(1, dt * rpmRate), e.idleRpm * 0.92, e.maxRpm * 1.03);
    p.rpm = clamp(p.rpmValue / e.maxRpm, 0, 1.04);

    // RPM zones & limiter
    p.redline = p.rpmValue >= e.redlineRpm && !reversing;
    if (p.rpmValue >= e.redlineRpm) p.gearZone = 'red';
    else if (p.rpm >= 0.78) p.gearZone = 'high';
    else if (p.rpm >= 0.42) p.gearZone = 'opt';
    else p.gearZone = 'low';

    // Engine Torque (Nm) from torque curve + throttle + limiter
    const rpmCurveFrac = clamp((p.rpmValue - e.idleRpm) / Math.max(e.maxRpm - e.idleRpm, 1), 0, 1);
    let torqueFactor = sampleTorqueCurve(e.torqueCurve, rpmCurveFrac);
    // Low-RPM lugging penalty in high manual gears
    if (c.isManual && p.gear > 1 && p.rpm < 0.28 && p.clutchEngage > 0.5) {
      torqueFactor *= cm.lugMin + (p.rpm / 0.28) * (1 - cm.lugMin);
    }
    // Soft RPM limiter near maxRpm
    let limiterMul = 1;
    if (!reversing && p.rpmValue > e.maxRpm * 0.97) {
      limiterMul = clamp(1 - (p.rpmValue - e.maxRpm * 0.97) / (e.maxRpm * 0.04), 0.06, 1);
    }
    // Automatic torque converter launch boost in low RPM (fixes sluggish matic launch!)
    const autoLaunchMul = !c.isManual && !reversing && p.gear === 1 && p.rpm < 0.55
      ? 1.24 - (p.rpm / 0.55) * 0.24
      : 1.0;

    // Effective throttle for forward drive (or reverse brake-pedal drive)
    const driveThrottle = reversing ? rawBrake : p.throttle;
    const nitroTorqueMul = p.nitroOn ? 1.55 : 1.0;
    const bonusMul = p.shiftBonus > 0 ? 1.12 : 1.0;

    const engTorque = e.peakTorque * torqueFactor * driveThrottle * limiterMul * autoLaunchMul;
    const totalRatio = finalRatio * e.finalDrive;
    const driveEfficiency = 0.84;
    const wheelTorque = engTorque * totalRatio * p.clutchEngage * p.shiftCutMul * bonusMul * nitroTorqueMul * driveEfficiency;

    p.engineTorque = Math.round(engTorque);
    p.wheelTorque = Math.round(wheelTorque);

    // Apply acceleration F = wheelTorque / wheelRadius, a = F / mass (scaled slightly for crisp arcade feel)
    const ARCADE_TRACTION = 1.24;
    const driveAccel = (wheelTorque / e.wheelRadius) / e.mass * ARCADE_TRACTION;

    if (!reversing && (driveThrottle > 0.01 || p.nitroOn)) {
      const effectiveDrive = p.nitroOn && driveThrottle < 0.35 ? Math.max(driveAccel, 12 * (p.clutchEngage || 1)) : driveAccel;
      vf += effectiveDrive * (0.42 + sfGrip * 0.58) * dt;
    }

    // Braking & Reverse
    if (reversing && rawBrake > 0.01 && rawThrottle < 0.05) {
      vf = Math.max(-13, vf - Math.max(5.5, driveAccel * 0.72) * dt);
    } else if (rawBrake > 0.01 && vf > 0.35) {
      vf = Math.max(0, vf - c.brake * rawBrake * dt);
    } else if (driveThrottle <= 0.02 && !p.nitroOn) {
      // Realistic engine braking scaled by gear ratio and RPM when engaged
      const engBrake = p.clutchEngage > 0.15
        ? (e.engineBrake * (0.35 + p.rpm * 0.9) * (finalRatio / 2.2) * p.clutchEngage)
        : 0.9;
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), (1.4 + engBrake) * dt);
    }

    // Aero drag calibrated to car top speed
    const aeroDrag = 0.00038 * sfDrag * (190 / Math.max(c.top_speed || (c.vmax * 3.6), 120));
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), (sfRoll + vf * vf * aeroDrag) * dt);

    // Smooth top-speed ceiling (vmax with nitro/offroad)
    if (vf > vmaxE) vf -= (vf - vmaxE) * Math.min(1, dt * 6) + 2.5 * dt;
    if (vf < -13) vf = -13;

    // Per-wheel surface lateral grip (smooth loss of traction on grass/sand/dirt/gravel)
    vl *= Math.exp(-(p.drifting ? 1.8 * sfGrip : c.grip * (0.45 + sfGrip * 0.55)) * dt);
    if (p.drifting) vf -= vf * 0.04 * dt;

    p.vx = fx * vf + rx * vl;
    p.vz = fz * vf + rz * vl;
    p.speed = vf;
    p.slip = vl;
    p.x += p.vx * dt;
    p.z += p.vz * dt;

    // Display gear label (Manual: R or 1..6; Auto: R, N, or D)
    if (c.isManual) {
      p.gearLabel = reversing && Math.abs(vf) > 0.25 ? 'R' : String(p.gear);
    } else {
      p.gearLabel = reversing && Math.abs(vf) > 0.25 ? 'R' : (Math.abs(vf) < 0.25 && rawThrottle < 0.05 && rawBrake < 0.05 ? 'N' : 'D');
    }

    // Track relation
    const L = locate(T, p.x, p.z, p.i === undefined ? -1 : p.i);
    p.i = L.i; p.d = L.d;
    // vertikal: tanjakan memperlambat, turunan mempercepat, lompatan dan gap
    const wasAir = p.air, fall = p.vy;
    stepVertical(p, groundY(T, L.f), dt);
    if (wasAir && !p.air && fall < -7) this.events.push({ type: 'bump' });
    if (!p.air) {
      const a = 9.8 * 0.55 * slopeAt(T, L.f) * (Math.sin(p.yaw) * L.tx + Math.cos(p.yaw) * L.tz) * dt;
      p.vx -= Math.sin(p.yaw) * a; p.vz -= Math.cos(p.yaw) * a;
    }
    if (inGap(T, L.f) && p.y < T.base[L.i] + 0.6) {
      let j = L.i;
      while (inGap(T, j)) j++;
      j = (j + 3) % T.N;
      const q = pointAt(T, j, 0), v = Math.min(14, Math.max(0, p.speed));
      Object.assign(p, { x: q.x, z: q.z, yaw: q.yaw, vx: Math.sin(q.yaw) * v, vz: Math.cos(q.yaw) * v, speed: v, i: j, y: roadY(T, j), vy: 0, air: false, d: 0 });
      this.events.push({ type: 'bump' });
    }
    const S = sampleWheelSurfaces(T, p);
    p.surface = S.dominant;
    p.wheelSurfaces = S.wheels;
    p.wheelsOffroad = S.offCount;
    p.offroad = S.offCount > 0;
    const sLerp = Math.min(1, dt * 3.5);
    p.surfaceGrip = (p.surfaceGrip ?? 1) + (S.grip - (p.surfaceGrip ?? 1)) * sLerp;
    p.surfaceEffSpeed = (p.surfaceEffSpeed ?? 1) + (S.effSpeed - (p.surfaceEffSpeed ?? 1)) * sLerp;
    p.surfaceRolling = (p.surfaceRolling ?? 0.18) + (S.rolling - (p.surfaceRolling ?? 0.18)) * sLerp;
    p.surfaceDragMul = (p.surfaceDragMul ?? 1) + (S.dragMul - (p.surfaceDragMul ?? 1)) * sLerp;
    p.surfaceSteerMul = (p.surfaceSteerMul ?? 1) + (S.steerMul - (p.surfaceSteerMul ?? 1)) * sLerp;
    const lim = (T.w?.[L.i] ?? T.hw) + WALL;
    if (Math.abs(L.d) > lim) {
      const over = L.d - Math.sign(L.d) * lim;
      p.x -= L.rx * over; p.z -= L.rz * over;
      const vr = p.vx * L.rx + p.vz * L.rz;
      if (Math.sign(vr) === Math.sign(L.d)) { p.vx -= L.rx * vr * 1.15; p.vz -= L.rz * vr * 1.15; }
      if (p.bumpT <= 0) { p.vx *= 0.985; p.vz *= 0.985; this.events.push({ type: 'bump' }); p.bumpT = 0.35; }
    }
    p.bumpT -= dt;

    // Progress + laps
    let df = L.f - p.f;
    if (df > T.N / 2) df -= T.N;
    if (df < -T.N / 2) df += T.N;
    p.f = L.f; p.cum += df;
    const hd = fx * L.tx + fz * L.tz;
    p.wrongT = (hd < -0.3 && vf > 6) ? p.wrongT + dt : Math.max(0, p.wrongT - dt * 2);
    p.wrong = p.wrongT > 1.2;
    if (this.phase === 'racing') {
      while (p.cum >= (p.lapsDone + 1) * T.N) {
        p.lapsDone++;
        const lt = this.t - this.lastCross;
        this.lastCross = this.t;
        this.lapTimes.push(lt);
        this.events.push({ type: 'lap', n: p.lapsDone, time: lt });
        if (!this.test && p.lapsDone >= this.laps) {
          this.phase = 'finished';
          this.finishTime = this.t;
          this.finishRank = this.rank();
          this.events.push({ type: 'finish' });
          break;
        }
      }
    }

    // Test metrics
    const kmh = Math.abs(vf) * 3.6, m = this.m;
    if (!m.accelRun && kmh < 1 && rawThrottle > 0.1) { m.accelRun = true; m.accelT = 0; m.t100 = null; }
    if (m.accelRun) {
      m.accelT += dt;
      if (kmh >= 100 && m.t100 === null) { m.t100 = m.accelT; m.accelRun = false; }
      if (rawThrottle < 0.05 && kmh < 5) m.accelRun = false;
    }
    if (rawBrake > 0.1 && kmh >= 100 && !m.braking) { m.braking = true; m.bd = 0; }
    if (m.braking) {
      m.bd += Math.abs(vf) * dt;
      if (kmh < 1) { m.brakeDist = m.bd; m.braking = false; }
      else if (rawBrake < 0.05) m.braking = false;
    }
    this.stepRivals(dt);
  }

  stepRivals(dt) {
    const T = this.T, p = this.p, v0 = 190 / 3.6;
    for (const r of this.rivals) {
      const fi = ((r.cum % T.N) + T.N) % T.N, ahead = Math.floor(fi + 12) % T.N;
      const gap = (r.cum - p.cum) * T.ds;
      let band = 1;
      if (gap < -120) band = 1.08;
      else if (gap > 150) band = 0.92;
      const lim = Math.min(v0 * r.skill * band, Math.sqrt(28 / Math.max(T.curv[ahead], 1e-4)) * 0.9);
      if (this.phase === 'countdown') { r.speed = 0; continue; }
      let target = lim * (r.slow > 0 ? 0.6 : 1) * (1 - 0.8 * Math.max(-0.08, slopeAt(T, fi)));
      // AI menjaga kecepatan minimum sebelum gap
      for (let k = 0; k < 30; k++) if (T.gap[(Math.floor(fi) + k) % T.N]) { r.speed = Math.max(r.speed, 34); target = Math.max(target, 34); break; }
      r.slow -= dt;
      r.speed += (target - r.speed) * Math.min(1, dt * (target > r.speed ? 0.9 : 2.5));
      r.cum += r.speed * dt / T.ds;
      this.placeRival(r);
      const dx = p.x - r.x, dz = p.z - r.z, dist = Math.hypot(dx, dz);
      if (dist < 4.4 && dist > 1e-3) {
        const o = (4.4 - dist) / 2, nx = dx / dist, nz = dz / dist;
        p.x += nx * o; p.z += nz * o; r.slow = 0.25;
        if (p.bumpT <= 0) { p.vx *= 0.96; p.vz *= 0.96; this.events.push({ type: 'bump' }); p.bumpT = 0.35; }
      }
    }
  }
}
