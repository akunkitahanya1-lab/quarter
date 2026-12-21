import * as THREE from 'https://esm.sh/three@0.180.0';
import {
  toonMat,
  shadeHex,
  makeCarBodyTex,
  makeGlassTex,
  makeWheelTex,
  makeBlobShadowTex
} from './pixel-art.js';
import { getCarById } from './cars.js';

// Per-style structural blueprint: every car has a genuinely distinct 3D silhouette & details.
const SPECS = {
  coupe: {
    w: 4.2, l: 6.95, bodyH: 1.05, clearY: 0.92,
    cabW: 3.25, cabH: 1.02, cabL: 2.95, cabZ: -0.35,
    hoodW: 2.8, hoodH: 0.24, hoodL: 2.35, hoodZ: 1.95,
    wheelW: 0.8, wheelH: 1.25, wheelL: 1.55, wx: 2.15, wz: 2.05,
    spoiler: 'mid', extras: ['stripe']
  },
  rally: {
    w: 4.4, l: 6.85, bodyH: 1.22, clearY: 1.05,
    cabW: 3.55, cabH: 1.15, cabL: 3.3, cabZ: -0.35,
    hoodW: 3.0, hoodH: 0.28, hoodL: 2.0, hoodZ: 2.05,
    wheelW: 0.92, wheelH: 1.42, wheelL: 1.65, wx: 2.25, wz: 2.05,
    spoiler: 'rally', extras: ['fog', 'roofScoop', 'flares']
  },
  supersport: {
    w: 4.55, l: 7.3, bodyH: 0.86, clearY: 0.78,
    cabW: 3.15, cabH: 0.88, cabL: 2.75, cabZ: -0.45,
    hoodW: 3.1, hoodH: 0.2, hoodL: 2.7, hoodZ: 2.05,
    wheelW: 0.95, wheelH: 1.2, wheelL: 1.6, wx: 2.3, wz: 2.25,
    spoiler: 'wide', extras: ['splitter', 'stripe', 'vent']
  },
  compact: {
    w: 3.95, l: 6.25, bodyH: 1.05, clearY: 0.9,
    cabW: 3.15, cabH: 1.02, cabL: 2.85, cabZ: -0.4,
    hoodW: 2.55, hoodH: 0.2, hoodL: 1.85, hoodZ: 1.85,
    wheelW: 0.76, wheelH: 1.18, wheelL: 1.45, wx: 2.02, wz: 1.85,
    spoiler: 'lip', extras: ['stripe']
  },
  hatchback: {
    w: 4.0, l: 6.1, bodyH: 1.16, clearY: 0.95,
    cabW: 3.45, cabH: 1.18, cabL: 3.85, cabZ: -0.95,
    hoodW: 2.7, hoodH: 0.2, hoodL: 1.65, hoodZ: 1.95,
    wheelW: 0.75, wheelH: 1.2, wheelL: 1.45, wx: 2.02, wz: 1.85,
    spoiler: 'roofLip', extras: []
  },
  muscle: {
    w: 4.5, l: 7.45, bodyH: 1.12, clearY: 0.92,
    cabW: 3.35, cabH: 1.0, cabL: 2.65, cabZ: -0.75,
    hoodW: 3.2, hoodH: 0.34, hoodL: 3.1, hoodZ: 1.85,
    wheelW: 1.02, wheelH: 1.38, wheelL: 1.7, wx: 2.3, wz: 2.2,
    spoiler: 'ducktail', extras: ['blower', 'stripe']
  },
  supercar: {
    w: 4.65, l: 7.4, bodyH: 0.8, clearY: 0.72,
    cabW: 3.1, cabH: 0.84, cabL: 2.8, cabZ: -0.2,
    hoodW: 3.25, hoodH: 0.18, hoodL: 2.6, hoodZ: 2.1,
    wheelW: 0.98, wheelH: 1.22, wheelL: 1.65, wx: 2.36, wz: 2.25,
    spoiler: 'gt', extras: ['splitter', 'diffuser', 'vent']
  },
  suv: {
    w: 4.75, l: 7.35, bodyH: 1.55, clearY: 1.42,
    cabW: 4.15, cabH: 1.48, cabL: 4.45, cabZ: -0.95,
    hoodW: 3.65, hoodH: 0.28, hoodL: 2.15, hoodZ: 2.25,
    wheelW: 1.05, wheelH: 1.68, wheelL: 1.85, wx: 2.42, wz: 2.25,
    spoiler: 'none', extras: ['rails', 'bullbar', 'spare']
  }
};

export function buildCarModel(carOrId, colorOverride = null) {
  const car = typeof carOrId === 'string'
    ? getCarById(carOrId)
    : (carOrId && typeof carOrId === 'object' ? carOrId : getCarById('sunray-gt'));
  const rawColor = colorOverride ?? car.color ?? '#ff6b4a';
  const colorHex = typeof rawColor === 'number' ? '#' + rawColor.toString(16).padStart(6, '0') : String(rawColor);
  const darkHex = shadeHex(colorHex, 0.56);
  const liteHex = shadeHex(colorHex, 1.3);
  const spec = SPECS[car.body_style] || SPECS.coupe;

  const g = new THREE.Group();
  g.userData.carId = car.id;
  g.userData.bodyStyle = car.body_style;

  const bodyTex = makeCarBodyTex(colorHex);
  const glassTex = makeGlassTex();
  const wheelTex = makeWheelTex();
  const shadowTex = makeBlobShadowTex();

  const bodyY = spec.clearY + spec.bodyH * 0.5 + 0.14;
  const frontZ = spec.l * 0.5;
  const rearZ = -spec.l * 0.5;
  const roofBaseY = spec.clearY + spec.bodyH + 0.12;

  // Grounded 16-bit pixel blob shadow directly beneath the car
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.w * 1.48, spec.l * 1.34).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.position.set(0, 0.52, 0);
  g.add(shadow);

  // Lower dark chassis skirt (retro ambient occlusion)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.12, 0.48, spec.l + 0.16), toonMat(0x1b1b2f));
  chassis.position.set(0, spec.clearY, 0);
  g.add(chassis);

  // Main sculpted body with pixel racing texture
  const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.bodyH, spec.l), toonMat(0xffffff, { map: bodyTex }));
  body.position.set(0, bodyY, 0);
  g.add(body);

  // Raised hood panel
  const hood = new THREE.Mesh(new THREE.BoxGeometry(spec.hoodW, spec.hoodH, spec.hoodL), toonMat(liteHex));
  hood.position.set(0, roofBaseY + spec.hoodH * 0.35 - 0.08, spec.hoodZ);
  g.add(hood);

  // Optional hood racing stripe
  if (spec.extras.includes('stripe')) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.86, spec.hoodH + 0.03, spec.hoodL + 0.04), new THREE.MeshBasicMaterial({ color: 0xfff4d6 }));
    stripe.position.set(0, hood.position.y + 0.01, spec.hoodZ);
    g.add(stripe);
  }

  // Front bumper + intake grille
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.16, 0.46, 0.55), toonMat(darkHex));
  fBump.position.set(0, spec.clearY + 0.22, frontZ + 0.05);
  g.add(fBump);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.48, 0.32, 0.22), new THREE.MeshBasicMaterial({ color: 0x101320 }));
  grille.position.set(0, spec.clearY + 0.28, frontZ + 0.24);
  g.add(grille);

  // Rear bumper + dual exhaust pipes
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.16, 0.46, 0.5), toonMat(darkHex));
  rBump.position.set(0, spec.clearY + 0.22, rearZ - 0.05);
  g.add(rBump);
  for (const ex of [-spec.w * 0.24, spec.w * 0.24]) {
    const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.48), toonMat(0xc0cad8));
    pipe.position.set(ex, spec.clearY + 0.08, rearZ - 0.22);
    g.add(pipe);
  }

  // Warm pixel headlights (front: +Z)
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff4b0 });
  for (const hx of [-spec.w * 0.34, spec.w * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 0.2), hlMat);
    hl.position.set(hx, bodyY + 0.08, frontZ + 0.06);
    g.add(hl);
  }

  // Glowing ruby pixel taillights (rear: -Z)
  const tailLights = [];
  for (const tx of [-spec.w * 0.34, spec.w * 0.34]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.2), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
    tl.position.set(tx, bodyY + 0.08, rearZ - 0.06);
    g.add(tl);
    tailLights.push(tl);
  }
  g.userData.tailLights = tailLights;

  // Cabin with pixel-reflection glass + simple interior headrests visible through glass
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(spec.cabW, spec.cabH, spec.cabL), toonMat(0xffffff, { map: glassTex }));
  cabin.position.set(0, roofBaseY + spec.cabH * 0.45, spec.cabZ);
  g.add(cabin);

  // Side mirrors
  const mirMat = toonMat(darkHex);
  for (const sx of [-1, 1]) {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.38), mirMat);
    mir.position.set(sx * (spec.cabW * 0.5 + 0.22), roofBaseY + 0.24, spec.cabZ + spec.cabL * 0.28);
    g.add(mir);
  }

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(spec.cabW - 0.16, 0.22, spec.cabL - 0.3), toonMat(liteHex));
  roof.position.set(0, roofBaseY + spec.cabH - 0.02, spec.cabZ);
  g.add(roof);

  // Spoiler variants
  const wingTopY = roofBaseY + (spec.spoiler === 'gt' || spec.spoiler === 'rally' ? 1.0 : 0.65);
  if (spec.spoiler === 'mid' || spec.spoiler === 'wide' || spec.spoiler === 'gt' || spec.spoiler === 'rally') {
    const ww = spec.spoiler === 'gt' ? spec.w + 0.35 : spec.w * 0.96;
    const wd = spec.spoiler === 'gt' ? 1.15 : spec.spoiler === 'rally' ? 1.1 : 0.9;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.24, wd), toonMat(colorHex));
    wing.position.set(0, wingTopY, rearZ + 0.35);
    g.add(wing);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.06, 0.1, 0.18), new THREE.MeshBasicMaterial({ color: 0xfff4d6 }));
    trim.position.set(0, wingTopY + 0.1, rearZ + 0.35 - wd * 0.44);
    g.add(trim);
    const strutH = wingTopY - roofBaseY + 0.2;
    for (const sx of [-spec.w * 0.3, spec.w * 0.3]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.32, strutH, 0.4), toonMat(darkHex));
      strut.position.set(sx, roofBaseY + strutH * 0.42, rearZ + 0.35);
      g.add(strut);
    }
    if (spec.spoiler === 'rally' || spec.spoiler === 'gt') {
      for (const sx of [-ww * 0.5, ww * 0.5]) {
        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, wd + 0.2), toonMat(darkHex));
        plate.position.set(sx, wingTopY - 0.12, rearZ + 0.35);
        g.add(plate);
      }
    }
  } else if (spec.spoiler === 'lip' || spec.spoiler === 'ducktail') {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.92, spec.spoiler === 'ducktail' ? 0.38 : 0.22, 0.5), toonMat(darkHex));
    lip.position.set(0, roofBaseY + 0.16, rearZ + 0.2);
    g.add(lip);
  } else if (spec.spoiler === 'roofLip') {
    const rlip = new THREE.Mesh(new THREE.BoxGeometry(spec.cabW, 0.22, 0.55), toonMat(darkHex));
    rlip.position.set(0, roofBaseY + spec.cabH - 0.02, spec.cabZ - spec.cabL * 0.5 - 0.18);
    g.add(rlip);
  }

  // Unique class extras
  if (spec.extras.includes('fog')) {
    const fogMat = new THREE.MeshBasicMaterial({ color: 0xffe27a });
    for (const fx of [-0.75, 0.75]) {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.24), fogMat);
      fog.position.set(fx, spec.clearY + 0.42, frontZ + 0.28);
      g.add(fog);
    }
  }
  if (spec.extras.includes('roofScoop')) {
    const sc = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.38, 1.0), toonMat(0x1b1b2f));
    sc.position.set(0, roofBaseY + spec.cabH + 0.18, spec.cabZ + 0.35);
    g.add(sc);
  }
  if (spec.extras.includes('blower')) {
    // Classic V8 supercharger scoop popping out of the hood
    const bl = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.56, 1.45), toonMat(0xb8c4d4));
    bl.position.set(0, hood.position.y + 0.36, spec.hoodZ - 0.1);
    g.add(bl);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 0.25), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
    intake.position.set(0, bl.position.y + 0.08, bl.position.z + 0.72);
    g.add(intake);
  }
  if (spec.extras.includes('splitter')) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.34, 0.16, 0.9), toonMat(0x1b1b2f));
    sp.position.set(0, spec.clearY - 0.05, frontZ + 0.28);
    g.add(sp);
  }
  if (spec.extras.includes('diffuser')) {
    const df = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.78, 0.35, 0.55), toonMat(0x141724));
    df.position.set(0, spec.clearY + 0.06, rearZ - 0.18);
    g.add(df);
  }
  if (spec.extras.includes('vent')) {
    for (const sx of [-1, 1]) {
      const vt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 1.25), new THREE.MeshBasicMaterial({ color: 0x151828 }));
      vt.position.set(sx * (spec.w * 0.5 + 0.02), bodyY - 0.02, -0.55);
      g.add(vt);
    }
  }
  if (spec.extras.includes('rails')) {
    for (const sx of [-spec.cabW * 0.38, spec.cabW * 0.38]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, spec.cabL - 0.5), toonMat(0x283244));
      rail.position.set(sx, roofBaseY + spec.cabH + 0.16, spec.cabZ);
      g.add(rail);
    }
  }
  if (spec.extras.includes('bullbar')) {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.68, 0.72, 0.28), toonMat(0xd0d8e4));
    bb.position.set(0, spec.clearY + 0.48, frontZ + 0.36);
    g.add(bb);
  }
  if (spec.extras.includes('spare')) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.62), toonMat(0xffffff, { map: wheelTex }));
    sp.position.set(0, bodyY + 0.15, rearZ - 0.34);
    g.add(sp);
  }

  // 4 TRUE ROUND cylindrical wheels with tread, sidewall, alloy rim & steering pivots
  const tireMat = toonMat(0x202433);
  const sideMat = toonMat(0x161926);
  const rimMat = toonMat(0xffffff, { map: wheelTex });
  const capMat = toonMat(0xdce6f5);
  const wheels = [];
  const frontPivots = [];
  for (const x of [-spec.wx, spec.wx]) {
    for (const z of [-spec.wz, spec.wz]) {
      const isRearMuscle = spec.extras.includes('blower') && z < 0;
      const isFront = z > 0;
      const radius = (spec.wheelH * 0.56) * (isRearMuscle ? 1.12 : 1);
      const width = spec.wheelW * (isRearMuscle ? 1.24 : 1.04);

      const pivot = new THREE.Group();
      // Sit wheel firmly on road plane (placeCar puts car group at y = -0.22)
      pivot.position.set(x, Math.max(radius + 0.34, spec.clearY + 0.06), z);

      const spinGroup = new THREE.Group();
      // Round tire rubber cylinder
      const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, [tireMat, sideMat, sideMat]);
      spinGroup.add(tire);

      // Round alloy rim slightly proud of sidewall
      const rimGeo = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.08, 12);
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      spinGroup.add(rim);

      // Center hub nut
      const hubGeo = new THREE.CylinderGeometry(radius * 0.2, radius * 0.2, width + 0.14, 8);
      hubGeo.rotateZ(Math.PI / 2);
      const hub = new THREE.Mesh(hubGeo, capMat);
      spinGroup.add(hub);

      // Visual spoke bar so rotation reads clearly while driving
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.11, radius * 1.12, radius * 0.2), capMat);
      spinGroup.add(spoke);

      pivot.add(spinGroup);
      g.add(pivot);
      wheels.push(spinGroup);
      if (isFront) frontPivots.push(pivot);
    }
  }
  g.userData.wheels = wheels;
  g.userData.frontPivots = frontPivots;

  return g;
}
