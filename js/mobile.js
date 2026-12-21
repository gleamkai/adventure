(function () {
  window.ADV = window.ADV || {};

  class MobileController {
    constructor(game) {
      this.game = game;
      this.isTouchDevice =
        ('ontouchstart' in window) ||
        (navigator.maxTouchPoints > 0) ||
        window.matchMedia('(pointer: coarse)').matches;

      this.enabled = this.isTouchDevice;

      // Multi-touch tracking IDs so move + look + shoot work simultaneously!
      this.joyTouchId = null;
      this.lookTouchId = null;
      this.lookStart = { x: 0, y: 0, time: 0 };
      this.lookLast = { x: 0, y: 0 };
      this.lookMoved = false;

      this._bindUI();
      this.applyVisibility();
    }

    setEnabled(val) {
      this.enabled = !!val;
      this.applyVisibility();
    }

    toggle() {
      this.setEnabled(!this.enabled);
      ADV.ui.toast(this.enabled ? '📱 모바일 터치 조작을 켰습니다!' : '🖥️ PC 키보드·마우스 모드로 전환했습니다!');
    }

    applyVisibility() {
      document.body.classList.toggle('mobile-mode', this.enabled);
      const showNow = this.enabled && this.game.started && !this.game.ui.activeModal;
      document.getElementById('mobile-controls').classList.toggle('hidden', !showNow);
      document.getElementById('mobile-top-bar').classList.toggle('hidden', !(this.enabled && this.game.started));
    }

    _bindUI() {
      // 1. Virtual Analog Joystick (Left Thumb)
      const joy = document.getElementById('touch-joystick');
      const knob = document.getElementById('touch-joy-knob');
      const maxR = 42;

      const updateJoy = (touch) => {
        const rect = joy.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const nx = dx / maxR;
        const ny = -dy / maxR; // up = +forward
        const mag = Math.min(1, dist / maxR);
        this.game.player.touchMoveR = nx;
        this.game.player.touchMoveF = ny;
        this.game.player.touchSprint = mag > 0.84;
      };

      const resetJoy = () => {
        this.joyTouchId = null;
        knob.style.transform = 'translate(0px, 0px)';
        this.game.player.touchMoveR = 0;
        this.game.player.touchMoveF = 0;
        this.game.player.touchSprint = false;
      };

      joy.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (this.joyTouchId !== null) return;
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        updateJoy(t);
      }, { passive: false });

      joy.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) {
            updateJoy(t);
            break;
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) {
            resetJoy();
            break;
          }
        }
      };
      joy.addEventListener('touchend', endJoy);
      joy.addEventListener('touchcancel', endJoy);

      // 2. Touch-Drag 1st-Person Look Zone (Right / Open Screen)
      const lookZone = document.getElementById('touch-look-zone');

      lookZone.addEventListener('touchstart', (e) => {
        if (!this.game.started || this.game.ui.activeModal) return;
        e.preventDefault();
        if (this.lookTouchId !== null) return;
        const t = e.changedTouches[0];
        this.lookTouchId = t.identifier;
        this.lookStart = { x: t.clientX, y: t.clientY, time: performance.now() };
        this.lookLast = { x: t.clientX, y: t.clientY };
        this.lookMoved = false;
      }, { passive: false });

      lookZone.addEventListener('touchmove', (e) => {
        if (this.lookTouchId === null) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lookLast.x;
            const dy = t.clientY - this.lookLast.y;
            this.lookLast = { x: t.clientX, y: t.clientY };

            if (Math.hypot(t.clientX - this.lookStart.x, t.clientY - this.lookStart.y) > 10) {
              this.lookMoved = true;
            }

            const p = this.game.player;
            const fovRatio = p.camera.fov / p.baseFov;
            const sens = p.isAiming ? Math.max(0.0012, 0.0046 * fovRatio) : 0.0048;
            p.yaw -= dx * sens;
            p.pitch -= dy * sens;
            p.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, p.pitch));
            break;
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            this.lookTouchId = null;
            // Crisp quick tap on screen acts as primary attack/gather/place!
            if (!this.lookMoved && (performance.now() - this.lookStart.time) < 240) {
              this.game._handlePrimaryAction();
            }
            break;
          }
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);

      // 3. Action Buttons (Attack/Use, Jump/Swim, Shield/Scope/Block, Interact, Rotate, Dismantle)
      const bindHold = (id, onDown, onUp) => {
        const el = document.getElementById(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); onDown(); }, { passive: false });
        el.addEventListener('touchend', (e) => { e.preventDefault(); if (onUp) onUp(); }, { passive: false });
        el.addEventListener('touchcancel', () => { if (onUp) onUp(); });
        el.addEventListener('mousedown', (e) => { e.stopPropagation(); onDown(); });
        el.addEventListener('mouseup', () => { if (onUp) onUp(); });
      };

      bindHold('mbtn-attack',
        () => {
          this.game.mouseLeftDown = true;
          this.game._handlePrimaryAction();
        },
        () => {
          this.game.mouseLeftDown = false;
        }
      );

      bindHold('mbtn-jump',
        () => { this.game.player.touchJump = true; },
        () => { this.game.player.touchJump = false; }
      );

      bindHold('mbtn-alt',
        () => {
          const heldId = this.game.getSelectedItemId();
          const heldItem = heldId ? ADV.ITEMS[heldId] : null;
          if (heldItem && heldItem.toolType === 'gun') {
            this.game.player.isAiming = !this.game.player.isAiming;
          } else if (heldItem && heldItem.placeableBlock) {
            this.game._placeHeldObject(heldId, heldItem);
          } else if (this.game.hasActiveShield()) {
            this.game.player.isBlocking = true;
          } else {
            this.game._handleInteract();
          }
        },
        () => {
          this.game.player.isBlocking = false;
        }
      );

      const bindTap = (id, fn) => {
        const el = document.getElementById(id);
        el.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      };

      bindTap('mbtn-interact', () => this.game._handleInteract());
      bindTap('mbtn-rotate', () => this.game.buildingSystem.rotate());
      bindTap('mbtn-dismantle', () => this.game._dismantleFrontBuilding());
      bindTap('mbtn-craft', () => this.game.ui.openModal('craft-modal'));
      bindTap('mbtn-maker', () => this.game.ui.openModal('maker-modal'));
      bindTap('mbtn-char', () => this.game.ui.openModal('char-modal'));
      bindTap('mbtn-cam', () => this.game.player.toggleCameraMode());
      bindTap('mbtn-multi', () => this.game.ui.openModal('multi-modal'));
      bindTap('mbtn-pause', () => this.game.ui.openModal('pause-menu'));
      bindTap('mbtn-quest-toggle', () => {
        document.getElementById('quest-box').classList.toggle('mobile-open');
      });

      // Tapping minimap canvas on phone also opens Full Island Map!
      document.getElementById('minimap-canvas').addEventListener('click', () => {
        if (this.enabled) this.game.ui.openModal('map-modal');
      });
    }

    updateButtonLabels() {
      if (!this.enabled) return;
      const heldId = this.game.getSelectedItemId();
      const heldItem = heldId ? ADV.ITEMS[heldId] : null;

      const altBtn = document.getElementById('mbtn-alt');
      const atkBtn = document.getElementById('mbtn-attack');
      const rotBtn = document.getElementById('mbtn-rotate');
      const disBtn = document.getElementById('mbtn-dismantle');

      const isBuild = heldItem && (heldItem.category === 'building' || !!heldItem.placeableBlock);
      rotBtn.classList.toggle('hidden', !isBuild);
      disBtn.classList.toggle('hidden', !isBuild);

      if (heldItem && heldItem.toolType === 'gun') {
        altBtn.textContent = this.game.player.isAiming ? '🔍 해제' : '🔍 조준';
        altBtn.classList.toggle('active-toggle', this.game.player.isAiming);
        atkBtn.textContent = '🔥';
      } else if (heldItem && heldItem.placeableBlock) {
        altBtn.textContent = '🧱 쌓기';
        altBtn.classList.remove('active-toggle');
        atkBtn.textContent = '🧱';
      } else if (heldItem && heldItem.category === 'building') {
        altBtn.textContent = '🛡️ 방어';
        altBtn.classList.remove('active-toggle');
        atkBtn.textContent = '🏗️';
      } else if (heldItem && heldItem.category === 'food') {
        altBtn.textContent = '🛡️ 방어';
        altBtn.classList.remove('active-toggle');
        atkBtn.textContent = '🍖';
      } else if (heldId === 'fishing_rod') {
        altBtn.textContent = '🛡️ 방어';
        altBtn.classList.remove('active-toggle');
        atkBtn.textContent = '🎣';
      } else {
        altBtn.textContent = '🛡️ 방어';
        altBtn.classList.remove('active-toggle');
        atkBtn.textContent = '⚔️';
      }
    }
  }

  ADV.MobileController = MobileController;
})();
