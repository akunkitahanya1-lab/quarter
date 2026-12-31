// Gambar kartu trek & mobil dirender sekali dari model 3D asli game, lalu disimpan sebagai JPEG.
// Tidak ada file gambar baru dan tidak ada render loop di menu.
const KEY = 'ir_thumbs_v2';
let cache = {};
try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const queue = new Map();   // id -> daftar callback
let running = false, paused = false, studio = null;

const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch {} };
const idle = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
const toJpeg = (src, w, h) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(src, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.86);
};

export function thumb(kind, item, done) {
  const id = `${kind}:${item.id}:${item.color || ''}`;
  if (cache[id]) return done(cache[id]);
  const q = queue.get(id);
  if (q) q.done.push(done);
  else queue.set(id, { kind, item, done: [done] });
  pump();
}

// dipanggil sebelum balapan: hentikan antrean dan bebaskan renderer
export function pauseThumbs() {
  paused = true;
  if (studio) { studio.dispose(); studio = null; }
}
export function resumeThumbs() { paused = false; pump(); }

async function pump() {
  if (running || paused) return;
  running = true;
  while (queue.size && !paused) {
    await idle();
    if (paused) break;
    const [id, job] = queue.entries().next().value;
    try {
      const url = job.kind === 'car' || job.kind === 'hero' ? await renderCar(job.item, job.kind === 'hero') : await renderTrack(job.item);
      if (!url) break;
      cache[id] = url; save();
      job.done.forEach(f => f(url));
    } catch (e) { console.warn('[thumbs] gagal render', id, e); job.done.forEach(f => f(null)); }
    queue.delete(id);
  }
  running = false;
  if (!queue.size && studio) { studio.dispose(); studio = null; }
}

async function makeStudio() {
  const THREE = await import('https://esm.sh/three@0.180.0');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(960, 400, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // pantulan softbox supaya cat mobil mengilap
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x1a2438);
  const panel = (w, h, x, y, z, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(10, 4, 0, 8, 2, 4); panel(3, 8, -9, 3, 3, 2); panel(3, 8, 9, 3, -2, 1.6); panel(12, 1, 0, 2, 10, 1.2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.03);
  pmrem.dispose();
  room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });

  const scene = new THREE.Scene();
  scene.environment = env.texture;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 10, 7);
  const rim = new THREE.DirectionalLight(0x6fb0ff, 1.8); rim.position.set(-8, 4, -6);
  scene.add(key, rim, new THREE.HemisphereLight(0xdde9ff, 0x0b1426, 0.6));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.2, 0.12, 72), new THREE.MeshStandardMaterial({ color: 0x14233d, metalness: 0.7, roughness: 0.3 }));
  disc.position.y = -0.08; scene.add(disc);

  const camera = new THREE.PerspectiveCamera(26, 2.4, 0.1, 100);
  camera.position.set(8.6, 3.9, 9.6); camera.lookAt(0, 0.55, 0);
  return { THREE, renderer, scene, camera, disc, dispose() { env.dispose(); disc.geometry.dispose(); disc.material.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}

async function renderCar(car, hero) {
  const [{ buildCarModel }, s] = await Promise.all([import('./car-models.js'), studio || makeStudio()]);
  if (paused) { s.dispose(); studio = null; return null; }
  studio = s;
  const model = buildCarModel(car);
  const box = new s.THREE.Box3().setFromObject(model);
  if (isFinite(box.min.y)) model.position.y -= box.min.y;
  model.traverse(o => { if (o.userData.blob === 'car') o.visible = false; });   // bayangan kotak diganti bayangan halus
  s.scene.add(model);
  s.disc.visible = !hero;
  s.renderer.render(s.scene, s.camera);
  const url = hero ? s.renderer.domElement.toDataURL('image/webp', 0.9) : toJpegOnDark(s.renderer.domElement, 720, 300);
  s.scene.remove(model);
  return url;
}

// JPEG tidak punya alpha, jadi latar studio digambar dulu
function toJpegOnDark(src, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, w * 0.6);
  g.addColorStop(0, '#33496e'); g.addColorStop(1, '#0c1628');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.drawImage(src, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.88);
}

async function renderTrack(item) {
  const [{ SoloScene }, { TRACKS, buildTrack, pointAt }] = await Promise.all([import('./solo-scene.js'), import('./solo-core.js')]);
  if (paused) return null;
  const def = TRACKS[item.track || item.id];
  const [W, H] = item.size || [560, 300];
  const { buildCarModel } = await import('./car-models.js');
  const { getCarById } = await import('./cars.js');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none';
  host.style.width = W + 'px'; host.style.height = H + 'px';
  const canvas = document.createElement('canvas');
  host.append(canvas); document.body.append(host);
  let world;
  try {
    const T = buildTrack({ ...def, id: item.track || item.id });
    world = new SoloScene(canvas, T, def.theme);
    const v = item.view || { t: 0.16, fov: 55, ahead: -16, side: 7, height: 10, lookAhead: 30, lookSide: 0, lookHeight: 1 };
    const base = Math.floor(T.N * v.t), p = pointAt(T, base), [tx, tz] = T.tan[base], y = p.y || 0;
    for (const c of item.cars || []) {
      const at = (base + c.step + T.N) % T.N, q = pointAt(T, at), [cx, cz] = T.tan[at];
      const m = buildCarModel(getCarById(c.id));
      m.position.set(q.x + cz * c.lane, (q.y || 0) + 0.08, q.z - cx * c.lane);
      m.rotation.y = Math.atan2(cx, cz) + c.yaw;
      world.scene.add(m);
    }
    const cam = world.camera;
    cam.fov = v.fov; cam.aspect = W / H; cam.updateProjectionMatrix();
    cam.position.set(p.x + tx * v.ahead + tz * v.side, y + v.height, p.z + tz * v.ahead - tx * v.side);
    cam.lookAt(p.x + tx * v.lookAhead + tz * v.lookSide, y + v.lookHeight, p.z + tz * v.lookAhead - tx * v.lookSide);
    world.renderer.render(world.scene, cam);
    return toJpeg(canvas, W, H);   // harus disalin di task yang sama dengan render
  } finally {
    if (world) { world.dispose(); world.renderer.forceContextLoss(); }
    host.remove();
  }
}
