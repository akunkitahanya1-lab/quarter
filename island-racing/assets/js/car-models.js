import * as THREE from 'https://esm.sh/three@0.180.0';
import { makeBlobShadowTex } from './pixel-art.js';
import { getCarById } from './cars.js';
import { decorate } from './car-detail.js';

// L panjang, W lebar, r jari-jari roda, top profil bodi [posisi -1..1, tinggi], cab [belakang, atap belakang, atap depan, depan, tinggi]
const SPECS = {
  coupe: { L: 6.9, W: 4.1, r: 0.66, ww: 0.7, top: [[-1, 0.9], [-0.75, 1.08], [-0.3, 1.04], [0.35, 1], [1, 0.55]], cab: [-0.62, -0.22, 0.08, 0.4, 0.9], spoiler: 'lip', spokes: 5, rim: 0xc8ced8, eng: [0.58, 4], pipes: 2 },
  rally: { L: 6.6, W: 4.3, r: 0.72, ww: 0.78, top: [[-1, 1.18], [-0.6, 1.22], [0.3, 1.16], [0.75, 1.04], [1, 0.8]], cab: [-0.76, -0.56, 0.04, 0.36, 1.12], spoiler: 'wing', spokes: 6, rim: 0xc9a23c, eng: [0.6, 4], pipes: 1, scoop: true },
  supersport: { L: 7.2, W: 4.5, r: 0.68, ww: 0.85, top: [[-1, 1.02], [-0.7, 1.14], [-0.2, 0.94], [0.35, 0.84], [1, 0.3]], cab: [-0.6, -0.2, 0.02, 0.42, 0.76], spoiler: 'wing', spokes: 10, rim: 0x3a3f4a, eng: [0.52, 6], pipes: 2 },
  compact: { L: 5.9, W: 3.9, r: 0.62, ww: 0.62, top: [[-1, 1.16], [-0.5, 1.12], [0.4, 1.06], [0.8, 0.92], [1, 0.62]], cab: [-0.82, -0.58, 0.1, 0.46, 1.06], spoiler: 'lip', spokes: 4, rim: 0xe6e8ee, eng: [0.6, 4], pipes: 1 },
  hatchback: { L: 6.1, W: 4, r: 0.64, ww: 0.64, top: [[-1, 1.22], [-0.4, 1.12], [0.45, 1.02], [0.85, 0.84], [1, 0.56]], cab: [-0.96, -0.86, 0.02, 0.42, 1.2], spoiler: 'roof', spokes: 7, rim: 0xb9c2cc, eng: [0.6, 4], pipes: 1 },
  muscle: { L: 7.5, W: 4.4, r: 0.72, ww: 0.95, top: [[-1, 1.12], [-0.8, 1.22], [-0.4, 1.12], [0.6, 1.16], [1, 0.95]], cab: [-0.6, -0.36, -0.08, 0.12, 0.86], spoiler: 'duck', spokes: 5, rim: 0x8d929c, eng: [0.55, 8], pipes: 2, blower: true },
  supercar: { L: 7.3, W: 4.65, r: 0.67, ww: 0.92, top: [[-1, 1.04], [-0.6, 1.14], [-0.1, 0.96], [0.35, 0.74], [1, 0.22]], cab: [-0.52, -0.1, 0.1, 0.54, 0.72], spoiler: 'gt', spokes: 9, rim: 0x23262e, eng: [-0.45, 10], pipes: 4 },
  suv: { L: 7.1, W: 4.6, r: 0.86, ww: 0.95, top: [[-1, 1.52], [-0.5, 1.54], [0.4, 1.5], [0.62, 1.38], [1, 1.15]], cab: [-0.97, -0.92, 0.18, 0.4, 1.35], spoiler: 'none', spokes: 6, rim: 0xaeb4be, eng: [0.62, 6], pipes: 1, rails: true }
};

const MATS = new Map();
function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!MATS.has(key)) MATS.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0.4, ...o }));
  return MATS.get(key);
}
// gabungkan bagian per material menjadi satu mesh
function bake(parent, list) {
  const by = new Map();
  for (const [g, m] of list) (by.get(m) || by.set(m, []).get(m)).push(g.index ? g.toNonIndexed() : g);
  for (const [m, gs] of by) {
    const P = [], N = [];
    for (const g of gs) {
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    parent.add(new THREE.Mesh(out, m));
  }
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const tube = (r, len, x, y, z, axis = 'z', seg = 10) => {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
};
// profil samping (z, y) diekstrusi selebar mobil, lalu diruncingkan
function loft(pts, width, squeeze, bevel = 0.14) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 16 });
  g.rotateY(-Math.PI / 2).translate(width / 2 - bevel, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * squeeze(p.getY(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

export function buildCarModel(carOrId, colorOverride = null) {
  const car = typeof carOrId === 'string' ? getCarById(carOrId) : (carOrId || getCarById('sunray-gt'));
  const k = SPECS[car.body_style] || SPECS.coupe, { L, W, r, ww } = k, H = L / 2;
  const floor = 0.28 + r * 0.75, wz = H * 0.66, arch = r * 1.18, wy = 0.28 + r;
  const paint = mat(new THREE.Color(colorOverride ?? car.color ?? '#ff6b4a').getHex(), { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 });
  const dark = mat(0x14171d, { roughness: 0.93, metalness: 0 }), chrome = mat(0xd5dbe4, { roughness: 0.2, metalness: 0.9 });
  const iron = mat(0x6d737d, { metalness: 0.85, roughness: 0.55 }), red = mat(0xc8231c, { metalness: 0.15, roughness: 0.35, clearcoat: 0.6 }), leather = mat(0x2b2a30, { roughness: 0.9, metalness: 0 });
  const glass = mat(0x8fc3e0, { roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false });
  const lamp = mat(0xfff3c4, { emissive: 0xfff0b0, emissiveIntensity: 0.9 }), tail = mat(0xb01515, { emissive: 0xff2020, emissiveIntensity: 0.7 });

  const height = f => {
    let i = 1;
    while (i < k.top.length - 1 && f > k.top[i][0]) i++;
    const [a, b] = [k.top[i - 1], k.top[i]];
    const h = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0])));
    return Math.max(h, arch + 0.12 - 9 * (Math.abs(f) - 0.66) ** 2);
  };
  const deck = f => floor + height(f);
  const taper = z => 1 - 0.15 * Math.abs(z / H) ** 4;
  const half = z => (W / 2) * taper(z);

  // bodi dengan lengkung roda
  const side = [[-H, floor]];
  for (const c of [-wz, wz]) for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); side.push([c + Math.cos(a) * arch, floor + Math.sin(a) * arch]); }
  side.push([H, floor]);
  for (let i = 0; i <= 36; i++) { const f = 1 - i / 18; side.push([f * H, deck(f)]); }
  const shell = [[loft(side, W, (y, z) => taper(z)), paint]];
  const [c0, c1, c2, c3, ch] = k.cab, belt = Math.min(deck(c0), deck(c3)) - 0.1, roof = Math.max(deck(c1), deck(c2)) - 0.05 + ch;
  const cw = W * 0.82, tumble = y => 1 - 0.2 * Math.min(1, Math.max(0, (y - belt) / (roof - belt)));
  const cab = [[c0 * H, deck(c0) - 0.06], [c1 * H, roof], [c2 * H, roof], [c3 * H, deck(c3) - 0.06]];
  const glazing = [[loft(cab, cw, y => tumble(y), 0.06), glass]];
  shell.push([box(cw * 0.81, 0.12, (c2 - c1) * H + 0.1, 0, roof + 0.02, (c1 + c2) * H / 2), paint]);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[cab[0], cab[1]], [cab[2], cab[3]]]) {
      const dz = b[0] - a[0], dy = b[1] - a[1], x = s * (cw / 2) * (tumble(a[1]) + tumble(b[1])) / 2;
      shell.push([box(0.14, 0.14, Math.hypot(dz, dy), 0, 0, 0, -Math.atan2(dy, dz)).rotateZ(0).translate(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2), paint]);
    }
    const x = s * half(0);
    shell.push([box(0.14, 0.16, wz * 2 - arch * 2, x, floor + 0.1, 0), dark]);
    for (const f of [c3 - 0.04, c0 + 0.2]) shell.push([box(0.04, height(f) - 0.25, 0.04, x + s * 0.005, floor + height(f) / 2, f * H), dark]);
    shell.push([box(0.06, 0.07, 0.34, x + s * 0.02, deck(0) - 0.25, -0.2), chrome]);
    shell.push([box(0.45, 0.08, 0.14, s * (half(c3 * H) + 0.18), deck(c3) + 0.12, c3 * H - 0.2), dark]);
    shell.push([box(0.24, 0.3, 0.45, s * (half(c3 * H) + 0.45), deck(c3) + 0.2, c3 * H - 0.2), paint]);
    shell.push([box(0.8, 0.2, 0.1, s * half(H) * 0.66, deck(1) - 0.18, H + 0.01), lamp]);
    shell.push([box(0.9, 0.18, 0.1, s * half(H) * 0.64, deck(-1) - 0.24, -H - 0.01), tail]);
    shell.push([box(0.5, 0.26, 0.1, s * half(H) * 0.64, floor + 0.2, H + 0.02), dark]);
  }
  for (let i = 0; i < 3; i++) shell.push([box(W * 0.3, 0.07, 0.08, 0, floor + 0.14 + i * 0.13, H + 0.03), i === 1 ? chrome : dark]);
  shell.push([box(W * 0.82, 0.12, 0.45, 0, floor - 0.02, H - 0.08), dark], [box(W * 0.8, 0.2, 0.35, 0, floor + 0.04, -H + 0.05), dark]);
  for (let i = 0; i < k.pipes; i++) {
    const x = k.pipes === 1 ? W * 0.27 : (i < k.pipes / 2 ? -1 : 1) * (W * 0.24 + (i % 2) * 0.34 * (k.pipes > 2));
    shell.push([tube(0.13, 0.3, x, floor + 0.08, -H - 0.1), chrome], [tube(0.08, 0.32, x, floor + 0.08, -H - 0.11), dark]);
  }
  const wing = (y, z, span, legs) => {
    shell.push([box(span, 0.1, 0.6, 0, y, z, 0.1), paint]);
    for (const s of [-1, 1]) shell.push([box(0.1, legs, 0.18, s * span * 0.32, y - legs / 2, z), dark], [box(0.08, 0.34, 0.66, s * span / 2, y, z), dark]);
  };
  if (k.spoiler === 'wing') wing(deck(-0.9) + 0.55, -H * 0.9, W * 0.86, 0.55);
  if (k.spoiler === 'gt') wing(deck(-0.9) + 0.8, -H * 0.92, W * 0.98, 0.8);
  if (k.spoiler === 'lip' || k.spoiler === 'duck') shell.push([box(W * 0.74, 0.1, 0.35, 0, deck(-1) + (k.spoiler === 'duck' ? 0.14 : 0.04), -H + 0.2, k.spoiler === 'duck' ? 0.45 : 0.15), paint]);
  if (k.spoiler === 'roof') shell.push([box(cw * 0.8, 0.1, 0.5, 0, roof + 0.02, c1 * H - 0.2, -0.15), dark]);
  if (k.scoop) shell.push([box(0.8, 0.22, 0.7, 0, roof + 0.18, (c1 + c2) * H / 2), dark]);
  if (k.blower) shell.push([box(1, 0.36, 1, 0, deck(0.55) + 0.14, H * 0.55), chrome], [box(0.8, 0.22, 0.5, 0, deck(0.55) + 0.42, H * 0.57), dark]);
  if (k.rails) {
    for (const s of [-1, 1]) shell.push([tube(0.07, (c2 - c1) * H, s * cw * 0.32, roof + 0.22, (c1 + c2) * H / 2), dark]);
    shell.push([tube(r * 0.85, 0.42, 0, floor + 1, -H - 0.28, 'z', 24), dark], [tube(r * 0.45, 0.46, 0, floor + 1, -H - 0.29), chrome]);
  }

  // interior
  const inside = [[box(cw * 0.86, 0.22, 0.45, 0, belt + 0.14, c3 * H - 0.55), dark], [new THREE.TorusGeometry(0.3, 0.05, 8, 24).rotateX(-0.35).translate(-cw * 0.22, belt + 0.34, c3 * H - 0.9), dark], [box(0.34, 0.1, 0.1, cw * 0.05, belt + 0.3, c3 * H - 0.72), lamp]];
  for (const s of [-1, 1]) inside.push([box(0.7, ch * 0.7, 0.2, s * cw * 0.22, belt + ch * 0.28, (c1 + c2) * H / 2 - 0.45, -0.15), leather], [box(0.38, 0.24, 0.18, s * cw * 0.22, belt + ch * 0.68, (c1 + c2) * H / 2 - 0.52), leather], [box(0.74, 0.14, 0.7, s * cw * 0.22, belt, (c1 + c2) * H / 2 - 0.1), leather]);

  // mekanis: terlihat saat bodi ditransparankan di preview
  const [ez, cyl] = k.eng, z0 = ez * H, ey = floor + 0.3, per = cyl > 4 ? cyl / 2 : cyl, len = per * 0.26 + 0.2;
  const mech = [[box(0.8, 0.45, len, 0, ey, z0), iron], [box(1.9, 0.8, 0.14, 0, floor + 0.45, H - 0.3), dark], [tube(0.34, 0.1, 0, floor + 0.45, H - 0.45), chrome]];
  for (const s of cyl > 4 ? [-1, 1] : [0]) {
    mech.push([box(0.34, 0.24, len, s * 0.3, ey + 0.32, z0), red]);
    for (let i = 0; i < per; i++) mech.push([tube(0.07, 0.4, s * 0.16, ey + 0.55, z0 - len / 2 + 0.25 + i * 0.26, 'y'), chrome]);
  }
  mech.push([tube(0.09, H - 0.45 - z0, 0.5, ey + 0.25, (H - 0.45 + z0) / 2), dark], [tube(0.09, z0 + H - 0.2, 0.45, floor, (z0 - H + 0.2) / 2), iron], [tube(0.2, 1, 0.45, floor, -H * 0.8), chrome], [tube(0.08, wz * 2, 0, wy - 0.15, 0), iron], [box(0.5, 0.4, 0.8, 0, ey - 0.1, z0 - len / 2 - 0.45), dark]);
  for (const z of [-wz, wz]) {
    mech.push([tube(0.07, W - ww * 2, 0, wy, z, 'x'), iron]);
    for (const s of [-1, 1]) {
      mech.push([box(0.6, 0.08, 0.16, s * (W / 2 - ww - 0.25), wy - 0.2, z), dark]);
      for (let i = 0; i < 6; i++) mech.push([new THREE.TorusGeometry(0.16, 0.035, 6, 14).rotateX(Math.PI / 2).translate(s * (W / 2 - ww - 0.2), wy + i * 0.1, z), red]);
    }
  }

  const g = new THREE.Group(), body = new THREE.Group(), skin = new THREE.Group(), works = new THREE.Group();
  bake(skin, shell); bake(body, glazing); bake(body, inside); bake(works, mech);
  works.visible = false;
  body.add(skin, works); g.add(body);

  // roda: ban membulat, velg, cakram berputar; kaliper diam
  const t = ww / 2;
  const tire = new THREE.LatheGeometry([[r * 0.66, -t], [r * 0.9, -t], [r, -t * 0.7], [r, t * 0.7], [r * 0.9, t], [r * 0.66, t]].map(p => new THREE.Vector2(...p)), 32).rotateZ(Math.PI / 2);
  const rim = mat(k.rim, { roughness: 0.22, metalness: 0.9 });
  const wheels = [], frontPivots = [];
  for (const z of [wz, -wz]) for (const s of [-1, 1]) {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    pivot.position.set(s * (W / 2 - t + 0.04), wy, z);
    const parts = [[tire.clone(), dark], [new THREE.TorusGeometry(r * 0.63, r * 0.05, 8, 32).rotateY(Math.PI / 2).translate(s * t * 0.9, 0, 0), rim], [tube(r * 0.5, 0.08, s * t * 0.3, 0, 0, 'x', 28), iron], [tube(r * 0.16, 0.14, s * t * 0.9, 0, 0, 'x'), rim]];
    for (let i = 0; i < k.spokes; i++) parts.push([box(0.07, r * 0.56, r * (k.spokes > 7 ? 0.07 : 0.15), 0, r * 0.34, 0).rotateX(i * Math.PI * 2 / k.spokes).translate(s * t * 0.82, 0, 0), rim]);
    bake(spin, parts);
    const caliper = [[box(0.2, r * 0.26, r * 0.5, s * t * 0.45, r * 0.38, -r * 0.1), red]];
    bake(pivot, caliper);
    pivot.add(spin); g.add(pivot);
    wheels.push(spin);
    if (z > 0) frontPivots.push(pivot);
  }

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.45, L * 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: makeBlobShadowTex(), transparent: true, depthWrite: false }));
  shadow.position.y = 0.31;
  shadow.userData.blob = 'car';
  g.add(shadow);
  Object.assign(g.userData, { carId: car.id, bodyStyle: car.body_style, wheels, frontPivots, radius: r, body, skin, works });
  decorate(g, { car, W, H, floor, deck, roof, cab: k.cab, cw, paint, bake });
  return g;
}
