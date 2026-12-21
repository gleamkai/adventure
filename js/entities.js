(function () {
  window.ADV = window.ADV || {};

  // Helper: Create floating 3D Name + HP bar sprite above monsters
  function createHealthBarSprite(name) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.4, 0.6, 1);
    sprite.userData = { canvas, tex, name, lastRatio: -1 };
    updateHealthBarSprite(sprite, 1);
    return sprite;
  }

  function updateHealthBarSprite(sprite, ratio) {
    const ud = sprite.userData;
    const clamped = Math.max(0, Math.min(1, ratio));
    if (Math.abs(ud.lastRatio - clamped) < 0.02) return;
    ud.lastRatio = clamped;

    const ctx = ud.canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 64);

    ctx.fillStyle = 'rgba(12, 16, 28, 0.72)';
    ctx.fillRect(16, 4, 224, 54);

    ctx.fillStyle = '#fff4d2';
    ctx.font = 'bold 20px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ud.name, 128, 28);

    ctx.fillStyle = '#2b2d42';
    ctx.fillRect(32, 38, 192, 14);

    ctx.fillStyle = clamped > 0.4 ? '#ff4d6d' : '#ff9f1c';
    ctx.fillRect(34, 40, Math.round(188 * clamped), 10);

    ud.tex.needsUpdate = true;
  }

  // Build 3D Monster Mesh (4 distinct creatures!)
  function createMonsterMesh(kind) {
    const group = new THREE.Group();

    if (kind === 'goblin') {
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x3b8c47 });
      const darkMat = new THREE.MeshLambertMaterial({ color: 0x24592c });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.0, 0.6), bodyMat);
      body.position.y = 1.02;
      group.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.68), bodyMat);
      head.position.y = 1.85;
      group.add(head);

      for (const sx of [-0.5, 0.5]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 4), darkMat);
        ear.position.set(sx, 1.92, 0);
        ear.rotation.z = sx < 0 ? 1.1 : -1.1;
        group.add(ear);
      }

      for (const sx of [-0.18, 0.18]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.08), eyeMat);
        eye.position.set(sx, 1.9, 0.35);
        group.add(eye);
      }

      const club = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 1.1, 6), new THREE.MeshLambertMaterial({ color: 0x6f4518 }));
      club.position.set(0.58, 1.15, 0.35);
      club.rotation.x = 0.8;
      group.add(club);

      for (const sx of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.58, 0.25), darkMat);
        leg.position.set(sx, 0.29, 0);
        group.add(leg);
      }
    } else if (kind === 'slime') {
      // Hopping Spiky Forest Slime Monster!
      const slimeMat = new THREE.MeshPhongMaterial({
        color: 0x7b2cbf,
        emissive: 0x240046,
        shininess: 85,
        transparent: true,
        opacity: 0.92,
      });
      const spikeMat = new THREE.MeshLambertMaterial({ color: 0xc77dff });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x80ffdb });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.25), slimeMat);
      body.position.y = 0.52;
      group.add(body);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.4;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 5), spikeMat);
        spike.position.set(Math.cos(ang) * 0.45, 1.15, Math.sin(ang) * 0.45);
        group.add(spike);
      }

      for (const sx of [-0.26, 0.26]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.08), eyeMat);
        eye.position.set(sx, 0.62, 0.64);
        group.add(eye);
      }
    } else if (kind === 'beast') {
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x3c1f57 });
      const hornMat = new THREE.MeshLambertMaterial({ color: 0x1e132b });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a6d });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.65), bodyMat);
      body.position.y = 1.08;
      group.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.82, 0.88), bodyMat);
      head.position.set(0, 1.5, 0.95);
      group.add(head);

      for (const sx of [-0.36, 0.36]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, 5), hornMat);
        horn.position.set(sx, 2.1, 0.85);
        horn.rotation.x = 0.3;
        group.add(horn);

        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.08), eyeMat);
        eye.position.set(sx * 0.65, 1.6, 1.38);
        group.add(eye);
      }

      for (const sx of [-0.42, 0.42]) {
        for (const sz of [-0.58, 0.58]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.78, 0.3), hornMat);
          leg.position.set(sx, 0.39, sz);
          group.add(leg);
        }
      }
    } else if (kind === 'boss') {
      // Boss: 숲의 대왕 괴물
      const bodyMat = new THREE.MeshLambertMaterial({ color: 0x2c1442 });
      const crownMat = new THREE.MeshLambertMaterial({ color: 0xffb703 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a6d });

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.6, 1.6), bodyMat);
      body.position.y = 2.45;
      group.add(body);

      const head = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.55, 1.55), bodyMat);
      head.position.y = 4.45;
      group.add(head);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.78, 0.48, 6), crownMat);
      crown.position.y = 5.45;
      group.add(crown);

      for (const sx of [-0.44, 0.44]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.12), eyeMat);
        eye.position.set(sx, 4.55, 0.78);
        group.add(eye);
      }

      for (const sx of [-1.5, 1.5]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.2, 0.68), bodyMat);
        arm.position.set(sx, 2.45, 0.25);
        group.add(arm);
      }

      for (const sx of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.35, 0.72), new THREE.MeshLambertMaterial({ color: 0x1b0b29 }));
        leg.position.set(sx, 0.68, 0);
        group.add(leg);
      }
    } else if (kind === 'ore_boss') {
      // Regional Boss #2: 거대 철광석 골렘 (Giant Iron Ore Golem in "광석이 철철")!
      const tex = ADV.textures ? ADV.textures.get() : null;
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x6c757d,
        map: tex ? tex.rock : null,
        roughness: 0.92,
      });
      const ironMat = new THREE.MeshStandardMaterial({
        color: 0xc9d4df,
        metalness: 0.88,
        roughness: 0.25,
      });
      const coreEye = new THREE.MeshBasicMaterial({ color: 0xff9f1c });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.5, 1.9), stoneMat);
      torso.position.y = 2.85;
      group.add(torso);

      // Glowing molten furnace core on chest
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreEye);
      chestCore.position.set(0, 2.95, 0.92);
      group.add(chestCore);

      // Massive metallic iron shoulder pauldrons & spikes
      for (const sx of [-1.75, 1.75]) {
        const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), ironMat);
        shoulder.position.set(sx, 3.85, 0);
        group.add(shoulder);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.6, 0.92), stoneMat);
        arm.position.set(sx * 1.05, 2.2, 0.35);
        group.add(arm);

        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), ironMat);
        fist.position.set(sx * 1.05, 0.85, 0.55);
        group.add(fist);
      }

      const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.25, 1.35), stoneMat);
      head.position.y = 4.65;
      group.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.14), coreEye);
      visor.position.set(0, 4.7, 0.68);
      group.add(visor);

      for (const sx of [-0.72, 0.72]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.95), stoneMat);
        leg.position.set(sx, 0.82, 0);
        group.add(leg);
      }
    } else if (kind === 'ruin_boss') {
      // Regional Boss #3: 유령 기사단장 (Phantom Knight Captain in "멸망한 마을")!
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x262f40, metalness: 0.72, roughness: 0.35 });
      const cloakMat = new THREE.MeshLambertMaterial({ color: 0x1a2639, side: THREE.DoubleSide });
      const ghostGlow = new THREE.MeshBasicMaterial({ color: 0x4cc9f0 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.1, 1.05), armorMat);
      torso.position.y = 2.65;
      group.add(torso);

      const cloak = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.8, 7, 1, true), cloakMat);
      cloak.position.y = 1.65;
      group.add(cloak);

      const helm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 1.1), armorMat);
      helm.position.y = 4.25;
      group.add(helm);

      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 4), ghostGlow);
      crest.position.set(0, 5.2, -0.1);
      group.add(crest);

      for (const sx of [-0.28, 0.28]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.1), ghostGlow);
        eye.position.set(sx, 4.3, 0.56);
        group.add(eye);
      }

      // Huge glowing spectral greatsword
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.4, 0.08), ghostGlow);
      blade.position.set(1.35, 3.0, 0.75);
      blade.rotation.x = 0.55;
      group.add(blade);

      const aura = new THREE.PointLight(0x4cc9f0, 1.2, 18);
      aura.position.y = 3.2;
      group.add(aura);
    } else if (kind === 'mystic_boss') {
      // Regional Boss #4: 신비의 수정 수호룡 (Crystal Guardian Dragon in deep "신비의 숲")!
      const scaleMat = new THREE.MeshStandardMaterial({
        color: 0x560bad,
        emissive: 0x240046,
        roughness: 0.35,
        metalness: 0.35,
      });
      const crystalMat = new THREE.MeshPhongMaterial({
        color: 0x72efdd,
        emissive: 0x168aad,
        shininess: 120,
        transparent: true,
        opacity: 0.9,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.55, 3.2), scaleMat);
      body.position.y = 3.2;
      group.add(body);

      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 1.0), scaleMat);
      neck.position.set(0, 4.1, 1.75);
      neck.rotation.x = 0.35;
      group.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.6), scaleMat);
      head.position.set(0, 4.7, 2.55);
      group.add(head);

      for (const sx of [-0.42, 0.42]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 5), crystalMat);
        horn.position.set(sx, 5.45, 2.25);
        horn.rotation.x = -0.5;
        group.add(horn);

        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.12), eyeMat);
        eye.position.set(sx * 1.15, 4.82, 3.1);
        group.add(eye);
      }

      // Flapping crystalline wings
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.85), crystalMat);
      wingL.position.set(-2.4, 3.6, 0.1);
      wingL.name = 'dragonWingL';
      group.add(wingL);

      const wingR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 1.85), crystalMat);
      wingR.position.set(2.4, 3.6, 0.1);
      wingR.name = 'dragonWingR';
      group.add(wingR);

      // Spiked crystal tail
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 6), scaleMat);
      tail.rotation.x = -Math.PI / 2 - 0.15;
      tail.position.set(0, 2.95, -2.9);
      group.add(tail);

      const dAura = new THREE.PointLight(0xb5179e, 1.4, 22);
      dAura.position.y = 4.0;
      group.add(dAura);
    } else if (kind === 'shark') {
      // Ocean Monster #1: 상어 괴물 (Great Sea Shark slicing through the waves!)
      const sharkMat = new THREE.MeshStandardMaterial({ color: 0x456275, roughness: 0.35, metalness: 0.2 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xdce6ed, roughness: 0.45 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a4b });

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 3.2), sharkMat);
      body.position.y = 0.55;
      group.add(body);

      const belly = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.26, 2.8), bellyMat);
      belly.position.y = 0.14;
      group.add(belly);

      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.35, 4), sharkMat);
      snout.rotation.x = Math.PI / 2;
      snout.rotation.y = Math.PI / 4;
      snout.position.set(0, 0.58, 2.2);
      group.add(snout);

      // Iconic tall dorsal fin sticking out above the ocean waves!
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 4), sharkMat);
      dorsal.position.set(0, 1.55, 0.15);
      dorsal.rotation.x = -0.35;
      group.add(dorsal);

      for (const sx of [-0.95, 0.95]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.65), sharkMat);
        fin.position.set(sx, 0.35, 0.4);
        fin.rotation.z = sx < 0 ? 0.3 : -0.3;
        group.add(fin);
      }

      for (const sx of [-0.52, 0.52]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.16), eyeMat);
        eye.position.set(sx, 0.72, 1.45);
        group.add(eye);
      }

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.35, 4), sharkMat);
      tail.rotation.x = -Math.PI / 2;
      tail.position.set(0, 0.68, -2.15);
      tail.name = 'seaTail';
      group.add(tail);
    } else if (kind === 'sea_serpent') {
      // Ocean Monster #2: 바다 뱀 (Undulating Glowing Sea Serpent!)
      const scaleMat = new THREE.MeshStandardMaterial({
        color: 0x168aad,
        emissive: 0x083847,
        roughness: 0.35,
        metalness: 0.25,
      });
      const crestMat = new THREE.MeshBasicMaterial({ color: 0x80ffdb });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

      // Tall arched neck & serpent head rising out of the water
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 2.5, 8), scaleMat);
      neck.position.set(0, 1.45, 1.0);
      neck.rotation.x = 0.22;
      group.add(neck);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.45), scaleMat);
      head.position.set(0, 2.65, 1.45);
      group.add(head);

      for (const sx of [-0.45, 0.45]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), eyeMat);
        eye.position.set(sx, 2.75, 1.72);
        group.add(eye);
      }

      // Undulating body coils along the water surface
      for (let seg = 0; seg < 4; seg++) {
        const sMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62 - seg * 0.08, 8, 8), scaleMat);
        sMesh.scale.set(0.9, 1.0, 1.35);
        sMesh.position.set(0, 0.65 + (seg % 2) * 0.42, -seg * 1.15);
        group.add(sMesh);

        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 4), crestMat);
        fin.position.set(0, 1.35 + (seg % 2) * 0.42, -seg * 1.15);
        group.add(fin);
      }
    } else if (kind === 'kraken_boss') {
      // Regional Boss #5: 심해의 대왕 크라켄 (Colossal Deep-Sea Kraken Boss!)
      const krakenMat = new THREE.MeshStandardMaterial({
        color: 0x7b1e3a,
        emissive: 0x2b0714,
        roughness: 0.42,
        metalness: 0.15,
      });
      const suckerMat = new THREE.MeshLambertMaterial({ color: 0xff9eb5 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

      // Towering domed Kraken mantle head
      const mantle = new THREE.Mesh(new THREE.SphereGeometry(2.3, 14, 12), krakenMat);
      mantle.scale.set(1.0, 1.45, 1.0);
      mantle.position.y = 3.2;
      group.add(mantle);

      const crownFinL = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 5), krakenMat);
      crownFinL.position.set(-1.6, 5.2, 0);
      crownFinL.rotation.z = 0.55;
      group.add(crownFinL);

      const crownFinR = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 5), krakenMat);
      crownFinR.position.set(1.6, 5.2, 0);
      crownFinR.rotation.z = -0.55;
      group.add(crownFinR);

      for (const sx of [-0.95, 0.95]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.22), eyeMat);
        eye.position.set(sx, 2.6, 2.05);
        group.add(eye);
      }

      // 6 Writhing Towering Tentacles surging around the Kraken!
      const tentacles = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const tPivot = new THREE.Group();
        tPivot.position.set(Math.cos(ang) * 2.5, 0.5, Math.sin(ang) * 2.5);
        tPivot.rotation.y = -ang;

        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 4.6, 8), krakenMat);
        arm.position.set(0.6, 2.2, 0);
        arm.rotation.z = -0.32;
        tPivot.add(arm);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 7, 7), suckerMat);
        tip.position.set(1.35, 4.35, 0);
        tPivot.add(tip);

        group.add(tPivot);
        tentacles.push(tPivot);
      }
      group.userData.tentacles = tentacles;

      const kAura = new THREE.PointLight(0xff2a6d, 1.5, 28);
      kAura.position.y = 4.2;
      group.add(kAura);
    } else if (kind === 'leviathan_boss') {
      // Mythic Ultra-Boss #6: 거대한 레비아탄 (Colossal 26m Abyssal Sea Leviathan!)
      const scaleMat = new THREE.MeshStandardMaterial({
        color: 0x0b3954,
        emissive: 0x041d2e,
        roughness: 0.28,
        metalness: 0.45,
      });
      const bellyMat = new THREE.MeshStandardMaterial({
        color: 0x1b6ca8,
        emissive: 0x07344f,
        roughness: 0.35,
      });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
      const fangMat = new THREE.MeshLambertMaterial({ color: 0xf8f9fa });

      // Towering arched neck rising high above the ocean!
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.0, 6.2, 10), scaleMat);
      neck.position.set(0, 3.8, 5.2);
      neck.rotation.x = 0.28;
      group.add(neck);

      // Massive armored Leviathan head & jaw
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.3, 4.8), scaleMat);
      head.position.set(0, 6.8, 7.2);
      group.add(head);

      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 4.2), bellyMat);
      lowerJaw.position.set(0, 5.4, 7.3);
      lowerJaw.rotation.x = 0.16;
      group.add(lowerJaw);

      // Giant fangs along the jaw
      for (const sx of [-1.05, 1.05]) {
        for (const fz of [6.5, 7.8, 8.9]) {
          const fang = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 4), fangMat);
          fang.rotation.x = Math.PI;
          fang.position.set(sx, 5.75, fz);
          group.add(fang);
        }
        // Glowing golden eyes
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.55), eyeMat);
        eye.position.set(sx * 1.48, 7.25, 8.2);
        group.add(eye);

        // Twin colossal swept-back abyssal horns
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.8, 6), glowMat);
        horn.position.set(sx * 1.35, 8.6, 5.2);
        horn.rotation.x = -0.78;
        horn.rotation.z = sx < 0 ? 0.32 : -0.32;
        group.add(horn);

        // Giant sweeping pectoral sea-wings
        const wing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 3.4), bellyMat);
        wing.position.set(sx * 4.4, 2.4, 2.6);
        wing.rotation.z = sx < 0 ? 0.2 : -0.2;
        wing.name = sx < 0 ? 'levWingL' : 'levWingR';
        group.add(wing);
      }

      // 8 Colossal Undulating Body Coils stretching 22m behind the neck!
      const segments = [];
      for (let s = 0; s < 8; s++) {
        const segGroup = new THREE.Group();
        const rad = Math.max(0.75, 2.15 - s * 0.17);
        const bodySeg = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), scaleMat);
        bodySeg.scale.set(0.95, 1.05, 1.45);
        segGroup.add(bodySeg);

        // Glowing electric-cyan dorsal crystal crest on every segment
        const spine = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.32, rad * 1.55, 5), glowMat);
        spine.position.y = rad * 1.25;
        spine.rotation.x = -0.28;
        segGroup.add(spine);

        segGroup.position.set(0, 1.6 + Math.sin(s * 0.9) * 1.25, 3.0 - s * 2.75);
        group.add(segGroup);
        segments.push(segGroup);
      }
      group.userData.levSegments = segments;

      // Giant crescent tail fin at the rear
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.6, 4), glowMat);
      tailFin.rotation.x = -Math.PI / 2;
      tailFin.position.set(0, 2.2, -19.5);
      tailFin.name = 'levTail';
      group.add(tailFin);

      const levLight = new THREE.PointLight(0x00f5d4, 2.0, 48);
      levLight.position.set(0, 7.5, 6.5);
      group.add(levLight);
    }

    group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    return group;
  }

  // Create Friendly Villager NPC
  function createNPCMesh(shirtColor, hatColor) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd6a5 });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3d5a80 });
    const hatMat = new THREE.MeshLambertMaterial({ color: hatColor });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1d1d1d });

    for (const sx of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.24), pantsMat);
      leg.position.set(sx, 0.375, 0);
      group.add(leg);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.42), shirtMat);
    torso.position.y = 1.18;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), skinMat);
    head.position.y = 1.9;
    group.add(head);

    for (const sx of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
      eye.position.set(sx, 1.94, 0.29);
      group.add(eye);
    }

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.08, 12), hatMat);
    brim.position.y = 2.2;
    group.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.28, 12), hatMat);
    crown.position.y = 2.36;
    group.add(crown);

    group.traverse((c) => {
      if (c.isMesh) c.castShadow = true;
    });
    return group;
  }

  // Create Glowing 3D Mysterious Deer ("신비의 사슴") with toggleable 3D Leather Saddle!
  function createMysticDeerMesh(isGiant = false) {
    const group = new THREE.Group();
    const sc = isGiant ? 1.22 : 1.0;

    const coatMat = new THREE.MeshStandardMaterial({
      color: 0xecf9ff,
      emissive: 0x164a63,
      roughness: 0.45,
      metalness: 0.1,
    });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.7 });
    const antlerMat = new THREE.MeshPhongMaterial({
      color: isGiant ? 0xffe066 : 0x72efdd,
      emissive: isGiant ? 0x9c6600 : 0x188fa7,
      shininess: 120,
      transparent: true,
      opacity: 0.92,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x80ffdb });

    // Graceful torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82 * sc, 0.78 * sc, 1.85 * sc), coatMat);
    torso.position.set(0, 1.38 * sc, 0);
    group.add(torso);

    // Tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14 * sc, 0.42 * sc, 6), coatMat);
    tail.position.set(0, 1.52 * sc, -1.02 * sc);
    tail.rotation.x = -0.9;
    group.add(tail);

    // 4 slender legs with hooves
    const legs = [];
    for (const lx of [-0.28, 0.28]) {
      for (const lz of [-0.68, 0.68]) {
        const legGroup = new THREE.Group();
        legGroup.position.set(lx * sc, 1.05 * sc, lz * sc);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * sc, 0.065 * sc, 1.05 * sc, 7), coatMat);
        leg.position.y = -0.52 * sc;
        legGroup.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * sc, 0.085 * sc, 0.14 * sc, 7), hoofMat);
        hoof.position.y = -1.0 * sc;
        legGroup.add(hoof);
        group.add(legGroup);
        legs.push(legGroup);
      }
    }
    group.userData.legs = legs;

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 0.92 * sc, 8), coatMat);
    neck.position.set(0, 1.98 * sc, 0.78 * sc);
    neck.rotation.x = 0.36;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42 * sc, 0.4 * sc, 0.72 * sc), coatMat);
    head.position.set(0, 2.42 * sc, 1.12 * sc);
    group.add(head);

    for (const ex of [-0.21, 0.21]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.09 * sc, 0.09 * sc), eyeMat);
      eye.position.set(ex * sc, 2.48 * sc, 1.24 * sc);
      group.add(eye);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09 * sc, 0.32 * sc, 5), coatMat);
      ear.position.set(ex * 1.15 * sc, 2.68 * sc, 0.92 * sc);
      ear.rotation.z = ex < 0 ? 0.55 : -0.55;
      group.add(ear);

      // Branching Glowing Crystal Antlers!
      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.055 * sc, 0.95 * sc, 6), antlerMat);
      mainBeam.position.set(ex * 1.2 * sc, 2.98 * sc, 0.92 * sc);
      mainBeam.rotation.z = ex < 0 ? 0.42 : -0.42;
      mainBeam.rotation.x = -0.22;
      group.add(mainBeam);

      const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * sc, 0.035 * sc, 0.48 * sc, 5), antlerMat);
      tine1.position.set(ex * 1.9 * sc, 3.12 * sc, 1.05 * sc);
      tine1.rotation.z = ex < 0 ? 0.15 : -0.15;
      tine1.rotation.x = 0.45;
      group.add(tine1);

      const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * sc, 0.03 * sc, 0.42 * sc, 5), antlerMat);
      tine2.position.set(ex * 2.1 * sc, 3.38 * sc, 0.85 * sc);
      tine2.rotation.z = ex < 0 ? 0.85 : -0.85;
      group.add(tine2);
    }

    // Soft Magical Aura Light
    const aura = new THREE.PointLight(isGiant ? 0xffe066 : 0x56cfe1, 1.1, 16);
    aura.position.set(0, 2.2 * sc, 0.3 * sc);
    group.add(aura);

    // 3D Leather & Gold Saddle (hidden until player puts a saddle on the deer!)
    const saddleGroup = new THREE.Group();
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7a3e1d, roughness: 0.78 });
    const trimGold = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.8, roughness: 0.3 });

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92 * sc, 0.16 * sc, 0.95 * sc), leatherMat);
    seat.position.set(0, 1.82 * sc, -0.05 * sc);
    saddleGroup.add(seat);

    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.84 * sc, 0.24 * sc, 0.16 * sc), trimGold);
    pommel.position.set(0, 1.95 * sc, 0.38 * sc);
    saddleGroup.add(pommel);

    const cantle = new THREE.Mesh(new THREE.BoxGeometry(0.86 * sc, 0.26 * sc, 0.16 * sc), leatherMat);
    cantle.position.set(0, 1.96 * sc, -0.46 * sc);
    saddleGroup.add(cantle);

    for (const sx of [-0.46, 0.46]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.52 * sc, 0.14 * sc), leatherMat);
      strap.position.set(sx * sc, 1.54 * sc, -0.02 * sc);
      saddleGroup.add(strap);
      const stirrup = new THREE.Mesh(new THREE.TorusGeometry(0.09 * sc, 0.02 * sc, 6, 10), trimGold);
      stirrup.position.set(sx * sc, 1.24 * sc, -0.02 * sc);
      stirrup.rotation.y = Math.PI / 2;
      saddleGroup.add(stirrup);
    }

    saddleGroup.visible = false;
    saddleGroup.name = 'deerSaddle';
    group.add(saddleGroup);

    group.traverse((c) => {
      if (c.isMesh) c.castShadow = true;
    });
    return group;
  }

  // Create Vibrant Animated 3D Ocean Fish!
  function createFishMesh(colorHex, scale = 1.0) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshPhongMaterial({ color: colorHex, shininess: 95 });
    const finMat = new THREE.MeshLambertMaterial({ color: 0xfff3b0, side: THREE.DoubleSide });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 10, 8), bodyMat);
    body.scale.set(0.55, 0.8, 1.7);
    group.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22 * scale, 0.36 * scale, 4), finMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.52 * scale;
    tail.name = 'fishTail';
    group.add(tail);

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.1 * scale, 0.28 * scale, 4), finMat);
    dorsal.position.set(0, 0.24 * scale, -0.04 * scale);
    dorsal.rotation.x = -0.4;
    group.add(dorsal);

    return group;
  }

  class EntityManager {
    constructor(scene) {
      this.scene = scene;
      this.monsters = [];
      this.npcs = [];
      this.deers = [];
      this.fishes = [];
      this.bullets = [];
      this.particles = [];
      this.forestSpawnTimer = 0;
    }

    _createMonsterInstance(cfg) {
      const y = cfg.isAquatic ? (ADV.SEA_LEVEL - 0.25) : ADV.terrain.getHeight(cfg.x, cfg.z);
      const mesh = createMonsterMesh(cfg.kind);
      mesh.position.set(cfg.x, y, cfg.z);

      const hpSprite = createHealthBarSprite(cfg.name);
      hpSprite.position.y = cfg.kind === 'leviathan_boss' ? 11.2 : (cfg.isBoss ? 6.8 : (cfg.kind === 'slime' ? 2.1 : (cfg.kind === 'shark' ? 2.6 : 3.2)));
      if (cfg.kind === 'leviathan_boss') hpSprite.scale.set(4.2, 1.05, 1);
      mesh.add(hpSprite);

      this.scene.add(mesh);

      const monster = {
        ...cfg,
        maxHp: cfg.hp,
        homeX: cfg.x,
        homeZ: cfg.z,
        x: cfg.x,
        y,
        z: cfg.z,
        vx: 0,
        vz: 0,
        mesh,
        hpSprite,
        alive: true,
        aggroActive: false,
        respawnTimer: 0,
        attackCooldown: 0,
        slowTimer: 0,
        hitFlash: 0,
        cryTimer: 4 + Math.random() * 8,
        wanderAngle: Math.random() * Math.PI * 2,
        wanderTimer: 2 + Math.random() * 3,
      };
      mesh.userData.monster = monster;
      this.monsters.push(monster);
      return monster;
    }

    spawnMonsters() {
      const S = ADV.WORLD_SCALE || 1.45;
      const configs = [
        // Ruined village patrol
        { kind: 'goblin', name: '폐허 고블린', x: 42 * S, z: -18 * S, hp: 58, speed: 4.3, dmg: 10, aggro: 26 },
        { kind: 'goblin', name: '폐허 고블린', x: 56 * S, z: -42 * S, hp: 58, speed: 4.3, dmg: 10, aggro: 26 },

        // Monster's Forest Entrance (immediately visible when stepping into 괴물의 숲!)
        { kind: 'goblin', name: '숲 고블린', x: -12 * S, z: -55 * S, hp: 60, speed: 4.5, dmg: 10, aggro: 30 },
        { kind: 'slime',  name: '가시 슬라임', x: -28 * S, z: -60 * S, hp: 50, speed: 4.2, dmg: 9,  aggro: 28 },
        { kind: 'goblin', name: '숲 고블린', x: 8 * S,   z: -62 * S, hp: 60, speed: 4.5, dmg: 10, aggro: 30 },
        { kind: 'slime',  name: '가시 슬라임', x: -46 * S, z: -72 * S, hp: 52, speed: 4.2, dmg: 9,  aggro: 28 },

        // Monster's Forest Mid-Woods
        { kind: 'beast',  name: '그림자 야수', x: -34 * S, z: -88 * S, hp: 98, speed: 5.4, dmg: 14, aggro: 32 },
        { kind: 'goblin', name: '숲 고블린', x: -4 * S,  z: -86 * S, hp: 65, speed: 4.6, dmg: 11, aggro: 30 },
        { kind: 'beast',  name: '그림자 야수', x: 26 * S,  z: -98 * S, hp: 98, speed: 5.4, dmg: 14, aggro: 32 },
        { kind: 'slime',  name: '가시 슬라임', x: -64 * S, z: -96 * S, hp: 55, speed: 4.3, dmg: 10, aggro: 30 },

        // Deep Monster's Forest
        { kind: 'beast',  name: '그림자 야수', x: -48 * S, z: -124 * S, hp: 105, speed: 5.5, dmg: 15, aggro: 34 },
        { kind: 'goblin', name: '숲 고블린', x: 24 * S,  z: -124 * S, hp: 68,  speed: 4.7, dmg: 12, aggro: 32 },
        { kind: 'slime',  name: '가시 슬라임', x: -22 * S, z: -128 * S, hp: 58,  speed: 4.4, dmg: 10, aggro: 30 },

        // 6 Regional & Mythic Bosses across Land & Deep Ocean (Balanced Detection Range!)
        { kind: 'boss',           name: '👑 숲의 대왕 괴물',      x: -10 * S,  z: -146 * S, hp: 750,  speed: 5.2, dmg: 22, aggro: 70,  isBoss: true },
        { kind: 'ruin_boss',      name: '👻 유령 기사단장',       x: 58 * S,   z: -48 * S,  hp: 850,  speed: 6.0, dmg: 22, aggro: 65,  isBoss: true },
        { kind: 'ore_boss',       name: '🗿 거대 철광석 골렘',    x: -60 * S,  z: 160 * S,  hp: 1050, speed: 4.5, dmg: 26, aggro: 72,  isBoss: true },
        { kind: 'mystic_boss',    name: '🐉 신비의 수정 수호룡',   x: 64 * S,   z: 112 * S,  hp: 1150, speed: 5.8, dmg: 25, aggro: 74,  isBoss: true },
        { kind: 'kraken_boss',    name: '🐙 심해의 대왕 크라켄',   x: -115 * S, z: 118 * S,  hp: 1350, speed: 5.2, dmg: 26, aggro: 85,  isBoss: true, isAquatic: true },
        { kind: 'leviathan_boss', name: '🐋 심해의 거대 레비아탄', x: 122 * S,  z: -12 * S,  hp: 2200, speed: 6.2, dmg: 32, aggro: 105, isBoss: true, isAquatic: true },

        // Ocean Monsters patrolling the surrounding sea!
        { kind: 'shark',       name: '🦈 상어 괴물', x: -94 * S,  z: 22 * S,   hp: 85,  speed: 6.2, dmg: 14, aggro: 38, isAquatic: true },
        { kind: 'shark',       name: '🦈 상어 괴물', x: -96 * S,  z: 74 * S,   hp: 85,  speed: 6.2, dmg: 14, aggro: 38, isAquatic: true },
        { kind: 'sea_serpent', name: '🐍 바다 뱀',   x: 102 * S,  z: 42 * S,   hp: 115, speed: 5.6, dmg: 16, aggro: 42, isAquatic: true },
        { kind: 'shark',       name: '🦈 상어 괴물', x: 96 * S,   z: -40 * S,  hp: 85,  speed: 6.2, dmg: 14, aggro: 38, isAquatic: true },
        { kind: 'sea_serpent', name: '🐍 바다 뱀',   x: -88 * S,  z: -84 * S,  hp: 115, speed: 5.6, dmg: 16, aggro: 42, isAquatic: true },
        { kind: 'shark',       name: '🦈 상어 괴물', x: 42 * S,   z: 158 * S,  hp: 90,  speed: 6.2, dmg: 15, aggro: 40, isAquatic: true },
      ];

      for (const cfg of configs) {
        this._createMonsterInstance(cfg);
      }
    }

    spawnNPCs() {
      const S = ADV.WORLD_SCALE || 1.45;
      const npcDefs = [
        {
          id: 'elder',
          name: '👴 촌장 할아버지',
          x: -24 * S,
          z: 22 * S,
          shirt: 0x457b9d,
          hat: 0xe9c46a,
          greeting: '오! 해변의 부서진 나무 배에서 무사히 살아남았구나! 바다에서 낚싯대로 물고기를 잡거나, 남동쪽 "신비의 숲"에 사는 전설의 "신비의 사슴"에게 안장을 씌워 타고 드넓은 섬을 달려보게나!',
          actions: [
            { label: '🍞 환영 선물 받기 (나무 4개 + 빵 2개)', onceId: 'elder_gift', give: { wood: 4, bread: 2 } },
            { label: '🪵 나무 3개 + 🪨 돌 1개 → 🎣 낚싯대 1개 교환', cost: { wood: 3, stone: 1 }, give: { fishing_rod: 1 } },
            { label: '🐟 물고기 2개 → 🐚 바다 비늘 2개 교환 (바다 무기 재료)', cost: { fish: 2 }, give: { sea_scale: 2 } },
            { label: '🪵 나무 4개 + 🐟 물고기 2개 → 🏇 안장 1개 교환', cost: { wood: 4, fish: 2 }, give: { saddle: 1 } },
            { label: '🥔 감자 2개 → 쿠키 2개로 교환', cost: { potato: 2 }, give: { cookie: 2 } },
            { label: '🪵 나무 5개 → 집 깃발 1개로 교환', cost: { wood: 5 }, give: { house_flag: 1 } },
          ],
        },
        {
          id: 'smith',
          name: '🔨 섬 대장장이',
          x: -14 * S,
          z: 32 * S,
          shirt: 0xe76f51,
          hat: 0x264653,
          greeting: '어서 와, 탐험가! 남쪽 "광석이 철철" 지역에서 철광석을 캐오면 C키 조합대나 작업대에서 직접 강력한 무기와 총알, 안장을 만들 수 있어!',
          actions: [
            { label: '🪵 나무 2개 → 🪨 돌 2개 교환 (곡괭이 재료)', cost: { wood: 2 }, give: { stone: 2 } },
            { label: '🪵 나무 3개 + 🪨 돌 1개 → 🏹 활 1개 교환', cost: { wood: 3, stone: 1 }, give: { bow: 1 } },
            { label: '⛓️ 철광석 2개 → 🔱 창 1개 교환', cost: { ore: 2 }, give: { spear: 1 } },
            { label: '⛓️ 철광석 3개 → ⚔️ 칼 1개 교환', cost: { ore: 3 }, give: { sword: 1 } },
            { label: '⛓️ 철광석 4개 → 🔨 전투 망치 1개 교환', cost: { ore: 4 }, give: { hammer: 1 } },
            { label: '⛓️ 철광석 2개 → 🔫 권총 1개 교환', cost: { ore: 2 }, give: { pistol: 1 } },
            { label: '⛓️ 철광석 4개 → 💥 산탄총 1개 교환', cost: { ore: 4 }, give: { shotgun: 1 } },
            { label: '⛓️ 철광석 4개 → 🔫 소총 1개 교환', cost: { ore: 4 }, give: { gun: 1 } },
            { label: '⛓️ 철광석 5개 → 🔥 기관단총 1개 교환', cost: { ore: 5 }, give: { smg: 1 } },
            { label: '⛓️ 철광석 6개 → 🎯 저격총 1개 교환', cost: { ore: 6 }, give: { sniper: 1 } },
            { label: '⛓️ 철광석 1개 → 💥 총알 8발 교환', cost: { ore: 1 }, give: { bullet: 8 } },
            { label: '⛓️ 철광석 2개 → 💣 폭탄 3개 교환', cost: { ore: 2 }, give: { bomb: 3 } },
            { label: '🐚 바다 비늘 2개 + ⛓️ 철광석 2개 → ⚓ 작살총 1개 교환', cost: { sea_scale: 2, ore: 2 }, give: { harpoon: 1 } },
            { label: '🐚 바다 비늘 3개 + ⛓️ 철광석 3개 → 🔱 삼지창 1개 교환', cost: { sea_scale: 3, ore: 3 }, give: { trident: 1 } },
            { label: '⛓️ 철광석 2개 → 🛡️ 방패 1개 교환', cost: { ore: 2 }, give: { shield: 1 } },
            { label: '🏖️ 모래 2개 → 🪟 유리 2개 교환', cost: { sand: 2 }, give: { glass: 2 } },
          ],
        },
      ];

      for (const def of npcDefs) {
        const y = ADV.terrain.getHeight(def.x, def.z);
        const mesh = createNPCMesh(def.shirt, def.hat);
        mesh.position.set(def.x, y, def.z);
        this.scene.add(mesh);

        const npc = { ...def, y, mesh };
        mesh.userData.npc = npc;
        this.npcs.push(npc);
      }
    }

    // Spawn 3 Glowing Mysterious Deer ("신비의 사슴") inside Mystic Forest!
    spawnMysticDeer() {
      const S = ADV.WORLD_SCALE || 1.45;
      const deerDefs = [
        { id: 'deer_1', name: '🦌 신비의 사슴', x: 34 * S, z: 76 * S, isGiant: false },
        { id: 'deer_2', name: '🦌 신비의 사슴', x: 56 * S, z: 98 * S, isGiant: false },
        { id: 'deer_king', name: '👑 신비의 대사슴', x: 42 * S, z: 112 * S, isGiant: true },
      ];

      for (const d of deerDefs) {
        const y = ADV.terrain.getHeight(d.x, d.z);
        const mesh = createMysticDeerMesh(d.isGiant);
        mesh.position.set(d.x, y, d.z);
        this.scene.add(mesh);

        const deer = {
          ...d,
          homeX: d.x,
          homeZ: d.z,
          x: d.x,
          y,
          z: d.z,
          yaw: Math.random() * Math.PI * 2,
          mesh,
          saddled: false,
          mounted: false,
          blessCooldown: 0,
          sparkleTimer: 0,
          wanderAngle: Math.random() * Math.PI * 2,
          wanderTimer: 2 + Math.random() * 3,
        };
        mesh.userData.deer = deer;
        this.deers.push(deer);
      }
    }

    // Spawn 34 Vibrant 3D Tropical Fish swimming in the coastal Ocean & Lake!
    spawnFish() {
      const S = ADV.WORLD_SCALE || 1.45;
      const palette = [0xff7b00, 0x48cae4, 0xffd166, 0xff4d6d, 0x72efdd, 0x90e0ef];
      const schools = [
        // Right off the Starting Beach ("해변 (시작)") so players see fish immediately!
        { cx: -86 * S, cz: 36 * S, count: 10, rad: 18, waterY: ADV.SEA_LEVEL },
        { cx: -88 * S, cz: 62 * S, count: 8,  rad: 20, waterY: ADV.SEA_LEVEL },
        { cx: -76 * S, cz: 4 * S,  count: 6,  rad: 18, waterY: ADV.SEA_LEVEL },
        // East coast & South ocean
        { cx: 98 * S,  cz: 52 * S, count: 6,  rad: 22, waterY: ADV.SEA_LEVEL },
        // Freshwater fish in Lake ("호수")!
        { cx: ADV.LAKE_CENTER.x, cz: ADV.LAKE_CENTER.z, count: 6, rad: 16, waterY: ADV.LAKE_LEVEL },
      ];

      let idx = 0;
      for (const sc of schools) {
        for (let i = 0; i < sc.count; i++) {
          const ang = (i / sc.count) * Math.PI * 2 + Math.random();
          const r = 4 + Math.random() * sc.rad;
          const fx = sc.cx + Math.cos(ang) * r;
          const fz = sc.cz + Math.sin(ang) * r;
          const color = palette[idx % palette.length];
          const size = 0.85 + Math.random() * 0.65;
          const mesh = createFishMesh(color, size);
          const fy = sc.waterY - 0.55 - Math.random() * 0.85;
          mesh.position.set(fx, fy, fz);
          this.scene.add(mesh);

          this.fishes.push({
            mesh,
            cx: sc.cx,
            cz: sc.cz,
            orbitR: r,
            angle: ang,
            speed: (0.28 + Math.random() * 0.35) * (i % 2 === 0 ? 1 : -1),
            depth: 0.45 + Math.random() * 0.75,
            waterY: sc.waterY,
            phase: Math.random() * 10,
          });
          idx++;
        }
      }
    }

    spawnParticles(pos, colorHex, count = 10, speed = 5) {
      const geom = new THREE.BoxGeometry(0.16, 0.16, 0.16);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geom, mat);
        m.position.copy(pos);
        this.scene.add(m);
        this.particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * speed,
          vy: 2 + Math.random() * speed * 0.7,
          vz: (Math.random() - 0.5) * speed,
          life: 0.45 + Math.random() * 0.35,
        });
      }
    }

    fireBullet(origin, dir, damage, speed = 68) {
      const geom = new THREE.SphereGeometry(0.13, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.bullets.push({
        mesh,
        vel: dir.clone().multiplyScalar(speed),
        damage,
        gravity: 0,
        isArrow: false,
        life: 2.2,
      });
    }

    fireArrow(origin, dir, damage) {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.05, 5),
        new THREE.MeshLambertMaterial({ color: 0x8d5524 })
      );
      shaft.rotation.x = Math.PI / 2;
      arrow.add(shaft);

      const head = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.18, 4),
        new THREE.MeshLambertMaterial({ color: 0xced4da })
      );
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.56;
      arrow.add(head);

      const fletch = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.02, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xff4d6d })
      );
      fletch.position.z = -0.44;
      arrow.add(fletch);

      arrow.position.copy(origin);
      const targetPt = origin.clone().add(dir);
      arrow.lookAt(targetPt);
      this.scene.add(arrow);

      this.bullets.push({
        mesh: arrow,
        vel: dir.clone().multiplyScalar(44),
        damage,
        gravity: 9.8,
        isArrow: true,
        life: 2.6,
      });
    }

    fireMagicOrb(origin, dir, damage) {
      const orb = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 1),
        new THREE.MeshBasicMaterial({ color: 0x72efdd })
      );
      const aura = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.45 })
      );
      orb.add(core, aura);
      orb.position.copy(origin);
      this.scene.add(orb);

      this.bullets.push({
        mesh: orb,
        vel: dir.clone().multiplyScalar(36),
        damage,
        gravity: 0,
        isMagic: true,
        life: 2.4,
      });
    }

    throwBomb(origin, dir, damage) {
      const bomb = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x2b2d42, metalness: 0.7, roughness: 0.35 })
      );
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xff7b00 })
      );
      spark.position.y = 0.26;
      bomb.add(body, spark);
      bomb.position.copy(origin);
      this.scene.add(bomb);

      const vel = dir.clone().multiplyScalar(22);
      vel.y += 5.5;
      this.bullets.push({
        mesh: bomb,
        vel,
        damage,
        gravity: 17.5,
        isBomb: true,
        life: 3.2,
      });
    }

    fireHarpoon(origin, dir, damage) {
      const spear = new THREE.Group();
      const ironMat = new THREE.MeshStandardMaterial({ color: 0xd0dce8, metalness: 0.9, roughness: 0.25 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.55, 6), ironMat);
      shaft.rotation.x = Math.PI / 2;
      spear.add(shaft);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 4), ironMat);
      head.rotation.x = Math.PI / 2;
      head.position.z = 0.85;
      spear.add(head);
      spear.position.copy(origin);
      spear.lookAt(origin.clone().add(dir));
      this.scene.add(spear);

      this.bullets.push({
        mesh: spear,
        vel: dir.clone().multiplyScalar(58),
        damage,
        gravity: 4.5,
        isArrow: true,
        seaBonus: 1.5,
        life: 2.6,
      });
    }

    fireWaveBolt(origin, dir, damage) {
      const wave = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.11, 6, 12, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0x48cae4 })
      );
      ring.rotation.x = Math.PI / 2;
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x90e0ef })
      );
      wave.add(ring, core);
      wave.position.copy(origin);
      wave.lookAt(origin.clone().add(dir));
      this.scene.add(wave);

      this.bullets.push({
        mesh: wave,
        vel: dir.clone().multiplyScalar(44),
        damage,
        gravity: 0,
        isWave: true,
        seaBonus: 1.5,
        life: 1.8,
      });
    }

    fireWaterCannon(origin, dir, damage) {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 10, 10),
        new THREE.MeshPhongMaterial({ color: 0x48cae4, emissive: 0x0077b6, shininess: 110, transparent: true, opacity: 0.88 })
      );
      orb.position.copy(origin);
      this.scene.add(orb);

      this.bullets.push({
        mesh: orb,
        vel: dir.clone().multiplyScalar(36),
        damage,
        gravity: 7.5,
        isWaterCannon: true,
        seaBonus: 1.4,
        life: 2.6,
      });
    }

    _tidalSplashAt(pos, damage, onMonsterKill) {
      ADV.audio.waterBlast();
      this.spawnParticles(pos, 0x48cae4, 24, 11);
      this.spawnParticles(pos, 0xeafaff, 16, 9);
      const radius = 5.6;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const dist = Math.hypot(m.x - pos.x, m.z - pos.z);
        if (dist <= radius) {
          m.slowTimer = 4.0;
          const kDir = new THREE.Vector3(m.x - pos.x, 0, m.z - pos.z).normalize().multiplyScalar(2.2);
          const dmg = Math.round(damage * (m.isAquatic ? 1.4 : 1.0));
          this.damageMonster(m, dmg, kDir, onMonsterKill);
        }
      }
      // Water Cannon AoE Splash also hits Multiplayer Players!
      if (window.game && window.game.multiplayer && window.game.multiplayer.connected && window.game.multiplayer.pvpEnabled) {
        for (const rp of window.game.multiplayer.remotes.values()) {
          if ((rp.hp || 0) <= 0) continue;
          const dist = Math.hypot(rp.x - pos.x, rp.z - pos.z);
          if (dist <= radius) {
            const kDir = new THREE.Vector3(rp.x - pos.x, 0, rp.z - pos.z).normalize().multiplyScalar(2.0);
            window.game.multiplayer.attackRemotePlayer(rp, Math.round(damage * 0.85), '🌊 물대포', kDir);
          }
        }
      }
    }

    _explodeAt(pos, damage, onMonsterKill) {
      ADV.audio.explosion();
      this.spawnParticles(pos, 0xff6b00, 22, 12);
      this.spawnParticles(pos, 0xffe066, 16, 10);
      this.spawnParticles(pos, 0x343a40, 12, 7);

      const radius = 6.8;
      let hitCount = 0;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        const dx = m.x - pos.x;
        const dz = m.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= radius) {
          const kDir = new THREE.Vector3(dx, 0, dz).normalize().multiplyScalar(1.6);
          const falloff = 1 - (dist / radius) * 0.35;
          this.damageMonster(m, Math.round(damage * falloff), kDir, onMonsterKill);
          hitCount++;
        }
      }
      if (hitCount > 0) {
        ADV.ui.toast(`💣 쾅!! 폭탄이 터져 괴물 ${hitCount}마리에게 큰 피해를 입혔습니다!`);
      }
      // Bomb AoE Explosion also hits Multiplayer Players!
      if (window.game && window.game.multiplayer && window.game.multiplayer.connected && window.game.multiplayer.pvpEnabled) {
        for (const rp of window.game.multiplayer.remotes.values()) {
          if ((rp.hp || 0) <= 0) continue;
          const dx = rp.x - pos.x;
          const dz = rp.z - pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= radius) {
            const kDir = new THREE.Vector3(dx, 0, dz).normalize().multiplyScalar(1.8);
            const falloff = 1 - (dist / radius) * 0.35;
            window.game.multiplayer.attackRemotePlayer(rp, Math.round(damage * falloff), '💣 폭탄', kDir);
          }
        }
      }
    }

    damageMonster(monster, damage, knockDir, onKill, isRemoteSync = false) {
      if (!monster.alive) return;
      monster.hp -= damage;
      monster.hitFlash = 0.18;
      // Taking damage from any distance provokes the monster/boss into chasing you!
      monster.provokedTimer = monster.isBoss ? 25 : 14;
      if (!isRemoteSync && window.game && window.game.multiplayer) {
        window.game.multiplayer.broadcastMonsterHit(monster, damage);
      }
      if (monster.hpSprite) {
        updateHealthBarSprite(monster.hpSprite, monster.hp / monster.maxHp);
      }
      if (knockDir) {
        monster.vx += knockDir.x * 8;
        monster.vz += knockDir.z * 8;
      }
      ADV.audio.monsterHit();
      this.spawnParticles(
        new THREE.Vector3(monster.x, monster.y + 1.4, monster.z),
        monster.isBoss ? 0xff2a6d : 0x7ee787,
        10,
        6
      );

      if (monster.hp <= 0) {
        monster.alive = false;
        monster.aggroActive = false;
        monster.mesh.visible = false;
        monster.respawnTimer = monster.kind === 'leviathan_boss' ? 600 : (monster.isBoss ? 420 : 55);
        ADV.audio.monsterCry(monster.kind, 'death', 1.0);
        this.spawnParticles(
          new THREE.Vector3(monster.x, monster.y + 1.5, monster.z),
          0xffd166,
          20,
          9
        );
        if (onKill) onKill(monster);
      }
    }

    // Dynamic ambient ambush spawn when player explores Monster's Forest!
    _maybeSpawnForestMonster(dt, playerPos, currentZoneId) {
      if (currentZoneId !== 'monster_forest') {
        this.forestSpawnTimer = 0;
        return;
      }
      this.forestSpawnTimer += dt;
      if (this.forestSpawnTimer < 16) return;
      this.forestSpawnTimer = 0;

      // Count nearby alive monsters
      let nearby = 0;
      for (const m of this.monsters) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - playerPos.x, m.z - playerPos.z) < 34) nearby++;
      }
      if (nearby >= 3 || this.monsters.length >= 22) return;

      // Pick a valid spot in 괴물의 숲 ~20-26m from the player
      for (let attempt = 0; attempt < 8; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 20 + Math.random() * 7;
        const sx = playerPos.x + Math.cos(ang) * dist;
        const sz = playerPos.z + Math.sin(ang) * dist;
        if (ADV.terrain.getZoneAt(sx, sz) === 'monster_forest' && ADV.terrain.signedDistanceToIsland(sx, sz) > 6) {
          const r = Math.random();
          const cfg = r < 0.45
            ? { kind: 'goblin', name: '숲 고블린', x: sx, z: sz, hp: 62, speed: 4.6, dmg: 10, aggro: 30 }
            : (r < 0.78
              ? { kind: 'slime', name: '가시 슬라임', x: sx, z: sz, hp: 54, speed: 4.3, dmg: 9, aggro: 28 }
              : { kind: 'beast', name: '그림자 야수', x: sx, z: sz, hp: 98, speed: 5.4, dmg: 14, aggro: 32 });
          const m = this._createMonsterInstance(cfg);
          this.spawnParticles(new THREE.Vector3(m.x, m.y + 1.2, m.z), 0xc77dff, 16, 7);
          ADV.audio.monsterCry(m.kind, 'aggro', 0.9);
          ADV.ui.toast(`👾 괴물의 숲 어둠 속에서 ${m.name}이(가) 나타났습니다!`);
          break;
        }
      }
    }

    update(dt, elapsed, playerPos, currentZoneId, buildings, onPlayerHit, onMonsterKill, bobberPos = null) {
      this._maybeSpawnForestMonster(dt, playerPos, currentZoneId);

      // Update Swimming 3D Ocean & Lake Fish!
      for (const f of this.fishes) {
        let tx, tz;
        if (bobberPos && Math.hypot(f.mesh.position.x - bobberPos.x, f.mesh.position.z - bobberPos.z) < 22) {
          // Curious fish swim gracefully around the player's fishing bobber!
          const a = elapsed * 2.4 + f.phase;
          tx = bobberPos.x + Math.cos(a) * 1.6;
          tz = bobberPos.z + Math.sin(a) * 1.6;
          f.mesh.position.x += (tx - f.mesh.position.x) * Math.min(1, dt * 2.2);
          f.mesh.position.z += (tz - f.mesh.position.z) * Math.min(1, dt * 2.2);
          f.mesh.rotation.y = Math.atan2(tx - f.mesh.position.x, tz - f.mesh.position.z);
        } else {
          f.angle += f.speed * dt;
          tx = f.cx + Math.cos(f.angle) * f.orbitR;
          tz = f.cz + Math.sin(f.angle) * f.orbitR;
          const vx = tx - f.mesh.position.x;
          const vz = tz - f.mesh.position.z;
          f.mesh.position.x = tx;
          f.mesh.position.z = tz;
          f.mesh.rotation.y = Math.atan2(vx, vz);
        }
        f.mesh.position.y = f.waterY - f.depth + Math.sin(elapsed * 2.6 + f.phase) * 0.14;
        const tail = f.mesh.getObjectByName('fishTail');
        if (tail) tail.rotation.y = Math.sin(elapsed * 12 + f.phase) * 0.45;
      }

      // Update Mysterious Deer ("신비의 사슴") in Mystic Forest!
      for (const d of this.deers) {
        if (d.blessCooldown > 0) d.blessCooldown -= dt;
        d.sparkleTimer += dt;
        if (d.sparkleTimer > 0.45 && Math.hypot(d.x - playerPos.x, d.z - playerPos.z) < 65) {
          d.sparkleTimer = 0;
          this.spawnParticles(new THREE.Vector3(d.x, d.y + 1.8, d.z), d.isGiant ? 0xffe066 : 0x72efdd, 1, 1.5);
        }

        if (d.mounted) {
          // Position & orientation are driven smoothly by PlayerController while riding!
          continue;
        }

        const saddleMesh = d.mesh.getObjectByName('deerSaddle');
        if (saddleMesh) saddleMesh.visible = !!d.saddled;

        // Tamed/saddled deer stay patiently near where you dismounted; wild deer roam Mystic Forest!
        if (!d.saddled) {
          d.wanderTimer -= dt;
          const homeDist = Math.hypot(d.x - d.homeX, d.z - d.homeZ);
          if (d.wanderTimer <= 0) {
            d.wanderTimer = 3 + Math.random() * 4;
            d.wanderAngle = homeDist > 28
              ? Math.atan2(d.homeX - d.x, d.homeZ - d.z)
              : Math.random() * Math.PI * 2;
          }
          const moveSpd = 2.1;
          const nx = d.x + Math.sin(d.wanderAngle) * moveSpd * dt;
          const nz = d.z + Math.cos(d.wanderAngle) * moveSpd * dt;
          if (ADV.terrain.signedDistanceToIsland(nx, nz) > 8 && ADV.terrain.lakeFactor(nx, nz) > 1.1) {
            d.x = nx;
            d.z = nz;
          } else {
            d.wanderAngle += Math.PI * 0.7;
          }
          d.yaw = d.wanderAngle;
          // Gentle leg walking animation
          const legs = d.mesh.userData.legs || [];
          legs.forEach((lg, idx) => {
            lg.rotation.x = Math.sin(elapsed * 5.2 + (idx % 2 === 0 ? 0 : Math.PI)) * 0.32;
          });
        } else {
          const legs = d.mesh.userData.legs || [];
          legs.forEach((lg) => { lg.rotation.x *= 0.85; });
        }

        d.y = ADV.terrain.getHeight(d.x, d.z);
        d.mesh.position.set(d.x, d.y, d.z);
        d.mesh.rotation.y = d.yaw;
      }

      // Update Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 6 * dt;
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          this.particles.splice(i, 1);
        }
      }

      // Update Bullets & Arrows
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.life -= dt;
        if (b.gravity) {
          b.vel.y -= b.gravity * dt;
        }
        b.mesh.position.addScaledVector(b.vel, dt);
        if (b.isArrow) {
          b.mesh.lookAt(b.mesh.position.clone().add(b.vel));
        } else if (b.isMagic || b.isBomb) {
          b.mesh.rotation.x += 7 * dt;
          b.mesh.rotation.y += 9 * dt;
        }

        const th = ADV.terrain.getHeight(b.mesh.position.x, b.mesh.position.z);
        if (b.mesh.position.y < th) {
          if (b.isBomb) {
            this._explodeAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
          } else if (b.isWaterCannon) {
            this._tidalSplashAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
          } else {
            this.spawnParticles(b.mesh.position, b.isMagic || b.isWave ? 0x72efdd : 0xffd166, 8, 4.5);
          }
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
          continue;
        }

        let hit = false;
        for (const m of this.monsters) {
          if (!m.alive) continue;
          const baseRad = m.kind === 'leviathan_boss' ? 5.2 : (m.isBoss ? 2.7 : 1.45);
          const hitRadius = baseRad + (b.isMagic || b.isBomb || b.isWave || b.isWaterCannon ? 0.6 : 0);
          const centerY = m.y + (m.kind === 'leviathan_boss' ? 4.2 : (m.isBoss ? 2.8 : (m.isAquatic ? 1.05 : 1.15)));
          const dx = b.mesh.position.x - m.x;
          const dy = b.mesh.position.y - centerY;
          const dz = b.mesh.position.z - m.z;
          if (dx * dx + dy * dy + dz * dz < hitRadius * hitRadius) {
            if (b.isBomb) {
              this._explodeAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
            } else if (b.isWaterCannon) {
              this._tidalSplashAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
            } else {
              const kDir = b.vel.clone().normalize();
              if (b.isMagic || b.isWave) {
                m.slowTimer = 3.2;
                this.spawnParticles(b.mesh.position, b.isWave ? 0x48cae4 : 0xc77dff, 14, 7);
              }
              const finalDmg = Math.round(b.damage * (m.isAquatic && b.seaBonus ? b.seaBonus : 1.0));
              this.damageMonster(m, finalDmg, kDir, onKillSafe(onMonsterKill));
            }
            hit = true;
            break;
          }
        }

        // Check Projectile Collision against Multiplayer Remote Players (PvP)!
        if (!hit && window.game && window.game.multiplayer && window.game.multiplayer.connected && window.game.multiplayer.pvpEnabled) {
          for (const rp of window.game.multiplayer.remotes.values()) {
            if ((rp.hp || 0) <= 0) continue;
            const hitRadius = 1.05 + (b.isMagic || b.isBomb || b.isWave || b.isWaterCannon ? 0.55 : 0);
            const dx = b.mesh.position.x - rp.x;
            const dy = b.mesh.position.y - (rp.y + 1.15);
            const dz = b.mesh.position.z - rp.z;
            if (dx * dx + dy * dy + dz * dz < hitRadius * hitRadius) {
              if (b.isBomb) {
                this._explodeAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
              } else if (b.isWaterCannon) {
                this._tidalSplashAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
              } else {
                const kDir = b.vel.clone().normalize();
                const wName = b.isArrow ? '🏹 활'
                  : (b.isMagic ? '🔮 신비의 지팡이'
                  : (b.isHarpoon ? '⚓ 작살총'
                  : (b.isWave ? '🔱 삼지창 파도' : '🔫 총격')));
                if (b.isMagic || b.isWave) {
                  this.spawnParticles(b.mesh.position, b.isWave ? 0x48cae4 : 0xc77dff, 14, 7);
                }
                window.game.multiplayer.attackRemotePlayer(rp, b.damage, wName, kDir);
              }
              hit = true;
              break;
            }
          }
        }

        if (hit || b.life <= 0) {
          if (!hit && b.isBomb) {
            this._explodeAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
          } else if (!hit && b.isWaterCannon) {
            this._tidalSplashAt(b.mesh.position.clone(), b.damage, onKillSafe(onMonsterKill));
          }
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
        }
      }

      // Update NPCs
      for (const npc of this.npcs) {
        const dx = playerPos.x - npc.x;
        const dz = playerPos.z - npc.z;
        if (dx * dx + dz * dz < 144) {
          npc.mesh.rotation.y = Math.atan2(dx, dz);
        }
        npc.mesh.position.y = npc.y + Math.sin(elapsed * 2.5 + npc.x) * 0.04;
      }

      // Update Monsters
      let activeBoss = null;
      for (const m of this.monsters) {
        if (!m.alive) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.alive = true;
            m.hp = m.maxHp;
            m.aggroActive = false;
            m.x = m.homeX;
            m.z = m.homeZ;
            m.y = ADV.terrain.getHeight(m.x, m.z);
            m.mesh.position.set(m.x, m.y, m.z);
            m.mesh.visible = true;
            if (m.hpSprite) updateHealthBarSprite(m.hpSprite, 1);
          }
          continue;
        }

        if (m.attackCooldown > 0) m.attackCooldown -= dt;
        if (m.slowTimer > 0) m.slowTimer -= dt;
        if (m.provokedTimer > 0) m.provokedTimer -= dt;
        if (m.hitFlash > 0) {
          m.hitFlash -= dt;
          m.mesh.scale.setScalar(1 + m.hitFlash * 0.45);
        } else {
          m.mesh.scale.setScalar(1);
        }

        const dx = playerPos.x - m.x;
        const dz = playerPos.z - m.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        // Ambient distance-attenuated monster cries so the island & sea sound truly alive!
        m.cryTimer = (m.cryTimer || 6) - dt;
        const hearRange = m.kind === 'leviathan_boss' ? 140 : (m.isBoss ? 95 : 52);
        if (m.cryTimer <= 0) {
          m.cryTimer = (m.isBoss ? 8 : 10) + Math.random() * 9;
          if (dist < hearRange) {
            const vol = Math.max(0.12, 1 - dist / hearRange);
            ADV.audio.monsterCry(m.kind, 'ambient', vol);
          }
        }

        if (m.hpSprite) {
          m.hpSprite.visible = dist < (m.kind === 'leviathan_boss' ? 115 : (m.isBoss ? 78 : 38));
        }

        if (m.isBoss && (dist < (m.kind === 'leviathan_boss' ? 115 : 78) || (m.provokedTimer || 0) > 0)) {
          activeBoss = m;
        }

        // Check Trap ("덫")
        for (const b of buildings) {
          if (b.type === 'trap' && b.trapCooldown <= 0) {
            const tdx = m.x - b.x;
            const tdz = m.z - b.z;
            if (tdx * tdx + tdz * tdz < 1.9 * 1.9) {
              b.trapCooldown = 3.0;
              m.slowTimer = 3.5;
              this.damageMonster(m, 30, new THREE.Vector3(0, 0, 0), onMonsterKill);
              ADV.ui.toast('⚙️ 덫이 발동해 괴물에게 큰 피해를 입혔습니다!');
              break;
            }
          }
        }
        if (!m.alive) continue;

        const homeDist = Math.hypot(m.x - m.homeX, m.z - m.homeZ);
        const speedMul = m.slowTimer > 0 ? 0.35 : 1.0;
        const maxLeash = m.kind === 'leviathan_boss' ? 130 : (m.isBoss ? 95 : 58);
        const provoked = (m.provokedTimer || 0) > 0;

        if ((dist < m.aggro || provoked) && homeDist < maxLeash) {
          if (!m.aggroActive) {
            m.aggroActive = true;
            ADV.audio.monsterCry(m.kind, 'aggro', 1.0);
          }
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          const attackRange = m.kind === 'leviathan_boss' ? 7.8 : (m.isBoss ? 4.2 : 2.2);

          if (dist > attackRange) {
            m.x += nx * m.speed * speedMul * dt;
            m.z += nz * m.speed * speedMul * dt;
          } else if (m.attackCooldown <= 0) {
            m.attackCooldown = m.isBoss ? 1.5 : 1.25;
            ADV.audio.monsterCry(m.kind, 'attack', 0.85);
            if (onPlayerHit) onPlayerHit(m.dmg, m.name);
          }
          m.mesh.rotation.y = Math.atan2(nx, nz);
        } else {
          m.aggroActive = false;
          m.wanderTimer -= dt;
          if (m.wanderTimer <= 0) {
            m.wanderTimer = 2 + Math.random() * 3;
            m.wanderAngle = homeDist > 18
              ? Math.atan2(m.homeX - m.x, m.homeZ - m.z)
              : Math.random() * Math.PI * 2;
          }
          m.x += Math.sin(m.wanderAngle) * (m.speed * 0.35) * dt;
          m.z += Math.cos(m.wanderAngle) * (m.speed * 0.35) * dt;
          m.mesh.rotation.y = m.wanderAngle;
        }

        m.x += m.vx * dt;
        m.z += m.vz * dt;
        m.vx *= Math.max(0, 1 - 7 * dt);
        m.vz *= Math.max(0, 1 - 7 * dt);

        // Keep monsters from walking through player-built solid walls, fences & blocks!
        for (const b of buildings) {
          if (!['wall', 'glass_wall', 'fence', 'workbench'].includes(b.type) && !b.type.startsWith('block_')) continue;
          const hw = b.type === 'wall' || b.type === 'glass_wall' ? 1.55 : (b.type === 'fence' ? 1.35 : (b.type === 'workbench' ? 0.92 : 0.52));
          const hd = b.type === 'wall' || b.type === 'glass_wall' ? 0.28 : (b.type === 'fence' ? 0.24 : (b.type === 'workbench' ? 0.62 : 0.52));
          const dxB = m.x - b.x;
          const dzB = m.z - b.z;
          const cos = Math.cos(b.rotY || 0);
          const sin = Math.sin(b.rotY || 0);
          const lx = dxB * cos - dzB * sin;
          const lz = dxB * sin + dzB * cos;
          const cx = Math.max(-hw, Math.min(hw, lx));
          const cz = Math.max(-hd, Math.min(hd, lz));
          const rx = lx - cx;
          const rz = lz - cz;
          const dSq = rx * rx + rz * rz;
          const mRad = m.isBoss ? 1.15 : 0.65;
          if (dSq < mRad * mRad) {
            let px = 0, pz = 0;
            if (dSq > 1e-6) {
              const d = Math.sqrt(dSq);
              px = (rx / d) * (mRad - d);
              pz = (rz / d) * (mRad - d);
            } else {
              pz = (lz >= 0 ? 1 : -1) * (hd - Math.abs(lz) + mRad);
            }
            m.x += px * cos + pz * sin;
            m.z += -px * sin + pz * cos;
          }
        }

        if (m.isAquatic) {
          // Keep Sea Monsters strictly in ocean water (never climb onto dry beach land!)
          const sdfSea = ADV.terrain.signedDistanceToIsland(m.x, m.z);
          const minOffshore = m.kind === 'leviathan_boss' ? -12.0 : -3.5;
          if (sdfSea > minOffshore) {
            m.x += (m.homeX - m.x) * 0.14;
            m.z += (m.homeZ - m.z) * 0.14;
            m.wanderAngle += Math.PI * 0.6;
          }
          if (m.kind === 'shark') {
            const st = m.mesh.getObjectByName('seaTail');
            if (st) st.rotation.y = Math.sin(elapsed * 9 + m.homeX) * 0.45;
          } else if (m.kind === 'kraken_boss') {
            const tents = m.mesh.userData.tentacles || [];
            tents.forEach((tp, idx) => {
              tp.rotation.z = Math.sin(elapsed * 2.8 + idx * 1.1) * 0.25;
            });
          } else if (m.kind === 'leviathan_boss') {
            const segs = m.mesh.userData.levSegments || [];
            segs.forEach((sg, idx) => {
              sg.position.x = Math.sin(elapsed * 2.6 - idx * 0.65) * (0.85 + idx * 0.28);
              sg.position.y = 1.6 + Math.sin(elapsed * 2.2 - idx * 0.8) * 1.3;
            });
            const wL = m.mesh.getObjectByName('levWingL');
            const wR = m.mesh.getObjectByName('levWingR');
            const flap = Math.sin(elapsed * 3.0) * 0.34;
            if (wL) wL.rotation.z = 0.2 + flap;
            if (wR) wR.rotation.z = -0.2 - flap;
            const lt = m.mesh.getObjectByName('levTail');
            if (lt) lt.position.x = Math.sin(elapsed * 2.6 - 5.4) * 3.2;
          }
          m.y = ADV.SEA_LEVEL - 0.35;
          m.mesh.position.set(m.x, m.y + Math.sin(elapsed * 2.0 + m.homeX) * 0.28, m.z);
        } else {
          if (ADV.terrain.signedDistanceToIsland(m.x, m.z) < 2) {
            m.x += (m.homeX - m.x) * 0.08;
            m.z += (m.homeZ - m.z) * 0.08;
          }

          if (m.kind === 'mystic_boss') {
            const wL = m.mesh.getObjectByName('dragonWingL');
            const wR = m.mesh.getObjectByName('dragonWingR');
            const flap = Math.sin(elapsed * 5.8) * 0.45;
            if (wL) wL.rotation.z = flap;
            if (wR) wR.rotation.z = -flap;
          }

          m.y = ADV.terrain.getHeight(m.x, m.z);
          const hoverOff = m.kind === 'ruin_boss' ? (0.45 + Math.sin(elapsed * 3.5) * 0.25) : (m.kind === 'mystic_boss' ? (0.8 + Math.sin(elapsed * 3.0) * 0.35) : 0);
          const hopAmp = m.kind === 'slime' ? 0.55 : 0.14;
          const hopFreq = m.kind === 'slime' ? 5.5 : 7;
          const bob = hoverOff > 0 ? hoverOff : Math.abs(Math.sin(elapsed * hopFreq + m.homeX)) * hopAmp;
          m.mesh.position.set(m.x, m.y + bob, m.z);
        }
      }

      const bossBox = document.getElementById('boss-bar-container');
      if (activeBoss) {
        bossBox.classList.remove('hidden');
        document.getElementById('boss-name').textContent = `${activeBoss.name}  (${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp})`;
        document.getElementById('boss-bar-fill').style.width =
          Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100) + '%';
      } else {
        bossBox.classList.add('hidden');
      }
    }
  }

  function onKillSafe(fn) {
    return typeof fn === 'function' ? fn : null;
  }

  ADV.EntityManager = EntityManager;
})();
