(function () {
  window.ADV = window.ADV || {};

  // Build 3D First-Person Held Item Viewmodel!
  function buildHeldItemMesh(itemId, skinColor = '#ffd6a5') {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x8d5524 });
    const ironMat = new THREE.MeshPhongMaterial({ color: 0xced4da, shininess: 80 });
    const darkMetal = new THREE.MeshPhongMaterial({ color: 0x343a40, shininess: 60 });
    const goldMat = new THREE.MeshPhongMaterial({ color: 0xffd166, shininess: 90 });

    if (!itemId) {
      // Empty hand colored with player's custom skin tone!
      const hand = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.36),
        new THREE.MeshLambertMaterial({ color: skinColor || 0xffd6a5 })
      );
      group.add(hand);
      return group;
    }

    if (itemId === 'pickaxe') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.72, 6), woodMat);
      group.add(handle);
      const headL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.07), ironMat);
      headL.position.set(-0.12, 0.32, 0);
      headL.rotation.z = 0.22;
      group.add(headL);
      const headR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.07), ironMat);
      headR.position.set(0.12, 0.32, 0);
      headR.rotation.z = -0.22;
      group.add(headR);
      group.rotation.set(0.25, -0.45, 0.15);
    } else if (itemId === 'axe') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.72, 6), woodMat);
      group.add(handle);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.06), ironMat);
      blade.position.set(0.12, 0.26, 0);
      group.add(blade);
      group.rotation.set(0.25, -0.5, 0.1);
    } else if (itemId === 'fishing_rod') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.026, 1.35, 7), woodMat);
      rod.position.set(0, 0.28, -0.22);
      rod.rotation.x = -0.62;
      group.add(rod);
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), ironMat);
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.05, -0.05, 0.08);
      group.add(reel);
      const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xeafaff }));
      line.position.set(0, 0.48, -0.6);
      group.add(line);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      bob.position.set(0, 0.18, -0.6);
      group.add(bob);
    } else if (itemId === 'saddle') {
      const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7a3e1d, roughness: 0.78 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.34), leatherMat);
      group.add(seat);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.07), goldMat);
      front.position.set(0, 0.06, -0.14);
      group.add(front);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.07), leatherMat);
      back.position.set(0, 0.06, 0.14);
      group.add(back);
      group.rotation.set(0.22, -0.45, 0.08);
    } else if (itemId === 'fish' || itemId === 'grilled_fish') {
      const fMat = new THREE.MeshPhongMaterial({ color: itemId === 'grilled_fish' ? 0xc97b36 : 0x48cae4, shininess: 85 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), fMat);
      body.scale.set(0.55, 0.85, 1.8);
      group.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 4), fMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = 0.22;
      group.add(tail);
      group.rotation.set(0.2, 0.5, 0.1);
    } else if (itemId === 'sword') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.22, 6), woodMat);
      grip.position.y = -0.22;
      group.add(grip);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.07), goldMat);
      guard.position.y = -0.09;
      group.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, 0.03), ironMat);
      blade.position.y = 0.26;
      group.add(blade);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), ironMat);
      tip.position.y = 0.66;
      tip.rotation.y = Math.PI / 4;
      group.add(tip);
      group.rotation.set(0.32, -0.35, 0.12);
    } else if (itemId === 'dagger') {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.16, 6), darkMetal);
      grip.position.y = -0.14;
      group.add(grip);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.05), goldMat);
      guard.position.y = -0.05;
      group.add(guard);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.38, 4), ironMat);
      blade.position.y = 0.15;
      blade.rotation.y = Math.PI / 4;
      group.add(blade);
      group.rotation.set(0.45, -0.3, 0.18);
    } else if (itemId === 'spear') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.25, 7), woodMat);
      shaft.position.y = 0.05;
      group.add(shaft);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.08, 7), goldMat);
      collar.position.y = 0.66;
      group.add(collar);
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.34, 4), ironMat);
      head.position.y = 0.85;
      head.rotation.y = Math.PI / 4;
      group.add(head);
      group.rotation.set(-0.68, -0.25, 0.08);
    } else if (itemId === 'hammer') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.04, 0.82, 7), woodMat);
      group.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.22), darkMetal);
      head.position.y = 0.36;
      group.add(head);
      const capL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.24), goldMat);
      capL.position.set(-0.18, 0.36, 0);
      group.add(capL);
      const capR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.24), goldMat);
      capR.position.set(0.18, 0.36, 0);
      group.add(capR);
      group.rotation.set(0.26, -0.42, 0.1);
    } else if (itemId === 'staff') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.98, 7), new THREE.MeshLambertMaterial({ color: 0x3b264d }));
      group.add(rod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 12), goldMat);
      ring.position.y = 0.54;
      group.add(ring);
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.095, 1),
        new THREE.MeshPhongMaterial({ color: 0x72efdd, emissive: 0x7209b7, shininess: 120 })
      );
      orb.position.y = 0.54;
      group.add(orb);
      group.rotation.set(0.22, -0.35, 0.08);
    } else if (itemId === 'bomb') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), darkMetal);
      group.add(ball);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 8), ironMat);
      neck.position.y = 0.16;
      group.add(neck);
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff7b00 }));
      spark.position.set(0.03, 0.23, 0);
      group.add(spark);
    } else if (itemId === 'coral_blade') {
      const coralMat = new THREE.MeshPhongMaterial({ color: 0xff6b8b, emissive: 0x5c0f24, shininess: 95 });
      const aquaMat = new THREE.MeshPhongMaterial({ color: 0x48cae4, emissive: 0x0b4f6c, shininess: 110 });
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.22, 6), aquaMat);
      grip.position.y = -0.22;
      group.add(grip);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.08), coralMat);
      guard.position.y = -0.09;
      group.add(guard);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.035), coralMat);
      blade.position.y = 0.27;
      group.add(blade);
      const edge = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), aquaMat);
      edge.position.y = 0.68;
      edge.rotation.y = Math.PI / 4;
      group.add(edge);
      group.rotation.set(0.3, -0.35, 0.1);
    } else if (itemId === 'trident') {
      const aquaGold = new THREE.MeshPhongMaterial({ color: 0x48cae4, emissive: 0x0a5875, shininess: 120 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 1.25, 7), goldMat);
      shaft.position.y = 0.05;
      group.add(shaft);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.055), goldMat);
      bar.position.y = 0.66;
      group.add(bar);
      for (const px of [-0.14, 0, 0.14]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.032, px === 0 ? 0.38 : 0.28, 4), aquaGold);
        prong.position.set(px, px === 0 ? 0.86 : 0.81, 0);
        group.add(prong);
      }
      group.rotation.set(-0.62, -0.25, 0.08);
    } else if (itemId === 'harpoon') {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.44), woodMat);
      stock.position.set(0, -0.03, 0.18);
      group.add(stock);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.72), darkMetal);
      rail.position.set(0, 0.04, -0.24);
      group.add(rail);
      const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), ironMat);
      spear.rotation.x = Math.PI / 2;
      spear.position.set(0, 0.08, -0.36);
      group.add(spear);
      const barb = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), ironMat);
      barb.rotation.x = -Math.PI / 2;
      barb.position.set(0, 0.08, -0.84);
      group.add(barb);
    } else if (itemId === 'water_cannon') {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.34, 10),
        new THREE.MeshPhongMaterial({ color: 0x48cae4, emissive: 0x0077b6, shininess: 110 })
      );
      tank.rotation.x = Math.PI / 2;
      tank.position.set(0, 0.05, 0.04);
      group.add(tank);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.56, 10), goldMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(0, 0.03, -0.32);
      group.add(nozzle);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.1), darkMetal);
      grip.position.set(0, -0.1, 0.16);
      grip.rotation.x = 0.3;
      group.add(grip);
    } else if (itemId === 'sea_scale') {
      const sc = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 1),
        new THREE.MeshPhongMaterial({ color: 0x48cae4, emissive: 0x0c5c75, shininess: 120 })
      );
      sc.scale.set(1.2, 0.45, 1.0);
      group.add(sc);
      group.rotation.set(0.4, 0.3, 0);
    } else if (itemId === 'bow') {
      // Curved 3D wooden bow with taut string & nocked arrow!
      const limbTop = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.42, 6), woodMat);
      limbTop.position.set(0, 0.18, -0.05);
      limbTop.rotation.x = 0.45;
      group.add(limbTop);

      const limbBot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.42, 6), woodMat);
      limbBot.position.set(0, -0.18, -0.05);
      limbBot.rotation.x = -0.45;
      group.add(limbBot);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 6), new THREE.MeshLambertMaterial({ color: 0x582f0e }));
      grip.position.set(0, 0, -0.14);
      group.add(grip);

      const stringMat = new THREE.MeshBasicMaterial({ color: 0xf4f1de });
      const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 4), stringMat);
      bowString.position.set(0, 0, 0.05);
      group.add(bowString);

      // Nocked arrow ready to shoot
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 5), woodMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(0.03, 0.02, -0.16);
      group.add(shaft);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 4), ironMat);
      tip.rotation.x = -Math.PI / 2;
      tip.position.set(0.03, 0.02, -0.48);
      group.add(tip);

      group.rotation.set(0.05, -0.12, 0);
    } else if (itemId === 'gun') {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.42), woodMat);
      stock.position.set(0, -0.04, 0.18);
      group.add(stock);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 8), darkMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, -0.22);
      group.add(barrel);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.1), woodMat);
      grip.position.set(0, -0.14, 0.22);
      grip.rotation.x = 0.35;
      group.add(grip);

      // Mounted Optical Rifle Scope ("조준경") on top of the gun!
      for (const rz of [-0.04, -0.2]) {
        const mount = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.035), ironMat);
        mount.position.set(0, 0.09, rz);
        group.add(mount);
      }
      const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.36, 10), darkMetal);
      scopeTube.rotation.x = Math.PI / 2;
      scopeTube.position.set(0, 0.135, -0.12);
      group.add(scopeTube);

      const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.1, 10), darkMetal);
      frontBell.rotation.x = Math.PI / 2;
      frontBell.position.set(0, 0.135, -0.32);
      group.add(frontBell);

      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.038, 10),
        new THREE.MeshBasicMaterial({ color: 0x72efdd, side: THREE.DoubleSide })
      );
      lens.position.set(0, 0.135, 0.062);
      group.add(lens);
    } else if (itemId === 'pistol') {
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.36), darkMetal);
      slide.position.set(0, 0.04, -0.06);
      group.add(slide);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), ironMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, -0.26);
      group.add(barrel);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.2, 0.095), woodMat);
      grip.position.set(0, -0.09, 0.07);
      grip.rotation.x = 0.28;
      group.add(grip);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.02), new THREE.MeshBasicMaterial({ color: 0x72efdd }));
      sight.position.set(0, 0.09, -0.22);
      group.add(sight);
    } else if (itemId === 'shotgun') {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.4), woodMat);
      stock.position.set(0, -0.04, 0.22);
      group.add(stock);
      // Heavy double barrel!
      for (const sx of [-0.032, 0.032]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.72, 8), darkMetal);
        b.rotation.x = Math.PI / 2;
        b.position.set(sx, 0.04, -0.2);
        group.add(b);
      }
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), woodMat);
      pump.position.set(0, -0.02, -0.18);
      group.add(pump);
    } else if (itemId === 'smg') {
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.44), darkMetal);
      receiver.position.set(0, 0.02, -0.02);
      group.add(receiver);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.28, 8), ironMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.03, -0.34);
      group.add(barrel);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.075), darkMetal);
      mag.position.set(0, -0.16, -0.1);
      mag.rotation.x = -0.18;
      group.add(mag);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.085), darkMetal);
      grip.position.set(0, -0.12, 0.14);
      grip.rotation.x = 0.28;
      group.add(grip);
      // Red-dot reflex sight
      const reflex = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.09), ironMat);
      reflex.position.set(0, 0.11, 0.0);
      group.add(reflex);
      const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2a4b }));
      redDot.position.set(0, 0.11, 0.0);
      group.add(redDot);
    } else if (itemId === 'sniper') {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.46), new THREE.MeshLambertMaterial({ color: 0x3b483d }));
      stock.position.set(0, -0.04, 0.22);
      group.add(stock);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 1.05, 8), darkMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, -0.38);
      group.add(barrel);
      const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.12), ironMat);
      muzzleBrake.position.set(0, 0.04, -0.92);
      group.add(muzzleBrake);
      // Oversized 5x sniper scope
      for (const rz of [-0.02, -0.24]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.04), ironMat);
        m.position.set(0, 0.095, rz);
        group.add(m);
      }
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 10), darkMetal);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, 0.145, -0.14);
      group.add(tube);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.042, 0.14, 10), darkMetal);
      bell.rotation.x = Math.PI / 2;
      bell.position.set(0, 0.145, -0.4);
      group.add(bell);
      const lens2 = new THREE.Mesh(
        new THREE.CircleGeometry(0.042, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2a6d, side: THREE.DoubleSide })
      );
      lens2.position.set(0, 0.145, 0.102);
      group.add(lens2);
    } else if (itemId === 'bullet') {
      // Brass bullet cartridge held in hand
      const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 10), goldMat);
      group.add(casing);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 10), new THREE.MeshPhongMaterial({ color: 0xb5651d, shininess: 90 }));
      tip.position.y = 0.125;
      group.add(tip);
      group.rotation.set(0.35, 0.2, 0.25);
    } else if (itemId === 'shield') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.07), woodMat);
      group.add(board);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.04), ironMat);
      rim.position.z = -0.02;
      group.add(rim);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldMat);
      boss.position.z = 0.05;
      group.add(boss);
    } else if (itemId === 'bucket' || itemId === 'water_bucket') {
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 10), ironMat);
      group.add(tub);
      if (itemId === 'water_bucket') {
        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(0.145, 0.145, 0.04, 10),
          new THREE.MeshBasicMaterial({ color: 0x48cae4 })
        );
        water.position.y = 0.11;
        group.add(water);
      }
    } else if (itemId === 'steak') {
      const meat = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.1, 0.2),
        new THREE.MeshLambertMaterial({ color: 0xa4161a })
      );
      group.add(meat);
    } else if (itemId === 'berry') {
      const bMat = new THREE.MeshLambertMaterial({ color: 0xd90429 });
      for (const [bx, by, bz] of [[-0.07, 0, 0], [0.07, 0.03, 0.04], [0, -0.05, -0.04]]) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), bMat);
        s.position.set(bx, by, bz);
        group.add(s);
      }
    } else if (itemId === 'bread') {
      const loaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.14, 0.16),
        new THREE.MeshLambertMaterial({ color: 0xd4a373 })
      );
      group.add(loaf);
    } else if (itemId === 'cookie') {
      const c = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12),
        new THREE.MeshLambertMaterial({ color: 0xc68b59 })
      );
      c.rotation.x = Math.PI / 2;
      group.add(c);
    } else if (itemId === 'potato') {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 8),
        new THREE.MeshLambertMaterial({ color: 0xc99c62 })
      );
      p.scale.set(1.3, 0.9, 0.9);
      group.add(p);
    } else if (itemId === 'ore') {
      // Realistic raw iron ore nugget held in hand (dark granite + gleaming metallic iron veins!)
      const tex = ADV.textures ? ADV.textures.get() : null;
      const chunk = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 1),
        new THREE.MeshStandardMaterial({
          color: 0x6f777f,
          map: tex ? tex.rock : null,
          roughness: 0.9,
        })
      );
      chunk.scale.set(1.2, 0.9, 1.0);
      group.add(chunk);
      const metalMat = new THREE.MeshStandardMaterial({ color: 0xd0dce8, metalness: 0.9, roughness: 0.22 });
      for (const [ox, oy, oz] of [[0.09, 0.04, 0.05], [-0.08, -0.02, 0.07], [0.02, 0.09, -0.05]]) {
        const vein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), metalMat);
        vein.position.set(ox, oy, oz);
        group.add(vein);
      }
      group.rotation.set(0.25, 0.4, 0);
    } else if (itemId === 'workbench') {
      const miniBench = ADV.createBuildingMesh('workbench', false);
      miniBench.scale.setScalar(0.22);
      miniBench.position.set(0, -0.1, 0);
      miniBench.rotation.set(0.15, -0.55, 0);
      group.add(miniBench);
    } else {
      // Custom 3D user-sculpted object in hand!
      const itemDef = ADV.ITEMS && ADV.ITEMS[itemId];
      if (itemDef && itemDef.buildType === 'custom' && Array.isArray(itemDef.voxels) && ADV.createCustomVoxelMesh) {
        const mini = ADV.createCustomVoxelMesh(itemDef.voxels, 0.085, false);
        mini.position.set(0, -0.1, 0);
        mini.rotation.set(0.15, 0.6, 0);
        group.add(mini);
        return group;
      }

      // Resource or building mini-block
      const colorMap = {
        wood: 0x8d5524,
        stone: 0x8d99ae,
        dirt: 0x7f5539,
        sand: 0xe9c46a,
        glass: 0x90e0ef,
        ore: 0xffd166,
        crystal: 0xb5179e,
        house_flag: 0xe63946,
        wall: 0x9c6644,
        glass_wall: 0x72efdd,
        roof: 0xb55336,
        floor: 0xa98467,
        chair: 0x7f4f24,
        fence: 0x6f4518,
        trap: 0x495057,
      };
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.24, 0.24),
        new THREE.MeshLambertMaterial({ color: colorMap[itemId] || 0xcccccc })
      );
      block.rotation.set(0.3, 0.5, 0);
      group.add(block);
    }

    return group;
  }

  class PlayerController {
    constructor(camera, domElement) {
      this.camera = camera;
      this.domElement = domElement;

      // Spawn at the Broken Wooden Boat on Beach ("해변 (시작)")!
      this.pos = new THREE.Vector3(-60, 4, 36);
      this.vel = new THREE.Vector3();
      this.yaw = -Math.PI * 0.45; // Facing east-northeast inland toward Village & Island!
      this.pitch = -0.05;

      this.eyeHeight = 1.72;
      this.onGround = false;
      this.inWater = false;
      this.isSwimming = false;
      this.eyesUnderwater = false;
      this.swimStrokeTimer = 0;
      this.sittingChair = null;
      this.ridingDeer = null;

      // Stats
      this.hp = 100;
      this.maxHp = 100;
      this.hunger = 100;
      this.maxHunger = 100;
      this.stamina = 100;
      this.speedBoostTimer = 0;
      this.isBlocking = false;
      this.isAiming = false;
      this.baseFov = 72;
      this.scopeFov = 25;
      this.thirdPerson = false;
      this.avatarMesh = null;
      this.avatarScene = null;
      this.skinColor = '#ffd6a5';

      // Input state (Keyboard + Mobile Touch Analog!)
      this.keys = {};
      this.isLocked = false;
      this.touchMoveF = 0;
      this.touchMoveR = 0;
      this.touchSprint = false;
      this.touchJump = false;

      // Viewmodel (3D First-Person Right Hand + Left Hand Shield!)
      this.handAnchor = new THREE.Group();
      this.handAnchor.position.set(0.38, -0.34, -0.62);
      this.camera.add(this.handAnchor);
      this.currentHeldId = '__init__';
      this.heldMesh = null;

      // Dedicated Left-Hand Off-Hand Anchor for Shield ("왼손 방패")
      this.leftHandAnchor = new THREE.Group();
      this.leftHandAnchor.position.set(-0.46, -0.36, -0.58);
      this.camera.add(this.leftHandAnchor);
      this.leftShieldEquipped = false;
      this.leftShieldMesh = buildHeldItemMesh('shield');
      this.leftShieldMesh.rotation.set(0.08, 0.48, -0.06);
      this.leftShieldMesh.visible = false;
      this.leftHandAnchor.add(this.leftShieldMesh);

      this.swingTimer = 0;
      this.recoilTimer = 0;
      this.stepDist = 0;
      this.bobTime = 0;

      // Muzzle flash light for gun
      this.muzzleLight = new THREE.PointLight(0xffd166, 0, 12);
      this.muzzleLight.position.set(0.3, -0.2, -1.0);
      this.camera.add(this.muzzleLight);

      this._bindEvents();
    }

    _bindEvents() {
      document.addEventListener('pointerlockchange', () => {
        this.isLocked = document.pointerLockElement === this.domElement;
        if (!this.isLocked) {
          this.isBlocking = false;
          this.isAiming = false;
        }
      });

      document.addEventListener('mousemove', (e) => {
        if (!this.isLocked) return;
        const fovRatio = this.camera.fov / this.baseFov;
        const sens = this.isAiming ? Math.max(0.00038, 0.0022 * fovRatio) : 0.0022;
        this.yaw -= e.movementX * sens;
        this.pitch -= e.movementY * sens;
        this.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, this.pitch));
      });

      window.addEventListener('keydown', (e) => {
        this.keys[e.code] = true;
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });
    }

    requestLock() {
      if (this.domElement && this.domElement.requestPointerLock) {
        this.domElement.requestPointerLock();
      }
    }

    exitLock() {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    }

    teleport(x, z) {
      const y = ADV.terrain.getHeight(x, z);
      this.pos.set(x, Math.max(y, ADV.SEA_LEVEL + 0.4) + 0.3, z);
      this.vel.set(0, 0, 0);
      this.sittingChair = null;
    }

    setAppearance(scene, ap) {
      this.avatarScene = scene;
      this.skinColor = (ap && ap.skinColor) || '#ffd6a5';
      if (this.avatarMesh && scene) {
        scene.remove(this.avatarMesh);
      }
      if (ADV.character && scene) {
        this.avatarMesh = ADV.character.createCharacterMesh(ap);
        this.avatarMesh.visible = this.thirdPerson;
        scene.add(this.avatarMesh);
      }
      // Refresh empty hand skin color if currently bare-handed
      if (this.currentHeldId === null) {
        this.currentHeldId = '__refresh__';
        this.setHeldItem(null, this.leftShieldEquipped);
      }
    }

    toggleCameraMode() {
      this.thirdPerson = !this.thirdPerson;
      if (this.avatarMesh) this.avatarMesh.visible = this.thirdPerson;
      ADV.ui.toast(this.thirdPerson ? '📷 3인칭 시점 — 내 커스텀 3D 캐릭터가 보입니다! (T로 전환)' : '👁️ 1인칭 시점으로 전환했습니다!');
    }

    setHeldItem(itemId, hasLeftShield = false) {
      this.leftShieldEquipped = !!hasLeftShield;
      this.leftShieldMesh.visible = this.leftShieldEquipped;

      // If player already holds shield in left hand and selects shield slot in hotbar, keep right hand empty so we don't show 2 shields!
      const effectiveRightId = (itemId === 'shield' && this.leftShieldEquipped) ? null : itemId;
      if (this.currentHeldId === effectiveRightId) return;
      this.currentHeldId = effectiveRightId;
      if (this.heldMesh) {
        this.handAnchor.remove(this.heldMesh);
      }
      this.heldMesh = buildHeldItemMesh(effectiveRightId, this.skinColor);
      this.handAnchor.add(this.heldMesh);
    }

    triggerSwing() {
      this.swingTimer = 0.26;
    }

    triggerRecoil() {
      this.recoilTimer = 0.22;
      this.muzzleLight.intensity = 3.5;
    }

    sitOn(chairRecord) {
      this.dismountDeer();
      this.sittingChair = chairRecord;
      this.pos.set(chairRecord.x, chairRecord.y + 0.5, chairRecord.z);
      this.vel.set(0, 0, 0);
      ADV.ui.toast('🪑 의자에 앉았습니다! 천천히 체력이 회복됩니다. (WASD로 일어서기)');
    }

    mountDeer(deer) {
      if (!deer || !deer.saddled) return;
      this.sittingChair = null;
      this.ridingDeer = deer;
      deer.mounted = true;
      this.pos.set(deer.x, deer.y, deer.z);
      this.vel.set(0, 0, 0);
      ADV.audio.discover();
      ADV.ui.toast(`🦌 ${deer.name}에 올라탔습니다! (Shift 질주 · Space 높은 점프 · F 내리기)`);
    }

    dismountDeer() {
      if (!this.ridingDeer) return;
      const deer = this.ridingDeer;
      deer.mounted = false;
      deer.x = this.pos.x;
      deer.z = this.pos.z;
      deer.y = ADV.terrain.getHeight(deer.x, deer.z);
      deer.mesh.position.set(deer.x, deer.y, deer.z);
      this.ridingDeer = null;
      // Step gently to the side of the deer
      this.pos.x += Math.cos(this.yaw) * 1.6;
      this.pos.z -= Math.sin(this.yaw) * 1.6;
      this.pos.y = ADV.terrain.getHeight(this.pos.x, this.pos.z);
      ADV.ui.toast('🦶 사슴에서 내렸습니다.');
    }

    // Oriented Bounding Box (OBB) collision solver for solid walls, fences, blocks & village huts!
    _getColliderDef(b) {
      if (b.type === 'wall' || b.type === 'glass_wall') {
        return { x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, halfW: 1.54, halfD: 0.26, height: 3.05, walkableTop: false };
      }
      if (b.type === 'fence') {
        return { x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, halfW: 1.32, halfD: 0.22, height: 1.4, walkableTop: false };
      }
      if (b.type === 'workbench') {
        return { x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, halfW: 0.9, halfD: 0.6, height: 1.12, walkableTop: true };
      }
      if (b.type === 'floor') {
        return { x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, halfW: 1.52, halfD: 1.52, height: 0.26, walkableTop: true, floorOnly: true };
      }
      if (b.type && b.type.startsWith('block_')) {
        return { x: b.x, y: b.y, z: b.z, rotY: 0, halfW: 0.5, halfD: 0.5, height: 1.0, walkableTop: true };
      }
      if (b.type === 'custom') {
        return { x: b.x, y: b.y, z: b.z, rotY: b.rotY || 0, halfW: 0.72, halfD: 0.72, height: 1.6, walkableTop: true };
      }
      return null;
    }

    _resolveCollisions(buildings, worldColliders) {
      const playerRadius = 0.42;
      const playerHeight = 1.8;
      let extraFloorY = -Infinity;

      const allBoxes = [];
      if (Array.isArray(worldColliders)) {
        for (const w of worldColliders) allBoxes.push(w);
      }
      if (Array.isArray(buildings)) {
        for (const b of buildings) {
          const def = this._getColliderDef(b);
          if (def) allBoxes.push(def);
        }
      }

      // 2 passes for clean corner wall-sliding without jitter
      for (let pass = 0; pass < 2; pass++) {
        for (const box of allBoxes) {
          const topY = box.y + box.height;
          const botY = box.y;

          // Transform player XZ into box local space
          const dx = this.pos.x - box.x;
          const dz = this.pos.z - box.z;
          const cos = Math.cos(box.rotY || 0);
          const sin = Math.sin(box.rotY || 0);
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;

          // Check if standing over walkable top (deck / 1m block / workbench)
          const overFootprint = Math.abs(lx) <= box.halfW + 0.25 && Math.abs(lz) <= box.halfD + 0.25;
          if (box.walkableTop && overFootprint && this.pos.y >= topY - 0.45 && this.pos.y <= topY + 0.85) {
            if (topY > extraFloorY) extraFloorY = topY;
          }

          if (box.floorOnly) continue;

          // Skip horizontal wall push if player is clearly above or below this box
          if (this.pos.y >= topY - 0.35 || this.pos.y + playerHeight <= botY + 0.1) continue;

          const cx = Math.max(-box.halfW, Math.min(box.halfW, lx));
          const cz = Math.max(-box.halfD, Math.min(box.halfD, lz));
          const rx = lx - cx;
          const rz = lz - cz;
          const distSq = rx * rx + rz * rz;

          if (distSq < playerRadius * playerRadius) {
            let pushLocalX = 0;
            let pushLocalZ = 0;
            if (distSq > 1e-6) {
              const d = Math.sqrt(distSq);
              const overlap = playerRadius - d;
              pushLocalX = (rx / d) * overlap;
              pushLocalZ = (rz / d) * overlap;
            } else {
              // Center inside box: push out along nearest face
              const penX = box.halfW - Math.abs(lx) + playerRadius;
              const penZ = box.halfD - Math.abs(lz) + playerRadius;
              if (penX < penZ) {
                pushLocalX = (lx >= 0 ? 1 : -1) * penX;
              } else {
                pushLocalZ = (lz >= 0 ? 1 : -1) * penZ;
              }
            }
            // Rotate push vector back to world XZ
            this.pos.x += pushLocalX * cos + pushLocalZ * sin;
            this.pos.z += -pushLocalX * sin + pushLocalZ * cos;
          }
        }
      }

      return extraFloorY;
    }

    update(dt, paused, buildings, worldColliders) {
      if (paused) return;

      // Apply camera orientation (YXZ Euler for clean FPS look, always zero roll!)
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;

      // Speed boost countdown
      if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;

      // Gentle hunger decay & regeneration when full
      this.hunger = Math.max(0, this.hunger - dt * 0.22);
      if (this.hunger > 70 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + dt * 1.0);
      } else if (this.hunger <= 0) {
        this.hp = Math.max(1, this.hp - dt * 1.2);
      }

      // Movement input (Keyboard + Mobile Virtual Joystick!)
      let moveF = this.touchMoveF || 0;
      let moveR = this.touchMoveR || 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveF += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveF -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) moveR += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveR -= 1;
      const jumpPressed = !!(this.keys['Space'] || this.touchJump);

      // Sitting in chair recovery
      if (this.sittingChair) {
        this.hp = Math.min(this.maxHp, this.hp + dt * 5.0);
        if (Math.abs(moveF) > 0.1 || Math.abs(moveR) > 0.1 || jumpPressed) {
          this.sittingChair = null;
        } else {
          this.camera.position.set(this.pos.x, this.pos.y + 1.1, this.pos.z);
          this._updateHand(dt, 0);
          return;
        }
      }

      const moving = Math.abs(moveF) > 0.08 || Math.abs(moveR) > 0.08;
      const wantsSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touchSprint) && moving && this.stamina > 5 && !this.isBlocking;
      if (wantsSprint) {
        this.stamina = Math.max(0, this.stamina - dt * (this.isSwimming ? 12 : 18));
      } else {
        this.stamina = Math.min(100, this.stamina + dt * 14);
      }

      const riding = !!this.ridingDeer;
      let speed = riding ? (wantsSprint ? 24.5 : 17.5) : (wantsSprint ? 13.5 : 8.4);
      if (this.speedBoostTimer > 0) speed *= 1.3;
      if (this.isBlocking || this.isAiming) speed *= 0.52;
      if (this.isSwimming && !riding) speed = wantsSprint ? 8.6 : 5.8;
      else if (this.inWater) speed *= 0.76;

      const forwardX = -Math.sin(this.yaw);
      const forwardZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      let dx = forwardX * moveF + rightX * moveR;
      let dz = forwardZ * moveF + rightZ * moveR;
      const len = Math.hypot(dx, dz);
      if (len > 0) {
        dx = (dx / len) * speed;
        dz = (dz / len) * speed;
      }

      const nextX = this.pos.x + dx * dt;
      const nextZ = this.pos.z + dz * dt;

      // Allow swimming generously out around the island ocean & coves (up to 65m offshore!)
      const nextSdf = ADV.terrain.signedDistanceToIsland(nextX, nextZ);
      if (nextSdf > -65) {
        this.pos.x = nextX;
        this.pos.z = nextZ;
      }

      // Resolve solid collisions against all player-built walls/blocks & village/ruin walls!
      const extraFloorY = this._resolveCollisions(buildings, worldColliders);

      // Ground, Structure Top & Water Height
      const terrainY = ADV.terrain.getHeight(this.pos.x, this.pos.z);
      const groundY = Math.max(terrainY, extraFloorY);
      const inLake = ADV.terrain.lakeFactor(this.pos.x, this.pos.z) < 0.98 && terrainY < ADV.LAKE_LEVEL;
      const waterSurface = inLake ? ADV.LAKE_LEVEL : ADV.SEA_LEVEL;
      const waterDepth = waterSurface - groundY;

      // Only count as inWater / swimming when actually submerged below the water surface (prevents flying over water!)
      this.inWater = waterDepth > 0.15 && this.pos.y < waterSurface - 0.05;
      this.isSwimming = !riding && waterDepth > 1.0 && this.pos.y < waterSurface - 0.08;

      if (this.isSwimming) {
        // True 3D Swimming Physics!
        const surfaceFloatY = waterSurface - 1.05;
        const maxSwimY = waterSurface - 0.52;
        let swimVy = 0;

        if (jumpPressed) {
          if (waterDepth <= 1.45 && this.pos.y >= maxSwimY - 0.12) {
            // Single clean hop onto shallow beach shore
            this.vel.y = 7.2;
            this.pos.y = waterSurface + 0.05;
            this.isSwimming = false;
            this.onGround = false;
          } else {
            // Rise smoothly to the surface without launching into the air!
            swimVy = 4.8;
          }
        } else if (moveF > 0 && Math.abs(this.pitch) > 0.22) {
          // Dive or ascend smoothly along look pitch when swimming forward!
          swimVy = Math.sin(this.pitch) * speed * 0.72;
        } else {
          // Gentle natural buoyancy toward the surface
          const diff = surfaceFloatY - this.pos.y;
          swimVy = Math.max(-2.5, Math.min(2.8, diff * 2.4));
        }

        if (this.isSwimming) {
          this.vel.y += (swimVy - this.vel.y) * Math.min(1, dt * 6);
          this.pos.y += this.vel.y * dt;

          // Strictly cap below water surface so holding Space NEVER flies above water!
          if (this.pos.y > maxSwimY) {
            this.pos.y = maxSwimY;
            this.vel.y = Math.min(0, this.vel.y);
          }
          if (this.pos.y < groundY + 0.12) {
            this.pos.y = groundY + 0.12;
            this.vel.y = Math.max(0, this.vel.y);
          }
          this.onGround = false;

          // Swimming stroke sound
          if (moving || jumpPressed) {
            this.swimStrokeTimer += dt;
            if (this.swimStrokeTimer > 0.78) {
              this.swimStrokeTimer = 0;
              ADV.audio.swimStroke();
            }
          }
        }
      } else {
        // Normal Land / Shallow Wading / Deer Riding Physics (Strict ground-only jumping!)
        this.vel.y -= 24 * dt;
        if (jumpPressed && this.onGround) {
          this.vel.y = riding ? 13.4 : (this.inWater ? 7.2 : 9.2);
          this.onGround = false;
        }

        const effectiveGround = riding ? Math.max(groundY, waterSurface - 0.75) : groundY;
        this.pos.y += this.vel.y * dt;
        if (this.pos.y <= effectiveGround) {
          this.pos.y = effectiveGround;
          this.vel.y = 0;
          this.onGround = true;
        } else {
          this.onGround = false;
        }

        // Sync mounted Mysterious Deer mesh right beneath the player!
        if (riding) {
          const d = this.ridingDeer;
          d.x = this.pos.x;
          d.y = this.pos.y;
          d.z = this.pos.z;
          // Deer forward is +Z in local space; camera forward is (-sin(yaw), -cos(yaw))
          d.yaw = this.yaw + Math.PI;
          d.mesh.position.set(d.x, d.y, d.z);
          d.mesh.rotation.y = d.yaw;
          const legs = d.mesh.userData.legs || [];
          const legRate = wantsSprint ? 15 : 10;
          legs.forEach((lg, idx) => {
            lg.rotation.x = moving ? Math.sin(this.bobTime * (legRate / 10) + (idx % 2 === 0 ? 0 : Math.PI)) * 0.65 : lg.rotation.x * 0.8;
          });
        }

        // Footsteps SFX
        if (moving && (this.onGround || this.inWater)) {
          this.stepDist += speed * dt;
          if (this.stepDist > 3.1) {
            this.stepDist = 0;
            const zone = ADV.terrain.getZoneAt(this.pos.x, this.pos.z);
            ADV.audio.step(this.inWater ? 'water' : (zone === 'beach' ? 'sand' : 'grass'));
          }
        }
      }

      // Camera position with walk/swim bob
      const moveSpeed = moving ? (wantsSprint ? 1.4 : 1.0) : 0;
      if (moveSpeed > 0 && (this.onGround || this.isSwimming)) {
        this.bobTime += dt * (this.isSwimming ? 4.8 : (wantsSprint ? 11.5 : 8.2));
      }
      const bobY = this.isSwimming
        ? Math.sin(this.bobTime) * 0.11
        : (moveSpeed > 0 && this.onGround ? Math.sin(this.bobTime) * 0.06 : 0);

      const rideHeight = riding ? (this.ridingDeer.isGiant ? 3.22 : 2.84) : this.eyeHeight;
      const headY = this.pos.y + (this.isSwimming ? 1.38 : rideHeight) + bobY;

      // Smooth variable optical scope / iron-sight FOV zoom for ALL 5 guns!
      const heldDef = this.currentHeldId && ADV.ITEMS ? ADV.ITEMS[this.currentHeldId] : null;
      const isGun = heldDef && heldDef.toolType === 'gun';
      const targetFov = (this.isAiming && isGun) ? (heldDef.scopeFov || this.scopeFov) : this.baseFov;
      if (Math.abs(this.camera.fov - targetFov) > 0.08) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
        this.camera.updateProjectionMatrix();
      }
      const isFullScopeGun = this.currentHeldId === 'gun' || this.currentHeldId === 'sniper';
      const inScopeView = this.isAiming && isFullScopeGun && this.camera.fov < 44;

      // Update 3rd-Person Player Character Avatar Mesh!
      const showAvatar = this.thirdPerson && !inScopeView;
      if (this.avatarMesh) {
        this.avatarMesh.visible = showAvatar;
        const avatarY = riding ? (this.pos.y + (this.ridingDeer.isGiant ? 1.38 : 1.05)) : this.pos.y;
        this.avatarMesh.position.set(this.pos.x, avatarY, this.pos.z);
        this.avatarMesh.rotation.y = this.yaw + Math.PI;

        const ud = this.avatarMesh.userData;
        if (ud) {
          if (ud.shield) ud.shield.visible = this.leftShieldEquipped;
          if (moving && !riding) {
            const sw = Math.sin(this.bobTime) * 0.62;
            ud.legL.rotation.x = sw;
            ud.legR.rotation.x = -sw;
            ud.armL.rotation.x = -sw * 0.7;
            ud.armR.rotation.x = this.swingTimer > 0 ? -1.4 : sw * 0.7;
          } else {
            ud.legL.rotation.x = riding ? -0.45 : ud.legL.rotation.x * 0.82;
            ud.legR.rotation.x = riding ? -0.45 : ud.legR.rotation.x * 0.82;
            ud.armL.rotation.x *= 0.82;
            ud.armR.rotation.x = this.swingTimer > 0 ? -1.4 : ud.armR.rotation.x * 0.82;
          }
          if (ud.wingsGroup) {
            const wf = Math.sin(performance.now() * 0.005) * 0.25;
            ud.wingsGroup.userData.wL.rotation.y = 0.45 + wf;
            ud.wingsGroup.userData.wR.rotation.y = -0.45 - wf;
          }
          if (ud.capeMesh) {
            ud.capeMesh.rotation.x = moving ? 0.45 : 0.14;
          }
        }
      }

      if (showAvatar) {
        // Smooth 3rd-person follow camera behind & slightly above player!
        const camDist = riding ? 5.6 : 4.4;
        const fx = -Math.sin(this.yaw) * Math.cos(this.pitch);
        const fy = Math.sin(this.pitch);
        const fz = -Math.cos(this.yaw) * Math.cos(this.pitch);
        const cx = this.pos.x - fx * camDist;
        const cz = this.pos.z - fz * camDist;
        const minCamY = ADV.terrain.getHeight(cx, cz) + 0.55;
        const cy = Math.max(minCamY, headY + 0.55 - fy * camDist * 0.75);
        this.camera.position.set(cx, cy, cz);
        this.eyesUnderwater = this.inWater && cy < waterSurface - 0.04;
      } else {
        const backOff = riding ? 0.35 : 0;
        this.camera.position.set(
          this.pos.x + Math.sin(this.yaw) * backOff,
          headY,
          this.pos.z + Math.cos(this.yaw) * backOff
        );
        this.eyesUnderwater = this.inWater && headY < waterSurface - 0.04;
      }

      this.handAnchor.visible = !inScopeView && !showAvatar;
      this.leftHandAnchor.visible = !inScopeView && !showAvatar;

      this._updateHand(dt, moveSpeed);
    }

    _updateHand(dt, moveSpeed) {
      if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
      if (this.recoilTimer > 0) this.recoilTimer = Math.max(0, this.recoilTimer - dt);
      if (this.muzzleLight.intensity > 0) {
        this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - dt * 28);
      }

      // Base Right-Hand position
      let targetX = 0.38;
      let targetY = -0.34;
      let targetZ = -0.62;
      let rotX = 0;
      let rotY = 0;

      // Base Left-Hand Shield position (raises up to guard center-left when blocking!)
      let leftX = -0.46;
      let leftY = -0.36;
      let leftZ = -0.58;
      let leftRotY = 0.48;
      let leftRotX = 0.08;

      if (this.isBlocking && this.leftShieldEquipped) {
        leftX = -0.14;
        leftY = -0.15;
        leftZ = -0.46;
        leftRotY = 0.14;
        leftRotX = 0.02;
      } else if (this.isBlocking && this.currentHeldId === 'shield') {
        targetX = 0.05;
        targetY = -0.18;
        targetZ = -0.52;
        rotY = 0.15;
      }

      // Walk bob (opposite phase for left and right hands!)
      if (moveSpeed > 0) {
        targetX += Math.cos(this.bobTime * 0.5) * 0.025;
        targetY += Math.abs(Math.sin(this.bobTime * 0.5)) * 0.025;
        leftX -= Math.cos(this.bobTime * 0.5) * 0.02;
        leftY += Math.abs(Math.cos(this.bobTime * 0.5)) * 0.02;
      }

      // Tool swing arc
      if (this.swingTimer > 0) {
        const p = Math.sin((this.swingTimer / 0.26) * Math.PI);
        rotX -= p * 1.15;
        targetZ -= p * 0.14;
        targetY -= p * 0.06;
      }

      // Gun/Bow recoil kickback
      if (this.recoilTimer > 0) {
        const p = this.recoilTimer / 0.22;
        targetZ += p * 0.18;
        rotX += p * 0.24;
      }

      const lerpK = Math.min(1, dt * 18);
      this.handAnchor.position.x += (targetX - this.handAnchor.position.x) * lerpK;
      this.handAnchor.position.y += (targetY - this.handAnchor.position.y) * lerpK;
      this.handAnchor.position.z += (targetZ - this.handAnchor.position.z) * lerpK;
      this.handAnchor.rotation.set(rotX, rotY, 0);

      this.leftHandAnchor.position.x += (leftX - this.leftHandAnchor.position.x) * lerpK;
      this.leftHandAnchor.position.y += (leftY - this.leftHandAnchor.position.y) * lerpK;
      this.leftHandAnchor.position.z += (leftZ - this.leftHandAnchor.position.z) * lerpK;
      this.leftHandAnchor.rotation.set(leftRotX, leftRotY, 0);
    }
  }

  ADV.PlayerController = PlayerController;
})();
