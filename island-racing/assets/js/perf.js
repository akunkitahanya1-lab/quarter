// Kualitas grafis ULTRA/HIGH/MEDIUM/LOW/AUTO (dioptimasi untuk target 60 FPS).
// Panel debug: buka dengan ?perf atau tombol F3.
const coarse = matchMedia('(pointer: coarse)').matches;
const L = {
  ultra:  { pr: 2, post: 'high', bloom: true,  light: 'high', water: 'high', rain: 1 },
  high:   { pr: coarse ? 1.6  : 1.75, post: 'low',  bloom: true, light: 'low',  water: 'low',  rain: 0.5 },
  medium: { pr: 1.25, post: 'off',  bloom: false, light: 'off',  water: 'off',  rain: 0.3 },
  low:    { pr: 1,                    post: 'off',  bloom: false, light: 'off',  water: 'off',  rain: 0 }
};

let mode = 'auto';
let level = 'high';
let cur = null;
let raf = 0;
let el = null;
let info = null;
let t0 = 0;
let n = 0;
let good = 0;
let changed = 0;
let total = 0;
let frames = 0;

try {
  const s = localStorage.getItem('ir-quality');
  if (s === 'auto' || L[s]) mode = s;
} catch {}
if (mode !== 'auto') level = mode;

export const pixelRatio = () => {
  const g = typeof window !== 'undefined' ? window.__irSettings?.graphics : null;
  let maxPr = (g && Number.isFinite(g.renderScale)) ? g.renderScale : L[level].pr;
  return Math.min(devicePixelRatio || 1, Math.max(0.5, maxPr));
};

function apply() {
  const s = cur;
  const g = typeof window !== 'undefined' ? window.__irSettings?.graphics : null;
  const baseQ = L[level];
  let q = g ? {
    pr: g.renderScale || baseQ.pr,
    post: g.postProcessing ? (g.shadowQuality === 'high' ? 'high' : 'low') : 'off',
    bloom: g.preset === 'ultra',
    light: g.lightingQuality || baseQ.light,
    water: g.waterQuality || baseQ.water,
    rain: Number.isFinite(g.rainDensity) ? g.rainDensity / 100 : baseQ.rain
  } : { ...baseQ };
  if (!s) return;
  if (s.post) {
    s.post.quality = q.post;
    s.post.bloom = q.bloom;
    s.post.fog = false;   // kabut post-processing membuat gambar terlihat buram
  }
  if (s.light) {
    s.light.setQuality(q.light);
    s.light.flag();
  }
  if (s.water) s.water.setQuality(q.water);
  s.scene.traverse(o => {
    const g = o.geometry;
    if (o.isLineSegments && g?.attributes?.tip) {
      g.setDrawRange(0, Math.floor((g.attributes.tip.count * q.rain) / 2) * 2);
    }
  });
  s.resize();
}

function set(l) {
  if (!L[l]) return;
  level = l;
  changed = performance.now();
  good = 0;
  if (cur) apply();
}

function tick(now) {
  if (!cur || cur.disposed) {
    cur = null;
    raf = 0;
    t0 = 0;
    return;
  }
  raf = requestAnimationFrame(tick);
  if (!t0) {
    t0 = now;
    n = 0;
    return;
  }
  n++;
  const dur = now - t0;
  if (dur < 1000) return;

  const fps = (n * 1000) / dur;
  t0 = now;
  frames += n;
  total += dur;
  n = 0;

  // jendela > 3 detik = tab tidak aktif, abaikan
  if (mode === 'auto' && !document.hidden && dur < 3000 && now - changed > 3000) {
    good = fps >= 58 ? good + 1 : 0;
    if (fps < 52 && level !== 'low') {
      const next = level === 'ultra' ? 'high' : (level === 'high' ? 'medium' : 'low');
      set(next);
    } else if (good >= 6 && level !== 'high' && level !== 'ultra') {
      const next = level === 'low' ? 'medium' : 'high';
      set(next);
    }
  }

  if (info && el && !el.hidden) {
    const r = cur.renderer;
    const i = r.info;
    const c = r.domElement;
    const avg = total > 0 ? (frames * 1000) / total : fps;
    info.textContent =
      `FPS ${fps.toFixed(0)} (rata2 ${avg.toFixed(0)}), ${(1000 / Math.max(1, fps)).toFixed(1)} ms\n` +
      `Draw call ${i.render.calls}, segitiga ${i.render.triangles}\n` +
      `Geometri ${i.memory.geometries}, tekstur ${i.memory.textures}\n` +
      `${mode} > ${level}, ${c.width}x${c.height}\n` +
      `Post ${cur.post?.quality || 'off'}, Bayangan ${cur.light?.quality || 'off'}, Refleksi ${cur.water?.quality || 'off'}, Hujan ${Math.round(L[level].rain * 100)}%`;
  }
}

export function attach(scene) {
  if (cur === scene) return;
  cur = scene;
  queueMicrotask(() => {
    if (cur === scene && !scene.disposed) {
      apply();
      if (!raf) raf = requestAnimationFrame(tick);
    }
  });
}

function panel() {
  if (el) {
    el.hidden = !el.hidden;
    return;
  }
  el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:env(safe-area-inset-top,8px);z-index:99999;background:rgba(10,16,32,0.88);color:#fff;font:11px monospace;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);';
  info = document.createElement('pre');
  info.style.margin = '0 0 6px';
  info.textContent = 'Mulai balapan untuk melihat data';
  el.append(info);
  for (const m of ['ultra', 'high', 'medium', 'low', 'auto']) {
    const b = document.createElement('button');
    b.textContent = m.toUpperCase();
    b.style.cssText = 'margin:2px;padding:4px 7px;border-radius:4px;border:1px solid rgba(255,255,255,0.25);background:#1b2848;color:#fff;cursor:pointer;font:10px monospace;';
    b.onclick = () => {
      mode = m;
      try { localStorage.setItem('ir-quality', m); } catch {}
      if (m !== 'auto') set(m);
      b.blur();
    };
    el.append(b);
  }
  document.body.append(el);
}

addEventListener('keydown', e => {
  if (e.code === 'F3') {
    e.preventDefault();
    panel();
  }
});
if (new URLSearchParams(location.search).has('perf')) panel();

if (typeof window !== 'undefined') window.__irApplyGraphics = () => { if (cur) apply(); };
