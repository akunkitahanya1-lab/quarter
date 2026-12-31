import * as THREE from 'https://esm.sh/three@0.180.0';
import { setupLighting } from './lighting.js';
import { chase } from './chasecam.js';
import { makeWeather } from './weather.js';
import { makePost } from './postfx.js';
import { makeWater } from './water.js';
import { attach, pixelRatio } from './perf.js';
import { detail } from './materials.js';

import { buildCarModel } from './car-models.js';
import {
  toonMat,
  makeGrassTex,
  makeSandTex,
  makeOceanTex,
  makeBarkTex,
  makeLeafTex,
  makeRockTex,
  makeBlobShadowTex
} from './pixel-art.js';

const palette = { water: '#247e8e', sand: '#e3c786', grass: '#3d8f57' };
const ROAD_Y = 3.06;
const ROAD_HALF_W = 8.2;
const KERB_W = 1.45;
const SHOULDER_W = 2.0;

function makeProAsphaltTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  // Base dark charcoal asphalt
  g.fillStyle = '#323945';
  g.fillRect(0, 0, 256, 256);
  // Subtle crisp pixel grain
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const n = h - Math.floor(h);
      if (n > 0.72) { g.fillStyle = '#3d4554'; g.fillRect(x, y, 4, 4); }
      else if (n < 0.24) { g.fillStyle = '#282e38'; g.fillRect(x, y, 4, 4); }
    }
  }
  // Subtle tire-wear tracks
  g.fillStyle = 'rgba(18, 22, 28, 0.28)';
  g.fillRect(48, 0, 42, 256);
  g.fillRect(166, 0, 42, 256);
  // Crisp white outer edge lines
  g.fillStyle = '#eef4ff';
  g.fillRect(6, 0, 10, 256);
  g.fillRect(240, 0, 10, 256);
  // Crisp dashed golden-yellow center line
  g.fillStyle = '#ffd23f';
  g.fillRect(122, 16, 12, 92);
  g.fillRect(122, 144, 12, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeKerbTex() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ff4d3b';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff5e8';
  g.fillRect(0, 64, 64, 64);
  // Subtle bevel shadow
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(0, 0, 6, 128);
  g.fillRect(58, 0, 6, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCheckeredTex(cols = 12, rows = 2) {
  const c = document.createElement('canvas');
  c.width = cols * 16;
  c.height = rows * 16;
  const g = c.getContext('2d');
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      g.fillStyle = (r + col) % 2 === 0 ? '#f8fafc' : '#141820';
      g.fillRect(col * 16, r * 16, 16, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildFlatRibbon(curve, segments, innerOffset, outerOffset, y, uvRepeatV = 1) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const right = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t % 1, pt);
    curve.getTangentAt(t % 1, tan).normalize();
    right.crossVectors(tan, up).normalize();

    const pL = pt.clone().addScaledVector(right, innerOffset);
    const pR = pt.clone().addScaledVector(right, outerOffset);
    positions.push(pL.x, y, pL.z, pR.x, y, pR.z);
    uvs.push(0, t * uvRepeatV, 1, t * uvRepeatV);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class IslandScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.disposed = false;
    this.baseFov = 58;
    this.aspect = 1;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x69c4ff);
    this.scene.fog = new THREE.Fog(0x69c4ff, 110, 320);
    this.camera = new THREE.PerspectiveCamera(this.baseFov, 1, 0.1, 520);
    const isCoarse = matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(pixelRatio());
    this.renderer.shadowMap.enabled = false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Bright tropical arcade lighting
    this.scene.add(this.hemiLight = new THREE.HemisphereLight());
    const sun = new THREE.DirectionalLight(0xffeaa8, 1.85);
    sun.position.set(-45, 95, 42);
    this.scene.add(sun);
    this.sunLight = sun;

    this.buildWorld();
    this.initEnvironment();
    this.cars = new Map();
    this.clock = new THREE.Clock();

    this._onResize = () => this.resize();
    this._ro = null;
    const host = this.canvas.parentElement || this.canvas;
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(host);
    }
    addEventListener('resize', this._onResize);
    this.resize();
  }

  // pantulan langit + bayangan yang mengikuti kamera
  initEnvironment() {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 32;
    const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, '#5aa9f0'); g.addColorStop(0.5, '#eef8ff'); g.addColorStop(0.55, '#8a9a70'); g.addColorStop(1, '#2d3a30');
    x.fillStyle = g; x.fillRect(0, 0, 64, 32);
    const env = new THREE.CanvasTexture(cv);
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.colorSpace = THREE.SRGBColorSpace;
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.45;
    this.light = setupLighting(this.scene, this.renderer, this.sunLight, this.hemiLight);
    this.post = makePost(this.renderer, this.light);
    this.weather = makeWeather(this.scene, this.light, this.post);
    this._lastEnvUpdate = 0;
    this.scene.onBeforeRender = (r, sn, cam) => {
      if (cam.userData.reflection) return;
      const now = performance.now();
      if (now - this._lastEnvUpdate < 8) return;
      this._lastEnvUpdate = now;
      this.weather.update();
      if (!cam.userData.split) this.light.update(cam);
    };
  }

  getAspectFovBoost(aspect) {
    return aspect < 1 ? Math.min(28, (1 - aspect) * 42) : 0;
  }

  resize() {
    if (this.disposed) return;
    const host = this.canvas.parentElement || this.canvas;
    const rect = host.getBoundingClientRect ? host.getBoundingClientRect() : { width: 0, height: 0 };
    const w = Math.max(1, Math.floor(rect.width || host.clientWidth || innerWidth));
    const h = Math.max(1, Math.floor(rect.height || host.clientHeight || innerHeight));
    // setSize sudah mengalikan pixelRatio; jangan dikalikan DPR dua kali
    this.renderer.setPixelRatio(pixelRatio());
    this.renderer.setSize(w, h, false);
    attach(this);
    this.canvas.style.width = '';
    this.canvas.style.height = '';

    this.aspect = Math.max(0.1, w / h);
    this.camera.aspect = this.aspect;
    this.camera.fov = this.baseFov + this.getAspectFovBoost(this.aspect);
    this.camera.updateProjectionMatrix();
  }

  cleanupResize() {
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    if (this._onResize) { removeEventListener('resize', this._onResize); this._onResize = null; }
  }

  buildWorld() {
    const oceanTex = makeOceanTex(palette.water, 26, 26);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), new THREE.MeshBasicMaterial({ map: oceanTex }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -1.2;
    this.scene.add(sea);
    this.sea = sea;
    this.oceanTex = oceanTex;
    this.water = makeWater(sea, this.renderer, palette.water, 100);

    const sandTex = makeSandTex(palette.sand, 14, 14);
    const island = new THREE.Mesh(new THREE.CylinderGeometry(108, 118, 7, 28), detail(toonMat(0xffffff, { map: sandTex }), { weights: [0, 0, 0, 1], scale: 0.2, amount: 0.35 }));
    island.position.y = -1.5;
    this.scene.add(island);

    const grassTex = makeGrassTex(palette.grass, 18, 18);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(96, 106, 4, 28), detail(toonMat(0xffffff, { map: grassTex }), { weights: [0.6, 0.4, 0, 0], scale: 0.2, amount: 0.6 }));
    top.position.y = 1.0; // top surface is cleanly at y = 3.0
    this.scene.add(top);

    // Smooth closed racing loop
    this.points = [];
    const n = 180;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.cos(a) * 57;
      const z = Math.sin(a) * 43;
      this.points.push(new THREE.Vector3(x, ROAD_Y, z));
    }
    const curve = new THREE.CatmullRomCurve3(this.points, true);
    this.curve = curve;

    // 1. Flat sandy-gravel runoff shoulders flush at y = 3.03
    const shoulderMat = detail(toonMat(0xc2aa74, { side: THREE.DoubleSide }), { scale: 0.3, amount: 0.7 });
    const shGeo = buildFlatRibbon(curve, 240, -(ROAD_HALF_W + KERB_W + SHOULDER_W), ROAD_HALF_W + KERB_W + SHOULDER_W, 3.03, 1);
    this.scene.add(new THREE.Mesh(shGeo, shoulderMat));

    // 2. Crisp flat asphalt road ribbon flush at y = 3.06
    const roadTex = makeProAsphaltTex();
    const roadMat = detail(toonMat(0xffffff, { map: roadTex, side: THREE.DoubleSide }), { weights: [1, 0, 0.15, 0], scale: 0.3, amount: 0.45 });
    const roadGeo = buildFlatRibbon(curve, 240, -ROAD_HALF_W, ROAD_HALF_W, ROAD_Y, 34);
    this.scene.add(new THREE.Mesh(roadGeo, roadMat));

    // 3. Alternating red & white racing curbs (kerbs) along BOTH edges
    const kerbTex = makeKerbTex();
    const kerbMat = toonMat(0xffffff, { map: kerbTex, side: THREE.DoubleSide });
    const kerbL = buildFlatRibbon(curve, 240, -(ROAD_HALF_W + KERB_W), -ROAD_HALF_W, 3.09, 60);
    const kerbR = buildFlatRibbon(curve, 240, ROAD_HALF_W, ROAD_HALF_W + KERB_W, 3.09, 60);
    this.scene.add(new THREE.Mesh(kerbL, kerbMat));
    this.scene.add(new THREE.Mesh(kerbR, kerbMat));

    // 4. Checkered Start / Finish line + Overhead arcade gantry at t = 0 (x=57, z=0)
    const checkerTex = makeCheckeredTex(14, 2);
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_HALF_W * 2, 3.6).rotateX(-Math.PI / 2),
      toonMat(0xffffff, { map: checkerTex, side: THREE.DoubleSide })
    );
    startLine.position.set(57, ROAD_Y + 0.04, 0);
    this.scene.add(startLine);

    // Gantry pillars & banner
    const pillarMat = toonMat(0x262d38);
    const bannerTex = makeCheckeredTex(20, 2);
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), pillarMat);
    pL.position.set(57 - (ROAD_HALF_W + KERB_W + 0.7), ROAD_Y + 5.5, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11, 1.4), pillarMat);
    pR.position.set(57 + (ROAD_HALF_W + KERB_W + 0.7), ROAD_Y + 5.5, 0);
    const arch = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF_W + KERB_W + 1.4) * 2, 2.2, 1.6), new THREE.MeshBasicMaterial({ map: bannerTex }));
    arch.position.set(57, ROAD_Y + 10.6, 0);
    this.scene.add(pL, pR, arch);

    // 5. Palm trees placed cleanly OUTSIDE the track shoulder
    const barkTex = makeBarkTex();
    const leafDarkTex = makeLeafTex('#1e6b4a');
    const leafLiteTex = makeLeafTex('#3ec264');
    const shadowTex = makeBlobShadowTex();
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });

    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const rx = 77 + (i % 3) * 5;
      const rz = 63 + (i % 3) * 5;
      const x = Math.cos(a) * rx;
      const z = Math.sin(a) * rz;
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 9, 1.5), toonMat(0xffffff, { map: barkTex }));
      trunk.position.set(x, 7.5, z);
      trunk.rotation.z = 0.12;
      this.scene.add(trunk);

      const leaves = new THREE.Mesh(new THREE.BoxGeometry(10, 2.1, 3), toonMat(0xffffff, { map: leafDarkTex }));
      leaves.position.set(x + 1.8, 12.2, z);
      leaves.rotation.y = a;
      this.scene.add(leaves);

      const leaf2 = new THREE.Mesh(new THREE.BoxGeometry(3, 1.8, 9), toonMat(0xffffff, { map: leafLiteTex }));
      leaf2.position.set(x + 1.8, 13.4, z);
      leaf2.rotation.y = a + 0.5;
      this.scene.add(leaf2);

      const sh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), shadowMat);
      sh.position.set(x + 1.4, 3.04, z + 1);
      sh.userData.blob = 'deco';
      this.scene.add(sh);
    }

    // 6. Central tropical hills strictly inside the loop (well clear of track)
    const hillTex = makeRockTex('#4b9864');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x = Math.cos(a) * 26;
      const z = Math.sin(a) * 19;
      const h = 11 + (i % 3) * 4;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(8 + (i % 3) * 2, h, 7),
        toonMat(i % 2 ? 0xffffff : 0xc5ebd0, { map: hillTex })
      );
      hill.position.set(x, 3 + h / 2, z);
      this.scene.add(hill);
    }
  }

  makeCar(color = '#ff6b4a', carOrId = null) {
    const g = buildCarModel(carOrId || { color }, color);
    this.scene.add(g);
    return g;
  }

  addCar(id, color, carOrId = null) {
    const car = this.makeCar(color, carOrId);
    this.cars.set(id, car);
    return car;
  }

  updateCar(id, x, z, yaw, color, carOrId = null) {
    let c = this.cars.get(id);
    if (!c) c = this.addCar(id, color, carOrId);
    c.position.set(x, ROAD_Y + 0.02, z);
    c.rotation.y = yaw;
  }

  removeCar(id) {
    const c = this.cars.get(id);
    if (c) {
      this.scene.remove(c);
      c.traverse(o => o.geometry?.dispose());
      this.cars.delete(id);
    }
  }

  render(player) {
    if (this.oceanTex) {
      const t = this.clock.getElapsedTime();
      this.oceanTex.offset.x = (t * 0.04) % 1;
      this.oceanTex.offset.y = (t * 0.02) % 1;
    }
    const p = player.position;
    // Always ensure the player's own car mesh exists and sits cleanly on the road
    this.updateCar('__host__', p.x, p.z, player.yaw, player.color || '#ff6b4a', player.carId || null);

    const now = performance.now(), dt = (now - (this.lastCam || now)) / 1000; this.lastCam = now;
    chase(this.camera, this.scene, { ...p, yaw: player.yaw, y: ROAD_Y }, dt || 0.016, ROAD_Y);
    this.post.render(this.scene, this.camera);
  }

  getTrackPoint(t) {
    const a = t * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 57, ROAD_Y, Math.sin(a) * 43);
  }

  dispose() {
    this.disposed = true;
    this.cleanupResize();
    this.post?.dispose();
    this.water?.dispose();
    this.light?.dispose();
    this.scene.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); }
    });
    this.scene.environment?.dispose();
    this.cars.clear();
    this.renderer.dispose();
  }
}
