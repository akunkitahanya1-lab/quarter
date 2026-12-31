import * as THREE from 'https://esm.sh/three@0.180.0';
// Detail khas tiap mobil. l = lampu belakang [x,y,lebar,tinggi], ring = [x,y,jari] (fraksi panel, dicerminkan)
const LOOK = {
  coupe: { a: '#fff4e0', s: [[.3, .08], [.62, .08]], tag: 'SUNSET', l: [[.62, .78, .56, .1], [.62, .58, .56, .1]] },
  rally: { a: '#1746b8', s: [[.1, .12]], side: 'band', num: '07', tag: 'GRAVEL', l: [[.8, .66, .2, .46], [.54, .66, .16, .46]], ant: 1, pods: 1, dirt: 1 },
  supersport: { a: '#0b0f14', s: [[.36, .28]], side: 'slash', tag: 'APEX', l: [[.5, .76, .98, .14]], louvre: 1, fins: 1 },
  compact: { a: '#e4fbff', s: [], side: 'wave', tag: 'AQUA', ring: [[.7, .66, .14], [.36, .66, .09]], ant: 1 },
  hatchback: { a: '#111827', s: [[.04, .1]], side: 'checker', tag: 'STREET', l: [[.87, .62, .15, .66], [.64, .62, .1, .3]], ant: 1 },
  muscle: { a: '#111111', s: [[.22, .2], [.58, .2]], side: 'band', num: '68', tag: 'V8', l: [[.84, .68, .13, .38], [.62, .68, .13, .38], [.4, .68, .13, .38]], louvre: 1 },
  supercar: { a: '#e9c46a', s: [[.44, .02], [.52, .02]], side: 'slash', tag: 'TWIN TURBO', l: [[.5, .86, 1, .05], [.78, .68, .4, .06], [.62, .55, .07, .2]], louvre: 1, fins: 1 },
  suv: { a: '#2f3742', s: [], side: 'clad', tag: 'TRAIL', l: [[.89, .66, .13, .6], [.7, .86, .18, .12]], ant: 1, pods: 1, dirt: 1 }
};
// cache agar tekstur tidak dibuat ulang setiap mobil dibangun
const CACHE = new Map(), memo = (key, make) => CACHE.get(key) || CACHE.set(key, make()).get(key);
const std = o => new THREE.MeshStandardMaterial(o);
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const text = (g, s, x, y, px, c) => { g.fillStyle = c; g.font = `900 ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };

// atlas cat: paruh atas = tampak atas, paruh bawah = tampak samping
const livery = (k, base) => tex(512, 512, g => {
  let seed = k.tag.length * 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  rect(g, base, 0, 0, 512, 512);
  for (const [y, h] of k.s) rect(g, k.a, 0, y * 256, 512, h * 256);
  g.fillStyle = g.strokeStyle = k.a;
  if (k.side === 'band') rect(g, k.a, 0, 392, 512, 26);
  if (k.side === 'clad') rect(g, k.a, 0, 420, 512, 92);
  if (k.side === 'slash') for (let i = 0; i < 4; i++) { g.beginPath(); const x = 90 + i * 34; g.moveTo(x, 450); g.lineTo(x + 70, 340); g.lineTo(x + 86, 340); g.lineTo(x + 16, 450); g.fill(); }
  if (k.side === 'wave') { g.lineWidth = 10; for (const o of [0, 26]) { g.beginPath(); for (let x = 0; x <= 512; x += 8) g.lineTo(x, 390 + o + Math.sin(x / 38) * 16); g.stroke(); } }
  if (k.side === 'checker') for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) rect(g, k.a, i * 16, 390 + j * 16, 16, 16);
  if (k.num) { rect(g, '#fff', 214, 350, 84, 62); text(g, k.num, 256, 383, 48, '#111'); }
  text(g, k.tag, 380, 372, 24, k.a);
  for (let i = 0; i < 260; i++) rect(g, rnd() > .5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.25)', rnd() * 512, rnd() * 512, 1 + rnd() * 9, 1);
  if (k.dirt) for (let i = 0; i < 900; i++) rect(g, 'rgba(84,58,34,.45)', rnd() * 512, 512 - rnd() * rnd() * 110, 2 + rnd() * 5, 2 + rnd() * 4);
});
const fascia = (k, name) => tex(512, 160, g => {
  rect(g, '#0c0e12', 0, 0, 512, 160);
  for (let y = 96; y < 156; y += 8) for (let x = (y % 16) / 2; x < 512; x += 10) rect(g, '#262b33', x, y, 6, 4);
  rect(g, '#e8ecf0', 196, 92, 120, 40); text(g, name.toUpperCase(), 256, 113, 20, '#111');
  rect(g, k.a, 40, 116, 110, 26); text(g, k.tag, 95, 130, 16, k.a === '#111111' || k.a === '#0b0f14' || k.a === '#111827' || k.a === '#2f3742' || k.a === '#1746b8' ? '#fff' : '#111');
  text(g, 'ISLAND RACING', 420, 130, 15, '#aeb8c4');
});

export function decorate(group, { car, W, H, floor, deck, roof, cab: [c0, c1, c2], cw, paint, bake }) {
  const k = LOOK[car.body_style] || LOOK.coupe, skin = group.userData.skin;
  for (const m of [...skin.children]) {
    if (m.material.emissive?.getHex() === 0xff2020) m.visible = false;
    if (m.material !== paint) continue;
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i += 3) {
      const avg = a => Math.abs(n[a](i) + n[a](i + 1) + n[a](i + 2)), ax = avg('getX'), ay = avg('getY'), az = avg('getZ');
      const side = ax > ay && ax > az, right = p.getX(i) + p.getX(i + 1) + p.getX(i + 2) > 0;
      for (let j = i; j < i + 3; j++) {
        const z = p.getZ(j) / (2 * H);
        uv[j * 2] = side ? (right ? .5 - z : .5 + z) : az > ay ? .01 : .5 + z;
        uv[j * 2 + 1] = side ? p.getY(j) / 6 : .5 + .5 * (p.getX(j) / W + .5);
      }
    }
    m.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const hex = paint.color.getHexString();
    m.material = memo(car.body_style + hex, () => { const own = paint.clone(); own.map = livery(k, '#' + hex); own.color.set(0xffffff); return own; });
  }
  const parts = [], add = (geo, mat) => parts.push([geo, mat]);
    const dark = memo('dark', () => std({ color: 0x14171d, roughness: .7, metalness: .2 }));

  const red = memo('red', () => std({ color: 0x8a0f0f, emissive: 0xff2a1a, emissiveIntensity: .9 }));

  const white = memo('white', () => std({ color: 0xfff6d0, emissive: 0xfff0b0, emissiveIntensity: .6 }));

  const box = (w, h, d, x, y, z, m = dark, rx = 0) => add(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), m);
  const PW = W * .82, base = floor + .18, PH = Math.max(.5, deck(-1) - base - .03), back = -H - .08;
  skin.add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PH).rotateY(Math.PI).translate(0, base + PH / 2, back), memo(car.name, () => std({ map: fascia(k, car.name), roughness: .5 }))));
  for (const s of [-1, 1]) {
    for (const [x, y, w, h] of k.l || []) box(w * PW / 2, h * PH, .06, s * x * PW / 2, base + y * PH, back - .03, red);
    for (const [x, y, r] of k.ring || []) add(new THREE.TorusGeometry(r * PW / 2, .045, 8, 24).translate(s * x * PW / 2, base + y * PH, back - .04), red);
  }
  if (k.louvre) for (let i = 1; i <= 4; i++) { const t = i / 5; box(cw * .74, .05, .2, 0, deck(c0) + (roof - deck(c0)) * t + .08, (c0 + (c1 - c0) * t) * H, dark, -.12); }
  if (k.ant) box(.035, 1.1, .035, W * .28, deck(-.75) + .55, -.75 * H);
  if (k.pods) { const z = c2 * H - .15; box(cw * .66, .08, .12, 0, roof + .22, z); for (let i = -1.5; i < 2; i++) box(.26, .2, .14, i * cw * .16, roof + .34, z, white); }
  if (k.fins) for (let i = -2; i <= 2; i++) box(.05, .24, .45, i * W * .11, floor - .04, -H);
  bake(skin, parts);
}
