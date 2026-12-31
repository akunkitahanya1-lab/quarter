/* QUARTER CONTROLLER — Main Application Orchestrator (v3)
 * Includes:
 *   - D-PAD multi-direction pointer input & dual analog sticks
 *   - Unified group editing + snapping guides + adaptive Property Inspector
 *   - Button Identity SVG system (Quarter Original / PlayStation / Xbox)
 *   - 5 Button Shapes + 5 Materials + fine border/fill/shadow/symbol controls
 *   - Controller Labels visibility (All / None / Custom) & typography
 *   - Interactive Background Studio (drag, pinch-to-zoom, wheel zoom, fit, filters, live preview)
 */

(function () {
  'use strict';

  /* =========================================================
   * CUSTOM SVG GLYPHS — ZERO EMOJIS, ZERO UNICODE DECORATIVES
   * ========================================================= */
  const IDENTITY_GLYPHS = {
    quarter: {
      STAR: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-linejoin="round"><polygon points="18,5.5 21.2,13.2 29.5,13.8 23.2,19.2 25.1,27.3 18,22.9 10.9,27.3 12.8,19.2 6.5,13.8 14.8,13.2" stroke-width="1.9"/></svg>',
      O: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M23.5 8.5a10.2 10.2 0 1 0 3.8 14.2 8.2 8.2 0 0 1-11.2-11.2 8.2 8.2 0 0 1 7.4-3z" stroke-width="1.9"/></svg>',
      DIAMOND: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-linecap="round"><line x1="18" y1="9" x2="18" y2="27" stroke-width="2.2"/><line x1="9" y1="18" x2="27" y2="18" stroke-width="2.2"/></svg>',
      Q: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-linecap="round"><line x1="9" y1="18" x2="27" y2="18" stroke-width="2.2"/></svg>'
    },
    playstation: {
      STAR: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><polygon points="18,8 28,26 8,26"/></svg>',
      DIAMOND: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="9" y="9" width="18" height="18" rx="1"/></svg>',
      O: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="18" cy="18" r="9.5"/></svg>',
      Q: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="10" y1="10" x2="26" y2="26"/><line x1="26" y1="10" x2="10" y2="26"/></svg>'
    },
    xbox: {
      STAR: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="11,9 18,19 25,9"/><line x1="18" y1="19" x2="18" y2="27"/></svg>',
      DIAMOND: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="11" y1="9" x2="25" y2="27"/><line x1="25" y1="9" x2="11" y2="27"/></svg>',
      O: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9h6.5a4.5 4.5 0 0 1 0 9H12V9z"/><path d="M12 18h7.5a4.5 4.5 0 0 1 0 9H12v-9z"/></svg>',
      Q: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="10.5,27 18,9 25.5,27"/><line x1="13" y1="21" x2="23" y2="21"/></svg>'
    }
  };

  const IDENTITY_LABELS = {
    quarter: { STAR: 'Primary', O: 'Secondary', DIAMOND: 'Special', Q: 'Utility' },
    playstation: { STAR: 'Triangle', DIAMOND: 'Square', O: 'Circle', Q: 'Cross' },
    xbox: { STAR: 'Y', DIAMOND: 'X', O: 'B', Q: 'A' }
  };

  const input = new window.QuarterInput.QuarterInputEngine();
  const settings = new window.QuarterSettings.QuarterSettingsManager();
  const bg = new window.QuarterBackground.QuarterBackgroundManager();
  const realtime = new window.QuarterRealtime.QuarterRealtimeClient(updateRoomStatusUI, handleIncomingGameEvent);
  let qrStream = null;
  let qrScanRaf = 0;

  function renderGameGuide(gameId) {
    const listEl = qs('#qc-game-guide-list');
    const nameEl = qs('#qc-game-name-display');
    const reg = window.QuarterRealtime.GAME_REGISTRY || {};
    const g = reg[gameId] || reg['island-racing'];
    if (nameEl && g) nameEl.textContent = g.name;
    if (!listEl || !g) return;
    listEl.innerHTML = (g.guide || []).map(function (row) {
      return '<div class="qc-field-row"><span style="color:var(--qc-text);font-weight:600;">' + row[0] + '</span><span>' + row[1] + '</span></div>';
    }).join('');
  }

  function handleIncomingGameEvent(event, payload, game) {
    if (event === 'race-start') {
      showToast((game ? game.name : 'Game') + ' dimulai');
    } else if (event === 'race-pause' && payload) {
      showToast(payload.paused ? 'Balapan dijeda' : 'Balapan dilanjutkan');
    } else if (event === 'race-finish') {
      showToast('Balapan selesai');
    } else if (event === 'room-full' && payload) {
      showToast(payload.message || 'Room penuh');
    }
  }

  function stopQrScanner() {
    if (qrScanRaf) { cancelAnimationFrame(qrScanRaf); qrScanRaf = 0; }
    if (qrStream) {
      qrStream.getTracks().forEach(function (t) { try { t.stop(); } catch (_) {} });
      qrStream = null;
    }
    const vid = qs('#qc-qr-video');
    if (vid) vid.srcObject = null;
    const wrap = qs('#qc-qr-scanner-wrap');
    if (wrap) wrap.style.display = 'none';
  }

  async function startQrScanner() {
    const wrap = qs('#qc-qr-scanner-wrap');
    const msg = qs('#qc-qr-scan-msg');
    const vid = qs('#qc-qr-video');
    if (!wrap || !vid) return;
    wrap.style.display = 'flex';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (msg) msg.textContent = 'Kamera tidak tersedia di perangkat ini. Tempel link QR atau masukkan PIN langsung.';
      return;
    }
    if (typeof window.BarcodeDetector === 'undefined') {
      if (msg) msg.textContent = 'Browser belum mendukung pemindai QR otomatis. Tempel link QR di bawah atau masukkan PIN.';
      return;
    }
    try {
      qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      vid.srcObject = qrStream;
      await vid.play();
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      if (msg) msg.textContent = 'Arahkan kamera ke QR Code di lobby game.';
      const scanTick = async () => {
        if (!qrStream) return;
        try {
          const codes = await detector.detect(vid);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            const parsed = window.QuarterRealtime.parseQrPayload(codes[0].rawValue);
            if (parsed && parsed.fullPin) {
              stopQrScanner();
              if (qs('#qc-game-select')) qs('#qc-game-select').value = parsed.game.id;
              if (qs('#qc-room-code-input')) qs('#qc-room-code-input').value = parsed.fullPin;
              renderGameGuide(parsed.game.id);
              const name = (qs('#qc-player-name-input') && qs('#qc-player-name-input').value) || 'RACER';
              const res = await realtime.connectGame(parsed.fullPin, name, parsed.game.id);
              if (res && res.ok) showToast('Terhubung ke ' + res.game.name + ' (' + res.pin + ')');
              return;
            }
          }
        } catch (_) {}
        qrScanRaf = requestAnimationFrame(scanTick);
      };
      qrScanRaf = requestAnimationFrame(scanTick);
    } catch (_) {
      if (msg) msg.textContent = 'Izin kamera ditolak. Tempel link QR atau masukkan PIN secara manual.';
    }
  }
  const gamepad = new window.QuarterGamepad.QuarterGamepadManager(input, updateGamepadStatusUI);

  let stageEl;
  let layout;
  let toastTimer = null;
  let activePointers = { L: null, R: null, DPAD: null };

  // Background Studio state
  let studioDraft = null;
  let studioTransform = null;
  let studioDrag = null;
  let studioPinchDist = null;
  let studioPinchScale = 1;


  /* =========================================================
   * SYNTHESIZED PS-STYLE TACTILE CLICK SOUND (Web Audio API)
   * Zero external audio files. Auto-unlocks on first gesture.
   * ========================================================= */
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (_) { /* ignore */ }
    }
    return audioCtx;
  }

  function playClickSound(kind) {
    if (!settings.values.soundEnabled) return;
    const vol = Math.max(0, Math.min(1, settings.values.soundVolume !== undefined ? settings.values.soundVolume : 0.65));
    if (vol <= 0.01) return;
    const ctx = ensureAudio();
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      // Short filtered noise burst for physical micro-switch snap
      const dur = kind === 'release' ? 0.014 : 0.022;
      const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      if (kind === 'shoulder') { filter.frequency.value = 1150; filter.Q.value = 1.6; }
      else if (kind === 'dpad') { filter.frequency.value = 2400; filter.Q.value = 2.0; }
      else if (kind === 'release') { filter.frequency.value = 1600; filter.Q.value = 1.8; }
      else if (kind === 'system') { filter.frequency.value = 2000; filter.Q.value = 2.2; }
      else { filter.frequency.value = 2850; filter.Q.value = 1.9; }

      const nGain = ctx.createGain();
      const baseN = kind === 'release' ? 0.09 : (kind === 'shoulder' ? 0.22 : 0.2);
      nGain.gain.setValueAtTime(baseN * vol, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      // Subtle crisp tonal body (PS tactile pop)
      if (kind !== 'release') {
        const osc = ctx.createOscillator();
        const oGain = ctx.createGain();
        osc.type = 'triangle';
        if (kind === 'shoulder') {
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(160, now + 0.032);
          oGain.gain.setValueAtTime(0.16 * vol, now);
          oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.034);
          osc.connect(oGain); oGain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.036);
        } else if (kind === 'system') {
          osc.frequency.setValueAtTime(1280, now);
          osc.frequency.exponentialRampToValueAtTime(640, now + 0.036);
          oGain.gain.setValueAtTime(0.11 * vol, now);
          oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
          osc.connect(oGain); oGain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.042);
        } else if (kind === 'dpad') {
          osc.frequency.setValueAtTime(980, now);
          osc.frequency.exponentialRampToValueAtTime(290, now + 0.022);
          oGain.gain.setValueAtTime(0.12 * vol, now);
          oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
          osc.connect(oGain); oGain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.026);
        } else {
          osc.frequency.setValueAtTime(1480, now);
          osc.frequency.exponentialRampToValueAtTime(340, now + 0.024);
          oGain.gain.setValueAtTime(0.14 * vol, now);
          oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
          osc.connect(oGain); oGain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.028);
        }
      }
    } catch (_) { /* ignore audio errors */ }
  }

  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function showToast(msg) {
    const el = qs('#qc-toast');
    if (!el) return;
    el.textContent = msg;
    if (toastTimer) clearTimeout(toastTimer);
    if (typeof window.gsap !== 'undefined') {
      window.gsap.killTweensOf(el);
      window.gsap.fromTo(el, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out' });
      toastTimer = setTimeout(() => { window.gsap.to(el, { opacity: 0, y: -8, duration: 0.22, ease: 'power2.in' }); }, 2100);
    } else {
      el.style.opacity = '1';
      el.style.transform = 'translate(-50%, 0)';
      toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2100);
    }
  }

  /* =========================================================
   * IDENTITY, SHAPE, MATERIAL & LABELS APPLICATION
   * ========================================================= */
  function applyIdentityAndStyle() {
    const s = settings.values;
    const identity = IDENTITY_GLYPHS[s.buttonIdentity] ? s.buttonIdentity : 'quarter';
    const glyphs = IDENTITY_GLYPHS[identity];

    ['STAR', 'DIAMOND', 'O', 'Q'].forEach((id) => {
      const slot = qs(`#qc-glyph-${id}`);
      if (slot) slot.innerHTML = glyphs[id];
    });

    document.body.dataset.btnShape = s.buttonShape || 'quarter_signature';
    document.body.dataset.material = s.material || 'matte_black';

    const bs = s.buttonStyle || {};
    const root = document.documentElement;
    root.style.setProperty('--qc-bs-border-w', (bs.borderThickness || 1.5) + 'px');
    root.style.setProperty('--qc-bs-border-a', ((bs.borderOpacity !== undefined ? bs.borderOpacity : 62) / 100).toFixed(2));
    root.style.setProperty('--qc-bs-fill-a', ((bs.fillOpacity !== undefined ? bs.fillOpacity : 8) / 100).toFixed(2));
    root.style.setProperty('--qc-bs-inner-sh', ((bs.innerShadow !== undefined ? bs.innerShadow : 48) / 100).toFixed(2));
    root.style.setProperty('--qc-bs-sym-size', (bs.symbolSize || 44) + '%');

    // Sync active buttons in drawer
    qsa('[data-identity-pick]').forEach((b) => b.classList.toggle('is-active', b.dataset.identityPick === identity));
    qsa('[data-shape-pick]').forEach((b) => b.classList.toggle('qc-btn--active', b.dataset.shapePick === s.buttonShape));
    qsa('[data-mat-pick]').forEach((b) => b.classList.toggle('is-active', b.dataset.matPick === s.material));

    syncProfileLabels();
  }

  function applyLabelsSettings() {
    const lbl = settings.values.labels;
    const root = document.documentElement;
    root.style.setProperty('--qc-lbl-size', lbl.fontSize + 'px');
    root.style.setProperty('--qc-lbl-opacity', (lbl.opacity / 100).toFixed(2));
    root.style.setProperty('--qc-lbl-tracking', lbl.letterSpacing + 'em');
    document.body.dataset.labelPos = lbl.position || 'below';

    qsa('[data-label-key]').forEach((el) => {
      const key = el.dataset.labelKey;
      let visible = true;
      if (lbl.mode === 'none') visible = false;
      else if (lbl.mode === 'custom') visible = lbl.items[key] !== false;
      el.classList.toggle('is-label-hidden', !visible);
    });

    qsa('[data-lbl-mode]').forEach((b) => b.classList.toggle('qc-btn--active', b.dataset.lblMode === lbl.mode));
    qsa('[data-lbl-toggle]').forEach((t) => {
      const k = t.dataset.lblToggle;
      t.setAttribute('aria-checked', lbl.items[k] !== false ? 'true' : 'false');
    });

    const card = qs('#qc-custom-labels-card');
    if (card) card.style.opacity = lbl.mode === 'custom' ? '1' : '0.52';
  }

  function syncProfileLabels() {
    const profile = input.getProfile();
    const idLabels = IDENTITY_LABELS[settings.values.buttonIdentity] || IDENTITY_LABELS.quarter;
    ['STAR', 'DIAMOND', 'O', 'Q'].forEach((btnId) => {
      const sub = qs(`[data-role-for="${btnId}"]`);
      if (!sub) return;
      if (settings.values.gameProfile === 'universal') {
        sub.textContent = idLabels[btnId];
      } else {
        sub.textContent = profile.buttonRoles[btnId] || idLabels[btnId];
      }
    });
  }

  /* =========================================================
   * BACKGROUND STUDIO (Drag, Pinch-to-Zoom, Wheel, Filters)
   * ========================================================= */
  function openStudioWithDraft(draft) {
    studioDraft = draft;
    studioTransform = Object.assign({}, bg.getDefaultTransform(), draft.transform || {});
    const overlay = qs('#qc-studio-overlay');
    const imgEl = qs('#qc-studio-img');
    imgEl.src = draft.url;
    overlay.classList.add('is-open');
    syncStudioControls();
    renderStudioPreview();
    if (typeof window.gsap !== 'undefined') {
      window.gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' });
    }
  }

  function closeStudio() {
    const overlay = qs('#qc-studio-overlay');
    studioDraft = null;
    studioTransform = null;
    if (typeof window.gsap !== 'undefined') {
      window.gsap.to(overlay, { opacity: 0, duration: 0.16, onComplete: () => overlay.classList.remove('is-open') });
    } else {
      overlay.classList.remove('is-open');
    }
  }

  function renderStudioPreview() {
    if (!studioTransform) return;
    const t = studioTransform;
    const imgEl = qs('#qc-studio-img');
    const dimEl = qs('#qc-studio-dim');
    imgEl.style.objectFit = t.fit === 'stretch' ? 'fill' : (t.fit === 'contain' ? 'contain' : 'cover');
    imgEl.style.transform = `translate3d(${t.posX}%, ${t.posY}%, 0) scale(${t.scale}) rotate(${t.rotation}deg)`;
    imgEl.style.filter = `brightness(${(t.brightness / 100).toFixed(2)}) contrast(${(t.contrast / 100).toFixed(2)}) saturate(${(t.saturation / 100).toFixed(2)}) blur(${t.blur}px)`;
    const op = Math.max(0, Math.min(0.92, t.overlayOpacity / 100));
    dimEl.style.background = `radial-gradient(circle at center, rgba(0,0,0,${(op * 0.65).toFixed(2)}) 0%, rgba(0,0,0,${Math.min(0.95, op + 0.22).toFixed(2)}) 100%)`;
    qsa('[data-st-fit]').forEach((b) => b.classList.toggle('qc-btn--active', b.dataset.stFit === t.fit));
  }

  function syncStudioControls() {
    if (!studioTransform) return;
    const t = studioTransform;
    const set = (id, v, txt) => {
      const el = qs(id); if (el) el.value = v;
      const tv = qs(id + '-val'); if (tv) tv.textContent = txt;
    };
    set('#qc-st-scale', Math.round(t.scale * 100), t.scale.toFixed(2) + 'x');
    set('#qc-st-posx', Math.round(t.posX), Math.round(t.posX) + '%');
    set('#qc-st-posy', Math.round(t.posY), Math.round(t.posY) + '%');
    set('#qc-st-rot', Math.round(t.rotation), Math.round(t.rotation) + ' deg');
    set('#qc-st-bright', Math.round(t.brightness), Math.round(t.brightness) + '%');
    set('#qc-st-contrast', Math.round(t.contrast), Math.round(t.contrast) + '%');
    set('#qc-st-sat', Math.round(t.saturation), Math.round(t.saturation) + '%');
    set('#qc-st-blur', Math.round(t.blur), Math.round(t.blur) + 'px');
    set('#qc-st-overlay', Math.round(t.overlayOpacity), Math.round(t.overlayOpacity) + '%');
  }

  function bindStudioEvents() {
    const canvas = qs('#qc-studio-canvas');

    // Mouse / Single-touch drag pan
    canvas.addEventListener('pointerdown', (e) => {
      if (!studioTransform) return;
      if (e.pointerType === 'touch') return; // Touch handled by multi-touch listeners for pinch-zoom
      e.preventDefault();
      studioDrag = { sx: e.clientX, sy: e.clientY, ox: studioTransform.posX, oy: studioTransform.posY };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!studioDrag || !studioTransform) return;
      const rect = canvas.getBoundingClientRect();
      studioTransform.posX = Math.max(-50, Math.min(50, studioDrag.ox + ((e.clientX - studioDrag.sx) / rect.width) * 100));
      studioTransform.posY = Math.max(-50, Math.min(50, studioDrag.oy + ((e.clientY - studioDrag.sy) / rect.height) * 100));
      studioTransform.fit = 'custom';
      syncStudioControls();
      renderStudioPreview();
    });
    const endMouseDrag = () => { studioDrag = null; };
    canvas.addEventListener('pointerup', endMouseDrag);
    canvas.addEventListener('pointercancel', endMouseDrag);

    // Wheel zoom on desktop
    canvas.addEventListener('wheel', (e) => {
      if (!studioTransform) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      studioTransform.scale = Math.max(0.3, Math.min(3.5, Math.round((studioTransform.scale + delta) * 100) / 100));
      studioTransform.fit = 'custom';
      syncStudioControls();
      renderStudioPreview();
    }, { passive: false });

    // Touch pan + 2-finger pinch-to-zoom
    canvas.addEventListener('touchstart', (e) => {
      if (!studioTransform) return;
      if (e.touches.length === 1) {
        studioDrag = { sx: e.touches[0].clientX, sy: e.touches[0].clientY, ox: studioTransform.posX, oy: studioTransform.posY };
        studioPinchDist = null;
      } else if (e.touches.length === 2) {
        studioDrag = null;
        studioPinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        studioPinchScale = studioTransform.scale;
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (!studioTransform) return;
      if (e.touches.length === 1 && studioDrag) {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        studioTransform.posX = Math.max(-50, Math.min(50, studioDrag.ox + ((e.touches[0].clientX - studioDrag.sx) / rect.width) * 100));
        studioTransform.posY = Math.max(-50, Math.min(50, studioDrag.oy + ((e.touches[0].clientY - studioDrag.sy) / rect.height) * 100));
        studioTransform.fit = 'custom';
        syncStudioControls();
        renderStudioPreview();
      } else if (e.touches.length === 2 && studioPinchDist) {
        e.preventDefault();
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        studioTransform.scale = Math.max(0.3, Math.min(3.5, studioPinchScale * (d / studioPinchDist)));
        studioTransform.fit = 'custom';
        syncStudioControls();
        renderStudioPreview();
      }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { studioDrag = null; studioPinchDist = null; });

    // Fit mode buttons
    qsa('[data-st-fit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!studioTransform) return;
        studioTransform.fit = btn.dataset.stFit;
        if (studioTransform.fit !== 'custom') {
          studioTransform.posX = 0;
          studioTransform.posY = 0;
          studioTransform.scale = 1.0;
        }
        syncStudioControls();
        renderStudioPreview();
      });
    });

    // Studio sliders
    const bindSt = (id, key, transformFn) => {
      qs(id).addEventListener('input', (e) => {
        if (!studioTransform) return;
        studioTransform[key] = transformFn ? transformFn(Number(e.target.value)) : Number(e.target.value);
        if (key === 'scale' || key === 'posX' || key === 'posY') studioTransform.fit = 'custom';
        syncStudioControls();
        renderStudioPreview();
      });
    };
    bindSt('#qc-st-scale', 'scale', (v) => v / 100);
    bindSt('#qc-st-posx', 'posX');
    bindSt('#qc-st-posy', 'posY');
    bindSt('#qc-st-rot', 'rotation');
    bindSt('#qc-st-bright', 'brightness');
    bindSt('#qc-st-contrast', 'contrast');
    bindSt('#qc-st-sat', 'saturation');
    bindSt('#qc-st-blur', 'blur');
    bindSt('#qc-st-overlay', 'overlayOpacity');

    qs('#qc-st-center').addEventListener('click', () => {
      if (!studioTransform) return;
      studioTransform.posX = 0; studioTransform.posY = 0;
      syncStudioControls(); renderStudioPreview();
    });
    qs('#qc-st-fit-btn').addEventListener('click', () => {
      if (!studioTransform) return;
      studioTransform.fit = 'cover'; studioTransform.scale = 1; studioTransform.posX = 0; studioTransform.posY = 0;
      syncStudioControls(); renderStudioPreview();
    });
    qs('#qc-st-reset').addEventListener('click', () => {
      if (!studioTransform) return;
      studioTransform = bg.getDefaultTransform();
      syncStudioControls(); renderStudioPreview();
    });
    qs('#qc-studio-preview-toggle').addEventListener('click', () => {
      const wf = qs('#qc-studio-wireframe');
      const on = wf.classList.toggle('is-visible');
      qs('#qc-studio-preview-toggle').classList.toggle('qc-btn--active', on);
    });
    qs('#qc-studio-cancel').addEventListener('click', closeStudio);
    qs('#qc-studio-apply').addEventListener('click', async () => {
      if (!studioDraft || !studioTransform) return;
      await bg.commitStudioItem(studioDraft, studioTransform);
      persistConfiguration('Background applied');
      renderBackgroundGallery();
      closeStudio();
      if (settings.values.landscapeLock) enterFullscreenLandscape();
    });
  }

  /* =========================================================
   * ROOM & GAMEPAD STATUS UI
   * ========================================================= */
  function updateRoomStatusUI(state, label, playerId, roomCode) {
    const dot = qs('#qc-room-dot');
    const txt = qs('#qc-room-pill-text');
    const badge = qs('#qc-room-status-label');
    const pidEl = qs('#qc-player-id-display');
    const codeEl = qs('#qc-room-code-display');
    if (dot) {
      dot.className = 'qc-status-dot';
      if (state === 'connected') dot.classList.add('qc-status-dot--ok');
      else if (state === 'connecting') dot.classList.add('qc-status-dot--warn');
      else if (state === 'error') dot.classList.add('qc-status-dot--err');
    }
    if (txt) txt.textContent = state === 'connected' ? `${roomCode} / ${playerId}` : 'Offline';
    if (badge) badge.textContent = label;
    if (pidEl) pidEl.textContent = playerId;
    if (codeEl) codeEl.textContent = roomCode;
    renderQrSvg(roomCode);
  }

  function updateGamepadStatusUI(connected, id) {
    const dot = qs('#qc-gp-dot');
    const nameEl = qs('#qc-gp-name');
    const statusEl = qs('#qc-gp-status');
    if (dot) dot.className = 'qc-status-dot ' + (connected ? 'qc-status-dot--ok' : '');
    if (nameEl) nameEl.textContent = connected ? id : 'No external controller detected';
    if (statusEl) statusEl.textContent = connected ? 'Connected' : 'Standby';
    if (connected) showToast('Physical gamepad connected');
  }

  function renderQrSvg(code) {
    const container = qs('#qc-qr-container');
    if (!container) return;
    const size = 15;
    let seed = 0;
    const str = 'QUARTER:' + (code || 'QTR-0402');
    for (let i = 0; i < str.length; i++) { seed = ((seed << 5) - seed) + str.charCodeAt(i); seed |= 0; }
    const isFinder = (x, y) => (x < 4 && y < 4) || (x >= size - 4 && y < 4) || (x < 4 && y >= size - 4);
    const finderBit = (x, y) => {
      const lx = x >= size - 4 ? x - (size - 4) : x;
      const ly = y >= size - 4 ? y - (size - 4) : y;
      return (lx === 0 || ly === 0 || lx === 3 || ly === 3) || ((lx === 1 || lx === 2) && (ly === 1 || ly === 2));
    };
    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let on = isFinder(x, y) ? finderBit(x, y) : (((seed = (seed * 1664525 + 1013904223) >>> 0) % 100) < 48);
        if (on) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#0d0e11"/>`;
      }
    }
    container.innerHTML = `<svg viewBox="0 0 ${size} ${size}" width="96" height="96" shape-rendering="crispEdges" aria-label="Room QR Code">${rects}</svg>`;
  }

  /* =========================================================
   * SNAPPING GUIDES, D-PAD, ANALOGS, BUTTONS
   * ========================================================= */
  function updateSnapGuides(gx, gy) {
    const elX = qs('#qc-guide-x'); const elY = qs('#qc-guide-y');
    if (elX) { if (gx !== null && gx !== undefined) { elX.style.left = gx + '%'; elX.classList.add('is-visible'); } else elX.classList.remove('is-visible'); }
    if (elY) { if (gy !== null && gy !== undefined) { elY.style.top = gy + '%'; elY.classList.add('is-visible'); } else elY.classList.remove('is-visible'); }
  }

  function bindDpad() {
    const pad = qs('#qc-dpad-pad');
    if (!pad) return;
    const keyUp = qs('#qc-dpad-up'), keyDown = qs('#qc-dpad-down'), keyLeft = qs('#qc-dpad-left'), keyRight = qs('#qc-dpad-right');
    const setVisual = (u, d, l, r) => {
      keyUp.classList.toggle('is-pressed', Boolean(u));
      keyDown.classList.toggle('is-pressed', Boolean(d));
      keyLeft.classList.toggle('is-pressed', Boolean(l));
      keyRight.classList.toggle('is-pressed', Boolean(r));
    };
    const updateFromPointer = (e) => {
      const rect = pad.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const maxR = rect.width * 0.48;
      if (Math.hypot(dx, dy) < rect.width * 0.12) { setVisual(0, 0, 0, 0); input.setDpad(0, 0, 0, 0, 0, 0); return; }
      const mode = (layout && layout.elements.GROUP_DPAD.inputMode) || '8-way';
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      let u = 0, d = 0, l = 0, r = 0;
      if (mode === '4-way') { if (Math.abs(dx) >= Math.abs(dy)) { if (dx > 0) r = 1; else l = 1; } else { if (dy > 0) d = 1; else u = 1; } }
      else { if (angle >= -157.5 && angle <= -22.5) u = 1; if (angle >= 22.5 && angle <= 157.5) d = 1; if (angle >= 112.5 || angle <= -112.5) l = 1; if (angle >= -67.5 && angle <= 67.5) r = 1; }
      const wasChanged = (u !== input.dpadState.up || d !== input.dpadState.down || l !== input.dpadState.left || r !== input.dpadState.right);
      setVisual(u, d, l, r);
      if (wasChanged && (u || d || l || r)) playClickSound('dpad');
      input.setDpad(u, d, l, r, Math.max(-1, Math.min(1, dx / maxR)), Math.max(-1, Math.min(1, dy / maxR)));
    };
    const release = (e) => {
      if (activePointers.DPAD === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== activePointers.DPAD) return;
      const pid = activePointers.DPAD; activePointers.DPAD = null;
      try { pad.releasePointerCapture(pid); } catch (_) { /* ignore */ }
      setVisual(0, 0, 0, 0); input.setDpad(0, 0, 0, 0, 0, 0);
    };
    pad.addEventListener('pointerdown', (e) => { if (layout && layout.editing) return; if (activePointers.DPAD !== null) return; e.preventDefault(); activePointers.DPAD = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (_) {} updateFromPointer(e); });
    pad.addEventListener('pointermove', (e) => { if (activePointers.DPAD !== e.pointerId) return; e.preventDefault(); updateFromPointer(e); });
    pad.addEventListener('pointerup', release); pad.addEventListener('pointercancel', release); pad.addEventListener('lostpointercapture', release);
  }

  function bindAnalog(stickId) {
    const base = qs(`#qc-analog-${stickId.toLowerCase()}-base`);
    const knob = qs(`#qc-analog-${stickId.toLowerCase()}-knob`);
    if (!base || !knob) return;
    const updateFromEvent = (e) => {
      const rect = base.getBoundingClientRect();
      const maxR = rect.width * 0.34;
      let dx = e.clientX - (rect.left + rect.width / 2);
      let dy = e.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      if (typeof window.gsap !== 'undefined') window.gsap.to(knob, { x: dx, y: dy, duration: 0.05, ease: 'power1.out', overwrite: 'auto' });
      else knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      const sens = (layout && layout.elements['ANALOG_' + stickId].sensitivity) || 1;
      input.setVirtualAnalog(stickId, Math.max(-1, Math.min(1, (dx / maxR) * sens)), Math.max(-1, Math.min(1, (dy / maxR) * sens)));
    };
    const release = (e) => {
      if (activePointers[stickId] === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== activePointers[stickId]) return;
      const pid = activePointers[stickId]; activePointers[stickId] = null;
      base.classList.remove('is-active');
      try { base.releasePointerCapture(pid); } catch (_) { /* ignore */ }
      if (typeof window.gsap !== 'undefined') window.gsap.to(knob, { x: 0, y: 0, duration: 0.22, ease: 'back.out(1.7)', overwrite: 'auto' });
      else knob.style.transform = 'translate3d(0px, 0px, 0px)';
      input.setVirtualAnalog(stickId, 0, 0);
    };
    base.addEventListener('pointerdown', (e) => { if (layout && layout.editing) return; if (activePointers[stickId] !== null) return; e.preventDefault(); activePointers[stickId] = e.pointerId; base.classList.add('is-active'); try { base.setPointerCapture(e.pointerId); } catch (_) {} updateFromEvent(e); });
    base.addEventListener('pointermove', (e) => { if (activePointers[stickId] !== e.pointerId) return; e.preventDefault(); updateFromEvent(e); });
    base.addEventListener('pointerup', release); base.addEventListener('pointercancel', release); base.addEventListener('lostpointercapture', release);
  }

  function bindButtons() {
    // Map of active pointerId -> currently pressed button DOM element.
    // Supports simultaneous multi-touch AND sliding a finger from one button to another
    // without locking focus to the first button pressed.
    const pointerBtnMap = new Map();
    const btnPressCount = new Map();

    const soundKindFor = (btnId) => {
      if (btnId === 'L1' || btnId === 'L2' || btnId === 'L3' || btnId === 'R1' || btnId === 'R2' || btnId === 'R3') return 'shoulder';
      if (btnId === 'START' || btnId === 'SELECT' || btnId === 'PAUSE') return 'system';
      return 'action';
    };

    const setVisual = (btn, pressed) => {
      if (!btn) return;
      btn.classList.toggle('is-pressed', pressed);
      if (typeof window.gsap !== 'undefined') {
        window.gsap.to(btn, {
          scale: pressed ? 0.91 : 1,
          duration: pressed ? 0.055 : 0.13,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      }
    };

    const pressButtonForPointer = (pointerId, btn) => {
      const btnId = btn.dataset.btnId;
      const count = btnPressCount.get(btnId) || 0;
      btnPressCount.set(btnId, count + 1);
      pointerBtnMap.set(pointerId, btn);
      if (count === 0) {
        setVisual(btn, true);
        input.setVirtualButton(btnId, true);
        playClickSound(soundKindFor(btnId));
      }
    };

    const releasePointer = (pointerId) => {
      const prevBtn = pointerBtnMap.get(pointerId);
      if (!prevBtn) return;
      pointerBtnMap.delete(pointerId);
      const btnId = prevBtn.dataset.btnId;
      const nextCount = Math.max(0, (btnPressCount.get(btnId) || 1) - 1);
      btnPressCount.set(btnId, nextCount);
      if (nextCount === 0) {
        setVisual(prevBtn, false);
        input.setVirtualButton(btnId, false);
        playClickSound('release');
      }
    };

    const findButtonAt = (x, y) => {
      const hit = document.elementFromPoint(x, y);
      return hit ? hit.closest('[data-btn-id]') : null;
    };

    stageEl.addEventListener('pointerdown', (e) => {
      if (layout && layout.editing) return;
      const btn = e.target.closest('[data-btn-id]');
      if (!btn) return;
      e.preventDefault();
      ensureAudio();
      // Always allow switching or adding a new pointer independently
      if (pointerBtnMap.has(e.pointerId)) releasePointer(e.pointerId);
      pressButtonForPointer(e.pointerId, btn);
    });

    window.addEventListener('pointermove', (e) => {
      if (layout && layout.editing) return;
      if (!pointerBtnMap.has(e.pointerId)) return;
      const curBtn = pointerBtnMap.get(e.pointerId);
      const targetBtn = findButtonAt(e.clientX, e.clientY);
      if (targetBtn !== curBtn) {
        releasePointer(e.pointerId);
        if (targetBtn) {
          pressButtonForPointer(e.pointerId, targetBtn);
        }
      }
    });

    const handleEnd = (e) => {
      if (pointerBtnMap.has(e.pointerId)) {
        releasePointer(e.pointerId);
      }
    };
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    window.addEventListener('blur', () => {
      Array.from(pointerBtnMap.keys()).forEach(releasePointer);
    });
  }

  /* =========================================================
   * ADAPTIVE PROPERTY INSPECTOR
   * ========================================================= */
  function renderInspector(id, cfg) {
    const panel = qs('#qc-el-inspector');
    if (!panel) return;
    if (!id || !cfg) { panel.classList.remove('is-open'); return; }
    panel.classList.add('is-open');
    const kind = cfg.kind || 'system';
    qs('#qc-insp-name').textContent = cfg.label || id;
    qs('#qc-insp-scale-label').textContent = (kind.includes('group') || kind === 'both_analogs') ? 'Group Size' : 'Size';
    qs('#qc-insp-scale').value = Math.round((cfg.scale || 1) * 100);
    qs('#qc-insp-scale-val').textContent = Math.round((cfg.scale || 1) * 100) + '%';
    qs('#qc-insp-opacity').value = Math.round((cfg.opacity !== undefined ? cfg.opacity : 1) * 100);
    qs('#qc-insp-opacity-val').textContent = Math.round((cfg.opacity !== undefined ? cfg.opacity : 1) * 100) + '%';
    qs('#qc-insp-visible').setAttribute('aria-checked', cfg.visible !== false ? 'true' : 'false');
    qs('#qc-insp-x').value = cfg.x; qs('#qc-insp-x-val').textContent = Number(cfg.x).toFixed(1) + '%';
    qs('#qc-insp-y').value = cfg.y; qs('#qc-insp-y-val').textContent = Number(cfg.y).toFixed(1) + '%';

    const isActionGrp = kind === 'action_group', isDpadGrp = kind === 'dpad_group', isShoulderGrp = kind === 'shoulder_group', isAnalog = kind === 'analog';
    qs('#qc-insp-spacing-wrap').style.display = (isActionGrp || isDpadGrp || isShoulderGrp) ? 'flex' : 'none';
    if (isActionGrp || isDpadGrp || isShoulderGrp) {
      const spInput = qs('#qc-insp-spacing');
      if (isActionGrp) { spInput.min = '0.8'; spInput.max = '1.35'; spInput.step = '0.02'; spInput.value = cfg.spacing !== undefined ? cfg.spacing : 1.0; qs('#qc-insp-spacing-val').textContent = Number(spInput.value).toFixed(2) + 'x'; }
      else { spInput.min = '2'; spInput.max = '24'; spInput.step = '1'; spInput.value = cfg.spacing !== undefined ? cfg.spacing : (isDpadGrp ? 6 : 10); qs('#qc-insp-spacing-val').textContent = spInput.value + 'px'; }
    }
    qs('#qc-insp-rot-wrap').style.display = isActionGrp ? 'flex' : 'none';
    if (isActionGrp) { qs('#qc-insp-rot').value = cfg.rotation || 0; qs('#qc-insp-rot-val').textContent = (cfg.rotation || 0) + ' deg'; }
    qs('#qc-insp-sens-wrap').style.display = (isAnalog || isDpadGrp) ? 'flex' : 'none';
    if (isAnalog || isDpadGrp) { const sPct = Math.round((cfg.sensitivity || 1) * 100); qs('#qc-insp-sens').value = sPct; qs('#qc-insp-sens-val').textContent = (sPct / 100).toFixed(2) + 'x'; }
    qs('#qc-insp-dz-wrap').style.display = isAnalog ? 'flex' : 'none';
    qs('#qc-insp-role-wrap').style.display = isAnalog ? 'flex' : 'none';
    if (isAnalog) { const dzPct = Math.round((cfg.deadzone !== undefined ? cfg.deadzone : 0.12) * 100); qs('#qc-insp-dz').value = dzPct; qs('#qc-insp-dz-val').textContent = dzPct + '%'; qs('#qc-insp-role').value = cfg.role || (id === 'ANALOG_L' ? 'movement' : 'camera'); }
    qs('#qc-insp-dpad-mode-wrap').style.display = isDpadGrp ? 'flex' : 'none';
    if (isDpadGrp) qs('#qc-insp-dpad-mode').value = cfg.inputMode || '8-way';
    qs('#qc-insp-group-wrap').style.display = (isActionGrp || isShoulderGrp) ? 'block' : 'none';
    if (isActionGrp || isShoulderGrp) qs('#qc-insp-ungroup-btn').textContent = layout.ungrouped[id] ? 'Regroup Members' : 'Ungroup Members';
  }

  /* =========================================================
   * DRAWER, GALLERY, GAMEPAD
   * ========================================================= */
  function openDrawer(tabId) {
    const backdrop = qs('#qc-drawer-backdrop');
    backdrop.classList.add('is-open');
    if (tabId) switchTab(tabId);
  }
  function closeDrawer() {
    gamepad.cancelRemap();
    qs('#qc-drawer-backdrop').classList.remove('is-open');
  }
  function switchTab(tabId) {
    const titles = { layout: 'Layout', identity: 'Button Identity', labels: 'Controller Labels', studio: 'Background Studio', appearance: 'Appearance', input: 'Input', device: 'Devices', room: 'Multiplayer Room' };
    qs('#qc-drawer-title').textContent = titles[tabId] || 'Settings';
    qsa('.qc-nav-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabId));
    qsa('.qc-tab-pane').forEach((p) => p.classList.toggle('is-active', p.dataset.pane === tabId));
    if (tabId === 'studio') renderBackgroundGallery();
    if (tabId === 'device') renderMappingRows();
  }

  function renderBackgroundGallery() {
    const grid = qs('#qc-bg-gallery');
    if (!grid) return;
    grid.innerHTML = bg.getAllItems().map((item) => {
      const styleBg = item.type === 'preset'
        ? `background-color:${item.baseColor};background-image:${item.css};${item.sizeOverride ? 'background-size:' + item.sizeOverride + ';' : ''}`
        : `background-image:url("${item.url}")`;
      const activeCls = item.id === bg.activeId ? 'is-active' : '';
      const actions = item.type === 'custom'
        ? `<div style="position:absolute;top:4px;right:4px;display:flex;gap:3px;">
            <button type="button" class="qc-bg-del" data-bg-edit="${item.id}" title="Edit in Studio" aria-label="Edit in Studio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
            <button type="button" class="qc-bg-del" data-bg-del="${item.id}" title="Delete" aria-label="Delete background"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>`
        : '';
      return `<div class="qc-bg-thumb ${activeCls}" data-bg-select="${item.id}" style="${styleBg}">${actions}<div class="qc-bg-thumb-label">${item.name}</div></div>`;
    }).join('');

    grid.querySelectorAll('[data-bg-select]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        bg.setActive(el.dataset.bgSelect, true);
        renderBackgroundGallery();
        showToast('Background applied');
      });
    });
    grid.querySelectorAll('[data-bg-edit]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = bg.getItem(btn.dataset.bgEdit);
        if (item) { closeDrawer(); openStudioWithDraft(item); }
      });
    });
    grid.querySelectorAll('[data-bg-del]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await bg.removeItem(btn.dataset.bgDel);
        renderBackgroundGallery();
        showToast('Background removed');
      });
    });
  }

  function renderMappingRows() {
    const container = qs('#qc-gp-mapping-list');
    if (!container) return;
    const map = gamepad.getMapping();
    container.innerHTML = window.QuarterInput.BUTTON_IDS.map((id) => {
      const listening = gamepad.listeningFor === id;
      return `<div class="qc-map-row"><span>${id}</span><span class="qc-field-val">Button ${map[id]}</span><button type="button" class="qc-btn qc-btn--sm ${listening ? 'qc-btn--primary' : ''}" data-remap="${id}">${listening ? 'Press...' : 'Bind'}</button></div>`;
    }).join('');
    container.querySelectorAll('[data-remap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.remap;
        if (gamepad.listeningFor === id) gamepad.cancelRemap();
        else { gamepad.startRemap(id); showToast(`Press physical button for ${id}`); }
        renderMappingRows();
      });
    });
  }

  function updateGamepadTestUI(frame) {
    const axes = frame.axes || [0, 0, 0, 0];
    ['lx', 'ly', 'rx', 'ry'].forEach((k, idx) => {
      const fill = qs(`#qc-gp-axis-${k}`); const valEl = qs(`#qc-gp-axis-${k}-val`);
      const v = axes[idx] || 0;
      if (valEl) valEl.textContent = v.toFixed(2);
      if (fill) { const pct = Math.min(50, Math.abs(v) * 50); fill.style.width = pct + '%'; fill.style.left = v >= 0 ? '50%' : (50 - pct) + '%'; }
    });
    const activeList = qs('#qc-gp-pressed');
    if (activeList) { const down = []; (frame.buttons || []).forEach((v, idx) => { if (v > 0.25) down.push(`B${idx}`); }); activeList.textContent = down.length ? down.join(', ') : 'None'; }
  }

  function applySettingsToEngine() {
    const s = settings.values;
    layout.setGlobalMultipliers(s.buttonSize, s.analogSize, s.buttonOpacity);
    const dpadCfg = layout.elements.GROUP_DPAD;
    input.setConfig({
      deadzoneL: layout.elements.ANALOG_L.deadzone !== undefined ? layout.elements.ANALOG_L.deadzone : s.analogDeadzone,
      deadzoneR: layout.elements.ANALOG_R.deadzone !== undefined ? layout.elements.ANALOG_R.deadzone : Math.max(0.04, s.analogDeadzone * 0.75),
      sensitivityL: s.analogSensitivity,
      sensitivityR: s.analogSensitivity,
      dpadMode: dpadCfg.inputMode || '8-way',
      dpadSensitivity: dpadCfg.sensitivity || 1.0,
      haptics: s.haptics
    });
    input.setProfile(s.gameProfile || 'universal');
    gamepad.setHideVirtual(s.hideVirtualOnGamepad);
    qs('#qc-telemetry').classList.toggle('is-visible', Boolean(s.showTelemetry));
    applyIdentityAndStyle();
    applyLabelsSettings();
    syncSettingsControls();
  }

  function syncSettingsControls() {
    const s = settings.values;
    const set = (id, v, txt) => { const el = qs(id); if (el) el.value = v; const tv = qs(id + '-val'); if (tv && txt !== undefined) tv.textContent = txt; };
    set('#qc-id-btn-size', Math.round(s.buttonSize * 100), Math.round(s.buttonSize * 100) + '%');
    set('#qc-id-spacing', layout.elements.GROUP_ACTIONS.spacing || 1.0, Number(layout.elements.GROUP_ACTIONS.spacing || 1.0).toFixed(2) + 'x');
    set('#qc-id-sym-size', s.buttonStyle.symbolSize, s.buttonStyle.symbolSize + '%');
    set('#qc-id-border-w', s.buttonStyle.borderThickness, s.buttonStyle.borderThickness + 'px');
    set('#qc-id-border-a', s.buttonStyle.borderOpacity, s.buttonStyle.borderOpacity + '%');
    set('#qc-id-fill-a', s.buttonStyle.fillOpacity, s.buttonStyle.fillOpacity + '%');
    set('#qc-id-shadow', s.buttonStyle.innerShadow, s.buttonStyle.innerShadow + '%');
    set('#qc-lbl-size', s.labels.fontSize, s.labels.fontSize + 'px');
    set('#qc-lbl-opacity', s.labels.opacity, s.labels.opacity + '%');
    set('#qc-lbl-track', s.labels.letterSpacing, Number(s.labels.letterSpacing).toFixed(2) + 'em');
    if (qs('#qc-lbl-pos')) qs('#qc-lbl-pos').value = s.labels.position;
    set('#qc-set-analog-size', Math.round(s.analogSize * 100), Math.round(s.analogSize * 100) + '%');
    set('#qc-set-opacity', Math.round(s.buttonOpacity * 100), Math.round(s.buttonOpacity * 100) + '%');
    set('#qc-set-sens', Math.round(s.analogSensitivity * 100), s.analogSensitivity.toFixed(2) + 'x');
    set('#qc-set-deadzone', Math.round(s.analogDeadzone * 100), Math.round(s.analogDeadzone * 100) + '%');
    if (qs('#qc-set-profile')) qs('#qc-set-profile').value = s.gameProfile || 'universal';
    set('#qc-set-sound-vol', Math.round((s.soundVolume !== undefined ? s.soundVolume : 0.65) * 100), Math.round((s.soundVolume !== undefined ? s.soundVolume : 0.65) * 100) + '%');
    ['haptics', 'sound', 'landscape', 'telemetry', 'hide-virtual'].forEach((k) => {
      const map = { haptics: 'haptics', sound: 'soundEnabled', landscape: 'landscapeLock', telemetry: 'showTelemetry', 'hide-virtual': 'hideVirtualOnGamepad' };
      const el = qs(`#qc-set-${k}`); if (el) el.setAttribute('aria-checked', s[map[k]] ? 'true' : 'false');
    });
    qsa('[data-preset-pick]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.presetPick === layout.presetId));
  }

  function persistConfiguration(msg) {
    settings.saveAll({ layout: layout.getSerialized(), appearance: bg.getSerialized(), gamepadMapping: gamepad.getMapping() });
    if (msg) showToast(msg);
  }

  function enterEditMode(active) {
    layout.setEditing(active);
    qs('#qc-btn-edit-toggle').classList.toggle('qc-pill--active', active);
    qs('#qc-eb-both-analogs').classList.toggle('qc-btn--active', active && layout.bothAnalogsMode);
    if (!active) updateSnapGuides(null, null);
    showToast(active ? 'Edit Canvas active — select any group' : 'Preview mode');
  }

  function bindUI() {
    qs('#qc-btn-edit-toggle').addEventListener('click', () => enterEditMode(!layout.editing));
    qs('#qc-btn-open-settings').addEventListener('click', () => openDrawer('identity'));
    qs('#qc-btn-open-studio').addEventListener('click', () => openDrawer('studio'));
    qs('#qc-btn-open-room').addEventListener('click', () => openDrawer('room'));
    qs('#qc-btn-show-virtual').addEventListener('click', () => { settings.values.hideVirtualOnGamepad = false; applySettingsToEngine(); });

    qs('#qc-drawer-close').addEventListener('click', closeDrawer);
    qs('#qc-drawer-backdrop').addEventListener('click', (e) => { if (e.target === qs('#qc-drawer-backdrop')) closeDrawer(); });
    qsa('.qc-nav-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    qsa('[data-save-all]').forEach((btn) => btn.addEventListener('click', () => persistConfiguration('Configuration saved')));

    // Layout editor bar
    qs('#qc-eb-both-analogs').addEventListener('click', () => { const next = !layout.bothAnalogsMode; layout.setBothAnalogsMode(next); qs('#qc-eb-both-analogs').classList.toggle('qc-btn--active', next); });
    qs('#qc-eb-grid').addEventListener('click', () => { const next = !layout.showGrid; layout.setShowGrid(next); qs('#qc-eb-grid').classList.toggle('qc-btn--active', next); });
    qs('#qc-eb-snap').addEventListener('click', () => { const next = !layout.snapEnabled; layout.setSnapEnabled(next); qs('#qc-eb-snap').classList.toggle('qc-btn--active', next); });
    qs('#qc-eb-reset').addEventListener('click', () => { layout.resetCurrentLayout(); syncSettingsControls(); showToast('Preset reset'); });
    qs('#qc-eb-preview').addEventListener('click', () => enterEditMode(false));
    qs('#qc-eb-save').addEventListener('click', () => persistConfiguration('Layout saved'));

    qsa('[data-preset-pick]').forEach((btn) => btn.addEventListener('click', () => {
      const pid = btn.dataset.presetPick; layout.applyPreset(pid, true);
      if (pid === 'CUSTOM') { closeDrawer(); enterEditMode(true); } else showToast(`Preset: ${pid.replace('_', ' ')}`);
      syncSettingsControls();
    }));
    qs('#qc-layout-start-edit').addEventListener('click', () => { closeDrawer(); enterEditMode(true); });
    qs('#qc-layout-save').addEventListener('click', () => persistConfiguration('Layout saved'));
    qs('#qc-layout-reset').addEventListener('click', () => { layout.resetCurrentLayout(); syncSettingsControls(); showToast('Preset reset'); });
    qs('#qc-layout-default').addEventListener('click', () => { layout.restoreDefault(); syncSettingsControls(); showToast('Restored Classic default'); });

    // Property Inspector
    qs('#qc-insp-close').addEventListener('click', () => { if (layout.selectedId === 'BOTH_ANALOGS') { layout.setBothAnalogsMode(false); qs('#qc-eb-both-analogs').classList.remove('qc-btn--active'); } layout.selectElement(null); });
    qs('#qc-insp-min').addEventListener('click', () => qs('#qc-el-inspector').classList.toggle('is-minimized'));
    qs('#qc-insp-dock').addEventListener('click', () => {
      const panel = qs('#qc-el-inspector'); const isLeft = panel.classList.toggle('dock-left');
      qs('#qc-insp-dock').innerHTML = isLeft ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>';
    });
    qs('#qc-insp-scale').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-scale-val').textContent = e.target.value + '%'; layout.updateElement(layout.selectedId, { scale: Number(e.target.value) / 100 }); });
    qs('#qc-insp-opacity').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-opacity-val').textContent = e.target.value + '%'; layout.updateElement(layout.selectedId, { opacity: Number(e.target.value) / 100 }); });
    qs('#qc-insp-visible').addEventListener('click', () => { if (!layout.selectedId) return; const next = layout.getInspectorConfig(layout.selectedId).visible === false; qs('#qc-insp-visible').setAttribute('aria-checked', next ? 'true' : 'false'); layout.updateElement(layout.selectedId, { visible: next }); });
    qs('#qc-insp-x').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-x-val').textContent = Number(e.target.value).toFixed(1) + '%'; layout.updateElement(layout.selectedId, { x: Number(e.target.value) }); });
    qs('#qc-insp-y').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-y-val').textContent = Number(e.target.value).toFixed(1) + '%'; layout.updateElement(layout.selectedId, { y: Number(e.target.value) }); });
    qs('#qc-insp-spacing').addEventListener('input', (e) => { if (!layout.selectedId) return; const v = Number(e.target.value); qs('#qc-insp-spacing-val').textContent = layout.selectedId === 'GROUP_ACTIONS' ? v.toFixed(2) + 'x' : v + 'px'; layout.updateElement(layout.selectedId, { spacing: v }); });
    qs('#qc-insp-rot').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-rot-val').textContent = e.target.value + ' deg'; layout.updateElement(layout.selectedId, { rotation: Number(e.target.value) }); });
    qs('#qc-insp-sens').addEventListener('input', (e) => { if (!layout.selectedId) return; const v = Number(e.target.value) / 100; qs('#qc-insp-sens-val').textContent = v.toFixed(2) + 'x'; layout.updateElement(layout.selectedId, { sensitivity: v }); applySettingsToEngine(); });
    qs('#qc-insp-dz').addEventListener('input', (e) => { if (!layout.selectedId) return; qs('#qc-insp-dz-val').textContent = e.target.value + '%'; layout.updateElement(layout.selectedId, { deadzone: Number(e.target.value) / 100 }); applySettingsToEngine(); });
    qs('#qc-insp-role').addEventListener('change', (e) => { if (!layout.selectedId) return; layout.updateElement(layout.selectedId, { role: e.target.value }); input.setAnalogRole(layout.selectedId === 'ANALOG_L' ? 'L' : 'R', e.target.value); });
    qs('#qc-insp-dpad-mode').addEventListener('change', (e) => { layout.updateElement('GROUP_DPAD', { inputMode: e.target.value }); applySettingsToEngine(); });
    qs('#qc-insp-ungroup-btn').addEventListener('click', () => { if (!layout.selectedId) return; showToast(layout.toggleUngroup(layout.selectedId) ? 'Group ungrouped' : 'Members regrouped'); });

    // Button Identity, Shape & Material
    qsa('[data-identity-pick]').forEach((b) => b.addEventListener('click', () => { settings.values.buttonIdentity = b.dataset.identityPick; applyIdentityAndStyle(); showToast('Identity: ' + b.textContent.trim()); }));
    qsa('[data-shape-pick]').forEach((b) => b.addEventListener('click', () => { settings.values.buttonShape = b.dataset.shapePick; applyIdentityAndStyle(); showToast('Shape updated'); }));
    qsa('[data-mat-pick]').forEach((b) => b.addEventListener('click', () => { settings.values.material = b.dataset.matPick; applyIdentityAndStyle(); showToast('Material: ' + b.textContent.trim()); }));

    qs('#qc-id-btn-size').addEventListener('input', (e) => { settings.values.buttonSize = Number(e.target.value) / 100; applySettingsToEngine(); });
    qs('#qc-id-spacing').addEventListener('input', (e) => { layout.updateElement('GROUP_ACTIONS', { spacing: Number(e.target.value) }); syncSettingsControls(); });
    qs('#qc-id-sym-size').addEventListener('input', (e) => { settings.values.buttonStyle.symbolSize = Number(e.target.value); applyIdentityAndStyle(); syncSettingsControls(); });
    qs('#qc-id-border-w').addEventListener('input', (e) => { settings.values.buttonStyle.borderThickness = Number(e.target.value); applyIdentityAndStyle(); syncSettingsControls(); });
    qs('#qc-id-border-a').addEventListener('input', (e) => { settings.values.buttonStyle.borderOpacity = Number(e.target.value); applyIdentityAndStyle(); syncSettingsControls(); });
    qs('#qc-id-fill-a').addEventListener('input', (e) => { settings.values.buttonStyle.fillOpacity = Number(e.target.value); applyIdentityAndStyle(); syncSettingsControls(); });
    qs('#qc-id-shadow').addEventListener('input', (e) => { settings.values.buttonStyle.innerShadow = Number(e.target.value); applyIdentityAndStyle(); syncSettingsControls(); });

    // Labels Visibility & Typography
    qsa('[data-lbl-mode]').forEach((b) => b.addEventListener('click', () => { settings.values.labels.mode = b.dataset.lblMode; applyLabelsSettings(); }));
    qsa('[data-lbl-toggle]').forEach((t) => t.addEventListener('click', () => {
      const k = t.dataset.lblToggle;
      settings.values.labels.mode = 'custom';
      settings.values.labels.items[k] = !(settings.values.labels.items[k] !== false);
      applyLabelsSettings();
    }));
    qs('#qc-lbl-size').addEventListener('input', (e) => { settings.values.labels.fontSize = Number(e.target.value); applyLabelsSettings(); syncSettingsControls(); });
    qs('#qc-lbl-opacity').addEventListener('input', (e) => { settings.values.labels.opacity = Number(e.target.value); applyLabelsSettings(); syncSettingsControls(); });
    qs('#qc-lbl-track').addEventListener('input', (e) => { settings.values.labels.letterSpacing = Number(e.target.value); applyLabelsSettings(); syncSettingsControls(); });
    qs('#qc-lbl-pos').addEventListener('change', (e) => { settings.values.labels.position = e.target.value; applyLabelsSettings(); });

    // Studio upload opens editor FIRST without compressing
    qs('#qc-bg-upload').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const draft = await bg.readFileAsDraft(file);
        closeDrawer();
        openStudioWithDraft(draft);
      } catch (err) {
        showToast(err.message || 'Failed to load image');
      }
      e.target.value = '';
    });
    qs('#qc-open-active-studio').addEventListener('click', () => {
      const active = bg.getActiveItem();
      if (active && active.type === 'custom') { closeDrawer(); openStudioWithDraft(active); }
      else showToast('Upload an image first to open Background Studio');
    });

    // Appearance & Input sliders
    qs('#qc-set-opacity').addEventListener('input', (e) => { settings.values.buttonOpacity = Number(e.target.value) / 100; applySettingsToEngine(); });
    qs('#qc-set-analog-size').addEventListener('input', (e) => { settings.values.analogSize = Number(e.target.value) / 100; applySettingsToEngine(); });
    qs('#qc-set-sens').addEventListener('input', (e) => { settings.values.analogSensitivity = Number(e.target.value) / 100; applySettingsToEngine(); });
    qs('#qc-set-deadzone').addEventListener('input', (e) => {
      const dz = Number(e.target.value) / 100; settings.values.analogDeadzone = dz;
      layout.elements.ANALOG_L.deadzone = dz; layout.elements.ANALOG_R.deadzone = Math.max(0.04, dz * 0.75);
      applySettingsToEngine();
    });
    qs('#qc-set-profile').addEventListener('change', (e) => { settings.values.gameProfile = e.target.value; applySettingsToEngine(); });

    const bindToggle = (id, key, after) => { qs(id).addEventListener('click', async () => { settings.values[key] = !settings.values[key]; if (after) await after(settings.values[key]); else applySettingsToEngine(); }); };
    bindToggle('#qc-set-haptics', 'haptics');
    bindToggle('#qc-set-telemetry', 'showTelemetry');
    bindToggle('#qc-set-hide-virtual', 'hideVirtualOnGamepad');
    bindToggle('#qc-set-landscape', 'landscapeLock', async (val) => { const res = await settings.applyLandscapeLock(val); syncSettingsControls(); showToast(res.message); });

    // Gamepad & Room
    qs('#qc-gp-reset-map').addEventListener('click', () => { gamepad.resetMapping(); renderMappingRows(); persistConfiguration('Mapping reset'); });
    qs('#qc-gp-save-map').addEventListener('click', () => persistConfiguration('Mapping saved'));
    if (qs('#qc-game-select')) {
      qs('#qc-game-select').addEventListener('change', (e) => renderGameGuide(e.target.value));
    }
    if (qs('#qc-room-connect-pin')) {
      qs('#qc-room-connect-pin').addEventListener('click', async () => {
        const pin = (qs('#qc-room-code-input') && qs('#qc-room-code-input').value.trim()) || '';
        const name = (qs('#qc-player-name-input') && qs('#qc-player-name-input').value.trim()) || 'RACER';
        const gameId = (qs('#qc-game-select') && qs('#qc-game-select').value) || 'island-racing';
        const res = await realtime.connectGame(pin, name, gameId);
        if (res && res.ok) showToast('Menghubungkan ke ' + res.game.name + ' (' + res.pin + ')');
        else showToast((res && res.error) || 'PIN tidak valid');
      });
    }
    if (qs('#qc-room-scan-qr')) qs('#qc-room-scan-qr').addEventListener('click', startQrScanner);
    if (qs('#qc-qr-scan-close')) qs('#qc-qr-scan-close').addEventListener('click', stopQrScanner);
    if (qs('#qc-qr-paste-go')) {
      qs('#qc-qr-paste-go').addEventListener('click', async () => {
        const raw = (qs('#qc-qr-paste-input') && qs('#qc-qr-paste-input').value.trim()) || '';
        const parsed = window.QuarterRealtime.parseQrPayload(raw);
        if (!parsed || !parsed.fullPin) { showToast('Link QR atau PIN tidak dikenali'); return; }
        stopQrScanner();
        if (qs('#qc-game-select')) qs('#qc-game-select').value = parsed.game.id;
        if (qs('#qc-room-code-input')) qs('#qc-room-code-input').value = parsed.fullPin;
        renderGameGuide(parsed.game.id);
        const name = (qs('#qc-player-name-input') && qs('#qc-player-name-input').value.trim()) || 'RACER';
        const res = await realtime.connectGame(parsed.fullPin, name, parsed.game.id);
        if (res && res.ok) showToast('Menghubungkan ke ' + res.game.name + ' (' + res.pin + ')');
      });
    }
    qs('#qc-room-connect-local').addEventListener('click', () => { realtime.connectLocal(qs('#qc-room-code-input').value || 'QTR-0402', qs('#qc-player-name-input').value || 'Player'); showToast('Connected to local room ' + realtime.roomCode); });
    const wsBtn = qs('#qc-room-connect-ws'); if (wsBtn) wsBtn.addEventListener('click', () => realtime.connectWebSocket((qs('#qc-ws-url-input')?.value || '').trim(), qs('#qc-room-code-input').value || 'QTR-0402', qs('#qc-player-name-input').value || 'Player'));
    qs('#qc-room-disconnect').addEventListener('click', () => { stopQrScanner(); realtime.disconnect(); showToast('Disconnected'); });

    window.addEventListener('blur', () => input.releaseAllVirtual());
    document.addEventListener('visibilitychange', () => { if (document.hidden) input.releaseAllVirtual(); });
    window.addEventListener('resize', () => { if (layout) layout.applyAll(false); });
  }

  async function enterFullscreenLandscape() {
    const root = document.documentElement;
    let fsOk = false;
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const req = root.requestFullscreen || root.webkitRequestFullscreen;
        if (typeof req === 'function') {
          await req.call(root);
        }
      }
      fsOk = !!(document.fullscreenElement || document.webkitFullscreenElement);
    } catch (_) {
      fsOk = false;
    }
    let rotOk = false;
    try {
      if (screen.orientation && typeof screen.orientation.lock === 'function') {
        await screen.orientation.lock('landscape');
        rotOk = true;
      }
    } catch (_) {
      rotOk = false;
    }
    syncFullscreenButtonState();
    if (fsOk && rotOk) {
      showToast('Fullscreen dan landscape aktif');
    } else if (fsOk) {
      showToast('Layar penuh aktif. Putar HP ke landscape');
    } else if (rotOk) {
      showToast('Orientasi landscape aktif');
    } else {
      showToast('Putar HP ke landscape untuk kontrol optimal');
    }
  }

  function syncFullscreenButtonState() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    const topBtn = qs('#qc-btn-fs-landscape');
    const stBtn = qs('#qc-studio-fs-btn');
    if (topBtn) topBtn.classList.toggle('is-active', isFs);
    if (stBtn) stBtn.classList.toggle('qc-btn--active', isFs);
  }

  function initFullscreenControls() {
    const topBtn = qs('#qc-btn-fs-landscape');
    const stBtn = qs('#qc-studio-fs-btn');
    if (topBtn) topBtn.addEventListener('click', enterFullscreenLandscape);
    if (stBtn) stBtn.addEventListener('click', enterFullscreenLandscape);
    document.addEventListener('fullscreenchange', syncFullscreenButtonState);
    document.addEventListener('webkitfullscreenchange', syncFullscreenButtonState);
    syncFullscreenButtonState();
  }

  function init() {
    stageEl = qs('#qc-stage');
    layout = new window.QuarterLayout.QuarterLayoutManager(stageEl, () => syncSettingsControls());
    layout.onSelect = renderInspector;
    layout.onGuideUpdate = updateSnapGuides;

    const saved = settings.loadLocal();
    if (saved) {
      if (saved.layout && saved.layout.elements && saved.layout.elements.GROUP_ACTIONS) layout.loadSerialized(saved.layout);
      if (saved.appearance) bg.loadSerialized(saved.appearance);
      if (saved.gamepadMapping) gamepad.setMapping(saved.gamepadMapping);
    }

    bg.apply(false);
    layout.applyAll(false);
    layout.bindDragHandlers();
    applySettingsToEngine();
    bindDpad();
    bindAnalog('L');
    bindAnalog('R');
    bindButtons();
    bindStudioEvents();
    bindUI();
    initFullscreenControls();
    if (typeof bg.loadFromDB === 'function' || typeof settings.loadFromDB === 'function') {
      Promise.all([
        typeof settings.loadFromDB === 'function' ? settings.loadFromDB() : Promise.resolve(null),
        typeof bg.loadFromDB === 'function' ? bg.loadFromDB() : Promise.resolve([])
      ]).then(([dbCfg, dbBgs]) => {
        if (dbCfg) {
          if (dbCfg.layout && dbCfg.layout.elements && dbCfg.layout.elements.GROUP_ACTIONS) {
            layout.loadSerialized(dbCfg.layout);
            layout.applyAll(false);
          }
          if (dbCfg.appearance) bg.loadSerialized(dbCfg.appearance);
          if (dbCfg.gamepadMapping) gamepad.setMapping(dbCfg.gamepadMapping);
          applySettingsToEngine();
        }
        if (Array.isArray(dbBgs) && dbBgs.length) {
          bg.apply(false);
          if (typeof renderBackgroundGallery === 'function') renderBackgroundGallery();
        }
      }).catch(() => {});
    }

    gamepad.onRemapped = (qBtn, pIdx) => { showToast(`${qBtn} mapped to Button ${pIdx}`); renderMappingRows(); };
    gamepad.onTestFrame = updateGamepadTestUI;
    gamepad.init();

    input.subscribe((snap) => {
      realtime.sendInput(snap);
      if (settings.values.showTelemetry) {
        const elD = qs('#qc-tel-dpad'), elL = qs('#qc-tel-l'), elR = qs('#qc-tel-r'), elB = qs('#qc-tel-btn');
        if (elD) elD.textContent = `DP ${snap.dpad.x.toFixed(1)},${snap.dpad.y.toFixed(1)}`;
        if (elL) elL.textContent = `L ${snap.analog.L.x.toFixed(2)},${snap.analog.L.y.toFixed(2)} ${snap.analog.L.dir8}`;
        if (elR) elR.textContent = `R ${snap.analog.R.x.toFixed(2)},${snap.analog.R.y.toFixed(2)} ${snap.analog.R.dir8}`;
        if (elB) { const active = Object.keys(snap.buttons).filter((k) => snap.buttons[k] > 0); elB.textContent = active.length ? active.join(' ') : 'IDLE'; }
      }
    });

    const urlGame = realtime.extractUrlParam('game');
    const urlRoom = realtime.extractUrlParam('room') || realtime.extractUrlParam('pin');
    renderGameGuide(urlGame || 'island-racing');
    if (urlRoom) {
      const parsed = window.QuarterRealtime.resolveGameFromPinOrId(urlRoom, urlGame || '');
      if (qs('#qc-game-select')) qs('#qc-game-select').value = parsed.game.id;
      if (qs('#qc-room-code-input')) qs('#qc-room-code-input').value = parsed.fullPin;
      renderGameGuide(parsed.game.id);
      realtime.connectGame(parsed.fullPin, 'RACER', parsed.game.id);
    } else {
      if (qs('#qc-room-code-input')) qs('#qc-room-code-input').value = '';
      realtime.connectLocal('QTR-0402', 'Player');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
