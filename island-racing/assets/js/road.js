// Stage 02: profil jalan 3D (elevasi, lompatan, gap, permukaan, lebar) dan gerak vertikal. Tanpa THREE/DOM.
const G = 22;
const win = (u, c, w) => Math.abs(u - c) < w ? 0.5 + 0.5 * Math.cos(Math.PI * (u - c) / w) : 0;
const HILLS = [[0.24, 0.13, 24], [0.43, 0.035, 11], [0.62, 0.09, 14], [0.8, 0.08, 18]];
const JUMPS = [
  { name: 'Ramp kecil', L: 12, H: 1.1, G: 0 }, { name: 'Ramp besar', L: 24, H: 2.8, G: 0 }, { name: 'Gap pendek', L: 24, H: 2.6, G: 12 },
  { name: 'Lompatan pendek', L: 15, H: 1.6, G: 0 }, { name: 'Gap panjang', L: 30, H: 3.2, G: 18 }, { name: 'Ramp tinggi', L: 21, H: 2.4, G: 0 }
];
const SURF = [[0.2, 'asphalt'], [0.34, 'rough'], [0.44, 'dirt'], [0.52, 'gravel'], [0.66, 'asphalt'], [0.72, 'rock'], [0.86, 'concrete'], [1, 'asphalt']];

export function applyRoad(T) {
  const { N, ds, hw } = T, city = T.theme === 'city';
  const u = i => i / N;
  T.base = T.pts.map((_, i) => city ? 0 : HILLS.reduce((h, [c, w, H]) => h + H * Math.min(1, N * ds / 4200) * win(u(i), c, w), 0));
  T.y = T.base.map((b, i) => b + (city ? 0 : 0.22 * Math.sin(i * ds * 0.42) * (win(u(i), 0.54, 0.03) + win(u(i), 0.69, 0.03))));
  T.w = T.pts.map((_, i) => city ? hw : hw * (1 + 0.3 * win(u(i), 0.08, 0.06) - 0.28 * win(u(i), 0.39, 0.05) - 0.22 * win(u(i), 0.69, 0.05)));
  T.surf = T.pts.map((_, i) => city ? 'asphalt' : SURF.find(s => u(i) <= s[0])[1]);
  T.gap = new Array(N).fill(false);
  T.jumps = [];
  if (city) return T;
  // lompatan hanya pada bagian yang cukup lurus: ancang-ancang 60 m, pendaratan 140 m
  const bend = i => { let m = 0; for (let k = -12; k <= 30; k++) m = Math.max(m, T.curv[(i + k + N) % N]); return m; };
  const cand = [];
  for (let i = Math.ceil(260 / ds); i < N - 260 / ds; i++) cand.push([bend(i), i]);
  cand.sort((a, b) => a[0] - b[0]);
  const at = [];
  for (const [c, i] of cand) if (at.length < 6 && c < 0.022 && at.every(j => Math.abs(i - j) * ds > 190)) at.push(i);
  at.sort((a, b) => a - b).forEach((i0, n) => {
    const J = JUMPS[n];
    for (let k = 0; k * ds <= J.L + J.G + 36; k++) {
      const x = k * ds, i = i0 + k;
      let add = 0;
      if (x <= J.L) add = J.H * (x / J.L) ** 2;
      else if (!J.G) add = J.H * Math.max(0, 1 - (x - J.L) / 9);
      else if (x < J.L + J.G) { add = J.H; T.gap[i] = true; }
      else add = (J.H - 1) * Math.max(0, 1 - (x - J.L - J.G) / 36);
      T.y[i] = T.base[i] + add;
      T.surf[i] = 'concrete';
    }
    T.jumps.push({ ...J, i: i0 });
  });
  return T;
}

const lerpAt = (a, f) => { const N = a.length, i = Math.floor(f), t = f - i, x = a[((i % N) + N) % N], y = a[(((i + 1) % N) + N) % N]; return x + (y - x) * t; };
export const inGap = (T, f) => { const i = ((Math.floor(f) % T.N) + T.N) % T.N; return T.gap[i] || T.gap[(i + 1) % T.N]; };
export const roadY = (T, f) => lerpAt(T.y, f);
export const groundY = (T, f) => inGap(T, f) ? lerpAt(T.base, f) - 0.3 : roadY(T, f);
export const slopeAt = (T, f) => (roadY(T, f + 0.7) - roadY(T, f - 0.7)) / (1.4 * T.ds);

export function stepVertical(s, ground, dt) {
  if (s.y === undefined || Math.abs(ground - s.y) > 30) { s.y = ground; s.vy = 0; s.air = false; return s; }
  if (dt <= 0) return s;
  const py = s.y + s.vy * dt - 0.5 * G * dt * dt;
  if (ground >= py - 0.02) {
    s.vy = Math.max(-25, Math.min(14, (ground - s.y) / dt));
    s.y = ground; s.air = false;
  } else { s.y = py; s.vy -= G * dt; s.air = true; }
  return s;
}
