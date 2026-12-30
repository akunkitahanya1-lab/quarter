// Unique 16-bit pixel-art racing steering wheels for all 8 Island Racing cars.
// Pure SVG string generator (crispEdges) — zero emojis, zero generic placeholders.

const BASE_DARK = '#111524';
const RIM_DARK = '#1e2438';
const RIM_MID = '#323b56';
const RIM_HI = '#4e5b80';
const ALUM_DARK = '#6f7b96';
const ALUM_MID = '#9ca8c2';
const ALUM_HI = '#d6e0f0';

function sunrayWheel() {
  // Sport 3-spoke: Coral Red 12-o'clock marker, brushed aluminum spokes, racing center hub
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <!-- Outer Rim -->
    <circle cx="48" cy="48" r="40" fill="none" stroke="${BASE_DARK}" stroke-width="14"/>
    <circle cx="48" cy="48" r="40" fill="none" stroke="${RIM_DARK}" stroke-width="10"/>
    <circle cx="48" cy="48" r="40" fill="none" stroke="${RIM_MID}" stroke-width="6"/>
    <!-- Top rim highlight & Coral Red 12-o'clock marker -->
    <path d="M 24 18 A 38 38 0 0 1 72 18" fill="none" stroke="${RIM_HI}" stroke-width="3"/>
    <rect x="44" y="3" width="8" height="10" fill="#ff6b4a"/>
    <rect x="45" y="4" width="6" height="3" fill="#ffa894"/>
    <!-- Grip textures -->
    <path d="M 10 38 A 40 40 0 0 0 10 58" fill="none" stroke="#ff6b4a" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M 86 38 A 40 40 0 0 1 86 58" fill="none" stroke="#ff6b4a" stroke-width="2" stroke-dasharray="3 3"/>
    <!-- 3 Brushed Aluminum Spokes -->
    <polygon points="10,44 38,44 38,54 10,54" fill="${ALUM_DARK}"/>
    <polygon points="12,45 36,45 36,49 12,49" fill="${ALUM_HI}"/>
    <polygon points="86,44 58,44 58,54 86,54" fill="${ALUM_DARK}"/>
    <polygon points="84,45 60,45 60,49 84,49" fill="${ALUM_HI}"/>
    <polygon points="41,58 55,58 53,86 43,86" fill="${ALUM_DARK}"/>
    <polygon points="43,59 53,59 52,82 44,82" fill="${ALUM_MID}"/>
    <rect x="46" y="64" width="4" height="12" fill="${BASE_DARK}"/>
    <!-- Center Hub -->
    <circle cx="48" cy="48" r="15" fill="${BASE_DARK}"/>
    <circle cx="48" cy="48" r="12" fill="${RIM_DARK}"/>
    <circle cx="48" cy="48" r="9" fill="#ff6b4a"/>
    <circle cx="48" cy="48" r="6" fill="${BASE_DARK}"/>
    <rect x="45" y="45" width="6" height="2" fill="#ffd23f"/>
    <rect x="47" y="47" width="4" height="2" fill="#ffd23f"/>
    <rect x="45" y="49" width="6" height="2" fill="#ffd23f"/>
  </svg>`;
}

function monsoonWheel() {
  // Rally 3-spoke: Deep-dish Golden Yellow tape, chunky thick grip, perforated rally spokes
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <circle cx="48" cy="48" r="39" fill="none" stroke="${BASE_DARK}" stroke-width="16"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#22201d" stroke-width="12"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#3a3630" stroke-width="7"/>
    <!-- Thick Golden Yellow rally marker tape -->
    <rect x="42" y="1" width="12" height="13" fill="#f2c12e"/>
    <rect x="43" y="2" width="10" height="4" fill="#ffe878"/>
    <!-- Reinforced rugged thumb grips -->
    <rect x="4" y="34" width="8" height="20" fill="#181820"/>
    <rect x="84" y="34" width="8" height="20" fill="#181820"/>
    <rect x="5" y="37" width="6" height="2" fill="#f2c12e"/>
    <rect x="85" y="37" width="6" height="2" fill="#f2c12e"/>
    <!-- Perforated Rally Spokes -->
    <rect x="11" y="43" width="28" height="12" fill="#2c3244"/>
    <rect x="14" y="44" width="22" height="3" fill="${ALUM_MID}"/>
    <circle cx="20" cy="50" r="2.5" fill="${BASE_DARK}"/>
    <circle cx="29" cy="50" r="2.5" fill="${BASE_DARK}"/>
    <rect x="57" y="43" width="28" height="12" fill="#2c3244"/>
    <rect x="60" y="44" width="22" height="3" fill="${ALUM_MID}"/>
    <circle cx="67" cy="50" r="2.5" fill="${BASE_DARK}"/>
    <circle cx="76" cy="50" r="2.5" fill="${BASE_DARK}"/>
    <rect x="41" y="57" width="14" height="29" fill="#2c3244"/>
    <circle cx="48" cy="69" r="3" fill="${BASE_DARK}"/>
    <circle cx="48" cy="79" r="2.5" fill="${BASE_DARK}"/>
    <!-- Bolted Rally Center Pad -->
    <circle cx="48" cy="48" r="16" fill="${BASE_DARK}"/>
    <circle cx="48" cy="48" r="13" fill="#2a2d3a"/>
    <rect x="40" y="41" width="16" height="14" fill="#f2c12e"/>
    <rect x="42" y="43" width="12" height="10" fill="${BASE_DARK}"/>
    <!-- X emblem -->
    <rect x="44" y="45" width="2" height="2" fill="#f2c12e"/>
    <rect x="50" y="45" width="2" height="2" fill="#f2c12e"/>
    <rect x="47" y="47" width="2" height="2" fill="#f2c12e"/>
    <rect x="44" y="49" width="2" height="2" fill="#f2c12e"/>
    <rect x="50" y="49" width="2" height="2" fill="#f2c12e"/>
    <!-- Horn bolts -->
    <rect x="38" y="38" width="2" height="2" fill="${ALUM_HI}"/>
    <rect x="56" y="38" width="2" height="2" fill="${ALUM_HI}"/>
    <rect x="38" y="56" width="2" height="2" fill="${ALUM_HI}"/>
    <rect x="56" y="56" width="2" height="2" fill="${ALUM_HI}"/>
  </svg>`;
}

function viperWheel() {
  // Performance Flat-Bottom: D-shape rim, Emerald Green accents, shift LED strip, hex hub
  const dOuter = "M 22 81 A 39 39 0 1 1 74 81 L 68 85 L 28 85 Z";
  const dInner = "M 22 81 A 39 39 0 1 1 74 81 L 68 85 L 28 85 Z";
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <!-- Flat-bottom D-shape rim -->
    <path d="${dOuter}" fill="none" stroke="${BASE_DARK}" stroke-width="14" stroke-linejoin="round"/>
    <path d="${dInner}" fill="none" stroke="#18202c" stroke-width="10" stroke-linejoin="round"/>
    <path d="${dInner}" fill="none" stroke="#2d3b4f" stroke-width="5" stroke-linejoin="round"/>
    <!-- Emerald Green sport stripe + flat bottom trim -->
    <rect x="43" y="3" width="10" height="9" fill="#1eb96e"/>
    <rect x="30" y="81" width="36" height="4" fill="#1eb96e"/>
    <!-- Top Shift LED Bar -->
    <rect x="31" y="14" width="34" height="5" fill="${BASE_DARK}"/>
    <rect x="33" y="15" width="4" height="3" fill="#1eb96e"/>
    <rect x="39" y="15" width="4" height="3" fill="#1eb96e"/>
    <rect x="45" y="15" width="6" height="3" fill="#ffd23f"/>
    <rect x="53" y="15" width="4" height="3" fill="#ff9a2e"/>
    <rect x="59" y="15" width="4" height="3" fill="#ff4d4f"/>
    <!-- Carbon twin-blade spokes -->
    <polygon points="10,43 38,44 38,53 10,55" fill="#1b2636"/>
    <rect x="13" y="46" width="22" height="3" fill="#1eb96e"/>
    <polygon points="86,43 58,44 58,53 86,55" fill="#1b2636"/>
    <rect x="61" y="46" width="22" height="3" fill="#1eb96e"/>
    <polygon points="41,58 55,58 57,82 39,82" fill="#1b2636"/>
    <polygon points="45,62 51,62 52,80 44,80" fill="${ALUM_DARK}"/>
    <!-- Hexagonal Viper Hub -->
    <polygon points="48,32 62,40 62,56 48,64 34,56 34,40" fill="${BASE_DARK}"/>
    <polygon points="48,35 59,41 59,55 48,61 37,55 37,41" fill="#233042"/>
    <polygon points="48,40 55,44 55,52 48,56 41,52 41,44" fill="#1eb96e"/>
    <rect x="46" y="44" width="4" height="8" fill="${BASE_DARK}"/>
  </svg>`;
}

function reefWheel() {
  // Compact Sport Modern 3-spoke: Ocean Blue top ring & sculpted silver Y-spokes
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <circle cx="48" cy="48" r="38" fill="none" stroke="${BASE_DARK}" stroke-width="13"/>
    <circle cx="48" cy="48" r="38" fill="none" stroke="#1e2a40" stroke-width="9"/>
    <circle cx="48" cy="48" r="38" fill="none" stroke="#2f4264" stroke-width="5"/>
    <path d="M 32 13 A 38 38 0 0 1 64 13" fill="none" stroke="#2e9bd8" stroke-width="5"/>
    <!-- Sculpted Silver Y-Spokes -->
    <polygon points="11,45 40,45 38,53 12,52" fill="${ALUM_MID}"/>
    <rect x="14" y="46" width="22" height="2" fill="${ALUM_HI}"/>
    <polygon points="85,45 56,45 58,53 84,52" fill="${ALUM_MID}"/>
    <rect x="60" y="46" width="22" height="2" fill="${ALUM_HI}"/>
    <polygon points="43,58 53,58 52,84 44,84" fill="${ALUM_MID}"/>
    <rect x="46" y="62" width="4" height="18" fill="#2e9bd8"/>
    <!-- Sleek Modern Center Hub -->
    <circle cx="48" cy="48" r="14" fill="${BASE_DARK}"/>
    <circle cx="48" cy="48" r="11" fill="#24314a"/>
    <circle cx="48" cy="48" r="7" fill="#2e9bd8"/>
    <rect x="44" y="46" width="8" height="4" fill="#fff"/>
  </svg>`;
}

function palmWheel() {
  // Street Sport: clean Lime Green stitching, balanced 3-spoke rim
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <circle cx="48" cy="48" r="39" fill="none" stroke="${BASE_DARK}" stroke-width="13"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="${RIM_DARK}" stroke-width="9"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="${RIM_MID}" stroke-width="5"/>
    <!-- Clean Lime Green stitching dashed accents -->
    <circle cx="48" cy="48" r="35" fill="none" stroke="#76d63c" stroke-width="1.5" stroke-dasharray="3 4"/>
    <rect x="45" y="4" width="6" height="8" fill="#76d63c"/>
    <!-- Clean Street Spokes -->
    <rect x="11" y="46" width="28" height="7" fill="${RIM_HI}"/>
    <rect x="57" y="46" width="28" height="7" fill="${RIM_HI}"/>
    <rect x="44" y="57" width="8" height="28" fill="${RIM_HI}"/>
    <rect x="46" y="62" width="4" height="18" fill="${BASE_DARK}"/>
    <!-- Compact Round Hub -->
    <circle cx="48" cy="48" r="14" fill="${BASE_DARK}"/>
    <circle cx="48" cy="48" r="11" fill="#2c374e"/>
    <rect x="41" y="45" width="14" height="6" fill="#76d63c"/>
    <rect x="43" y="47" width="10" height="2" fill="${BASE_DARK}"/>
  </svg>`;
}

function stormWheel() {
  // Muscle Car: heavy thick rim, Orange racing accents, twin-bar chrome spokes, square V8 hub
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <circle cx="48" cy="48" r="39" fill="none" stroke="${BASE_DARK}" stroke-width="17"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#241c18" stroke-width="12"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#473830" stroke-width="6"/>
    <!-- Orange Muscle Marker -->
    <rect x="42" y="1" width="12" height="12" fill="#ff8826"/>
    <rect x="44" y="2" width="8" height="4" fill="#ffc480"/>
    <!-- Bold Twin-Bar Brushed Chrome Spokes -->
    <rect x="10" y="42" width="29" height="4" fill="${ALUM_HI}"/>
    <rect x="10" y="50" width="29" height="4" fill="${ALUM_MID}"/>
    <rect x="57" y="42" width="29" height="4" fill="${ALUM_HI}"/>
    <rect x="57" y="50" width="29" height="4" fill="${ALUM_MID}"/>
    <rect x="42" y="58" width="4" height="27" fill="${ALUM_HI}"/>
    <rect x="50" y="58" width="4" height="27" fill="${ALUM_MID}"/>
    <!-- Square Sculpted Muscle V8 Hub -->
    <rect x="33" y="34" width="30" height="28" fill="${BASE_DARK}"/>
    <rect x="36" y="37" width="24" height="22" fill="#2c2420"/>
    <rect x="38" y="39" width="20" height="4" fill="#ff8826"/>
    <rect x="40" y="46" width="16" height="8" fill="${ALUM_DARK}"/>
    <rect x="43" y="48" width="10" height="4" fill="#ff8826"/>
  </svg>`;
}

function blazeWheel() {
  // Futuristic Supercar Flat-Bottom: angular rim, Electric Blue LED strips, complex cockpit hub
  const yoke = "M 18 78 L 10 56 L 14 24 L 30 10 L 66 10 L 82 24 L 86 56 L 78 78 L 62 84 L 34 84 Z";
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <!-- Angular Futuristic Supercar Rim -->
    <path d="${yoke}" fill="none" stroke="${BASE_DARK}" stroke-width="14" stroke-linejoin="miter"/>
    <path d="${yoke}" fill="none" stroke="#182238" stroke-width="9" stroke-linejoin="miter"/>
    <path d="${yoke}" fill="none" stroke="#2c78ff" stroke-width="2.5" stroke-linejoin="miter"/>
    <!-- Electric Blue Top Shift LEDs -->
    <rect x="32" y="7" width="32" height="6" fill="${BASE_DARK}"/>
    <rect x="34" y="8" width="5" height="4" fill="#35d0f0"/>
    <rect x="41" y="8" width="5" height="4" fill="#2c78ff"/>
    <rect x="48" y="8" width="5" height="4" fill="#2c78ff"/>
    <rect x="55" y="8" width="5" height="4" fill="#ffd23f"/>
    <!-- Paddle hints behind wheel -->
    <rect x="19" y="30" width="6" height="16" fill="${ALUM_DARK}"/>
    <rect x="71" y="30" width="6" height="16" fill="${ALUM_DARK}"/>
    <!-- Sculpted Carbon Spokes -->
    <polygon points="10,45 36,42 36,56 12,56" fill="#1b263d"/>
    <polygon points="86,45 60,42 60,56 84,56" fill="#1b263d"/>
    <polygon points="36,58 60,58 64,82 32,82" fill="#1b263d"/>
    <!-- Telemetry buttons on spokes -->
    <rect x="20" y="47" width="5" height="5" fill="#ff4d4f"/>
    <rect x="27" y="47" width="4" height="5" fill="#ffd23f"/>
    <rect x="65" y="47" width="4" height="5" fill="#35d0f0"/>
    <rect x="71" y="47" width="5" height="5" fill="#4ddb7a"/>
    <!-- Complex Octagon Hub -->
    <polygon points="36,34 60,34 66,42 66,56 58,64 38,64 30,56 30,42" fill="${BASE_DARK}"/>
    <polygon points="39,37 57,37 62,43 62,55 56,61 40,61 34,55 34,43" fill="#24355a"/>
    <rect x="40" y="44" width="16" height="9" fill="#0d1630"/>
    <rect x="42" y="46" width="12" height="5" fill="#35d0f0"/>
    <rect x="45" y="47" width="6" height="3" fill="#fff"/>
  </svg>`;
}

function titanWheel() {
  // Heavy-Duty Ergonomic SUV: extra-thick armored rim, metallic lower brace, wide trapezoid hub
  return `<svg viewBox="0 0 96 96" shape-rendering="crispEdges" class="sw-svg" aria-hidden="true">
    <circle cx="48" cy="48" r="39" fill="none" stroke="${BASE_DARK}" stroke-width="18"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#2a3140" stroke-width="13"/>
    <circle cx="48" cy="48" r="39" fill="none" stroke="#455066" stroke-width="7"/>
    <!-- Knobby Ergonomic Thumb Notches -->
    <rect x="4" y="34" width="9" height="10" fill="#181e2c"/>
    <rect x="83" y="34" width="9" height="10" fill="#181e2c"/>
    <rect x="44" y="2" width="8" height="8" fill="#adb8c4"/>
    <!-- Wide Armor Spokes -->
    <polygon points="10,42 36,41 36,56 12,56" fill="#394357"/>
    <rect x="14" y="46" width="18" height="4" fill="${ALUM_MID}"/>
    <polygon points="86,42 60,41 60,56 84,56" fill="#394357"/>
    <rect x="64" y="46" width="18" height="4" fill="${ALUM_MID}"/>
    <polygon points="34,58 62,58 58,86 38,86" fill="#394357"/>
    <polygon points="39,62 57,62 54,82 42,82" fill="${ALUM_MID}"/>
    <rect x="45" y="66" width="6" height="10" fill="${BASE_DARK}"/>
    <!-- Wide Trapezoid SUV Hub -->
    <polygon points="30,36 66,36 62,62 34,62" fill="${BASE_DARK}"/>
    <polygon points="33,39 63,39 59,59 37,59" fill="#46536b"/>
    <rect x="40" y="44" width="16" height="9" fill="#adb8c4"/>
    <rect x="42" y="46" width="12" height="5" fill="#1b2436"/>
  </svg>`;
}

const WHEEL_BUILDERS = {
  'sunray-gt': sunrayWheel,
  'monsoon-x': monsoonWheel,
  'viper-r': viperWheel,
  'reef-rs': reefWheel,
  'palm-gt': palmWheel,
  'storm-v8': stormWheel,
  'blaze-x': blazeWheel,
  'titan-suv': titanWheel
};

export function renderSteeringWheel(carId) {
  const fn = WHEEL_BUILDERS[carId] || sunrayWheel;
  return fn();
}

export const STEERING_WHEEL_IDS = Object.keys(WHEEL_BUILDERS);
