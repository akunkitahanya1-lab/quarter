import * as THREE from 'https://esm.sh/three@0.180.0';

export const shared = { uWet: { value: 0 }, uWind: { value: 0.25 }, uTime: { value: 0 } };
let _tex = null;
// Satu tekstur data 256px untuk semua permukaan: R butiran, G tanah, B batu/retak, A pasir.
function detailTex() {
  if (_tex) return _tex;
  const S = 256, d = new Uint8Array(S * S * 4);
  const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, y, f, s) => {
    const u = x / S * f, v = y / S * f, i = Math.floor(u), j = Math.floor(v);
    let a = u - i, b = v - j; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b);
    const h = (p, q) => hash((i + p) % f, (j + q) % f, s);
    return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const p = (y * S + x) * 4, ridge = 1 - Math.abs(noise(x, y, 8, 4) * 2 - 1);
    d[p] = 255 * (0.6 * noise(x, y, 96, 1) + 0.4 * noise(x, y, 32, 2));
    d[p + 1] = 255 * (0.5 * noise(x, y, 8, 3) + 0.3 * noise(x, y, 32, 5) + 0.2 * noise(x, y, 96, 6));
    d[p + 2] = 255 * Math.max(0, 0.6 * noise(x, y, 16, 7) + 0.4 * noise(x, y, 64, 8) - (ridge > 0.95 ? 0.35 : 0));
    d[p + 3] = 255 * (0.7 * hash(x, y, 9) + 0.3 * noise(x, y, 16, 10));
  }
  _tex = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping;
  _tex.magFilter = THREE.LinearFilter; _tex.minFilter = THREE.LinearMipmapLinearFilter;
  _tex.generateMipmaps = true; _tex.anisotropy = 4; _tex.needsUpdate = true;
  return _tex;
}

// Detail PBR triplanar dalam koordinat dunia (tidak melar, tanpa butuh UV).
// splat: true = bobot diambil dari atribut geometri; selain itu pakai weights.
export function detail(material, { weights = [0, 1, 0, 0], splat = false, scale = 0.11, amount = 0.6, rough = [0.9, 0.95, 0.82, 0.97], bump = 0.12, puddle = splat ? 1 : 0, sway = false } = {}) {
  material.roughness = 1;
  material.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, shared, { uP: { value: puddle },
      uDet: { value: detailTex() }, uW: { value: new THREE.Vector4(...weights) }, uR: { value: new THREE.Vector4(...rough) },
      uS: { value: scale }, uA: { value: amount }, uB: { value: bump }
    });
    if (sway) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
        transformed.xz += vec2(sin(uTime * 1.7 + ph), cos(uTime * 1.3 + ph * 1.4)) * uWind * max(position.y - 1.0, 0.0) * 0.045;
      #endif`);
    sh.vertexShader = `uniform float uTime, uWind; varying vec3 vWp; varying vec4 vSp; uniform vec4 uW;\n${splat ? 'attribute vec4 splat;' : ''}\n` +
      sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vWp = (modelMatrix * wp).xyz; vSp = ${splat ? 'splat' : 'uW'};`);
    sh.fragmentShader = 'varying vec3 vWp; varying vec4 vSp; uniform sampler2D uDet; uniform vec4 uR; uniform float uS, uA, uB, uWet, uP;\n' +
      sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 bw = pow(abs(normalize(cross(dFdx(vWp), dFdy(vWp)))), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec4 t = texture2D(uDet, vWp.zy * uS) * bw.x + texture2D(uDet, vWp.xz * uS) * bw.y + texture2D(uDet, vWp.xy * uS) * bw.z;
        vec4 w = vSp / max(dot(vSp, vec4(1.0)), 0.001);
        float hgt = dot(t, w);
        float macro = texture2D(uDet, vWp.xz * uS * 0.073).g;
        diffuseColor.rgb *= (1.0 + (hgt - 0.5) * uA) * (0.85 + 0.3 * macro);
        float pud = uP * smoothstep(0.66, 0.74, texture2D(uDet, vWp.xz * 0.012).g) * smoothstep(0.985, 0.998, bw.y) * smoothstep(0.35, 0.9, uWet);
        float paint = smoothstep(0.55, 0.8, dot(diffuseColor.rgb, vec3(0.333)));
        diffuseColor.rgb *= 1.0 - (0.35 * uWet + 0.25 * pud) * (1.0 - paint);`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(dot(w, uR) + (0.5 - hgt) * 0.2, 0.05, 1.0);
        roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * 0.4, uWet), 0.06, pud);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1);
        vec3 grad = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2);
        normal = normalize(abs(det) * normal - uB * (1.0 - pud) * grad);`);
  };
  material.customProgramCacheKey = () => 'ir-detail-' + splat + sway;
  material.needsUpdate = true;
  return material;
}

export const ROAD_WEIGHTS = {
  asphalt: [1, 0, 0.15, 0], rough: [0.5, 0, 0.5, 0], dirt: [0, 1, 0, 0],
  gravel: [0.5, 0.1, 0.4, 0], rock: [0, 0, 1, 0], concrete: [0.2, 0, 0.1, 0.7]
};
