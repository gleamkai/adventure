(function () {
  window.ADV = window.ADV || {};

  const SAVE_KEY = 'adventure_island_3d_save_v1';

  class UIManager {
    constructor(game) {
      this.game = game;
      this.invFilter = 'all';
      this.invSort = 'category'; // 'category' | 'name' | 'qty'
      this.craftFilter = 'all';
      this.craftMode = 'bench'; // 'bench' | 'recipes'
      this.benchItems = {}; // { wood: 3, stone: 3 }
      this.activeModal = null;
      this.zoneBannerTimer = null;
      this._bindButtons();
    }

    _bindButtons() {
      // Close buttons on modals
      document.querySelectorAll('[data-close]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.closeModals();
        });
      });

      // Minimap open full map
      document.getElementById('btn-open-map').addEventListener('click', () => {
        this.openModal('map-modal');
      });

      // Pause menu buttons
      document.getElementById('btn-resume').addEventListener('click', () => {
        this.closeModals();
        this.game.player.requestLock();
      });
      document.getElementById('btn-open-craft-pause').addEventListener('click', () => {
        this.openModal('craft-modal');
      });
      document.getElementById('btn-open-maker-pause').addEventListener('click', () => {
        this.openModal('maker-modal');
      });
      document.getElementById('btn-open-char-pause').addEventListener('click', () => {
        this.openModal('char-modal');
      });
      document.getElementById('btn-open-multi-pause').addEventListener('click', () => {
        this.openModal('multi-modal');
      });
      document.getElementById('btn-open-map-pause').addEventListener('click', () => {
        this.openModal('map-modal');
      });

      // Craft mode switcher (Hands-On Bench vs Recipe List vs 3D Maker)
      document.getElementById('tab-bench-mode').addEventListener('click', () => {
        this.craftMode = 'bench';
        this._syncCraftModeUI();
      });
      document.getElementById('tab-recipe-mode').addEventListener('click', () => {
        this.craftMode = 'recipes';
        this._syncCraftModeUI();
      });
      document.getElementById('btn-open-maker-from-craft').addEventListener('click', () => {
        this.openModal('maker-modal');
      });
      document.getElementById('btn-bench-clear').addEventListener('click', () => {
        this.benchItems = {};
        this.renderBench();
      });
      document.getElementById('btn-toggle-day').addEventListener('click', () => {
        this.game.timeOfDay = 0.32;
        this.toast('☀️ 화창한 낮 시간으로 바꿨습니다!');
      });
      const btnFsPause = document.getElementById('btn-toggle-fullscreen');
      if (btnFsPause) {
        btnFsPause.addEventListener('click', () => {
          if (this.game.mobile) this.game.mobile.toggleFullscreen();
        });
      }
      document.getElementById('btn-toggle-mobile-ui').addEventListener('click', () => {
        if (this.game.mobile) this.game.mobile.toggle();
      });
      document.getElementById('btn-save-game').addEventListener('click', () => {
        this.game.saveGame();
        this.toast('💾 게임이 저장되었습니다!');
      });
      document.getElementById('btn-reset-game').addEventListener('click', () => {
        if (confirm('저장 데이터를 지우고 부서진 배에서 처음부터 다시 시작할까요?')) {
          localStorage.removeItem(SAVE_KEY);
          location.reload();
        }
      });

      // Respawn button
      document.getElementById('btn-respawn').addEventListener('click', () => {
        this.game.respawnPlayer();
        this.closeModals();
        this.game.player.requestLock();
      });

      // Fast travel buttons on Map modal
      document.getElementById('btn-tp-boat').addEventListener('click', () => {
        const S = ADV.WORLD_SCALE || 1.45;
        this.game.player.dismountDeer();
        this.game.player.teleport(-60 * S, 36 * S);
        this.closeModals();
        this.toast('⛵ 해변 (부서진 나무 배)로 이동했습니다!');
        this.game.player.requestLock();
      });
      document.getElementById('btn-tp-home').addEventListener('click', () => {
        if (!this.game.state.homeFlag) return;
        this.game.player.dismountDeer();
        this.game.player.teleport(this.game.state.homeFlag.x + 2, this.game.state.homeFlag.z + 2);
        this.closeModals();
        this.toast('🚩 내 집 깃발로 이동했습니다!');
        this.game.player.requestLock();
      });

      // Off-hand Left Shield slot click
      document.getElementById('offhand-slot').addEventListener('click', () => {
        this.game.toggleLeftShield();
      });

      // Inventory Sort buttons
      document.querySelectorAll('.sort-btn[data-sort]').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.sort-btn[data-sort]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.invSort = btn.dataset.sort;
          this.renderInventory();
          this.toast(`🗂️ 가방을 "${btn.textContent.trim()}"으로 정렬했습니다!`);
        });
      });

      document.getElementById('btn-sort-hotbar').addEventListener('click', () => {
        this.game.sortHotbar();
      });

      // Category filter tabs
      document.querySelectorAll('#inv-tabs .cat-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('#inv-tabs .cat-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          this.invFilter = tab.dataset.cat;
          this.renderInventory();
        });
      });

      document.querySelectorAll('#craft-tabs .cat-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('#craft-tabs .cat-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          this.craftFilter = tab.dataset.cat;
          this.renderRecipes();
        });
      });
    }

    showHUD() {
      document.getElementById('hud-top-left').classList.remove('hidden');
      document.getElementById('hud-top-right').classList.remove('hidden');
      document.getElementById('hud-bottom').classList.remove('hidden');
      document.getElementById('crosshair').classList.remove('hidden');
      document.getElementById('start-screen').classList.add('hidden');
      if (this.game.mobile) this.game.mobile.applyVisibility();
    }

    openModal(modalId) {
      this.closeModals(false);
      this.activeModal = modalId;
      this.game.player.exitLock();
      document.getElementById(modalId).classList.remove('hidden');
      if (this.game.mobile) this.game.mobile.applyVisibility();

      if (modalId === 'craft-modal') {
        this.renderInventory();
        this._syncCraftModeUI();
      } else if (modalId === 'map-modal') {
        this.renderMapSidebar();
        this.game.renderFullMap();
      } else if (modalId === 'maker-modal') {
        this.game.makerStudio.open();
      } else if (modalId === 'char-modal') {
        if (this.game.characterStudio) this.game.characterStudio.open();
      }
    }

    closeModals(relock = false) {
      ['pause-menu', 'craft-modal', 'map-modal', 'npc-modal', 'death-modal', 'maker-modal', 'multi-modal', 'char-modal'].forEach((id) => {
        document.getElementById(id).classList.add('hidden');
      });
      if (this.game.makerStudio) this.game.makerStudio.stopRenderLoop();
      if (this.game.characterStudio) this.game.characterStudio.stopRenderLoop();
      this.activeModal = null;
      if (this.game.mobile) this.game.mobile.applyVisibility();
      if (relock && !(this.game.mobile && this.game.mobile.enabled)) {
        this.game.player.requestLock();
      }
    }

    _syncCraftModeUI() {
      const isBench = this.craftMode === 'bench';
      document.getElementById('tab-bench-mode').classList.toggle('active', isBench);
      document.getElementById('tab-recipe-mode').classList.toggle('active', !isBench);
      document.getElementById('bench-section').classList.toggle('hidden', !isBench);
      document.getElementById('recipes-section').classList.toggle('hidden', isBench);
      if (isBench) this.renderBench();
      else this.renderRecipes();
    }

    renderBench() {
      const inv = this.game.state.inventory;
      const picker = document.getElementById('bench-mat-picker');
      const slots = document.getElementById('bench-slots');
      const resultBox = document.getElementById('bench-result');
      const hintsBox = document.getElementById('bench-hints');

      // Sanitize bench items against current inventory
      for (const k of Object.keys(this.benchItems)) {
        const have = inv[k] || 0;
        if (have <= 0) delete this.benchItems[k];
        else if (this.benchItems[k] > have) this.benchItems[k] = have;
      }

      // 1. Material Picker buttons (add +1 onto the crafting bench)
      const craftMats = ['wood', 'stone', 'sand', 'dirt', 'glass', 'ore', 'crystal', 'sea_scale', 'berry', 'potato', 'fish'];
      picker.innerHTML = '';
      for (const matId of craftMats) {
        const item = ADV.ITEMS[matId];
        const have = inv[matId] || 0;
        const placed = this.benchItems[matId] || 0;
        const left = have - placed;
        const btn = document.createElement('button');
        btn.className = 'bench-mat-chip';
        btn.disabled = left <= 0;
        btn.textContent = `${item.icon} ${item.name} (${left})`;
        btn.addEventListener('click', () => {
          this.benchItems[matId] = (this.benchItems[matId] || 0) + 1;
          ADV.audio.voxelClick();
          this.renderBench();
        });
        picker.appendChild(btn);
      }

      // 2. Materials currently placed on the bench
      slots.innerHTML = '';
      const placedEntries = Object.entries(this.benchItems).filter(([, v]) => v > 0);
      if (placedEntries.length === 0) {
        slots.innerHTML = '<span style="color:#8da9c4;font-size:12px;">재료를 눌러 여기에 올려보세요! (예: 나무 3 + 돌 1 → 🏹 활)</span>';
      } else {
        for (const [matId, qty] of placedEntries) {
          const item = ADV.ITEMS[matId];
          const pill = document.createElement('button');
          pill.className = 'bench-placed-pill';
          pill.title = '클릭하면 1개 내려놓기';
          pill.textContent = `${item.icon} ${item.name} x${qty} ✕`;
          pill.addEventListener('click', () => {
            this.benchItems[matId] -= 1;
            if (this.benchItems[matId] <= 0) delete this.benchItems[matId];
            this.renderBench();
          });
          slots.appendChild(pill);
        }
      }

      // 3. Detect matching recipes from materials on the bench!
      const exactMatches = [];
      const subsetMatches = [];
      for (const rec of ADV.RECIPES) {
        const reqKeys = Object.keys(rec.ingredients);
        let enough = true;
        let exact = reqKeys.length === placedEntries.length;
        for (const [k, need] of Object.entries(rec.ingredients)) {
          const onBench = this.benchItems[k] || 0;
          if (onBench < need) { enough = false; break; }
          if (onBench !== need) exact = false;
        }
        if (enough) {
          if (exact) exactMatches.push(rec);
          else subsetMatches.push(rec);
        }
      }

      const candidates = exactMatches.length > 0 ? exactMatches : subsetMatches;
      resultBox.innerHTML = '';
      if (candidates.length === 0) {
        resultBox.innerHTML = '<span style="color:#a9c7e4;">올린 재료로 만들 수 있는 물건이 여기에 나타납니다.</span>';
      } else {
        for (const rec of candidates.slice(0, 3)) {
          const res = ADV.ITEMS[rec.result];
          const btn = document.createElement('button');
          btn.className = 'craft-btn';
          btn.textContent = `🔨 ${res.icon} ${res.name}${rec.qty > 1 ? ' x' + rec.qty : ''} 직접 만들기!`;
          btn.addEventListener('click', () => {
            if (this.game.craftRecipe(rec)) {
              for (const [k, need] of Object.entries(rec.ingredients)) {
                this.benchItems[k] = Math.max(0, (this.benchItems[k] || 0) - need);
                if (this.benchItems[k] === 0) delete this.benchItems[k];
              }
              this.renderInventory();
              this.renderBench();
              this.renderHotbar();
            }
          });
          resultBox.appendChild(btn);
        }
      }

      // 4. Compact Recipe Hints (click to auto-load onto the bench!)
      hintsBox.innerHTML = '';
      for (const rec of ADV.RECIPES) {
        const res = ADV.ITEMS[rec.result];
        const parts = Object.entries(rec.ingredients).map(([k, v]) => `${ADV.ITEMS[k].icon}${v}`).join(' + ');
        const chip = document.createElement('button');
        chip.className = 'bench-hint-chip';
        chip.textContent = `${parts} → ${res.icon} ${res.name}`;
        chip.addEventListener('click', () => {
          this.benchItems = {};
          let missing = false;
          for (const [k, v] of Object.entries(rec.ingredients)) {
            const have = inv[k] || 0;
            if (have > 0) this.benchItems[k] = Math.min(have, v);
            if (have < v) missing = true;
          }
          if (missing) {
            this.toast(`💡 ${res.name}을(를) 만들려면 재료가 더 필요합니다!`);
          }
          this.renderBench();
        });
        hintsBox.appendChild(chip);
      }
    }

    toast(message) {
      const container = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s ease';
        setTimeout(() => el.remove(), 300);
      }, 2800);
    }

    flashScreen(colorCss) {
      const el = document.getElementById('screen-flash');
      el.style.background = colorCss;
      el.style.opacity = '1';
      setTimeout(() => {
        el.style.opacity = '0';
      }, 170);
    }

    showZoneBanner(zoneObj) {
      const banner = document.getElementById('zone-banner');
      banner.textContent = `${zoneObj.icon} ${zoneObj.name}`;
      banner.classList.add('show');
      if (this.zoneBannerTimer) clearTimeout(this.zoneBannerTimer);
      this.zoneBannerTimer = setTimeout(() => {
        banner.classList.remove('show');
      }, 2600);
    }

    updateStats(player, dayCount, timeOfDay, currentZoneId, discoveredCount) {
      const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
      const hgPct = Math.max(0, Math.min(100, (player.hunger / player.maxHunger) * 100));
      const stPct = Math.max(0, Math.min(100, player.stamina));

      // Level & XP display
      const lv = this.game.state.level || 1;
      const xp = this.game.state.xp || 0;
      const needXp = this.game.getXpForNextLevel();
      const xpPct = Math.max(0, Math.min(100, (xp / needXp) * 100));
      document.getElementById('level-badge').textContent = `⭐ Lv.${lv}`;
      document.getElementById('xp-bar').style.width = xpPct + '%';
      document.getElementById('xp-text').textContent = `${xp} / ${needXp} XP`;

      document.getElementById('hp-bar').style.width = hpPct + '%';
      document.getElementById('hp-text').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
      document.getElementById('hunger-bar').style.width = hgPct + '%';
      document.getElementById('hunger-text').textContent = `${Math.ceil(player.hunger)} / ${player.maxHunger}`;
      document.getElementById('stamina-bar').style.width = stPct + '%';
      document.getElementById('stamina-text').textContent = `${Math.ceil(player.stamina)}`;

      // Time display
      const totalHours = Math.floor(timeOfDay * 24);
      const mins = Math.floor((timeOfDay * 24 - totalHours) * 60);
      const isNight = totalHours < 6 || totalHours >= 20;
      const isSunset = totalHours >= 18 && totalHours < 20;
      const icon = isNight ? '🌙' : (isSunset ? '🌅' : '☀️');
      const label = isNight ? '밤' : (isSunset ? '노을' : '낮');
      const hh = String(totalHours).padStart(2, '0');
      const mm = String(mins).padStart(2, '0');
      document.getElementById('time-badge').textContent = `${icon} ${label} ${dayCount}일차 · ${hh}:${mm}`;

      const zObj = ADV.ZONES[currentZoneId];
      if (zObj) {
        document.getElementById('current-zone-label').textContent = `${zObj.icon} ${zObj.name}`;
      }
      document.getElementById('minimap-coords').textContent = `발견: ${discoveredCount} / 8 구역`;

      // Shield, Scope, Swim, Ride, Underwater & Build hints
      document.getElementById('shield-indicator').classList.toggle('hidden', !player.isBlocking);
      document.getElementById('swim-indicator').classList.toggle('hidden', !player.isSwimming);
      document.getElementById('ride-indicator').classList.toggle('hidden', !player.ridingDeer);
      document.getElementById('underwater-overlay').classList.toggle('hidden', !player.eyesUnderwater);

      const selIdNow = this.game.getSelectedItemId();
      const selDefNow = selIdNow ? ADV.ITEMS[selIdNow] : null;
      const isFullScopeGun = selIdNow === 'gun' || selIdNow === 'sniper';
      const scopeActive = player.isAiming && isFullScopeGun && player.camera.fov < 48;
      document.getElementById('scope-overlay').classList.toggle('hidden', !scopeActive);
      document.getElementById('crosshair').classList.toggle('hidden', scopeActive || !this.game.started);
      if (scopeActive) {
        const ammo = this.game.state.inventory.bullet || 0;
        const zoom = (selDefNow && selDefNow.scopeZoom) || 3;
        document.getElementById('scope-hud-info').textContent = `🔍 ${zoom}x 조준경 · 💥 ${ammo}발 (정밀 사격 +45%)`;
      }
      const heldId = this.game.getSelectedItemId();
      const heldItem = heldId ? ADV.ITEMS[heldId] : null;
      const isBuild = heldItem && (heldItem.category === 'building' || !!heldItem.placeableBlock);
      const hintEl = document.getElementById('build-hint');
      hintEl.classList.toggle('hidden', !isBuild);
      if (isBuild) {
        const canBuildHere = !!this.game.buildingSystem.inBuildZone;
        if (!canBuildHere) {
          hintEl.style.background = 'rgba(140, 28, 44, 0.88)';
          hintEl.style.borderColor = '#ff6b6b';
          hintEl.innerHTML = `🚫 건축은 <b>"🏠 집 지을 수 있는 곳"</b> 구역에서만 가능합니다! (<b>M</b> 지도에서 위치 확인)`;
        } else {
          hintEl.style.background = 'rgba(20, 62, 46, 0.86)';
          hintEl.style.borderColor = '#7ee787';
          hintEl.innerHTML = heldItem.placeableBlock
            ? `🏠 집 지을 수 있는 곳 — <b>우클릭</b>으로 ${heldItem.name} 블록 쌓기 · <b>X</b> 철거`
            : `🏠 집 지을 수 있는 곳 — <b>좌클릭</b> ${heldItem.name} 설치 · <b>R</b> 회전 · <b>X</b> 철거`;
        }
      }
    }

    setInteractPrompt(text) {
      const el = document.getElementById('interact-prompt');
      if (text) {
        el.textContent = text;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }

    renderHotbar() {
      const bar = document.getElementById('hotbar');
      bar.innerHTML = '';
      const state = this.game.state;

      for (let i = 0; i < 9; i++) {
        const itemId = state.hotbar[i];
        const qty = itemId ? (state.inventory[itemId] || 0) : 0;
        const item = itemId && qty > 0 ? ADV.ITEMS[itemId] : null;

        const slot = document.createElement('div');
        slot.className = 'hotbar-slot' + (i === state.selectedSlot ? ' active' : '');
        slot.innerHTML = `
          <span class="slot-num">${i + 1}</span>
          <span class="slot-icon">${item ? item.icon : ''}</span>
          <span class="slot-label">${item ? item.name : ''}</span>
          ${item && qty > 1 ? `<span class="slot-count">${qty}</span>` : ''}
        `;
        slot.addEventListener('click', () => {
          this.game.selectSlot(i);
        });
        bar.appendChild(slot);
      }

      const selId = this.game.getSelectedItemId();
      const selItem = selId ? ADV.ITEMS[selId] : null;
      if (selItem && selItem.toolType === 'gun') {
        const ammo = state.inventory.bullet || 0;
        const extra = selItem.autoFire ? '좌클릭 유지 자동연사' : (selItem.pellets ? '5발 산탄 발사' : '좌클릭 발사');
        document.getElementById('held-item-name').textContent = `${selItem.icon} ${selItem.name} (남은 총알: ${ammo}발) — ${extra} · 우클릭(Z) ${selItem.scopeZoom}x 조준!`;
      } else {
        document.getElementById('held-item-name').textContent = selItem
          ? `${selItem.icon} ${selItem.name} — ${selItem.desc}`
          : '빈 손 (채집하거나 1~9 / C키로 아이템 장착)';
      }

      // Update Left-Hand Off-Hand Shield Slot!
      const offSlot = document.getElementById('offhand-slot');
      const offIcon = document.getElementById('offhand-icon');
      const offLabel = document.getElementById('offhand-label');
      const hasShield = (state.inventory.shield || 0) > 0;
      const equipped = hasShield && !!state.leftHandShield;

      offSlot.classList.toggle('equipped', equipped);
      offSlot.classList.toggle('empty', !equipped);
      offIcon.textContent = equipped ? '🛡️' : (hasShield ? '🛡️' : '✋');
      offLabel.textContent = equipped ? '방패 장착됨' : (hasShield ? 'Q로 장착' : '방패 없음');
    }

    renderQuests() {
      const ul = document.getElementById('quest-list');
      ul.innerHTML = '';
      const state = this.game.state;
      const snapshot = {
        ...state,
        buildings: this.game.buildingSystem.placed,
      };
      for (const q of ADV.QUESTS) {
        const done = q.check(snapshot);
        const li = document.createElement('li');
        li.className = done ? 'done' : '';
        li.textContent = (done ? '✅ ' : '▫️ ') + q.text;
        ul.appendChild(li);
      }
    }

    renderInventory() {
      const grid = document.getElementById('inventory-grid');
      const detail = document.getElementById('inv-detail');
      grid.innerHTML = '';
      const inv = this.game.state.inventory;

      const catOrder = { weapon: 0, building: 1, food: 2, resource: 3 };
      const ids = Object.keys(inv).filter((id) => {
        if ((inv[id] || 0) <= 0) return false;
        const item = ADV.ITEMS[id];
        if (!item) return false;
        return this.invFilter === 'all' || item.category === this.invFilter;
      });

      ids.sort((a, b) => {
        const ia = ADV.ITEMS[a];
        const ib = ADV.ITEMS[b];
        if (this.invSort === 'qty') {
          const diff = (inv[b] || 0) - (inv[a] || 0);
          if (diff !== 0) return diff;
          return ia.name.localeCompare(ib.name, 'ko');
        }
        if (this.invSort === 'name') {
          return ia.name.localeCompare(ib.name, 'ko');
        }
        // Default: category order (무기·도구 → 건축 → 먹을 것 → 아이템) then Korean name
        const ca = catOrder[ia.category] ?? 9;
        const cb = catOrder[ib.category] ?? 9;
        if (ca !== cb) return ca - cb;
        return ia.name.localeCompare(ib.name, 'ko');
      });

      if (ids.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1;color:#99b3cc;font-size:12px;padding:12px;">이 분류에 아이템이 없습니다.</div>';
        return;
      }

      for (const id of ids) {
        const item = ADV.ITEMS[id];
        const qty = inv[id];
        const card = document.createElement('div');
        card.className = 'inv-item';
        card.innerHTML = `
          <span class="inv-item-qty">x${qty}</span>
          <span class="inv-item-icon">${item.icon}</span>
          <span class="inv-item-name">${item.name}</span>
        `;
        card.addEventListener('mouseenter', () => {
          detail.textContent = `${item.icon} ${item.name}: ${item.desc}`;
        });
        card.addEventListener('click', () => {
          if (id === 'shield') {
            this.game.toggleLeftShield(true);
            this.renderHotbar();
          } else if (item.category === 'food' || id === 'water_bucket') {
            this.game.consumeItem(id);
            this.renderInventory();
            this.renderHotbar();
          } else {
            this.game.equipToSelectedSlot(id);
            this.toast(`📌 "${item.name}"을(를) ${this.game.state.selectedSlot + 1}번 단축바에 장착했습니다!`);
            this.renderHotbar();
          }
        });
        grid.appendChild(card);
      }
    }

    renderRecipes() {
      const list = document.getElementById('recipe-list');
      list.innerHTML = '';
      const inv = this.game.state.inventory;

      for (const rec of ADV.RECIPES) {
        const resItem = ADV.ITEMS[rec.result];
        if (!resItem) continue;
        if (this.craftFilter !== 'all' && resItem.category !== this.craftFilter) continue;

        let canCraft = true;
        let ingHtml = '';
        for (const [ingId, need] of Object.entries(rec.ingredients)) {
          const have = inv[ingId] || 0;
          const ok = have >= need;
          if (!ok) canCraft = false;
          const ingItem = ADV.ITEMS[ingId];
          ingHtml += `<span class="ing-pill ${ok ? 'ing-ok' : 'ing-miss'}">${ingItem.icon} ${ingItem.name} ${have}/${need}</span>`;
        }

        const row = document.createElement('div');
        row.className = 'recipe-row';
        row.innerHTML = `
          <div class="recipe-info">
            <span class="recipe-icon">${resItem.icon}</span>
            <div>
              <div class="recipe-name">${resItem.name}${rec.qty > 1 ? ` x${rec.qty}` : ''}</div>
              <div class="recipe-desc">${resItem.desc}</div>
              <div class="recipe-ing">${ingHtml}</div>
            </div>
          </div>
          <button class="craft-btn" ${canCraft ? '' : 'disabled'}>제작</button>
        `;
        row.querySelector('.craft-btn').addEventListener('click', () => {
          if (this.game.craftRecipe(rec)) {
            this.renderInventory();
            this.renderRecipes();
            this.renderHotbar();
          }
        });
        list.appendChild(row);
      }
    }

    renderMapSidebar() {
      const list = document.getElementById('map-zone-list');
      list.innerHTML = '';
      for (const z of Object.values(ADV.ZONES)) {
        const disc = !!this.game.state.discovered[z.id];
        const row = document.createElement('div');
        row.className = 'map-zone-item';
        row.innerHTML = `
          <div class="map-zone-swatch" style="background:${z.mapColor}"></div>
          <div>
            <div class="map-zone-name">${z.icon} ${z.name} ${disc ? '✅' : '🔒'}</div>
            <div class="map-zone-sub">${z.desc}</div>
          </div>
        `;
        list.appendChild(row);
      }

      const btnHome = document.getElementById('btn-tp-home');
      if (this.game.state.homeFlag) {
        btnHome.disabled = false;
        btnHome.textContent = '🚩 내 집 깃발로 빠른 이동';
      } else {
        btnHome.disabled = true;
        btnHome.textContent = '🚩 내 집 깃발로 이동 (미설치)';
      }
    }

    openNPCDialog(npc) {
      document.getElementById('npc-title').textContent = npc.name;
      document.getElementById('npc-text').textContent = npc.greeting;
      const box = document.getElementById('npc-actions');
      box.innerHTML = '';

      for (const act of npc.actions) {
        const btn = document.createElement('button');
        btn.className = 'secondary-btn';
        const claimed = act.onceId && this.game.state.claimedGifts[act.onceId];
        btn.textContent = claimed ? `✅ 이미 받음 — ${act.label}` : act.label;
        btn.disabled = !!claimed;

        btn.addEventListener('click', () => {
          if (act.onceId && this.game.state.claimedGifts[act.onceId]) return;
          if (act.cost) {
            for (const [k, v] of Object.entries(act.cost)) {
              if ((this.game.state.inventory[k] || 0) < v) {
                const it = ADV.ITEMS[k];
                this.toast(`❌ ${it.name}이(가) 부족합니다! (${v}개 필요)`);
                return;
              }
            }
            for (const [k, v] of Object.entries(act.cost)) {
              this.game.removeItem(k, v);
            }
          }
          if (act.onceId) this.game.state.claimedGifts[act.onceId] = true;
          for (const [k, v] of Object.entries(act.give)) {
            this.game.addItem(k, v);
          }
          ADV.audio.craft();
          this.toast('🎁 거래 / 선물을 받았습니다!');
          this.renderHotbar();
          this.openNPCDialog(npc);
        });
        box.appendChild(btn);
      }

      this.openModal('npc-modal');
    }
  }

  ADV.UIManager = UIManager;
  ADV.SAVE_KEY = SAVE_KEY;
})();
