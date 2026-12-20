(function () {
  window.ADV = window.ADV || {};

  // Seeded PRNG so the island looks consistent and handcrafted every run
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Create a readable 3D Wooden Signpost with Korean text!
  function createSignpost(text, bgColor = '#5e3c23') {
    const group = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 2.2, 6),
      new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
    );
    post.position.y = 1.1;
    group.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#fff9e6';
    ctx.font = 'bold 42px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 84);

    const tex = new THREE.CanvasTexture(canvas);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.9, 0.14),
      [
        new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
        new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
        new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
        new THREE.MeshLambertMaterial({ color: 0x5c3a21 }),
        new THREE.MeshLambertMaterial({ map: tex }),
        new THREE.MeshLambertMaterial({ map: tex }),
      ]
    );
    board.position.y = 2.15;
    group.add(board);
    return group;
  }

  const S = ADV.WORLD_SCALE || 1.45;

  // 1. Broken Wooden Boat ("처음에는 부서진 나무 배에서 시작")
  function createBrokenBoat(scene, interactables) {
    const bx = -66 * S;
    const bz = 36 * S;
    const by = ADV.terrain.getHeight(bx, bz);

    const boat = new THREE.Group();
    const tex = ADV.textures ? ADV.textures.get() : null;
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xd9b38c,
      map: tex ? tex.woodPlank : null,
      bumpMap: tex ? tex.woodPlank : null,
      bumpScale: 0.08,
      roughness: 0.88,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0xb08a64,
      map: tex ? tex.woodDark : null,
      roughness: 0.9,
    });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.95, side: THREE.DoubleSide });

    // Tilted broken hull base
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 3.4), hullMat);
    bottom.position.y = 0.25;
    boat.add(bottom);

    // Side hull planks (one side cracked & open!)
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.3, 0.28), hullMat);
    leftWall.position.set(0, 0.95, -1.55);
    boat.add(leftWall);

    const rightWallBack = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.2, 0.28), hullMat);
    rightWallBack.position.set(-1.7, 0.9, 1.55);
    boat.add(rightWallBack);

    const rightWallBroken = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.28), darkMat);
    rightWallBroken.position.set(2.1, 0.45, 2.0);
    rightWallBroken.rotation.y = 0.45;
    rightWallBroken.rotation.x = 0.7;
    boat.add(rightWallBroken);

    // Bow & Stern
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.8, 4), darkMat);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.position.set(4.5, 0.9, 0);
    boat.add(bow);

    const stern = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, 3.4), darkMat);
    stern.position.set(-3.55, 1.0, 0);
    boat.add(stern);

    // Snapped Mast & Tattered Sail
    const mastBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.4, 8), darkMat);
    mastBottom.position.set(0.5, 2.0, 0);
    mastBottom.rotation.z = -0.18;
    boat.add(mastBottom);

    const mastTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 3.5, 8), darkMat);
    mastTop.position.set(2.3, 2.1, -0.7);
    mastTop.rotation.z = -1.2;
    mastTop.rotation.y = 0.3;
    boat.add(mastTop);

    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.1), sailMat);
    sail.position.set(1.6, 2.2, -0.5);
    sail.rotation.y = 0.4;
    sail.rotation.z = -0.5;
    boat.add(sail);

    // Scattered wooden planks nearby
    for (let i = 0; i < 4; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.38), hullMat);
      plank.position.set(3.5 + i * 1.1, 0.12, -2.6 + (i % 2) * 5.2);
      plank.rotation.y = i * 0.9;
      boat.add(plank);
    }

    boat.position.set(bx, by - 0.1, bz);
    boat.rotation.y = 0.22;
    boat.rotation.z = -0.11;
    boat.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    scene.add(boat);

    // Starter Supply Chest right by the broken boat — raw materials to craft your first tools & objects!
    createChest(scene, interactables, bx + 4.5, bz + 2.2, '⛵ 부서진 배 재료 상자', {
      wood: 6,
      stone: 5,
      sand: 4,
      berry: 3,
    });
  }

  // Create Openable Treasure Chest
  function createChest(scene, interactables, x, z, label, loot) {
    const y = ADV.terrain.getHeight(x, z);
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x8b4513 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xffb703 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.85), bodyMat);
    base.position.y = 0.36;
    group.add(base);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.28, 0.9), bodyMat);
    lid.position.y = 0.86;
    lid.name = 'chestLid';
    group.add(lid);

    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.94), goldMat);
    lock.position.y = 0.72;
    group.add(lock);

    group.position.set(x, y, z);
    group.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    scene.add(group);

    interactables.push({
      kind: 'chest',
      label,
      x,
      y,
      z,
      mesh: group,
      loot,
      opened: false,
    });
  }

  // Create Village Huts, Campfire, Well, Potato Farm
  function createVillage(scene, gatherables, worldColliders) {
    const hutPositions = [
      { x: -34 * S, z: 16 * S, rot: 0.35 },
      { x: -16 * S, z: 14 * S, rot: -0.45 },
      { x: -35 * S, z: 38 * S, rot: 1.2 },
      { x: -12 * S, z: 42 * S, rot: -1.6 },
    ];

    const tex = ADV.textures ? ADV.textures.get() : null;
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xe6cbb0,
      map: tex ? tex.woodPlank : null,
      roughness: 0.88,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xb88b61,
      map: tex ? tex.woodDark : null,
      roughness: 0.9,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xc96b38, roughness: 0.92 });
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x4a2c16 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });

    for (const h of hutPositions) {
      const y = ADV.terrain.getHeight(h.x, h.z);
      const hut = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.4, 4.6), wallMat);
      body.position.y = 1.7;
      hut.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.6, 4), roofMat);
      roof.position.y = 4.6;
      roof.rotation.y = Math.PI / 4;
      hut.add(roof);

      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.16), doorMat);
      door.position.set(0, 1.0, 2.32);
      hut.add(door);

      for (const sx of [-1.5, 1.5]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.14), winMat);
        win.position.set(sx, 2.0, 2.32);
        hut.add(win);
      }

      const base = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 4.9), trimMat);
      base.position.y = 0.18;
      hut.add(base);

      hut.position.set(h.x, y, h.z);
      hut.rotation.y = h.rot;
      hut.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      scene.add(hut);

      if (worldColliders) {
        worldColliders.push({ x: h.x, y, z: h.z, rotY: h.rot, halfW: 2.65, halfD: 2.35, height: 3.6 });
      }
    }

    // Central Village Campfire
    const cx = -24 * S, cz = 28 * S;
    const cy = ADV.terrain.getHeight(cx, cz);
    const fireGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.32, 0),
        new THREE.MeshLambertMaterial({ color: 0x7a8288 })
      );
      stone.position.set(Math.cos(ang) * 0.9, 0.2, Math.sin(ang) * 0.9);
      fireGroup.add(stone);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.15, 6),
      new THREE.MeshBasicMaterial({ color: 0xff7b00 })
    );
    flame.position.y = 0.65;
    flame.name = 'campfireFlame';
    fireGroup.add(flame);

    const fireLight = new THREE.PointLight(0xff8c42, 1.4, 24);
    fireLight.position.y = 1.6;
    fireGroup.add(fireLight);

    fireGroup.position.set(cx, cy, cz);
    scene.add(fireGroup);

    // Village Signpost
    const sign = createSignpost('🏘️ 평화로운 마을');
    sign.position.set(-40 * S, ADV.terrain.getHeight(-40 * S, 28 * S), 28 * S);
    sign.rotation.y = -Math.PI / 2;
    scene.add(sign);

    // Village Potato Farm (harvestable 감자!)
    const farmX = -26 * S, farmZ = 44 * S;
    const fy = ADV.terrain.getHeight(farmX, farmZ);
    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.2, 5.5),
      new THREE.MeshLambertMaterial({ color: 0x5c4033 })
    );
    soil.position.set(farmX, fy + 0.08, farmZ);
    scene.add(soil);

    for (let gx = -3; gx <= 3; gx += 2) {
      for (let gz = -1.6; gz <= 1.6; gz += 1.6) {
        addGatherable(scene, gatherables, 'potato_plant', farmX + gx, farmZ + gz);
      }
    }

    return { fireGroup, flame, fireLight };
  }

  // Create "집 지을 수 있는 곳" (Build Zone Markers & Sign)
  function createBuildZone(scene) {
    const cx = 22 * S, cz = 24 * S;
    const sign = createSignpost('🏠 집 지을 수 있는 곳', '#2a6f4b');
    sign.position.set(4 * S, ADV.terrain.getHeight(4 * S, 24 * S), 24 * S);
    sign.rotation.y = -Math.PI / 2;
    scene.add(sign);

    // Corner decorative posts outlining the sunlit build meadow
    const postMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const corners = [
      [cx - 22, cz - 18],
      [cx + 22, cz - 18],
      [cx - 22, cz + 18],
      [cx + 22, cz + 18],
    ];
    for (const [px, pz] of corners) {
      const py = ADV.terrain.getHeight(px, pz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.3, 6), postMat);
      post.position.set(px, py + 1.15, pz);
      post.castShadow = true;
      scene.add(post);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), lanternMat);
      lamp.position.set(px, py + 2.45, pz);
      scene.add(lamp);
    }
  }

  // Create Ruined Village ("멸망한 마을")
  function createRuinedVillage(scene, interactables, worldColliders) {
    const tex = ADV.textures ? ADV.textures.get() : null;
    const ruinMat = new THREE.MeshStandardMaterial({
      color: 0xb5bec7,
      map: tex ? tex.stone : null,
      bumpMap: tex ? tex.stone : null,
      bumpScale: 0.1,
      roughness: 0.95,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x7c848c,
      map: tex ? tex.stone : null,
      roughness: 0.95,
    });
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x4cc9f0 });

    const sign = createSignpost('🏚️ 멸망한 마을', '#3d405b');
    sign.position.set(28 * S, ADV.terrain.getHeight(28 * S, 0), 0);
    scene.add(sign);

    const ruins = [
      { x: 38 * S, z: -18 * S, rot: 0.2 },
      { x: 58 * S, z: -24 * S, rot: -0.6 },
      { x: 46 * S, z: -48 * S, rot: 0.9 },
      { x: 64 * S, z: -56 * S, rot: 0.1 },
    ];

    for (const r of ruins) {
      const y = ADV.terrain.getHeight(r.x, r.z);
      const g = new THREE.Group();

      // Half-collapsed stone walls
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.8, 0.45), ruinMat);
      w1.position.set(0, 1.4, -2.5);
      g.add(w1);

      const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 4.6), ruinMat);
      w2.position.set(-2.6, 1.05, -0.2);
      g.add(w2);

      const w3 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.45), darkMat);
      w3.position.set(1.1, 0.6, 2.3);
      g.add(w3);

      // Collapsed beam
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.26, 0.35), darkMat);
      beam.position.set(0.3, 1.7, 0);
      beam.rotation.z = -0.38;
      beam.rotation.y = 0.25;
      g.add(beam);

      // Eerie blue lantern
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.28), ghostMat);
      lantern.position.set(-2.1, 2.35, -2.1);
      g.add(lantern);

      g.position.set(r.x, y, r.z);
      g.rotation.y = r.rot;
      g.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      scene.add(g);

      if (worldColliders) {
        // Transform local wall offsets into world colliders so ruined stone walls are solid too!
        const cos = Math.cos(r.rot), sin = Math.sin(r.rot);
        const addLocalWall = (lx, lz, hw, hd, hh) => {
          const wx = r.x + lx * cos + lz * sin;
          const wz = r.z - lx * sin + lz * cos;
          worldColliders.push({ x: wx, y, z: wz, rotY: r.rot, halfW: hw, halfD: hd, height: hh });
        };
        addLocalWall(0, -2.5, 2.75, 0.28, 2.9);
        addLocalWall(-2.6, -0.2, 0.28, 2.3, 2.2);
        addLocalWall(1.1, 2.3, 1.6, 0.28, 1.3);
      }
    }

    // Hidden Treasure Chests in Ruined Village!
    createChest(scene, interactables, 39 * S, -18 * S, '🏚️ 폐허의 무기 상자', {
      gun: 1,
      bullet: 12,
      glass: 4,
      steak: 2,
    });
    createChest(scene, interactables, 47 * S, -48 * S, '🏚️ 멸망한 마을 보물 상자', {
      sword: 1,
      shield: 1,
      cookie: 4,
      ore: 4,
    });
    createChest(scene, interactables, 63 * S, -55 * S, '🏚️ 오래된 식량 상자', {
      steak: 3,
      bread: 3,
      glass: 3,
    });
  }

  // Create Lake Props ("호수")
  function createLakeProps(scene) {
    const rng = makeRng(404);
    const padMat = new THREE.MeshLambertMaterial({ color: 0x40916c });
    const flowerMat = new THREE.MeshLambertMaterial({ color: 0xff8fab });

    for (let i = 0; i < 24; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 4 + rng() * 22;
      const lx = ADV.LAKE_CENTER.x + Math.cos(ang) * rad;
      const lz = ADV.LAKE_CENTER.z + Math.sin(ang) * rad;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 10), padMat);
      pad.position.set(lx, ADV.LAKE_LEVEL + 0.04, lz);
      scene.add(pad);

      if (rng() > 0.5) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.26, 6), flowerMat);
        flower.position.set(lx, ADV.LAKE_LEVEL + 0.18, lz);
        scene.add(flower);
      }
    }

    // Small wooden pier on the north side of the lake
    const px = ADV.LAKE_CENTER.x;
    const pz = ADV.LAKE_CENTER.z - 28;
    const pier = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 8.0), woodMat);
    deck.position.set(px, ADV.LAKE_LEVEL + 0.35, pz);
    pier.add(deck);
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [pz - 3, pz, pz + 3]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 6), woodMat);
        leg.position.set(px + sx, ADV.LAKE_LEVEL - 0.75, sz);
        pier.add(leg);
      }
    }
    scene.add(pier);

    const sign = createSignpost('💧 맑은 호수 (수영·양동이·낚시!)', '#1d6f8a');
    sign.position.set(px + 5, ADV.terrain.getHeight(px + 5, pz - 5), pz - 5);
    scene.add(sign);
  }

  // Create Gatherable Resource Node (Tree, Rock, Ore, Crystal, Sand, Dirt, Berry, Potato)
  function addGatherable(scene, gatherables, kind, x, z, rngVal = 0.5) {
    const y = ADV.terrain.getHeight(x, z);
    const group = new THREE.Group();
    let hp = 3;
    let preferredTool = null;
    let drops = {};
    let label = '';
    let radius = 1.1;

    if (kind === 'tree_normal' || kind === 'tree_monster' || kind === 'tree_mystic' || kind === 'tree_palm') {
      preferredTool = 'axe';
      hp = 3;
      drops = { wood: 3 };
      label = '🪵 나무 (도끼로 베기)';
      radius = 1.0;

      const tex = ADV.textures ? ADV.textures.get() : null;
      const scale = 0.85 + rngVal * 0.55;
      if (kind === 'tree_palm') {
        // Realistic curved multi-segment tropical palm trunk with real photo bark!
        const trunkMat = new THREE.MeshStandardMaterial({
          color: 0xd9c2a8,
          map: tex ? tex.bark : null,
          bumpMap: tex ? tex.bark : null,
          bumpScale: 0.1,
          roughness: 0.92,
        });
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.5 * scale, 9), trunkMat);
        seg1.position.set(0.08, 1.25 * scale, 0);
        seg1.rotation.z = -0.1;
        group.add(seg1);

        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 2.3 * scale, 9), trunkMat);
        seg2.position.set(0.38, 3.45 * scale, 0);
        seg2.rotation.z = -0.2;
        group.add(seg2);

        const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 1.8 * scale, 9), trunkMat);
        seg3.position.set(0.75, 5.15 * scale, 0);
        seg3.rotation.z = -0.28;
        group.add(seg3);

        // Coconuts tucked beneath the palm crown
        const cocoMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
        for (let c = 0; c < 3; c++) {
          const ca = (c / 3) * Math.PI * 2;
          const coco = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 7), cocoMat);
          coco.position.set(0.95 + Math.cos(ca) * 0.22, 5.75 * scale, Math.sin(ca) * 0.22);
          group.add(coco);
        }

        // Curved arched feathery pinnate palm fronds (alpha-cutout botanical texture!)
        const frondMat = new THREE.MeshStandardMaterial({
          map: tex ? tex.palmFrond : null,
          alphaTest: 0.32,
          side: THREE.DoubleSide,
          roughness: 0.78,
        });
        const frondGeo = new THREE.PlaneGeometry(1.55, 3.6, 2, 6);
        const fp = frondGeo.attributes.position;
        for (let vi = 0; vi < fp.count; vi++) {
          const yNorm = (fp.getY(vi) + 1.8) / 3.6; // 0 at base, 1 at tip
          const arch = Math.sin(yNorm * Math.PI) * 0.55 - yNorm * yNorm * 1.15;
          fp.setZ(vi, arch);
          fp.setY(vi, yNorm * 3.5); // pivot at base (0)
        }
        frondGeo.computeVertexNormals();

        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + rngVal;
          const frondHolder = new THREE.Group();
          frondHolder.position.set(0.98, 5.95 * scale, 0);
          frondHolder.rotation.y = ang;
          const frond = new THREE.Mesh(frondGeo, frondMat);
          frond.rotation.x = 1.12 + (i % 2) * 0.22;
          frondHolder.add(frond);
          group.add(frondHolder);
        }
      } else {
        // Photorealistic Organic Multi-Cluster Tree (real photo bark + real dense forest foliage!)
        const trunkTint = kind === 'tree_monster' ? 0x8a7b85 : (kind === 'tree_mystic' ? 0x8ca8bd : 0xcfb9a4);
        const leafTint  = kind === 'tree_monster' ? 0x564d73 : (kind === 'tree_mystic' ? 0x58e8d6 : 0xb8d9a3);
        const leafEmissive = kind === 'tree_mystic' ? 0x0b4a46 : 0x000000;

        const trunkMat = new THREE.MeshStandardMaterial({
          color: trunkTint,
          map: tex ? tex.bark : null,
          bumpMap: tex ? tex.bark : null,
          bumpScale: 0.12,
          roughness: 0.94,
        });
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.44 * scale, 4.1 * scale, 9), trunkMat);
        trunk.position.y = 2.05 * scale;
        group.add(trunk);

        // Two subtle branches
        for (const side of [-1, 1]) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.18 * scale, 1.8 * scale, 6), trunkMat);
          br.position.set(side * 0.65 * scale, 3.4 * scale, side * 0.25 * scale);
          br.rotation.z = side * -0.68;
          group.add(br);
        }

        const leafMat = new THREE.MeshStandardMaterial({
          color: leafTint,
          map: tex ? tex.foliage : null,
          bumpMap: tex ? tex.foliage : null,
          bumpScale: 0.14,
          emissive: leafEmissive,
          roughness: 0.88,
        });

        // Layered organic irregular foliage clusters instead of geometric cones!
        const clusters = [
          { x: 0,    y: 4.5, z: 0,    r: 2.05 },
          { x: -1.1, y: 4.1, z: 0.6,  r: 1.45 },
          { x: 1.05, y: 4.2, z: -0.5, r: 1.50 },
          { x: 0.3,  y: 4.0, z: 1.05, r: 1.38 },
          { x: -0.4, y: 4.1, z: -1.0, r: 1.35 },
          { x: 0.1,  y: 5.7, z: 0.1,  r: 1.42 },
        ];
        for (const cl of clusters) {
          const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(cl.r * scale, 1), leafMat);
          crown.position.set(cl.x * scale, cl.y * scale, cl.z * scale);
          crown.scale.set(1.08, 0.86, 1.04);
          crown.rotation.set(rngVal * 3, cl.x * 2, cl.z * 2);
          group.add(crown);
        }

        if (kind === 'tree_mystic') {
          drops = { wood: 2, berry: 1 };
          label = '✨ 신비의 나무 (도끼로 베기)';
        }
      }
    } else if (kind === 'rock') {
      preferredTool = 'pickaxe';
      hp = 3;
      drops = { stone: 3 };
      label = '🪨 바위 (곡괭이로 캐기)';
      radius = 1.25;

      const tex = ADV.textures ? ADV.textures.get() : null;
      const s = 0.9 + rngVal * 0.6;
      const rockGeo = new THREE.IcosahedronGeometry(1.1 * s, 2);
      const rp = rockGeo.attributes.position;
      for (let vi = 0; vi < rp.count; vi++) {
        const vx = rp.getX(vi), vy = rp.getY(vi), vz = rp.getZ(vi);
        const n = 0.85 + Math.sin(vx * 3.1 + rngVal * 9) * Math.cos(vz * 2.7 + vy * 2.3) * 0.18;
        rp.setXYZ(vi, vx * n, vy * n, vz * n);
      }
      rockGeo.computeVertexNormals();
      const mesh = new THREE.Mesh(
        rockGeo,
        new THREE.MeshStandardMaterial({
          color: 0xd8dce0,
          map: tex ? tex.rock : null,
          bumpMap: tex ? tex.rock : null,
          bumpScale: 0.14,
          roughness: 0.92,
        })
      );
      mesh.position.y = 0.65 * s;
      mesh.scale.set(1.2, 0.85, 1.0);
      group.add(mesh);
    } else if (kind === 'ore') {
      preferredTool = 'pickaxe';
      hp = 4;
      drops = { ore: 3, stone: 2 };
      label = '⛓️ 철광석 광맥 (곡괭이로 캐기)';
      radius = 1.35;

      const tex = ADV.textures ? ADV.textures.get() : null;
      const s = 0.95 + rngVal * 0.52;

      // Photorealistic displaced dark-granite host boulder
      const rockGeo = new THREE.IcosahedronGeometry(1.18 * s, 2);
      const rp = rockGeo.attributes.position;
      for (let vi = 0; vi < rp.count; vi++) {
        const vx = rp.getX(vi), vy = rp.getY(vi), vz = rp.getZ(vi);
        const disp = 0.84 + Math.sin(vx * 3.4 + rngVal * 12) * Math.cos(vz * 2.9 + vy * 2.1) * 0.2;
        rp.setXYZ(vi, vx * disp * 1.15, vy * disp * 0.88, vz * disp);
      }
      rockGeo.computeVertexNormals();
      const rock = new THREE.Mesh(
        rockGeo,
        new THREE.MeshStandardMaterial({
          color: 0x737b82,
          map: tex ? tex.rock : null,
          bumpMap: tex ? tex.rock : null,
          bumpScale: 0.16,
          roughness: 0.93,
          metalness: 0.08,
        })
      );
      rock.position.y = 0.72 * s;
      group.add(rock);

      // Gleaming metallic raw iron-ore seams + natural oxidized iron-rust crust protruding from the granite!
      const rawIronMat = new THREE.MeshStandardMaterial({
        color: 0xc9d4df,
        map: tex ? tex.rock : null,
        roughness: 0.22,
        metalness: 0.9,
      });
      const ironOxideMat = new THREE.MeshStandardMaterial({
        color: 0x8b4d2e,
        map: tex ? tex.rock : null,
        roughness: 0.72,
        metalness: 0.35,
      });

      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + rngVal * 4;
        const elev = 0.45 + (i % 3) * 0.28;
        const distR = 0.78 * s;

        // Oxidized iron-rust halo seam
        const rustPatch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 * s, 0), ironOxideMat);
        rustPatch.position.set(Math.cos(ang) * distR, elev * s, Math.sin(ang) * distR);
        rustPatch.scale.set(1.2, 0.75, 1.1);
        rustPatch.rotation.set(i * 0.7, ang, i * 0.4);
        group.add(rustPatch);

        // Exposed bright metallic raw-iron nugget
        const nugget = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * s, 0), rawIronMat);
        nugget.position.set(Math.cos(ang) * (distR + 0.14 * s), (elev + 0.06) * s, Math.sin(ang) * (distR + 0.14 * s));
        nugget.scale.set(1.15, 0.85, 0.9);
        nugget.rotation.set(ang, i * 1.1, 0.5);
        group.add(nugget);
      }
    } else if (kind === 'crystal') {
      preferredTool = 'pickaxe';
      hp = 3;
      drops = { crystal: 2, glass: 1 };
      label = '🔮 신비의 결정 (곡괭이로 캐기)';
      radius = 1.0;

      const cMat = new THREE.MeshPhongMaterial({
        color: 0xb5179e,
        emissive: 0x560bad,
        shininess: 100,
      });
      for (let i = 0; i < 3; i++) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6 + i * 0.35, 5), cMat);
        shard.position.set((i - 1) * 0.35, 0.85, (i % 2) * 0.2);
        shard.rotation.z = (i - 1) * 0.28;
        group.add(shard);
      }
    } else if (kind === 'berry_bush') {
      hp = 1;
      drops = { berry: 3 };
      label = '🫐 열매 덤불 (클릭해서 채집)';
      radius = 0.9;

      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75, 1),
        new THREE.MeshLambertMaterial({ color: 0x2b9348 })
      );
      bush.position.y = 0.55;
      group.add(bush);

      const berryMat = new THREE.MeshBasicMaterial({ color: 0xff4d6d });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), berryMat);
        b.position.set(Math.cos(ang) * 0.6, 0.65 + (i % 2) * 0.22, Math.sin(ang) * 0.6);
        group.add(b);
      }
    } else if (kind === 'potato_plant') {
      hp = 1;
      drops = { potato: 2 };
      label = '🥔 감자 작물 (클릭해서 수확)';
      radius = 0.7;

      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.65, 5),
        new THREE.MeshLambertMaterial({ color: 0x55a630 })
      );
      leaf.position.y = 0.35;
      group.add(leaf);
      const pot = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 6, 6),
        new THREE.MeshLambertMaterial({ color: 0xd4a373 })
      );
      pot.position.set(0.18, 0.18, 0.15);
      group.add(pot);
    } else if (kind === 'sand_pile') {
      hp = 1;
      drops = { sand: 3 };
      label = '🏖️ 모래 더미 (클릭해서 채집)';
      radius = 0.95;

      const mound = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 0.55, 8),
        new THREE.MeshLambertMaterial({ color: 0xf4d58d })
      );
      mound.position.y = 0.26;
      group.add(mound);
    } else if (kind === 'dirt_pile') {
      hp = 1;
      drops = { dirt: 3 };
      label = '🟫 흙 더미 (클릭해서 채집)';
      radius = 0.95;

      const mound = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 0.55, 7),
        new THREE.MeshLambertMaterial({ color: 0x7f5539 })
      );
      mound.position.y = 0.26;
      group.add(mound);
    }

    group.position.set(x, y, z);
    group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    scene.add(group);

    const node = {
      kind,
      label,
      preferredTool,
      drops,
      hp,
      maxHp: hp,
      x,
      y,
      z,
      radius,
      mesh: group,
      active: true,
      respawnTimer: 0,
    };
    group.userData.gatherable = node;
    gatherables.push(node);
    return node;
  }

  // Populate the entire island with trees, ores, crystals, berries, dirt, sand, clouds, fireflies!
  function buildWorld(scene) {
    const rng = makeRng(20261220);
    const gatherables = [];
    const interactables = [];
    const worldColliders = [];
    const fireflies = [];
    const clouds = [];

    // 1. Key Landmarks
    createBrokenBoat(scene, interactables);
    const villageRefs = createVillage(scene, gatherables, worldColliders);
    createBuildZone(scene);
    createRuinedVillage(scene, interactables, worldColliders);
    createLakeProps(scene);

    // Ready-to-use 3D Workbenches in Village & Build Zone! (Players can also craft & place their own anywhere!)
    const worldBenches = [
      { x: -17.5 * S, z: 30.5 * S, rot: 0.3, label: '🛠️ 마을 작업대' },
      { x: 18 * S,    z: 22 * S,   rot: -0.4, label: '🛠️ 초원 작업대' },
    ];
    for (const wb of worldBenches) {
      const wy = ADV.terrain.getHeight(wb.x, wb.z);
      const wbMesh = ADV.createBuildingMesh('workbench', false);
      wbMesh.position.set(wb.x, wy, wb.z);
      wbMesh.rotation.y = wb.rot;
      scene.add(wbMesh);
      interactables.push({
        kind: 'workbench',
        label: wb.label,
        x: wb.x,
        y: wy,
        z: wb.z,
        mesh: wbMesh,
      });
    }

    // Extra Zone Signs so exploration feels exciting & readable
    const sMonster = createSignpost('🌲 괴물의 숲 (위험!)', '#3c1f57');
    sMonster.position.set(-10 * S, ADV.terrain.getHeight(-10 * S, -48 * S), -48 * S);
    scene.add(sMonster);

    const sMystic = createSignpost('✨ 신비의 숲 (신비의 사슴 서식지)', '#146b6b');
    sMystic.position.set(16 * S, ADV.terrain.getHeight(16 * S, 56 * S), 56 * S);
    scene.add(sMystic);

    const sOre = createSignpost('⛏️ 광석이 철철!', '#5a524c');
    sOre.position.set(-12 * S, ADV.terrain.getHeight(-12 * S, 112 * S), 112 * S);
    scene.add(sOre);

    // Bonus treasure chest in Mystic Forest & Ore Zone!
    createChest(scene, interactables, 52 * S, 92 * S, '✨ 신비의 숲 보물 상자', {
      staff: 1,
      crystal: 3,
      cookie: 4,
      berry: 5,
    });
    createChest(scene, interactables, -52 * S, 152 * S, '⛏️ 광부의 상자', {
      pickaxe: 1,
      bomb: 3,
      ore: 5,
      stone: 6,
      steak: 2,
    });

    // 2. Scatter biome-authentic gatherables across the entire expanded island!
    const placedPts = [];
    function canPlace(x, z, minDist) {
      if (ADV.terrain.signedDistanceToIsland(x, z) < 5) return false;
      const h = ADV.terrain.getHeight(x, z);
      if (h < ADV.SEA_LEVEL + 0.5) return false;
      if (ADV.terrain.lakeFactor(x, z) < 1.05) return false;
      // Keep Village center, Build Zone center, and Broken Boat clear
      if (Math.hypot(x - (-66 * S), z - 36 * S) < 13) return false;
      if (Math.hypot(x - (-24 * S), z - 28 * S) < 24) return false;
      if (Math.hypot(x - 22 * S, z - 24 * S) < 26) return false;
      for (const p of placedPts) {
        if ((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < minDist * minDist) return false;
      }
      placedPts.push({ x, z });
      return true;
    }

    for (let i = 0; i < 1080; i++) {
      const x = (-112 + rng() * 200) * S;
      const z = (-180 + rng() * 365) * S;
      const zone = ADV.terrain.getZoneAt(x, z);

      if (zone === 'beach') {
        if (!canPlace(x, z, 6.2)) continue;
        const r = rng();
        if (r < 0.35) addGatherable(scene, gatherables, 'tree_palm', x, z, rng());
        else if (r < 0.72) addGatherable(scene, gatherables, 'sand_pile', x, z, rng());
        else addGatherable(scene, gatherables, 'berry_bush', x, z, rng());
      } else if (zone === 'monster_forest') {
        if (!canPlace(x, z, 6.8)) continue;
        const r = rng();
        if (r < 0.72) addGatherable(scene, gatherables, 'tree_monster', x, z, rng());
        else if (r < 0.88) addGatherable(scene, gatherables, 'rock', x, z, rng());
        else addGatherable(scene, gatherables, 'dirt_pile', x, z, rng());
      } else if (zone === 'mystic_forest') {
        if (!canPlace(x, z, 6.8)) continue;
        const r = rng();
        if (r < 0.54) addGatherable(scene, gatherables, 'tree_mystic', x, z, rng());
        else if (r < 0.76) addGatherable(scene, gatherables, 'crystal', x, z, rng());
        else addGatherable(scene, gatherables, 'berry_bush', x, z, rng());
      } else if (zone === 'ore_zone') {
        if (!canPlace(x, z, 5.8)) continue;
        const r = rng();
        if (r < 0.62) addGatherable(scene, gatherables, 'ore', x, z, rng());
        else if (r < 0.90) addGatherable(scene, gatherables, 'rock', x, z, rng());
        else addGatherable(scene, gatherables, 'dirt_pile', x, z, rng());
      } else if (zone === 'ruined_village') {
        if (!canPlace(x, z, 7.2)) continue;
        const r = rng();
        if (r < 0.45) addGatherable(scene, gatherables, 'rock', x, z, rng());
        else if (r < 0.75) addGatherable(scene, gatherables, 'tree_normal', x, z, rng());
        else addGatherable(scene, gatherables, 'dirt_pile', x, z, rng());
      } else if (zone === 'village' || zone === 'build_zone') {
        if (!canPlace(x, z, 8.2)) continue;
        const r = rng();
        if (r < 0.45) addGatherable(scene, gatherables, 'tree_normal', x, z, rng());
        else if (r < 0.68) addGatherable(scene, gatherables, 'berry_bush', x, z, rng());
        else if (r < 0.85) addGatherable(scene, gatherables, 'rock', x, z, rng());
        else addGatherable(scene, gatherables, 'dirt_pile', x, z, rng());
      }
    }

    // 3. Floating Fireflies in Mystic Forest ("신비의 숲")
    const ffMat = new THREE.MeshBasicMaterial({ color: 0x72efdd });
    const ffGeom = new THREE.SphereGeometry(0.16, 6, 6);
    for (let i = 0; i < 55; i++) {
      const fx = (10 + rng() * 64) * S;
      const fz = (52 + rng() * 68) * S;
      if (ADV.terrain.signedDistanceToIsland(fx, fz) < 5) continue;
      const fy = ADV.terrain.getHeight(fx, fz) + 1.5 + rng() * 3.8;
      const m = new THREE.Mesh(ffGeom, ffMat);
      m.position.set(fx, fy, fz);
      scene.add(m);
      fireflies.push({ mesh: m, baseX: fx, baseY: fy, baseZ: fz, phase: rng() * 10 });
    }

    // 4. Photorealistic Sky Panorama already renders real sunlit volumetric cumulus clouds!

    // 5. Photorealistic Crossed Botanical Grass Tufts across the Expanded Island! (Single draw call = 60 FPS!)
    const tex = ADV.textures ? ADV.textures.get() : null;
    const grassCount = 1750;
    const p1 = new THREE.PlaneGeometry(1.2, 1.0);
    p1.translate(0, 0.45, 0);
    const grassMat = new THREE.MeshStandardMaterial({
      map: tex ? tex.grassTuft : null,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.9,
      color: 0xffffff,
    });
    const grassInst = new THREE.InstancedMesh(p1, grassMat, grassCount * 2);
    const dummy = new THREE.Object3D();
    const gCol = new THREE.Color();
    let placedGrass = 0;
    for (let tries = 0; tries < 6200 && placedGrass < grassCount; tries++) {
      const gx = (-105 + rng() * 190) * S;
      const gz = (-175 + rng() * 340) * S;
      if (ADV.terrain.signedDistanceToIsland(gx, gz) < 9) continue;
      const gy = ADV.terrain.getHeight(gx, gz);
      if (gy < 1.9 || ADV.terrain.lakeFactor(gx, gz) < 1.05) continue;
      const zId = ADV.terrain.getZoneAt(gx, gz);
      if (zId === 'beach' || zId === 'ore_zone') continue;

      const sc = 0.75 + rng() * 0.88;
      const rotY = rng() * Math.PI;
      if (zId === 'mystic_forest') gCol.setHex(0x6af0e0);
      else if (zId === 'monster_forest') gCol.setHex(0x636e69);
      else if (zId === 'ruined_village') gCol.setHex(0x8e9982);
      else gCol.setHex(0xd8f0c0);

      for (let cross = 0; cross < 2; cross++) {
        const idx = placedGrass * 2 + cross;
        dummy.position.set(gx, gy - 0.05, gz);
        dummy.rotation.set(0, rotY + cross * (Math.PI / 2), 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        grassInst.setMatrixAt(idx, dummy.matrix);
        grassInst.setColorAt(idx, gCol);
      }
      placedGrass++;
    }
    grassInst.count = placedGrass * 2;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    scene.add(grassInst);

    // 6. Soaring Seagulls circling high above the Beach & Ocean!
    const seagulls = [];
    const birdMat = new THREE.MeshBasicMaterial({ color: 0xf8f9fa, side: THREE.DoubleSide });
    for (let i = 0; i < 10; i++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.3), birdMat);
      wingL.position.x = -0.5;
      wingL.rotation.x = -Math.PI / 2;
      wingL.name = 'wingL';
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.3), birdMat);
      wingR.position.x = 0.5;
      wingR.rotation.x = -Math.PI / 2;
      wingR.name = 'wingR';
      bird.add(wingL, wingR);
      scene.add(bird);
      seagulls.push({
        mesh: bird,
        wingL,
        wingR,
        cx: (-65 + (rng() - 0.5) * 80) * S,
        cz: (30 + (rng() - 0.5) * 120) * S,
        radius: 22 + rng() * 32,
        alt: 24 + rng() * 18,
        speed: 0.2 + rng() * 0.16,
        phase: rng() * Math.PI * 2,
      });
    }

    return { gatherables, interactables, worldColliders, fireflies, clouds, seagulls, villageRefs };
  }

  ADV.world = {
    buildWorld,
  };
})();
