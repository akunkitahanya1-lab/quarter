// Web Audio API procedural engine, SFX & melodic arena backsound synthesizer for Island Racing.
// Distinct loud motor profile per car class + distinct loud melodic soundtrack per arena.

const PROFILES = {
  sport:      { wave: 'sawtooth', baseHz: 58, maxHz: 228, subHz: 0.5, filterHz: 1180 },
  rally:      { wave: 'square',   baseHz: 52, maxHz: 205, subHz: 0.5, filterHz: 980 },
  supersport: { wave: 'sawtooth', baseHz: 72, maxHz: 295, subHz: 0.5, filterHz: 1550 },
  street:     { wave: 'sawtooth', baseHz: 60, maxHz: 195, subHz: 0.5, filterHz: 960 },
  muscle:     { wave: 'sawtooth', baseHz: 40, maxHz: 168, subHz: 0.5, filterHz: 820 },
  supercar:   { wave: 'sawtooth', baseHz: 78, maxHz: 330, subHz: 0.5, filterHz: 1750 },
  suv:        { wave: 'triangle', baseHz: 45, maxHz: 158, subHz: 0.5, filterHz: 760 }
};

// Note helper (MIDI -> Hz)
const mHz = m => 440 * Math.pow(2, (m - 69) / 12);

// Distinct melodic step-sequenced tracks per arena (16-step bar loop)
const ARENA_MUSIC = {
  // Dark night synthwave / neon city groove
  'goy-city': {
    bpm: 128,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    leadGain: 0.22,
    bassGain: 0.28,
    leadFilter: 2400,
    lead: [
      69, 0, 72, 76, 74, 0, 72, 71, 69, 0, 67, 69, 72, 0, 71, 67,
      69, 0, 72, 76, 79, 0, 76, 74, 72, 0, 74, 76, 71, 0, 67, 0
    ],
    bass: [
      45, 45, 0, 45, 45, 0, 48, 0, 41, 41, 0, 41, 43, 0, 43, 0,
      45, 45, 0, 45, 52, 0, 48, 0, 41, 41, 0, 43, 43, 0, 40, 0
    ],
    arp: [
      57, 60, 64, 60, 57, 60, 64, 60, 53, 57, 60, 57, 55, 59, 62, 59,
      57, 60, 64, 60, 57, 60, 64, 67, 53, 57, 60, 57, 55, 59, 62, 59
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1]
  },
  // Breezy upbeat sunny coastline loop theme
  'coastline-loop': {
    bpm: 126,
    leadWave: 'square',
    bassWave: 'triangle',
    leadGain: 0.20,
    bassGain: 0.28,
    leadFilter: 2500,
    lead: [
      72, 0, 74, 76, 79, 0, 76, 74, 72, 0, 69, 72, 74, 0, 76, 0,
      79, 0, 76, 74, 72, 0, 74, 76, 74, 0, 71, 69, 67, 0, 72, 0
    ],
    bass: [
      48, 0, 48, 52, 48, 0, 55, 0, 45, 0, 45, 48, 43, 0, 43, 0,
      48, 0, 52, 55, 53, 0, 50, 0, 43, 0, 47, 50, 48, 0, 48, 0
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 67, 64, 57, 60, 64, 60, 55, 59, 62, 59,
      60, 64, 67, 72, 53, 57, 60, 57, 55, 59, 62, 59, 60, 64, 67, 64
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1]
  },
  // Intense rock-synth volcano drift theme
  'volcano-drift': {
    bpm: 138,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadGain: 0.21,
    bassGain: 0.30,
    leadFilter: 2100,
    lead: [
      64, 64, 67, 69, 71, 0, 69, 67, 64, 0, 62, 64, 67, 0, 66, 62,
      64, 67, 71, 74, 71, 0, 69, 67, 69, 0, 71, 69, 64, 0, 0, 0
    ],
    bass: [
      40, 40, 40, 40, 43, 43, 43, 0, 38, 38, 38, 38, 42, 42, 40, 0,
      40, 40, 43, 43, 45, 45, 45, 0, 38, 38, 40, 40, 43, 42, 40, 0
    ],
    arp: [
      52, 55, 59, 55, 52, 55, 59, 55, 50, 54, 57, 54, 50, 54, 59, 54,
      52, 55, 59, 62, 57, 60, 64, 60, 50, 54, 57, 54, 52, 55, 59, 55
    ],
    kick:  [1,0,1,0, 1,0,0,0, 1,0,1,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,1],
    hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,1,1,1]
  },
  // Bright melodic tropical-electro harbor groove
  'coral-harbor': {
    bpm: 122,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.28,
    bassGain: 0.30,
    leadFilter: 2800,
    lead: [
      72, 0, 76, 79, 76, 0, 74, 72, 74, 0, 76, 74, 71, 0, 67, 0,
      72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 72, 72, 0, 0, 0
    ],
    bass: [
      48, 0, 48, 52, 48, 0, 43, 0, 45, 0, 45, 48, 43, 0, 43, 0,
      48, 0, 52, 55, 53, 0, 53, 0, 43, 0, 47, 50, 48, 0, 43, 0
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72, 57, 60, 64, 69, 55, 59, 62, 67,
      60, 64, 67, 72, 65, 69, 72, 77, 55, 59, 62, 67, 60, 64, 67, 64
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,1],
    snare: [0,0,0,0, 1,0,0,0, 0,0,1,0, 1,0,0,0],
    hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,1,1,0]
  },
  // Uplifting high-energy arcade palm sprint anthem
  'palm-sprint': {
    bpm: 132,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    leadGain: 0.21,
    bassGain: 0.28,
    leadFilter: 2600,
    lead: [
      74, 0, 78, 81, 79, 0, 78, 74, 76, 0, 74, 71, 69, 0, 74, 0,
      74, 0, 78, 81, 83, 0, 81, 78, 79, 0, 78, 76, 74, 0, 0, 0
    ],
    bass: [
      50, 50, 0, 50, 50, 0, 47, 0, 45, 45, 0, 45, 43, 0, 45, 0,
      50, 50, 0, 50, 55, 0, 55, 0, 43, 43, 0, 45, 50, 0, 45, 0
    ],
    arp: [
      62, 66, 69, 66, 59, 62, 66, 62, 57, 61, 64, 61, 55, 59, 62, 59,
      62, 66, 69, 74, 55, 59, 62, 67, 57, 61, 64, 61, 62, 66, 69, 66
    ],
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1]
  }
};

export class RaceAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.running = false;
    this.profile = PROFILES.sport;
    this.trackId = 'goy-city';
    this.nodes = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.noiseBuf = null;
    this.paused = false;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setProfile(name) {
    this.profile = PROFILES[name] || PROFILES.sport;
    if (this.nodes?.osc1) {
      this.nodes.osc1.type = this.profile.wave;
    }
  }

  setTrack(id) {
    if (id === 'volcano-run') id = 'volcano-drift';
    if (id === 'palm-bay') id = 'coral-harbor';
    this.trackId = ARENA_MUSIC[id] ? id : 'goy-city';
    this.musicStep = 0;
  }

  makeDistortionCurve(amount = 18) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  start(profileName = 'sport', trackId = null) {
    this.setProfile(profileName);
    if (trackId) this.setTrack(trackId);
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    if (this.running) {
      if (trackId) this.setTrack(trackId);
      return;
    }

    const ctx = this.ctx;

    // Master compressor so loud music + loud motor stay punchy without harsh clipping
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.005;
    comp.release.value = 0.12;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.62;
    master.connect(comp);

    // Engine bus (LOUD punchy motor!)
    const engBus = ctx.createGain();
    engBus.gain.value = 0.66;
    engBus.connect(master);

    // Music bus (LOUD melodic backsound!)
    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.48;
    musicBus.connect(master);

    // Engine oscillator 1 (main roar) + osc 2 (sub octave) + osc 3 (harmonic grit)
    const osc1 = ctx.createOscillator();
    osc1.type = this.profile.wave;
    osc1.frequency.value = this.profile.baseHz;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = this.profile.baseHz * this.profile.subHz;

    const osc3 = ctx.createOscillator();
    osc3.type = 'sawtooth';
    osc3.frequency.value = this.profile.baseHz * 2.0;

    const osc3Gain = ctx.createGain();
    osc3Gain.gain.value = 0.24;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.makeDistortionCurve(20);
    shaper.oversample = '2x';

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = this.profile.filterHz;
    engFilter.Q.value = 2.2;

    const engGain = ctx.createGain();
    engGain.gain.value = 0.55;

    osc1.connect(engFilter);
    osc2.connect(engFilter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(engFilter);
    engFilter.connect(shaper);
    shaper.connect(engGain);
    engGain.connect(engBus);

    // Shared noise buffer for tire skid + drums
    const bufSize = ctx.sampleRate * 1.5;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1400;
    skidFilter.Q.value = 4.2;

    const skidGain = ctx.createGain();
    skidGain.gain.value = 0;

    noise.connect(skidFilter);
    skidFilter.connect(skidGain);
    skidGain.connect(engBus);

    osc1.start();
    osc2.start();
    osc3.start();
    noise.start();

    this.nodes = { comp, master, engBus, musicBus, osc1, osc2, osc3, engFilter, engGain, noise, skidFilter, skidGain };
    this.running = true;
    this.paused = false;

    // Start melodic step-sequencer backsound
    this.musicStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = setInterval(() => this.scheduleMusic(), 40);
  }

  scheduleMusic() {
    if (!this.running || !this.ctx || !this.nodes || this.paused || !this.enabled) {
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }
    const ctx = this.ctx;
    const song = ARENA_MUSIC[this.trackId] || ARENA_MUSIC['goy-city'];
    const stepDur = (60 / song.bpm) / 4; // 16th note
    const bus = this.nodes.musicBus;

    while (this.nextNoteTime < ctx.currentTime + 0.14) {
      const t = this.nextNoteTime;
      const s = this.musicStep;
      const s16 = s % 16;
      const s32 = s % 32;

      // Kick drum
      if (song.kick[s16]) {
        const ko = ctx.createOscillator();
        const kg = ctx.createGain();
        ko.type = 'sine';
        ko.frequency.setValueAtTime(145, t);
        ko.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        kg.gain.setValueAtTime(0.42, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        ko.connect(kg);
        kg.connect(bus);
        ko.start(t);
        ko.stop(t + 0.14);
      }

      // Snare drum
      if (song.snare[s16] && this.noiseBuf) {
        const sn = ctx.createBufferSource();
        sn.buffer = this.noiseBuf;
        const sf = ctx.createBiquadFilter();
        sf.type = 'highpass';
        sf.frequency.value = 1100;
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.24, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
        sn.connect(sf);
        sf.connect(sg);
        sg.connect(bus);
        sn.start(t);
        sn.stop(t + 0.11);
      }

      // Crisp hi-hat
      if (song.hat[s16] && this.noiseBuf) {
        const hh = ctx.createBufferSource();
        hh.buffer = this.noiseBuf;
        const hf = ctx.createBiquadFilter();
        hf.type = 'highpass';
        hf.frequency.value = 5200;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(0.09, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        hh.connect(hf);
        hf.connect(hg);
        hg.connect(bus);
        hh.start(t);
        hh.stop(t + 0.045);
      }

      // Driving bassline
      const bNote = song.bass[s32];
      if (bNote) {
        const bo = ctx.createOscillator();
        const bf = ctx.createBiquadFilter();
        const bg = ctx.createGain();
        bo.type = song.bassWave || 'sawtooth';
        bo.frequency.setValueAtTime(mHz(bNote), t);
        bf.type = 'lowpass';
        bf.frequency.setValueAtTime(560, t);
        bg.gain.setValueAtTime(song.bassGain || 0.28, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 0.92);
        bo.connect(bf);
        bf.connect(bg);
        bg.connect(bus);
        bo.start(t);
        bo.stop(t + stepDur * 0.95);
      }

      // Melodic chord arpeggio (lush sparkle)
      const aNote = song.arp[s32];
      if (aNote) {
        const ao = ctx.createOscillator();
        const ag = ctx.createGain();
        ao.type = 'triangle';
        ao.frequency.setValueAtTime(mHz(aNote), t);
        ag.gain.setValueAtTime(0.11, t);
        ag.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 0.85);
        ao.connect(ag);
        ag.connect(bus);
        ao.start(t);
        ao.stop(t + stepDur * 0.88);
      }

      // Main catchy lead melody
      const lNote = song.lead[s32];
      if (lNote) {
        const lo = ctx.createOscillator();
        const lf = ctx.createBiquadFilter();
        const lg = ctx.createGain();
        lo.type = song.leadWave || 'sawtooth';
        lo.frequency.setValueAtTime(mHz(lNote), t);
        lf.type = 'lowpass';
        lf.frequency.setValueAtTime(song.leadFilter || 2400, t);
        lg.gain.setValueAtTime(song.leadGain || 0.22, t);
        lg.gain.setValueAtTime((song.leadGain || 0.22) * 0.82, t + stepDur * 0.65);
        lg.gain.exponentialRampToValueAtTime(0.001, t + stepDur * 1.65);
        lo.connect(lf);
        lf.connect(lg);
        lg.connect(bus);
        lo.start(t);
        lo.stop(t + stepDur * 1.7);
      }

      this.nextNoteTime += stepDur;
      this.musicStep = (this.musicStep + 1) % 32;
    }
  }

  update({ rpm = 0.15, throttle = 0, braking = false, drifting = false, speed = 0, paused = false } = {}) {
    if (!this.running || !this.ctx || !this.nodes) return;
    this.paused = !!paused;
    const now = this.ctx.currentTime;
    const { master, osc1, osc2, osc3, engFilter, engGain, skidGain, skidFilter } = this.nodes;
    if (paused) {
      master.gain.setTargetAtTime(0.0, now, 0.08);
      return;
    }
    const _s = (typeof window !== 'undefined' && window.__irSettings?.audio) || null;
    const _mVol = _s ? (_s.masterMuted ? 0 : Math.max(0, Math.min(1, _s.master / 100))) : 1;
    const _musVol = _s ? (_s.musicMuted ? 0 : Math.max(0, Math.min(1, _s.music / 100))) : 1;
    const _engVol = _s ? (_s.engineMuted ? 0 : Math.max(0, Math.min(1, _s.engine / 100))) : 1;
    master.gain.setTargetAtTime(this.enabled ? 0.72 * _mVol : 0.0, now, 0.05);
    if (this.nodes.musicBus) this.nodes.musicBus.gain.setTargetAtTime(0.55 * _musVol, now, 0.05);
    if (this.nodes.engBus) this.nodes.engBus.gain.setTargetAtTime(1.0 * _engVol, now, 0.05);

    const r = Math.max(0.08, Math.min(1.12, rpm));
    const hz = this.profile.baseHz + (this.profile.maxHz - this.profile.baseHz) * r;
    osc1.frequency.setTargetAtTime(hz, now, 0.035);
    osc2.frequency.setTargetAtTime(hz * this.profile.subHz, now, 0.035);
    osc3.frequency.setTargetAtTime(hz * 2.0, now, 0.035);
    engFilter.frequency.setTargetAtTime(this.profile.filterHz * (0.60 + r * 1.35), now, 0.04);
    engGain.gain.setTargetAtTime(0.38 + (throttle ? 0.34 : 0.12) + r * 0.28, now, 0.04);

    const skidLevel = drifting ? 0.32 : (braking && Math.abs(speed) > 10 ? 0.16 : 0);
    skidFilter.frequency.setTargetAtTime(drifting ? 1650 : 950, now, 0.05);
    skidGain.gain.setTargetAtTime(skidLevel, now, 0.04);
  }

  playShift(isManual = true, up = true) {
    if (!this.enabled || !this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isManual ? 'square' : 'triangle';
    const f0 = isManual ? (up ? 210 : 155) : 260;
    const f1 = isManual ? (up ? 100 : 235) : 185;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + (isManual ? 0.09 : 0.05));
    g.gain.setValueAtTime(isManual ? 0.24 : 0.10, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isManual ? 0.11 : 0.07));
    osc.connect(g);
    g.connect(this.nodes.engBus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playBump() {
    if (!this.enabled || !this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(this.nodes.engBus);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  stop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (!this.running || !this.nodes) return;
    try {
      this.nodes.osc1.stop();
      this.nodes.osc2.stop();
      this.nodes.osc3.stop();
      this.nodes.noise.stop();
      this.nodes.master.disconnect();
      this.nodes.comp.disconnect();
    } catch {}
    this.nodes = null;
    this.running = false;
  }
}
