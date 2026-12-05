// ============================================================================
// touchControls.js — Responsive Mobile & Tablet Multi-Touch Controller
// Virtual analog thumbstick, quick Glider/Interact action pills, two-finger
// pinch-to-zoom, and two-finger drag camera orbit (auto-shown on touch input).
// ============================================================================

export class TouchControls {
  constructor({ wrap, onGlider, onInteract, onZoomDelta, onOrbitDelta }) {
    this.wrap = wrap;
    this.onGlider = onGlider;
    this.onInteract = onInteract;
    this.onZoomDelta = onZoomDelta;
    this.onOrbitDelta = onOrbitDelta;

    this.moveX = 0;
    this.moveZ = 0;
    this.stickPointerId = null;
    this.stickOrigin = { x: 0, y: 0 };

    this.activeTouches = new Map();
    this.prevPinchDist = null;
    this.prevMidX = null;

    this.elRoot = document.getElementById('touch-ui');
    this.elZone = document.getElementById('touch-stick-zone');
    this.elKnob = document.getElementById('touch-stick-knob');
    this.btnJump = document.getElementById('touch-btn-glide');
    this.btnAct = document.getElementById('touch-btn-act');

    this._bind();
  }

  _revealTouchUI() {
    if (this.elRoot && !this.elRoot.classList.contains('visible')) {
      this.elRoot.classList.add('visible');
    }
  }

  _bind() {
    if (!this.elRoot) return;

    // Auto-show on coarse pointer / touch-capable narrow viewports
    if (window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 1024) {
      this._revealTouchUI();
    }

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this._revealTouchUI();
    }, { passive: true });

    // Virtual Thumbstick
    this.elZone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this._revealTouchUI();
      this.stickPointerId = e.pointerId;
      const rect = this.elZone.getBoundingClientRect();
      this.stickOrigin = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      try { this.elZone.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      this._updateStick(e.clientX, e.clientY);
    });

    this.elZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      e.stopPropagation();
      this._updateStick(e.clientX, e.clientY);
    });

    const endStick = (e) => {
      if (e.pointerId !== this.stickPointerId) return;
      this.stickPointerId = null;
      this.moveX = 0;
      this.moveZ = 0;
      if (this.elKnob) this.elKnob.style.transform = 'translate(0px, 0px)';
    };
    this.elZone.addEventListener('pointerup', endStick);
    this.elZone.addEventListener('pointercancel', endStick);

    // Quick Action Buttons
    this.btnJump?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (this.onGlider) this.onGlider();
    });
    this.btnAct?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (this.onInteract) this.onInteract();
    });

    // Two-finger Pinch-to-Zoom + Two-finger Orbit on main WebGL canvas
    this.wrap.addEventListener('touchstart', (e) => {
      this._revealTouchUI();
      for (const t of e.changedTouches) {
        this.activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      if (this.activeTouches.size === 2) {
        const pts = [...this.activeTouches.values()];
        this.prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.prevMidX = (pts[0].x + pts[1].x) * 0.5;
      }
    }, { passive: true });

    this.wrap.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (this.activeTouches.has(t.identifier)) {
          this.activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
      }
      if (this.activeTouches.size === 2) {
        e.preventDefault();
        const pts = [...this.activeTouches.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        if (this.prevPinchDist != null && this.onZoomDelta) {
          this.onZoomDelta((this.prevPinchDist - dist) * 0.0028);
        }
        if (this.prevMidX != null && this.onOrbitDelta) {
          this.onOrbitDelta((midX - this.prevMidX) * 0.005);
        }
        this.prevPinchDist = dist;
        this.prevMidX = midX;
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        this.activeTouches.delete(t.identifier);
      }
      if (this.activeTouches.size < 2) {
        this.prevPinchDist = null;
        this.prevMidX = null;
      }
    };
    this.wrap.addEventListener('touchend', endTouch, { passive: true });
    this.wrap.addEventListener('touchcancel', endTouch, { passive: true });
  }

  _updateStick(cx, cy) {
    const maxR = 38;
    let dx = cx - this.stickOrigin.x;
    let dy = cy - this.stickOrigin.y;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    this.moveX = Math.abs(dx) > 5 ? dx / maxR : 0;
    this.moveZ = Math.abs(dy) > 5 ? dy / maxR : 0;
    if (this.elKnob) {
      this.elKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
  }
}
