// 2D Retro 16-Bit Pixel Art Racing Showroom & 8-Car Three-Quarter Sprite Engine
// Renders strictly integer-snapped pixel art with imageSmoothingEnabled = false.

import { isManualCar } from './cars.js';

function hexToRgb(hex) {
  const h = String(hex || '#ff6b4a').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbHex(r, g, b) {
  const cl = v => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [cl(r), cl(g), cl(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

// 5-tier retro pixel paint palette: dark, shadow, base, mid, highlight
export function paintRamp(hex) {
  const [r, g, b] = hexToRgb(hex);
  return {
    dark:   rgbHex(r * 0.42, g * 0.38, b * 0.48), // cool dark outline/underside
    shadow: rgbHex(r * 0.66, g * 0.64, b * 0.72), // shaded lower body
    base:   rgbHex(r * 0.94, g * 0.94, b * 0.94), // primary coat
    mid:    rgbHex(r * 1.08 + 10, g * 1.06 + 8, b * 1.04 + 6), // upper lit panel
    hi:     rgbHex(r * 1.25 + 48, g * 1.22 + 44, b * 1.18 + 38) // crisp specular highlight
  };
}

// Integer pixel rect helper
function R(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(x | 0, y | 0, w | 0, h | 0);
}

// Draw a detailed 16-bit tire & rim (distinct rim style per car)
function drawWheel(g, cx, cy, rad, rimStyle, tireW = 1, rotPhase = 0) {
  const r = Math.round(rad);
  const w = Math.max(0, tireW | 0);
  // Outer dark tire outline
  R(g, cx - r - w, cy - r + 2, (r + w) * 2 + 1, r * 2 - 3, '#10121e');
  R(g, cx - r + 1 - w, cy - r, (r + w) * 2 - 1, r * 2 + 1, '#10121e');
  // Rubber tire mid-tone + top tread highlight
  R(g, cx - r + 1, cy - r + 1, r * 2 - 1, r * 2 - 1, '#262b3b');
  R(g, cx - r + 2, cy - r + 1, r * 2 - 3, 2, '#3d455c');
  // Tire sidewall shadow
  R(g, cx - r + 1, cy + r - 3, r * 2 - 1, 2, '#181b28');
  // Wheel inner well shadow
  const ir = Math.max(4, r - 4);
  R(g, cx - ir, cy - ir + 1, ir * 2 + 1, ir * 2 - 1, '#1b1e2e');
  R(g, cx - ir + 1, cy - ir, ir * 2 - 1, ir * 2 + 1, '#1b1e2e');

  // Distinct alloy rim styles
  const rimCol = rimStyle === 'gold' ? '#ffd23f' : (rimStyle === 'dark' ? '#9cb0c9' : '#e4ecf7');
  const rimSh = rimStyle === 'gold' ? '#b88318' : (rimStyle === 'dark' ? '#5c6b80' : '#96a5ba');

  // Rim outer lip
  R(g, cx - ir + 1, cy - ir + 1, ir * 2 - 1, ir * 2 - 1, rimSh);
  R(g, cx - ir + 2, cy - ir + 2, ir * 2 - 3, ir * 2 - 3, '#23283b');

  // Rotating spoke pattern (subtle step rotation)
  const sp = (rotPhase | 0) % 2;
  if (rimStyle === 'multi' || rimStyle === 'sport') {
    R(g, cx - ir + 2, cy - 1 + sp, ir * 2 - 3, 2, rimCol);
    R(g, cx - 1 + sp, cy - ir + 2, 2, ir * 2 - 3, rimCol);
    R(g, cx - ir + 3, cy - ir + 3, 2, 2, rimCol);
    R(g, cx + ir - 4, cy + ir - 4, 2, 2, rimCol);
    R(g, cx + ir - 4, cy - ir + 3, 2, 2, rimCol);
    R(g, cx - ir + 3, cy + ir - 4, 2, 2, rimCol);
  } else if (rimStyle === 'rally' || rimStyle === 'gold') {
    R(g, cx - ir + 2, cy - ir + 2, ir * 2 - 3, ir * 2 - 3, rimCol);
    // Rally cooling holes
    R(g, cx - 3, cy - 3, 2, 2, '#1b1e2e');
    R(g, cx + 2, cy - 3, 2, 2, '#1b1e2e');
    R(g, cx - 3, cy + 2, 2, 2, '#1b1e2e');
    R(g, cx + 2, cy + 2, 2, 2, '#1b1e2e');
  } else if (rimStyle === 'suv') {
    R(g, cx - ir + 2, cy - 1, ir * 2 - 3, 3, rimCol);
    R(g, cx - 1, cy - ir + 2, 3, ir * 2 - 3, rimCol);
    R(g, cx - ir + 3, cy - ir + 3, 3, 3, rimSh);
    R(g, cx + ir - 5, cy + ir - 5, 3, 3, rimSh);
  } else {
    // Classic 5-spoke / star alloy
    R(g, cx - ir + 2, cy, ir * 2 - 3, 2, rimCol);
    R(g, cx - 1, cy - ir + 2, 2, ir * 2 - 3, rimCol);
    R(g, cx - 3, cy - 3, 2, 2, rimSh);
    R(g, cx + 2, cy - 3, 2, 2, rimSh);
  }
  // Center hub + crisp top highlight
  R(g, cx - 1, cy - 1, 3, 3, '#10121e');
  R(g, cx, cy, 1, 1, '#ffffff');
  R(g, cx - ir + 2, cy - ir + 1, Math.max(2, ir - 1), 1, '#ffffff');
}

// Per-car silhouette & styling configuration in 160x76 sprite space
// Facing RIGHT-FORWARD three-quarter side view: rear on left, front/nose on right!
const CAR_BLUEPRINTS = {
  'sunray-gt': { // Coral Red Sport Coupe
    rim: 'sport', wheelR: 11, rearX: 39, frontX: 116, wheelY: 57,
    bodyTop: 34, bodyBot: 54, bodyL: 16, bodyR: 141,
    cabL: 42, cabR: 98, cabTop: 19, spoiler: 'sport',
    stripe: '#fff4d6', grille: true, mirrorX: 88, mirrorY: 31
  },
  'monsoon-x': { // Golden Yellow Rally Car
    rim: 'gold', wheelR: 12, rearX: 40, frontX: 115, wheelY: 56,
    bodyTop: 32, bodyBot: 52, bodyL: 18, bodyR: 140,
    cabL: 38, cabR: 98, cabTop: 17, spoiler: 'rally',
    stripe: '#1b1b2f', fog: true, scoop: true, flares: true, mirrorX: 90, mirrorY: 29
  },
  'viper-r': { // Emerald Green Low Super Sport
    rim: 'multi', wheelR: 11, rearX: 38, frontX: 118, wheelY: 58,
    bodyTop: 38, bodyBot: 55, bodyL: 14, bodyR: 145,
    cabL: 44, cabR: 100, cabTop: 24, spoiler: 'wide',
    stripe: '#c9ffe0', splitter: true, vent: true, mirrorX: 92, mirrorY: 34
  },
  'reef-rs': { // Ocean Blue Compact Sport
    rim: 'sport', wheelR: 10, rearX: 45, frontX: 112, wheelY: 57,
    bodyTop: 35, bodyBot: 54, bodyL: 24, bodyR: 134,
    cabL: 44, cabR: 96, cabTop: 21, spoiler: 'lip',
    stripe: '#d9f6ff', mirrorX: 88, mirrorY: 32
  },
  'palm-gt': { // Lime Green Sport Hatchback
    rim: 'dark', wheelR: 10, rearX: 43, frontX: 113, wheelY: 57,
    bodyTop: 34, bodyBot: 54, bodyL: 23, bodyR: 133,
    cabL: 29, cabR: 96, cabTop: 17, spoiler: 'roofLip',
    hatch: true, mirrorX: 89, mirrorY: 31
  },
  'storm-v8': { // Orange Muscle Car with Blower
    rim: 'dark', wheelR: 12, rearX: 37, frontX: 119, wheelY: 57,
    bodyTop: 35, bodyBot: 54, bodyL: 14, bodyR: 145,
    cabL: 38, cabR: 88, cabTop: 21, spoiler: 'ducktail',
    stripe: '#1b1b2f', blower: true, tireW: 2, mirrorX: 80, mirrorY: 32
  },
  'blaze-x': { // Electric Blue Aerodynamic Supercar
    rim: 'multi', wheelR: 11, rearX: 37, frontX: 120, wheelY: 58,
    bodyTop: 39, bodyBot: 55, bodyL: 12, bodyR: 147,
    cabL: 46, cabR: 104, cabTop: 24, spoiler: 'gt',
    stripe: '#7ff3ff', splitter: true, vent: true, mirrorX: 96, mirrorY: 34
  },
  'titan-suv': { // Silver Gray Tall Sport SUV
    rim: 'suv', wheelR: 13, rearX: 41, frontX: 117, wheelY: 55,
    bodyTop: 29, bodyBot: 49, bodyL: 20, bodyR: 140,
    cabL: 24, cabR: 98, cabTop: 12, spoiler: 'none',
    rails: true, bullbar: true, spare: true, tireW: 2, mirrorX: 91, mirrorY: 27
  }
};

// Draw a full detailed 2D three-quarter pixel car sprite onto a 160x76 area
export function drawCarSprite(g, car, ox = 0, oy = 0, opts = {}) {
  const { rotPhase = 0, shimmerX = -1, lightsOn = true } = opts;
  const bp = CAR_BLUEPRINTS[car.id] || CAR_BLUEPRINTS['sunray-gt'];
  const p = paintRamp(car.color || '#ff6b4a');
  const out = '#10121e';

  g.save();
  g.translate(ox | 0, oy | 0);

  // Far-side depth wheels peeking out slightly on the right-front/rear bottom
  R(g, bp.frontX - 6, bp.wheelY - 1, 14, bp.wheelR + 2, '#0c0e18');
  R(g, bp.rearX - 6, bp.wheelY - 1, 14, bp.wheelR + 2, '#0c0e18');

  // --- Spoiler (behind body) ---
  if (bp.spoiler === 'sport' || bp.spoiler === 'wide') {
    R(g, bp.bodyL - 2, bp.bodyTop - 10, 14, 4, out);
    R(g, bp.bodyL - 1, bp.bodyTop - 9, 12, 2, p.mid);
    R(g, bp.bodyL - 1, bp.bodyTop - 9, 12, 1, p.hi);
    R(g, bp.bodyL + 3, bp.bodyTop - 6, 3, 7, p.dark);
  } else if (bp.spoiler === 'rally') {
    R(g, bp.bodyL - 3, bp.bodyTop - 14, 15, 6, out);
    R(g, bp.bodyL - 2, bp.bodyTop - 13, 13, 4, p.base);
    R(g, bp.bodyL - 2, bp.bodyTop - 13, 13, 1, p.hi);
    R(g, bp.bodyL + 1, bp.bodyTop - 8, 4, 9, p.dark);
  } else if (bp.spoiler === 'gt') {
    R(g, bp.bodyL - 5, bp.bodyTop - 15, 18, 5, out);
    R(g, bp.bodyL - 4, bp.bodyTop - 14, 16, 3, '#1b1b2f');
    R(g, bp.bodyL - 4, bp.bodyTop - 14, 16, 1, '#7ff3ff');
    R(g, bp.bodyL + 2, bp.bodyTop - 10, 3, 11, '#262b3b');
  } else if (bp.spoiler === 'ducktail') {
    R(g, bp.bodyL - 2, bp.bodyTop - 6, 10, 6, out);
    R(g, bp.bodyL - 1, bp.bodyTop - 5, 8, 4, p.mid);
    R(g, bp.bodyL - 1, bp.bodyTop - 5, 8, 1, p.hi);
  } else if (bp.spoiler === 'lip') {
    R(g, bp.bodyL - 1, bp.bodyTop - 4, 8, 4, out);
    R(g, bp.bodyL, bp.bodyTop - 3, 6, 2, p.hi);
  }

  // --- Rear spare tire (Titan SUV) ---
  if (bp.spare) {
    R(g, bp.bodyL - 7, bp.bodyTop + 2, 8, 16, out);
    R(g, bp.bodyL - 6, bp.bodyTop + 3, 6, 14, '#262b3b');
    R(g, bp.bodyL - 5, bp.bodyTop + 5, 2, 10, '#3d455c');
  }

  // --- Cabin / Greenhouse silhouette (3/4 depth) ---
  const cW = bp.cabR - bp.cabL;
  const cH = bp.bodyTop - bp.cabTop + 2;
  R(g, bp.cabL - 2, bp.cabTop, cW + 10, cH, out);
  // Roof top painted highlight
  R(g, bp.cabL + 4, bp.cabTop + 1, cW - 10, 4, p.mid);
  R(g, bp.cabL + 5, bp.cabTop + 1, cW - 12, 2, p.hi);
  // Roof rails (SUV)
  if (bp.rails) {
    R(g, bp.cabL + 5, bp.cabTop - 3, cW - 14, 2, '#2d3345');
    R(g, bp.cabL + 7, bp.cabTop - 1, 2, 2, '#2d3345');
    R(g, bp.cabR - 14, bp.cabTop - 1, 2, 2, '#2d3345');
  }
  // Roof scoop (Rally)
  if (bp.scoop) {
    R(g, bp.cabL + 22, bp.cabTop - 3, 12, 4, out);
    R(g, bp.cabL + 23, bp.cabTop - 2, 10, 2, '#1b1b2f');
  }
  // Roof lip spoiler (Hatchback)
  if (bp.spoiler === 'roofLip') {
    R(g, bp.cabL - 5, bp.cabTop, 7, 3, out);
    R(g, bp.cabL - 4, bp.cabTop + 1, 5, 1, p.hi);
  }

  // Glass windows: deep navy base + crisp diagonal sky reflection pixels + interior headrest silhouette
  R(g, bp.cabL + 2, bp.cabTop + 4, cW - 2, cH - 5, '#13233b');
  // Subtle seat headrests inside cabin
  R(g, bp.cabL + 10, bp.cabTop + 7, 6, 7, '#222638');
  R(g, bp.cabL + 28, bp.cabTop + 7, 6, 7, '#222638');
  // B-pillar separating front/rear side glass
  R(g, bp.cabL + Math.floor(cW * 0.45), bp.cabTop + 4, 3, cH - 4, '#10121e');
  // Diagonal glass reflection clusters
  R(g, bp.cabL + 6, bp.cabTop + 5, 5, cH - 8, '#4aa8ff');
  R(g, bp.cabL + 7, bp.cabTop + 5, 2, cH - 10, '#c7f5ff');
  R(g, bp.cabR - 14, bp.cabTop + 5, 6, cH - 7, '#4aa8ff');
  R(g, bp.cabR - 12, bp.cabTop + 5, 3, cH - 9, '#d6f9ff');
  // Front windshield angled edge highlight (3/4 view)
  R(g, bp.cabR - 3, bp.cabTop + 4, 6, cH - 4, '#1d3654');
  R(g, bp.cabR - 1, bp.cabTop + 5, 3, cH - 6, '#7ff3ff');

  // --- Main Car Body (5-tier pixel shading!) ---
  const bW = bp.bodyR - bp.bodyL;
  const bH = bp.bodyBot - bp.bodyTop;
  // Outer crisp outline
  R(g, bp.bodyL - 1, bp.bodyTop - 1, bW + 3, bH + 3, out);
  // Base coat
  R(g, bp.bodyL, bp.bodyTop, bW + 1, bH + 1, p.base);
  // Upper lit shoulder + hood highlight
  R(g, bp.bodyL + 2, bp.bodyTop, bW - 2, 5, p.mid);
  R(g, bp.bodyL + 6, bp.bodyTop, bW - 14, 2, p.hi);
  // Front hood angled bright plane (3/4 perspective cue)
  R(g, bp.cabR + 2, bp.bodyTop + 1, bp.bodyR - bp.cabR - 6, 4, p.hi);
  // Shaded lower body panel
  R(g, bp.bodyL, bp.bodyBot - 6, bW + 1, 6, p.shadow);
  // Bottom rocker / side skirt AO shadow
  R(g, bp.bodyL + 1, bp.bodyBot - 2, bW - 1, 3, p.dark);

  // Racing stripe across hood/side
  if (bp.stripe) {
    R(g, bp.bodyL + 2, bp.bodyTop + 8, bW - 8, 2, bp.stripe);
    R(g, bp.cabR + 6, bp.bodyTop, 10, 3, bp.stripe);
  }

  // Sweeping paint shimmer highlight animation
  if (shimmerX >= 0) {
    const sx = bp.bodyL + ((shimmerX * bW) | 0);
    if (sx > bp.bodyL + 4 && sx < bp.bodyR - 8) {
      g.save();
      g.globalAlpha = 0.55;
      R(g, sx, bp.bodyTop + 1, 5, bH - 4, '#ffffff');
      R(g, sx + 5, bp.bodyTop + 2, 2, bH - 6, '#e6f9ff');
      g.restore();
    }
  }

  // Wide fender flares (Rally / Muscle)
  if (bp.flares) {
    R(g, bp.rearX - 15, bp.bodyBot - 11, 30, 5, p.dark);
    R(g, bp.frontX - 15, bp.bodyBot - 11, 30, 5, p.dark);
  }

  // Side intake vent (Super Sport / Supercar)
  if (bp.vent) {
    R(g, bp.cabL + 4, bp.bodyTop + 6, 12, 7, out);
    R(g, bp.cabL + 6, bp.bodyTop + 8, 8, 1, p.dark);
    R(g, bp.cabL + 6, bp.bodyTop + 10, 8, 1, p.dark);
  }

  // Door seam & handle pixel details
  R(g, bp.cabL + 4, bp.bodyTop + 2, 1, bH - 5, p.dark);
  R(g, bp.cabR - 6, bp.bodyTop + 2, 1, bH - 5, p.dark);
  R(g, bp.cabL + 10, bp.bodyTop + 6, 5, 2, out);
  R(g, bp.cabL + 11, bp.bodyTop + 6, 3, 1, p.hi);

  // V8 Blower supercharger scoop on hood (Storm V8)
  if (bp.blower) {
    R(g, bp.cabR + 10, bp.bodyTop - 8, 22, 9, out);
    R(g, bp.cabR + 11, bp.bodyTop - 7, 20, 7, '#a8b6c8');
    R(g, bp.cabR + 11, bp.bodyTop - 7, 20, 2, '#eef5ff');
    R(g, bp.cabR + 27, bp.bodyTop - 6, 4, 4, '#ff3b3b');
  }

  // Front Bumper, Grille & Splitter
  R(g, bp.bodyR - 8, bp.bodyBot - 8, 11, 9, out);
  R(g, bp.bodyR - 7, bp.bodyBot - 7, 9, 7, '#1d2233');
  R(g, bp.bodyR - 4, bp.bodyBot - 5, 6, 3, '#0b0d17');
  if (bp.splitter) {
    R(g, bp.bodyR - 6, bp.bodyBot, 13, 3, out);
    R(g, bp.bodyR - 5, bp.bodyBot + 1, 11, 1, '#7ff3ff');
  }
  // Bullbar (Titan SUV)
  if (bp.bullbar) {
    R(g, bp.bodyR, bp.bodyTop + 5, 5, bH - 3, out);
    R(g, bp.bodyR + 1, bp.bodyTop + 6, 3, bH - 5, '#dce5f0');
  }
  // Rally fog lights
  if (bp.fog) {
    R(g, bp.bodyR - 1, bp.bodyBot - 11, 4, 4, '#ffe27a');
    R(g, bp.bodyR, bp.bodyBot - 10, 2, 2, '#ffffff');
  }

  // Rear Bumper & Exhaust pipe
  R(g, bp.bodyL - 2, bp.bodyBot - 6, 9, 7, out);
  R(g, bp.bodyL - 1, bp.bodyBot - 5, 7, 5, '#1d2233');
  R(g, bp.bodyL - 4, bp.bodyBot - 2, 4, 3, '#b8c4d4');

  // Headlight (front-right) with crisp glowing beam halo when lightsOn
  R(g, bp.bodyR - 9, bp.bodyTop + 4, 10, 5, out);
  R(g, bp.bodyR - 8, bp.bodyTop + 5, 8, 3, lightsOn ? '#fff2a0' : '#b8b08a');
  if (lightsOn) {
    R(g, bp.bodyR - 6, bp.bodyTop + 5, 4, 2, '#ffffff');
    g.save();
    g.globalAlpha = 0.22;
    g.fillStyle = '#fff5b8';
    g.beginPath();
    g.moveTo(bp.bodyR + 1, bp.bodyTop + 4);
    g.lineTo(bp.bodyR + 24, bp.bodyTop - 4);
    g.lineTo(bp.bodyR + 24, bp.bodyTop + 16);
    g.lineTo(bp.bodyR + 1, bp.bodyTop + 9);
    g.closePath();
    g.fill();
    g.restore();
  }

  // Taillight (rear-left)
  R(g, bp.bodyL - 1, bp.bodyTop + 3, 7, 5, out);
  R(g, bp.bodyL, bp.bodyTop + 4, 5, 3, '#ff3b3b');
  R(g, bp.bodyL + 1, bp.bodyTop + 4, 2, 1, '#ff9a9a');

  // Side mirror with mount, housing, top highlight, bottom shadow
  R(g, bp.mirrorX - 1, bp.mirrorY, 7, 5, out);
  R(g, bp.mirrorX, bp.mirrorY + 1, 5, 2, p.hi);
  R(g, bp.mirrorX, bp.mirrorY + 3, 5, 1, p.dark);

  // Dark wheel arches cut out cleanly before drawing the facing wheels
  for (const wx of [bp.rearX, bp.frontX]) {
    R(g, wx - bp.wheelR - 2, bp.wheelY - bp.wheelR - 1, (bp.wheelR + 2) * 2 + 1, bp.wheelR + 4, '#10121e');
  }

  // Facing wheels (left & right)
  drawWheel(g, bp.rearX, bp.wheelY, bp.wheelR, bp.rim, bp.tireW || 1, rotPhase);
  drawWheel(g, bp.frontX, bp.wheelY, bp.wheelR, bp.rim, bp.tireW || 1, rotPhase);

  g.restore();
}

// Draw full 2D Retro 16-Bit Racing Showroom (280 x 148 crisp pixel canvas)
export function drawShowroom(canvas, car, state = {}) {
  if (!canvas || !car) return;
  const W = 280, H = 148;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const g = canvas.getContext('2d');
  g.imageSmoothingEnabled = false;
  const t = state.time || 0;
  const slideX = Math.round(state.slideX || 0);
  const bobY = Math.round(Math.sin(t * 4.5) * 0.8);
  const blink = Math.sin(t * 3.1) > -0.7;
  const shimmer = ((t * 0.55) % 2.4) < 1.0 ? ((t * 0.55) % 2.4) : -1;
  const pxOff = Math.round(Math.sin(t * 0.6) * 2);

  // --- Sky & Tropical Island through big showroom window ---
  R(g, 0, 0, W, H, '#1b1d30');
  // Window frame area
  const winX = 84, winY = 18, winW = 112, winH = 52;
  R(g, winX, winY, winW, 12, '#2b8ff0');
  R(g, winX, winY + 12, winW, 12, '#5cc0ff');
  R(g, winX, winY + 24, winW, 10, '#a8e4ff');
  // Sun disc
  R(g, winX + 82 + pxOff, winY + 6, 12, 12, '#ffd23f');
  R(g, winX + 84 + pxOff, winY + 8, 8, 8, '#fff4b0');
  // Distant ocean & island mountain silhouette
  R(g, winX, winY + 34, winW, 18, '#1fa6c8');
  for (let x = winX + 4; x < winX + winW - 8; x += 14) {
    R(g, x + ((t * 6) | 0) % 10, winY + 38, 6, 1, '#b5f4ff');
  }
  R(g, winX + 10, winY + 24, 34, 14, '#2a9a4a');
  R(g, winX + 16, winY + 18, 22, 10, '#4fd16a');
  // Small window palm silhouette
  R(g, winX + 20, winY + 10, 2, 16, '#5c3c24');
  R(g, winX + 14, winY + 9, 14, 3, '#1f7a37');
  R(g, winX + 16, winY + 7, 10, 2, '#4fd16a');

  // --- Showroom Wall & Racing Stripes ---
  // Left wall
  R(g, 0, 0, winX, 94, '#28304d');
  R(g, winX + winW, 0, W - (winX + winW), 94, '#28304d');
  R(g, 0, 0, W, winY, '#212740');
  R(g, 0, winY + winH, W, 24, '#28304d');
  // Wall horizontal accent racing stripes
  R(g, 0, 74, W, 4, '#ff5a3c');
  R(g, 0, 78, W, 3, '#ffd23f');
  R(g, 0, 81, W, 2, '#fff4d6');
  // Window mullions & dark border
  R(g, winX - 3, winY - 3, winW + 6, 3, '#121524');
  R(g, winX - 3, winY + winH, winW + 6, 4, '#121524');
  R(g, winX - 3, winY, 3, winH, '#121524');
  R(g, winX + winW, winY, 3, winH, '#121524');
  R(g, winX + 36, winY, 3, winH, '#121524');
  R(g, winX + 74, winY, 3, winH, '#121524');

  // --- Left Wall Decor: Tire Rack & Poster ---
  // Framed racing poster
  R(g, 14, 20, 28, 36, '#121524');
  R(g, 16, 22, 24, 32, '#fff4d6');
  R(g, 16, 22, 24, 14, '#35d0f0');
  R(g, 18, 32, 20, 6, '#ff5a3c');
  R(g, 20, 42, 16, 3, '#1b1b2f');
  R(g, 20, 47, 12, 2, '#e8590c');
  // Tire rack
  R(g, 50, 28, 26, 4, '#5e6b85');
  R(g, 50, 50, 26, 4, '#5e6b85');
  R(g, 50, 28, 2, 46, '#3b4559');
  R(g, 74, 28, 2, 46, '#3b4559');
  for (let i = 0; i < 3; i++) {
    R(g, 53 + i * 7, 32, 6, 18, '#161926');
    R(g, 54 + i * 7, 34, 4, 14, '#2d3345');
    R(g, 53 + i * 7, 54, 6, 18, '#161926');
    R(g, 54 + i * 7, 56, 4, 14, '#2d3345');
  }

  // --- Right Wall Decor: Red Mechanic Toolbox & Stat Board ---
  // Wall stat board
  R(g, 206, 22, 32, 26, '#121524');
  R(g, 208, 24, 28, 22, '#0f2230');
  R(g, 211, 28, 18, 2, '#4ddb7a');
  R(g, 211, 33, 22, 2, '#ffd23f');
  R(g, 211, 38, 14, 2, '#ff6b4a');
  // Red toolbox
  R(g, 244, 48, 26, 44, '#121524');
  R(g, 246, 50, 22, 40, '#e63e30');
  R(g, 246, 50, 22, 4, '#ff7366');
  for (let y = 57; y < 86; y += 7) {
    R(g, 248, y, 18, 5, '#b8251a');
    R(g, 253, y + 2, 8, 1, '#fff4d6');
  }

  // --- Retro Neon Sign: ISLAND RACING ---
  R(g, 74, 2, 132, 13, '#101222');
  R(g, 76, 4, 128, 9, blink ? '#1a2342' : '#141930');
  R(g, 76, 4, 128, 1, blink ? '#7ff3ff' : '#326878');
  R(g, 76, 12, 128, 1, blink ? '#ff6b4a' : '#783424');
  g.fillStyle = blink ? '#ffd23f' : '#9c7c22';
  g.font = 'bold 7px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ISLAND RACING', 140, 9);

  // --- Showroom Checkered Floor ---
  const floorY = 94;
  R(g, 0, floorY, W, H - floorY, '#23283d');
  for (let y = floorY; y < H; y += 9) {
    const row = Math.floor((y - floorY) / 9);
    const cellW = 14 + row * 2;
    for (let x = -16; x < W + 16; x += cellW) {
      const col = Math.floor((x + 16) / cellW);
      if ((row + col) % 2 === 0) {
        R(g, x, y, cellW, 9, row < 2 ? '#3a425c' : '#434d6b');
      }
    }
  }
  // Decorative floor lane stripe under the stage
  R(g, 18, 128, W - 36, 3, '#ffd23f');
  R(g, 18, 131, W - 36, 2, '#ff5a3c');

  // --- Overhead Spotlights & Stepped Pixel Light Cones ---
  const spots = [76, 140, 204];
  for (const sx of spots) {
    R(g, sx - 6, 14, 12, 4, '#121524');
    R(g, sx - 4, 18, 8, 2, blink ? '#fff5b8' : '#b8a872');
    g.save();
    g.globalAlpha = blink ? 0.09 : 0.04;
    g.fillStyle = '#fff6c2';
    g.beginPath();
    g.moveTo(sx - 5, 20);
    g.lineTo(sx - 34, 130);
    g.lineTo(sx + 34, 130);
    g.lineTo(sx + 5, 20);
    g.closePath();
    g.fill();
    g.restore();
  }

  // --- Hard-edged stepped pixel shadow under the car ---
  const carX = 60 + slideX;
  const carY = 58 + bobY;
  R(g, carX + 12, 118, 136, 8, '#0c0e18');
  R(g, carX + 20, 126, 120, 4, '#111424');
  R(g, carX + 28, 115, 104, 3, '#0c0e18');

  // --- Hero 2D Pixel Car Sprite ---
  drawCarSprite(g, car, carX, carY, {
    rotPhase: Math.floor(t * 2.5),
    shimmerX: shimmer,
    lightsOn: true
  });

  // Crisp subtle floor rim tint reflecting car color
  g.save();
  g.globalAlpha = 0.16;
  R(g, carX + 26, 128, 108, 4, car.color || '#ff6b4a');
  g.restore();
}

// Render a crisp 2D thumbnail sprite for catalog cards
export function createCarThumbCanvas(car, w = 160, h = 76) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.className = 'gmini-cvs';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  // Crisp retro card backdrop
  R(g, 0, 0, w, 46, '#2b3452');
  R(g, 0, 46, w, 3, '#ff5a3c');
  R(g, 0, 49, w, 2, '#ffd23f');
  R(g, 0, 51, w, h - 51, '#3b425c');
  R(g, 20, 62, 120, 7, '#121524');
  drawCarSprite(g, car, 0, 4, { rotPhase: 0, shimmerX: -1, lightsOn: true });
  return c;
}
