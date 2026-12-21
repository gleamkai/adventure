(function () {
  window.ADV = window.ADV || {};

  class AdventureGame {
    constructor() {
      this.started = false;
      this.dayCount = 1;
      this.timeOfDay = 0.36; // Starts at bright morning 08:38
      this.currentZoneId = 'beach';
      this.elapsed = 0;
      this.autoSaveTimer = 0;
      this.minimapTimer = 0;
      this.actionCooldown = 0;
      this.mouseLeftDown = false;

      // Default game state: true hands-on survival! Craft your own tools, weapons, blocks & 3D creations!
      this.state = {
        inventory: {
          wood: 5,
          stone: 3,
          berry: 4,
        },
        hotbar: ['wood', 'stone', 'berry', null, null, null, null, null, null],
        selectedSlot: 0,
        leftHandShield: false,
        level: 1,
        xp: 0,
        discovered: { beach: true },
        homeFlag: null,
        customItems: {},
        claimedGifts: {},
        openedChests: {},
        stats: {
          gathered: 0,
          crafted: 0,
          customMade: 0,
          blocksPlaced: 0,
          oresMined: 0,
          monstersKilled: 0,
          scoopedWater: false,
        },
      };

      this._initThree();
      this._initWorld();
      this._initSystems();
      this._bindInputs();
      this._checkExistingSave();

      this.lastTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _initThree() {
      const container = document.getElementById('game-container');
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x87ceeb);
      this.scene.fog = new THREE.FogExp2(0x9bd7ef, 0.0042);

      this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 1550);
      this.scene.add(this.camera);

      const isMobileLike = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 900;
      try {
        this.renderer = new THREE.WebGLRenderer({ antialias: !isMobileLike });
      } catch (e) {
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default' });
      }
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileLike ? 1.5 : 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.06;
      }
      container.appendChild(this.renderer.domElement);

      // Realistic Atmospheric Gradient Sky Dome + Starfield
      this.skySystem = ADV.textures.createAtmosphericSky(this.scene);

      // Lighting (Sun + Hemisphere + Subtle Moon)
      this.hemiLight = new THREE.HemisphereLight(0xcfefff, 0x4d6b43, 0.78);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff4d9, 1.18);
      this.sunLight.position.set(80, 140, 60);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = isMobileLike ? 1024 : 2048;
      this.sunLight.shadow.mapSize.height = isMobileLike ? 1024 : 2048;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 420;
      const d = 145;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.scene.add(this.sunLight);

      // Visible Moon disc at night (Sun disc + atmospheric halo are rendered inside sky shader!)
      this.moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(9, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xe6f2ff, fog: false })
      );
      this.scene.add(this.moonMesh);

      this.onViewportResize = () => {
        const vw = (window.visualViewport && window.visualViewport.width) || window.innerWidth;
        const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        if (vw <= 0 || vh <= 0) return;
        this.camera.aspect = vw / vh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(vw, vh);
      };
      window.addEventListener('resize', this.onViewportResize);
      window.addEventListener('orientationchange', () => setTimeout(this.onViewportResize, 160));
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', this.onViewportResize);
      }
    }

    _initWorld() {
      const tData = ADV.terrain.createTerrainMeshes(this.scene);
      this.terrainMesh = tData.terrainMesh;
      this.oceanMesh = tData.oceanMesh;
      this.lakeMesh = tData.lakeMesh;
      this.foamMesh = tData.foamMesh;
      this.terrainUniforms = tData.terrainUniforms;
      this.oceanUniforms = tData.oceanUniforms;
      this.lakeUniforms = tData.lakeUniforms;

      const worldData = ADV.world.buildWorld(this.scene);
      this.gatherables = worldData.gatherables;
      this.interactables = worldData.interactables;
      this.worldColliders = worldData.worldColliders || [];
      this.fireflies = worldData.fireflies;
      this.clouds = worldData.clouds;
      this.seagulls = worldData.seagulls || [];
      this.villageRefs = worldData.villageRefs;
    }

    _initSystems() {
      this.player = new ADV.PlayerController(this.camera, this.renderer.domElement);
      this.buildingSystem = new ADV.BuildingSystem(this.scene);
      this.entities = new ADV.EntityManager(this.scene);
      this.entities.spawnMonsters();
      this.entities.spawnNPCs();
      this.entities.spawnMysticDeer();
      this.entities.spawnFish();

      // 3D Fishing Bobber & Line State
      this.fishing = { active: false, biting: false, timer: 0, biteWindow: 0, pos: new THREE.Vector3(), waterY: 0 };
      this._initFishingVisuals();

      this.mapRenderer = new ADV.MapRenderer();
      this.makerStudio = new ADV.ObjectMakerStudio(this);
      this.characterStudio = (ADV.character && ADV.character.CharacterStudio)
        ? new ADV.character.CharacterStudio(this)
        : null;
      this.ui = new ADV.UIManager(this);
      ADV.ui = this.ui;
      this.mobile = ADV.MobileController ? new ADV.MobileController(this) : null;
      this.multiplayer = ADV.MultiplayerManager ? new ADV.MultiplayerManager(this) : null;

      // Apply saved custom 3D character appearance!
      if (this.characterStudio) {
        this.applyPlayerCharacter(this.characterStudio.appearance);
      }

      // Place player cleanly inside the Broken Wooden Boat on Beach!
      const S = ADV.WORLD_SCALE || 1.45;
      this.player.teleport(-67 * S, 36.2 * S);
      this.player.yaw = -Math.PI * 0.42;
    }

    _initFishingVisuals() {
      const bob = new THREE.Group();
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      top.position.y = 0.08;
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      bot.position.y = -0.06;
      bob.add(top, bot);
      bob.visible = false;
      this.scene.add(bob);
      this.bobberMesh = bob;

      const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const lineMat = new THREE.LineBasicMaterial({ color: 0xe6fbff });
      this.fishingLine = new THREE.Line(lineGeo, lineMat);
      this.fishingLine.visible = false;
      this.fishingLine.frustumCulled = false;
      this.scene.add(this.fishingLine);
    }

    _cancelFishing() {
      this.fishing.active = false;
      this.fishing.biting = false;
      this.bobberMesh.visible = false;
      this.fishingLine.visible = false;
      const ind = document.getElementById('fishing-indicator');
      ind.classList.add('hidden');
      ind.classList.remove('bite');
    }

    _handleFishingAction() {
      this.actionCooldown = 0.35;
      this.player.triggerSwing();

      // If line is already out: reel in (catch if biting!)
      if (this.fishing.active) {
        if (this.fishing.biting) {
          ADV.audio.fishCatch();
          this.gainXp(22);
          this.entities.spawnParticles(this.fishing.pos.clone(), 0x90e0ef, 18, 7);
          const r = Math.random();
          if (r < 0.62) {
            this.addItem('fish', 1);
            this.ui.toast('🐟 월척!! 싱싱한 바다 물고기를 낚았습니다! (생선 구이로 요리 가능)');
          } else if (r < 0.88) {
            this.addItem('fish', 1);
            this.addItem('sea_scale', 1);
            this.ui.toast('🐟🐚 물고기와 함께 반짝이는 "바다 비늘"을 낚았습니다! (바다 무기 재료!)');
          } else {
            this.addItem('fish', 2);
            this.addItem('ore', 2);
            this.ui.toast('🐟🐟⛓️ 대박!! 황금 물고기 2마리와 바다 철광석 2개를 건졌습니다!');
          }
        } else {
          ADV.audio.splash();
          this.ui.toast('🎣 낚싯줄을 감아 올렸습니다.');
        }
        this._cancelFishing();
        return;
      }

      // Cast the bobber forward into Ocean or Lake water!
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      let found = null;
      for (let d = 5; d <= 20; d += 1.5) {
        const tx = this.camera.position.x + dir.x * d;
        const tz = this.camera.position.z + dir.z * d;
        const h = ADV.terrain.getHeight(tx, tz);
        const inLake = ADV.terrain.lakeFactor(tx, tz) < 0.95 && h < ADV.LAKE_LEVEL - 0.15;
        const inOcean = h < ADV.SEA_LEVEL - 0.15;
        if (inLake || inOcean) {
          found = { x: tx, z: tz, waterY: inLake ? ADV.LAKE_LEVEL : ADV.SEA_LEVEL };
          break;
        }
      }

      if (!found) {
        this.ui.toast('🎣 바다나 호수 수면을 향해 낚싯대를 던져보세요!');
        return;
      }

      this.fishing.active = true;
      this.fishing.biting = false;
      this.fishing.waterY = found.waterY;
      this.fishing.pos.set(found.x, found.waterY, found.z);
      this.fishing.timer = 2.2 + Math.random() * 2.6;
      this.fishing.biteWindow = 0;

      this.bobberMesh.position.copy(this.fishing.pos);
      this.bobberMesh.visible = true;
      this.fishingLine.visible = true;
      ADV.audio.splash();
      this.entities.spawnParticles(this.fishing.pos.clone(), 0xeafaff, 10, 4);

      const ind = document.getElementById('fishing-indicator');
      ind.textContent = '🎣 찌를 던졌습니다... 물고기가 몰려오는 중...';
      ind.classList.remove('hidden', 'bite');
    }

    _updateFishing(dt) {
      if (!this.fishing.active) return;
      if (this.getSelectedItemId() !== 'fishing_rod') {
        this._cancelFishing();
        return;
      }

      // Cancel if walked too far away
      if (Math.hypot(this.player.pos.x - this.fishing.pos.x, this.player.pos.z - this.fishing.pos.z) > 28) {
        this._cancelFishing();
        return;
      }

      const ind = document.getElementById('fishing-indicator');
      if (!this.fishing.biting) {
        this.fishing.timer -= dt;
        this.bobberMesh.position.y = this.fishing.waterY + Math.sin(this.elapsed * 4) * 0.08;
        if (this.fishing.timer <= 0) {
          this.fishing.biting = true;
          this.fishing.biteWindow = 2.6;
          ADV.audio.fishBite();
          this.entities.spawnParticles(this.fishing.pos.clone(), 0x90e0ef, 14, 5.5);
          ind.textContent = '🐟 물고기가 물었습니다!! 지금 좌클릭해서 당기세요!!';
          ind.classList.add('bite');
        }
      } else {
        this.fishing.biteWindow -= dt;
        this.bobberMesh.position.y = this.fishing.waterY - 0.25 + Math.sin(this.elapsed * 22) * 0.1;
        if (this.fishing.biteWindow <= 0) {
          this.fishing.biting = false;
          this.fishing.timer = 2.0 + Math.random() * 2.2;
          ind.textContent = '💨 물고기가 놓쳤어요... 다시 기다리는 중...';
          ind.classList.remove('bite');
        }
      }

      // Update 3D Fishing Line from rod tip to bobber
      const dir = new THREE.Vector3();
      const right = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      right.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      const rodTip = this.camera.position.clone()
        .addScaledVector(dir, 1.05)
        .addScaledVector(right, 0.36);
      rodTip.y += 0.14;

      const posAttr = this.fishingLine.geometry.attributes.position;
      posAttr.setXYZ(0, rodTip.x, rodTip.y, rodTip.z);
      posAttr.setXYZ(1, this.bobberMesh.position.x, this.bobberMesh.position.y + 0.1, this.bobberMesh.position.z);
      posAttr.needsUpdate = true;
    }

    applyPlayerCharacter(ap) {
      if (!ap) return;
      if (this.player && typeof this.player.setAppearance === 'function') {
        this.player.setAppearance(this.scene, ap);
      }
      if (this.multiplayer && typeof this.multiplayer.broadcastAppearance === 'function') {
        this.multiplayer.broadcastAppearance(ap);
      }
    }

    startFreshIfNeeded() {
      if (this.started) return;
      ADV.audio.init();
      this.ui.closeModals(false);
      this.started = true;
      this.ui.showHUD();
      this.ui.renderHotbar();
      this.ui.renderQuests();
      this.ui.showZoneBanner(ADV.ZONES.beach);
    }

    getXpForNextLevel() {
      const lv = this.state.level || 1;
      return 100 + (lv - 1) * 65;
    }

    getAttackMultiplier() {
      const lv = this.state.level || 1;
      return 1 + (lv - 1) * 0.08;
    }

    gainXp(amount) {
      if (!amount || amount <= 0) return;
      this.state.level = this.state.level || 1;
      this.state.xp = (this.state.xp || 0) + Math.round(amount);

      let leveled = false;
      while (this.state.xp >= this.getXpForNextLevel()) {
        this.state.xp -= this.getXpForNextLevel();
        this.state.level += 1;
        leveled = true;
      }

      if (leveled) {
        this.player.maxHp = 100 + (this.state.level - 1) * 10;
        this.player.hp = this.player.maxHp;
        this.player.stamina = 100;
        ADV.audio.levelUp();
        this.ui.flashScreen('rgba(255, 209, 102, 0.36)');
        this.ui.toast(`⭐ LEVEL UP!! Lv.${this.state.level} 달성! (최대 체력 ${this.player.maxHp} · 공격력 +${Math.round((this.getAttackMultiplier() - 1) * 100)}%)`);
        if (this.multiplayer) this.multiplayer._refreshPlayerList();
      }
    }

    _checkExistingSave() {
      let saved = null;
      try { saved = localStorage.getItem(ADV.SAVE_KEY); } catch (e) {}
      const btnStart = document.getElementById('btn-start-game');
      const btnContinue = document.getElementById('btn-continue-game');

      if (saved && btnContinue) {
        btnContinue.classList.remove('hidden');
        if (btnStart) btnStart.textContent = '⛵ 새 탐험 시작';
      }

      if (btnStart) {
        btnStart.addEventListener('click', () => {
          if (this.mobile && this.mobile.enabled) {
            this.mobile.enterFullscreen(true);
          }
          this.startFreshIfNeeded();
          this.ui.toast('⛵ 부서진 배에서 깨어났습니다! C(🎒제작)로 도구를 만들고, V(🎨3D)로 물건을 만들어 보세요!');
          if (!(this.mobile && this.mobile.enabled)) this.player.requestLock();
        });
      }

      const btnStartFs = document.getElementById('btn-start-fullscreen');
      if (btnStartFs) {
        btnStartFs.addEventListener('click', () => {
          if (this.mobile) this.mobile.toggleFullscreen();
        });
      }

      const btnStartChar = document.getElementById('btn-start-char');
      if (btnStartChar) {
        btnStartChar.addEventListener('click', () => {
          ADV.audio.init();
          if (this.characterStudio) this.ui.openModal('char-modal');
          else this.ui.toast('⚠️ 캐릭터 모듈을 불러오지 못했습니다. (js/character.js 확인)');
        });
      }

      const btnStartMulti = document.getElementById('btn-start-multi');
      if (btnStartMulti) {
        btnStartMulti.addEventListener('click', () => {
          ADV.audio.init();
          if (this.multiplayer) this.ui.openModal('multi-modal');
          else this.ui.toast('⚠️ 멀티플레이 모듈을 불러오지 못했습니다. (js/multiplayer.js 확인)');
        });
      }

      if (btnContinue) {
        btnContinue.addEventListener('click', () => {
          ADV.audio.init();
          if (this.mobile && this.mobile.enabled) {
            this.mobile.enterFullscreen(true);
          }
          this.ui.closeModals(false);
          this.loadGame();
          this.started = true;
          this.ui.showHUD();
          this.ui.renderHotbar();
          this.ui.renderQuests();
          this.ui.toast('💾 저장된 무인도 탐험을 이어서 시작합니다!');
          if (!(this.mobile && this.mobile.enabled)) this.player.requestLock();
        });
      }
    }

    _bindInputs() {
      // Lock pointer on canvas click when playing
      this.renderer.domElement.addEventListener('mousedown', (e) => {
        if (!this.started || this.ui.activeModal) return;

        if (!this.player.isLocked) {
          this.player.requestLock();
          return;
        }

        if (e.button === 0) {
          this.mouseLeftDown = true;
          this._handlePrimaryAction();
        } else if (e.button === 2) {
          const heldId = this.getSelectedItemId();
          const heldItem = heldId ? ADV.ITEMS[heldId] : null;
          if (heldItem && heldItem.toolType === 'gun') {
            this.player.isAiming = true;
          } else if (heldItem && heldItem.placeableBlock && this.buildingSystem.inBuildZone) {
            this._placeHeldObject(heldId, heldItem);
          } else if (this.hasActiveShield()) {
            this.player.isBlocking = true;
          } else if (heldItem && heldItem.placeableBlock) {
            this._placeHeldObject(heldId, heldItem);
          } else {
            this._handleInteract();
          }
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          this.mouseLeftDown = false;
        }
        if (e.button === 2) {
          this.player.isBlocking = false;
          this.player.isAiming = false;
        }
      });

      window.addEventListener('contextmenu', (e) => e.preventDefault());

      // Mouse wheel to scroll hotbar
      window.addEventListener('wheel', (e) => {
        if (!this.started || this.ui.activeModal) return;
        const dir = e.deltaY > 0 ? 1 : -1;
        this.selectSlot((this.state.selectedSlot + dir + 9) % 9);
      });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (!this.started) return;

        // Number keys 1..9
        if (e.code.startsWith('Digit') && !this.ui.activeModal) {
          const n = parseInt(e.code.replace('Digit', ''), 10);
          if (n >= 1 && n <= 9) {
            this.selectSlot(n - 1);
          }
        }

        // Toggle Crafting & Inventory (C or Tab)
        if (e.code === 'KeyC' || e.code === 'Tab') {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          if (this.ui.activeModal === 'craft-modal') {
            this.ui.closeModals(true);
          } else {
            this.ui.openModal('craft-modal');
          }
          return;
        }

        // Toggle 3D Custom Object Maker Studio (V)
        if (e.code === 'KeyV') {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          if (this.ui.activeModal === 'maker-modal') {
            this.ui.closeModals(true);
          } else {
            this.ui.openModal('maker-modal');
          }
          return;
        }

        // Toggle 3D Character Creator (K)
        if (e.code === 'KeyK') {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          if (this.ui.activeModal === 'char-modal') {
            this.ui.closeModals(true);
          } else {
            this.ui.openModal('char-modal');
          }
          return;
        }

        // Toggle 1st-Person / 3rd-Person Character View (T)
        if (e.code === 'KeyT' && !this.ui.activeModal) {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          this.player.toggleCameraMode();
          return;
        }

        // Toggle Multiplayer Lobby (P)
        if (e.code === 'KeyP') {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          if (this.ui.activeModal === 'multi-modal') {
            this.ui.closeModals(true);
          } else {
            this.ui.openModal('multi-modal');
          }
          return;
        }

        // Open Live Multiplayer Chat (Enter)
        if (e.code === 'Enter' && !this.ui.activeModal && this.multiplayer && this.multiplayer.connected) {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          this.multiplayer.openChatInput();
          return;
        }

        // Toggle Full Island Map (M)
        if (e.code === 'KeyM') {
          if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
          e.preventDefault();
          if (this.ui.activeModal === 'map-modal') {
            this.ui.closeModals(true);
          } else {
            this.ui.openModal('map-modal');
          }
          return;
        }

        // Escape: close modal or open pause menu
        if (e.code === 'Escape') {
          if (this.ui.activeModal) {
            this.ui.closeModals(false);
          } else {
            this.ui.openModal('pause-menu');
          }
          return;
        }

        if (this.ui.activeModal) return;

        // Toggle Scope / Aim (Z) when holding any firearm
        if (e.code === 'KeyZ') {
          const sel = this.getSelectedItemId();
          if (sel && ADV.ITEMS[sel] && ADV.ITEMS[sel].toolType === 'gun') {
            this.player.isAiming = !this.player.isAiming;
          }
        }

        // Toggle Left-Hand Shield (Q)
        if (e.code === 'KeyQ') {
          this.toggleLeftShield();
        }

        // Interact (F or E)
        if (e.code === 'KeyF' || e.code === 'KeyE') {
          this._handleInteract();
        }

        // Rotate building ghost (R)
        if (e.code === 'KeyR') {
          this.buildingSystem.rotate();
        }

        // Dismantle placed building in front (X)
        if (e.code === 'KeyX') {
          this._dismantleFrontBuilding();
        }
      });

      // Also open pause menu gracefully if pointer unlocks without modal
      document.addEventListener('pointerlockchange', () => {
        if (this.started && !this.player.isLocked && !this.ui.activeModal) {
          // Don't force popup immediately so user can click HUD buttons too!
        }
      });
    }

    getSelectedItemId() {
      const id = this.state.hotbar[this.state.selectedSlot];
      if (!id || (this.state.inventory[id] || 0) <= 0) return null;
      return id;
    }

    selectSlot(idx) {
      this.state.selectedSlot = idx;
      this.player.isBlocking = false;
      this.player.isAiming = false;
      this.ui.renderHotbar();
    }

    hasActiveShield() {
      const hasItem = (this.state.inventory.shield || 0) > 0;
      if (!hasItem) return false;
      return !!this.state.leftHandShield || this.getSelectedItemId() === 'shield';
    }

    toggleLeftShield(forceEquip = null) {
      if ((this.state.inventory.shield || 0) <= 0) {
        this.state.leftHandShield = false;
        this.ui.toast('🛡️ 가방에 방패가 없습니다! (C 조합대에서 나무 4 + 철광석 2로 제작)');
        this.ui.renderHotbar();
        return;
      }
      this.state.leftHandShield = forceEquip !== null ? !!forceEquip : !this.state.leftHandShield;
      if (this.state.leftHandShield) {
        // Free up hotbar slot if shield was occupying it, since it's now worn on the left hand!
        const idx = this.state.hotbar.indexOf('shield');
        if (idx !== -1) this.state.hotbar[idx] = null;
        ADV.audio.shieldBlock();
        this.ui.toast('🛡️ 방패를 왼손에 들었습니다! 무기·도구를 든 채 우클릭으로 방어하세요!');
      } else {
        this.player.isBlocking = false;
        this.ui.toast('✋ 왼손 방패를 내려놓았습니다.');
      }
      this.ui.renderHotbar();
    }

    sortHotbar() {
      const catOrder = { weapon: 0, food: 1, building: 2, resource: 3 };
      const inv = this.state.inventory;
      const allIds = Object.keys(inv).filter((id) => {
        if ((inv[id] || 0) <= 0) return false;
        if (!ADV.ITEMS[id]) return false;
        if (id === 'shield' && this.state.leftHandShield) return false;
        return true;
      });
      allIds.sort((a, b) => {
        const ia = ADV.ITEMS[a];
        const ib = ADV.ITEMS[b];
        const ca = catOrder[ia.category] ?? 9;
        const cb = catOrder[ib.category] ?? 9;
        if (ca !== cb) return ca - cb;
        return ia.name.localeCompare(ib.name, 'ko');
      });

      this.state.hotbar = new Array(9).fill(null);
      for (let i = 0; i < Math.min(9, allIds.length); i++) {
        this.state.hotbar[i] = allIds[i];
      }
      ADV.audio.pickup();
      this.ui.toast('✨ 단축바를 무기·음식·건축·재료 순으로 깔끔하게 정렬했습니다!');
      this.ui.renderHotbar();
    }

    addItem(id, qty = 1) {
      if (!ADV.ITEMS[id]) return;
      this.state.inventory[id] = (this.state.inventory[id] || 0) + qty;
      // Auto-equip shield directly into the Left Hand when obtained!
      if (id === 'shield' && !this.state.leftHandShield) {
        this.state.leftHandShield = true;
        this.ui.toast('🛡️ 방패를 획득해 왼손에 자동 장착했습니다! (Q로 해제/장착)');
        this.ui.renderHotbar();
        return;
      }
      // Auto-place into an empty hotbar slot if not already present
      if (!this.state.hotbar.includes(id)) {
        const emptyIdx = this.state.hotbar.findIndex((s) => !s || (this.state.inventory[s] || 0) <= 0);
        if (emptyIdx !== -1) {
          this.state.hotbar[emptyIdx] = id;
        }
      }
      this.ui.renderHotbar();
    }

    removeItem(id, qty = 1) {
      if (!this.state.inventory[id]) return;
      this.state.inventory[id] = Math.max(0, this.state.inventory[id] - qty);
      if (this.state.inventory[id] === 0) {
        const idx = this.state.hotbar.indexOf(id);
        if (idx !== -1) this.state.hotbar[idx] = null;
      }
      this.ui.renderHotbar();
    }

    equipToSelectedSlot(id) {
      const prevIdx = this.state.hotbar.indexOf(id);
      if (prevIdx !== -1) {
        this.state.hotbar[prevIdx] = this.state.hotbar[this.state.selectedSlot];
      }
      this.state.hotbar[this.state.selectedSlot] = id;
    }

    registerCustomItem(itemDef) {
      if (!itemDef || !itemDef.id) return;
      this.state.customItems[itemDef.id] = itemDef;
      ADV.ITEMS[itemDef.id] = itemDef;
    }

    craftRecipe(rec) {
      for (const [ingId, need] of Object.entries(rec.ingredients)) {
        if ((this.state.inventory[ingId] || 0) < need) return false;
      }
      for (const [ingId, need] of Object.entries(rec.ingredients)) {
        this.removeItem(ingId, need);
      }
      this.addItem(rec.result, rec.qty);
      this.state.stats.crafted = (this.state.stats.crafted || 0) + 1;
      this.gainXp(18);
      ADV.audio.craft();
      const item = ADV.ITEMS[rec.result];
      this.ui.toast(`⚒️ ${item.icon} ${item.name} ${rec.qty}개 직접 제작 완료!`);
      this.ui.renderQuests();
      return true;
    }

    consumeItem(id) {
      const item = ADV.ITEMS[id];
      if (!item || (this.state.inventory[id] || 0) <= 0) return;

      if (id === 'water_bucket') {
        this.removeItem('water_bucket', 1);
        this.addItem('bucket', 1);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 18);
        this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + 15);
        ADV.audio.splash();
        this.ui.flashScreen('rgba(72, 202, 228, 0.25)');
        this.ui.toast('💧 시원한 호수 물을 마셨습니다! (체력 +18, 배고픔 +15)');
        return;
      }

      if (item.category === 'food') {
        this.removeItem(id, 1);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + (item.heal || 10));
        this.player.hunger = Math.min(this.player.maxHunger, this.player.hunger + (item.hunger || 15));
        if (item.speedBoost) {
          this.player.speedBoostTimer = item.speedBoost;
        }
        ADV.audio.eat();
        this.ui.flashScreen('rgba(126, 231, 135, 0.22)');
        this.ui.toast(`${item.icon} ${item.name}을(를) 먹었습니다! (+${item.heal} 체력)`);
      }
    }

    // Find closest target in front of camera crosshair
    _findLookTarget() {
      const origin = this.camera.position;
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);

      let best = null;
      let bestDist = Infinity;

      const checkObj = (x, y, z, radius, maxRange, payload) => {
        const vx = x - origin.x;
        const vy = y - origin.y;
        const vz = z - origin.z;
        const dist = Math.hypot(vx, vy, vz);
        if (dist > maxRange || dist < 0.2) return;
        const proj = vx * dir.x + vy * dir.y + vz * dir.z;
        if (proj < 0) return;
        const perpSq = dist * dist - proj * proj;
        if (perpSq <= radius * radius && dist < bestDist) {
          bestDist = dist;
          best = { ...payload, dist };
        }
      };

      // Check Monsters (longer reach when wielding Spear or Poseidon Trident!)
      const heldIdNow = this.getSelectedItemId();
      const monsterRange = heldIdNow === 'trident' ? 8.0 : (heldIdNow === 'spear' ? 7.6 : 5.5);
      for (const m of this.entities.monsters) {
        if (!m.alive) continue;
        const rad = m.kind === 'leviathan_boss' ? 5.2 : (m.isBoss ? 2.5 : 1.35);
        const cy = m.kind === 'leviathan_boss' ? 4.2 : (m.isBoss ? 2.5 : 1.25);
        const rng = m.kind === 'leviathan_boss' ? Math.max(monsterRange, 10.5) : monsterRange;
        checkObj(m.x, m.y + cy, m.z, rad, rng, {
          targetType: 'monster',
          monster: m,
        });
      }

      // Check Multiplayer Remote Players for PvP Combat!
      if (this.multiplayer && this.multiplayer.connected) {
        for (const rp of this.multiplayer.remotes.values()) {
          if ((rp.hp || 0) <= 0) continue;
          checkObj(rp.x, rp.y + 1.15, rp.z, 0.95, monsterRange, {
            targetType: 'remote_player',
            remotePlayer: rp,
          });
        }
      }

      // Check NPCs
      for (const npc of this.entities.npcs) {
        checkObj(npc.x, npc.y + 1.3, npc.z, 1.15, 5.2, {
          targetType: 'npc',
          npc,
        });
      }

      // Check Mysterious Deer ("신비의 사슴")
      for (const deer of this.entities.deers) {
        if (deer.mounted) continue;
        checkObj(deer.x, deer.y + 1.6, deer.z, 1.65, 6.0, {
          targetType: 'deer',
          deer,
        });
      }

      // Check Chests & World Workbenches
      for (const it of this.interactables) {
        if (it.kind === 'chest' && !it.opened) {
          checkObj(it.x, it.y + 0.55, it.z, 1.15, 4.8, {
            targetType: 'chest',
            chest: it,
          });
        } else if (it.kind === 'workbench') {
          checkObj(it.x, it.y + 0.85, it.z, 1.35, 5.2, {
            targetType: 'workbench',
            workbench: it,
          });
        }
      }

      // Check Placed Chairs & Player-Built Workbenches
      for (const b of this.buildingSystem.placed) {
        if (b.type === 'chair') {
          checkObj(b.x, b.y + 0.7, b.z, 1.0, 4.4, {
            targetType: 'chair',
            building: b,
          });
        } else if (b.type === 'workbench') {
          checkObj(b.x, b.y + 0.85, b.z, 1.35, 5.2, {
            targetType: 'workbench',
            building: b,
          });
        }
      }

      // Check Gatherables
      for (const g of this.gatherables) {
        if (!g.active) continue;
        const cy = g.kind.startsWith('tree') ? g.y + 2.0 : g.y + 0.75;
        checkObj(g.x, cy, g.z, g.radius + 0.45, 5.4, {
          targetType: 'gatherable',
          gatherable: g,
        });
      }

      return best;
    }

    _isNearLakeWater() {
      const p = this.player.pos;
      return ADV.terrain.lakeFactor(p.x, p.z) < 1.18 || this.player.inWater;
    }

    _placeHeldObject(heldId, heldItem) {
      this.actionCooldown = 0.22;
      if (!this.buildingSystem.validPlacement) {
        if (!this.buildingSystem.inBuildZone) {
          this.ui.toast('🚫 건축은 "🏠 집 지을 수 있는 곳" 구역에서만 할 수 있습니다! (M 지도로 확인)');
        } else {
          this.ui.toast('❌ 이곳에는 설치할 수 없습니다!');
        }
        return;
      }
      const pos = this.buildingSystem.ghostPos;
      const isRawBlock = !!heldItem.placeableBlock;
      const buildType = isRawBlock ? ('block_' + heldItem.placeableBlock) : heldItem.buildType;
      const extra = heldItem.buildType === 'custom'
        ? { customId: heldItem.customId, voxels: heldItem.voxels }
        : null;

      const placedRec = this.buildingSystem.place(buildType, pos.x, pos.y, pos.z, this.buildingSystem.rotation, false, extra);
      if (this.multiplayer) this.multiplayer.broadcastBuilding(placedRec);
      this.removeItem(heldId, 1);
      this.gainXp(isRawBlock ? 6 : 12);

      if (isRawBlock) {
        this.state.stats.blocksPlaced = (this.state.stats.blocksPlaced || 0) + 1;
      } else if (heldItem.buildType === 'house_flag') {
        this.state.homeFlag = { x: pos.x, y: pos.y, z: pos.z };
        this.ui.toast('🚩 집 깃발을 세웠습니다! 이제 지도에 표시되고 빠른 이동이 가능합니다!');
      } else {
        this.ui.toast(`🏗️ ${heldItem.name}을(를) 설치했습니다!`);
      }
      this.ui.renderQuests();
    }

    _handlePrimaryAction() {
      if (this.actionCooldown > 0) return;
      const heldId = this.getSelectedItemId();
      const heldItem = heldId ? ADV.ITEMS[heldId] : null;

      // 1. Building Placement (Preset Buildings & Custom 3D Objects)
      if (heldItem && heldItem.category === 'building') {
        this._placeHeldObject(heldId, heldItem);
        return;
      }

      // 2. Eating Food or Drinking Water Bucket
      if (heldItem && (heldItem.category === 'food' || heldId === 'water_bucket')) {
        this.actionCooldown = 0.35;
        this.player.triggerSwing();
        this.consumeItem(heldId);
        return;
      }

      // 3. Bucket Water Scooping
      if (heldId === 'bucket' && this._isNearLakeWater()) {
        this.actionCooldown = 0.4;
        this.player.triggerSwing();
        this.removeItem('bucket', 1);
        this.addItem('water_bucket', 1);
        this.state.stats.scoopedWater = true;
        ADV.audio.splash();
        this.ui.toast('💧 양동이에 시원한 물을 퍼올렸습니다!');
        this.ui.renderQuests();
        return;
      }

      // 3b. Fishing Rod Casting & Reeling ("낚싯대")
      if (heldId === 'fishing_rod') {
        this._handleFishingAction();
        return;
      }

      // 3c. Put Saddle onto Mysterious Deer by Left-Click!
      if (heldId === 'saddle') {
        const tDeer = this._findLookTarget();
        if (tDeer && tDeer.targetType === 'deer') {
          this._interactDeer(tDeer.deer);
          return;
        }
      }

      // 4. Bow Shooting ("활")
      const atkMul = this.getAttackMultiplier();
      if (heldId === 'bow') {
        this.actionCooldown = 0.42;
        this.player.triggerRecoil();
        ADV.audio.bowShoot();
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const start = this.camera.position.clone().addScaledVector(dir, 0.85);
        start.y -= 0.08;
        this.entities.fireArrow(start, dir, Math.round(heldItem.damage * atkMul));
        return;
      }

      // 4b. Magic Staff ("신비의 지팡이")
      if (heldId === 'staff') {
        this.actionCooldown = 0.46;
        this.player.triggerSwing();
        ADV.audio.magicCast();
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const start = this.camera.position.clone().addScaledVector(dir, 0.9);
        start.y -= 0.08;
        this.entities.fireMagicOrb(start, dir, Math.round(heldItem.damage * atkMul));
        return;
      }

      // 4c. Throwable Bomb ("폭탄")
      if (heldId === 'bomb') {
        this.actionCooldown = 0.55;
        this.removeItem('bomb', 1);
        this.player.triggerSwing();
        ADV.audio.bombThrow();
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const start = this.camera.position.clone().addScaledVector(dir, 0.9);
        this.entities.throwBomb(start, dir, Math.round(heldItem.damage * atkMul));
        return;
      }

      // 4d. Harpoon Gun ("작살총" — heavy barbed spear, +50% damage vs Sea Monsters!)
      if (heldId === 'harpoon') {
        this.actionCooldown = 0.56;
        this.player.triggerRecoil();
        ADV.audio.harpoonFire();
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const start = this.camera.position.clone().addScaledVector(dir, 0.9);
        this.entities.fireHarpoon(start, dir, Math.round(heldItem.damage * atkMul));
        return;
      }

      // 4e. Water Cannon ("물대포" — crashing tidal wave AoE blast!)
      if (heldId === 'water_cannon') {
        this.actionCooldown = 0.62;
        this.player.triggerRecoil();
        ADV.audio.waterBlast();
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const start = this.camera.position.clone().addScaledVector(dir, 0.95);
        this.entities.fireWaterCannon(start, dir, Math.round(heldItem.damage * atkMul));
        return;
      }

      // 5. All Firearms (권총, 산탄총, 소총, 기관단총, 저격총 — all require "총알" ammo!)
      if (heldItem && heldItem.toolType === 'gun') {
        const ammo = this.state.inventory.bullet || 0;
        if (ammo <= 0) {
          this.actionCooldown = 0.32;
          ADV.audio.emptyClick();
          this.ui.toast('💥 총알이 없습니다! (C 조합대에서 철광석 1 + 돌 1로 총알 6발 제작)');
          return;
        }
        this.actionCooldown = heldItem.fireRate || 0.36;
        this.removeItem('bullet', 1);
        this.player.triggerRecoil();
        ADV.audio.gunshot(heldId);

        const baseDir = new THREE.Vector3();
        this.camera.getWorldDirection(baseDir);
        const scoped = this.player.isAiming;
        const muzzle = this.camera.position.clone().addScaledVector(baseDir, 0.9);
        if (!scoped) muzzle.y -= 0.09;

        const pellets = heldItem.pellets || 1;
        const spread = (heldItem.spread || 0) * (scoped ? 0.55 : 1.0);
        const bonus = scoped ? (heldId === 'sniper' ? 1.47 : 1.35) : 1.0;
        const dmg = Math.round(heldItem.damage * bonus * atkMul);
        const bulletSpd = heldId === 'sniper' ? 130 : (scoped ? 96 : 74);

        for (let p = 0; p < pellets; p++) {
          const d = baseDir.clone();
          if (spread > 0) {
            d.x += (Math.random() - 0.5) * spread;
            d.y += (Math.random() - 0.5) * spread;
            d.z += (Math.random() - 0.5) * spread;
            d.normalize();
          }
          this.entities.fireBullet(muzzle.clone(), d, dmg, bulletSpd);
        }
        return;
      }

      // 6. Melee Swing (Attack Monster or Harvest Gatherable; if holding raw block & not aiming at anything, place block!)
      const target = this._findLookTarget();
      if (!target && heldItem && heldItem.placeableBlock) {
        this._placeHeldObject(heldId, heldItem);
        return;
      }

      // Weapon-specific attack speed (Dagger is super fast, Warhammer is heavy AoE!)
      this.actionCooldown = heldId === 'dagger' ? 0.14 : (heldId === 'hammer' ? 0.48 : 0.28);
      this.player.triggerSwing();

      // Warhammer AoE Slam hits ALL nearby monsters in front!
      if (heldId === 'hammer') {
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        const slamPt = this.camera.position.clone().addScaledVector(dir, 2.8);
        let hitAny = false;
        for (const m of this.entities.monsters) {
          if (!m.alive) continue;
          const dist = Math.hypot(m.x - slamPt.x, m.z - slamPt.z);
          if (dist < 4.5) {
            const kDir = new THREE.Vector3(m.x - this.player.pos.x, 0, m.z - this.player.pos.z).normalize().multiplyScalar(1.8);
            this.entities.damageMonster(m, Math.round(heldItem.damage * atkMul), kDir, (mon) => this._onMonsterKilled(mon));
            hitAny = true;
          }
        }
        // Warhammer AoE Slam also strikes nearby Multiplayer Players!
        if (this.multiplayer && this.multiplayer.connected && this.multiplayer.pvpEnabled) {
          for (const rp of this.multiplayer.remotes.values()) {
            if ((rp.hp || 0) <= 0) continue;
            const dist = Math.hypot(rp.x - slamPt.x, rp.z - slamPt.z);
            if (dist < 4.5) {
              const kDir = new THREE.Vector3(rp.x - this.player.pos.x, 0, rp.z - this.player.pos.z).normalize().multiplyScalar(1.8);
              this.multiplayer.attackRemotePlayer(rp, Math.round(heldItem.damage * atkMul), heldItem.name, kDir);
              hitAny = true;
            }
          }
        }
        ADV.audio.hammerSlam();
        this.entities.spawnParticles(new THREE.Vector3(slamPt.x, ADV.terrain.getHeight(slamPt.x, slamPt.z) + 0.4, slamPt.z), 0xffd166, 14, 8);
        if (!hitAny && target && target.targetType === 'gatherable') {
          this._hitGatherable(target.gatherable, heldItem);
        }
        return;
      }

      // Poseidon Trident ("포세이돈 삼지창") also launches a surging aqua wave bolt on every swing!
      if (heldId === 'trident') {
        const wDir = new THREE.Vector3();
        this.camera.getWorldDirection(wDir);
        const wStart = this.camera.position.clone().addScaledVector(wDir, 1.0);
        ADV.audio.waterBlast();
        this.entities.fireWaveBolt(wStart, wDir, Math.round(heldItem.damage * 0.8));
      }

      if (!target) {
        if (heldId !== 'trident') ADV.audio.slash();
        return;
      }

      if (target.targetType === 'remote_player') {
        const rp = target.remotePlayer;
        const dmg = Math.round((heldItem && heldItem.damage ? heldItem.damage : 10) * atkMul);
        const weaponName = heldItem ? `${heldItem.icon} ${heldItem.name}` : '✊ 맨손';
        if (heldId === 'coral_blade') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
        }
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        if (heldId === 'spear' || heldId === 'trident') dir.multiplyScalar(1.8);
        ADV.audio.slash();
        this.multiplayer.attackRemotePlayer(rp, dmg, weaponName, dir);
      } else if (target.targetType === 'monster') {
        let dmg = Math.round((heldItem && heldItem.damage ? heldItem.damage : 10) * atkMul);
        const mon = target.monster;
        if (mon.isAquatic && (heldId === 'trident' || heldId === 'coral_blade')) {
          dmg = Math.round(dmg * (heldId === 'trident' ? 1.5 : 1.4));
        }
        if (heldId === 'coral_blade') {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 3);
        }
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        if (heldId === 'spear' || heldId === 'trident') dir.multiplyScalar(1.9);
        ADV.audio.slash();
        this.entities.damageMonster(mon, dmg, dir, (m) => this._onMonsterKilled(m));
      } else if (target.targetType === 'gatherable') {
        this._hitGatherable(target.gatherable, heldItem);
      } else if (target.targetType === 'chest' || target.targetType === 'npc') {
        this._handleInteract();
      }
    }

    _hitGatherable(g, heldItem) {
      const tool = heldItem ? heldItem.toolType : null;
      const isMineral = g.kind === 'rock' || g.kind === 'ore' || g.kind === 'crystal';
      const isTree = g.kind.startsWith('tree');

      // Strictly require Pickaxe ("곡괭이") to mine any stone / iron ore / crystal mineral!
      if (isMineral && tool !== 'pickaxe') {
        ADV.audio.chop();
        this.ui.toast('⛏️ 광물(돌·철광석·신비의 결정)은 곡괭이로만 캘 수 있습니다! (C 조합대에서 제작)');
        return;
      }

      // Strictly require Axe ("도끼") to chop any tree!
      if (isTree && tool !== 'axe') {
        ADV.audio.chop();
        this.ui.toast('🪓 나무는 도끼로만 벨 수 있습니다! (C 조합대에서 나무 3 + 돌 2로 제작)');
        return;
      }

      const isRightTool = g.preferredTool && tool === g.preferredTool;
      const dmg = isRightTool ? 2 : 1;
      g.hp -= dmg;

      // Audio & Particles
      if (g.kind.startsWith('tree')) {
        ADV.audio.chop();
        this.entities.spawnParticles(new THREE.Vector3(g.x, g.y + 1.5, g.z), 0x8d5524, 7, 5);
      } else if (g.kind === 'rock' || g.kind === 'ore' || g.kind === 'crystal') {
        ADV.audio.mine();
        this.entities.spawnParticles(
          new THREE.Vector3(g.x, g.y + 0.9, g.z),
          g.kind === 'ore' ? 0xc0cbd6 : (g.kind === 'crystal' ? 0xb5179e : 0xadb5bd),
          8,
          6
        );
      } else {
        ADV.audio.pickup();
        this.entities.spawnParticles(new THREE.Vector3(g.x, g.y + 0.6, g.z), 0x7ee787, 6, 4);
      }

      // Shake feedback
      g.mesh.scale.setScalar(0.88);
      setTimeout(() => { if (g.mesh) g.mesh.scale.setScalar(1); }, 90);

      if (g.hp <= 0) {
        g.active = false;
        g.mesh.visible = false;
        g.respawnTimer = 42;
        this.state.stats.gathered = (this.state.stats.gathered || 0) + 1;
        if (g.kind === 'ore') {
          this.state.stats.oresMined = (this.state.stats.oresMined || 0) + 1;
        }

        const gained = [];
        for (const [k, v] of Object.entries(g.drops)) {
          this.addItem(k, v);
          gained.push(`${ADV.ITEMS[k].icon} ${ADV.ITEMS[k].name} +${v}`);
        }
        this.gainXp(g.kind === 'ore' || g.kind === 'crystal' ? 16 : 10);
        this.ui.toast(`획득: ${gained.join(', ')}`);
        this.ui.renderQuests();
      }
    }

    _interactDeer(deer) {
      const heldId = this.getSelectedItemId();
      if (!deer.saddled && heldId === 'saddle') {
        this.removeItem('saddle', 1);
        deer.saddled = true;
        const sm = deer.mesh.getObjectByName('deerSaddle');
        if (sm) sm.visible = true;
        ADV.audio.discover();
        this.entities.spawnParticles(new THREE.Vector3(deer.x, deer.y + 1.8, deer.z), 0xffe066, 20, 7);
        this.ui.toast(`🏇 ${deer.name}에게 안장을 씌웠습니다! 이제 F키로 타고 달릴 수 있습니다!`);
        return;
      }

      if (deer.saddled) {
        this.player.mountDeer(deer);
        return;
      }

      // Unsaddled wild deer: peaceful magical blessing + hint about saddle!
      if (deer.blessCooldown <= 0) {
        deer.blessCooldown = 45;
        this.player.hp = this.player.maxHp;
        this.player.stamina = 100;
        this.player.speedBoostTimer = 20;
        this.addItem('crystal', 1);
        this.addItem('berry', 2);
        ADV.audio.discover();
        this.entities.spawnParticles(new THREE.Vector3(deer.x, deer.y + 2.0, deer.z), 0x72efdd, 20, 6);
        this.ui.toast(`🦌 ${deer.name}의 축복! 체력 완전 회복 + 신비의 결정 1개 획득! (안장을 만들어 씌우면 탈 수 있어요!)`);
      } else {
        this.ui.toast(`🦌 ${deer.name}이(가) 반갑게 인사합니다! (C 조합대에서 🏇 안장을 만들어 씌우면 탈 수 있어요!)`);
      }
    }

    _handleInteract() {
      if (this.player.ridingDeer) {
        this.player.dismountDeer();
        return;
      }

      const heldId = this.getSelectedItemId();
      if (heldId === 'bucket' && this._isNearLakeWater()) {
        this._handlePrimaryAction();
        return;
      }

      const target = this._findLookTarget();
      if (!target) return;

      if (target.targetType === 'deer') {
        this._interactDeer(target.deer);
      } else if (target.targetType === 'npc') {
        this.ui.openNPCDialog(target.npc);
      } else if (target.targetType === 'chest') {
        const c = target.chest;
        if (c.opened) return;
        c.opened = true;
        this.state.openedChests[c.label] = true;
        const lid = c.mesh.getObjectByName('chestLid');
        if (lid) {
          lid.rotation.x = -1.1;
          lid.position.z = -0.35;
          lid.position.y = 1.05;
        }
        ADV.audio.discover();
        const gained = [];
        for (const [k, v] of Object.entries(c.loot)) {
          this.addItem(k, v);
          gained.push(`${ADV.ITEMS[k].icon} ${ADV.ITEMS[k].name} x${v}`);
        }
        this.ui.toast(`🎁 ${c.label}: ${gained.join(', ')}`);
      } else if (target.targetType === 'chair') {
        this.player.sitOn(target.building);
      } else if (target.targetType === 'workbench') {
        this.ui.openModal('craft-modal');
      }
    }

    _dismantleFrontBuilding() {
      const origin = this.camera.position;
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);

      let closest = null;
      let bestDist = 7.0;
      for (const b of this.buildingSystem.placed) {
        const vx = b.x - origin.x;
        const vy = (b.y + 1.1) - origin.y;
        const vz = b.z - origin.z;
        const dist = Math.hypot(vx, vy, vz);
        if (dist > bestDist) continue;
        const proj = vx * dir.x + vy * dir.y + vz * dir.z;
        if (proj < 0) continue;
        const perpSq = dist * dist - proj * proj;
        if (perpSq < 2.2 * 2.2) {
          bestDist = dist;
          closest = b;
        }
      }

      if (closest) {
        this.buildingSystem.removeRecord(closest);
        if (this.multiplayer) this.multiplayer.broadcastDismantle(closest);
        const refundId = closest.itemId || closest.type;
        if (ADV.ITEMS[refundId]) {
          this.addItem(refundId, 1);
        }
        if (closest.type === 'house_flag') {
          this.state.homeFlag = null;
        }
        ADV.audio.chop();
        const label = ADV.ITEMS[refundId] ? ADV.ITEMS[refundId].name : '물건';
        this.ui.toast(`♻️ ${label}을(를) 철거해 가방으로 회수했습니다.`);
        this.ui.renderQuests();
      }
    }

    _onMonsterKilled(monster) {
      this.state.stats.monstersKilled = (this.state.stats.monstersKilled || 0) + 1;
      if (monster.isBoss) {
        ADV.audio.discover();
        if (monster.kind === 'ore_boss') {
          this.gainXp(320);
          this.addItem('ore', 10);
          this.addItem('stone', 8);
          this.addItem('bomb', 4);
          this.addItem('steak', 3);
          this.ui.toast('🏆 거대 철광석 골렘 처치!! (+320 XP · 철광석 10 · 돌 8 · 폭탄 4!)');
        } else if (monster.kind === 'ruin_boss') {
          this.gainXp(280);
          this.addItem('bullet', 24);
          this.addItem('glass', 6);
          this.addItem('ore', 6);
          this.addItem('steak', 3);
          this.ui.toast('🏆 유령 기사단장 처치!! (+280 XP · 총알 24발 · 유리 6 · 철광석 6!)');
        } else if (monster.kind === 'mystic_boss') {
          this.gainXp(350);
          this.addItem('crystal', 8);
          this.addItem('ore', 6);
          this.addItem('grilled_fish', 3);
          this.addItem('cookie', 5);
          this.ui.toast('🏆 신비의 수정 수호룡 처치!! (+350 XP · 신비의 결정 8 · 철광석 6!)');
        } else if (monster.kind === 'kraken_boss') {
          this.gainXp(420);
          this.addItem('sea_scale', 10);
          this.addItem('fish', 6);
          this.addItem('crystal', 4);
          this.addItem('ore', 6);
          this.ui.toast('🏆 심해의 대왕 크라켄 처치!! (+420 XP · 바다 비늘 10 · 물고기 6 · 결정 4!)');
        } else if (monster.kind === 'leviathan_boss') {
          this.gainXp(650);
          this.addItem('sea_scale', 20);
          this.addItem('crystal', 12);
          this.addItem('ore', 15);
          this.addItem('bullet', 40);
          this.addItem('grilled_fish', 6);
          this.ui.toast('🏆⚡ 전설의 심해 거대 레비아탄 처치!! (+650 XP · 전설 보상 대량 획득!)');
        } else {
          this.gainXp(250);
          this.addItem('steak', 4);
          this.addItem('ore', 6);
          this.addItem('crystal', 3);
          this.addItem('cookie', 4);
          this.ui.toast('🏆 숲의 대왕 괴물을 물리쳤습니다! (+250 XP · 희귀 보상 획득!)');
        }
      } else if (monster.isAquatic) {
        const scQty = monster.kind === 'sea_serpent' ? 3 : 2;
        this.gainXp(65);
        this.addItem('fish', 2);
        this.addItem('sea_scale', scQty);
        this.ui.toast(`🌊 ${monster.name} 처치! (+65 XP · 물고기 +2, 바다 비늘 +${scQty})`);
      } else {
        this.gainXp(50);
        this.addItem('steak', 1);
        this.addItem('ore', 1);
        this.ui.toast(`⚔️ ${monster.name} 처치! (+50 XP · 스테이크 +1, 철광석 +1)`);
      }
      this.ui.renderQuests();
    }

    _onPlayerHit(damage, attackerName, opts = null) {
      if (this.player.hp <= 0) return;
      let finalDmg = damage;
      const isPvp = !!(opts && opts.isPvp);
      const weaponText = (opts && opts.weapon) ? `의 ${opts.weapon}` : '';

      if (this.player.isBlocking && this.hasActiveShield()) {
        finalDmg = Math.max(1, Math.round(damage * 0.2));
        ADV.audio.shieldBlock();
        this.ui.flashScreen('rgba(144, 224, 239, 0.3)');
        this.ui.toast(`🛡️ 왼손 방패로 ${attackerName}${weaponText} 공격을 막아냈습니다! (-${finalDmg})`);
      } else {
        ADV.audio.hurt();
        this.ui.flashScreen('rgba(230, 57, 70, 0.42)');
        if (isPvp) {
          this.ui.toast(`⚔️ ${attackerName}${weaponText} 공격에 맞았습니다! (-${finalDmg} HP)`);
        }
      }

      // Apply knockback on PvP hits!
      if (isPvp && opts) {
        const kbMul = (this.player.isBlocking && this.hasActiveShield()) ? 0.35 : 1.0;
        this.player.vel.x += (opts.kx || 0) * kbMul;
        this.player.vel.z += (opts.kz || 0) * kbMul;
        if (this.player.onGround) {
          this.player.vel.y = Math.max(this.player.vel.y, 3.2 * kbMul);
        }
      }

      this.player.hp = Math.max(0, this.player.hp - finalDmg);
      if (this.player.hp <= 0) {
        document.getElementById('death-reason').textContent = isPvp
          ? `⚔️ ${attackerName}님${weaponText} 공격으로 쓰러졌습니다.`
          : `${attackerName}의 공격으로 쓰러졌습니다.`;
        if (isPvp && this.multiplayer) {
          this.multiplayer.broadcastPvpKill(opts.attackerId, attackerName, opts.weapon || '공격');
        }
        this.ui.openModal('death-modal');
      }
    }

    respawnPlayer() {
      this.player.hp = this.player.maxHp;
      this.player.hunger = this.player.maxHunger;
      if (this.state.homeFlag) {
        this.player.teleport(this.state.homeFlag.x + 2, this.state.homeFlag.z + 2);
        this.ui.toast('🚩 내 집 깃발에서 다시 일어났습니다!');
      } else {
        const S = ADV.WORLD_SCALE || 1.45;
        this.player.teleport(-60 * S, 36 * S);
        this.ui.toast('⛵ 해변의 부서진 나무 배에서 다시 일어났습니다!');
      }
    }

    renderFullMap() {
      this.mapRenderer.renderFullMap({
        playerPos: this.player.pos,
        playerYaw: this.player.yaw,
        discovered: this.state.discovered,
        homeFlag: this.state.homeFlag,
        remotePlayers: this.multiplayer ? this.multiplayer.getRemotePlayersForMap() : [],
      });
    }

    saveGame() {
      const payload = {
        state: this.state,
        dayCount: this.dayCount,
        timeOfDay: this.timeOfDay,
        playerPos: { x: this.player.pos.x, z: this.player.pos.z, yaw: this.player.yaw },
        buildings: this.buildingSystem.serialize(),
        deers: this.entities.deers.map((d) => ({ id: d.id, x: d.x, z: d.z, saddled: d.saddled })),
      };
      try {
        localStorage.setItem(ADV.SAVE_KEY, JSON.stringify(payload));
      } catch (e) {
        // ignore quota errors
      }
    }

    loadGame() {
      let raw = null;
      try { raw = localStorage.getItem(ADV.SAVE_KEY); } catch (e) {}
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        if (data.state) this.state = { ...this.state, ...data.state };
        this.player.maxHp = 100 + ((this.state.level || 1) - 1) * 10;
        this.player.hp = Math.min(this.player.hp, this.player.maxHp);
        if (this.state.customItems) {
          for (const def of Object.values(this.state.customItems)) {
            ADV.ITEMS[def.id] = def;
          }
        }
        if (data.dayCount) this.dayCount = data.dayCount;
        if (typeof data.timeOfDay === 'number') this.timeOfDay = data.timeOfDay;
        if (data.playerPos) {
          this.player.teleport(data.playerPos.x, data.playerPos.z);
          this.player.yaw = data.playerPos.yaw || 0;
        }
        this.buildingSystem.clearAll();
        if (Array.isArray(data.buildings)) {
          for (const b of data.buildings) {
            const extra = b.type === 'custom' ? { customId: b.customId, voxels: b.voxels } : null;
            this.buildingSystem.place(b.type, b.x, b.y, b.z, b.rotY, true, extra);
          }
        }
        if (Array.isArray(data.deers)) {
          for (const sd of data.deers) {
            const targetD = this.entities.deers.find((d) => d.id === sd.id);
            if (targetD) {
              targetD.saddled = !!sd.saddled;
              if (sd.saddled) {
                targetD.x = sd.x;
                targetD.z = sd.z;
                targetD.y = ADV.terrain.getHeight(sd.x, sd.z);
              }
            }
          }
        }
        // Restore opened chests
        for (const it of this.interactables) {
          if (it.kind === 'chest' && this.state.openedChests && this.state.openedChests[it.label]) {
            it.opened = true;
            const lid = it.mesh.getObjectByName('chestLid');
            if (lid) {
              lid.rotation.x = -1.1;
              lid.position.z = -0.35;
              lid.position.y = 1.05;
            }
          }
        }
      } catch (e) {
        // ignore corrupt save
      }
    }

    _updateSkyAndAtmosphere(dt) {
      // Gentle day/night cycle (~6 minutes per full day)
      if (this.started && !this.ui.activeModal) {
        this.timeOfDay += dt / 360;
        if (this.timeOfDay >= 1) {
          this.timeOfDay -= 1;
          this.dayCount += 1;
        }
      }

      const angle = (this.timeOfDay - 0.25) * Math.PI * 2;
      const sunY = Math.sin(angle);
      const sunX = Math.cos(angle);
      const dist = 540;

      const sunDir = new THREE.Vector3(sunX, sunY, -0.35).normalize();
      this.moonMesh.position.set(-sunX * dist, -sunY * dist, 120);
      this.moonMesh.visible = sunY < 0.15;

      this.sunLight.position.set(sunX * 140, Math.max(25, sunY * 140), 50);

      // Photorealistic Day / Sunset / Night transitions
      const dayFactor = Math.max(0, Math.min(1, (sunY + 0.12) / 0.34));
      const sunsetFactor = sunY > -0.14 && sunY < 0.28
        ? Math.sin(((sunY + 0.14) / 0.42) * Math.PI)
        : 0;

      const fogCol = new THREE.Color(0xcdeaff);
      const sunCol = new THREE.Color(0xfff5dc);
      const ambSky = new THREE.Color(0x9bd2f2);
      const ambGround = new THREE.Color(0x4a4236);

      if (dayFactor < 0.99) {
        const nightFog = new THREE.Color(0x111f38);
        const sunsetFog = new THREE.Color(0xf2a56e);
        fogCol.copy(nightFog).lerp(new THREE.Color(0xcdeaff), dayFactor).lerp(sunsetFog, sunsetFactor * 0.65);
        sunCol.setHex(0x9ec5ff).lerp(new THREE.Color(0xfff5dc), dayFactor).lerp(new THREE.Color(0xff9b4a), sunsetFactor * 0.8);
        ambSky.setHex(0x283e66).lerp(new THREE.Color(0x9bd2f2), dayFactor);
        ambGround.setHex(0x161b26).lerp(new THREE.Color(0x4a4236), dayFactor);
      }

      const sunInt = 0.28 + dayFactor * 0.92;
      this.sunLight.color.copy(sunCol);
      this.sunLight.intensity = sunInt;
      this.hemiLight.intensity = 0.38 + dayFactor * 0.42;

      // Subtle Biome Atmosphere Tint
      const biomeTint = new THREE.Color(0xffffff);
      let biomeAmt = 0.0;
      if (this.currentZoneId === 'monster_forest') {
        biomeTint.setHex(0x3a2c54);
        biomeAmt = 0.42;
        fogCol.lerp(biomeTint, 0.38);
      } else if (this.currentZoneId === 'mystic_forest') {
        biomeTint.setHex(0x36c7bd);
        biomeAmt = 0.26;
        fogCol.lerp(biomeTint, 0.22);
      }

      if (this.skySystem) {
        this.skySystem.skyDome.position.copy(this.camera.position);
        this.skySystem.stars.position.copy(this.camera.position);
        const u = this.skySystem.skyMat.uniforms;
        u.uTime.value = this.elapsed;
        u.uSunDir.value.copy(sunDir);
        u.uSunColor.value.copy(sunCol);
        u.uSunStrength.value = Math.max(0, Math.min(1, (sunY + 0.1) * 3.5));
        u.uDayFactor.value = dayFactor;
        u.uSunsetFactor.value = sunsetFactor;
        u.uBiomeTint.value.copy(biomeTint);
        u.uBiomeAmt.value = biomeAmt;
        this.skySystem.starMat.opacity = sunY < 0.05 ? Math.min(0.95, (0.05 - sunY) * 4.5) : 0;
      }

      // Sync Photorealistic Terrain Shader Uniforms
      if (this.terrainUniforms) {
        this.terrainUniforms.uSunDir.value.copy(sunDir);
        this.terrainUniforms.uSunColor.value.copy(sunCol);
        this.terrainUniforms.uSunInt.value = sunInt;
        this.terrainUniforms.uAmbSky.value.copy(ambSky);
        this.terrainUniforms.uAmbGround.value.copy(ambGround);
        this.terrainUniforms.uFogColor.value.copy(fogCol);
      }

      // Sync Photorealistic Ocean & Lake Fresnel Water Shader Uniforms
      for (const wu of [this.oceanUniforms, this.lakeUniforms]) {
        if (!wu) continue;
        wu.uTime.value = this.elapsed;
        wu.uSunDir.value.copy(sunDir);
        wu.uSunColor.value.copy(sunCol);
        wu.uSunInt.value = sunInt;
        wu.uDayFactor.value = dayFactor;
        wu.uFogColor.value.copy(fogCol);
      }

      this.scene.background.copy(fogCol);
      this.scene.fog.color.copy(fogCol);
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsed += dt;

      const paused = !this.started || !!this.ui.activeModal;

      if (this.actionCooldown > 0) this.actionCooldown -= dt;

      // Animate Realistic Ocean Waves, Shoreline Foam, Seagulls, Campfire, Fireflies
      this._updateSkyAndAtmosphere(dt);
      if (this.foamMesh) {
        this.foamMesh.material.opacity = 0.30 + Math.sin(this.elapsed * 2.2) * 0.16;
      }
      for (const b of this.seagulls) {
        const a = this.elapsed * b.speed + b.phase;
        b.mesh.position.set(
          b.cx + Math.cos(a) * b.radius,
          b.alt + Math.sin(this.elapsed * 1.6 + b.phase) * 1.2,
          b.cz + Math.sin(a) * b.radius
        );
        b.mesh.rotation.y = -a;
        const flap = Math.sin(this.elapsed * 6.5 + b.phase) * 0.42;
        b.wingL.rotation.z = flap;
        b.wingR.rotation.z = -flap;
      }
      if (this.villageRefs && this.villageRefs.flame) {
        this.villageRefs.flame.scale.y = 0.85 + Math.sin(this.elapsed * 14) * 0.22;
        this.villageRefs.fireLight.intensity = 1.2 + Math.sin(this.elapsed * 11) * 0.3;
      }
      for (const ff of this.fireflies) {
        ff.mesh.position.x = ff.baseX + Math.sin(this.elapsed * 1.3 + ff.phase) * 1.4;
        ff.mesh.position.y = ff.baseY + Math.cos(this.elapsed * 1.9 + ff.phase) * 0.7;
        ff.mesh.position.z = ff.baseZ + Math.cos(this.elapsed * 1.1 + ff.phase) * 1.4;
      }
      for (const c of this.clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 240) c.mesh.position.x = -240;
      }

      // Respawn depleted gatherables
      for (const g of this.gatherables) {
        if (!g.active) {
          g.respawnTimer -= dt;
          if (g.respawnTimer <= 0) {
            g.active = true;
            g.hp = g.maxHp;
            g.mesh.visible = true;
          }
        }
      }

      if (!paused) {
        const heldId = this.getSelectedItemId();
        const heldDef = heldId ? ADV.ITEMS[heldId] : null;
        const canControl = this.player.isLocked || (this.mobile && this.mobile.enabled);
        if (this.mouseLeftDown && canControl && heldDef && heldDef.autoFire && this.actionCooldown <= 0) {
          this._handlePrimaryAction();
        }
        if (this.mobile) this.mobile.updateButtonLabels();
        const hasLeftShield = (this.state.inventory.shield || 0) > 0 && !!this.state.leftHandShield;
        this.player.setHeldItem(heldId, hasLeftShield);
        this.player.update(dt, false, this.buildingSystem.placed, this.worldColliders);

        this.buildingSystem.updateGhost(heldId, this.camera);
        this.buildingSystem.update(dt, this.elapsed);

        this.entities.update(
          dt,
          this.elapsed,
          this.player.pos,
          this.currentZoneId,
          this.buildingSystem.placed,
          (dmg, name) => this._onPlayerHit(dmg, name),
          (m) => this._onMonsterKilled(m),
          this.fishing.active ? this.fishing.pos : null
        );
        this._updateFishing(dt);
        if (this.multiplayer) this.multiplayer.update(dt, this.elapsed);

        // Zone detection & discovery banner!
        const zoneId = ADV.terrain.getZoneAt(this.player.pos.x, this.player.pos.z);
        if (zoneId !== this.currentZoneId && ADV.ZONES[zoneId]) {
          this.currentZoneId = zoneId;
          const zObj = ADV.ZONES[zoneId];
          this.ui.showZoneBanner(zObj);
          if (!this.state.discovered[zoneId]) {
            this.state.discovered[zoneId] = true;
            this.gainXp(45);
            ADV.audio.discover();
            this.ui.toast(`🗺️ 새로운 구역 발견: ${zObj.icon} ${zObj.name}! (+45 XP)`);
            this.ui.renderQuests();
          }
        }

        // Interaction Prompt under Crosshair
        const target = this._findLookTarget();
        if (heldId === 'bucket' && this._isNearLakeWater()) {
          this.ui.setInteractPrompt('💧 좌클릭 / F — 양동이로 호수 물 퍼오기');
        } else if (target) {
          if (target.targetType === 'deer') {
            const d = target.deer;
            if (!d.saddled && heldId === 'saddle') {
              this.ui.setInteractPrompt(`🏇 [F / 좌클릭] ${d.name}에게 안장 씌우기!`);
            } else if (d.saddled) {
              this.ui.setInteractPrompt(`🦌 [F] ${d.name} 올라타기!`);
            } else {
              this.ui.setInteractPrompt(`✨ [F] ${d.name}과 교감하기 (안장 제작 시 탑승 가능!)`);
            }
          } else if (target.targetType === 'npc') {
            this.ui.setInteractPrompt(`💬 [F] ${target.npc.name}와(과) 대화하기`);
          } else if (target.targetType === 'chest') {
            this.ui.setInteractPrompt(`🎁 [F] ${target.chest.label} 열기`);
          } else if (target.targetType === 'chair') {
            this.ui.setInteractPrompt('🪑 [F] 의자에 앉아 체력 회복하기');
          } else if (target.targetType === 'workbench') {
            this.ui.setInteractPrompt('🛠️ [F] 작업대 열기 (직접 조합 & 3D 물건 만들기)');
          } else if (target.targetType === 'remote_player') {
            const rp = target.remotePlayer;
            const pvpOn = this.multiplayer && this.multiplayer.pvpEnabled;
            this.ui.setInteractPrompt(
              pvpOn
                ? `⚔️ [Lv.${rp.level}] ${rp.name} (HP ${Math.ceil(rp.hp)}/${rp.maxHp}) — 좌클릭으로 공격!`
                : `🛡️ [Lv.${rp.level}] ${rp.name} (평화 모드 · PvP 꺼짐)`
            );
          } else if (target.targetType === 'monster') {
            this.ui.setInteractPrompt(`⚔️ ${target.monster.name} (HP ${Math.ceil(target.monster.hp)}/${target.monster.maxHp})`);
          } else if (target.targetType === 'gatherable') {
            const g = target.gatherable;
            const isMineral = g.kind === 'rock' || g.kind === 'ore' || g.kind === 'crystal';
            const isTree = g.kind.startsWith('tree');
            const heldTool = heldId && ADV.ITEMS[heldId] ? ADV.ITEMS[heldId].toolType : null;
            if (isMineral && heldTool !== 'pickaxe') {
              this.ui.setInteractPrompt(`🔒 ${g.label} — ⛏️ 곡괭이를 들어야 캘 수 있습니다!`);
            } else if (isTree && heldTool !== 'axe') {
              this.ui.setInteractPrompt(`🔒 ${g.label} — 🪓 도끼를 들어야 벨 수 있습니다!`);
            } else {
              this.ui.setInteractPrompt(g.label);
            }
          }
        } else {
          this.ui.setInteractPrompt('');
        }

        // HUD & Minimap Updates
        this.ui.updateStats(
          this.player,
          this.dayCount,
          this.timeOfDay,
          this.currentZoneId,
          Object.keys(this.state.discovered).length
        );

        this.minimapTimer += dt;
        if (this.minimapTimer > 0.12) {
          this.minimapTimer = 0;
          this.mapRenderer.renderMinimap({
            playerPos: this.player.pos,
            playerYaw: this.player.yaw,
            discovered: this.state.discovered,
            homeFlag: this.state.homeFlag,
            remotePlayers: this.multiplayer ? this.multiplayer.getRemotePlayersForMap() : [],
          });
        }

        // Auto-save every 30s
        this.autoSaveTimer += dt;
        if (this.autoSaveTimer > 30) {
          this.autoSaveTimer = 0;
          this.saveGame();
        }
      } else if (!this.started) {
        // Gentle cinematic orbit over the expanded island & broken boat on Start Screen!
        const S = ADV.WORLD_SCALE || 1.45;
        const t = this.elapsed * 0.16;
        this.camera.position.set(-56 * S + Math.cos(t) * 38, 28, 36 * S + Math.sin(t) * 38);
        this.camera.lookAt(-24 * S, 5, 24 * S);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  function initGameBootstrap() {
    const statusEl = document.getElementById('boot-status');
    const btnStart = document.getElementById('btn-start-game');
    let pendingAutoStart = false;
    let waitTicks = 0;

    const setBootStatus = (msg, isError = false) => {
      if (!statusEl) return;
      if (!msg) {
        statusEl.classList.add('hidden');
        statusEl.classList.remove('error');
        statusEl.textContent = '';
      } else {
        statusEl.textContent = msg;
        statusEl.classList.remove('hidden');
        statusEl.classList.toggle('error', !!isError);
      }
    };

    // If user taps Start while 3D engine is still finishing its first-second CDN load, queue it!
    const earlyClickHandler = () => {
      if (window.game) return;
      pendingAutoStart = true;
      setBootStatus('⏳ 3D 섬을 불러오는 중입니다... 잠시만 기다려 주세요!');
    };
    if (btnStart) btnStart.addEventListener('click', earlyClickHandler);

    function boot() {
      if (typeof THREE === 'undefined') {
        waitTicks++;
        if (waitTicks === 5) {
          setBootStatus('⏳ 3D 엔진(Three.js)을 불러오는 중입니다...');
        }
        if (waitTicks === 35) {
          // Extra fallback CDN attempt if initial script stalled
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
          document.head.appendChild(s);
          setBootStatus('⏳ 백업 서버에서 3D 엔진을 불러오는 중입니다...');
        }
        if (waitTicks > 100) {
          setBootStatus('❌ 3D 엔진(Three.js)을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침(F5) 해주세요.', true);
          return;
        }
        setTimeout(boot, 120);
        return;
      }

      if (btnStart) btnStart.removeEventListener('click', earlyClickHandler);
      try {
        window.game = new AdventureGame();
        setBootStatus('');
        if (pendingAutoStart) {
          window.game.startFreshIfNeeded();
          window.game.ui.toast('⛵ 부서진 배에서 깨어났습니다! 탐험을 시작하세요!');
          if (!(window.game.mobile && window.game.mobile.enabled)) {
            window.game.player.requestLock();
          }
        }
      } catch (err) {
        console.error('[Adventure3D] Boot failed:', err);
        setBootStatus('❌ 게임 시작 오류: ' + (err && err.message ? err.message : String(err)) + ' (Ctrl+F5 새로고침 또는 모든 js 파일 업로드 확인)', true);
      }
    }

    boot();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initGameBootstrap);
  } else {
    initGameBootstrap();
  }
})();
