// Stage 01: lingkungan pulau bersama (solo, multiplayer, preview).
import { detail } from './materials.js';

import * as THREE from 'https://esm.sh/three@0.180.0';
const E = 1850, SEG = 256, STEP = (E * 2) / SEG;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
const fbm = (x, y) => noise(x, y) * 0.57 + noise(x * 2.1 + 7, y * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3) * 0.14;

export function makeLayout(T, city = false) {
  const flat = T.hw + (city ? 115 : 34), pts = T.pts.filter((_, i) => i % 3 === 0);
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), bx = [Math.min(...xs), Math.max(...xs)], bz = [Math.min(...zs), Math.max(...zs)];
  const dist = (x, z) => { if (x < bx[0] - 400 || x > bx[1] + 400 || z < bz[0] - 400 || z > bz[1] + 400) return 1e4; let m = 1e12; for (const p of pts) { const d = (x - p[0]) ** 2 + (z - p[1]) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  const coast = a => {
    let r = 1400 * (1 + 0.16 * fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2) + 0.05 * fbm(Math.cos(a) * 9, Math.sin(a) * 9));
    for (const c of [0.7, 2.9, 4.8]) r -= 150 * Math.exp(-(Math.atan2(Math.sin(a - c), Math.cos(a - c)) ** 2) / 0.012);
    return r;
  };
  const cliff = a => sm(0.05, 0.3, noise(Math.cos(a) * 2.3 + 11, Math.sin(a) * 2.3));
  const peaks = [[0.2, 980, 290], [1.5, 900, 190], [2.4, 1020, 250], [3.9, 940, 320], [5.4, 880, 210]].map(([a, r, h]) => [Math.cos(a) * r, Math.sin(a) * r, h]);
  const height = (x, z) => {
    const a = Math.atan2(z, x), s = Math.hypot(x, z) / coast(a), c = cliff(a);
    const mask = sm(flat, flat + 210, dist(x, z));
    let h = Math.max(-4, 34 * fbm(x / 260, z / 260) + 22 * fbm(x / 110 + 9, z / 110) + 14);
    for (const [px, pz, ph] of peaks) {
      const g = Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 52000);
      if (g > 0.01) h += ph * g * (0.7 + 0.55 * (1 - Math.abs(fbm(x / 75, z / 75))));
    }
    if (mask < 1) {
      let b = 0, m = 1e12;
      for (let i = 0; i < T.N; i++) { const d = (x - T.pts[i][0]) ** 2 + (z - T.pts[i][1]) ** 2; if (d < m) { m = d; b = i; } }
      h = (T.base[b] - 0.35) * (1 - mask) + h * mask;
    }
    h += (-0.6 - h) * sm(0.82, 0.98, s) * (1 - c);
    h += c * mask * 34 * sm(0.84, 0.93, s);
    return h + (-15 - h) * sm(0.975, c > 0.5 ? 0.99 : 1.06, s);
  };
  return { flat, dist, coast, cliff, height };
}

// gabungkan beberapa bagian menjadi satu geometri berwarna per-vertex
function merge(parts) {
  const P = [], N = [], C = [];
  for (const [geo, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const k = 0.86 + 0.28 * hash(p.getX(i) * 3, p.getY(i) * 3 + p.getZ(i));
      P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r * k, c.g * k, c.b * k);
    }
  }
  const out = new THREE.BufferGeometry();
  for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) out.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return out;
}
const cyl = (r0, r1, h, x, y, z, seg = 7, rz = 0) => new THREE.CylinderGeometry(r0, r1, h, seg, 1).rotateZ(rz).translate(x, y, z);
function blob(r, x, y, z, sy = 0.75, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + 0.25 * noise(a * 1.7 + c, b * 1.7 - c);
    p.setXYZ(i, a * k, b * k * sy, c * k);
  }
  g.computeVertexNormals();
  return g.translate(x, y, z);
}
function frond(yaw, x, y) {
  const g = new THREE.PlaneGeometry(1.7, 7, 2, 6).rotateX(-Math.PI / 2).translate(0, 0, 3.5), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / 7;
    p.setXYZ(i, p.getX(i) * (1 - t * 0.9), 1.8 * t - 4 * t * t - Math.abs(p.getX(i)) * 0.4, p.getZ(i));
  }
  g.computeVertexNormals();
  return g.rotateY(yaw).translate(x, y, 0);
}
function species() {
  const bark = 0x6b4a31, six = [0, 1, 2, 3, 4, 5, 6, 7];
  const far = (c, r, y, sy) => merge([[cyl(0.3, 0.5, y, 0, y / 2, 0, 4), bark], [blob(r, 0, y, 0, sy, 0), c]]);
  return {
    palm: ['Pohon palem', merge([[cyl(0.38, 0.5, 4, 0.2, 2, 0, 7, -0.1), bark], [cyl(0.3, 0.38, 4, 0.8, 5.9, 0, 7, -0.2), bark], [cyl(0.22, 0.3, 3, 1.7, 9.2, 0, 7, -0.32), bark], ...six.map(i => [frond(i * 0.79, 2.2, 10.8), 0x2f8a45])]), far(0x2f8a45, 4.5, 10, 0.35)],
    broad: ['Pohon tajuk lebar', merge([[cyl(0.5, 0.9, 5, 0, 2.5, 0), bark], [blob(4.2, 0, 7.5, 0), 0x3b7a35], [blob(3, 3, 6.5, 1), 0x4a8a3a], [blob(3, -2.8, 7, -1), 0x35702f], [blob(2.6, 0.5, 9.5, -1.5), 0x549440]]), far(0x3b7a35, 5.5, 7, 0.7)],
    forest: ['Pohon hutan rapat', merge([[cyl(0.3, 0.6, 5, 0, 2.5, 0), bark], ...[0, 1, 2, 3, 4].map(i => [new THREE.ConeGeometry(3.6 - i * 0.55, 4.2, 11).rotateY(i).translate(0, 5 + i * 2.1, 0), 0x255c35])]), merge([[new THREE.ConeGeometry(3.4, 12, 5).translate(0, 9, 0), 0x255c35]])],
    coastal: ['Pohon pesisir', merge([[cyl(0.35, 0.7, 5.5, 1, 2.5, 0, 7, -0.4), bark], [blob(3.8, 2.6, 5.6, 0, 0.42), 0x5d8c48], [blob(2.6, 5.2, 4.9, 0.8, 0.4), 0x6a9850]]), far(0x5d8c48, 4, 5, 0.45)],
    bush: ['Semak', merge([[blob(1.5, 0, 0.8, 0), 0x3f7d38], [blob(1, 1.3, 0.6, 0.5), 0x5a9444]])],
    grass: ['Rumpun rumput', merge(six.map(i => [new THREE.ConeGeometry(0.14, 1.5, 3).translate(0, 0.7, 0).rotateZ((i - 3.5) * 0.16).rotateY(i * 2.4), 0x6fa348]))],
    rock: ['Batu', merge([[blob(2, 0, 0.6, 0, 0.65), 0x85827a]]), merge([[blob(2, 0, 0.6, 0, 0.65, 0), 0x85827a]])],
    log: ['Ranting tumbang', merge([[cyl(0.25, 0.4, 5, 0, 0.35, 0, 6, 1.57), 0x5e432d], [cyl(0.1, 0.18, 2, 0.8, 0.9, 0, 5, -0.7), 0x5e432d]])]
  };
}

export function buildWorld(scene, T, th, seed = 1) {
  const L = makeLayout(T, th.city), groups = {};
  for (const [k, n] of [['terrain', 'Terrain'], ['vegetation', 'Vegetasi'], ['structures', 'Bangunan & landmark']]) { groups[k] = new THREE.Group(); groups[k].name = n; scene.add(groups[k]); }
  let s0 = seed >>> 0;
  const R = () => (s0 = (Math.imul(s0, 1664525) + 1013904223) >>> 0) / 4294967296;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  const add = (g, mesh, name) => { mesh.userData.name = name; g.add(mesh); return mesh; };

  // terrain: grid tinggi, dipecah 8x8 agar bisa di-cull
  const W = SEG + 3, H = new Float32Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) H[j * W + i] = L.height(-E + (i - 1) * STEP, -E + (j - 1) * STEP);
  const at = (i, j) => H[(j + 1) * W + i + 1];
  const col = { grass: new THREE.Color(th.grass), soil: new THREE.Color(th.volcano ? 0x3b2d2b : 0x7d6040), rock: new THREE.Color(th.volcano ? 0x4a3f42 : 0x7c776e), sand: new THREE.Color(th.ground) };
  const terrainMat = detail(std({ vertexColors: true }), { splat: true, amount: 0.7 }), Q = SEG / 8, c = new THREE.Color();
  for (let cz = 0; cz < 8; cz++) for (let cx = 0; cx < 8; cx++) {
    const P = [], N = [], C = [], UV = [], SP = [], I = [];
    for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) {
      const gi = cx * Q + i, gj = cz * Q + j, x = -E + gi * STEP, z = -E + gj * STEP, h = at(gi, gj);
      const n = V(at(gi - 1, gj) - at(gi + 1, gj), 2 * STEP, at(gi, gj - 1) - at(gi, gj + 1)).normalize();
      const rock = Math.max(sm(0.14, 0.34, 1 - n.y), sm(150, 210, h + 30 * noise(x / 40, z / 40)));
      const sand = (1 - sm(1.5, 7, h)) * sm(0.78, 0.88, Math.hypot(x, z) / L.coast(Math.atan2(z, x))) * (1 - rock);
      const soil = sm(0.1, 0.45, fbm(x / 90 + 3, z / 90)) * (1 - rock) * (1 - sand);
      const grass = Math.max(0, 1 - rock - sand - soil);
      c.setRGB(0, 0, 0);
      for (const [k, w] of [['grass', grass], ['soil', soil], ['rock', rock], ['sand', sand]]) { c.r += col[k].r * w; c.g += col[k].g * w; c.b += col[k].b * w; }
      c.multiplyScalar(0.92 + 0.14 * noise(x / 17, z / 17) + 0.07 * noise(x / 5, h / 3));
      P.push(x, h, z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); UV.push(x / 24, z / 24); SP.push(grass, soil, rock, sand);
      if (i < Q && j < Q && Math.max(h, at(gi + 1, gj + 1)) > -12) { const a = j * (Q + 1) + i, b = a + Q + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    if (!I.length) continue;
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', UV, 2], ['splat', SP, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(I);
    add(groups.terrain, new THREE.Mesh(g, terrainMat), `Terrain sektor ${cx + 1}-${cz + 1}`);
  }

  // busa garis pantai
  const fp = [], fi = [];
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2, r = L.coast(a);
    let lo = 0.8, hi = 1.07;
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (L.height(Math.cos(a) * r * m, Math.sin(a) * r * m) > -1.6) lo = m; else hi = m; }
    for (const o of [-3, 11]) fp.push(Math.cos(a) * (r * lo + o), -1.45, Math.sin(a) * (r * lo + o));
    if (i < 360) { const q = i * 2; fi.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
  add(groups.terrain, new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: th.foam, transparent: true, opacity: 0.6, side: THREE.DoubleSide })), 'Garis buih pantai');

  // vegetasi: instancing per sel + LOD
  const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const SP = species(), cells = new Map(), mat = detail(std({ vertexColors: true, side: THREE.DoubleSide }), { scale: 0.45, amount: 0.45, bump: 0.05, sway: true });
  const put = (type, x, z, size) => {
    const k = Math.floor((x + E) / 370) + '_' + Math.floor((z + E) / 370);
    if (!cells.has(k)) cells.set(k, {});
    (cells.get(k)[type] ||= []).push([x, L.height(x, z) - 0.15, z, size, R() * 6.28]);
  };
  const scatter = (n, fn) => {
    n = Math.round(n * (touch ? 0.55 : 1));
    for (let i = 0; i < n; i++) {
      const a = R() * 6.2832, s = Math.sqrt(R()) * 0.985, r = L.coast(a) * s, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const d = L.dist(x, z);
      if (d < T.hw + (th.city ? 105 : 16)) continue;
      const h = L.height(x, z);
      if (h > -0.9) fn(x, z, h, s, d, Math.abs(L.height(x + 5, z) - h) / 5);
    }
  };
  // semak, rumput, dan batu rapat di tepi koridor balap
  for (let i = 0; i < T.N; i += touch ? 2 : 1) for (const side of [-1, 1]) {
    const o = side * (T.w[i] + 10 + R() * 14), x = T.pts[i][0] + T.tan[i][1] * o, z = T.pts[i][1] - T.tan[i][0] * o;
    if (!th.city && L.dist(x, z) > T.hw + 8) put(R() < 0.5 ? 'grass' : R() < 0.7 ? 'bush' : R() < 0.5 ? 'rock' : 'log', x, z, 0.5 + R() * 0.7);
  }
  scatter(17000, (x, z, h, s, d, slope) => {
    if (slope > 0.7 || h > 165) return;
    const f = fbm(x / 230 + 20, z / 230);
    if (s > 0.83 && h < 12) { if (R() < 0.45) put(R() < 0.6 ? 'palm' : 'coastal', x, z, 0.8 + R() * 0.6); }
    else if (f > 0.08) put(R() < 0.75 ? 'forest' : 'broad', x, z, 0.75 + R() * 0.8);
    else if (R() < 0.12) put(R() < 0.7 ? 'broad' : 'palm', x, z, 0.8 + R() * 0.6);
  });
  scatter(6000, (x, z, h) => h < 150 && put('bush', x, z, 0.5 + R()));
  scatter(3500, (x, z, h, s, d, slope) => (slope > 0.3 || s > 0.9 || R() < 0.15) && put('rock', x, z, 0.4 + R() * R() * 3));
  scatter(900, (x, z, h, s, d, slope) => slope < 0.3 && h < 90 && put('log', x, z, 0.6 + R()));
  scatter(60000, (x, z, h, s, d) => d < T.hw + 150 && h < 60 && put('grass', x, z, 0.7 + R()));

  const o = new THREE.Object3D();
  for (const [key, types] of cells) {
    const [ix, iz] = key.split('_').map(Number), center = V(-E + (ix + 0.5) * 370, 0, -E + (iz + 0.5) * 370);
    const near = new THREE.Group(), farG = new THREE.Group(), lod = new THREE.LOD();
    for (const [type, list] of Object.entries(types)) {
      const [name, g0, g1] = SP[type];
      for (const [geo, parent] of [[g0, near], [g1, farG]]) {
        if (!geo) continue;
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach(([x, y, z, k, yaw], i) => { o.position.set(x - center.x, y, z - center.z); o.rotation.set(0, yaw, 0); o.scale.setScalar(k); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
        im.computeBoundingSphere();
        add(parent, im, name);
      }
    }
    lod.position.copy(center); lod.addLevel(near, 0); lod.addLevel(farG, 620);
    groups.vegetation.add(lod);
  }

  // bangunan dan landmark
  const sMat = detail(std({ vertexColors: true }), { weights: [0.3, 0, 0.3, 0.4], scale: 0.2, amount: 0.4 });
  const spot = (a, s) => { const r = L.coast(a) * s; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const place = (name, parts, x, z, yaw = 0, y = L.height(x, z)) => { const m = add(groups.structures, new THREE.Mesh(merge(parts), sMat), name); m.position.set(x, Math.max(y, -0.5), z); m.rotation.y = yaw; return m; };
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const roof = (w, h, d, y) => {
    const s = new THREE.Shape().moveTo(-w / 2, 0).lineTo(0, h).lineTo(w / 2, 0);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, -d / 2);
  };
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 24);
  const light = spot(2.0, 0.93);
  place('Mercusuar', [[lathe([[9, 0], [7, 4], [5, 30], [4.4, 44]]), 0xe9e4da], [cyl(7, 7, 1.5, 0, 45, 0, 24), 0x39434f], [cyl(3.5, 3.5, 6, 0, 49, 0, 12), 0xffe7a0], [new THREE.ConeGeometry(5, 5, 24).translate(0, 54.5, 0), 0xa83a2e]], ...light);
  for (let i = 0; i < 9; i++) {
    const [x, z] = spot(5.9 + i * 0.028, 0.9 - (i % 2) * 0.035), posts = [-6, -2, 2, 6].map(px => [cyl(0.25, 0.25, 4.6, px, 2.3, 7), 0xd8ccb4]);
    place('Rumah pesisir', [[box(13, 7, 10, 0, 3.5, 0), [0xe6d9bf, 0xc9d6d3, 0xd9b49a][i % 3]], [roof(15, 4.5, 12, 7), 0x8c4a37], [box(14, 0.5, 3.5, 0, 4.8, 6.5), 0x6e4a33], [box(2.4, 4, 0.3, 0, 2, 5.1), 0x4c3426], [box(2.6, 2, 0.3, -4, 3.5, 5.1), 0x26404f], [box(2.6, 2, 0.3, 4, 3.5, 5.1), 0x26404f], ...posts], x, z, Math.atan2(-x, -z) + Math.PI);
  }
  const pa = 5.95, [px, pz] = spot(pa, 1.0);
  place('Dermaga', [[box(9, 0.8, 90, 0, 2, 35), 0x7a5a3c], ...[...Array(18)].map((_, i) => [cyl(0.5, 0.6, 14, i % 2 ? 4 : -4, -4, Math.floor(i / 2) * 9), 0x4e3928])], px, pz, Math.PI / 2 - pa, 0);
  const [vx, vz] = [Math.cos(3.9) * 760, Math.sin(3.9) * 760];
  place('Dek pandang', [[cyl(14, 14, 1.2, 0, 8, 0, 24), 0x8a6a48], ...[...Array(10)].map((_, i) => [cyl(0.6, 0.6, 22, Math.cos(i * 0.628) * 12, -2, Math.sin(i * 0.628) * 12), 0x574030]), [new THREE.TorusGeometry(13.6, 0.3, 6, 40).rotateX(Math.PI / 2).translate(0, 11, 0), 0x574030]], vx, vz);
  const [ax, az] = spot(4.3, 0.985);
  place('Lengkung batu alami', [[new THREE.TorusGeometry(34, 11, 12, 32, Math.PI), 0x77716a], [blob(17, -34, 0, 0, 1.3, 2), 0x6c675f], [blob(15, 34, 0, 0, 1.2, 2), 0x6c675f]], ax, az, -4.3, -3);
  for (let i = 0; i < 46; i++) {
    const [x, z] = spot(R() * 6.283, 1.015 + R() * 0.05), r = 5 + R() * 14;
    place('Karang laut', [[blob(r, 0, 0, 0, 0.8 + R() * 1.4, 2), 0x6f6a63]], x, z, R() * 6, -1.5);
  }

  const v = (p, t) => ({ pos: V(...p), target: V(...t) });
  const g0 = T.pts[0], tg = T.tan[0];
  const views = {
    overview: v([0, 2100, 2500], [0, 0, 0]),
    ground: v([g0[0] - tg[0] * 45, 14, g0[1] - tg[1] * 45], [g0[0] + tg[0] * 40, 3, g0[1] + tg[1] * 40]),
    coast: v([...[light[0] * 1.3], 130, light[1] * 1.3], [light[0], 20, light[1]]),
    forest: v([vx * 0.65, 130, vz * 0.65], [vx, 30, vz]),
    mountain: v([-150, 340, -120], [Math.cos(3.9) * 940, 180, Math.sin(3.9) * 940])
  };
  return { groups, layout: L, views };
}
