import { chase, CAM, nextMode } from './chasecam.js';
import { CARS } from './cars.js';
// Preview Stage 01: memakai SoloScene asli (lintasan + world.js) dengan kamera bebas.
import * as THREE from 'https://esm.sh/three@0.180.0';
import { OrbitControls } from 'https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js';
import { SoloScene } from './solo-scene.js';
import { TRACKS, buildTrack } from './solo-core.js';

document.head.insertAdjacentHTML('beforeend', `<style>
html,body{margin:0;height:100%;overflow:hidden;background:#0d1117;color:#e8edf2;font:13px/1.45 system-ui,sans-serif}
#stage{position:fixed;inset:0}#stage canvas{width:100%;height:100%;display:block;touch-action:none}
.p{position:fixed;background:rgba(13,17,23,.78);border:1px solid #ffffff1f;border-radius:10px;padding:8px}
#top{top:calc(8px + env(safe-area-inset-top,0px));left:8px;max-width:210px}
#bar{left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px))}
.row{display:flex;gap:6px;overflow-x:auto;padding:2px 0}
button,select{flex:none;background:#ffffff12;color:inherit;border:1px solid #ffffff24;border-radius:7px;padding:9px 11px;font:inherit}
button[aria-pressed=true]{background:#e8edf2;color:#0d1117}option{color:#000}
pre{margin:6px 0 0;font:11px/1.5 ui-monospace,monospace;white-space:pre-wrap}</style>`);
document.body.innerHTML = `<div id="stage"></div>
<div class="p" id="top"><select id="track">${Object.keys(TRACKS).map(k => `<option>${k}</option>`).join('')}</select><pre id="stats">Membangun pulau...</pre><pre id="info">Ketuk objek untuk memeriksa.</pre></div>
<div class="p" id="bar"><div class="row" id="views"></div><div class="row" id="toggles"></div></div>`;
const el = id => document.getElementById(id);
const fail = m => { el('stats').textContent = 'Galat: ' + m; };
addEventListener('error', e => fail(e.message));
addEventListener('unhandledrejection', e => fail(e.reason));

let game, controls, tween = null, wire = false;
const shown = { terrain: true, vegetation: true, structures: true };

function go(name, instant) {
  const view = game.world.views[name];
  tween = { t: instant ? 1 : 0, p: game.camera.position.clone(), q: controls.target.clone(), view };
}
function apply() {
  for (const k in shown) game.world.groups[k].visible = shown[k];
  game.scene.traverse(o => { for (const m of [].concat(o.material || [])) if ('wireframe' in m) m.wireframe = wire; });
}
function load(id) {
  if (game) {
    controls.dispose(); game.dispose();
    game.scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.dispose(); } });
  }
  el('stage').innerHTML = '<canvas></canvas>';
  const canvas = el('stage').firstChild;
  game = new SoloScene(canvas, buildTrack({ ...TRACKS[id], id }), TRACKS[id].theme);
  controls = new OrbitControls(game.camera, canvas);
  Object.assign(controls, { enableDamping: true, maxDistance: 5200, minDistance: 6, maxPolarAngle: 1.52, screenSpacePanning: false, zoomToCursor: true });
  controls.addEventListener('start', () => { tween = null; });
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) inspect(e, canvas); down = null; });
  go('overview', true); apply();
}
const ray = new THREE.Raycaster();
function inspect(e, canvas) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), game.camera);
  const seen = o => !o || (o.visible && seen(o.parent));
  const hit = ray.intersectObjects(game.scene.children, true).find(h => seen(h.object));
  if (!hit) return void (el('info').textContent = 'Tidak ada objek.');
  const g = hit.object.geometry, tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
  el('info').textContent = `${hit.object.userData.name || 'Objek lintasan/bawaan'}\n${g.type}\n${Math.round(tris)} segitiga\n${g.attributes.position.count} vertex\n${hit.object.isInstancedMesh ? hit.object.count + ' instance\n' : ''}posisi ${hit.point.toArray().map(Math.round).join(', ')}`;
}

const button = (row, label, fn, pressed) => {
  const b = document.createElement('button');
  b.textContent = label; if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
  b.onclick = () => fn(b); el(row).append(b);
};
for (const [k, label] of [['overview', 'Overview'], ['ground', 'Ground'], ['coast', 'Pantai'], ['forest', 'Hutan'], ['mountain', 'Gunung'], ['overview', 'Reset']]) button('views', label, () => go(k));
button('toggles', 'Wireframe', b => { wire = !wire; b.setAttribute('aria-pressed', wire); apply(); }, false);
for (const [k, label] of [['terrain', 'Terrain'], ['vegetation', 'Vegetasi'], ['structures', 'Bangunan']]) button('toggles', label, b => { shown[k] = !shown[k]; b.setAttribute('aria-pressed', shown[k]); apply(); }, true);
el('track').onchange = e => load(e.target.value);

let jump = 0;
const look = (i, side, up) => {
  const T = game.track, p = T.pts[i], t = T.tan[i];
  tween = { t: 0, p: game.camera.position.clone(), q: controls.target.clone(), view: { pos: new THREE.Vector3(p[0] + t[1] * side - t[0] * 30, T.y[i] + up, p[1] - t[0] * side - t[1] * 30), target: new THREE.Vector3(p[0], T.y[i], p[1]) } };
};
button('views', 'Lompatan', () => {
  const T = game.track, J = T.jumps[jump++ % T.jumps.length];
  if (!J) return void (el('info').textContent = 'Lintasan ini datar, tanpa lompatan.');
  look((J.i + Math.round(J.L / T.ds)) % T.N, 55, 22);
  el('info').textContent = `${J.name}\nramp ${J.L} m, tinggi ${J.H} m\n${J.G ? 'gap ' + J.G + ' m' : 'tanpa gap'}`;
});
button('views', 'Elevasi', () => {
  const T = game.track, max = Math.max(...T.y), top = T.y.indexOf(max);
  look(top, 260, 120);
  const pts = T.y.map((y, i) => `${(i / T.N * 190).toFixed(1)},${(50 - y / (max || 1) * 46).toFixed(1)}`).join(' ');
  el('info').innerHTML = `Puncak ${max.toFixed(1)} m, panjang ${(T.length / 1000).toFixed(2)} km<svg viewBox="0 0 190 52" width="190"><polyline points="${pts}" fill="none" stroke="#e8edf2"/></svg>`;
});

const frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
let last = performance.now(), mark = last, frames = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; frames++;
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 1.1);
    const k = tween.t * tween.t * (3 - 2 * tween.t);
    game.camera.position.lerpVectors(tween.p, tween.view.pos, k);
    controls.target.lerpVectors(tween.q, tween.view.target, k);
    if (tween.t === 1) tween = null;
  }
  controls.update();
  game.oceanTex.offset.set((now * 0.00004) % 1, (now * 0.000025) % 1);
  drive(), game.post.render(game.scene, game.camera);
  if (now - mark < 500) return;
  const fps = frames * 1000 / (now - mark); frames = 0; mark = now;
  let visible = 0;
  frustum.setFromProjectionMatrix(pm.multiplyMatrices(game.camera.projectionMatrix, game.camera.matrixWorldInverse));
  game.scene.traverseVisible(o => { if (o.isMesh && (!o.frustumCulled || frustum.intersectsObject(o))) visible++; });
  const i = game.renderer.info;
  el('stats').textContent = `FPS        ${fps.toFixed(0)}\nFrame      ${(1000 / fps).toFixed(1)} ms\nDraw call  ${i.render.calls}\nSegitiga   ${i.render.triangles.toLocaleString('id-ID')}\nGeometri   ${i.memory.geometries}\nTampak     ${visible} mesh`;
}
setTimeout(() => { try { load(Object.keys(TRACKS)[0]); requestAnimationFrame(loop); } catch (e) { fail(e.message); } }, 50);

const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;right:8px;top:8px;z-index:20;display:flex;flex-direction:column;gap:6px';
const btn = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = 'padding:8px 12px'; b.onclick = () => { if (!game) return; b.textContent = label + ': ' + fn(); }; bar.append(b); };
btn('Matahari', () => (game.light.sun.intensity = game.light.sun.intensity ? 0 : 2.9) ? 'on' : 'off');
btn('Ambient', () => { const on = !game.light.hemi.intensity; game.light.hemi.intensity = on ? 0.7 : 0; game.scene.environmentIntensity = on ? 0.28 : 0; return on ? 'on' : 'off'; });
btn('Bayangan', () => { const k = ['off', 'low', 'high']; game.light.setQuality(k[(k.indexOf(game.light.quality) + 1) % 3]); game.light.flag(); return game.light.quality; });
btn('Refleksi', () => { const k = ['off', 'low', 'high']; game.water.setQuality(k[(k.indexOf(game.water.quality) + 1) % 3]); return game.water.quality; });
btn('Lihat air', () => { controls.target.set(1150, 0, 0); game.camera.position.set(1900, 22, 120); controls.update(); return 'pantai'; });
document.body.append(bar);

const slider = (label, key, min, max, step, v) => { const l = document.createElement('label'); l.style.cssText = 'color:#fff;background:#0009;padding:4px;font:12px sans-serif'; l.textContent = label; const i = document.createElement('input'); Object.assign(i, { type: 'range', min, max, step, value: v }); i.style.width = '100px'; i.oninput = () => { if (game) game.post[key] = +i.value; }; l.append(document.createElement('br'), i); bar.append(l); };
btn('Bloom', () => (game.post.bloom = !game.post.bloom) ? 'on' : 'off');
btn('Kabut', () => (game.post.fog = !game.post.fog) ? 'on' : 'off');
btn('Kualitas FX', () => (game.post.quality = { off: 'low', low: 'high', high: 'off' }[game.post.quality]));
slider('Intensitas bloom', 'strength', 0, 2, 0.05, 0.7);
slider('Ambang bloom', 'threshold', 0, 1.5, 0.05, 0.15);
slider('Kepadatan kabut', 'density', 0, 0.0015, 0.00005, 0.00035);
slider('Jarak mulai kabut', 'start', 0, 800, 10, 90);
let car = null, lit = true;
btn('Lihat mobil', () => { const T = game.track, [x, z] = T.pts[0], y = T.y[0]; if (!car) { car = game.makeCar('#ff6b4a', 'sunray-gt'); game.scene.add(car.group || car); } const o = car.group || car; o.position.set(x, y + 0.2, z); o.rotation.y = T.head[0]; controls.target.set(x, y + 2, z); game.camera.position.set(x + Math.sin(T.head[0]) * 14 + 4, y + 6, z + Math.cos(T.head[0]) * 14); controls.update(); return 'depan'; });
btn('Lampu', () => { lit = !lit; game.scene.traverse(o => { const m = o.material; if (m?.emissive && m.emissive.getHex()) { m.userData.ei ??= m.emissiveIntensity; m.emissiveIntensity = lit ? m.userData.ei : 0; } }); return lit ? 'on' : 'off'; });
bar.style.maxHeight = '60vh'; bar.style.overflowY = 'auto';

for (const [n, label] of [['clear', 'Cerah'], ['cloudy', 'Mendung'], ['light', 'Gerimis'], ['heavy', 'Hujan lebat'], ['post', 'Setelah hujan']]) btn(label, () => { game.weather.set(n); return 'aktif'; });
for (const [label, k] of [['Intensitas hujan', 'rain'], ['Angin', 'wind'], ['Kebasahan', 'wet']]) { slider(label, '_', 0, 1, 0.05, 0); bar.lastChild.lastChild.oninput = e => { if (game) game.weather.override[k] = +e.target.value; }; }
slider('Color grading', 'grade', 0, 1, 0.05, 1);

let speed = 0, at = 0, id = 0, clock = 0, driving = false;
function drive() {
  const now = performance.now(), dt = Math.min(0.1, (now - (clock || now)) / 1000); clock = now;
  if (!driving || !car) return;
  const T = game.track, o = car.group || car;
  at = (at + speed * dt / T.ds) % T.N;
  const i = Math.floor(at), j = (i + 1) % T.N, f = at - i, mix = a => a[i] + (a[j] - a[i]) * f;
  const x = T.pts[i][0] + (T.pts[j][0] - T.pts[i][0]) * f, z = T.pts[i][1] + (T.pts[j][1] - T.pts[i][1]) * f, y = mix(T.y), yaw = T.head[i];
  o.position.set(x, y + 0.2, z); o.rotation.y = yaw;
  chase(game.camera, game.scene, { x, z, y, yaw, speed }, dt || 0.016, y);
}
btn('Kamera ikut', () => { if (!car) { car = game.makeCar('#ff6b4a', CARS[id].id); game.scene.add(car.group || car); } driving = !driving; controls.enabled = !driving; return driving ? 'on' : 'off'; });
btn('Ganti mobil', () => { id = (id + 1) % CARS.length; if (car) game.scene.remove(car.group || car); car = game.makeCar('#35b6ff', CARS[id].id); game.scene.add(car.group || car); return CARS[id].id; });
btn('Mode', () => nextMode());
btn('Tabrakan kamera', () => (CAM.collide = !CAM.collide) ? 'on' : 'off');
for (const [label, set, min, max, v] of [['Kecepatan', x => speed = x, 0, 80, 0], ['Jarak', x => CAM.dist = x, 0.6, 1.8, 1], ['Tinggi', x => CAM.height = x, -2, 6, 0], ['FOV', x => CAM.fov = x, 45, 75, 60], ['Kehalusan', x => CAM.smooth = x, 0.3, 3, 1]]) { slider(label, '_', min, max, 0.05, v); bar.lastChild.lastChild.oninput = e => set(+e.target.value); }
for (const el of [...bar.children].slice(-9)) bar.prepend(el);
