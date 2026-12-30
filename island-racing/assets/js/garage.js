// Preview Stage 03: delapan mobil asli dari car-models.js
import * as THREE from 'https://esm.sh/three@0.180.0';
import { OrbitControls } from 'https://esm.sh/three@0.180.0/examples/jsm/controls/OrbitControls.js';
import { buildCarModel } from './car-models.js';
import { getCarById } from './cars.js';

const IDS = ['sunray-gt', 'monsoon-x', 'viper-r', 'reef-rs', 'palm-gt', 'storm-v8', 'blaze-x', 'titan-suv'];
document.head.insertAdjacentHTML('beforeend', `<style>html,body{margin:0;height:100%;overflow:hidden;background:#151a21;color:#e8edf2;font:13px system-ui,sans-serif}canvas{display:block;touch-action:none}
.p{position:fixed;left:8px;right:8px;display:flex;gap:6px;overflow-x:auto}#cars{top:calc(8px + env(safe-area-inset-top,0px))}#tools{bottom:calc(8px + env(safe-area-inset-bottom,0px))}
button{flex:none;background:#ffffff14;color:inherit;border:1px solid #ffffff2a;border-radius:7px;padding:10px 12px;font:inherit}button[aria-pressed=true]{background:#e8edf2;color:#151a21}
#info{position:fixed;left:10px;top:62px;white-space:pre;pointer-events:none}</style>`);
document.body.innerHTML = '<div class="p" id="cars"></div><pre id="info"></pre><div class="p" id="tools"></div>';
addEventListener('error', e => { document.getElementById('info').textContent = 'Galat: ' + e.message; });

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
scene.background = new THREE.Color(0x151a21);
scene.add(new THREE.HemisphereLight(0xbcd8ff, 0x4a4034, 0.9));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.8);
sun.position.set(6, 12, 8);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.4 }));
floor.position.y = 0.29; floor.receiveShadow = true; scene.add(floor);
scene.add(sun, new THREE.GridHelper(30, 30, 0x39414d, 0x262d37).translateY(0.28));
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

let car, ghost = false, roll = false;
const view = (x, y, z) => {
  const d = Math.max(1, 0.95 / camera.aspect);
  camera.position.set(x * d, y * d, z * d); controls.target.set(0, 1.5, 0);
};
function apply() { car.userData.skin.visible = !ghost; car.userData.works.visible = ghost; }
function show(id) {
  if (car) scene.remove(car);
  const data = getCarById(id);
  car = buildCarModel(data); scene.add(car); apply();
  let tris = 0, meshes = 0;
  car.traverse(o => { if (o.isMesh) { meshes++; tris += o.geometry.attributes.position.count / 3; } });
  document.getElementById('info').textContent = `${data.name}\n${data.body_style} · ${data.transmission}\n${Math.round(tris)} segitiga · ${meshes} mesh`;
  for (const b of document.getElementById('cars').children) b.setAttribute('aria-pressed', b.dataset.id === id);
}
const button = (row, label, fn) => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => fn(b); document.getElementById(row).append(b); return b; };
for (const id of IDS) button('cars', getCarById(id).name, () => show(id)).dataset.id = id;
button('tools', 'Mesin & mekanis', b => { ghost = !ghost; b.setAttribute('aria-pressed', ghost); apply(); });
button('tools', 'Putar roda', b => { roll = !roll; b.setAttribute('aria-pressed', roll); });
button('tools', 'Depan', () => view(0, 3, 14));
button('tools', 'Samping', () => view(15, 2.5, 0));
button('tools', 'Belakang', () => view(0, 4, -14));
button('tools', 'Atas', () => view(0.1, 17, 0));
button('tools', 'Roda', () => { view(6, 1.6, 4); controls.target.set(2, 1, 2); });
view(9, 5, 11); show(IDS[0]);
renderer.setAnimationLoop(t => {
  if (roll) {
    for (const w of car.userData.wheels) w.rotation.x += 0.05;
    for (const p of car.userData.frontPivots) p.rotation.y = Math.sin(t / 900) * 0.4;
  }
  scene.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } }); controls.update(); renderer.render(scene, camera);
});
