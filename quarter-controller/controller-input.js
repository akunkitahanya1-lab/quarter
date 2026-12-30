/* QUARTER CONTROLLER — Universal Input Engine
 * Normalizes virtual touch input (dual analog, 4-way/8-way D-PAD, buttons)
 * and physical Web Gamepad API input into a single deterministic state frame.
 */

(function (global) {
  'use strict';

  const BUTTON_IDS = [
    'Q', 'O', 'DIAMOND', 'STAR',
    'L1', 'L2', 'L3', 'R1', 'R2', 'R3',
    'START', 'SELECT', 'PAUSE'
  ];

  const DPAD_DIRS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

  const GAME_PROFILES = {
    universal: {
      name: 'Universal Default',
      analogRoles: { L: 'movement', R: 'camera' },
      buttonRoles: {
        STAR: 'Primary', O: 'Secondary', DIAMOND: 'Special', Q: 'Utility',
        L1: 'Bump L', L2: 'Trig L', L3: 'Stick L', R1: 'Bump R', R2: 'Trig R', R3: 'Stick R',
        START: 'Start', SELECT: 'Select', PAUSE: 'Pause'
      }
    },
    action: {
      name: 'Action / Adventure',
      analogRoles: { L: 'movement', R: 'camera' },
      buttonRoles: {
        Q: 'Attack', O: 'Jump', DIAMOND: 'Dash', STAR: 'Interact',
        L1: 'Guard', L2: 'Aim', L3: 'Sprint', R1: 'Skill', R2: 'Heavy', R3: 'Lock-On',
        START: 'Menu', SELECT: 'Map', PAUSE: 'Pause'
      }
    },
    racing: {
      name: 'Racing / Drive',
      analogRoles: { L: 'steering', R: 'look' },
      buttonRoles: {
        Q: 'Boost', O: 'Handbrake', DIAMOND: 'Horn', STAR: 'Camera',
        L1: 'Shift -', L2: 'Brake', L3: 'Horn', R1: 'Shift +', R2: 'Throttle', R3: 'Look Back',
        START: 'Menu', SELECT: 'Reset', PAUSE: 'Pause'
      }
    },
    shooter: {
      name: 'Tactical Shooter',
      analogRoles: { L: 'strafe', R: 'aim' },
      buttonRoles: {
        Q: 'Reload', O: 'Crouch', DIAMOND: 'Gadget', STAR: 'Melee',
        L1: 'Tactical', L2: 'ADS', L3: 'Sprint', R1: 'Lethal', R2: 'Fire', R3: 'Melee',
        START: 'Menu', SELECT: 'Score', PAUSE: 'Pause'
      }
    }
  };

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function applyDeadzone(x, y, deadzone, sensitivity) {
    const mag = Math.hypot(x, y);
    if (mag <= deadzone) {
      return { x: 0, y: 0, mag: 0, dir8: 'NONE' };
    }
    const normMag = clamp((mag - deadzone) / Math.max(0.0001, 1 - deadzone), 0, 1);
    const scaled = clamp(normMag * sensitivity, 0, 1);
    const nx = (x / mag) * scaled;
    const ny = (y / mag) * scaled;

    const angle = Math.atan2(ny, nx) * (180 / Math.PI);
    let dir8 = 'NONE';
    if (angle >= -22.5 && angle < 22.5) dir8 = 'E';
    else if (angle >= 22.5 && angle < 67.5) dir8 = 'SE';
    else if (angle >= 67.5 && angle < 112.5) dir8 = 'S';
    else if (angle >= 112.5 && angle < 157.5) dir8 = 'SW';
    else if (angle >= 157.5 || angle < -157.5) dir8 = 'W';
    else if (angle >= -157.5 && angle < -112.5) dir8 = 'NW';
    else if (angle >= -112.5 && angle < -67.5) dir8 = 'N';
    else if (angle >= -67.5 && angle < -22.5) dir8 = 'NE';

    return {
      x: Math.round(nx * 1000) / 1000,
      y: Math.round(ny * 1000) / 1000,
      mag: Math.round(scaled * 1000) / 1000,
      dir8
    };
  }

  class QuarterInputEngine {
    constructor() {
      this.profileId = 'universal';
      this.listeners = new Set();
      this.buttonsVirtual = {};
      this.buttonsPhysical = {};
      this.buttonsFinal = {};
      BUTTON_IDS.forEach((id) => {
        this.buttonsVirtual[id] = 0;
        this.buttonsPhysical[id] = 0;
        this.buttonsFinal[id] = 0;
      });

      this.dpadState = {
        up: 0,
        down: 0,
        left: 0,
        right: 0,
        x: 0,
        y: 0,
        mode: '8-way',
        sensitivity: 1.0
      };

      this.analogRaw = {
        L: { x: 0, y: 0 },
        R: { x: 0, y: 0 }
      };
      this.analogPhysical = {
        L: { x: 0, y: 0 },
        R: { x: 0, y: 0 }
      };
      this.analogFinal = {
        L: { x: 0, y: 0, mag: 0, dir8: 'NONE', role: 'movement' },
        R: { x: 0, y: 0, mag: 0, dir8: 'NONE', role: 'camera' }
      };

      this.config = {
        deadzoneL: 0.12,
        deadzoneR: 0.08,
        sensitivityL: 1.0,
        sensitivityR: 1.0,
        dpadMode: '8-way',
        dpadSensitivity: 1.0,
        haptics: true
      };

      this.lastSeq = 0;
      this.dirty = true;
    }

    setConfig(partial) {
      Object.assign(this.config, partial);
      if (partial.dpadMode) this.dpadState.mode = partial.dpadMode;
      if (partial.dpadSensitivity !== undefined) this.dpadState.sensitivity = partial.dpadSensitivity;
      this.recompute();
    }

    setProfile(profileId) {
      if (GAME_PROFILES[profileId]) {
        this.profileId = profileId;
        this.analogFinal.L.role = GAME_PROFILES[profileId].analogRoles.L;
        this.analogFinal.R.role = GAME_PROFILES[profileId].analogRoles.R;
        this.dirty = true;
        this.emit();
      }
    }

    setAnalogRole(stick, role) {
      if (this.analogFinal[stick]) {
        this.analogFinal[stick].role = role;
        this.dirty = true;
        this.emit();
      }
    }

    getProfile() {
      return GAME_PROFILES[this.profileId] || GAME_PROFILES.universal;
    }

    triggerHaptic(ms) {
      if (this.config.haptics && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(ms || 10); } catch (_) { /* ignore */ }
      }
    }

    setVirtualButton(id, pressed) {
      if (!(id in this.buttonsVirtual)) return;
      const next = pressed ? 1 : 0;
      if (this.buttonsVirtual[id] !== next) {
        this.buttonsVirtual[id] = next;
        if (next === 1) this.triggerHaptic(id === 'L2' || id === 'R2' ? 14 : 9);
        this.recompute();
      }
    }

    setPhysicalButton(id, value) {
      if (!(id in this.buttonsPhysical)) return;
      const next = clamp(Number(value) || 0, 0, 1);
      if (Math.abs(this.buttonsPhysical[id] - next) > 0.01) {
        this.buttonsPhysical[id] = Math.round(next * 100) / 100;
        this.recompute();
      }
    }

    setDpad(up, down, left, right, rawX, rawY) {
      const u = up ? 1 : 0;
      const d = down ? 1 : 0;
      const l = left ? 1 : 0;
      const r = right ? 1 : 0;
      const changed = (u !== this.dpadState.up || d !== this.dpadState.down || l !== this.dpadState.left || r !== this.dpadState.right);
      if (changed && (u || d || l || r)) {
        this.triggerHaptic(7);
      }

      let x = (r - l);
      let y = (d - u);
      if (this.dpadState.mode === 'analog' && typeof rawX === 'number' && typeof rawY === 'number') {
        x = clamp(rawX * this.dpadState.sensitivity, -1, 1);
        y = clamp(rawY * this.dpadState.sensitivity, -1, 1);
      } else if (x !== 0 && y !== 0) {
        // Normalize diagonal so magnitude stays <= 1
        const inv = 1 / Math.SQRT2;
        x = clamp(x * inv * this.dpadState.sensitivity, -1, 1);
        y = clamp(y * inv * this.dpadState.sensitivity, -1, 1);
      } else {
        x = clamp(x * this.dpadState.sensitivity, -1, 1);
        y = clamp(y * this.dpadState.sensitivity, -1, 1);
      }

      this.dpadState.up = u;
      this.dpadState.down = d;
      this.dpadState.left = l;
      this.dpadState.right = r;
      this.dpadState.x = Math.round(x * 1000) / 1000;
      this.dpadState.y = Math.round(y * 1000) / 1000;
      this.dirty = true;
      this.emit();
    }

    setVirtualAnalog(stick, x, y) {
      if (!this.analogRaw[stick]) return;
      this.analogRaw[stick].x = clamp(x, -1, 1);
      this.analogRaw[stick].y = clamp(y, -1, 1);
      this.recompute();
    }

    setPhysicalAnalog(stick, x, y) {
      if (!this.analogPhysical[stick]) return;
      this.analogPhysical[stick].x = clamp(x, -1, 1);
      this.analogPhysical[stick].y = clamp(y, -1, 1);
      this.recompute();
    }

    releaseAllVirtual() {
      let changed = false;
      BUTTON_IDS.forEach((id) => {
        if (this.buttonsVirtual[id] !== 0) {
          this.buttonsVirtual[id] = 0;
          changed = true;
        }
      });
      if (this.dpadState.up || this.dpadState.down || this.dpadState.left || this.dpadState.right) {
        this.dpadState.up = 0;
        this.dpadState.down = 0;
        this.dpadState.left = 0;
        this.dpadState.right = 0;
        this.dpadState.x = 0;
        this.dpadState.y = 0;
        changed = true;
      }
      if (this.analogRaw.L.x !== 0 || this.analogRaw.L.y !== 0) {
        this.analogRaw.L.x = 0; this.analogRaw.L.y = 0; changed = true;
      }
      if (this.analogRaw.R.x !== 0 || this.analogRaw.R.y !== 0) {
        this.analogRaw.R.x = 0; this.analogRaw.R.y = 0; changed = true;
      }
      if (changed) this.recompute();
    }

    recompute() {
      BUTTON_IDS.forEach((id) => {
        this.buttonsFinal[id] = Math.max(this.buttonsVirtual[id], this.buttonsPhysical[id]);
      });

      const lx = Math.abs(this.analogPhysical.L.x) > Math.abs(this.analogRaw.L.x)
        ? this.analogPhysical.L.x : this.analogRaw.L.x;
      const ly = Math.abs(this.analogPhysical.L.y) > Math.abs(this.analogRaw.L.y)
        ? this.analogPhysical.L.y : this.analogRaw.L.y;

      const rx = Math.abs(this.analogPhysical.R.x) > Math.abs(this.analogRaw.R.x)
        ? this.analogPhysical.R.x : this.analogRaw.R.x;
      const ry = Math.abs(this.analogPhysical.R.y) > Math.abs(this.analogRaw.R.y)
        ? this.analogPhysical.R.y : this.analogRaw.R.y;

      const resL = applyDeadzone(lx, ly, this.config.deadzoneL, this.config.sensitivityL);
      const resR = applyDeadzone(rx, ry, this.config.deadzoneR, this.config.sensitivityR);

      this.analogFinal.L = Object.assign({}, this.analogFinal.L, resL);
      this.analogFinal.R = Object.assign({}, this.analogFinal.R, resR);
      this.dirty = true;
      this.emit();
    }

    getSnapshot() {
      return {
        seq: ++this.lastSeq,
        ts: Date.now(),
        profile: this.profileId,
        dpad: Object.assign({}, this.dpadState),
        analog: {
          L: Object.assign({}, this.analogFinal.L),
          R: Object.assign({}, this.analogFinal.R)
        },
        buttons: Object.assign({}, this.buttonsFinal)
      };
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    emit() {
      if (!this.listeners.size) return;
      const snap = this.getSnapshot();
      this.listeners.forEach((fn) => {
        try { fn(snap); } catch (_) { /* ignore listener errors */ }
      });
    }
  }

  global.QuarterInput = {
    BUTTON_IDS,
    DPAD_DIRS,
    GAME_PROFILES,
    QuarterInputEngine
  };
})(window);
