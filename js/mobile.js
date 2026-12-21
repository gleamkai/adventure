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
      this._bindFullscreenEvents();
      this.applyVisibility();
    }

    isFullscreen() {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement ||
        window.navigator.standalone === true ||
        (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches)
      );
    }

    _supportsFullscreenAPI() {
      const el = document.documentElement;
      return !!(
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen
      );
    }

    enterFullscreen(silent = false) {
      if (this.isFullscreen()) {
        this._syncFullscreenUI();
        return;
      }
      const el = document.documentElement;
      const req =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;

      if (!req) {
        // Fallback for iOS Safari tabs where Fullscreen API is unavailable
        try { window.scrollTo(0, 1); } catch (e) {}
        if (!silent && ADV.ui) {
          ADV.ui.toast('📱 아이폰 Safari는 하단 공유(⬆️) → "홈 화면에 추가"로 실행하면 주소창 없는 완전 전체화면이 됩니다!');
        }
        return;
      }

      try {
        let p;
        if (el.requestFullscreen) {
          try {
            p = el.requestFullscreen({ navigationUI: 'hide' });
          } catch (e) {
            p = el.requestFullscreen();
          }
        } else {
          p = req.call(el);
        }
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this._syncFullscreenUI();
            if (!silent && ADV.ui) ADV.ui.toast('⛶ 전체 화면 모드로 전환했습니다!');
          }).catch(() => {
            try { window.scrollTo(0, 1); } catch (e) {}
            if (!silent && ADV.ui) {
              ADV.ui.toast('📱 브라우저에서 전체 화면이 제한되었습니다. 주소창 메뉴 → "홈 화면에 추가"를 이용해 보세요!');
            }
          });
        } else {
          this._syncFullscreenUI();
        }
      } catch (err) {
        if (!silent && ADV.ui) {
          ADV.ui.toast('📱 이 브라우저에서는 홈 화면에 추가하여 전체 화면으로 실행할 수 있습니다.');
        }
      }
    }

    exitFullscreen() {
      const exitFn =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (exitFn) {
        try {
          const p = exitFn.call(document);
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) {}
      }
    }

    toggleFullscreen() {
      if (
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      ) {
        this.exitFullscreen();
        if (ADV.ui) ADV.ui.toast('🗗 전체 화면 모드를 해제했습니다.');
      } else {
        this.enterFullscreen(false);
      }
    }

    _bindFullscreenEvents() {
      const onChange = () => {
        this._syncFullscreenUI();
        if (this.game && typeof this.game.onViewportResize === 'function') {
          setTimeout(() => this.game.onViewportResize(), 80);
        }
      };
      document.addEventListener('fullscreenchange', onChange);
      document.addEventListener('webkitfullscreenchange', onChange);
      document.addEventListener('mozfullscreenchange', onChange);
      document.addEventListener('MSFullscreenChange', onChange);
      this._syncFullscreenUI();
    }

    _syncFullscreenUI() {
      const fs = this.isFullscreen();
      const topBtn = document.getElementById('mbtn-fullscreen');
      if (topBtn) {
        topBtn.textContent = fs ? '🗗 창' : '⛶ 전체';
        topBtn.classList.toggle('active-fs', fs);
      }
      const startBtn = document.getElementById('btn-start-fullscreen');
      if (startBtn) {
        startBtn.textContent = fs ? '🗗 전체화면 해제' : '⛶ 전체화면';
      }
      const pauseBtn = document.getElementById('btn-toggle-fullscreen');
      if (pauseBtn) {
        pauseBtn.textContent = fs ? '🗗 전체 화면 해제' : '⛶ 전체 화면 켜기';
      }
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
      bindTap('mbtn-fullscreen', () => this.toggleFullscreen());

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
