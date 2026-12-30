import * as THREE from 'https://esm.sh/three@0.180.0';
import { shared } from './materials.js';

export const REFLECT = {
  off: null,
  low: { scale: 0.25, max: 384, skip: 3 },
  high: { scale: 0.4, max: 640, skip: 2 }
};

const UP_VEC = new THREE.Vector3(0, 1, 0);

const vert = `uniform mat4 uTex; varying vec4 vUvR; varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUvR = uTex * w;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const frag = `uniform sampler2D tRef; uniform vec3 uDeep; uniform float uTime, uOn, uCalm, uWind; varying vec4 vUvR; varying vec3 vW;
#include <fog_pars_fragment>
void main() {
  vec2 p = vW.xz; float d = distance(cameraPosition, vW);
  float amp = mix(0.035, 0.1, smoothstep(uCalm * 0.8, uCalm * 1.2, length(p))) * (0.75 + uWind) / (1.0 + d * 0.004);
  vec2 g = vec2(0.0);
  for (int i = 0; i < 3; i++) {
    float a = float(i) * 2.4 + 0.6, f = 0.11 * pow(1.9, float(i));
    vec2 k = vec2(cos(a), sin(a));
    g += k * cos(dot(p, k) * f + uTime * sqrt(f) * 2.6);
  }
  vec3 n = normalize(vec3(-g.x * amp, 1.0, -g.y * amp));
  vec3 v = normalize(cameraPosition - vW);
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0);
  vec3 skyTint = vec3(0.42, 0.72, 0.92);
  vec3 ref = uOn > 0.5 ? texture2D(tRef, vUvR.xy / max(0.001, vUvR.w) + n.xz * 0.35).rgb : skyTint;
  vec3 col = mix(uDeep, ref, clamp(fres + (uOn > 0.5 ? 0.12 : 0.06), 0.0, 0.82));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// Ubah satu bidang air horizontal menjadi pemantul planar ringan (mati otomatis di split-screen / mobile)
export function makeWater(mesh, renderer, color, calm = 0) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const cam = new THREE.PerspectiveCamera();
  cam.userData.reflection = true;
  const tex = new THREE.Matrix4();
  const size = new THREE.Vector4();
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const plane = new THREE.Plane();
  const clip = new THREE.Vector4();
  const q = new THREE.Vector4();

  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uDeep: { value: new THREE.Color(color).multiplyScalar(0.55) },
        uTime: { value: 0 },
        uOn: { value: 0 },
        uCalm: { value: calm },
        uTex: { value: new THREE.Matrix4() },
        tRef: { value: null }
      }
    ])
  });
  mat.uniforms.uWind = shared.uWind;
  mat.uniforms.tRef.value = rt.texture;
  mat.uniforms.uTex.value = tex;
  mesh.material.dispose();
  mesh.material = mat;

  let frame = 0;
  let lastCam = null;
  let cfg = null;
  let small = [];

  const api = {
    quality: 'off',
    setQuality(name) {
      api.quality = name;
      cfg = REFLECT[name] || null;
      mat.uniforms.uOn.value = cfg ? 1 : 0;
      lastCam = null;
    },
    dispose() { rt.dispose(); }
  };

  mesh.onBeforeRender = (r, scene, camera) => {
    mat.uniforms.uTime.value = performance.now() / 1000;
    if (!cfg || camera.userData.reflection || camera.userData.split) return;
    if (lastCam === camera && frame++ % cfg.skip) return;

    const h = mesh.position.y;
    camera.getWorldPosition(pos);
    if (pos.y <= h) return;

    lastCam = camera;
    r.getViewport(size);
    const k = Math.min(cfg.scale * r.getPixelRatio(), cfg.max / Math.max(size.z, size.w));
    const w = Math.max(4, Math.round(size.z * k));
    const ht = Math.max(4, Math.round(size.w * k));
    if (rt.width !== w || rt.height !== ht) rt.setSize(w, ht);

    camera.getWorldDirection(dir);
    cam.position.set(pos.x, 2 * h - pos.y, pos.z);
    cam.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    cam.up.y *= -1;
    dir.y *= -1;
    cam.lookAt(dir.add(cam.position));
    cam.far = camera.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    tex.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(cam.projectionMatrix)
      .multiply(cam.matrixWorldInverse);

    plane.set(UP_VEC, -h).applyMatrix4(cam.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;

    if (frame % 240 < cfg.skip || !small.length) {
      small = [];
      scene.traverse(o => {
        if (o.userData.blob) small.push(o);
        else if (o.isInstancedMesh) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          if (o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y < 1.2) small.push(o);
        }
      });
    }
    const hidden = small.filter(o => o.visible);
    hidden.forEach(o => { o.visible = false; });
    mesh.visible = false;
    const prev = r.getRenderTarget();
    const auto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, cam);
    r.setRenderTarget(prev);
    r.shadowMap.autoUpdate = auto;
    mesh.visible = true;
    hidden.forEach(o => { o.visible = true; });
  };

  api.setQuality(matchMedia('(pointer: coarse)').matches ? 'off' : 'low');
  return api;
}
