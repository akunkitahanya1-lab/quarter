import * as THREE from 'https://esm.sh/three@0.180.0';
import { chase } from './chasecam.js';
import { makeWater } from './water.js';
import { detail, ROAD_WEIGHTS } from './materials.js';

import { IslandScene } from './scene.js';
import {
  toonMat,
  makeRoadTex,
  makeGrassTex,
  makeSandTex,
  makeOceanTex,
  makeBarkTex,
  makeLeafTex,
  makeRockTex,
  makeBlobShadowTex,
  makeCheckerTex,
  makeArchBannerTex
} from './pixel-art.js';
import { buildWorld } from './world.js';
import { roadY, groundY, slopeAt, stepVertical } from './road.js';
import { locate } from './solo-core.js';

const THEMES = {
  coast: {
    sky: 0x62beff, fog: [0x9ddbff, 150, 560],
    ground: '#f0d796', grass: '#3fae5a', sea: '#1fa6c8', road: '#3b4157',
    mount: '#5f9fd6', palms: 84, rocks: 12, volcano: false, sunColor: 0xfff2a8,
    sunPos: [-300, 190, -420], foam: 0xdffaff
  },
  volcano: {
    sky: 0xe88952, fog: [0xee9c68, 130, 500],
    ground: '#3a2f36', grass: '#59424a', sea: '#28718c', road: '#2c2f3d',
    mount: '#7a4e3c', palms: 20, rocks: 72, volcano: true, sunColor: 0xffd27a,
    sunPos: [-280, 125, -420], foam: 0xaadbe8
  },
  bay: {
    sky: 0x5ccdff, fog: [0x9ae4ff, 150, 560],
    ground: '#f5e2a6', grass: '#35b36b', sea: '#16c0b8', road: '#3b4157',
    mount: '#4f9a8a', palms: 132, rocks: 14, volcano: false, sunColor: 0xfff4be,
    sunPos: [-300, 200, -400], foam: 0xe4ffff
  },
  city: {
    sky: 0x060a18, fog: [0x091024, 95, 430],
    ground: '#1f2536', grass: '#293045', sea: '#071124', road: '#181c28',
    mount: '#11182c', palms: 0, rocks: 0, volcano: false, city: true, sunColor: 0xdbeafe,
    sunPos: [-280, 185, -420], foam: 0x22d3ee
  }
};

const rng = s => () => {
  s |= 0;
  s = (s + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const wrapA = a => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

export class SoloScene extends IslandScene {
  static next = null;

  constructor(canvas, track, themeKey) {
    SoloScene.next = { track, theme: THEMES[themeKey] || THEMES.coast, seed: track.N * 7 + themeKey.length };
    super(canvas);
    this.light.setSun(...SoloScene.sunPos);
    this.track = track;
    this.themeKey = themeKey;
    this.camFar = false;
    this.baseFov = 60;
    this.lookT = new THREE.Vector3();
    this.camReady = false;
    this.time = 0;
    this.camera.far = 9000;
    this.camera.near = 1;
    this.initParticles();
    this.resize();
  }

  resize() {
    if (this.disposed) return;
    super.resize();
  }

  getChaseParams() {
    const aspect = this.aspect || 1;
    const distMul = aspect < 1 ? 1 + (1 - aspect) * 0.2 : 1;
    const heightMul = aspect < 1 ? 1 + (1 - aspect) * 0.25 : 1;
    const baseD = this.camFar ? 20 : 13;
    const baseH = this.camFar ? 9 : 6;
    return {
      d: baseD * distMul,
      h: baseH * heightMul,
      fovBoost: this.getAspectFovBoost(aspect)
    };
  }

  ribbon(T, a, b, y, { colors = null, skip = null, color = 0xffffff, map = null, uvScale = 0.06, yb = null } = {}) {
    const pos = [], col = [], uvs = [], idx = [], N = T.N;
    let dist = 0;
    for (let i = 0; i <= N; i++) {
      const k = i % N, p = T.pts[k], t = T.tan[k], rx = t[1], rz = -t[0];
      if (i > 0) {
        const pk = (i - 1) % N;
        dist += Math.hypot(p[0] - T.pts[pk][0], p[1] - T.pts[pk][1]);
      }
      const grow = v => Math.abs(v) >= T.hw - 0.6 ? v + Math.sign(v) * (T.w[k] - T.hw) : v;
      const a2 = grow(a), b2 = grow(b), ya = T.y[k] + y, yb2 = yb === null ? ya : T.base[k] + yb;
      pos.push(p[0] + rx * a2, ya, p[1] + rz * a2, p[0] + rx * b2, yb2, p[1] + rz * b2);
      if (map) {
        const v = dist * uvScale;
        uvs.push(0, v, 1, v);
      }
      if (colors) {
        const c = colors(i);
        col.push(...c, ...c);
      }
    }
    for (let i = 0; i < N; i++) {
      if (T.gap[i] || T.gap[(i + 1) % N] || (skip && skip(i))) continue;
      const q = i * 2;
      idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (map) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return new THREE.Mesh(
      g,
      toonMat(color, {
        map: map || undefined,
        vertexColors: !!colors,
        side: THREE.DoubleSide
      })
    );
  }

  buildWorld() {
    const { track: T, theme: th, seed } = SoloScene.next;
    const S = this.scene, R = rng(seed);
    S.background = new THREE.Color(th.sky);
    SoloScene.sunPos = th.sunPos;
    S.fog = new THREE.Fog(th.fog[0], th.city ? 700 : 1200, th.city ? 5500 : 7500);

    // Animated 16-bit layered ocean
    this.oceanTex = makeOceanTex(th.sea, 192, 192);
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(14000, 14000),
      new THREE.MeshBasicMaterial({ map: this.oceanTex })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.6;
    S.add(sea);
    this.sea = sea;
    this.water = makeWater(sea, this.renderer, th.sea, 900);

    // Stage 01: terrain, pantai, vegetasi, landmark
    this.world = buildWorld(S, T, th, seed);
    this.foam = null;

    // Jalan 3D: warna per jenis permukaan, bahu, dinding ramp, ujung gap
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const cx = cv.getContext('2d');
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const wear = (x > 24 && x < 46) || (x > 82 && x < 104) ? 28 : 0, g = 205 + Math.floor(R() * 50) - wear;
      cx.fillStyle = `rgb(${g},${g},${g})`; cx.fillRect(x, y, 1, 1);
    }
    const grain = new THREE.CanvasTexture(cv);
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.anisotropy = 8;
    const TONE = { asphalt: 0x3a3e46, rough: 0x4a4a4c, dirt: 0x8a6342, gravel: 0x8e887e, rock: 0x6e6862, concrete: 0xaaa79f };
    const road = this.ribbon(T, -T.hw, T.hw, 0.22, { map: grain, uvScale: 0.055, colors: k => new THREE.Color(TONE[T.surf[k]]).toArray() });
    const sp = [];
    for (let i = 0; i <= T.N; i++) { const q = ROAD_WEIGHTS[T.surf[i % T.N]]; sp.push(...q, ...q); }
    road.geometry.setAttribute('splat', new THREE.Float32BufferAttribute(sp, 4));
    detail(road.material, { splat: true, scale: 0.16, amount: 0.55, rough: [0.82, 0.97, 0.75, 0.7] });
    S.add(road);
    for (const s of [-1, 1]) {
      const shoulder = this.ribbon(T, s * (T.hw + 1.7), s * (T.hw + 5.5), 0.2, { yb: -0.5, color: 0x8b7a5c });
      detail(shoulder.material, { scale: 0.18, amount: 0.8 });
      S.add(shoulder);
      S.add(this.ribbon(T, s * (T.hw + 1.7), s * (T.hw + 1.71), 0.22, { yb: -0.5, color: 0x77726a }));
      S.add(this.ribbon(T, s * (T.hw - 0.9), s * (T.hw - 0.6), 0.25, { color: 0xe8e6df }));
    }
    for (let k = 0; k < T.N; k++) {
      if (T.gap[k] === T.gap[(k + 1) % T.N]) continue;
      const e = T.gap[k] ? (k + 1) % T.N : k, h = T.y[e] - T.base[e] + 0.7;
      const cap = new THREE.Mesh(new THREE.BoxGeometry((T.w[e] + 1.7) * 2, h, 0.5), toonMat(0x8d8a83));
      cap.position.set(T.pts[e][0], T.y[e] + 0.2 - h / 2, T.pts[e][1]);
      cap.rotation.y = T.head[e];
      S.add(cap);
    }

    // Crisp red/cream racing curbs
    const cc = i => (Math.floor(i / 3) % 2 ? [1, 0.96, 0.84] : [0.98, 0.3, 0.22]);
    S.add(this.ribbon(T, -T.hw - 1.7, -T.hw, 0.28, { colors: cc }));
    S.add(this.ribbon(T, T.hw, T.hw + 1.7, 0.28, { colors: cc }));

    // Bold center dashed lane markings
    S.add(this.ribbon(T, -0.26, 0.26, 0.3, { color: 0xffe885, skip: i => Math.floor(i / 3) % 2 === 0 }));

    // Start / finish checkered line + retro striped gantry arch
    const p0 = T.pts[0], hd = T.head[0], tex = makeCheckerTex(16, 4);
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(T.hw * 2, 4.4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    line.position.set(p0[0], 0.34, p0[1]);
    line.rotation.y = hd;
    S.add(line);

    const arch = new THREE.Group();
    [-1, 1].forEach(s => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 13.5, 1.4), toonMat(0xffd23f));
      post.position.set(s * (T.hw + 2.3), 6.75, 0);
      arch.add(post);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 2.4), toonMat(0x1b1b2f));
      base.position.set(s * (T.hw + 2.3), 0.8, 0);
      arch.add(base);
    });
    const ban = new THREE.Mesh(
      new THREE.BoxGeometry(T.hw * 2 + 6, 3.0, 1.2),
      new THREE.MeshBasicMaterial({ map: makeArchBannerTex() })
    );
    ban.position.y = 13.2;
    arch.add(ban);
    arch.position.set(p0[0], 0, p0[1]);
    arch.rotation.y = hd;
    S.add(arch);

    // Starting grid boxes 1, 2, 3, 4 painted neatly behind the start/finish line
    const gridSlots = [
      { pos: 1, fOff: -2.2, lane: -3.8, accent: '#ffd23f' },
      { pos: 2, fOff: -3.9, lane:  3.8, accent: '#35d0f0' },
      { pos: 3, fOff: -5.8, lane: -3.8, accent: '#ffffff' },
      { pos: 4, fOff: -7.5, lane:  3.8, accent: '#ffffff' }
    ];
    const makeGridBoxTex = (num, accent) => {
      const cv = document.createElement('canvas');
      cv.width = 128; cv.height = 192;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, 128, 192);
      // Crisp U-shaped starting box (front stop line + side rails)
      ctx.fillStyle = accent;
      ctx.fillRect(10, 12, 108, 14);      // front stop bar
      ctx.fillRect(10, 12, 12, 120);      // left rail
      ctx.fillRect(106, 12, 12, 120);     // right rail
      // Inner subtle dark backing for contrast on any asphalt
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(22, 26, 84, 152);
      // Bold number label facing oncoming cars/camera
      ctx.save();
      ctx.translate(64, 118);
      ctx.fillStyle = '#070b18';
      ctx.font = 'bold 82px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 4, 4);
      ctx.fillStyle = accent;
      ctx.fillText(String(num), 0, 0);
      ctx.restore();
      const tx = new THREE.CanvasTexture(cv);
      tx.magFilter = THREE.NearestFilter;
      tx.minFilter = THREE.NearestFilter;
      return tx;
    };
    const Ngrid = T.N;
    gridSlots.forEach(sl => {
      const f = ((Ngrid + sl.fOff) % Ngrid + Ngrid) % Ngrid;
      const i = Math.floor(f), tFrac = f - i;
      const pa = T.pts[i % Ngrid], pb = T.pts[(i + 1) % Ngrid];
      const tn = T.tan[i % Ngrid];
      const gx = pa[0] + (pb[0] - pa[0]) * tFrac + tn[1] * sl.lane;
      const gz = pa[1] + (pb[1] - pa[1]) * tFrac - tn[0] * sl.lane;
      const gyaw = T.head[i % Ngrid];
      const box = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 8.2).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ map: makeGridBoxTex(sl.pos, sl.accent), transparent: true, depthWrite: false })
      );
      box.position.set(gx, 0.36, gz);
      box.rotation.y = gyaw + Math.PI;
      S.add(box);
    });


    const before = S.children.length;
    // Trackside beach umbrellas & corner warning markers (lively near-world detail)
    const umbColors = [0xff5a3c, 0xffd23f, 0x35d0f0, 0x4ddb7a];
    for (let i = 10; i < T.N; i += 24) {
      const p = T.pts[i], t = T.tan[i], side = (i / 24) % 2 ? 1 : -1;
      const ox = p[0] + t[1] * side * (T.hw + 5.5);
      const oz = p[1] - t[0] * side * (T.hw + 5.5);
      if (Math.hypot(ox, oz) > 570) continue;
      if (th.city) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), toonMat(0x28324a));
        pole.position.set(ox, 3.8, oz);
        S.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 0.35), toonMat(0x3a4663));
        arm.position.set(ox - t[1] * side * 1.1, 7.45, oz + t[0] * side * 1.1);
        arm.rotation.y = Math.atan2(t[0], t[1]) + Math.PI / 2;
        S.add(arm);
        const lampColor = (i / 24) % 2 ? 0x35d0f0 : 0xffd27a;
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.8), new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: lampColor }));
        lamp.position.set(ox - t[1] * side * 2.1, 7.25, oz + t[0] * side * 2.1);
        S.add(lamp);
      } else if (!th.volcano) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 0.4), toonMat(0xfff4d6));
        pole.position.set(ox, 2.6, oz);
        S.add(pole);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 6), toonMat(umbColors[i % umbColors.length]));
        cap.position.set(ox, 5.4, oz);
        S.add(cap);
      } else {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.2, 1.4), toonMat(0x2b2428));
        pillar.position.set(ox, 2.1, oz);
        S.add(pillar);
        const torch = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: 0xff6a1f }));
        torch.position.set(ox, 4.6, oz);
        S.add(torch);
      }
    }

    for (const c of S.children.slice(before)) c.position.y += roadY(T, locate(T, c.position.x, c.position.z).f);

    // Scenery helpers
    const free = (x, z, m) => {
      for (let i = 0; i < T.N; i += 2) {
        const dx = x - T.pts[i][0], dz = z - T.pts[i][1];
        if (dx * dx + dz * dz < m * m) return false;
      }
      return true;
    };
    const spots = (n, minD, maxD) => {
      const out = [];
      let tries = 0;
      while (out.length < n && tries++ < n * 30) {
        const i = Math.floor(R() * T.N), p = T.pts[i], t = T.tan[i];
        const o = (R() < 0.5 ? -1 : 1) * (T.hw + minD + R() * maxD);
        const x = p[0] + t[1] * o, z = p[1] - t[0] * o;
        if (Math.hypot(x, z) < 575 && free(x, z, T.hw + minD - 1)) out.push([x, z, R()]);
      }
      return out;
    };
    const dummy = new THREE.Object3D();
    const inst = (geo, m, list, fn) => {
      const im = new THREE.InstancedMesh(geo, m, list.length);
      list.forEach((s, i) => {
        fn(dummy, s);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      S.add(im);
      return im;
    };

    // Guardrail di batas lintasan (sejajar batas fisika)
    const rails = [];
    for (let i = 0; i < T.N; i += 2) [-1, 1].forEach(sd => {
      const o = sd * (T.w[i] + 8), x = T.pts[i][0] + T.tan[i][1] * o, z = T.pts[i][1] - T.tan[i][0] * o;
      if (free(x, z, T.hw + 7)) rails.push([x, z, T.head[i], T.y[i]]);
    });
    const barriers = [];
    for (let i = 0; i < T.N; i += 2) {
      if (th.city || T.curv[i] < 0.018) continue;
      const turn = Math.sign(Math.sin(T.head[(i + 3) % T.N] - T.head[(i + T.N - 3) % T.N])), o = turn * (T.w[i] + 7.3);
      const x = T.pts[i][0] + T.tan[i][1] * o, z = T.pts[i][1] - T.tan[i][0] * o;
      if (free(x, z, T.hw + 5)) barriers.push([x, z, T.head[i], T.y[i]]);
    }
    if (barriers.length) inst(new THREE.BoxGeometry(0.9, 1.2, 5.6).translate(0, 0.6, 0), toonMat(0xc9c5bc), barriers, (d, s) => { d.position.set(s[0], s[3], s[1]); d.rotation.set(0, s[2], 0); });
    inst(new THREE.BoxGeometry(0.3, 0.55, 4.8).translate(0, 0.9, 0), toonMat(0xd8dee6, { metalness: 0.7, roughness: 0.35 }), rails, (d, s) => {
      d.position.set(s[0], s[3], s[1]); d.rotation.set(0, s[2], 0); d.scale.setScalar(1);
    });

    // Goy City: Dark night skyscrapers (gedung) & neon shops (toko-toko)
    if (th.city) {
      const makeBuildingTex = (baseHex, winA, winB) => {
        const cv = document.createElement('canvas');
        cv.width = 64; cv.height = 128;
        const ctx = cv.getContext('2d');
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 64, 128);
        for (let wy = 8; wy < 120; wy += 12) {
          for (let wx = 6; wx < 58; wx += 10) {
            const lit = R();
            if (lit > 0.38) {
              ctx.fillStyle = lit > 0.72 ? winA : winB;
              ctx.fillRect(wx, wy, 6, 7);
            } else {
              ctx.fillStyle = '#0d1324';
              ctx.fillRect(wx, wy, 6, 7);
            }
          }
        }
        const tx = new THREE.CanvasTexture(cv);
        tx.magFilter = THREE.NearestFilter;
        tx.minFilter = THREE.NearestFilter;
        return tx;
      };
      const bMats = [
        toonMat(0xffffff, { map: makeBuildingTex('#13192b', '#ffe27a', '#35d0f0') }),
        toonMat(0xffffff, { map: makeBuildingTex('#1a1f36', '#ffd27a', '#ff5ea8') }),
        toonMat(0xffffff, { map: makeBuildingTex('#111827', '#7dd3fc', '#ffe27a') }),
        toonMat(0xffffff, { map: makeBuildingTex('#1e2238', '#f472b6', '#67e8f9') })
      ];
      const awningColors = [0xff4757, 0x35d0f0, 0xffd23f, 0x4ddb7a, 0xc084fc];
      const shopSignColors = [0x00f5ff, 0xff5ea8, 0xffd23f, 0x67e8f9];

      // Skyscrapers / Gedung around track
      const towers = spots(58, 12, 85);
      towers.forEach((s, idx) => {
        const w = 11 + (s[2] * 10);
        const d = 11 + (((idx * 37) % 10) * 1.1);
        const h = 24 + s[2] * 56;
        const m = bMats[idx % bMats.length];
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(s[0], h / 2, s[1]);
        b.rotation.y = Math.floor(s[2] * 4) * (Math.PI / 2);
        S.add(b);
        // Glowing roof trim
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.4, 0.7, d + 0.4),
          new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: shopSignColors[idx % shopSignColors.length] })
        );
        rim.position.set(s[0], h + 0.25, s[1]);
        rim.rotation.y = b.rotation.y;
        S.add(rim);
      });

      // Trackside shops (toko-toko) right next to the road!
      for (let i = 16; i < T.N; i += 18) {
        const p = T.pts[i], t = T.tan[i];
        const side = ((i / 18) % 2 === 0) ? 1 : -1;
        const ox = p[0] + t[1] * side * (T.hw + 12.5);
        const oz = p[1] - t[0] * side * (T.hw + 12.5);
        if (Math.hypot(ox, oz) > 315) continue;
        const yaw = Math.atan2(t[0], t[1]);
        const shop = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(10, 7.5, 7.5),
          toonMat(0x1b2238)
        );
        body.position.y = 3.75;
        shop.add(body);
        // Bright glass storefront window
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(8.2, 3.0),
          new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: i % 36 === 0 ? 0xffe27a : 0x7dd3fc })
        );
        win.position.set(0, 2.5, side > 0 ? -3.8 : 3.8);
        win.rotation.y = side > 0 ? Math.PI : 0;
        shop.add(win);
        // Colored shop awning
        const awn = new THREE.Mesh(
          new THREE.BoxGeometry(9.6, 0.7, 2.2),
          toonMat(awningColors[i % awningColors.length])
        );
        awn.position.set(0, 4.4, side > 0 ? -4.4 : 4.4);
        shop.add(awn);
        // Glowing neon shop signboard
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(7.6, 1.3, 0.4),
          new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: shopSignColors[(i / 18) % shopSignColors.length | 0] })
        );
        sign.position.set(0, 6.4, side > 0 ? -3.9 : 3.9);
        shop.add(sign);
        shop.position.set(ox, 0, oz);
        shop.rotation.y = yaw + Math.PI / 2;
        S.add(shop);
      }
    }

    // Volcano centerpiece for Volcano Run
    this.volcanoPeak = null;
    if (th.volcano) {
      let cx = 0, cz = 0;
      T.pts.forEach(p => { cx += p[0]; cz += p[1]; });
      cx /= T.N;
      cz /= T.N;
      const v = new THREE.Mesh(new THREE.ConeGeometry(54, 96, 10), toonMat(0xffffff, { map: makeRockTex('#6b4a3a') }));
      v.position.set(cx, 47, cz);
      S.add(v);
      const lava = new THREE.Mesh(new THREE.CylinderGeometry(12, 16, 3.5, 10), new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: 0xff5a1f }));
      lava.position.set(cx, 95, cz);
      S.add(lava);
      const lavaCore = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 4, 8), new THREE.MeshBasicMaterial({ userData: { bloom: true }, color: 0xffd23f }));
      lavaCore.position.set(cx, 95.4, cz);
      S.add(lavaCore);
      this.lava = lava;
      this.volcanoPeak = { x: cx, y: 98, z: cz };
    }

    // Pixelated retro sun disc with stepped halo rings
    const sun = new THREE.Group();
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: th.sunColor, fog: false })));
    sun.add(new THREE.Mesh(new THREE.SphereGeometry(85, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, fog: false })));
    sun.position.set(...th.sunPos).multiplyScalar(6);
    S.add(sun);

    this.clouds = [];
  }

  /* ---------- Retro 16-bit pooled cube particle system ---------- */
  initParticles() {
    this.particles = [];
    this.pGeo = new THREE.BoxGeometry(1, 1, 1);
    const poolSize = 72;
    for (let i = 0; i < poolSize; i++) {
      const m = new THREE.Mesh(this.pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
      m.visible = false;
      this.scene.add(m);
      this.particles.push({ m, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, s0: 0.5, g: 0 });
    }
    this.pIdx = 0;
    this.pAcc = 0;
    this.smokeAcc = 0;
  }

  spawnParticle(x, y, z, vx, vy, vz, color, size, life, gravity = 0) {
    if (!this.particles) return;
    const p = this.particles[this.pIdx];
    this.pIdx = (this.pIdx + 1) % this.particles.length;
    p.m.position.set(x, y, z);
    p.m.material.color.setHex(color);
    p.m.material.opacity = 0.92;
    p.m.scale.setScalar(size);
    p.m.visible = true;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.s0 = size;
    p.life = life; p.maxLife = life;
    p.g = gravity;
  }

  spawnBump(x, y, z) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 8 + Math.random() * 14;
      this.spawnParticle(
        x, y + 1.5, z,
        Math.cos(a) * spd, 4 + Math.random() * 8, Math.sin(a) * spd,
        i % 2 ? 0xffd23f : 0xff5a3c,
        0.7 + Math.random() * 0.5,
        0.35 + Math.random() * 0.2,
        24
      );
    }
  }

  updateParticles(p, dt) {
    if (!this.particles) return;
    // Emit wheel dust / drift smoke / nitro sparks
    const sp = Math.hypot(p.vx || 0, p.vz || 0);
    this.pAcc += dt;
    if (this.pAcc > 0.045) {
      this.pAcc = 0;
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
      const rx = fz, rz = -fx;
      if (p.drifting) {
        for (const s of [-1.9, 1.9]) {
          this.spawnParticle(
            p.x - fx * 2.4 + rx * s, 0.55, p.z - fz * 2.4 + rz * s,
            (Math.random() - 0.5) * 3, 2.2 + Math.random() * 2, (Math.random() - 0.5) * 3,
            Math.random() > 0.3 ? 0xf5f7ff : 0xd0e2ff, 0.9, 0.45, -1
          );
        }
      } else if (p.offroad && sp > 3.5) {
        const surfCols = { grass: 0x4fd16a, sand: 0xf0cf82, dirt: 0xa87046, gravel: 0xc0c6d0 };
        const ws = p.wheelSurfaces || ['asphalt','asphalt','asphalt','asphalt'];
        ws.forEach((sid, k) => {
          if (sid === 'asphalt' || Math.random() > 0.65) return;
          const fOff = k < 2 ? 1.85 : -1.95;
          const rOff = k % 2 === 0 ? -1.15 : 1.15;
          const dustCol = surfCols[sid] || 0xe3c782;
          const sz = sid === 'gravel' ? 0.55 : (sid === 'sand' ? 0.95 : 0.78);
          this.spawnParticle(
            p.x + fx * fOff + rx * rOff + (Math.random() - 0.5) * 0.4, 0.45,
            p.z + fz * fOff + rz * rOff + (Math.random() - 0.5) * 0.4,
            (Math.random() - 0.5) * 4 - fx * 2, 1.8 + Math.random() * 2.4, (Math.random() - 0.5) * 4 - fz * 2,
            dustCol, sz, sid === 'sand' ? 0.55 : 0.38, sid === 'gravel' ? 8 : 2
          );
        });
      } else if (sp > 20) {
        const s = Math.random() < 0.5 ? -1.8 : 1.8;
        this.spawnParticle(
          p.x - fx * 2.6 + rx * s, 0.4, p.z - fz * 2.6 + rz * s,
          (Math.random() - 0.5) * 1.5, 1.1, (Math.random() - 0.5) * 1.5,
          0xcfd8e3, 0.55, 0.28, 0
        );
      }
      if (p.nitroOn) {
        for (const s of [-1.05, 1.05]) {
          this.spawnParticle(
            p.x - fx * 3.8 + rx * s, 1.0, p.z - fz * 3.8 + rz * s,
            -fx * 8 + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 1.5, -fz * 8 + (Math.random() - 0.5) * 2,
            Math.random() > 0.4 ? 0x7ff3ff : 0xffd23f, 0.68, 0.22, 0
          );
        }
      }
    }

    // Volcano smoke plumes
    if (this.volcanoPeak) {
      this.smokeAcc += dt;
      if (this.smokeAcc > 0.28) {
        this.smokeAcc = 0;
        const pk = this.volcanoPeak;
        this.spawnParticle(
          pk.x + (Math.random() - 0.5) * 10, pk.y, pk.z + (Math.random() - 0.5) * 10,
          3 + Math.random() * 3, 8 + Math.random() * 5, (Math.random() - 0.5) * 3,
          Math.random() > 0.4 ? 0x625d69 : 0x8a828f, 6 + Math.random() * 4, 3.8, -0.5
        );
      }
    }

    for (const pt of this.particles) {
      if (pt.life <= 0) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.m.visible = false;
        continue;
      }
      pt.vy -= pt.g * dt;
      pt.m.position.x += pt.vx * dt;
      pt.m.position.y += pt.vy * dt;
      pt.m.position.z += pt.vz * dt;
      const ratio = pt.life / pt.maxLife;
      pt.m.scale.setScalar(pt.s0 * (0.4 + ratio * 0.8));
      pt.m.material.opacity = ratio;
    }
  }

  // Cars: reuse upgraded IslandScene.makeCar, sit wheels on the road surface
  placeCar(id, x, z, yaw, color, roll = 0, carOrId = null) {
    let c = this.cars.get(id);
    if (!c) {
      c = this.makeCar(color, carOrId);
      this.cars.set(id, c);
      if (id === 'player') {
        const fg = new THREE.Group();
        const outer = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 3.6), new THREE.MeshBasicMaterial({ color: 0x35d0f0 }));
        const inner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 2.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        inner.position.z = 0.5;
        fg.add(outer, inner);
        fg.position.set(0, 1.15, -5.2);
        fg.visible = false;
        c.add(fg);
        c.userData.flame = fg;
      }
    }
    const T = this.track, v = c.userData, now = performance.now();
    const L = locate(T, x, z, v.hint ?? -1), dt = Math.min(0.05, (now - (v.t ?? now)) / 1000);
    v.hint = Math.hypot(x - L.cx, z - L.cz) > 40 ? -1 : L.i; v.t = now;
    const wasAir = v.air, fall = v.vy;
    stepVertical(v, groundY(T, L.f), dt);
    // gerak bodi dari kondisi nyata mobil: roll, pitch, pegas, getaran permukaan, putaran roda
    if (dt > 0 && v.body) {
      const speed = ((x - c.position.x) * Math.sin(yaw) + (z - c.position.z) * Math.cos(yaw)) / dt;
      if (Math.abs(speed) < 150) {
        const ease = Math.min(1, dt * 8), turn = wrapA(yaw - (v.yaw ?? yaw)) / dt, acc = (speed - (v.speed ?? speed)) / dt;
        v.speed = (v.speed ?? speed) + (speed - (v.speed ?? speed)) * ease;
        v.lean = (v.lean || 0) + (Math.max(-0.07, Math.min(0.07, turn * speed * 0.0016)) - (v.lean || 0)) * ease;
        v.dive = (v.dive || 0) + (Math.max(-0.05, Math.min(0.05, -acc * 0.0022)) - (v.dive || 0)) * ease;
        v.h = v.h || 0; v.hv = v.hv || 0;
        if (wasAir && !v.air) v.hv += Math.max(-3, fall * 0.22);
        v.hv += (-110 * (v.h - (v.air ? 0.18 : 0)) - 13 * v.hv) * dt;
        v.h = Math.max(-0.28, Math.min(0.22, v.h + v.hv * dt));
        const rough = { rough: 0.012, dirt: 0.025, gravel: 0.035, rock: 0.05 }[T.surf[L.i]] || 0;
        v.body.position.y = v.h + (v.air ? 0 : rough * Math.sin(now * 0.045) * Math.min(1, Math.abs(speed) / 20));
        v.body.rotation.set(v.dive, 0, v.lean);
        for (const w of v.wheels) w.rotation.x += (speed / v.radius) * dt;
        for (const s of v.frontPivots) s.rotation.y = Math.max(-0.45, Math.min(0.45, turn * 4 / Math.max(8, Math.abs(speed))));
      }
    }
    v.yaw = yaw;
    c.position.set(x, v.y - 0.06, z);
    const along = Math.sin(yaw) * L.tx + Math.cos(yaw) * L.tz;
    c.rotation.set(v.air ? -Math.atan(v.vy / 50) : -Math.atan(slopeAt(T, L.f) * along), yaw, roll, 'YXZ');
    return c;
  }

  setNitro(on) {
    const f = this.cars.get('player')?.userData.flame;
    if (f) {
      f.visible = on;
      if (on) f.scale.set(0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.2, 0.75 + Math.random() * 0.7);
    }
  }

  snapCamera(p) {
    const { d, h } = this.getChaseParams();
    this.camera.position.set(p.x - Math.sin(p.yaw) * d, h + (p.y || 0), p.z - Math.cos(p.yaw) * d);
    this.lookT.set(p.x + Math.sin(p.yaw) * 8, 2 + (p.y || 0), p.z + Math.cos(p.yaw) * 8);
    this.camera.lookAt(this.lookT);
    this.camReady = true;
  }

  animatePlayerWheels(p, dt) {
    const c = this.cars.get('player');
    if (!c) return;
    if (c.userData.frontPivots) {
      const steerAngle = -(p.steer || 0) * 0.42;
      for (const pv of c.userData.frontPivots) pv.rotation.y = steerAngle;
    }
  }

  frame(p, dt, vmax) {
    this.time += dt;
    if (this.oceanTex) {
      this.oceanTex.offset.x = (this.time * 0.04) % 1;
      this.oceanTex.offset.y = (this.time * 0.025) % 1;
    }
    if (this.foam) {
      const s = 1 + Math.sin(this.time * 2.2) * 0.012;
      this.foam.scale.set(s, s, 1);
    }
    this.clouds.forEach((c, i) => {
      c.position.x += dt * (3 + (i % 3));
      if (c.position.x > 520) c.position.x = -520;
    });
    if (this.lava) this.lava.scale.y = 1 + Math.sin(this.time * 3) * 0.15;

    this.animatePlayerWheels(p, dt);
    this.updateParticles(p, dt);

    if (!this.camReady) this.snapCamera(p);
    chase(this.camera, this.scene, p, dt, roadY(this.track, locate(this.track, p.x, p.z).f), Math.max(1, vmax || 50));
    this.post.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.cleanupResize();
    this.scene.traverse(o => {
      o.geometry?.dispose();
      const m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose(); x.dispose(); });
    });
    this.post?.dispose();
    this.water?.dispose();
    this.oceanTex?.dispose();
    this.light?.dispose();
    this.renderer.dispose();
  }

  renderSplitScreen(carsList, dt = 0.016) {
    if (this.disposed || !carsList?.length) return;
    const count = Math.min(4, carsList.length);
    const w = this.canvas.clientWidth || this.canvas.width || 640;
    const h = this.canvas.clientHeight || this.canvas.height || 360;
    const pr = this.renderer.getPixelRatio();
    if (this.canvas.width !== Math.floor(w * pr) || this.canvas.height !== Math.floor(h * pr)) {
      this.renderer.setSize(w, h, false);
    }
    if (!this.exCams) {
      this.exCams = [0, 1, 2, 3].map(() => { const c = new THREE.PerspectiveCamera(62, (w / 2) / Math.max(1, h / 2), 1, 9000); c.userData.split = true; return c; });
    }
    this.time += dt;
    if (this.oceanTex) {
      this.oceanTex.offset.x = (this.time * 0.04) % 1;
      this.oceanTex.offset.y = (this.time * 0.02) % 1;
    }
    if (this.clouds) {
      this.clouds.forEach(c => { c.position.x += dt * 1.4; if (c.position.x > 460) c.position.x = -460; });
    }
    const hw = Math.floor(w / 2), hh = Math.floor(h / 2);
    const rects = count === 2
      ? [
          [0, hh, w, h - hh],       // P1: atas penuh
          [0, 0, w, hh]             // P2: bawah penuh
        ]
      : count === 3
        ? [
            [0, hh, hw, h - hh],       // P1: kiri-atas
            [hw, hh, w - hw, h - hh],  // P2: kanan-atas
            [0, 0, w, hh]              // P3: bawah penuh
          ]
        : [
            [0, hh, hw, h - hh],       // P1: kiri-atas
            [hw, hh, w - hw, h - hh],  // P2: kanan-atas
            [0, 0, hw, hh],            // P3: kiri-bawah
            [hw, 0, w - hw, hh]        // P4: kanan-bawah
          ];
    const r = this.renderer;
    r.setScissorTest(true);
    for (let i = 0; i < count; i++) {
      const p = carsList[i];
      if (!p) continue;
      const [vx, vy, vw, vh] = rects[i];
      const cam = this.exCams[i];
      cam.aspect = vw / Math.max(1, vh);
      chase(cam, this.scene, p, dt || 0.016, roadY(this.track, locate(this.track, p.x, p.z).f));
      r.setViewport(vx, vy, vw, vh);
      r.setScissor(vx, vy, vw, vh);
      r.render(this.scene, cam);
    }
    r.setScissorTest(false);
    r.setViewport(0, 0, w, h);
  }

  renderSplitScreen4(carsList, dt = 0.016) {
    return this.renderSplitScreen(carsList, dt);
  }

}
