/* QUARTER GAME STATION
   Tap-to-Fullscreen & Landscape Gate + Cinematic Intro
*/
(() => {
  'use strict';

  const T = {
    pieces: 650,
    ring: 1700,
    tail: 2450,
    word: 3050,
    sub: 3550,
    total: 5200,
    fade: 420
  };

  let active = false;
  let overlay = null;
  let timers = [];
  let orientationHandler = null;
  let cinematicStarted = false;
  let gateAccepted = false;

  const isPhone = (() => {
    const coarse = window.matchMedia &&
      matchMedia('(pointer: coarse)').matches;
    const shortSide = Math.min(
      screen.width || innerWidth,
      screen.height || innerHeight
    );
    return !!coarse && shortSide <= 640;
  })();

  const css = `
    html.qgs-lock,body.qgs-lock {
      overflow:hidden!important;
      overscroll-behavior:none!important;
      touch-action:none!important;
    }

    #qgs-intro {
      position:fixed;
      inset:0;
      width:100%;
      height:100%;
      height:100dvh;
      z-index:2147483647;
      display:grid;
      place-items:center;
      overflow:hidden;
      background:
        radial-gradient(ellipse at 50% 35%, #163d7a 0%, #081c40 52%, #030b1a 100%);
      color:#f4f8ff;
      font-family:"Poppins",Inter,system-ui,sans-serif;
      opacity:0;
      visibility:hidden;
      transition:opacity .32s ease,visibility .32s ease;
      user-select:none;
      -webkit-user-select:none;
      touch-action:manipulation;
      padding:env(safe-area-inset-top)
        env(safe-area-inset-right)
        env(safe-area-inset-bottom)
        env(safe-area-inset-left);
    }

    #qgs-intro.qgs-visible {
      opacity:1;
      visibility:visible;
    }

    #qgs-intro.qgs-leave {
      opacity:0;
    }

    #qgs-intro:before {
      content:"";
      position:absolute;
      inset:0;
      pointer-events:none;
      opacity:.24;
      background-image:
        linear-gradient(rgba(255,255,255,.09) 1px,transparent 1px),
        linear-gradient(90deg,rgba(255,255,255,.09) 1px,transparent 1px);
      background-size:48px 48px;
      mask-image:radial-gradient(ellipse,#000 10%,transparent 76%);
      -webkit-mask-image:radial-gradient(ellipse,#000 10%,transparent 76%);
    }

    #qgs-intro .qgs-stage {
      position:relative;
      z-index:1;
      width:100%;
      height:100%;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      text-align:center;
      padding:24px;
    }

    /* ---- Tap Layer: Fullscreen & Landscape Gate (Gray + Tapping Finger) ---- */
    #qgs-intro.qgs-gate {
      background:
        radial-gradient(ellipse at 50% 42%, #4a4f57 0%, #34383f 56%, #23262b 100%);
    }

    #qgs-intro.qgs-gate:before {
      opacity:.14;
      background-image:
        linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),
        linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px);
    }

    #qgs-intro .qgs-tap-gate {
      display:none;
      position:absolute;
      inset:0;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      gap:18px;
      padding:28px;
      cursor:pointer;
      -webkit-tap-highlight-color:transparent;
    }

    #qgs-intro.qgs-gate .qgs-tap-gate {
      display:flex;
    }

    #qgs-intro .qgs-tap-visual {
      position:relative;
      width:140px;
      height:140px;
      display:grid;
      place-items:center;
    }

    #qgs-intro .qgs-ripple {
      position:absolute;
      top:30px;
      left:49%;
      width:22px;
      height:22px;
      margin-left:-11px;
      border-radius:50%;
      border:2.5px solid rgba(255,255,255,.88);
      opacity:0;
      pointer-events:none;
    }

    #qgs-intro.qgs-gate .qgs-ripple-a {
      animation:qgs-ripple-tap 1.9s ease-out infinite;
    }

    #qgs-intro.qgs-gate .qgs-ripple-b {
      animation:qgs-ripple-tap 1.9s 0.34s ease-out infinite;
    }

    #qgs-intro .qgs-finger {
      position:relative;
      z-index:2;
      width:86px;
      height:86px;
      margin-top:26px;
      color:#ffffff;
      filter:drop-shadow(0 12px 22px rgba(0,0,0,.38));
      transform-origin:50% 85%;
    }

    #qgs-intro.qgs-gate .qgs-finger {
      animation:qgs-finger-tap 1.9s cubic-bezier(.32,.04,.22,1) infinite;
    }

    #qgs-intro .qgs-tap-title {
      font-size:clamp(22px,5vw,28px);
      font-weight:800;
      letter-spacing:-.02em;
      color:#ffffff;
      line-height:1.15;
    }

    #qgs-intro .qgs-tap-sub {
      max-width:300px;
      font-size:13.5px;
      font-weight:500;
      line-height:1.55;
      color:#d2d6dc;
    }

    #qgs-intro .qgs-tap-hint {
      margin-top:4px;
      padding:7px 16px;
      border-radius:999px;
      border:1px solid rgba(255,255,255,.28);
      background:rgba(255,255,255,.1);
      font-size:11px;
      font-weight:700;
      letter-spacing:.1em;
      text-transform:uppercase;
      color:#f2f4f7;
    }

    @keyframes qgs-finger-tap {
      0%   { transform:translateY(0) scale(1); }
      10%  { transform:translateY(-10px) scale(0.95); }
      20%  { transform:translateY(2px) scale(1.02); }
      32%  { transform:translateY(-10px) scale(0.95); }
      44%  { transform:translateY(2px) scale(1.02); }
      60%, 100% { transform:translateY(0) scale(1); }
    }

    @keyframes qgs-ripple-tap {
      0%, 8% { opacity:0; transform:scale(0.5); }
      12%    { opacity:0.95; transform:scale(0.8); }
      42%    { opacity:0; transform:scale(3.4); }
      100%   { opacity:0; transform:scale(3.4); }
    }

    /* ---- Orientation Wait ---- */
    #qgs-intro .qgs-orient {
      display:none;
      position:absolute;
      inset:0;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      gap:22px;
      padding:24px;
    }

    #qgs-intro.qgs-waiting .qgs-orient {
      display:flex;
    }

    #qgs-intro .qgs-phone-icon {
      width:108px;
      height:108px;
      filter:drop-shadow(0 0 18px rgba(120,180,255,.35));
      animation:qgs-phone-rock 1.8s ease-in-out infinite;
    }

    #qgs-intro .qgs-phone-icon svg {
      width:100%;
      height:100%;
    }

    #qgs-intro .qgs-orient-title {
      font-size:clamp(18px,3.5vw,23px);
      font-weight:800;
      letter-spacing:.08em;
      text-transform:uppercase;
      color:#ffffff;
    }

    #qgs-intro .qgs-orient-help {
      max-width:320px;
      font-size:13px;
      line-height:1.6;
      color:#b9d1f4;
    }

    #qgs-intro .qgs-orient-line {
      width:116px;
      height:4px;
      border-radius:999px;
      background:#17325e;
      overflow:hidden;
    }

    #qgs-intro .qgs-orient-line i {
      display:block;
      width:38%;
      height:100%;
      border-radius:999px;
      background:#ffffff;
      animation:qgs-scan 1.4s ease-in-out infinite;
    }

    /* ---- Cinematic Intro (White BG + Black Face Circle -> Letter-by-Letter -> Stick Logo) ---- */
    #qgs-intro.qgs-ready {
      background:#ffffff;
      color:#111111;
    }

    #qgs-intro.qgs-ready:before {
      display:none;
    }

    #qgs-intro .qgs-cinema {
      display:none;
      align-items:center;
      justify-content:center;
      flex-direction:column;
      gap:24px;
      width:100%;
      padding:24px;
    }

    #qgs-intro.qgs-ready .qgs-cinema {
      display:flex;
    }

    #qgs-intro.qgs-ready .qgs-orient,
    #qgs-intro.qgs-ready .qgs-tap-gate {
      display:none;
    }

    #qgs-intro .qgs-actor-row {
      position:relative;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:22px;
    }

    /* Wrapper that morphs from black face circle into black stick logo */
    #qgs-intro .qgs-morph-stage {
      position:relative;
      width:168px;
      height:124px;
      display:grid;
      place-items:center;
    }

    #qgs-intro .qgs-orb {
      position:absolute;
      width:86px;
      height:86px;
      border-radius:50%;
      background:#111111;
      display:grid;
      place-items:center;
      transform:scale(0);
      box-shadow:0 12px 28px rgba(0,0,0,.14);
    }

    #qgs-intro.qgs-ready .qgs-orb {
      animation:
        qgs-orb-pop .62s .08s cubic-bezier(.22,1.35,.36,1) forwards,
        qgs-orb-morph .55s 2.95s cubic-bezier(.5,0,.2,1) forwards;
    }

    #qgs-intro .qgs-face {
      position:relative;
      width:52px;
      height:36px;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      gap:6px;
    }

    #qgs-intro.qgs-ready .qgs-face {
      animation:qgs-face-look 2.6s .55s ease-in-out forwards;
    }

    #qgs-intro .qgs-eyes {
      display:flex;
      gap:13px;
      align-items:center;
    }

    #qgs-intro .qgs-eye {
      width:10px;
      height:13px;
      border-radius:999px;
      background:#ffffff;
      transform-origin:center;
    }

    #qgs-intro.qgs-ready .qgs-eye {
      animation:qgs-blink 2.5s .85s ease-in-out 1;
    }

    #qgs-intro .qgs-smile {
      width:22px;
      height:11px;
      border:3px solid #ffffff;
      border-top:0;
      border-radius:0 0 22px 22px;
    }

    /* Black Stick / Gamepad Logo revealed after circle morphs */
    #qgs-intro .qgs-stick {
      position:absolute;
      width:146px;
      height:106px;
      color:#111111;
      opacity:0;
      transform:scale(0.55) rotate(-8deg);
      filter:drop-shadow(0 14px 26px rgba(0,0,0,.16));
    }

    #qgs-intro.qgs-ready .qgs-stick {
      animation:qgs-stick-in .68s 3.12s cubic-bezier(.2,1.35,.32,1) forwards;
    }

    /* Letter-by-letter GAME STATION text */
    #qgs-intro .qgs-word {
      display:flex;
      flex-wrap:nowrap;
      align-items:center;
      justify-content:center;
      gap:0;
      font-size:clamp(22px,6vmin,40px);
      font-weight:800;
      letter-spacing:.08em;
      text-transform:uppercase;
      color:#111111;
      line-height:1.1;
      white-space:nowrap;
    }

    #qgs-intro .qgs-ch {
      display:inline-block;
      opacity:0;
      transform:translateY(16px) scale(.86);
    }

    #qgs-intro .qgs-sp {
      display:inline-block;
      width:0.38em;
    }

    #qgs-intro.qgs-ready .qgs-ch {
      animation:qgs-ch-in .38s cubic-bezier(.22,1.28,.36,1) forwards;
      animation-delay:calc(0.88s + (var(--i) * 0.11s));
    }

    #qgs-intro.qgs-ready .qgs-word {
      animation:qgs-word-out .45s 2.95s ease-in forwards;
    }

    #qgs-intro .qgs-sub {
      margin-top:-12px;
      font-size:11px;
      font-weight:700;
      letter-spacing:.42em;
      text-transform:uppercase;
      color:#555555;
      opacity:0;
    }

    #qgs-intro.qgs-ready .qgs-sub {
      animation:qgs-sub-in .5s 3.45s ease forwards;
    }

    #qgs-intro .qgs-progress {
      position:absolute;
      left:50%;
      bottom:max(24px,env(safe-area-inset-bottom));
      width:120px;
      height:3px;
      margin-left:-60px;
      background:#e5e5e5;
      border-radius:999px;
      overflow:hidden;
      display:none;
    }

    #qgs-intro.qgs-ready .qgs-progress {
      display:block;
    }

    #qgs-intro .qgs-progress i {
      display:block;
      width:100%;
      height:100%;
      background:#111111;
      transform:scaleX(0);
      transform-origin:left;
    }

    #qgs-intro.qgs-ready .qgs-progress i {
      animation:qgs-progress 5200ms linear forwards;
    }

    @keyframes qgs-orb-pop {
      0% { transform:scale(0) translateY(18px); }
      70% { transform:scale(1.08) translateY(-4px); }
      100% { transform:scale(1) translateY(0); }
    }

    @keyframes qgs-face-look {
      0%   { transform:translate(0, 0); }
      18%  { transform:translate(-6px, 5px); }
      45%  { transform:translate(7px, 5px); }
      72%  { transform:translate(0, 4px); }
      100% { transform:translate(0, 0) scale(0.7); opacity:0; }
    }

    @keyframes qgs-blink {
      0%, 42%, 52%, 100% { transform:scaleY(1); }
      47% { transform:scaleY(0.12); }
    }

    @keyframes qgs-orb-morph {
      0%   { transform:scale(1, 1); border-radius:50%; opacity:1; }
      55%  { transform:scale(1.55, 0.72); border-radius:36px; opacity:1; }
      100% { transform:scale(1.4, 0.85); border-radius:32px; opacity:0; }
    }

    @keyframes qgs-stick-in {
      0%   { opacity:0; transform:scale(0.55) rotate(-6deg); }
      65%  { opacity:1; transform:scale(1.07) rotate(2deg); }
      100% { opacity:1; transform:scale(1) rotate(0deg); }
    }

    @keyframes qgs-ch-in {
      to { opacity:1; transform:translateY(0) scale(1); }
    }

    @keyframes qgs-word-out {
      to { opacity:0; transform:translateY(-14px) scale(0.92); }
    }

    @keyframes qgs-sub-in {
      to { opacity:1; }
    }

    @keyframes qgs-phone-rock {
      0%,100% {transform:rotate(0) scale(1)}
      35%,65% {transform:rotate(-90deg) scale(1.06)}
      85% {transform:rotate(0)}
    }

    @keyframes qgs-scan {
      0% {transform:translateX(-120%)}
      100% {transform:translateX(290%)}
    }

    @keyframes qgs-fall-a {
      0% {opacity:0;transform:translate(-35px,-390px) rotate(-25deg)}
      18% {opacity:1}
      68% {transform:translate(0,7px) rotate(1deg)}
      100% {opacity:1;transform:translate(0,0) rotate(0)}
    }

    @keyframes qgs-fall-b {
      0% {opacity:0;transform:translate(45px,-470px) rotate(28deg)}
      18% {opacity:1}
      68% {transform:translate(0,7px) rotate(-1deg)}
      100% {opacity:1;transform:translate(0,0) rotate(0)}
    }

    @keyframes qgs-thicken {
      to {stroke-width:15}
    }

    @keyframes qgs-flash {
      0% {opacity:.85;transform:scale(.9)}
      100% {opacity:0;transform:scale(1.5)}
    }

    @keyframes qgs-logo-glow {
      0%,100% {filter:drop-shadow(0 0 7px rgba(120,180,255,.28))}
      50% {filter:drop-shadow(0 0 24px rgba(120,180,255,.8))}
    }

    @keyframes qgs-tail {
      0% {opacity:0;transform:translate(14px,145px)}
      30%,100% {opacity:1;transform:translate(0,0)}
    }

    @keyframes qgs-word {
      to {opacity:1;transform:translateY(0);filter:blur(0)}
    }

    @keyframes qgs-fade {
      to {opacity:1}
    }

    @keyframes qgs-progress {
      to {transform:scaleX(1)}
    }

    @media(max-height:420px) {
      #qgs-intro .qgs-logo {
        width:clamp(90px,34vh,140px);
        height:clamp(90px,34vh,140px);
      }
      #qgs-intro .qgs-word {
        font-size:clamp(16px,5vh,25px);
        margin-top:10px;
      }
      #qgs-intro .qgs-sub {
        display:none;
      }
    }
  `;

  const markup = `
    <div class="qgs-stage">

      <!-- Step 1: Tap screen for Fullscreen & Landscape (Gray + Tapping Finger) -->
      <section class="qgs-tap-gate" id="qgsTapGate" aria-live="polite">
        <div class="qgs-tap-visual" aria-hidden="true">
          <span class="qgs-ripple qgs-ripple-a"></span>
          <span class="qgs-ripple qgs-ripple-b"></span>
          <svg class="qgs-finger" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g transform="translate(8, 0)">
              <!-- Clean index finger on the left + thumb tucked lower-left + 3 curled fingers on the right -->
              <path d="M19 36V12a4.5 4.5 0 0 1 9 0v14h2.5a3.8 3.8 0 0 1 3.8 3.8V31h2.2a3.6 3.6 0 0 1 3.6 3.6V36h1.9a3.5 3.5 0 0 1 3.5 3.5V45c0 8.2-6 14.5-14 14.5h-6.8c-5.2 0-9.6-2.9-12-7.4L6.8 40.6a3.9 3.9 0 0 1 1.7-5.2 4 4 0 0 1 5.3 1.5L19 44.5V36z" fill="#ffffff" stroke="#23262b" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
              <path d="M28 24v7.5M34.3 29.5v6M40.1 34.5v5" stroke="#23262b" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
            </g>
          </svg>
        </div>
        <div class="qgs-tap-title">Ketuk Layar</div>
        <div class="qgs-tap-sub" id="qgsTapDesc">
          Ketuk layar untuk mengaktifkan mode fullscreen dan landscape.
        </div>
        <div class="qgs-tap-hint">Fullscreen - Landscape</div>
      </section>

      <!-- Step 2 (if phone still portrait): Rotate prompt -->
      <section class="qgs-orient" aria-live="polite">
        <div class="qgs-phone-icon">
          <svg viewBox="0 0 112 112">
            <rect x="35" y="12" width="42" height="84"
              rx="9" fill="none" stroke="#ffffff" stroke-width="3"/>
            <path d="M49 21h14M51 86h10"
              stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
            <path d="M16 43a42 42 0 0 1 24-30M96 69a42 42 0 0 1-24 30"
              fill="none" stroke="#9bc4ff" stroke-width="2"
              stroke-dasharray="4 6"/>
            <path d="M33 10l8 2-2 8M79 102l-8-2 2-8"
              fill="none" stroke="#9bc4ff" stroke-width="2"/>
          </svg>
        </div>

        <div class="qgs-orient-title">Putar perangkat</div>

        <div class="qgs-orient-help">
          Ubah posisi HP menjadi horizontal untuk melanjutkan. Layar akan mulai otomatis saat posisi sudah landscape.
        </div>

        <div class="qgs-orient-line"><i></i></div>
      </section>

      <!-- Step 3: Cinematic Intro -->
      <section class="qgs-cinema" aria-label="Quarter Game Station Intro">
        <div class="qgs-actor-row">
          <div class="qgs-morph-stage">
            <div class="qgs-orb" aria-hidden="true">
              <div class="qgs-face">
                <div class="qgs-eyes">
                  <span class="qgs-eye"></span>
                  <span class="qgs-eye"></span>
                </div>
                <span class="qgs-smile"></span>
              </div>
            </div>
            <svg class="qgs-stick" viewBox="0 0 120 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M30 22h60a24 24 0 0 1 23.2 29.9l-4.2 18.6A12 12 0 0 1 88 73.2L77.5 60h-35L32 73.2a12 12 0 0 1-21-2.7L6.8 51.9A24 24 0 0 1 30 22z" fill="#111111"/>
              <path d="M34 36v16M26 44h16" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>
              <circle cx="80" cy="39" r="4.8" fill="#ffffff"/>
              <circle cx="92" cy="48" r="4.8" fill="#ffffff"/>
            </svg>
          </div>

          <div class="qgs-word"><span class="qgs-ch" style="--i:0">G</span><span class="qgs-ch" style="--i:1">A</span><span class="qgs-ch" style="--i:2">M</span><span class="qgs-ch" style="--i:3">E</span><span class="qgs-sp" aria-hidden="true"></span><span class="qgs-ch" style="--i:4">S</span><span class="qgs-ch" style="--i:5">T</span><span class="qgs-ch" style="--i:6">A</span><span class="qgs-ch" style="--i:7">T</span><span class="qgs-ch" style="--i:8">I</span><span class="qgs-ch" style="--i:9">O</span><span class="qgs-ch" style="--i:10">N</span></div>
          <div class="qgs-sub">Quarter</div>
        </div>
      </section>

      <div class="qgs-progress"><i></i></div>
    </div>
  `;

  function addStyle() {
    if (document.getElementById('qgs-intro-style')) return;
    const style = document.createElement('style');
    style.id = 'qgs-intro-style';
    style.textContent = css;
    document.head.appendChild(style);
  }

  function requestFullscreenAndLandscape() {
    const root = document.documentElement;
    const request =
      root.requestFullscreen ||
      root.webkitRequestFullscreen ||
      root.msRequestFullscreen;

    const lock = () => {
      try {
        if (screen.orientation && screen.orientation.lock) {
          const p = screen.orientation.lock('landscape');
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_) {}
    };

    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement && request) {
        const res = request.call(root, { navigationUI: 'hide' });
        if (res && typeof res.then === 'function') {
          res.then(lock).catch(() => lock());
          return;
        }
      }
    } catch (_) {}
    lock();
  }

  function isLandscape() {
    return window.innerWidth >= window.innerHeight;
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function finish(done) {
    if (!active) return;
    active = false;
    clearTimers();

    if (orientationHandler) {
      window.removeEventListener('resize', orientationHandler);
      window.removeEventListener('orientationchange', orientationHandler);
      if (screen.orientation && screen.orientation.removeEventListener) {
        screen.orientation.removeEventListener('change', orientationHandler);
      }
      orientationHandler = null;
    }

    document.documentElement.classList.remove('qgs-lock');
    document.body.classList.remove('qgs-lock');

    if (overlay) {
      const old = overlay;
      old.classList.add('qgs-leave');
      setTimeout(() => {
        old.remove();
        if (overlay === old) overlay = null;
        if (typeof done === 'function') done();
      }, T.fade);
    } else if (typeof done === 'function') {
      done();
    }
  }

  function startCinematic(done, opts) {
    if (!active || cinematicStarted) return;
    cinematicStarted = true;

    if (opts && opts.skipCinematic) {
      finish(done);
      return;
    }

    overlay.classList.remove('qgs-gate', 'qgs-waiting');
    overlay.classList.add('qgs-ready');

    timers.push(setTimeout(() => finish(done), T.total));
  }

  function proceedAfterGate(done, opts) {
    if (!active || gateAccepted) return;
    gateAccepted = true;

    // Executed directly inside the user's tap/click gesture
    requestFullscreenAndLandscape();

    overlay.classList.remove('qgs-gate');

    if (isPhone && !isLandscape()) {
      overlay.classList.add('qgs-waiting');
      orientationHandler = () => {
        if (!active || cinematicStarted) return;
        if (isLandscape()) {
          startCinematic(done, opts);
        }
      };
      window.addEventListener('resize', orientationHandler);
      window.addEventListener('orientationchange', orientationHandler);
      if (screen.orientation && screen.orientation.addEventListener) {
        screen.orientation.addEventListener('change', orientationHandler);
      }
      return;
    }

    startCinematic(done, opts);
  }

  function play(onComplete, opts) {
    if (active) return;
    active = true;
    cinematicStarted = false;
    gateAccepted = false;
    clearTimers();

    addStyle();

    const old = document.getElementById('qgs-intro');
    if (old) old.remove();

    overlay = document.createElement('div');
    overlay.id = 'qgs-intro';
    overlay.className = 'qgs-gate';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Quarter Game Station Intro');
    overlay.innerHTML = markup.trim();
    document.body.appendChild(overlay);

    document.documentElement.classList.add('qgs-lock');
    document.body.classList.add('qgs-lock');

    const tapGate = overlay.querySelector('#qgsTapGate');
    if (tapGate) {
      const onTap = (ev) => {
        if (ev && ev.type === 'touchend') ev.preventDefault();
        proceedAfterGate(onComplete, opts);
      };
      tapGate.addEventListener('click', onTap);
      tapGate.addEventListener('touchend', onTap, { passive: false });
    } else {
      proceedAfterGate(onComplete, opts);
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (overlay) overlay.classList.add('qgs-visible');
      });
    });
  }

  window.GameStationIntro = { play };
})();
