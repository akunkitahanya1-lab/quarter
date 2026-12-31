import * as THREE from 'https://esm.sh/three@0.180.0';
import { shared } from './materials.js';

export const PRESETS = {
  clear:  { cloud: 0,    rain: 0,   wet: 0,    wind: 0.25, sun: 1,    fog: 1,   sat: 1.05 },
  cloudy: { cloud: 0.75, rain: 0,   wet: 0,    wind: 0.45, sun: 0.55, fog: 1.4, sat: 0.96 },
  light:  { cloud: 0.85, rain: 0.3, wet: 0.55, wind: 0.6,  sun: 0.45, fog: 1.8, sat: 0.95 },
  heavy:  { cloud: 1,    rain: 1,   wet: 1,    wind: 1,    sun: 0.3,  fog: 2.8, sat: 0.9 },
  post:   { cloud: 0.35, rain: 0,   wet: 0.45, wind: 0.3,  sun: 0.85, fog: 1.2, sat: 1.02 }
};

export function makeWeather(scene, light, post) {
  const MAX = matchMedia('(pointer: coarse)').matches ? 600 : 1800;
  const pos = new Float32Array(MAX * 6);
  const tip = new Float32Array(MAX * 2);
  for (let i = 0; i < MAX; i++) {
    const p = [Math.random() * 80, Math.random() * 40, Math.random() * 80];
    pos.set([...p, ...p], i * 6);
    tip[i * 2 + 1] = 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tip', new THREE.BufferAttribute(tip, 1));

  const rain = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: shared.uTime, uWind: shared.uWind },
    vertexShader: `attribute float tip; uniform float uTime, uWind; varying float vA;
      void main(){ vec3 box = vec3(80.0, 40.0, 80.0), vel = vec3(uWind * 9.0, -34.0, uWind * 3.0);
        vec3 p = mod(position + vel * uTime - cameraPosition + box * 0.5, box) - box * 0.5 + cameraPosition + vel * 0.022 * tip;
        vA = smoothstep(2.0, 9.0, distance(p, cameraPosition)) * (1.0 - tip * 0.7);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(0.72, 0.8, 0.9, 0.4 * vA); }'
  }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  const cur = { ...PRESETS.clear };
  const override = {};
  const grey = new THREE.Color(0x8796a5);
  let name = 'clear';
  let since = 0;
  let last = performance.now();
  let sky = null;
  let lastWet = -1;

  const api = {
    cur,
    override,
    get name() { return name; },
    set(n) {
      if (PRESETS[n]) {
        name = n;
        since = 0;
        for (const k in override) delete override[k];
      }
    },
    update() {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      since += dt;
      shared.uTime.value = (shared.uTime.value + dt) % 3600;
      const t = { ...PRESETS[name], ...override };
      if (name === 'post' && override.wet === undefined) t.wet *= Math.max(0, 1 - since / 90);
      for (const k in cur) {
        const rate = k === 'wet' ? (t.wet > cur.wet ? 0.25 : 0.08) : 0.5;
        cur[k] += (t[k] - cur[k]) * Math.min(1, dt * rate);
      }
      shared.uWet.value = cur.wet;
      shared.uWind.value = cur.wind;
      rain.visible = cur.rain > 0.01;
      if (rain.visible) geo.setDrawRange(0, Math.floor(cur.rain * MAX) * 2);
      if (light.sun.intensity) light.sun.intensity = 2.8 * cur.sun;
      if (light.hemi.intensity) light.hemi.intensity = 0.78 + 0.22 * cur.cloud;
      post.fogMul = cur.fog;
      post.cloud = cur.cloud;
      post.sat = cur.sat;
      if (scene.background?.isColor) {
        sky ||= scene.background.clone();
        scene.background.copy(sky).lerp(grey, cur.cloud * 0.8);
      }
      // Hanya traverse scene saat kelembapan berubah signifikan (hindari spike FPS)
      if (Math.abs(cur.wet - lastWet) > 0.025) {
        lastWet = cur.wet;
        scene.traverse(o => {
          const m = o.material;
          if (m?.isMeshPhysicalMaterial && m.clearcoat) {
            m.userData.rough ??= m.roughness;
            m.roughness = m.userData.rough * (1 - 0.45 * cur.wet);
            m.clearcoatRoughness = 0.1 - 0.08 * cur.wet;
          }
        });
      }
    }
  };
  api.set(new URLSearchParams(location.search).get('weather'));
  return api;
}
