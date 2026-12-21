// Web Audio API procedural engine & SFX synthesizer for Island Racing.
// Distinct audio character per car class (no external audio assets required).

const PROFILES = {
  sport:      { wave: 'sawtooth', baseHz: 54, maxHz: 210, subHz: 0.5, filterHz: 920 },
  rally:      { wave: 'square',   baseHz: 48, maxHz: 185, subHz: 0.5, filterHz: 780 },
  supersport: { wave: 'sawtooth', baseHz: 68, maxHz: 280, subHz: 0.5, filterHz: 1300 },
  street:     { wave: 'triangle', baseHz: 58, maxHz: 175, subHz: 0.5, filterHz: 720 },
  muscle:     { wave: 'sawtooth', baseHz: 36, maxHz: 150, subHz: 0.5, filterHz: 640 },
  supercar:   { wave: 'sawtooth', baseHz: 74, maxHz: 310, subHz: 0.5, filterHz: 1500 },
  suv:        { wave: 'triangle', baseHz: 42, maxHz: 145, subHz: 0.5, filterHz: 560 }
};

export class RaceAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.running = false;
    this.profile = PROFILES.sport;
    this.nodes = null;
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

  start(profileName = 'sport') {
    this.setProfile(profileName);
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || this.running) return;

    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.08;
    master.connect(ctx.destination);

    // Engine oscillator 1 (main) + osc 2 (sub octave rumble)
    const osc1 = ctx.createOscillator();
    osc1.type = this.profile.wave;
    osc1.frequency.value = this.profile.baseHz;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = this.profile.baseHz * this.profile.subHz;

    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = this.profile.filterHz;

    const engGain = ctx.createGain();
    engGain.gain.value = 0.35;

    osc1.connect(engFilter);
    osc2.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);

    // Noise buffer for tire skid & brake hiss
    const bufSize = ctx.sampleRate * 1.5;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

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
    skidGain.connect(master);

    osc1.start();
    osc2.start();
    noise.start();

    this.nodes = { master, osc1, osc2, engFilter, engGain, noise, skidFilter, skidGain };
    this.running = true;
  }

  update({ rpm = 0.15, throttle = 0, braking = false, drifting = false, speed = 0, paused = false } = {}) {
    if (!this.running || !this.ctx || !this.nodes) return;
    const now = this.ctx.currentTime;
    const { master, osc1, osc2, engFilter, engGain, skidGain, skidFilter } = this.nodes;
    if (paused) {
      master.gain.setTargetAtTime(0.0, now, 0.08);
      return;
    }
    master.gain.setTargetAtTime(this.enabled ? 0.09 : 0.0, now, 0.06);

    const r = Math.max(0.08, Math.min(1.08, rpm));
    const hz = this.profile.baseHz + (this.profile.maxHz - this.profile.baseHz) * r;
    osc1.frequency.setTargetAtTime(hz, now, 0.04);
    osc2.frequency.setTargetAtTime(hz * this.profile.subHz, now, 0.04);
    engFilter.frequency.setTargetAtTime(this.profile.filterHz * (0.55 + r * 1.15), now, 0.05);
    engGain.gain.setTargetAtTime(0.22 + (throttle ? 0.25 : 0.08) + r * 0.22, now, 0.05);

    const skidLevel = drifting ? 0.24 : (braking && Math.abs(speed) > 10 ? 0.1 : 0);
    skidFilter.frequency.setTargetAtTime(drifting ? 1650 : 950, now, 0.05);
    skidGain.gain.setTargetAtTime(skidLevel, now, 0.04);
  }

  playShift(isManual = true, up = true) {
    if (!this.enabled || !this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isManual ? 'square' : 'triangle';
    const f0 = isManual ? (up ? 190 : 140) : 260;
    const f1 = isManual ? (up ? 95 : 220) : 180;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + (isManual ? 0.08 : 0.05));
    g.gain.setValueAtTime(isManual ? 0.12 : 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isManual ? 0.1 : 0.07));
    osc.connect(g);
    g.connect(this.nodes.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playBump() {
    if (!this.enabled || !this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.nodes.master);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  stop() {
    if (!this.running || !this.nodes) return;
    try {
      this.nodes.osc1.stop();
      this.nodes.osc2.stop();
      this.nodes.noise.stop();
      this.nodes.master.disconnect();
    } catch {}
    this.nodes = null;
    this.running = false;
  }
}
