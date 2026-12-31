import * as THREE from 'https://esm.sh/three@0.180.0';

export const MODES = { chase: { d: 13, h: 5.4, fov: 0 }, wide: { d: 18, h: 8, fov: 3 }, close: { d: 9, h: 3.7, fov: -3 }, cinema: { d: 15, h: 4, fov: -14 } };
export const CAM = { mode: 'chase', dist: 1, height: 0, fov: 60, smooth: 1, collide: !matchMedia('(pointer: coarse)').matches };
export const nextMode = () => (CAM.mode = Object.keys(MODES)[(Object.keys(MODES).indexOf(CAM.mode) + 1) % 4]);
if (typeof addEventListener !== 'undefined') addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat && !/INPUT|TEXTAREA/.test(e.target.tagName)) nextMode(); });

const ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3();
const k = (rate, dt) => 1 - Math.exp(-rate * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Satu rig untuk solo dan split-screen. Posisi horizontal menempel pada mobil; yang diredam arah, tinggi, dan jarak.
export function chase(cam, scene, p, dt, ground = 0, vmax = 50) {
  dt = Math.min(0.1, Math.max(0, dt));
  const py = p.y ?? ground, speed = Math.hypot(p.vx || 0, p.vz || 0) || Math.abs(p.speed || 0), s = Math.min(1.2, speed / vmax);
  let r = cam.userData.rig;
  if (!r || Math.hypot(p.x - r.x, p.z - r.z) > 40) r = cam.userData.rig = { yaw: p.yaw, y: py, ly: py, cut: 1, goal: 1, n: 0, t: 0, x: p.x, z: p.z };
  r.x = p.x; r.z = p.z; r.t += dt;
  const m = MODES[CAM.mode], tall = Math.max(0, 1 - cam.aspect);
  let yaw = p.yaw;
  if (speed > 5 && p.vx !== undefined) yaw += wrap(Math.atan2(p.vx, p.vz) - p.yaw) * 0.35;
  r.yaw += wrap(yaw - r.yaw) * k(7 / CAM.smooth, dt);
  r.y += (py - r.y) * k(8 / CAM.smooth, dt);
  r.ly += (py - r.ly) * k(14, dt);
  const orbit = CAM.mode === 'cinema' ? r.t * 0.25 : 0, a = r.yaw + orbit;
  const d = m.d * CAM.dist * (1 + tall * 0.45), h = m.h + CAM.height + tall * 2 + s * 0.8;
  from.set(p.x, r.ly + 2, p.z);
  to.set(p.x - Math.sin(a) * d, r.y + h, p.z - Math.cos(a) * d);
  // tabrakan kamera: terrain dan bangunan, dicek tiap 3 frame
  if (!scene.userData.solids || r.n % 120 === 0) {
    scene.userData.solids = [];
    scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.userData.name && !o.material.transparent) scene.userData.solids.push(o); });
  }
  if (r.n++ % 3 === 0) {
    r.goal = 1;
    if (CAM.collide) {
      const len = dir.subVectors(to, from).length();
      ray.set(from, dir.normalize()); ray.far = len + 1;
      const hit = ray.intersectObjects(scene.userData.solids, false)[0];
      if (hit) r.goal = Math.max(0.35, (hit.distance - 1) / len);
    }
  }
  r.cut += (r.goal - r.cut) * k(r.goal < r.cut ? 14 : 2.5, dt);
  cam.position.lerpVectors(from, to, r.cut);
  cam.position.y = Math.max(cam.position.y + (1 - r.cut) * 2.5, ground + 2.2);
  cam.lookAt(p.x + Math.sin(r.yaw) * 8 * (1 - (orbit ? 1 : 0)), r.ly + 1.9, p.z + Math.cos(r.yaw) * 8 * (orbit ? 0 : 1));
  const fov = Math.min(84, CAM.fov + m.fov + tall * 28 + s * 7 + (p.nitroOn ? 5 : 0));
  cam.fov += (fov - cam.fov) * k(4, dt);
  cam.updateProjectionMatrix();
}
