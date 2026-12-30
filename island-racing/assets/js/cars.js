// Authoritative 8-car catalog for Island Racing (3 Manual + 5 Automatic)
// Keeps existing IDs (sunray-gt, monsoon-x, reef-rs) for seamless migration.
// Each car now has distinct engine torque curve, gear ratios, final drive, mass, and throttle response.

export const CARS = [
  // ---- MANUAL TRANSMISSION (3) ----
  {
    id: 'sunray-gt',
    name: 'Sunray GT',
    class: 'Sport',
    transmission: 'manual',
    top_speed: 188,
    acceleration: 8.2,
    handling: 7.8,
    color: '#ff6b4a',
    color_name: 'Coral Red',
    body_style: 'coupe',
    engine_profile: 'sport',
    description: 'Sporty, seimbang, cocok untuk pemula.',
    engine: {
      idleRpm: 900, redlineRpm: 7200, maxRpm: 7600,
      peakTorque: 315, mass: 1260, wheelRadius: 0.32, finalDrive: 3.92,
      gearRatios: [3.62, 2.38, 1.68, 1.26, 1.00, 0.82], reverseRatio: 3.45,
      torqueCurve: [0.68, 0.86, 1.00, 0.96, 0.86, 0.62],
      throttleResponse: 11.5, engineBrake: 5.8, shiftTime: 0.14
    }
  },
  {
    id: 'monsoon-x',
    name: 'Monsoon X',
    class: 'Rally',
    transmission: 'manual',
    top_speed: 194,
    acceleration: 7.4,
    handling: 7.2,
    color: '#f2c12e',
    color_name: 'Golden Yellow',
    body_style: 'rally',
    engine_profile: 'rally',
    description: 'Kuat, stabil, cocok untuk tikungan dan lintasan menantang.',
    engine: {
      idleRpm: 950, redlineRpm: 6800, maxRpm: 7200,
      peakTorque: 375, mass: 1350, wheelRadius: 0.34, finalDrive: 4.05,
      gearRatios: [3.75, 2.48, 1.74, 1.28, 1.02, 0.84], reverseRatio: 3.50,
      torqueCurve: [0.76, 0.94, 1.00, 0.92, 0.78, 0.56],
      throttleResponse: 10.5, engineBrake: 6.4, shiftTime: 0.15
    }
  },
  {
    id: 'viper-r',
    name: 'Viper R',
    class: 'Super Sport',
    transmission: 'manual',
    top_speed: 215,
    acceleration: 8.8,
    handling: 8.0,
    color: '#1eb96e',
    color_name: 'Emerald Green',
    body_style: 'supersport',
    engine_profile: 'supersport',
    description: 'Cepat, responsif, membutuhkan keterampilan perpindahan gigi.',
    engine: {
      idleRpm: 1050, redlineRpm: 8200, maxRpm: 8600,
      peakTorque: 455, mass: 1310, wheelRadius: 0.33, finalDrive: 3.85,
      gearRatios: [3.50, 2.30, 1.62, 1.22, 0.97, 0.79], reverseRatio: 3.35,
      torqueCurve: [0.64, 0.84, 0.98, 1.00, 0.92, 0.68],
      throttleResponse: 13.5, engineBrake: 6.6, shiftTime: 0.12
    }
  },

  // ---- AUTOMATIC TRANSMISSION (5) ----
  {
    id: 'reef-rs',
    name: 'Reef RS',
    class: 'Sport',
    transmission: 'automatic',
    top_speed: 178,
    acceleration: 8.8,
    handling: 9.1,
    color: '#2e9bd8',
    color_name: 'Ocean Blue',
    body_style: 'compact',
    engine_profile: 'sport',
    description: 'Mudah dikendalikan dan stabil.',
    engine: {
      idleRpm: 850, redlineRpm: 7000, maxRpm: 7400,
      peakTorque: 295, mass: 1210, wheelRadius: 0.31, finalDrive: 3.98,
      gearRatios: [3.65, 2.38, 1.68, 1.26, 1.00, 0.82], reverseRatio: 3.40,
      torqueCurve: [0.72, 0.90, 1.00, 0.95, 0.84, 0.60],
      throttleResponse: 12.5, engineBrake: 5.2, shiftTime: 0.16
    }
  },
  {
    id: 'palm-gt',
    name: 'Palm GT',
    class: 'Street',
    transmission: 'automatic',
    top_speed: 165,
    acceleration: 7.8,
    handling: 8.5,
    color: '#76d63c',
    color_name: 'Lime Green',
    body_style: 'hatchback',
    engine_profile: 'street',
    description: 'Ringan dan nyaman dikendarai.',
    engine: {
      idleRpm: 820, redlineRpm: 6500, maxRpm: 6900,
      peakTorque: 245, mass: 1120, wheelRadius: 0.30, finalDrive: 4.10,
      gearRatios: [3.70, 2.42, 1.70, 1.27, 1.01, 0.84], reverseRatio: 3.48,
      torqueCurve: [0.75, 0.92, 1.00, 0.92, 0.78, 0.56],
      throttleResponse: 11.8, engineBrake: 4.8, shiftTime: 0.17
    }
  },
  {
    id: 'storm-v8',
    name: 'Storm V8',
    class: 'Muscle',
    transmission: 'automatic',
    top_speed: 205,
    acceleration: 9.0,
    handling: 7.0,
    color: '#ff8826',
    color_name: 'Orange',
    body_style: 'muscle',
    engine_profile: 'muscle',
    description: 'Akselerasi kuat, menantang saat menikung.',
    engine: {
      idleRpm: 750, redlineRpm: 6200, maxRpm: 6600,
      peakTorque: 540, mass: 1520, wheelRadius: 0.35, finalDrive: 3.58,
      gearRatios: [3.55, 2.30, 1.60, 1.20, 0.96, 0.78], reverseRatio: 3.30,
      torqueCurve: [0.84, 0.98, 1.00, 0.90, 0.74, 0.52],
      throttleResponse: 13.0, engineBrake: 6.2, shiftTime: 0.18
    }
  },
  {
    id: 'blaze-x',
    name: 'Blaze X',
    class: 'Supercar',
    transmission: 'automatic',
    top_speed: 225,
    acceleration: 9.2,
    handling: 8.7,
    color: '#2c78ff',
    color_name: 'Electric Blue',
    body_style: 'supercar',
    engine_profile: 'supercar',
    description: 'Cepat, aerodinamis, dan sangat responsif.',
    engine: {
      idleRpm: 1000, redlineRpm: 8600, maxRpm: 9000,
      peakTorque: 590, mass: 1350, wheelRadius: 0.34, finalDrive: 3.72,
      gearRatios: [3.48, 2.26, 1.58, 1.18, 0.94, 0.76], reverseRatio: 3.25,
      torqueCurve: [0.68, 0.88, 0.99, 1.00, 0.94, 0.72],
      throttleResponse: 14.5, engineBrake: 6.0, shiftTime: 0.12
    }
  },
  {
    id: 'titan-suv',
    name: 'Titan SUV',
    class: 'SUV',
    transmission: 'automatic',
    top_speed: 175,
    acceleration: 7.5,
    handling: 7.8,
    color: '#adb8c4',
    color_name: 'Silver Gray',
    body_style: 'suv',
    engine_profile: 'suv',
    description: 'Stabil dengan bodi besar dan ground clearance tinggi.',
    engine: {
      idleRpm: 780, redlineRpm: 5900, maxRpm: 6300,
      peakTorque: 445, mass: 1780, wheelRadius: 0.38, finalDrive: 3.88,
      gearRatios: [3.82, 2.52, 1.76, 1.30, 1.02, 0.85], reverseRatio: 3.55,
      torqueCurve: [0.82, 0.97, 1.00, 0.88, 0.72, 0.48],
      throttleResponse: 10.0, engineBrake: 6.5, shiftTime: 0.20
    }
  }
];

export function getCarById(id) {
  return CARS.find(c => c.id === id) || CARS[0];
}

// Merge Supabase rows cleanly with local car metadata (transmission, body_style, engine_profile, description, engine)
export function mergeCarCatalog(remoteCars = []) {
  const byId = new Map(CARS.map(c => [c.id, { ...c }]));
  for (const r of remoteCars || []) {
    if (!r || !r.id) continue;
    const base = byId.get(r.id) || {};
    byId.set(r.id, {
      ...base,
      ...r,
      transmission: String(r.transmission || base.transmission || 'automatic').toLowerCase() === 'manual' ? 'manual' : 'automatic',
      body_style: r.body_style || base.body_style || 'coupe',
      engine_profile: r.engine_profile || base.engine_profile || 'sport',
      description: r.description || base.description || '',
      engine: r.engine ? { ...(base.engine || {}), ...r.engine } : base.engine
    });
  }
  return Array.from(byId.values());
}

export const isManualCar = (car) => String(car?.transmission || '').toLowerCase() === 'manual';
