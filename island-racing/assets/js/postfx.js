import * as THREE from 'https://esm.sh/three@0.180.0';

const coarse = matchMedia('(pointer: coarse)').matches;
const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const blurFs = `uniform sampler2D t; uniform vec2 d; uniform float thr; varying vec2 vUv;
vec3 s(vec2 o){ return max(texture2D(t, vUv + o).rgb - thr, 0.0); }
void main(){ vec3 c = s(vec2(0.0)) * 0.227 + (s(d*1.385) + s(-d*1.385)) * 0.316 + (s(d*3.23) + s(-d*3.23)) * 0.07; gl_FragColor = vec4(c, 1.0); }`;

// kabut ketinggian analitik + hamburan matahari ringan (60 FPS)
const compFs = `uniform sampler2D tScene, tDepth, tA, tB; uniform mat4 invVP; uniform vec3 eye, sunDir, fogColor, sunColor;
uniform float bloom, dens, start, fall, cloud, grade, sat, time;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + 1.0), f.x), f.y); } varying vec2 vUv;
void main(){
  vec3 col = texture2D(tScene, vUv).rgb;
  float z = texture2D(tDepth, vUv).x;
  vec4 p = invVP * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  vec3 ray = p.xyz / p.w - eye; float dist = length(ray); vec3 dir = ray / max(dist, 0.0001);
  float L = max(min(dist, 6000.0) - start, 0.0);
  float h0 = max(eye.y, -20.0), h1 = max(eye.y + dir.y * min(dist, 6000.0), -20.0), dh = h1 - h0;
  float avg = abs(dh) < 0.5 ? exp(-fall * h0) : (exp(-fall * h0) - exp(-fall * h1)) / (fall * dh);
  float od = dens * L * avg;
  float f = min(1.0 - exp(-od), z >= 1.0 ? 0.35 : 0.72);
  if (cloud > 0.01 && z >= 1.0 && dir.y > 0.0) {
    vec2 c = dir.xz / (dir.y + 0.12) * 1.6 + time * 0.012;
    float n = n2(c) * 0.65 + n2(c * 2.7) * 0.35;
    col = mix(col, vec3(0.32, 0.36, 0.42) + n * 0.25, cloud * smoothstep(0.75 - cloud * 0.6, 0.85, n) * smoothstep(0.0, 0.08, dir.y));
  }
  col = mix(col, mix(fogColor, sunColor, pow(max(dot(dir, sunDir), 0.0), 6.0) * 0.6), f);
  if (bloom > 0.001) col += (texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb) * bloom * (1.0 - f * 0.5);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 c = gl_FragColor.rgb; float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 g = mix(vec3(lum), c, sat);
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.18) * mix(vec3(0.98, 0.995, 1.02), vec3(1.02, 1.0, 0.97), smoothstep(0.2, 0.8, lum));
  gl_FragColor.rgb = mix(c, g, grade);
}`;

export function makePost(renderer, light) {
  const rt = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o });
  const main = rt({ depthTexture: new THREE.DepthTexture(4, 4) });
  const mask = rt(), a = rt(), a2 = rt(), b = rt(), b2 = rt();
  const sm = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const blur = sm(blurFs, { t: { value: null }, d: { value: new THREE.Vector2() }, thr: { value: 0 } });
  const u = {};
  for (const [k, v] of Object.entries({
    tScene: main.texture, tDepth: main.depthTexture, tA: a.texture, tB: b.texture,
    invVP: new THREE.Matrix4(), eye: new THREE.Vector3(), sunDir: new THREE.Vector3(),
    fogColor: new THREE.Color(0xb7d4e8), sunColor: new THREE.Color(0xffe1ad),
    bloom: 0, dens: 0, start: 0, fall: 0.012, cloud: 0, grade: 1, sat: 1, time: 0
  })) u[k] = { value: v };

  const comp = sm(compFs, u);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp);
  const ortho = new THREE.OrthographicCamera();
  const black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide, fog: false });
  const glow = new Map();
  const vp = new THREE.Vector4();
  const tmpClear = new THREE.Color();
  const draw = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(quad, ortho); };
  const pass = (src, dst, x, y, thr) => { blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(x, y); blur.uniforms.thr.value = thr; draw(blur, dst); };

  const maskMat = m => {
    if (m.userData.bloom) return m;
    if (!m.emissive || m.emissiveIntensity <= 0 || m.emissive.getHex() === 0) return black;
    let g = glow.get(m);
    if (!g) glow.set(m, g = new THREE.MeshBasicMaterial({ fog: false }));
    g.color.copy(m.emissive).multiplyScalar(m.emissiveIntensity * 2);
    return g;
  };

  function renderMask(scene, camera) {
    const saved = [];
    const bg = scene.background, fog = scene.fog, flag = camera.userData.reflection, auto = renderer.shadowMap.autoUpdate;
    scene.traverse(o => {
      if (!o.material || Array.isArray(o.material)) return;
      saved.push([o, o.material, o.visible]);
      if (o.material.transparent && !o.material.userData.bloom) o.visible = false;
      else o.material = maskMat(o.material);
    });
    scene.background = null;
    scene.fog = null;
    camera.userData.reflection = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(mask);
    renderer.setClearColor(0, 1);
    renderer.clear();
    renderer.render(scene, camera);
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
    scene.background = bg;
    scene.fog = fog;
    camera.userData.reflection = flag;
    renderer.shadowMap.autoUpdate = auto;
  }

  const api = {
    // Fast path default: 'off' di mobile/coarse, 'low' tanpa bloom di desktop untuk 60 FPS stabil
    quality: coarse ? 'off' : 'low',
    bloom: false,
    strength: 0.65,
    threshold: 0.18,
    fog: true,
    density: 0.00035,
    start: 90,
    fogMul: 1,
    cloud: 0,
    sat: 1,
    grade: 1,
    render(scene, camera) {
      // Split-screen atau kualitas off selalu pakai jalur direct render tercepat (0 overhead postfx)
      if (api.quality === 'off' || camera.userData.split) {
        renderer.info.autoReset = true;
        renderer.render(scene, camera);
        return;
      }
      renderer.info.autoReset = false;
      renderer.info.reset();
      renderer.getViewport(vp);
      const high = api.quality === 'high';
      const pr = renderer.getPixelRatio();
      const w = Math.max(4, Math.round(vp.z * pr));
      const h = Math.max(4, Math.round(vp.w * pr));
      if (main.width !== w || main.height !== h) main.setSize(w, h);
      const samples = (high && !coarse) ? 2 : 0;
      if (main.samples !== samples) { main.samples = samples; main.dispose(); }

      const prev = renderer.getRenderTarget();
      const alpha = renderer.getClearAlpha();
      const clear = renderer.getClearColor(tmpClear);
      renderer.setRenderTarget(main);
      renderer.clear();
      renderer.render(scene, camera);

      if (api.bloom) {
        const s = high ? 2 : 4;
        const W = Math.max(2, (w / s) | 0);
        const H = Math.max(2, (h / s) | 0);
        for (const [t, n] of [[mask, 1], [a, 1], [a2, 1], [b, 2], [b2, 2]]) {
          if (t.width !== ((W / n) | 0) || t.height !== ((H / n) | 0)) t.setSize((W / n) | 0, (H / n) | 0);
        }
        renderMask(scene, camera);
        pass(mask, a2, 1 / W, 0, api.threshold);
        pass(a2, a, 0, 1 / H, 0);
        pass(a, b2, 2 / W, 0, 0);
        pass(b2, b, 0, 2 / H, 0);
      }

      u.bloom.value = api.bloom ? api.strength : 0;
      u.dens.value = api.fog ? api.density * api.fogMul : 0;
      u.cloud.value = api.cloud;
      u.sat.value = api.sat;
      u.grade.value = api.grade;
      u.time.value = (performance.now() / 1000) % 3600;
      u.start.value = api.start;
      u.invVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      camera.getWorldPosition(u.eye.value);
      u.sunDir.value.subVectors(light.sun.position, light.sun.target.position).normalize();
      renderer.setClearColor(clear, alpha);
      draw(comp, prev);
    },
    dispose() {
      [main, mask, a, a2, b, b2, blur, comp, black, quad.geometry, ...glow.values()].forEach(x => x.dispose());
      glow.clear();
    }
  };
  return api;
}
