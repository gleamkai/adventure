(function () {
  window.ADV = window.ADV || {};

  const CHAR_SAVE_KEY = 'adv3d_character_v1';

  const DEFAULT_APPEARANCE = {
    name: '탐험가',
    hair: 'spiky',
    hat: 'explorer',
    back: 'backpack',
    skinColor: '#ffd6a5',
    hairColor: '#3b2417',
    shirtColor: '#2a9d8f',
    pantsColor: '#2b4560',
    hatColor: '#e9c46a',
  };

  const PALETTES = {
    skin: ['#ffe0bd', '#ffd6a5', '#f1c27d', '#e0ac69', '#c68642', '#8d5524'],
    hair: ['#1f1a17', '#4a2c18', '#c99238', '#c1121f', '#277da1', '#7209b7', '#e5e9f0', '#2ec4b6'],
    shirt: ['#2a9d8f', '#e76f51', '#457b9d', '#e63946', '#7209b7', '#52b788', '#f4a261', '#2b2d42'],
    pants: ['#2b4560', '#222831', '#5c4033', '#386641', '#4a4e69', '#8d99ae'],
    hat: ['#e9c46a', '#e63946', '#264653', '#7209b7', '#2a9d8f', '#f8f9fa', '#ffb703', '#343a40'],
  };

  function loadSavedAppearance() {
    try {
      const raw = localStorage.getItem(CHAR_SAVE_KEY);
      if (raw) {
        return { ...DEFAULT_APPEARANCE, ...JSON.parse(raw) };
      }
      const savedNick = localStorage.getItem('adv3d_nickname');
      if (savedNick) {
        return { ...DEFAULT_APPEARANCE, name: savedNick };
      }
    } catch (e) {}
    return { ...DEFAULT_APPEARANCE };
  }

  function saveAppearance(ap) {
    try {
      localStorage.setItem(CHAR_SAVE_KEY, JSON.stringify(ap));
      if (ap.name) localStorage.setItem('adv3d_nickname', ap.name);
    } catch (e) {}
  }

  // Build a rich customizable 3D Character Mesh used in Studio, 3rd-Person Self, AND Multiplayer Friends!
  function createCharacterMesh(ap = DEFAULT_APPEARANCE) {
    const cfg = { ...DEFAULT_APPEARANCE, ...(ap || {}) };
    const group = new THREE.Group();

    const skinMat = new THREE.MeshLambertMaterial({ color: cfg.skinColor });
    const hairMat = new THREE.MeshLambertMaterial({ color: cfg.hairColor });
    const shirtMat = new THREE.MeshLambertMaterial({ color: cfg.shirtColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: cfg.pantsColor });
    const hatMat = new THREE.MeshLambertMaterial({ color: cfg.hatColor });
    const shoeMat = new THREE.MeshLambertMaterial({ color: 0x2b2d42 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x16161a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const goldMat = new THREE.MeshPhongMaterial({ color: 0xffd166, shininess: 90 });

    // Legs (pivoted at hip for clean walking animation!)
    const legL = new THREE.Group();
    legL.position.set(-0.18, 0.78, 0);
    const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.68, 0.26), pantsMat);
    legLMesh.position.y = -0.34;
    const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), shoeMat);
    shoeL.position.set(0, -0.71, 0.04);
    legL.add(legLMesh, shoeL);
    group.add(legL);

    const legR = new THREE.Group();
    legR.position.set(0.18, 0.78, 0);
    const legRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.68, 0.26), pantsMat);
    legRMesh.position.y = -0.34;
    const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), shoeMat);
    shoeR.position.set(0, -0.71, 0.04);
    legR.add(legRMesh, shoeR);
    group.add(legR);

    // Torso & Belt
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.84, 0.42), shirtMat);
    torso.position.y = 1.2;
    group.add(torso);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.45), shoeMat);
    belt.position.y = 0.84;
    group.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.47), goldMat);
    buckle.position.y = 0.84;
    group.add(buckle);

    // Arms (pivoted at shoulder!)
    const armL = new THREE.Group();
    armL.position.set(-0.48, 1.54, 0);
    const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.44, 0.23), shirtMat);
    sleeveL.position.y = -0.22;
    const handL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), skinMat);
    handL.position.y = -0.56;
    armL.add(sleeveL, handL);

    // Off-hand shield mount on left arm
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.54, 0.08),
      new THREE.MeshLambertMaterial({ color: 0x8d5524 })
    );
    shield.position.set(-0.1, -0.45, 0.24);
    shield.visible = false;
    shield.name = 'remoteShield';
    armL.add(shield);
    group.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.48, 1.54, 0);
    const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.44, 0.23), shirtMat);
    sleeveR.position.y = -0.22;
    const handR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), skinMat);
    handR.position.y = -0.56;
    armR.add(sleeveR, handR);
    group.add(armR);

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.92;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.58), skinMat);
    headGroup.add(head);

    // Eyes with cute highlights & smile
    for (const ex of [-0.13, 0.13]) {
      const eyeW = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.03), whiteMat);
      eyeW.position.set(ex, 0.04, 0.29);
      headGroup.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, 0.04), eyeMat);
      pupil.position.set(ex, 0.03, 0.295);
      headGroup.add(pupil);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.03), new THREE.MeshBasicMaterial({ color: 0xa44a3f }));
    mouth.position.set(0, -0.13, 0.29);
    headGroup.add(mouth);

    // Hairstyles
    if (cfg.hair === 'short') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), hairMat);
      top.position.y = 0.28;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.14), hairMat);
      back.position.set(0, 0.08, -0.26);
      headGroup.add(top, back);
    } else if (cfg.hair === 'spiky') {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), hairMat);
      base.position.y = 0.28;
      headGroup.add(base);
      for (const [sx, sz, rz] of [[-0.18, 0.1, 0.3], [0, 0.14, 0], [0.18, 0.1, -0.3], [-0.12, -0.12, 0.25], [0.12, -0.12, -0.25]]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), hairMat);
        spike.position.set(sx, 0.44, sz);
        spike.rotation.z = rz;
        headGroup.add(spike);
      }
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.12), hairMat);
      back.position.set(0, 0.08, -0.27);
      headGroup.add(back);
    } else if (cfg.hair === 'long') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.64), hairMat);
      top.position.y = 0.28;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.92, 0.18), hairMat);
      back.position.set(0, -0.15, -0.27);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.28), hairMat);
      sideL.position.set(-0.3, -0.05, -0.04);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.28), hairMat);
      sideR.position.set(0.3, -0.05, -0.04);
      headGroup.add(top, back, sideL, sideR);
    } else if (cfg.hair === 'bob') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.18, 0.64), hairMat);
      top.position.y = 0.28;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.16), hairMat);
      back.position.set(0, 0.0, -0.27);
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.32), hairMat);
      sideL.position.set(-0.3, 0.05, -0.04);
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.32), hairMat);
      sideR.position.set(0.3, 0.05, -0.04);
      headGroup.add(top, back, sideL, sideR);
    } else if (cfg.hair === 'mohawk') {
      for (let i = 0; i < 4; i++) {
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.16), hairMat);
        crest.position.set(0, 0.38, 0.2 - i * 0.15);
        headGroup.add(crest);
      }
    }

    // Hats / Headgear
    if (cfg.hat === 'explorer') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.07, 14), hatMat);
      brim.position.y = 0.34;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.28, 14), hatMat);
      crown.position.y = 0.5;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.365, 0.08, 14), shoeMat);
      band.position.y = 0.41;
      headGroup.add(brim, crown, band);
    } else if (cfg.hat === 'cap') {
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.64), hatMat);
      dome.position.y = 0.34;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.34), hatMat);
      visor.position.set(0, 0.26, 0.42);
      headGroup.add(dome, visor);
    } else if (cfg.hat === 'crown') {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.18, 8), goldMat);
      ring.position.y = 0.4;
      headGroup.add(ring);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), goldMat);
        tip.position.set(Math.cos(a) * 0.27, 0.56, Math.sin(a) * 0.27);
        headGroup.add(tip);
      }
    } else if (cfg.hat === 'viking') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), new THREE.MeshStandardMaterial({ color: 0x8d99ae, metalness: 0.7, roughness: 0.35 }));
      helm.position.y = 0.24;
      headGroup.add(helm);
      for (const sx of [-0.36, 0.36]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 6), new THREE.MeshLambertMaterial({ color: 0xf4f1de }));
        horn.position.set(sx, 0.46, 0);
        horn.rotation.z = sx < 0 ? 0.8 : -0.8;
        headGroup.add(horn);
      }
    } else if (cfg.hat === 'bandana') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.16, 0.63), hatMat);
      band.position.y = 0.22;
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 4), hatMat);
      knot.position.set(0.14, 0.18, -0.36);
      knot.rotation.x = -0.8;
      headGroup.add(band, knot);
    } else if (cfg.hat === 'wizard') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.6, 0.06, 14), hatMat);
      brim.position.y = 0.34;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 12), hatMat);
      cone.position.y = 0.78;
      cone.rotation.x = -0.12;
      headGroup.add(brim, cone);
    }

    group.add(headGroup);

    // Back Accessories (Backpack / Hero Cape / Mystic Wings!)
    let capeMesh = null;
    let wingsGroup = null;
    if (cfg.back === 'backpack') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.28), new THREE.MeshLambertMaterial({ color: 0x8d5524 }));
      pack.position.set(0, 1.24, -0.34);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.1), new THREE.MeshLambertMaterial({ color: 0xb07d4f }));
      pocket.position.set(0, 1.08, -0.49);
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.56, 8), hatMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0, 1.62, -0.34);
      group.add(pack, pocket, roll);
    } else if (cfg.back === 'cape') {
      const cape = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 1.15, 0.06),
        new THREE.MeshLambertMaterial({ color: cfg.hatColor })
      );
      cape.position.set(0, 1.04, -0.26);
      cape.rotation.x = 0.14;
      group.add(cape);
      capeMesh = cape;
    } else if (cfg.back === 'wings') {
      wingsGroup = new THREE.Group();
      wingsGroup.position.set(0, 1.38, -0.24);
      const wMat = new THREE.MeshPhongMaterial({
        color: 0x72efdd,
        emissive: 0x168aad,
        shininess: 100,
        transparent: true,
        opacity: 0.86,
      });
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.06), wMat);
      wL.position.set(-0.56, 0.12, -0.06);
      wL.rotation.y = 0.45;
      wL.rotation.z = 0.2;
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.06), wMat);
      wR.position.set(0.56, 0.12, -0.06);
      wR.rotation.y = -0.45;
      wR.rotation.z = -0.2;
      wingsGroup.add(wL, wR);
      wingsGroup.userData = { wL, wR };
      group.add(wingsGroup);
    }

    group.userData = { legL, legR, armL, armR, headGroup, shield, capeMesh, wingsGroup };
    group.traverse((c) => {
      if (c.isMesh) c.castShadow = true;
    });
    return group;
  }

  // Interactive 3D Character Studio Modal!
  class CharacterStudio {
    constructor(game) {
      this.game = game;
      this.appearance = loadSavedAppearance();
      this.draft = { ...this.appearance };
      this.initialized = false;
      this.animId = null;
      this.rotY = 0.45;
      this.dragging = false;
      this.lastX = 0;
    }

    init() {
      if (this.initialized) return;
      this.initialized = true;

      this.canvas = document.getElementById('char-canvas');
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x132238);

      this.camera = new THREE.PerspectiveCamera(40, this.canvas.width / this.canvas.height, 0.1, 50);
      this.camera.position.set(0, 1.55, 4.4);
      this.camera.lookAt(0, 1.32, 0);

      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
      this.renderer.setSize(this.canvas.width, this.canvas.height, false);

      this.scene.add(new THREE.HemisphereLight(0xeef8ff, 0x3b4d63, 0.95));
      const dir = new THREE.DirectionalLight(0xfff5db, 1.0);
      dir.position.set(4, 8, 6);
      this.scene.add(dir);

      // Pedestal disc
      const ped = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.25, 0.18, 24),
        new THREE.MeshStandardMaterial({ color: 0x2a4563, roughness: 0.7 })
      );
      ped.position.y = -0.09;
      this.scene.add(ped);

      this.previewChar = null;
      this._bindUI();
      this._rebuildPreview();
    }

    _rebuildPreview() {
      if (this.previewChar) this.scene.remove(this.previewChar);
      this.previewChar = createCharacterMesh(this.draft);
      this.previewChar.rotation.y = this.rotY;
      this.scene.add(this.previewChar);
    }

    _bindUI() {
      // Spin preview via mouse or touch drag
      this.canvas.addEventListener('mousedown', (e) => { this.dragging = true; this.lastX = e.clientX; });
      window.addEventListener('mousemove', (e) => {
        if (!this.dragging) return;
        this.rotY += (e.clientX - this.lastX) * 0.015;
        this.lastX = e.clientX;
      });
      window.addEventListener('mouseup', () => { this.dragging = false; });

      this.canvas.addEventListener('touchstart', (e) => {
        this.dragging = true;
        this.lastX = e.touches[0].clientX;
      }, { passive: true });
      this.canvas.addEventListener('touchmove', (e) => {
        if (!this.dragging) return;
        this.rotY += (e.touches[0].clientX - this.lastX) * 0.018;
        this.lastX = e.touches[0].clientX;
      }, { passive: true });
      this.canvas.addEventListener('touchend', () => { this.dragging = false; });

      // Name input
      const nameInp = document.getElementById('char-name-input');
      nameInp.addEventListener('input', () => {
        this.draft.name = nameInp.value.trim() || '탐험가';
      });

      // Style buttons (hair, hat, back)
      document.querySelectorAll('[data-char-prop]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prop = btn.dataset.charProp;
          const val = btn.dataset.charVal;
          this.draft[prop] = val;
          ADV.audio.voxelClick();
          this._refreshControlStates();
          this._rebuildPreview();
        });
      });

      // Build Color Swatches dynamically
      const mountSwatches = (elId, prop, colors) => {
        const box = document.getElementById(elId);
        box.innerHTML = '';
        for (const hex of colors) {
          const sw = document.createElement('button');
          sw.className = 'color-swatch-btn';
          sw.style.background = hex;
          sw.dataset.hex = hex;
          sw.addEventListener('click', () => {
            this.draft[prop] = hex;
            ADV.audio.voxelClick();
            this._refreshControlStates();
            this._rebuildPreview();
          });
          box.appendChild(sw);
        }
      };
      mountSwatches('sw-skin', 'skinColor', PALETTES.skin);
      mountSwatches('sw-hair', 'hairColor', PALETTES.hair);
      mountSwatches('sw-shirt', 'shirtColor', PALETTES.shirt);
      mountSwatches('sw-pants', 'pantsColor', PALETTES.pants);
      mountSwatches('sw-hat', 'hatColor', PALETTES.hat);

      // Randomize Character!
      document.getElementById('btn-char-random').addEventListener('click', () => {
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        this.draft.hair = pick(['short', 'spiky', 'long', 'bob', 'mohawk', 'none']);
        this.draft.hat = pick(['none', 'explorer', 'cap', 'crown', 'viking', 'bandana', 'wizard']);
        this.draft.back = pick(['none', 'backpack', 'cape', 'wings']);
        this.draft.skinColor = pick(PALETTES.skin);
        this.draft.hairColor = pick(PALETTES.hair);
        this.draft.shirtColor = pick(PALETTES.shirt);
        this.draft.pantsColor = pick(PALETTES.pants);
        this.draft.hatColor = pick(PALETTES.hat);
        ADV.audio.pickup();
        this._refreshControlStates();
        this._rebuildPreview();
      });

      // Save & Apply Character!
      document.getElementById('btn-char-save').addEventListener('click', () => {
        this.appearance = { ...this.draft };
        saveAppearance(this.appearance);
        this.game.applyPlayerCharacter(this.appearance);
        ADV.audio.discover();
        ADV.ui.toast(`🧑 "${this.appearance.name}" 캐릭터가 완성되었습니다! (T키로 3인칭 시점에서 확인!)`);
        this.stopRenderLoop();
        ADV.ui.closeModals(true);
      });
    }

    _refreshControlStates() {
      document.getElementById('char-name-input').value = this.draft.name || '';
      document.querySelectorAll('[data-char-prop]').forEach((btn) => {
        btn.classList.toggle('active', this.draft[btn.dataset.charProp] === btn.dataset.charVal);
      });
      const syncSw = (elId, val) => {
        document.querySelectorAll(`#${elId} .color-swatch-btn`).forEach((b) => {
          b.classList.toggle('active', b.dataset.hex === val);
        });
      };
      syncSw('sw-skin', this.draft.skinColor);
      syncSw('sw-hair', this.draft.hairColor);
      syncSw('sw-shirt', this.draft.shirtColor);
      syncSw('sw-pants', this.draft.pantsColor);
      syncSw('sw-hat', this.draft.hatColor);
    }

    open() {
      this.init();
      this.draft = { ...this.appearance };
      this._refreshControlStates();
      this._rebuildPreview();
      this.startRenderLoop();
    }

    startRenderLoop() {
      if (this.animId) return;
      let t = 0;
      const tick = () => {
        if (document.getElementById('char-modal').classList.contains('hidden')) {
          this.animId = null;
          return;
        }
        this.animId = requestAnimationFrame(tick);
        t += 0.016;
        if (this.previewChar) {
          if (!this.dragging) this.rotY += 0.008;
          this.previewChar.rotation.y = this.rotY;
          const ud = this.previewChar.userData;
          if (ud && ud.wingsGroup) {
            const f = Math.sin(t * 4) * 0.22;
            ud.wingsGroup.userData.wL.rotation.y = 0.45 + f;
            ud.wingsGroup.userData.wR.rotation.y = -0.45 - f;
          }
        }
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

  ADV.character = {
    DEFAULT_APPEARANCE,
    loadSavedAppearance,
    saveAppearance,
    createCharacterMesh,
    CharacterStudio,
  };
})();
