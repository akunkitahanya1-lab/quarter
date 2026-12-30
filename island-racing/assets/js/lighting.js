import * as THREE from 'https://esm.sh/three@0.180.0';

// Satu matahari + satu hemisphere. Bayangan dinonaktifkan otomatis di mode off agar hemat GPU.
export const QUALITY = {
  off: null,
  low: { size: 1024, half: 52 },
  high: { size: 1536, half: 72 }
};

export function setupLighting(scene, renderer, sun, hemi) {
  const dir = new THREE.Vector3();
  const R = new THREE.Vector3();
  const U = new THREE.Vector3();
  const c = new THREE.Vector3();
  const f = new THREE.Vector3();
  let q = null;
  let frame = 0;

  sun.color.set(0xffe2b0);
  sun.intensity = 2.8;
  hemi.color.set(0xbcd8ff);
  hemi.groundColor.set(0x6b5a3e);
  hemi.intensity = 0.78;
  scene.environmentIntensity = 0.28;
  scene.add(sun.target);

  const api = {
    sun,
    hemi,
    quality: 'off',
    setSun(x, y, z) {
      dir.set(x, Math.max(y, Math.hypot(x, z) * 0.75), z).normalize();
      R.set(0, 1, 0).cross(dir).normalize();
      U.crossVectors(dir, R);
    },
    setQuality(name) {
      api.quality = name;
      q = QUALITY[name] || null;
      frame = 0;
      const enabled = !!q;
      renderer.shadowMap.enabled = enabled;
      sun.castShadow = enabled;
      if (!q) {
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
        return;
      }
      const s = sun.shadow;
      const sc = s.camera;
      s.map?.dispose();
      s.map = null;
      s.mapSize.set(q.size, q.size);
      sc.left = sc.bottom = -q.half;
      sc.right = sc.top = q.half;
      sc.near = 1;
      sc.far = 650;
      sc.updateProjectionMatrix();
      s.bias = -0.00025;
      s.normalBias = (q.half * 2 / q.size) * 1.5;
      s.radius = 1.5;
    },
    update(cam) {
      if (!q) return;
      const half = q.half;
      const t = (half * 2) / q.size;
      cam.getWorldDirection(f);
      f.y = 0;
      f.normalize();
      c.copy(cam.position).addScaledVector(f, half * 0.6);
      const a = Math.round(c.dot(R) / t) * t;
      const b = Math.round(c.dot(U) / t) * t;
      const d = c.dot(dir);
      sun.target.position.set(0, 0, 0).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(dir, d);
      sun.position.copy(sun.target.position).addScaledVector(dir, 350);
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      if (frame++ % 300 === 0) api.flag();
    },
    flag() {
      scene.traverse(m => {
        if (!m.isMesh) return;
        if (m.userData.blob === 'deco') { m.visible = !q; return; }
        if (m.userData.blob === 'car') { m.material.opacity = q ? 0.35 : 0.92; return; }
        if (!q || !m.material?.isMeshStandardMaterial) {
          m.castShadow = false;
          m.receiveShadow = false;
          return;
        }
        const terrain = /^Terrain sektor/.test(m.userData.name || '');
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const bb = m.geometry.boundingBox;
        const h = bb.max.y - bb.min.y;
        m.receiveShadow = true;
        if (terrain) m.material.shadowSide = THREE.DoubleSide;
        m.castShadow = terrain || (!m.material.transparent && bb.max.x - bb.min.x < 60 && h > (m.isInstancedMesh ? 1 : 0.25));
      });
    },
    dispose() { sun.shadow.map?.dispose(); }
  };

  api.setSun(-45, 95, 42);
  api.setQuality(matchMedia('(pointer: coarse)').matches ? 'off' : 'low');
  return api;
}
