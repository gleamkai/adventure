(function () {
  window.ADV = window.ADV || {};

  // Helper: create canvas texture for the "집" flag emblem!
  function createFlagTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e63946';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 242, 146);

    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 88px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('집', 128, 86);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  let flagTexture = null;

  // Shared 3D material factory for raw voxel blocks & custom sculpted objects
  function createBlockMaterial(matId) {
    const def = (ADV.BLOCK_MATERIALS && ADV.BLOCK_MATERIALS[matId]) || { color: 0x9c6644 };
    const tex = ADV.textures ? ADV.textures.get() : null;
    if (def.transparent) {
      return new THREE.MeshPhongMaterial({
        color: def.color,
        transparent: true,
        opacity: def.opacity || 0.52,
        shininess: 100,
      });
    }
    const map = tex
      ? (matId === 'wood' ? tex.woodPlank : (matId === 'stone' || matId === 'ore' ? tex.stone : null))
      : null;
    return new THREE.MeshStandardMaterial({
      color: matId === 'ore' ? 0x9aa6b2 : (map ? 0xffffff : def.color),
      map,
      bumpMap: map,
      bumpScale: matId === 'ore' ? 0.12 : 0.06,
      roughness: matId === 'ore' ? 0.28 : (matId === 'crystal' ? 0.32 : 0.85),
      metalness: matId === 'ore' ? 0.78 : 0.05,
      emissive: def.emissive || 0x000000,
    });
  }

  // Build a 3D mesh group from an array of voxels: [{ x, y, z, mat }] (coords 0..4)
  function createCustomVoxelMesh(voxels, voxelSize = 0.45, isGhost = false) {
    const group = new THREE.Group();
    if (!Array.isArray(voxels) || voxels.length === 0) return group;

    // Center X and Z around 2, keep lowest Y resting on ground (y = 0)
    let minY = Infinity;
    for (const v of voxels) {
      if (v.y < minY) minY = v.y;
    }
    if (!isFinite(minY)) minY = 0;

    const geom = new THREE.BoxGeometry(voxelSize, voxelSize, voxelSize);
    const matCache = {};
    const ghostMat = isGhost
      ? new THREE.MeshBasicMaterial({ color: 0x52e5c5, transparent: true, opacity: 0.48 })
      : null;

    for (const v of voxels) {
      let m = ghostMat;
      if (!m) {
        if (!matCache[v.mat]) matCache[v.mat] = createBlockMaterial(v.mat);
        m = matCache[v.mat];
      }
      const cube = new THREE.Mesh(geom, m);
      cube.position.set(
        (v.x - 2) * voxelSize,
        (v.y - minY + 0.5) * voxelSize,
        (v.z - 2) * voxelSize
      );
      if (!isGhost) {
        cube.castShadow = true;
        cube.receiveShadow = true;
      }
      group.add(cube);
    }

    return group;
  }

  // Build 3D mesh for any building type, raw block, or custom user-sculpted object
  function createBuildingMesh(type, isGhost = false, extraData = null) {
    // 1. Custom 3D user-created voxel object!
    if (type === 'custom' && extraData && Array.isArray(extraData.voxels)) {
      const g = createCustomVoxelMesh(extraData.voxels, 0.45, isGhost);
      g.userData = { isBuilding: true, buildType: 'custom', customId: extraData.customId };
      return g;
    }

    const group = new THREE.Group();
    group.userData = { isBuilding: true, buildType: type };

    // 2. Direct 1m x 1m x 1m material block (wood, stone, dirt, sand, glass, ore, crystal)
    if (type.startsWith('block_')) {
      const matId = type.replace('block_', '');
      const mat = isGhost
        ? new THREE.MeshBasicMaterial({ color: 0x52e5c5, transparent: true, opacity: 0.45 })
        : createBlockMaterial(matId);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 1.0), mat);
      box.position.y = 0.5;
      group.add(box);

      if (!isGhost) {
        const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.005, 1.005, 1.005));
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16 })
        );
        line.position.y = 0.5;
        group.add(line);
        box.castShadow = true;
        box.receiveShadow = true;
      }
      return group;
    }

    const tex = ADV.textures ? ADV.textures.get() : null;
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xd6b08a,
      map: tex ? tex.woodPlank : null,
      bumpMap: tex ? tex.woodPlank : null,
      bumpScale: 0.06,
      roughness: 0.86,
    });
    const darkWoodMat = new THREE.MeshStandardMaterial({
      color: 0xa87d56,
      map: tex ? tex.woodDark : null,
      roughness: 0.9,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xc2cbd4,
      map: tex ? tex.stone : null,
      bumpMap: tex ? tex.stone : null,
      bumpScale: 0.08,
      roughness: 0.92,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb55336, roughness: 0.9 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x737d87, metalness: 0.78, roughness: 0.3 });
    const glassMat = new THREE.MeshPhongMaterial({
      color: 0x90e0ef,
      transparent: true,
      opacity: 0.48,
      shininess: 100,
    });

    if (type === 'workbench') {
      // Detailed realistic 3D Crafting Workbench ("작업대")!
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 1.15), woodMat);
      top.position.y = 1.02;
      group.add(top);

      // Trim apron under tabletop
      const apron = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.0), darkWoodMat);
      apron.position.y = 0.86;
      group.add(apron);

      // Lower wooden tool shelf
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.92), woodMat);
      shelf.position.y = 0.32;
      group.add(shelf);

      // 4 sturdy legs
      for (const lx of [-0.74, 0.74]) {
        for (const lz of [-0.45, 0.45]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.14), darkWoodMat);
          leg.position.set(lx, 0.48, lz);
          group.add(leg);
        }
      }

      // Crafting blueprint sheet resting on left side of workbench
      const paper = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.015, 0.46),
        new THREE.MeshLambertMaterial({ color: 0xe8dec3 })
      );
      paper.position.set(-0.38, 1.11, 0.04);
      paper.rotation.y = 0.12;
      group.add(paper);

      // Miniature iron anvil plate on back-right corner
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.28), ironMat);
      anvil.position.set(0.48, 1.19, -0.24);
      group.add(anvil);

      // Wooden-handled iron hammer resting on top
      const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.42, 6), darkWoodMat);
      hHandle.rotation.z = Math.PI / 2;
      hHandle.rotation.y = -0.45;
      hHandle.position.set(0.28, 1.13, 0.22);
      group.add(hHandle);

      const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.2), ironMat);
      hHead.rotation.y = -0.45;
      hHead.position.set(0.45, 1.15, 0.14);
      group.add(hHead);
    } else if (type === 'house_flag') {
      if (!flagTexture) flagTexture = createFlagTexture();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 1.5), stoneMat);
      base.position.y = 0.125;
      group.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), darkWoodMat);
      pole.position.y = 2.2;
      group.add(pole);

      const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
      top.position.y = 4.45;
      group.add(top);

      const flagMat = new THREE.MeshLambertMaterial({ map: flagTexture, side: THREE.DoubleSide });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), flagMat);
      flag.position.set(0.85, 3.75, 0);
      flag.name = 'flagCloth';
      group.add(flag);
    } else if (type === 'wall') {
      const foundation = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 0.42), stoneMat);
      foundation.position.y = 0.25;
      group.add(foundation);

      const main = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.5, 0.34), woodMat);
      main.position.y = 1.75;
      group.add(main);

      for (const sx of [-1.42, 1.42]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.05, 0.44), darkWoodMat);
        post.position.set(sx, 1.52, 0);
        group.add(post);
      }
    } else if (type === 'glass_wall') {
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.9, 0.36), woodMat);
      bottom.position.y = 0.45;
      group.add(bottom);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.35, 0.36), darkWoodMat);
      topBar.position.y = 2.82;
      group.add(topBar);

      for (const sx of [-1.4, 0, 1.4]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 0.38), darkWoodMat);
        post.position.set(sx, 1.5, 0);
        group.add(post);
      }

      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.8, 0.1), glassMat);
      pane.position.y = 1.8;
      group.add(pane);
    } else if (type === 'roof') {
      // Proper A-frame (^) pitched gable roof: outer eaves slope down, inner edges meet at the top ridge!
      const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 2.15), roofMat);
      leftSlope.position.set(0, 3.45, -0.82);
      leftSlope.rotation.x = -0.52;
      group.add(leftSlope);

      const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 2.15), roofMat);
      rightSlope.position.set(0, 3.45, 0.82);
      rightSlope.rotation.x = 0.52;
      group.add(rightSlope);

      const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.24, 0.24), darkWoodMat);
      ridge.position.y = 3.98;
      group.add(ridge);

      for (const sx of [-1.45, 1.45]) {
        for (const sz of [-1.45, 1.45]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.18), darkWoodMat);
          beam.position.set(sx, 1.5, sz);
          group.add(beam);
        }
      }
    } else if (type === 'floor') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 3.0), woodMat);
      deck.position.y = 0.12;
      group.add(deck);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.14, 3.06), darkWoodMat);
      trim.position.y = 0.07;
      group.add(trim);
    } else if (type === 'chair') {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.85), woodMat);
      seat.position.y = 0.65;
      group.add(seat);

      const back = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.12), darkWoodMat);
      back.position.set(0, 1.15, -0.36);
      group.add(back);

      for (const lx of [-0.34, 0.34]) {
        for (const lz of [-0.34, 0.34]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.65, 0.1), darkWoodMat);
          leg.position.set(lx, 0.325, lz);
          group.add(leg);
        }
      }
    } else if (type === 'fence') {
      for (const sx of [-1.1, 0, 1.1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.35, 0.2), darkWoodMat);
        post.position.set(sx, 0.675, 0);
        group.add(post);
      }
      for (const sy of [0.45, 0.98]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.1), woodMat);
        rail.position.set(0, sy, 0);
        group.add(rail);
      }
    } else if (type === 'trap') {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.85, 0.14, 12), ironMat);
      ring.position.y = 0.07;
      group.add(ring);

      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
      plate.position.y = 0.09;
      group.add(plate);

      const spikeMat = new THREE.MeshLambertMaterial({ color: 0xced4da });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 5), spikeMat);
        spike.position.set(Math.cos(ang) * 0.6, 0.24, Math.sin(ang) * 0.6);
        group.add(spike);
      }
    }

    if (isGhost) {
      group.traverse((child) => {
        if (child.isMesh) {
          child.material = new THREE.MeshBasicMaterial({
            color: 0x52e5c5,
            transparent: true,
            opacity: 0.45,
          });
        }
      });
    } else {
      group.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
    }

    return group;
  }

  class BuildingSystem {
    constructor(scene) {
      this.scene = scene;
      this.placed = []; // { id, type, itemId, customId, voxels, x, y, z, rotY, mesh, trapCooldown }
      this.ghost = null;
      this.ghostKey = null;
      this.rotation = 0;
      this.validPlacement = false;
      this.ghostPos = new THREE.Vector3();
      this.raycaster = new THREE.Raycaster();
    }

    rotate() {
      this.rotation = (this.rotation + Math.PI / 4) % (Math.PI * 2);
    }

    clearGhost() {
      if (this.ghost) {
        this.scene.remove(this.ghost);
        this.ghost = null;
        this.ghostKey = null;
      }
    }

    isPlaceableItem(item) {
      if (!item) return false;
      return item.category === 'building' || !!item.placeableBlock;
    }

    updateGhost(itemId, camera) {
      const item = itemId ? ADV.ITEMS[itemId] : null;
      if (!this.isPlaceableItem(item)) {
        this.clearGhost();
        return;
      }

      const isRawBlock = !!item.placeableBlock;
      const buildType = isRawBlock ? ('block_' + item.placeableBlock) : item.buildType;
      const key = buildType + '_' + (item.customId || '');

      if (this.ghostKey !== key) {
        this.clearGhost();
        this.ghostKey = key;
        this.ghost = createBuildingMesh(
          buildType,
          true,
          item.voxels ? { voxels: item.voxels, customId: item.customId } : null
        );
        this.scene.add(this.ghost);
      }

      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);

      // For 1m raw blocks, raycast against existing blocks so you can stack them flush on any face!
      let snapped = false;
      let tx = 0, ty = 0, tz = 0;

      if (isRawBlock && this.placed.length > 0) {
        this.raycaster.set(camera.position, dir);
        this.raycaster.far = 7.5;
        const blockMeshes = [];
        for (const b of this.placed) {
          if (b.type.startsWith('block_') || b.type === 'floor' || b.type === 'wall') {
            blockMeshes.push(b.mesh);
          }
        }
        const hits = this.raycaster.intersectObjects(blockMeshes, true);
        if (hits.length > 0 && hits[0].face) {
          const hit = hits[0];
          const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          const p = hit.point.clone().addScaledVector(normal, 0.5);
          tx = Math.round(p.x);
          tz = Math.round(p.z);
          ty = Math.floor(p.y);
          // Align nicely to top of hit block if stacking vertically
          const rec = this._findRecordOfObject(hit.object);
          if (rec && rec.type.startsWith('block_')) {
            tx = Math.round(rec.x + Math.round(normal.x));
            ty = rec.y + Math.round(normal.y);
            tz = Math.round(rec.z + Math.round(normal.z));
          }
          snapped = true;
        }
      }

      if (!snapped) {
        const dist = isRawBlock ? 4.2 : (['chair', 'trap', 'workbench'].includes(buildType) ? 3.5 : 5.2);
        tx = camera.position.x + dir.x * dist;
        tz = camera.position.z + dir.z * dist;

        if (isRawBlock) {
          tx = Math.round(tx);
          tz = Math.round(tz);
        } else if (['wall', 'glass_wall', 'roof', 'floor', 'fence'].includes(buildType)) {
          const snap = 1.5;
          tx = Math.round(tx / snap) * snap;
          tz = Math.round(tz / snap) * snap;
        }
        ty = ADV.terrain.getHeight(tx, tz);
      }

      const sdf = ADV.terrain.signedDistanceToIsland(tx, tz);
      const inLake = ADV.terrain.lakeFactor(tx, tz) < 0.9 && ty < ADV.LAKE_LEVEL;
      const inBuildZone = ADV.terrain.getZoneAt(tx, tz) === 'build_zone';
      // Construction & block building are strictly allowed only inside "집 지을 수 있는 곳" (build_zone)!
      this.inBuildZone = inBuildZone;
      this.validPlacement = inBuildZone && sdf > 0 && ty > ADV.SEA_LEVEL + 0.15 && !inLake;

      this.ghostPos.set(tx, ty, tz);
      this.ghost.position.copy(this.ghostPos);
      this.ghost.rotation.y = isRawBlock ? 0 : this.rotation;

      const colorHex = this.validPlacement ? 0x52e5c5 : 0xff4d6d;
      this.ghost.traverse((c) => {
        if (c.isMesh && c.material) c.material.color.setHex(colorHex);
      });
    }

    _findRecordOfObject(obj) {
      let cur = obj;
      while (cur) {
        if (cur.userData && cur.userData.buildingRecord) return cur.userData.buildingRecord;
        cur = cur.parent;
      }
      return null;
    }

    place(type, x, y, z, rotY, silent = false, extra = null) {
      const mesh = createBuildingMesh(type, false, extra);
      mesh.position.set(x, y, z);
      mesh.rotation.y = type.startsWith('block_') ? 0 : rotY;
      this.scene.add(mesh);

      const refundItemId = type.startsWith('block_')
        ? type.replace('block_', '')
        : (type === 'custom' && extra ? extra.customId : type);

      const record = {
        id: 'b_' + Date.now() + '_' + Math.floor(Math.random() * 9999),
        type,
        itemId: refundItemId,
        customId: extra ? extra.customId : null,
        voxels: extra ? extra.voxels : null,
        x,
        y,
        z,
        rotY: type.startsWith('block_') ? 0 : rotY,
        mesh,
        trapCooldown: 0,
      };
      mesh.userData.buildingRecord = record;
      this.placed.push(record);

      if (!silent) {
        ADV.audio.build();
      }
      return record;
    }

    removeRecord(record) {
      const idx = this.placed.indexOf(record);
      if (idx >= 0) {
        this.placed.splice(idx, 1);
      }
      this.scene.remove(record.mesh);
    }

    clearAll() {
      for (const b of this.placed) {
        this.scene.remove(b.mesh);
      }
      this.placed = [];
    }

    update(dt, elapsed) {
      for (const b of this.placed) {
        if (b.trapCooldown > 0) b.trapCooldown -= dt;
        if (b.type === 'house_flag') {
          const cloth = b.mesh.getObjectByName('flagCloth');
          if (cloth) {
            cloth.rotation.y = Math.sin(elapsed * 4.5 + b.x) * 0.22;
          }
        }
      }
    }

    serialize() {
      return this.placed.map((b) => ({
        type: b.type,
        customId: b.customId || null,
        voxels: b.voxels || null,
        x: b.x,
        y: b.y,
        z: b.z,
        rotY: b.rotY,
      }));
    }
  }

  ADV.BuildingSystem = BuildingSystem;
  ADV.createBuildingMesh = createBuildingMesh;
  ADV.createCustomVoxelMesh = createCustomVoxelMesh;
  ADV.createBlockMaterial = createBlockMaterial;
})();
