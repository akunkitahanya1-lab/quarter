/* QUARTER CONTROLLER — Universal Physical Gamepad Module
 * Supports PlayStation DualShock/DualSense, Xbox, Bluetooth, and USB gamepads
 * via the Web Gamepad API with customizable mapping and live testing.
 */

(function (global) {
  'use strict';

  const DEFAULT_MAPPING = {
    Q: 0,        // Cross / A
    O: 1,        // Circle / B
    DIAMOND: 2,  // Square / X
    STAR: 3,     // Triangle / Y
    L1: 4,
    R1: 5,
    L2: 6,
    R2: 7,
    SELECT: 8,
    START: 9,
    L3: 10,
    R3: 11,
    PAUSE: 16    // Guide / PS / Home fallback
  };

  class QuarterGamepadManager {
    constructor(inputEngine, onStatusChange) {
      this.inputEngine = inputEngine;
      this.onStatusChange = onStatusChange || function () {};
      this.mapping = Object.assign({}, DEFAULT_MAPPING);
      this.activeGamepad = null;
      this.rafId = null;
      this.listeningFor = null; // QUARTER button id awaiting physical press
      this.hideVirtualWhenConnected = false;
      this.lastRawButtons = [];
      this.lastRawAxes = [0, 0, 0, 0];
      this.onTestFrame = null;
    }

    setMapping(newMap) {
      if (newMap && typeof newMap === 'object') {
        this.mapping = Object.assign({}, DEFAULT_MAPPING, newMap);
      }
    }

    getMapping() {
      return Object.assign({}, this.mapping);
    }

    resetMapping() {
      this.mapping = Object.assign({}, DEFAULT_MAPPING);
    }

    startRemap(quarterBtnId) {
      this.listeningFor = quarterBtnId;
    }

    cancelRemap() {
      this.listeningFor = null;
    }

    setHideVirtual(flag) {
      this.hideVirtualWhenConnected = Boolean(flag);
      this.syncVirtualVisibility();
    }

    syncVirtualVisibility() {
      const shouldHide = this.hideVirtualWhenConnected && Boolean(this.activeGamepad);
      document.body.classList.toggle('qc-virtual-hidden', shouldHide);
    }

    init() {
      window.addEventListener('gamepadconnected', (e) => {
        this.activeGamepad = { index: e.gamepad.index, id: e.gamepad.id };
        this.syncVirtualVisibility();
        this.onStatusChange(true, e.gamepad.id);
      });

      window.addEventListener('gamepaddisconnected', (e) => {
        if (this.activeGamepad && this.activeGamepad.index === e.gamepad.index) {
          this.activeGamepad = null;
          this.syncVirtualVisibility();
          this.onStatusChange(false, '');
        }
      });

      if (this.rafId) cancelAnimationFrame(this.rafId);
      const poll = () => {
        this.pollOnce();
        this.rafId = requestAnimationFrame(poll);
      };
      this.rafId = requestAnimationFrame(poll);
    }

    destroy() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    pollOnce() {
      if (typeof navigator.getGamepads !== 'function') return;
      let pads = [];
      try {
        pads = navigator.getGamepads() || [];
      } catch (_) {
        return;
      }

      let pad = null;
      if (this.activeGamepad) {
        pad = pads[this.activeGamepad.index] || null;
      }
      if (!pad) {
        for (let i = 0; i < pads.length; i++) {
          if (pads[i] && pads[i].connected) {
            pad = pads[i];
            this.activeGamepad = { index: pad.index, id: pad.id };
            this.syncVirtualVisibility();
            this.onStatusChange(true, pad.id);
            break;
          }
        }
      }

      if (!pad) return;

      const btns = pad.buttons || [];
      const axes = pad.axes || [0, 0, 0, 0];

      // Remap capture mode
      if (this.listeningFor) {
        for (let i = 0; i < btns.length; i++) {
          if (btns[i] && btns[i].pressed && !(this.lastRawButtons[i] > 0.5)) {
            this.mapping[this.listeningFor] = i;
            const assigned = this.listeningFor;
            this.listeningFor = null;
            if (this.onRemapped) this.onRemapped(assigned, i);
            break;
          }
        }
      }

      // Forward mapped physical buttons to Universal Input Engine
      Object.keys(this.mapping).forEach((qId) => {
        const idx = this.mapping[qId];
        const b = btns[idx];
        this.inputEngine.setPhysicalButton(qId, b ? (b.value || (b.pressed ? 1 : 0)) : 0);
      });

      // Forward sticks (standard layout: axes 0,1 = Left, axes 2,3 = Right)
      this.inputEngine.setPhysicalAnalog('L', axes[0] || 0, axes[1] || 0);
      this.inputEngine.setPhysicalAnalog('R', axes[2] || 0, axes[3] || 0);

      this.lastRawButtons = btns.map((b) => (b ? (b.value || (b.pressed ? 1 : 0)) : 0));
      this.lastRawAxes = [axes[0] || 0, axes[1] || 0, axes[2] || 0, axes[3] || 0];

      if (this.onTestFrame) {
        this.onTestFrame({
          id: pad.id,
          buttons: this.lastRawButtons,
          axes: this.lastRawAxes
        });
      }
    }
  }

  global.QuarterGamepad = {
    DEFAULT_MAPPING,
    QuarterGamepadManager
  };
})(window);
