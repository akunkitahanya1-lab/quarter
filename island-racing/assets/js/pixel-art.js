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

export function toonMat(color, opts = {}) {
  const { steps, gradientMap, ...o } = opts;
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...o });
}

export function makePixelTex(w, h, draw, { repeatX = 1, repeatY = 1, wrap = true, transparent = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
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
