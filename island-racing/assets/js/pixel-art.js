import * as THREE from 'https://esm.sh/three@0.180.0';

/* ==========================================================================
   Island Racing — 16-Bit Pixel Art Procedural Texture & Shading System
   All textures use NearestFilter, no mipmaps, ordered pixel clusters.
   ========================================================================== */

let _toonGrad3 = null;
let _toonGrad4 = null;

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

export function shadeHex(hex, factor) {
  const c = new THREE.Color(hex);
  c.r = Math.max(0, Math.min(1, c.r * factor));
  c.g = Math.max(0, Math.min(1, c.g * factor));
  c.b = Math.max(0, Math.min(1, c.b * factor));
  return '#' + c.getHexString();
}

export function makeToonGradient(steps = 4) {
  if (steps === 3 && _toonGrad3) return _toonGrad3;
  if (steps !== 3 && _toonGrad4) return _toonGrad4;
  const vals = steps === 3 ? [105, 190, 255] : [82, 148, 212, 255];
  const data = new Uint8Array(vals.length * 4);
  for (let i = 0; i < vals.length; i++) {
    data[i * 4] = vals[i];
    data[i * 4 + 1] = vals[i];
    data[i * 4 + 2] = vals[i];
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, vals.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  if (steps === 3) _toonGrad3 = tex;
  else _toonGrad4 = tex;
  return tex;
}

export function toonMat(color, opts = {}) {
  const { steps, gradientMap, ...o } = opts;
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...o });
}

export function makePixelTex(w, h, draw, { repeatX = 1, repeatY = 1, wrap = true, transparent = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  } else {
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
  }
  t.repeat.set(repeatX, repeatY);
  t.needsUpdate = true;
  return t;
}

/* ---------- Deterministic pseudo-random for ordered pixel clusters ---------- */
function hash2(x, y, s = 0) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* ---------- Road Asphalt Texture (ordered grain + cracks + shoulder shading) ---------- */
export function makeRoadTex(baseHex = '#3b4157', repeatX = 1, repeatY = 18) {
  const dark = shadeHex(baseHex, 0.72);
  const mid = baseHex;
  const lite = shadeHex(baseHex, 1.24);
  const seam = shadeHex(baseHex, 0.56);
  return makePixelTex(32, 32, (g) => {
    g.fillStyle = mid;
    g.fillRect(0, 0, 32, 32);

    // Subtle edge AO shading bands
    g.fillStyle = dark;
    g.fillRect(0, 0, 2, 32);
    g.fillRect(30, 0, 2, 32);

    // Tire wear tracks (ordered 2px wide slightly lighter/darker strips)
    g.fillStyle = shadeHex(baseHex, 0.88);
    g.fillRect(6, 0, 5, 32);
    g.fillRect(21, 0, 5, 32);

    // Controlled pixel-cluster tarmac speckles
    for (let y = 0; y < 32; y += 2) {
      for (let x = 2; x < 30; x += 2) {
        const r = hash2(x, y, 7);
        if (r > 0.84) {
          g.fillStyle = lite;
          g.fillRect(x, y, 2, 1);
        } else if (r < 0.16) {
          g.fillStyle = dark;
          g.fillRect(x, y, 2, 1);
        }
      }
    }

    // Crisp retro micro-crack cluster
    g.fillStyle = seam;
    g.fillRect(11, 5, 1, 3);
    g.fillRect(12, 7, 2, 1);
    g.fillRect(13, 8, 1, 2);
    g.fillRect(23, 19, 1, 2);
    g.fillRect(24, 20, 2, 1);
  }, { repeatX, repeatY });
}

/* ---------- Grass / Turf Pixel Tile ---------- */
export function makeGrassTex(baseHex = '#3fae5a', repeatX = 28, repeatY = 28) {
  const dark = shadeHex(baseHex, 0.72);
  const lite = shadeHex(baseHex, 1.28);
  const bloom = '#ffd23f';
  return makePixelTex(32, 32, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 32, 32);

    // Ordered checkerboard dither band for rich retro depth
    for (let y = 0; y < 32; y += 4) {
      for (let x = 0; x < 32; x += 4) {
        if (((x + y) / 4) % 2 === 0) {
          g.fillStyle = shadeHex(baseHex, 0.92);
          g.fillRect(x, y, 4, 4);
        }
      }
    }

    // Grass blade clusters (tufts)
    const tufts = [[4, 6], [14, 3], [24, 10], [8, 20], [20, 24], [28, 18], [2, 27]];
    for (const [tx, ty] of tufts) {
      g.fillStyle = dark;
      g.fillRect(tx, ty + 2, 4, 1);
      g.fillStyle = lite;
      g.fillRect(tx, ty, 1, 2);
      g.fillRect(tx + 2, ty - 1, 1, 3);
      g.fillRect(tx + 3, ty + 1, 1, 1);
    }

    // Tiny rare flower pixel cluster
    g.fillStyle = bloom;
    g.fillRect(16, 14, 1, 1);
    g.fillStyle = '#ffffff';
    g.fillRect(27, 5, 1, 1);
  }, { repeatX, repeatY });
}

/* ---------- Sand / Beach Pixel Tile ---------- */
export function makeSandTex(baseHex = '#f0d796', repeatX = 24, repeatY = 24) {
  const dark = shadeHex(baseHex, 0.84);
  const lite = shadeHex(baseHex, 1.12);
  return makePixelTex(32, 32, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 32, 32);

    // Wind ripple bands
    for (let y = 2; y < 32; y += 6) {
      g.fillStyle = lite;
      g.fillRect(0, y, 14, 1);
      g.fillRect(18, y + 1, 12, 1);
      g.fillStyle = dark;
      g.fillRect(1, y + 1, 12, 1);
      g.fillRect(19, y + 2, 10, 1);
    }

    // Small ordered pebble clusters
    const pebs = [[6, 12], [22, 7], [13, 25], [27, 21]];
    for (const [px, py] of pebs) {
      g.fillStyle = dark;
      g.fillRect(px, py + 1, 2, 1);
      g.fillStyle = lite;
      g.fillRect(px, py, 1, 1);
    }
  }, { repeatX, repeatY });
}

/* ---------- Ocean Wave Pixel Tile (scrollable UV!) ---------- */
export function makeOceanTex(baseHex = '#1fa6c8', repeatX = 48, repeatY = 48) {
  const deep = shadeHex(baseHex, 0.72);
  const mid = baseHex;
  const cyan = shadeHex(baseHex, 1.24);
  const foam = '#d8f8ff';
  return makePixelTex(32, 32, (g) => {
    g.fillStyle = mid;
    g.fillRect(0, 0, 32, 32);

    // Layered horizontal wave troughs
    for (let y = 0; y < 32; y += 8) {
      g.fillStyle = deep;
      g.fillRect(0, y, 32, 2);
      g.fillStyle = cyan;
      g.fillRect(2, y + 3, 12, 1);
      g.fillRect(18, y + 5, 11, 1);
      g.fillStyle = foam;
      g.fillRect(4, y + 2, 5, 1);
      g.fillRect(21, y + 4, 4, 1);
    }

    // Secondary crest highlights
    g.fillStyle = '#ffffff';
    g.fillRect(6, 2, 2, 1);
    g.fillRect(22, 20, 2, 1);
  }, { repeatX, repeatY });
}

/* ---------- Palm Bark & Frond Textures ---------- */
export function makeBarkTex() {
  return makePixelTex(8, 16, (g) => {
    g.fillStyle = '#805637';
    g.fillRect(0, 0, 8, 16);
    for (let y = 0; y < 16; y += 4) {
      g.fillStyle = '#5a3a24';
      g.fillRect(0, y, 8, 1);
      g.fillStyle = '#a3714b';
      g.fillRect(1, y + 1, 5, 1);
      g.fillStyle = '#6c472d';
      g.fillRect(6, y + 1, 2, 3);
    }
  }, { repeatX: 1, repeatY: 2 });
}

export function makeLeafTex(baseHex = '#2d8059') {
  const dark = shadeHex(baseHex, 0.65);
  const lite = shadeHex(baseHex, 1.38);
  return makePixelTex(16, 16, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 16, 16);
    // Center vein + layered leaf ridges
    g.fillStyle = dark;
    g.fillRect(0, 7, 16, 2);
    for (let x = 0; x < 16; x += 4) {
      g.fillStyle = dark;
      g.fillRect(x, 0, 1, 6);
      g.fillRect(x + 2, 10, 1, 6);
      g.fillStyle = lite;
      g.fillRect(x + 1, 1, 2, 3);
      g.fillRect(x + 3, 11, 1, 4);
    }
    // Bright sunlit tip pixels
    g.fillStyle = '#7de36a';
    g.fillRect(0, 0, 2, 2);
    g.fillRect(14, 0, 2, 2);
  }, { repeatX: 1, repeatY: 1 });
}

/* ---------- Mountain / Rock Cliff Texture ---------- */
export function makeRockTex(baseHex = '#5f9fd6') {
  const dark = shadeHex(baseHex, 0.68);
  const lite = shadeHex(baseHex, 1.25);
  return makePixelTex(16, 16, (g) => {
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      g.fillStyle = y % 8 === 0 ? lite : dark;
      g.fillRect(0, y, 16, 1);
      g.fillStyle = shadeHex(baseHex, 0.85);
      g.fillRect((y * 3) % 12, y + 2, 4, 2);
    }
  }, { repeatX: 2, repeatY: 2 });
}

/* ---------- Car Body / Glass / Wheel Pixel Textures ---------- */
export function makeCarBodyTex(colorHex = '#e85b45') {
  const dark = shadeHex(colorHex, 0.62);
  const mid = shadeHex(colorHex, 1.0);
  const lite = shadeHex(colorHex, 1.32);
  const stripe = '#fff4d6';
  const accent = '#1b1b2f';
  return makePixelTex(32, 32, (g) => {
    // Base paint
    g.fillStyle = mid;
    g.fillRect(0, 0, 32, 32);

    // Lower body AO shadow band
    g.fillStyle = dark;
    g.fillRect(0, 25, 32, 7);

    // Top highlight reflection band
    g.fillStyle = lite;
    g.fillRect(0, 0, 32, 4);
    g.fillRect(2, 5, 28, 2);

    // Twin racing stripe
    g.fillStyle = stripe;
    g.fillRect(12, 0, 3, 32);
    g.fillRect(17, 0, 3, 32);

    // Crisp panel seams
    g.fillStyle = accent;
    g.fillRect(0, 10, 32, 1);
    g.fillRect(0, 22, 32, 1);
    g.fillRect(7, 10, 1, 13);
    g.fillRect(24, 10, 1, 13);

    // Door handles / side vent pixel details
    g.fillStyle = dark;
    g.fillRect(9, 13, 3, 1);
    g.fillRect(20, 13, 3, 1);
  }, { repeatX: 1, repeatY: 1, wrap: false });
}

export function makeGlassTex() {
  return makePixelTex(16, 16, (g) => {
    g.fillStyle = '#1d3654';
    g.fillRect(0, 0, 16, 16);
    // Bright pixel reflection diagonal
    g.fillStyle = '#5bc0eb';
    g.fillRect(2, 2, 4, 10);
    g.fillRect(6, 0, 3, 6);
    g.fillStyle = '#b9f3ff';
    g.fillRect(3, 2, 2, 6);
    g.fillRect(10, 3, 2, 8);
    // Bottom window frame shadow
    g.fillStyle = '#0e1929';
    g.fillRect(0, 14, 16, 2);
  }, { repeatX: 1, repeatY: 1, wrap: false });
}

export function makeWheelTex() {
  return makePixelTex(16, 16, (g) => {
    g.fillStyle = '#181c28';
    g.fillRect(0, 0, 16, 16);
    // Tire tread grooves
    g.fillStyle = '#2d3345';
    for (let y = 1; y < 16; y += 3) {
      g.fillRect(0, y, 16, 1);
    }
    // Bright alloy hub rim cluster
    g.fillStyle = '#8b9ab2';
    g.fillRect(4, 4, 8, 8);
    g.fillStyle = '#dde6f2';
    g.fillRect(5, 5, 6, 6);
    g.fillStyle = '#1b1b2f';
    g.fillRect(7, 7, 2, 2);
  }, { repeatX: 1, repeatY: 1, wrap: false });
}

/* ---------- Soft-Stepped Retro Pixel Blob Shadow ---------- */
let _shadowTex = null;
export function makeBlobShadowTex() {
  if (_shadowTex) return _shadowTex;
  _shadowTex = makePixelTex(16, 16, (g) => {
    g.clearRect(0, 0, 16, 16);
    // Crisp stepped oval pixel shadow
    g.fillStyle = 'rgba(18, 18, 36, 0.42)';
    g.fillRect(4, 1, 8, 14);
    g.fillRect(2, 3, 12, 10);
    g.fillRect(1, 5, 14, 6);
    g.fillStyle = 'rgba(18, 18, 36, 0.62)';
    g.fillRect(4, 4, 8, 8);
  }, { repeatX: 1, repeatY: 1, wrap: false, transparent: true });
  return _shadowTex;
}

/* ---------- Start/Finish Checkered Flag Banner ---------- */
export function makeCheckerTex(w = 16, h = 4) {
  return makePixelTex(w, h, (g) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        g.fillStyle = (x + y) % 2 ? '#1b1b2f' : '#fff4d6';
        g.fillRect(x, y, 1, 1);
      }
    }
  }, { repeatX: 1, repeatY: 1, wrap: false });
}

export function makeArchBannerTex() {
  return makePixelTex(32, 8, (g) => {
    // Red & yellow top/bottom trim + crisp checker middle
    g.fillStyle = '#ff5a3c';
    g.fillRect(0, 0, 32, 1);
    g.fillRect(0, 7, 32, 1);
    g.fillStyle = '#ffd23f';
    g.fillRect(0, 1, 32, 1);
    g.fillRect(0, 6, 32, 1);
    for (let y = 2; y < 6; y++) {
      for (let x = 0; x < 32; x++) {
        g.fillStyle = (x + y) % 2 ? '#1b1b2f' : '#ffffff';
        g.fillRect(x, y, 1, 1);
      }
    }
  }, { repeatX: 1, repeatY: 1, wrap: false });
}
