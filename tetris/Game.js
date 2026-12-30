// Game.js
// Sistem UI: membangun seluruh tampilan, loader, pengaturan, musik dan efek 8-bit,
// render canvas, animasi GSAP, fullscreen, dan penyimpanan data.
// Tidak mengimpor Tetris.js. Mesin gameplay diterima lewat initUI(engine).

const SCORE_KEY = 'pixel_tetris_8bit_highscore_v1';
const SETTINGS_KEY = 'pixel_tetris_8bit_settings_v1';
const gs = window.gsap || null;
const $ = (id) => document.getElementById(id);

const motion = {
  to: (target, vars) => (gs ? gs.to(target, vars) : null),
  fromTo: (target, fromVars, toVars) => (gs ? gs.fromTo(target, fromVars, toVars) : null)
};

// Mesin gameplay (diisi oleh initUI)
let game, COLS, ROWS, COLORS, SHAPES, resetGame, movePiece, softDrop, hardDrop, tryRotate, holdPiece, stepGravity;

// Referensi DOM (diisi oleh cacheDom)
let canvas, ctx, nextCanvas, nextCtx, holdCanvas, holdCtx, boardFrame, bgCanvas, bgCtx;
let menuHighEl, settingsLevelEl, btnSetSound, btnSetCrt, btnSetFs, btnGameSound, btnGameFs;
let hudScore, hudLevel, hudLines, crtOverlay, newRecordBadge;
let loaderFill, loaderPercent, loaderMsg;
let modalHowto, modalPause, modalGameover, modalConfirm;
const screens = {};

let currentScreen = 'loader';
let transitionBusy = false;

const settings = { startLevel: 1, sound: true, crt: true };

const ui = {
  highScore: 0,
  blockSize: 24,
  particles: [],
  rafId: null,
  shownScore: -1,
  shownLevel: -1,
  shownLines: -1,
  lastNext: '__init__',
  lastHold: '__init__',
  overTween: null,
  badgeTween: null
};

// ================== MARKUP ==================
function buildUI() {
  $('app').innerHTML = `
    <canvas id="bg-canvas"></canvas>
    <div id="crt-overlay" class="crt-overlay"></div>

    <div id="rotate-overlay" class="rotate-overlay">
      <div class="rotate-device"></div>
      <h2 class="rotate-title">PUTAR KE MODE HORIZONTAL</h2>
      <p class="rotate-text">Putar HP Anda ke posisi landscape untuk memainkan PIXEL TETRIS 8-BIT.</p>
    </div>

    <section id="loader-screen" class="screen active">
      <div class="loader-box">
        <h1 class="loader-logo">PIXEL<br>TETRIS</h1>
        <div class="loader-track"><div id="loader-fill" class="loader-fill"></div></div>
        <div class="loader-info">
          <span id="loader-msg">MEMUAT ASET GRAFIS</span>
          <span id="loader-percent">0%</span>
        </div>
      </div>
    </section>

    <section id="menu-screen" class="screen">
      <div class="screen-split">
        <div class="brand">
          <h1 class="logo">PIXEL<br>TETRIS</h1>
          <div class="badge">RETRO 8-BIT ARCADE</div>
          <div class="pixel-box score-banner">
            <span>HIGH SCORE</span>
            <span id="menu-highscore">0</span>
          </div>
          <p class="hint">PC: PANAH / WASD / SPASI<br>ANDROID: TOMBOL LAYAR SENTUH</p>
        </div>
        <div class="pixel-box panel menu-panel">
          <button id="btn-play" class="pixel-btn primary big">PLAY</button>
          <button id="btn-settings" class="pixel-btn big">SETTINGS</button>
          <button id="btn-how-to" class="pixel-btn big">KONTROL</button>
        </div>
      </div>
    </section>

    <section id="settings-screen" class="screen">
      <div class="screen-split">
        <div class="brand">
          <h1 class="logo logo-small">SETTINGS</h1>
          <div class="badge">ATUR PERMAINAN</div>
          <p class="hint">Level awal, audio, dan CRT<br>berlaku pada permainan berikutnya.</p>
        </div>
        <div class="pixel-box panel settings-panel">
          <div class="set-row">
            <span class="set-label">START LEVEL</span>
            <div class="stepper">
              <button id="btn-set-level-dec" class="pixel-btn small">&lt;</button>
              <span id="menu-level-val" class="val">1</span>
              <button id="btn-set-level-inc" class="pixel-btn small">&gt;</button>
            </div>
          </div>
          <div class="set-row">
            <span class="set-label">8-BIT AUDIO</span>
            <button id="btn-set-sound" class="pixel-btn small toggle">ON</button>
          </div>
          <div class="set-row">
            <span class="set-label">CRT SCANLINE</span>
            <button id="btn-set-crt" class="pixel-btn small toggle">ON</button>
          </div>
          <div class="set-row">
            <span class="set-label">LAYAR PENUH</span>
            <button id="btn-set-fs" class="pixel-btn small toggle">NONAKTIF</button>
          </div>
          <div class="set-row">
            <span class="set-label">RESET DATA</span>
            <button id="btn-reset" class="pixel-btn small danger">HAPUS</button>
          </div>
          <button id="btn-settings-back" class="pixel-btn primary">KEMBALI</button>
        </div>
      </div>
    </section>

    <section id="game-screen" class="screen">
      <div class="wing">
        <div class="wing-top">
          <div class="pixel-box stat-card">
            <div class="stat-label">HOLD</div>
            <canvas id="hold-canvas" class="mini-canvas" width="96" height="72"></canvas>
          </div>
          <div class="quick-bar">
            <button id="btn-pause" class="pixel-btn small">PAUSE</button>
            <button id="btn-game-sound" class="pixel-btn small">SFX:ON</button>
            <button id="btn-game-fs" class="pixel-btn small">FULL</button>
          </div>
        </div>
        <div class="touch-pad">
          <div class="dpad-row">
            <button class="ctrl-btn" data-action="left">&lt;<span class="sub">KIRI</span></button>
            <button class="ctrl-btn" data-action="right">&gt;<span class="sub">KANAN</span></button>
          </div>
          <div class="dpad-row">
            <button class="ctrl-btn wide" data-action="down">TURUN CEPAT</button>
          </div>
        </div>
      </div>

      <div class="stage-wrap">
        <div id="board-frame">
          <canvas id="tetris-canvas"></canvas>
        </div>
      </div>

      <div class="wing">
        <div class="wing-top">
          <div class="pixel-box stat-card">
            <div class="stat-label">NEXT</div>
            <canvas id="next-canvas" class="mini-canvas" width="96" height="72"></canvas>
          </div>
          <div class="pixel-box stat-card">
            <div class="stat-label">SCORE</div>
            <div id="hud-score" class="stat-value">0</div>
          </div>
          <div class="stats-grid">
            <div class="pixel-box stat-card">
              <div class="stat-label">LEVEL</div>
              <div id="hud-level" class="stat-value">1</div>
            </div>
            <div class="pixel-box stat-card">
              <div class="stat-label">LINES</div>
              <div id="hud-lines" class="stat-value">0</div>
            </div>
          </div>
        </div>
        <div class="touch-pad">
          <div class="dpad-row">
            <button class="ctrl-btn action-rot" data-action="rotate">PUTAR<span class="sub">ROTASI</span></button>
            <button class="ctrl-btn" data-action="hold">H<span class="sub">HOLD</span></button>
          </div>
          <div class="dpad-row">
            <button class="ctrl-btn wide action-drop" data-action="drop">JATUHKAN</button>
          </div>
        </div>
      </div>
    </section>

    <div id="modal-howto" class="modal-backdrop">
      <div class="pixel-box modal-box">
        <h2 class="modal-title">CARA BERMAIN</h2>
        <div class="controls-list">
          <b>PC KEYBOARD:</b><br>
          - Panah Kiri / Kanan (A / D): Geser<br>
          - Panah Atas / W / X: Putar Balok<br>
          - Panah Bawah / S: Turun Cepat<br>
          - Spasi: Jatuhkan Langsung<br>
          - C / Shift: Simpan Balok (Hold)<br>
          - P / Esc: Pause<br><br>
          <b>ANDROID / TOUCHSCREEN:</b><br>
          - Gunakan tombol di sisi kiri dan kanan layar.<br>
          - Tekan FULL untuk layar penuh.
        </div>
        <button id="btn-close-howto" class="pixel-btn primary">MENGERTI</button>
      </div>
    </div>

    <div id="modal-pause" class="modal-backdrop">
      <div class="pixel-box modal-box">
        <h2 class="modal-title">GAME PAUSED</h2>
        <button id="btn-resume" class="pixel-btn primary">LANJUTKAN</button>
        <button id="btn-restart-pause" class="pixel-btn">ULANGI GAME</button>
        <button id="btn-quit-menu" class="pixel-btn danger">KEMBALI KE MENU</button>
      </div>
    </div>

    <div id="modal-gameover" class="modal-backdrop">
      <div class="pixel-box modal-box">
        <h2 class="modal-title title-danger">GAME OVER</h2>
        <div id="new-record-badge" class="new-record-badge">NEW HIGH SCORE!</div>
        <div class="controls-list center">
          SCORE: <b id="go-score">0</b><br>
          HIGH SCORE: <b id="go-high">0</b><br>
          LEVEL: <b id="go-level">1</b> | LINES: <b id="go-lines">0</b>
        </div>
        <button id="btn-play-again" class="pixel-btn primary">MAIN LAGI</button>
        <button id="btn-go-menu" class="pixel-btn">MENU UTAMA</button>
      </div>
    </div>

    <div id="modal-confirm" class="modal-backdrop">
      <div class="pixel-box modal-box">
        <h2 class="modal-title title-danger">RESET DATA?</h2>
        <p class="modal-text">Skor tertinggi dan semua pengaturan akan dihapus permanen.</p>
        <button id="btn-reset-yes" class="pixel-btn danger">YA, HAPUS</button>
        <button id="btn-reset-no" class="pixel-btn">BATAL</button>
      </div>
    </div>
  `;
}

function cacheDom() {
  screens.loader = $('loader-screen');
  screens.menu = $('menu-screen');
  screens.settings = $('settings-screen');
  screens.game = $('game-screen');

  canvas = $('tetris-canvas');
  ctx = canvas.getContext('2d');
  nextCanvas = $('next-canvas');
  nextCtx = nextCanvas.getContext('2d');
  holdCanvas = $('hold-canvas');
  holdCtx = holdCanvas.getContext('2d');
  boardFrame = $('board-frame');
  bgCanvas = $('bg-canvas');
  bgCtx = bgCanvas.getContext('2d');

  menuHighEl = $('menu-highscore');
  settingsLevelEl = $('menu-level-val');
  btnSetSound = $('btn-set-sound');
  btnSetCrt = $('btn-set-crt');
  btnSetFs = $('btn-set-fs');
  btnGameSound = $('btn-game-sound');
  btnGameFs = $('btn-game-fs');

  hudScore = $('hud-score');
  hudLevel = $('hud-level');
  hudLines = $('hud-lines');
  crtOverlay = $('crt-overlay');
  newRecordBadge = $('new-record-badge');

  loaderFill = $('loader-fill');
  loaderPercent = $('loader-percent');
  loaderMsg = $('loader-msg');

  modalHowto = $('modal-howto');
  modalPause = $('modal-pause');
  modalGameover = $('modal-gameover');
  modalConfirm = $('modal-confirm');
}

// ================== AUDIO: SFX + MUSIK 8-BIT ==================
const BPM = 128;
const STEP_TIME = 60 / BPM / 4;
const PROGRESSION = [
  [57, 60, 64], // Am
  [53, 57, 60], // F
  [48, 52, 55], // C
  [55, 59, 62]  // G
];
const BASS_ROOT = [45, 41, 36, 43];
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
const LEAD_PATTERN = [2, null, 1, 0, 2, null, 1, 0, 2, null, 1, 2, 0, null, 1, null];
const ARP_ORDER = [0, 1, 2, 1];

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

class RetroAudio {
  constructor(isPlaying) {
    this.isPlaying = isPlaying;
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.enabled = true;
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 0.05);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type = 'square', vol = 0.08, delay = 0) {
    if (!this.enabled || !this.ctx || freq <= 0) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  sfxMove() { this.tone(260, 0.04, 'square', 0.05); }
  sfxRotate() { this.tone(460, 0.06, 'square', 0.06); }
  sfxDrop() { this.tone(130, 0.1, 'triangle', 0.14); }
  sfxHold() {
    this.tone(330, 0.05, 'square', 0.06);
    this.tone(495, 0.06, 'square', 0.06, 0.05);
  }
  sfxClear(count) {
    const notes = count >= 4 ? [523, 659, 784, 1046] : [440, 554, 659];
    notes.forEach((n, i) => this.tone(n, 0.09, 'square', 0.08, i * 0.06));
  }
  sfxGameOver() {
    [440, 392, 349, 293, 220].forEach((n, i) => this.tone(n, 0.16, 'sawtooth', 0.08, i * 0.14));
  }

  noteAt(midi, time, dur, type, vol) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  kickAt(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  hatAt(time, vol) {
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(time);
    src.stop(time + 0.05);
  }

  scheduleStep(step, time) {
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const chord = PROGRESSION[bar];

    if (s === 0 || s === 8) this.kickAt(time);
    if (BASS_STEPS.includes(s)) this.noteAt(BASS_ROOT[bar], time, STEP_TIME * 1.5, 'triangle', 0.16);

    const li = LEAD_PATTERN[s];
    if (li !== null) this.noteAt(chord[li] + 12, time, STEP_TIME * 1.7, 'square', 0.045);

    if (s % 2 === 1) this.noteAt(chord[ARP_ORDER[(s >> 1) % 4]] + 24, time, STEP_TIME * 0.9, 'square', 0.018);
    if (s % 2 === 0) this.hatAt(time, 0.04);
  }

  startBGM() {
    this.stopBGM();
    if (!this.enabled || !this.ctx) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.06;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  schedule() {
    if (!this.enabled || !this.isPlaying() || !this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this.scheduleStep(this.step, this.nextTime);
      this.nextTime += STEP_TIME;
      this.step++;
    }
  }

  stopBGM() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

const audio = new RetroAudio(() => game && game.status === 'playing');

// ================== PENYIMPANAN DATA ==================
function loadHighScore() {
  try {
    const saved = parseInt(localStorage.getItem(SCORE_KEY) || '0', 10);
    ui.highScore = Number.isFinite(saved) ? saved : 0;
  } catch {
    ui.highScore = 0;
  }
  menuHighEl.textContent = ui.highScore;
}

function saveHighScore(value) {
  ui.highScore = value;
  menuHighEl.textContent = value;
  try {
    localStorage.setItem(SCORE_KEY, String(value));
  } catch {
    // Penyimpanan diblokir browser
  }
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    if (Number.isFinite(saved.startLevel)) settings.startLevel = Math.min(10, Math.max(1, saved.startLevel));
    if (typeof saved.sound === 'boolean') settings.sound = saved.sound;
    if (typeof saved.crt === 'boolean') settings.crt = saved.crt;
  } catch {
    // Pengaturan rusak, pakai default
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Penyimpanan diblokir browser
  }
}

function resetAllData() {
  try {
    localStorage.removeItem(SCORE_KEY);
    localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // Abaikan
  }
  ui.highScore = 0;
  settings.startLevel = 1;
  settings.sound = true;
  settings.crt = true;
  applySettingsToUI();
  menuHighEl.textContent = 0;
  if (gs) {
    motion.fromTo(menuHighEl, { scale: 1.6 }, { scale: 1, duration: 0.4, ease: 'back.out(2)', clearProps: 'transform' });
  }
  hideModal(modalConfirm);
}

// ================== FULLSCREEN ==================
async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    }
  } catch {
    // Fullscreen diblokir browser
  }
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await enterFullscreen();
    } else {
      await document.exitFullscreen();
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    }
  } catch {
    // Abaikan
  }
  syncFullscreenButtons();
}

function syncFullscreenButtons() {
  const on = !!document.fullscreenElement;
  btnSetFs.textContent = on ? 'AKTIF' : 'NONAKTIF';
  btnSetFs.classList.toggle('on', on);
  btnSetFs.classList.toggle('off', !on);
  btnGameFs.textContent = on ? 'KELUAR' : 'FULL';
}

// ================== ANIMASI ==================
function fadeOut(element, duration, done) {
  if (!gs) {
    done();
    return;
  }
  gs.to(element, {
    opacity: 0,
    scale: 0.97,
    duration,
    ease: 'power2.in',
    onComplete: () => {
      gs.set(element, { clearProps: 'opacity,transform' });
      done();
    }
  });
}

function popElement(element, fromScale = 1.3) {
  motion.fromTo(
    element,
    { scale: fromScale },
    { scale: 1, duration: 0.3, ease: 'back.out(2)', clearProps: 'transform' }
  );
}

function shakeBoard(amount) {
  motion.fromTo(boardFrame, { y: 0 }, { y: amount, duration: 0.05, yoyo: true, repeat: 1, ease: 'power1.inOut' });
}

function flashBoard(count) {
  motion.fromTo(
    boardFrame,
    { filter: 'brightness(1.9)' },
    { filter: 'brightness(1)', duration: 0.45, ease: 'power2.out', clearProps: 'filter' }
  );
  if (count >= 4) {
    motion.fromTo(boardFrame, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
  }
}

function openModal(modal) {
  modal._token = (modal._token || 0) + 1;
  modal.classList.add('active');
  if (!gs) return;
  const box = modal.querySelector('.modal-box');
  gs.killTweensOf([modal, box]);
  gs.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' });
  gs.fromTo(
    box,
    { scale: 0.7, opacity: 0, y: 24 },
    { scale: 1, opacity: 1, y: 0, duration: 0.35, ease: 'back.out(1.6)' }
  );
}

function hideModal(modal, instant = false) {
  if (!modal.classList.contains('active')) return;
  const box = modal.querySelector('.modal-box');
  const token = (modal._token = (modal._token || 0) + 1);
  if (instant || !gs) {
    if (gs) gs.killTweensOf([modal, box]);
    modal.classList.remove('active');
    return;
  }
  gs.to(modal, {
    opacity: 0,
    duration: 0.18,
    ease: 'power1.in',
    onComplete: () => {
      if (modal._token !== token) return;
      modal.classList.remove('active');
      gs.set([modal, box], { clearProps: 'opacity,transform' });
    }
  });
}

function animateMenuIn() {
  if (!gs) return;
  const logo = screens.menu.querySelector('.logo');
  gs.killTweensOf(logo);
  gs.from(logo, { y: -70, opacity: 0, duration: 0.9, ease: 'bounce.out' });
  gs.from(screens.menu.querySelectorAll('.badge, .score-banner'), {
    y: 20, opacity: 0, duration: 0.5, stagger: 0.12, delay: 0.25, ease: 'power2.out'
  });
  gs.from(screens.menu.querySelectorAll('.panel > *'), {
    y: 20, opacity: 0, duration: 0.4, stagger: 0.1, delay: 0.45, ease: 'back.out(1.7)'
  });
  gs.to(logo, { y: -6, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut', delay: 1 });
}

function animateSettingsIn() {
  if (!gs) return;
  gs.from(screens.settings.querySelector('.logo'), { x: -40, opacity: 0, duration: 0.5, ease: 'power2.out' });
  gs.from(screens.settings.querySelectorAll('.badge, .hint'), {
    y: 16, opacity: 0, duration: 0.4, stagger: 0.1, delay: 0.15, ease: 'power2.out'
  });
  gs.from(screens.settings.querySelectorAll('.panel > *'), {
    x: 40, opacity: 0, duration: 0.4, stagger: 0.07, delay: 0.2, ease: 'power2.out'
  });
}

function animateGameIn() {
  if (!gs) return;
  gs.from(screens.game.querySelectorAll('.wing'), {
    x: (i) => (i === 0 ? -90 : 90), opacity: 0, duration: 0.55, ease: 'power3.out'
  });
  gs.from(boardFrame, { scale: 0.6, opacity: 0, duration: 0.55, ease: 'back.out(1.5)' });
  gs.from(screens.game.querySelectorAll('.stat-card, .ctrl-btn, .quick-bar .pixel-btn'), {
    y: 14, opacity: 0, duration: 0.35, stagger: 0.04, delay: 0.25, ease: 'power2.out'
  });
}

function animateScreenIn(name) {
  if (name === 'menu') animateMenuIn();
  else if (name === 'settings') animateSettingsIn();
  else if (name === 'game') animateGameIn();
}

function showScreen(name) {
  if (name === currentScreen) return;
  const prev = screens[currentScreen];
  const next = screens[name];
  currentScreen = name;

  if (gs && !transitionBusy && prev.classList.contains('active')) {
    transitionBusy = true;
    fadeOut(prev, 0.22, () => {
      transitionBusy = false;
      prev.classList.remove('active');
      next.classList.add('active');
      animateScreenIn(name);
    });
    return;
  }

  Object.values(screens).forEach((s) => {
    if (s === next) return;
    if (gs) {
      gs.killTweensOf(s);
      gs.set(s, { clearProps: 'opacity,transform' });
    }
    s.classList.remove('active');
  });
  transitionBusy = false;
  next.classList.add('active');
  animateScreenIn(name);
}

function stopGameOverFx() {
  if (!gs) return;
  if (ui.overTween) {
    ui.overTween.kill();
    ui.overTween = null;
    gs.set(modalGameover.querySelector('.modal-title'), { clearProps: 'transform' });
  }
  if (ui.badgeTween) {
    ui.badgeTween.kill();
    ui.badgeTween = null;
    gs.set(newRecordBadge, { clearProps: 'opacity' });
  }
}

function startRotateHint() {
  const device = document.querySelector('.rotate-device');
  const text = document.querySelector('.rotate-text');
  motion.to(device, { rotation: 90, duration: 1.1, ease: 'power2.inOut', repeat: -1, yoyo: true, repeatDelay: 0.6 });
  motion.to(text, { opacity: 0.4, duration: 0.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
}

// ================== LOADER 0% - 100% ==================
function setLoaderProgress(value) {
  const p = Math.round(value);
  loaderFill.style.width = p + '%';
  loaderPercent.textContent = p + '%';
  loaderMsg.textContent =
    p < 30 ? 'MEMUAT ASET GRAFIS' :
    p < 60 ? 'MEMUAT MUSIK 8-BIT' :
    p < 90 ? 'MENYIAPKAN BALOK' :
    'SIAP BERMAIN';
}

function runLoader() {
  const readyPromise = Promise.all([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))
  ]);

  const finish = () => {
    setLoaderProgress(100);
    setTimeout(() => showScreen('menu'), 400);
  };

  if (!gs) {
    const progress = { value: 0 };
    const timer = setInterval(() => {
      progress.value = Math.min(100, progress.value + 4);
      setLoaderProgress(progress.value);
      if (progress.value >= 100) {
        clearInterval(timer);
        finish();
      }
    }, 60);
    return;
  }

  gs.from(screens.loader.querySelector('.loader-box'), { y: 20, opacity: 0, duration: 0.6, ease: 'power2.out' });

  const progress = { value: 0 };
  const render = () => setLoaderProgress(progress.value);
  gs.to(progress, { value: 88, duration: 1.6, ease: 'power1.out', onUpdate: render });

  readyPromise.then(() => {
    gs.killTweensOf(progress);
    gs.to(progress, { value: 100, duration: 0.8, ease: 'power2.out', onUpdate: render, onComplete: finish });
  });
}

// ================== RENDER ==================
function resizeGameCanvas() {
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const availH = vh - 16;
  const availW = vw * 0.36;
  const block = Math.max(10, Math.min(Math.floor(availH / ROWS), Math.floor(availW / COLS), 40));

  ui.blockSize = block;
  canvas.width = COLS * block;
  canvas.height = ROWS * block;
  bgCanvas.width = vw;
  bgCanvas.height = vh;

  if (game.status !== 'menu') draw();
}

function spawnParticles(rowY) {
  const bs = ui.blockSize;
  for (let i = 0; i < 18; i++) {
    ui.particles.push({
      x: Math.random() * COLS * bs,
      y: rowY * bs + bs / 2,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.8) * 5,
      life: 24,
      color: ['#ffd60a', '#00d8ff', '#ffffff', '#ff2b3d'][i % 4]
    });
  }
}

function drawPixelBlock(context, x, y, size, color) {
  const px = x * size;
  const py = y * size;
  const edge = Math.max(2, size * 0.14);
  context.fillStyle = color;
  context.fillRect(px, py, size, size);

  context.fillStyle = 'rgba(255,255,255,0.4)';
  context.fillRect(px, py, size, edge);
  context.fillRect(px, py, edge, size);

  context.fillStyle = 'rgba(0,0,0,0.35)';
  context.fillRect(px, py + size - edge, size, edge);
  context.fillRect(px + size - edge, py, edge, size);

  context.strokeStyle = '#05061a';
  context.lineWidth = 1;
  context.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
}

function drawMiniPreview(context, targetCanvas, type) {
  context.fillStyle = '#060818';
  context.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  if (!type) return;
  const mat = SHAPES[type];
  const color = COLORS[type];
  const size = 18;
  const offsetX = (targetCanvas.width / size - mat[0].length) / 2;
  const offsetY = (targetCanvas.height / size - mat.length) / 2;
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[r].length; c++) {
      if (mat[r][c]) drawPixelBlock(context, offsetX + c, offsetY + r, size, color);
    }
  }
}

function draw() {
  const bs = ui.blockSize;
  ctx.fillStyle = '#080a20';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#161d4a';
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * bs, 0);
    ctx.lineTo(c * bs, canvas.height);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * bs);
    ctx.lineTo(canvas.width, r * bs);
    ctx.stroke();
  }

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (game.board[r][c]) drawPixelBlock(ctx, c, r, bs, game.board[r][c]);
    }
  }

  if (game.current) {
    const mat = game.current.matrix;
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (mat[r][c] && game.current.y + r >= 0) {
          drawPixelBlock(ctx, game.current.x + c, game.current.y + r, bs, game.current.color);
        }
      }
    }
  }

  for (let i = ui.particles.length - 1; i >= 0; i--) {
    const pt = ui.particles[i];
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.25;
    pt.life--;
    if (pt.life <= 0) ui.particles.splice(i, 1);
  }
}

function updateHUD() {
  if (game.score !== ui.shownScore) {
    hudScore.textContent = game.score;
    if (ui.shownScore >= 0) popElement(hudScore);
    ui.shownScore = game.score;
  }
  if (game.level !== ui.shownLevel) {
    hudLevel.textContent = game.level;
    if (ui.shownLevel >= 0) popElement(hudLevel);
    ui.shownLevel = game.level;
  }
  if (game.lines !== ui.shownLines) {
    hudLines.textContent = game.lines;
    if (ui.shownLines >= 0) popElement(hudLines);
    ui.shownLines = game.lines;
  }
  if (game.score > ui.highScore) saveHighScore(game.score);
}

function syncPreviews() {
  if (game.nextType !== ui.lastNext) {
    ui.lastNext = game.nextType;
    drawMiniPreview(nextCtx, nextCanvas, game.nextType);
    popElement(nextCanvas, 0.7);
  }
  if (game.holdType !== ui.lastHold) {
    ui.lastHold = game.holdType;
    drawMiniPreview(holdCtx, holdCanvas, game.holdType);
    popElement(holdCanvas, 0.7);
  }
}

// ================== EVENT & LOOP ==================
function handleEvents() {
  if (!game.events.length) return;
  const events = game.events;
  game.events = [];
  for (const ev of events) {
    switch (ev.type) {
      case 'move': audio.sfxMove(); break;
      case 'rotate': audio.sfxRotate(); break;
      case 'hold': audio.sfxHold(); break;
      case 'drop':
        audio.sfxDrop();
        shakeBoard(4);
        break;
      case 'clear':
        audio.sfxClear(ev.count);
        ev.rows.forEach((r) => spawnParticles(r));
        flashBoard(ev.count);
        break;
      case 'gameover': triggerGameOver(); break;
    }
  }
}

function afterStep() {
  handleEvents();
  updateHUD();
  syncPreviews();
  draw();
}

function cancelLoop() {
  if (ui.rafId) cancelAnimationFrame(ui.rafId);
  ui.rafId = null;
}

function gameLoop(time = 0) {
  if (game.status !== 'playing') return;
  stepGravity(game, time);
  afterStep();
  if (game.status !== 'playing') return;
  ui.rafId = requestAnimationFrame(gameLoop);
}

function startGame() {
  audio.unlock();
  if (!document.fullscreenElement && window.matchMedia('(pointer: coarse)').matches) {
    enterFullscreen();
  }
  cancelLoop();
  stopGameOverFx();
  hideModal(modalPause, true);
  hideModal(modalGameover, true);

  resetGame(game);
  game.lastTime = performance.now();
  ui.particles = [];
  ui.lastNext = '__init__';
  ui.lastHold = '__init__';
  ui.shownScore = -1;
  ui.shownLevel = -1;
  ui.shownLines = -1;

  showScreen('game');
  resizeGameCanvas();
  afterStep();

  audio.startBGM();
  ui.rafId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
  if (game.status !== 'playing') return;
  game.status = 'paused';
  cancelLoop();
  audio.stopBGM();
  openModal(modalPause);
}

function resumeGame() {
  if (game.status !== 'paused') return;
  hideModal(modalPause);
  game.status = 'playing';
  game.lastTime = performance.now();
  audio.startBGM();
  ui.rafId = requestAnimationFrame(gameLoop);
}

function triggerGameOver() {
  game.status = 'gameover';
  cancelLoop();
  audio.stopBGM();
  audio.sfxGameOver();

  const isNew = game.score > 0 && game.score >= ui.highScore;
  newRecordBadge.style.display = isNew ? 'block' : 'none';
  $('go-score').textContent = game.score;
  $('go-high').textContent = ui.highScore;
  $('go-level').textContent = game.level;
  $('go-lines').textContent = game.lines;
  openModal(modalGameover);

  if (gs) {
    const title = modalGameover.querySelector('.modal-title');
    ui.overTween = gs.to(title, { scale: 1.1, duration: 0.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    if (isNew) {
      ui.badgeTween = gs.to(newRecordBadge, { opacity: 0.2, duration: 0.4, yoyo: true, repeat: -1, ease: 'power1.inOut' });
    }
    gs.fromTo(boardFrame, { x: -12 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
  }
}

function backToMenu() {
  game.status = 'menu';
  cancelLoop();
  audio.stopBGM();
  stopGameOverFx();
  hideModal(modalPause, true);
  hideModal(modalGameover, true);
  showScreen('menu');
}

function handleAction(action) {
  if (game.status !== 'playing') return;
  switch (action) {
    case 'left': movePiece(game, -1); break;
    case 'right': movePiece(game, 1); break;
    case 'down': softDrop(game); break;
    case 'rotate': tryRotate(game); break;
    case 'drop': hardDrop(game); break;
    case 'hold': holdPiece(game); break;
  }
  afterStep();
}

// ================== PENGATURAN ==================
function setToggle(btn, on, labelOn = 'ON', labelOff = 'OFF') {
  btn.textContent = on ? labelOn : labelOff;
  btn.classList.toggle('on', on);
  btn.classList.toggle('off', !on);
}

function syncSoundButtons() {
  setToggle(btnSetSound, settings.sound);
  btnGameSound.textContent = settings.sound ? 'SFX:ON' : 'SFX:OFF';
}

function applySettingsToUI() {
  settingsLevelEl.textContent = settings.startLevel;
  game.startLevel = settings.startLevel;
  audio.enabled = settings.sound;
  syncSoundButtons();
  setToggle(btnSetCrt, settings.crt);
  crtOverlay.classList.toggle('hidden', !settings.crt);
}

function toggleSound() {
  audio.unlock();
  settings.sound = !settings.sound;
  audio.enabled = settings.sound;
  saveSettings();
  syncSoundButtons();
  if (settings.sound && game.status === 'playing') audio.startBGM();
  else audio.stopBGM();
}

function toggleCrt() {
  settings.crt = !settings.crt;
  crtOverlay.classList.toggle('hidden', !settings.crt);
  setToggle(btnSetCrt, settings.crt);
  saveSettings();
}

function changeStartLevel(delta) {
  settings.startLevel = Math.min(10, Math.max(1, settings.startLevel + delta));
  game.startLevel = settings.startLevel;
  settingsLevelEl.textContent = settings.startLevel;
  popElement(settingsLevelEl, 1.4);
  saveSettings();
}

// ================== EVENT BINDING ==================
function bindEvents() {
  document.addEventListener('keydown', (e) => {
    if (game.status === 'playing') {
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
      switch (e.key) {
        case 'ArrowLeft': case 'a': case 'A': handleAction('left'); break;
        case 'ArrowRight': case 'd': case 'D': handleAction('right'); break;
        case 'ArrowDown': case 's': case 'S': handleAction('down'); break;
        case 'ArrowUp': case 'w': case 'W': case 'x': case 'X': handleAction('rotate'); break;
        case ' ': handleAction('drop'); break;
        case 'c': case 'C': case 'Shift': handleAction('hold'); break;
        case 'p': case 'P': case 'Escape': pauseGame(); break;
      }
    } else if (game.status === 'paused' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
      resumeGame();
    }
  });

  document.querySelectorAll('.ctrl-btn').forEach((btn) => {
    const action = btn.dataset.action;
    let repeatTimer = null;
    let repeatInterval = null;

    const stopRepeat = () => {
      btn.classList.remove('pressed');
      if (repeatTimer) clearTimeout(repeatTimer);
      if (repeatInterval) clearInterval(repeatInterval);
      repeatTimer = null;
      repeatInterval = null;
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      btn.classList.add('pressed');
      handleAction(action);
      if (action === 'left' || action === 'right' || action === 'down') {
        repeatTimer = setTimeout(() => {
          repeatInterval = setInterval(() => handleAction(action), 75);
        }, 170);
      }
    });
    btn.addEventListener('pointerup', stopRepeat);
    btn.addEventListener('pointercancel', stopRepeat);
    btn.addEventListener('pointerleave', stopRepeat);
  });

  $('btn-play').addEventListener('click', startGame);
  $('btn-settings').addEventListener('click', () => showScreen('settings'));
  $('btn-how-to').addEventListener('click', () => openModal(modalHowto));
  $('btn-close-howto').addEventListener('click', () => hideModal(modalHowto));
  $('btn-settings-back').addEventListener('click', () => showScreen('menu'));

  $('btn-set-level-dec').addEventListener('click', () => changeStartLevel(-1));
  $('btn-set-level-inc').addEventListener('click', () => changeStartLevel(1));
  btnSetSound.addEventListener('click', toggleSound);
  btnGameSound.addEventListener('click', toggleSound);
  btnSetCrt.addEventListener('click', toggleCrt);
  btnSetFs.addEventListener('click', toggleFullscreen);
  btnGameFs.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenButtons);

  $('btn-reset').addEventListener('click', () => openModal(modalConfirm));
  $('btn-reset-yes').addEventListener('click', resetAllData);
  $('btn-reset-no').addEventListener('click', () => hideModal(modalConfirm));

  $('btn-pause').addEventListener('click', pauseGame);
  $('btn-resume').addEventListener('click', resumeGame);
  $('btn-restart-pause').addEventListener('click', startGame);
  $('btn-quit-menu').addEventListener('click', backToMenu);
  $('btn-play-again').addEventListener('click', startGame);
  $('btn-go-menu').addEventListener('click', backToMenu);

  document.querySelectorAll('.pixel-btn').forEach((btn) => {
    btn.addEventListener('pointerenter', () => motion.to(btn, { scale: 1.04, duration: 0.15, ease: 'power2.out' }));
    btn.addEventListener('pointerleave', () => motion.to(btn, { scale: 1, duration: 0.2, ease: 'power2.out' }));
    btn.addEventListener('pointerdown', () => motion.to(btn, { scale: 0.94, duration: 0.07, ease: 'power1.out' }));
    btn.addEventListener('pointerup', () => motion.to(btn, { scale: 1, duration: 0.25, ease: 'back.out(3)' }));
  });

  const portraitMobile = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
  const onOrientation = () => {
    if (portraitMobile.matches && game.status === 'playing') pauseGame();
    resizeGameCanvas();
  };
  portraitMobile.addEventListener('change', onOrientation);
  window.addEventListener('resize', resizeGameCanvas);
}

// ================== LATAR ANIMASI ==================
const bgBlocks = [];

function seedBackground() {
  bgBlocks.length = 0;
  const palette = ['#ff2b3d', '#1f6bff', '#ffd60a', '#1fd65f', '#c04dff'];
  for (let i = 0; i < 16; i++) {
    bgBlocks.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: 14 + Math.floor(Math.random() * 14),
      speed: 0.4 + Math.random() * 0.8,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }
}

function animateBackground() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  for (const b of bgBlocks) {
    bgCtx.fillStyle = b.color;
    bgCtx.fillRect(b.x, b.y, b.size, b.size);
    bgCtx.strokeStyle = '#07081a';
    bgCtx.strokeRect(b.x, b.y, b.size, b.size);
    b.y += b.speed;
    if (b.y > bgCanvas.height + 20) {
      b.y = -30;
      b.x = Math.random() * bgCanvas.width;
    }
  }
  requestAnimationFrame(animateBackground);
}

// ================== INIT (dipanggil dari Tetris.js) ==================
export function initUI(engine) {
  ({ game, COLS, ROWS, COLORS, SHAPES, resetGame, movePiece, softDrop, hardDrop, tryRotate, holdPiece, stepGravity } = engine);

  buildUI();
  cacheDom();
  loadSettings();
  loadHighScore();
  game.startLevel = settings.startLevel;
  applySettingsToUI();
  bindEvents();
  seedBackground();

  const boot = () => {
    resizeGameCanvas();
    animateBackground();
    startRotateHint();
    runLoader();
  };
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
}