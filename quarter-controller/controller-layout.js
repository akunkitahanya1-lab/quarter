/* QUARTER CONTROLLER — Advanced Group Layout Engine
 * Unified group components:
 *   - GROUP_DPAD (4 directional inputs as one component)
 *   - GROUP_ACTIONS (STAR, DIAMOND, O, Q diamond cluster as one group)
 *   - GROUP_SHOULDERS_L (L2 + L1 group)
 *   - GROUP_SHOULDERS_R (R1 + R2 group)
 *   - ANALOG_L, ANALOG_R (individual, plus BOTH_ANALOGS paired group move)
 *   - BTN_SELECT, BTN_PAUSE, BTN_START (individual)
 * Includes: Snap-to-grid, center/sibling alignment guides, corner resize handle,
 * proportional scaling, spacing, rotation, and Ungroup/Regroup support.
 */

(function (global) {
  'use strict';

  const LAYOUT_PRESETS = {
    CLASSIC: {
      name: 'Classic',
      elements: {
        GROUP_SHOULDERS_L: {
          label: 'Left Triggers (L2 / L1)', kind: 'shoulder_group',
          x: 16, y: 18, scale: 1.0, opacity: 0.88, visible: true, spacing: 10
        },
        GROUP_SHOULDERS_R: {
          label: 'Right Triggers (R1 / R2)', kind: 'shoulder_group',
          x: 84, y: 18, scale: 1.0, opacity: 0.88, visible: true, spacing: 10
        },
        BTN_SELECT: {
          label: 'SELECT', kind: 'system',
          x: 39, y: 18, scale: 0.94, opacity: 0.82, visible: true
        },
        BTN_PAUSE: {
          label: 'PAUSE', kind: 'system',
          x: 50, y: 18, scale: 0.94, opacity: 0.82, visible: true
        },
        BTN_START: {
          label: 'START', kind: 'system',
          x: 61, y: 18, scale: 0.94, opacity: 0.82, visible: true
        },
        GROUP_DPAD: {
          label: 'D-PAD Group', kind: 'dpad_group',
          x: 16, y: 50, scale: 0.94, opacity: 0.94, visible: true,
          spacing: 6, sensitivity: 1.0, inputMode: '8-way'
        },
        ANALOG_L: {
          label: 'Left Analog (L)', kind: 'analog',
          x: 32, y: 70, scale: 0.92, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.12, role: 'movement'
        },
        BTN_L3: {
          label: 'L3 (Left Stick Click)', kind: 'stick_btn',
          x: 43, y: 60, scale: 0.95, opacity: 0.9, visible: true
        },
        BTN_R3: {
          label: 'R3 (Right Stick Click)', kind: 'stick_btn',
          x: 57, y: 60, scale: 0.95, opacity: 0.9, visible: true
        },
        ANALOG_R: {
          label: 'Right Analog (R)', kind: 'analog',
          x: 68, y: 70, scale: 0.92, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.08, role: 'camera'
        },
        GROUP_ACTIONS: {
          label: 'Action Button Group', kind: 'action_group',
          x: 84, y: 54, scale: 0.96, opacity: 0.95, visible: true,
          spacing: 1.0, rotation: 0
        }
      }
    },
    TOP_ANALOG: {
      name: 'Top Analog',
      elements: {
        GROUP_SHOULDERS_L: {
          label: 'Left Triggers (L2 / L1)', kind: 'shoulder_group',
          x: 16, y: 17, scale: 0.96, opacity: 0.88, visible: true, spacing: 10
        },
        GROUP_SHOULDERS_R: {
          label: 'Right Triggers (R1 / R2)', kind: 'shoulder_group',
          x: 84, y: 17, scale: 0.96, opacity: 0.88, visible: true, spacing: 10
        },
        BTN_SELECT: {
          label: 'SELECT', kind: 'system',
          x: 39, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        BTN_PAUSE: {
          label: 'PAUSE', kind: 'system',
          x: 50, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        BTN_START: {
          label: 'START', kind: 'system',
          x: 61, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        ANALOG_L: {
          label: 'Left Analog (L)', kind: 'analog',
          x: 16, y: 42, scale: 0.94, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.12, role: 'movement'
        },
        BTN_L3: {
          label: 'L3 (Left Stick Click)', kind: 'stick_btn',
          x: 29, y: 42, scale: 0.95, opacity: 0.9, visible: true
        },
        BTN_R3: {
          label: 'R3 (Right Stick Click)', kind: 'stick_btn',
          x: 71, y: 42, scale: 0.95, opacity: 0.9, visible: true
        },
        ANALOG_R: {
          label: 'Right Analog (R)', kind: 'analog',
          x: 84, y: 42, scale: 0.94, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.08, role: 'camera'
        },
        GROUP_DPAD: {
          label: 'D-PAD Group', kind: 'dpad_group',
          x: 32, y: 74, scale: 0.94, opacity: 0.94, visible: true,
          spacing: 6, sensitivity: 1.0, inputMode: '8-way'
        },
        GROUP_ACTIONS: {
          label: 'Action Button Group', kind: 'action_group',
          x: 68, y: 72, scale: 0.96, opacity: 0.95, visible: true,
          spacing: 1.0, rotation: 0
        }
      }
    },
    SPLIT: {
      name: 'Split',
      elements: {
        GROUP_SHOULDERS_L: {
          label: 'Left Triggers (L2 / L1)', kind: 'shoulder_group',
          x: 16, y: 17, scale: 0.96, opacity: 0.88, visible: true, spacing: 10
        },
        GROUP_SHOULDERS_R: {
          label: 'Right Triggers (R1 / R2)', kind: 'shoulder_group',
          x: 84, y: 17, scale: 0.96, opacity: 0.88, visible: true, spacing: 10
        },
        BTN_SELECT: {
          label: 'SELECT', kind: 'system',
          x: 39, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        BTN_PAUSE: {
          label: 'PAUSE', kind: 'system',
          x: 50, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        BTN_START: {
          label: 'START', kind: 'system',
          x: 61, y: 17, scale: 0.92, opacity: 0.82, visible: true
        },
        GROUP_DPAD: {
          label: 'D-PAD Group', kind: 'dpad_group',
          x: 16, y: 40, scale: 0.9, opacity: 0.94, visible: true,
          spacing: 6, sensitivity: 1.0, inputMode: '8-way'
        },
        ANALOG_L: {
          label: 'Left Analog (L)', kind: 'analog',
          x: 18, y: 74, scale: 0.96, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.12, role: 'movement'
        },
        BTN_L3: {
          label: 'L3 (Left Stick Click)', kind: 'stick_btn',
          x: 31, y: 74, scale: 0.95, opacity: 0.9, visible: true
        },
        BTN_R3: {
          label: 'R3 (Right Stick Click)', kind: 'stick_btn',
          x: 71, y: 40, scale: 0.95, opacity: 0.9, visible: true
        },
        ANALOG_R: {
          label: 'Right Analog (R)', kind: 'analog',
          x: 84, y: 40, scale: 0.92, opacity: 0.95, visible: true,
          sensitivity: 1.0, deadzone: 0.08, role: 'camera'
        },
        GROUP_ACTIONS: {
          label: 'Action Button Group', kind: 'action_group',
          x: 82, y: 74, scale: 0.94, opacity: 0.95, visible: true,
          spacing: 1.0, rotation: 0
        }
      }
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  class QuarterLayoutManager {
    constructor(stageEl, onChange) {
      this.stage = stageEl;
      this.onChange = onChange || function () {};
      this.presetId = 'CLASSIC';
      this.elements = deepClone(LAYOUT_PRESETS.CLASSIC.elements);
      this.editing = false;
      this.selectedId = null;
      this.bothAnalogsMode = false;
      this.snapEnabled = true;
      this.showGrid = true;
      this.ungrouped = {}; // { GROUP_ACTIONS: bool, GROUP_SHOULDERS_L: bool, ... }
      this.memberOffsets = {}; // optional offsets when ungrouped

      this.globalBtnScale = 1.0;
      this.globalAnalogScale = 1.0;
      this.globalOpacity = 0.95;

      this.dragState = null;
      this.resizeState = null;
      this.onSelect = null;
      this.onGuideUpdate = null;
    }

    getSerialized() {
      return {
        presetId: this.presetId,
        elements: deepClone(this.elements),
        ungrouped: deepClone(this.ungrouped),
        memberOffsets: deepClone(this.memberOffsets)
      };
    }

    loadSerialized(data) {
      if (!data || !data.elements) return;
      this.presetId = data.presetId || 'CUSTOM';
      Object.keys(LAYOUT_PRESETS.CLASSIC.elements).forEach((id) => {
        const base = LAYOUT_PRESETS.CLASSIC.elements[id];
        const saved = data.elements[id];
        this.elements[id] = Object.assign({}, base, saved || {});
      });
      if (data.ungrouped) this.ungrouped = deepClone(data.ungrouped);
      if (data.memberOffsets) this.memberOffsets = deepClone(data.memberOffsets);
      this.applyAll(false);
    }

    setGlobalMultipliers(btnScale, analogScale, opacity) {
      this.globalBtnScale = btnScale;
      this.globalAnalogScale = analogScale;
      this.globalOpacity = opacity;
      this.applyAll(false);
    }

    setSnapEnabled(flag) {
      this.snapEnabled = Boolean(flag);
    }

    setShowGrid(flag) {
      this.showGrid = Boolean(flag);
      document.body.classList.toggle('qc-hide-grid', !this.showGrid);
    }

    setBothAnalogsMode(flag) {
      this.bothAnalogsMode = Boolean(flag);
      this.updateBothAnalogsBox();
      if (flag) {
        this.selectElement('BOTH_ANALOGS');
      } else if (this.selectedId === 'BOTH_ANALOGS') {
        this.selectElement('ANALOG_L');
      }
    }

    toggleUngroup(groupId) {
      const next = !this.ungrouped[groupId];
      this.ungrouped[groupId] = next;
      if (!next) {
        // Regroup clears temporary member offsets to restore perfect symmetry
        delete this.memberOffsets[groupId];
      }
      this.applyAll(true);
      this.onChange(this.getSerialized());
      if (this.onSelect) this.onSelect(this.selectedId, this.getInspectorConfig(this.selectedId));
      return next;
    }

    getInspectorConfig(id) {
      if (id === 'BOTH_ANALOGS') {
        return {
          label: 'Both Analogs (Group)',
          kind: 'both_analogs',
          x: Math.round(((this.elements.ANALOG_L.x + this.elements.ANALOG_R.x) / 2) * 10) / 10,
          y: Math.round(((this.elements.ANALOG_L.y + this.elements.ANALOG_R.y) / 2) * 10) / 10,
          scale: this.elements.ANALOG_L.scale,
          opacity: this.elements.ANALOG_L.opacity,
          visible: this.elements.ANALOG_L.visible && this.elements.ANALOG_R.visible
        };
      }
      return id ? this.elements[id] : null;
    }

    applyPreset(presetId, animate) {
      if (presetId === 'CUSTOM') {
        this.presetId = 'CUSTOM';
        this.onChange(this.getSerialized());
        return;
      }
      const preset = LAYOUT_PRESETS[presetId];
      if (!preset) return;
      this.presetId = presetId;
      // Preserve existing size/spacing/opacity tuning while moving coordinates to preset
      Object.keys(preset.elements).forEach((id) => {
        const cur = this.elements[id] || {};
        const p = preset.elements[id];
        this.elements[id] = Object.assign({}, p, {
          scale: cur.scale !== undefined ? cur.scale : p.scale,
          opacity: cur.opacity !== undefined ? cur.opacity : p.opacity,
          visible: cur.visible !== undefined ? cur.visible : p.visible,
          spacing: cur.spacing !== undefined ? cur.spacing : p.spacing,
          rotation: cur.rotation !== undefined ? cur.rotation : p.rotation,
          sensitivity: cur.sensitivity !== undefined ? cur.sensitivity : p.sensitivity,
          deadzone: cur.deadzone !== undefined ? cur.deadzone : p.deadzone,
          inputMode: cur.inputMode !== undefined ? cur.inputMode : p.inputMode,
          role: cur.role !== undefined ? cur.role : p.role
        });
      });
      this.memberOffsets = {};
      this.ungrouped = {};
      this.applyAll(animate !== false);
      this.onChange(this.getSerialized());
    }

    resetCurrentLayout() {
      const target = this.presetId === 'CUSTOM' ? 'CLASSIC' : this.presetId;
      const preset = LAYOUT_PRESETS[target];
      if (!preset) return;
      this.presetId = target;
      this.elements = deepClone(preset.elements);
      this.ungrouped = {};
      this.memberOffsets = {};
      this.applyAll(true);
      this.onChange(this.getSerialized());
    }

    restoreDefault() {
      this.presetId = 'CLASSIC';
      this.elements = deepClone(LAYOUT_PRESETS.CLASSIC.elements);
      this.ungrouped = {};
      this.memberOffsets = {};
      this.bothAnalogsMode = false;
      this.applyAll(true);
      this.onChange(this.getSerialized());
    }

    getElementRectInStage(id, xPct, yPct, scaleOverride) {
      const node = this.stage.querySelector(`[data-el-id="${id}"]`);
      const stageRect = this.stage.getBoundingClientRect();
      if (!node || !stageRect.width || !stageRect.height) {
        return { cx: 0, cy: 0, hw: 34, hh: 34 };
      }
      const w = node.offsetWidth || 68;
      const h = node.offsetHeight || 68;
      const isAnalog = id === 'ANALOG_L' || id === 'ANALOG_R';
      const gScale = isAnalog ? this.globalAnalogScale : this.globalBtnScale;
      const s = (scaleOverride !== undefined ? scaleOverride : (this.elements[id].scale || 1)) * gScale;
      return {
        cx: (xPct / 100) * stageRect.width,
        cy: (yPct / 100) * stageRect.height,
        hw: (w * s) / 2,
        hh: (h * s) / 2
      };
    }

    clampPosition(id, xPct, yPct) {
      const stageRect = this.stage.getBoundingClientRect();
      const topSafePx = 48;
      const padPx = 10;
      const r = this.getElementRectInStage(id, xPct, yPct);
      if (!stageRect.width || !stageRect.height) return { x: xPct, y: yPct };

      const minX = ((r.hw + padPx) / stageRect.width) * 100;
      const maxX = 100 - minX;
      const minY = ((r.hh + topSafePx) / stageRect.height) * 100;
      const maxY = 100 - ((r.hh + padPx) / stageRect.height) * 100;

      const cx = Math.max(minX, Math.min(maxX, xPct));
      const cy = Math.max(minY, Math.min(maxY, yPct));
      return {
        x: Math.round(cx * 10) / 10,
        y: Math.round(cy * 10) / 10
      };
    }

    computeSnap(id, xPct, yPct) {
      if (!this.snapEnabled) {
        return { x: xPct, y: yPct, guideX: null, guideY: null };
      }
      const thresh = 1.6;
      let sx = xPct;
      let sy = yPct;
      let guideX = null;
      let guideY = null;

      // Center alignment guides
      if (Math.abs(xPct - 50) <= thresh) { sx = 50; guideX = 50; }
      if (Math.abs(yPct - 50) <= thresh) { sy = 50; guideY = 50; }

      // Sibling alignment guides
      const keys = Object.keys(this.elements);
      for (let i = 0; i < keys.length; i++) {
        const otherId = keys[i];
        if (otherId === id) continue;
        if (this.bothAnalogsMode && (otherId === 'ANALOG_L' || otherId === 'ANALOG_R')) continue;
        const o = this.elements[otherId];
        if (o.visible === false) continue;
        if (guideX === null && Math.abs(xPct - o.x) <= thresh) {
          sx = o.x; guideX = o.x;
        }
        if (guideY === null && Math.abs(yPct - o.y) <= thresh) {
          sy = o.y; guideY = o.y;
        }
      }

      return { x: sx, y: sy, guideX, guideY };
    }

    applyAll(animate) {
      const hasGsap = animate && typeof global.gsap !== 'undefined';
      Object.keys(this.elements).forEach((id) => {
        const cfg = this.elements[id];
        const node = this.stage.querySelector(`[data-el-id="${id}"]`);
        if (!node) return;

        const isAnalog = id === 'ANALOG_L' || id === 'ANALOG_R';
        const effectiveScale = Math.max(0.55, Math.min(1.6, (cfg.scale || 1) * (isAnalog ? this.globalAnalogScale : this.globalBtnScale)));
        const effectiveOpacity = Math.max(0.15, Math.min(1, (cfg.opacity !== undefined ? cfg.opacity : 1) * this.globalOpacity));

        node.classList.toggle('is-hidden', cfg.visible === false);
        node.classList.toggle('is-ungrouped', Boolean(this.ungrouped[id]));
        node.style.setProperty('--el-scale', effectiveScale.toFixed(3));
        node.style.setProperty('--el-opacity', effectiveOpacity.toFixed(3));

        // Group-specific CSS custom properties
        if (id === 'GROUP_ACTIONS') {
          node.style.setProperty('--action-spacing', (cfg.spacing !== undefined ? cfg.spacing : 1.0).toFixed(2));
          node.style.setProperty('--action-rot', (cfg.rotation || 0) + 'deg');
        } else if (id === 'GROUP_DPAD') {
          node.style.setProperty('--dpad-gap', (cfg.spacing !== undefined ? cfg.spacing : 6) + 'px');
        } else if (id === 'GROUP_SHOULDERS_L' || id === 'GROUP_SHOULDERS_R') {
          node.style.setProperty('--shoulder-gap', (cfg.spacing !== undefined ? cfg.spacing : 10) + 'px');
        }

        // Apply temporary ungrouped member offsets if any
        const offsets = this.memberOffsets[id] || {};
        node.querySelectorAll('[data-member-id]').forEach((mEl) => {
          const mid = mEl.dataset.memberId;
          const off = offsets[mid] || { dx: 0, dy: 0 };
          if (id === 'GROUP_ACTIONS') {
            mEl.style.setProperty('--mdx', off.dx + 'px');
            mEl.style.setProperty('--mdy', off.dy + 'px');
          } else {
            mEl.style.transform = (off.dx || off.dy) ? `translate(${off.dx}px, ${off.dy}px)` : '';
          }
        });

        const clamped = this.clampPosition(id, cfg.x, cfg.y);
        if (hasGsap) {
          global.gsap.to(node, {
            left: clamped.x + '%',
            top: clamped.y + '%',
            duration: 0.34,
            ease: 'power3.out',
            overwrite: 'auto',
            onUpdate: () => {
              if (this.bothAnalogsMode && isAnalog) this.updateBothAnalogsBox();
            }
          });
        } else {
          node.style.left = clamped.x + '%';
          node.style.top = clamped.y + '%';
        }
      });

      this.updateBothAnalogsBox();
    }

    updateBothAnalogsBox() {
      const box = document.getElementById('qc-both-analogs-box');
      if (!box) return;
      if (!this.editing || !this.bothAnalogsMode) {
        box.classList.remove('is-active');
        return;
      }
      const nL = this.stage.querySelector('[data-el-id="ANALOG_L"]');
      const nR = this.stage.querySelector('[data-el-id="ANALOG_R"]');
      if (!nL || !nR) return;
      const rL = nL.getBoundingClientRect();
      const rR = nR.getBoundingClientRect();
      const pad = 10;
      const left = Math.min(rL.left, rR.left) - pad;
      const top = Math.min(rL.top, rR.top) - pad;
      const right = Math.max(rL.right, rR.right) + pad;
      const bottom = Math.max(rL.bottom, rR.bottom) + pad;

      box.style.left = left + 'px';
      box.style.top = top + 'px';
      box.style.width = Math.max(20, right - left) + 'px';
      box.style.height = Math.max(20, bottom - top) + 'px';
      box.classList.add('is-active');
    }

    setEditing(isEditing) {
      this.editing = isEditing;
      document.body.classList.toggle('qc-editing', isEditing);
      if (!isEditing) {
        this.bothAnalogsMode = false;
        this.selectElement(null);
        this.updateBothAnalogsBox();
        if (this.onGuideUpdate) this.onGuideUpdate(null, null);
      } else {
        this.applyAll(false);
      }
    }

    selectElement(id) {
      this.selectedId = id;
      this.stage.querySelectorAll('.qc-el').forEach((n) => {
        const match = n.dataset.elId === id ||
          (id === 'BOTH_ANALOGS' && (n.dataset.elId === 'ANALOG_L' || n.dataset.elId === 'ANALOG_R'));
        n.classList.toggle('is-selected', match);
      });
      this.updateBothAnalogsBox();
      if (this.onSelect) this.onSelect(id, this.getInspectorConfig(id));
    }

    updateElement(id, partial) {
      if (id === 'BOTH_ANALOGS') {
        const targets = ['ANALOG_L', 'ANALOG_R'];
        if (partial.scale !== undefined) {
          targets.forEach((t) => { this.elements[t].scale = partial.scale; });
        }
        if (partial.opacity !== undefined) {
          targets.forEach((t) => { this.elements[t].opacity = partial.opacity; });
        }
        if (partial.visible !== undefined) {
          targets.forEach((t) => { this.elements[t].visible = partial.visible; });
        }
        if (partial.x !== undefined || partial.y !== undefined) {
          const curCx = (this.elements.ANALOG_L.x + this.elements.ANALOG_R.x) / 2;
          const curCy = (this.elements.ANALOG_L.y + this.elements.ANALOG_R.y) / 2;
          const dx = partial.x !== undefined ? partial.x - curCx : 0;
          const dy = partial.y !== undefined ? partial.y - curCy : 0;
          const nextL = this.clampPosition('ANALOG_L', this.elements.ANALOG_L.x + dx, this.elements.ANALOG_L.y + dy);
          const nextR = this.clampPosition('ANALOG_R', this.elements.ANALOG_R.x + dx, this.elements.ANALOG_R.y + dy);
          this.elements.ANALOG_L.x = nextL.x;
          this.elements.ANALOG_L.y = nextL.y;
          this.elements.ANALOG_R.x = nextR.x;
          this.elements.ANALOG_R.y = nextR.y;
        }
      } else if (this.elements[id]) {
        Object.assign(this.elements[id], partial);
        if (partial.x !== undefined || partial.y !== undefined) {
          const cl = this.clampPosition(id, this.elements[id].x, this.elements[id].y);
          this.elements[id].x = cl.x;
          this.elements[id].y = cl.y;
        }
      }
      this.presetId = 'CUSTOM';
      this.applyAll(false);
      this.onChange(this.getSerialized());
    }

    bindDragHandlers() {
      const self = this;

      this.stage.querySelectorAll('.qc-el').forEach((node) => {
        // Resize handle inside element
        const rHandle = node.querySelector('[data-resize-handle]');
        if (rHandle) {
          rHandle.addEventListener('pointerdown', (e) => {
            if (!self.editing) return;
            e.preventDefault();
            e.stopPropagation();
            const id = node.dataset.elId;
            self.selectElement(self.bothAnalogsMode && (id === 'ANALOG_L' || id === 'ANALOG_R') ? 'BOTH_ANALOGS' : id);

            self.resizeState = {
              id,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              origScale: self.elements[id].scale || 1
            };
            try { rHandle.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
          });

          rHandle.addEventListener('pointermove', (e) => {
            const rs = self.resizeState;
            if (!rs || rs.pointerId !== e.pointerId) return;
            e.preventDefault();
            const delta = ((e.clientX - rs.startX) + (e.clientY - rs.startY)) / 180;
            const nextScale = Math.round(Math.max(0.6, Math.min(1.5, rs.origScale + delta)) * 100) / 100;
            if (self.bothAnalogsMode && (rs.id === 'ANALOG_L' || rs.id === 'ANALOG_R')) {
              self.elements.ANALOG_L.scale = nextScale;
              self.elements.ANALOG_R.scale = nextScale;
            } else {
              self.elements[rs.id].scale = nextScale;
            }
            self.presetId = 'CUSTOM';
            self.applyAll(false);
            if (self.onSelect) self.onSelect(self.selectedId, self.getInspectorConfig(self.selectedId));
          });

          const endResize = (e) => {
            if (!self.resizeState || self.resizeState.pointerId !== e.pointerId) return;
            try { rHandle.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
            self.resizeState = null;
            self.onChange(self.getSerialized());
          };
          rHandle.addEventListener('pointerup', endResize);
          rHandle.addEventListener('pointercancel', endResize);
        }

        // Main drag / member drag when ungrouped
        node.addEventListener('pointerdown', (e) => {
          if (!self.editing) return;
          if (e.target.closest('[data-resize-handle]')) return;
          e.preventDefault();
          e.stopPropagation();

          const id = node.dataset.elId;
          const isAnalog = id === 'ANALOG_L' || id === 'ANALOG_R';
          const isPaired = self.bothAnalogsMode && isAnalog;
          self.selectElement(isPaired ? 'BOTH_ANALOGS' : id);

          const memberEl = self.ungrouped[id] ? e.target.closest('[data-member-id]') : null;
          const stageRect = self.stage.getBoundingClientRect();

          if (memberEl) {
            const mid = memberEl.dataset.memberId;
            if (!self.memberOffsets[id]) self.memberOffsets[id] = {};
            const curOff = self.memberOffsets[id][mid] || { dx: 0, dy: 0 };
            self.dragState = {
              mode: 'member',
              id,
              mid,
              node,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              origDx: curOff.dx,
              origDy: curOff.dy
            };
          } else {
            self.dragState = {
              mode: isPaired ? 'both_analogs' : 'element',
              id,
              node,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              origX: self.elements[id].x,
              origY: self.elements[id].y,
              origLX: self.elements.ANALOG_L.x,
              origLY: self.elements.ANALOG_L.y,
              origRX: self.elements.ANALOG_R.x,
              origRY: self.elements.ANALOG_R.y,
              stageW: stageRect.width,
              stageH: stageRect.height
            };
          }

          node.classList.add('is-dragging');
          try { node.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        });

        node.addEventListener('pointermove', (e) => {
          const d = self.dragState;
          if (!d || d.pointerId !== e.pointerId || d.node !== node) return;
          e.preventDefault();

          if (d.mode === 'member') {
            const scale = self.elements[d.id].scale || 1;
            const dx = d.origDx + (e.clientX - d.startX) / scale;
            const dy = d.origDy + (e.clientY - d.startY) / scale;
            self.memberOffsets[d.id][d.mid] = {
              dx: Math.round(Math.max(-80, Math.min(80, dx))),
              dy: Math.round(Math.max(-80, Math.min(80, dy)))
            };
            self.applyAll(false);
            return;
          }

          const dxPct = ((e.clientX - d.startX) / d.stageW) * 100;
          const dyPct = ((e.clientY - d.startY) / d.stageH) * 100;

          if (d.mode === 'both_analogs') {
            const rawL = { x: d.origLX + dxPct, y: d.origLY + dyPct };
            const rawR = { x: d.origRX + dxPct, y: d.origRY + dyPct };
            const clL = self.clampPosition('ANALOG_L', rawL.x, rawL.y);
            const clR = self.clampPosition('ANALOG_R', rawR.x, rawR.y);
            // Apply common constrained delta so relative offset never drifts
            const appliedDx = Math.abs(clL.x - d.origLX) < Math.abs(clR.x - d.origRX) ? (clL.x - d.origLX) : (clR.x - d.origRX);
            const appliedDy = Math.abs(clL.y - d.origLY) < Math.abs(clR.y - d.origRY) ? (clL.y - d.origLY) : (clR.y - d.origRY);

            self.elements.ANALOG_L.x = Math.round((d.origLX + appliedDx) * 10) / 10;
            self.elements.ANALOG_L.y = Math.round((d.origLY + appliedDy) * 10) / 10;
            self.elements.ANALOG_R.x = Math.round((d.origRX + appliedDx) * 10) / 10;
            self.elements.ANALOG_R.y = Math.round((d.origRY + appliedDy) * 10) / 10;
            self.applyAll(false);
            if (self.onSelect) self.onSelect('BOTH_ANALOGS', self.getInspectorConfig('BOTH_ANALOGS'));
            return;
          }

          const snapped = self.computeSnap(d.id, d.origX + dxPct, d.origY + dyPct);
          const clamped = self.clampPosition(d.id, snapped.x, snapped.y);
          self.elements[d.id].x = clamped.x;
          self.elements[d.id].y = clamped.y;

          d.node.style.left = clamped.x + '%';
          d.node.style.top = clamped.y + '%';

          if (self.onGuideUpdate) self.onGuideUpdate(snapped.guideX, snapped.guideY);
          if (self.onSelect) self.onSelect(d.id, self.getInspectorConfig(d.id));
        });

        const endDrag = (e) => {
          const d = self.dragState;
          if (!d || d.pointerId !== e.pointerId || d.node !== node) return;
          d.node.classList.remove('is-dragging');
          try { node.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
          self.dragState = null;
          self.presetId = 'CUSTOM';
          if (self.onGuideUpdate) self.onGuideUpdate(null, null);
          self.onChange(self.getSerialized());
        };

        node.addEventListener('pointerup', endDrag);
        node.addEventListener('pointercancel', endDrag);
        node.addEventListener('lostpointercapture', endDrag);
      });
    }
  }

  global.QuarterLayout = {
    LAYOUT_PRESETS,
    QuarterLayoutManager
  };
})(window);
