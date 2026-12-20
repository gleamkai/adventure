(function () {
  window.ADV = window.ADV || {};

  // Starter voxel templates so players can either build from scratch or customize a base!
  const TEMPLATES = {
    clear: [],
    chair: [
      { x: 1, y: 0, z: 1, mat: 'wood' }, { x: 3, y: 0, z: 1, mat: 'wood' },
      { x: 1, y: 0, z: 3, mat: 'wood' }, { x: 3, y: 0, z: 3, mat: 'wood' },
      { x: 1, y: 1, z: 1, mat: 'wood' }, { x: 2, y: 1, z: 1, mat: 'wood' }, { x: 3, y: 1, z: 1, mat: 'wood' },
      { x: 1, y: 1, z: 2, mat: 'wood' }, { x: 2, y: 1, z: 2, mat: 'wood' }, { x: 3, y: 1, z: 2, mat: 'wood' },
      { x: 1, y: 1, z: 3, mat: 'wood' }, { x: 2, y: 1, z: 3, mat: 'wood' }, { x: 3, y: 1, z: 3, mat: 'wood' },
      { x: 1, y: 2, z: 1, mat: 'wood' }, { x: 2, y: 2, z: 1, mat: 'wood' }, { x: 3, y: 2, z: 1, mat: 'wood' },
      { x: 1, y: 3, z: 1, mat: 'wood' }, { x: 2, y: 3, z: 1, mat: 'wood' }, { x: 3, y: 3, z: 1, mat: 'wood' },
    ],
    table: [
      { x: 0, y: 0, z: 1, mat: 'wood' }, { x: 4, y: 0, z: 1, mat: 'wood' },
      { x: 0, y: 0, z: 3, mat: 'wood' }, { x: 4, y: 0, z: 3, mat: 'wood' },
      { x: 0, y: 1, z: 1, mat: 'wood' }, { x: 4, y: 1, z: 1, mat: 'wood' },
      { x: 0, y: 1, z: 3, mat: 'wood' }, { x: 4, y: 1, z: 3, mat: 'wood' },
      { x: 0, y: 2, z: 1, mat: 'wood' }, { x: 1, y: 2, z: 1, mat: 'wood' }, { x: 2, y: 2, z: 1, mat: 'wood' }, { x: 3, y: 2, z: 1, mat: 'wood' }, { x: 4, y: 2, z: 1, mat: 'wood' },
      { x: 0, y: 2, z: 2, mat: 'wood' }, { x: 1, y: 2, z: 2, mat: 'wood' }, { x: 2, y: 2, z: 2, mat: 'wood' }, { x: 3, y: 2, z: 2, mat: 'wood' }, { x: 4, y: 2, z: 2, mat: 'wood' },
      { x: 0, y: 2, z: 3, mat: 'wood' }, { x: 1, y: 2, z: 3, mat: 'wood' }, { x: 2, y: 2, z: 3, mat: 'wood' }, { x: 3, y: 2, z: 3, mat: 'wood' }, { x: 4, y: 2, z: 3, mat: 'wood' },
    ],
    lantern: [
      { x: 2, y: 0, z: 2, mat: 'stone' },
      { x: 1, y: 0, z: 2, mat: 'stone' }, { x: 3, y: 0, z: 2, mat: 'stone' },
      { x: 2, y: 0, z: 1, mat: 'stone' }, { x: 2, y: 0, z: 3, mat: 'stone' },
      { x: 2, y: 1, z: 2, mat: 'wood' },
      { x: 2, y: 2, z: 2, mat: 'glass' },
      { x: 2, y: 3, z: 2, mat: 'ore' },
      { x: 2, y: 4, z: 2, mat: 'stone' },
    ],
  };

  class ObjectMakerStudio {
    constructor(game) {
      this.game = game;
      this.gridSize = 5;
      this.voxels = new Map(); // key "x,y,z" -> { x, y, z, mat, mesh }
      this.selectedMat = 'wood';
      this.selectedIcon = '🧩';
      this.toolMode = 'add'; // 'add' | 'erase'
      this.orbitAngle = 0.72;
      this.orbitPitch = 0.58;
      this.isDragging = false;
      this.lastMouse = { x: 0, y: 0 };
      this.initialized = false;
      this.animId = null;
    }

    init() {
      if (this.initialized) return;
      this.initialized = true;

      this.canvas = document.getElementById('maker-canvas');
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x16243a);

      this.camera = new THREE.PerspectiveCamera(45, this.canvas.width / this.canvas.height, 0.1, 100);
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
      this.renderer.setSize(this.canvas.width, this.canvas.height, false);

      this.scene.add(new THREE.HemisphereLight(0xeef8ff, 0x3b4d63, 0.9));
      const dir = new THREE.DirectionalLight(0xfff5db, 0.95);
      dir.position.set(8, 14, 10);
      this.scene.add(dir);

      // Base 5x5 grid floor
      const gridHelper = new THREE.GridHelper(5, 5, 0xffd166, 0x4b6584);
      gridHelper.position.set(2, 0.002, 2);
      this.scene.add(gridHelper);

      const basePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 5),
        new THREE.MeshBasicMaterial({ color: 0x1e324d, side: THREE.DoubleSide })
      );
      basePlane.rotation.x = -Math.PI / 2;
      basePlane.position.set(2, 0, 2);
      basePlane.name = 'makerFloor';
      this.scene.add(basePlane);
      this.basePlane = basePlane;

      this.voxelGroup = new THREE.Group();
      this.scene.add(this.voxelGroup);

      // Hover highlight box
      this.hoverBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.03, 1.03, 1.03),
        new THREE.MeshBasicMaterial({ color: 0x72efdd, wireframe: true })
      );
      this.hoverBox.visible = false;
      this.scene.add(this.hoverBox);

      this.raycaster = new THREE.Raycaster();
      this._bindUI();
      this._updateCamera();
    }

    _bindUI() {
      // Canvas mouse controls (Left-click: add/erase, Right-drag: orbit)
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button === 2) {
          this.isDragging = true;
          this.lastMouse = { x: e.clientX, y: e.clientY };
        } else if (e.button === 0) {
          this._handleCanvasClick(e, e.shiftKey || this.toolMode === 'erase');
        }
      });

      // Touch support in 3D Custom Object Maker Studio (1-finger tap places/erases, drag orbits!)
      let touchMoved = false;
      let touchStart = { x: 0, y: 0 };
      this.canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        touchStart = { x: t.clientX, y: t.clientY };
        this.lastMouse = { x: t.clientX, y: t.clientY };
        touchMoved = false;
      }, { passive: false });

      this.canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - this.lastMouse.x;
        const dy = t.clientY - this.lastMouse.y;
        this.lastMouse = { x: t.clientX, y: t.clientY };
        if (Math.hypot(t.clientX - touchStart.x, t.clientY - touchStart.y) > 10) {
          touchMoved = true;
          this.orbitAngle -= dx * 0.014;
          this.orbitPitch = Math.max(0.22, Math.min(1.35, this.orbitPitch + dy * 0.012));
          this._updateCamera();
        }
      }, { passive: false });

      this.canvas.addEventListener('touchend', (e) => {
        if (!touchMoved && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          this._handleCanvasClick({ clientX: t.clientX, clientY: t.clientY }, this.toolMode === 'erase');
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (this.isDragging) {
          const dx = e.clientX - this.lastMouse.x;
          const dy = e.clientY - this.lastMouse.y;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          this.orbitAngle -= dx * 0.012;
          this.orbitPitch = Math.max(0.22, Math.min(1.35, this.orbitPitch + dy * 0.01));
          this._updateCamera();
        } else if (!document.getElementById('maker-modal').classList.contains('hidden')) {
          this._updateHover(e);
        }
      });

      window.addEventListener('mouseup', () => {
        this.isDragging = false;
      });

      // Rotation buttons
      document.getElementById('maker-rot-l').addEventListener('click', () => {
        this.orbitAngle -= Math.PI / 4;
        this._updateCamera();
      });
      document.getElementById('maker-rot-r').addEventListener('click', () => {
        this.orbitAngle += Math.PI / 4;
        this._updateCamera();
      });

      // Tool mode toggle
      document.getElementById('maker-mode-add').addEventListener('click', () => {
        this.toolMode = 'add';
        this._refreshModeButtons();
      });
      document.getElementById('maker-mode-erase').addEventListener('click', () => {
        this.toolMode = 'erase';
        this._refreshModeButtons();
      });

      // Templates
      document.querySelectorAll('[data-maker-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tpl = TEMPLATES[btn.dataset.makerTpl] || [];
          this.clearVoxels();
          for (const v of tpl) {
            this.addVoxel(v.x, v.y, v.z, v.mat, true);
          }
          this.refreshUI();
        });
      });

      // Icon picker
      document.querySelectorAll('.maker-icon-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.maker-icon-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.selectedIcon = btn.dataset.icon;
        });
      });

      // Finish & Create Custom 3D Item!
      document.getElementById('btn-maker-finish').addEventListener('click', () => {
        this.finishObject();
      });
    }

    _refreshModeButtons() {
      document.getElementById('maker-mode-add').classList.toggle('active', this.toolMode === 'add');
      document.getElementById('maker-mode-erase').classList.toggle('active', this.toolMode === 'erase');
    }

    _updateCamera() {
      const r = 9.2;
      const cx = 2, cy = 1.6, cz = 2;
      this.camera.position.set(
        cx + Math.cos(this.orbitAngle) * Math.cos(this.orbitPitch) * r,
        cy + Math.sin(this.orbitPitch) * r,
        cz + Math.sin(this.orbitAngle) * Math.cos(this.orbitPitch) * r
      );
      this.camera.lookAt(cx, cy, cz);
    }

    _getHit(e) {
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      if (ndc.x < -1 || ndc.x > 1 || ndc.y < -1 || ndc.y > 1) return null;
      this.raycaster.setFromCamera(ndc, this.camera);
      const targets = [...this.voxelGroup.children, this.basePlane];
      const hits = this.raycaster.intersectObjects(targets, false);
      return hits.length > 0 ? hits[0] : null;
    }

    _computeCell(hit, isErase) {
      if (!hit) return null;
      if (hit.object === this.basePlane) {
        if (isErase) return null;
        const x = Math.floor(hit.point.x + 0.5);
        const z = Math.floor(hit.point.z + 0.5);
        if (x < 0 || x >= this.gridSize || z < 0 || z >= this.gridSize) return null;
        return { x, y: 0, z };
      }

      const ud = hit.object.userData;
      if (isErase) {
        return { x: ud.vx, y: ud.vy, z: ud.vz };
      }
      const n = hit.face.normal;
      const nx = ud.vx + Math.round(n.x);
      const ny = ud.vy + Math.round(n.y);
      const nz = ud.vz + Math.round(n.z);
      if (nx < 0 || nx >= this.gridSize || ny < 0 || ny >= this.gridSize || nz < 0 || nz >= this.gridSize) {
        return null;
      }
      return { x: nx, y: ny, z: nz };
    }

    _updateHover(e) {
      const isErase = this.toolMode === 'erase';
      const hit = this._getHit(e);
      const cell = this._computeCell(hit, isErase);
      if (!cell) {
        this.hoverBox.visible = false;
        return;
      }
      this.hoverBox.visible = true;
      this.hoverBox.position.set(cell.x, cell.y + 0.5, cell.z);
      this.hoverBox.material.color.setHex(isErase ? 0xff4d6d : 0x72efdd);
    }

    _handleCanvasClick(e, isErase) {
      const hit = this._getHit(e);
      const cell = this._computeCell(hit, isErase);
      if (!cell) return;

      if (isErase) {
        this.removeVoxel(cell.x, cell.y, cell.z);
      } else {
        this.addVoxel(cell.x, cell.y, cell.z, this.selectedMat);
      }
      this.refreshUI();
    }

    addVoxel(x, y, z, matId, silent = false) {
      const key = `${x},${y},${z}`;
      if (this.voxels.has(key)) return;
      const mat = ADV.createBlockMaterial(matId);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.96), mat);
      mesh.position.set(x, y + 0.5, z);
      mesh.userData = { vx: x, vy: y, vz: z, mat: matId };
      this.voxelGroup.add(mesh);
      this.voxels.set(key, { x, y, z, mat: matId, mesh });
      if (!silent) ADV.audio.voxelClick();
    }

    removeVoxel(x, y, z) {
      const key = `${x},${y},${z}`;
      const v = this.voxels.get(key);
      if (!v) return;
      this.voxelGroup.remove(v.mesh);
      this.voxels.delete(key);
      ADV.audio.chop();
    }

    clearVoxels() {
      for (const v of this.voxels.values()) {
        this.voxelGroup.remove(v.mesh);
      }
      this.voxels.clear();
    }

    // 1 inventory material yields 3 mini-blocks in the 3D Maker!
    getCostBreakdown() {
      const counts = {};
      for (const v of this.voxels.values()) {
        counts[v.mat] = (counts[v.mat] || 0) + 1;
      }
      const costs = {};
      for (const [mat, cnt] of Object.entries(counts)) {
        costs[mat] = Math.ceil(cnt / 3);
      }
      return { counts, costs };
    }

    refreshUI() {
      const pal = document.getElementById('maker-palette');
      pal.innerHTML = '';
      const inv = this.game.state.inventory;
      const { costs } = this.getCostBreakdown();

      for (const [matId, def] of Object.entries(ADV.BLOCK_MATERIALS)) {
        const have = inv[matId] || 0;
        const need = costs[matId] || 0;
        const btn = document.createElement('button');
        btn.className = 'maker-mat-btn' + (this.selectedMat === matId ? ' active' : '');
        btn.innerHTML = `
          <span class="mat-swatch" style="background:#${def.color.toString(16).padStart(6, '0')}"></span>
          <span>${def.icon} ${def.name}</span>
          <span class="mat-qty ${have < need ? 'miss' : ''}">${have}보유${need > 0 ? ` (-${need})` : ''}</span>
        `;
        btn.addEventListener('click', () => {
          this.selectedMat = matId;
          this.toolMode = 'add';
          this._refreshModeButtons();
          this.refreshUI();
        });
        pal.appendChild(btn);
      }

      // Cost summary & finish button state
      const summary = document.getElementById('maker-cost-summary');
      const totalBlocks = this.voxels.size;
      let canAfford = totalBlocks > 0;
      const parts = [];
      for (const [matId, need] of Object.entries(costs)) {
        const have = inv[matId] || 0;
        const def = ADV.BLOCK_MATERIALS[matId];
        if (have < need) canAfford = false;
        parts.push(`<span class="ing-pill ${have >= need ? 'ing-ok' : 'ing-miss'}">${def.icon} ${def.name} ${have}/${need}</span>`);
      }

      summary.innerHTML = totalBlocks === 0
        ? '<span style="color:#9ec5e8">파란 격자를 좌클릭해 나만의 3D 물건을 쌓아보세요! (재료 1개 = 블록 3개)</span>'
        : `<div>사용 블록: <b>${totalBlocks}개</b> · 필요 재료: ${parts.join(' ')}</div>`;

      document.getElementById('btn-maker-finish').disabled = !canAfford;
    }

    finishObject() {
      if (this.voxels.size === 0) return;
      const { costs } = this.getCostBreakdown();
      const inv = this.game.state.inventory;

      for (const [matId, need] of Object.entries(costs)) {
        if ((inv[matId] || 0) < need) {
          ADV.ui.toast(`❌ ${ADV.BLOCK_MATERIALS[matId].name} 재료가 부족합니다!`);
          return;
        }
      }

      // Consume materials
      for (const [matId, need] of Object.entries(costs)) {
        this.game.removeItem(matId, need);
      }

      const nameInput = document.getElementById('maker-name-input');
      const customName = (nameInput.value || '').trim() || `나만의 물건 #${Object.keys(this.game.state.customItems).length + 1}`;
      const customId = 'custom_' + Date.now();
      const voxelArray = Array.from(this.voxels.values()).map((v) => ({
        x: v.x,
        y: v.y,
        z: v.z,
        mat: v.mat,
      }));

      const itemDef = {
        id: customId,
        name: customName,
        icon: this.selectedIcon || '🧩',
        category: 'building',
        buildType: 'custom',
        customId,
        voxels: voxelArray,
        desc: `내가 직접 3D로 만든 물건! (블록 ${voxelArray.length}개 · R 회전, 좌클릭 설치)`,
      };

      this.game.registerCustomItem(itemDef);
      this.game.addItem(customId, 1);
      this.game.equipToSelectedSlot(customId);
      this.game.state.stats.customMade = (this.game.state.stats.customMade || 0) + 1;
      this.game.state.stats.crafted = (this.game.state.stats.crafted || 0) + 1;
      if (this.game.gainXp) this.game.gainXp(30);

      ADV.audio.discover();
      ADV.ui.toast(`🎨 "${customName}" 완성! 손에 들려있으니 원하는 곳에 직접 설치해 보세요!`);
      ADV.ui.renderHotbar();
      ADV.ui.renderQuests();

      nameInput.value = '';
      this.clearVoxels();
      this.stopRenderLoop();
      ADV.ui.closeModals(true);
    }

    open() {
      this.init();
      this._refreshModeButtons();
      this.refreshUI();
      this.startRenderLoop();
    }

    startRenderLoop() {
      if (this.animId) return;
      const tick = () => {
        if (document.getElementById('maker-modal').classList.contains('hidden')) {
          this.animId = null;
          return;
        }
        this.animId = requestAnimationFrame(tick);
        this.renderer.render(this.scene, this.camera);
      };
      tick();
    }

    stopRenderLoop() {
      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }
    }
  }

  ADV.ObjectMakerStudio = ObjectMakerStudio;
})();
