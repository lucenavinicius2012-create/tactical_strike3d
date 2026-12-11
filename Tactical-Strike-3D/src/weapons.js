(function () {
  window.CS3D = window.CS3D || {};

  // Authentic CS-inspired weapon definitions
  window.CS3D.WEAPONS = [
    {
      id: 'ak47',
      slot: 1,
      name: 'AK-47',
      category: 'Rifle',
      price: 2700,
      damage: 36,
      hsMultiplier: 3.8,
      fireRate: 600, // RPM
      auto: true,
      magSize: 30,
      reserveMax: 90,
      reloadTime: 2.2,
      spreadBase: 0.004,
      spreadMove: 0.045,
      spreadJump: 0.09,
      recoilKick: 0.022,
      recoilSpread: 0.012,
      recoilHoriz: 0.011,
      moveSpeed: 0.90,
      pellets: 1,
      range: 120,
      scope: false,
      melee: false,
      soundType: 'ak47',
      desc: 'Alto dano, HS letal, recuo forte',
    },
    {
      id: 'm4a1s',
      slot: 2,
      name: 'M4A1-S',
      category: 'Rifle Silenciado',
      price: 2900,
      damage: 33,
      hsMultiplier: 3.4,
      fireRate: 620,
      auto: true,
      magSize: 25,
      reserveMax: 75,
      reloadTime: 2.0,
      spreadBase: 0.0025,
      spreadMove: 0.032,
      spreadJump: 0.075,
      recoilKick: 0.014,
      recoilSpread: 0.0075,
      recoilHoriz: 0.006,
      moveSpeed: 0.93,
      pellets: 1,
      range: 120,
      scope: false,
      melee: false,
      soundType: 'm4a1s',
      desc: 'Silenciada, precisa, recuo leve',
    },
    {
      id: 'awp',
      slot: 3,
      name: 'AWP',
      category: 'Sniper',
      price: 4750,
      damage: 115,
      hsMultiplier: 4.0,
      fireRate: 42,
      auto: false,
      magSize: 10,
      reserveMax: 30,
      reloadTime: 2.9,
      spreadBase: 0.0005,
      spreadUnscoped: 0.065,
      spreadMove: 0.09,
      spreadJump: 0.14,
      recoilKick: 0.075,
      recoilSpread: 0.03,
      recoilHoriz: 0.008,
      moveSpeed: 0.82,
      pellets: 1,
      range: 160,
      scope: true,
      melee: false,
      soundType: 'awp',
      desc: 'Abate com 1 tiro, luneta 2x (Botao Dir.)',
    },
    {
      id: 'p90',
      slot: 4,
      name: 'P90',
      category: 'Submetralhadora',
      price: 2350,
      damage: 25,
      hsMultiplier: 3.0,
      fireRate: 860,
      auto: true,
      magSize: 50,
      reserveMax: 100,
      reloadTime: 2.4,
      spreadBase: 0.008,
      spreadMove: 0.018,
      spreadJump: 0.045,
      recoilKick: 0.011,
      recoilSpread: 0.0065,
      recoilHoriz: 0.009,
      moveSpeed: 1.0,
      pellets: 1,
      range: 85,
      scope: false,
      melee: false,
      soundType: 'p90',
      desc: '50 balas, alta cadencia correndo',
    },
    {
      id: 'xm1014',
      slot: 5,
      name: 'XM1014',
      category: 'Espingarda',
      price: 2000,
      damage: 21,
      hsMultiplier: 2.3,
      fireRate: 220,
      auto: true,
      magSize: 7,
      reserveMax: 35,
      reloadTime: 2.3,
      spreadBase: 0.048,
      spreadMove: 0.055,
      spreadJump: 0.085,
      recoilKick: 0.045,
      recoilSpread: 0.016,
      recoilHoriz: 0.01,
      moveSpeed: 0.92,
      pellets: 7,
      range: 42,
      scope: false,
      melee: false,
      soundType: 'shotgun',
      desc: '7 projeteis por tiro, brutal de perto',
    },
    {
      id: 'deagle',
      slot: 6,
      name: 'Desert Eagle',
      category: 'Pistola Pesada',
      price: 700,
      damage: 56,
      hsMultiplier: 3.8,
      fireRate: 250,
      auto: false,
      magSize: 7,
      reserveMax: 35,
      reloadTime: 1.8,
      spreadBase: 0.003,
      spreadMove: 0.036,
      spreadJump: 0.08,
      recoilKick: 0.048,
      recoilSpread: 0.022,
      recoilHoriz: 0.009,
      moveSpeed: 1.02,
      pellets: 1,
      range: 100,
      scope: false,
      melee: false,
      soundType: 'deagle',
      desc: 'Canhao de mao, HS devastador',
    },
    {
      id: 'glock',
      slot: 7,
      name: 'Glock-18',
      category: 'Pistola',
      price: 0,
      damage: 24,
      hsMultiplier: 3.2,
      fireRate: 400,
      auto: false,
      magSize: 20,
      reserveMax: 120,
      reloadTime: 1.6,
      spreadBase: 0.006,
      spreadMove: 0.022,
      spreadJump: 0.055,
      recoilKick: 0.016,
      recoilSpread: 0.009,
      recoilHoriz: 0.006,
      moveSpeed: 1.06,
      pellets: 1,
      range: 85,
      scope: false,
      melee: false,
      soundType: 'glock',
      desc: 'Pistola padrao, leve e rapida',
    },
    {
      id: 'knife',
      slot: 8,
      name: 'Karambit',
      category: 'Faca Tatica',
      price: 0,
      damage: 55,
      heavyDamage: 115,
      hsMultiplier: 1.5,
      fireRate: 150,
      auto: false,
      magSize: 0,
      reserveMax: 0,
      reloadTime: 0,
      spreadBase: 0,
      spreadMove: 0,
      spreadJump: 0,
      recoilKick: 0,
      recoilSpread: 0,
      recoilHoriz: 0,
      moveSpeed: 1.18,
      pellets: 1,
      range: 2.8,
      scope: false,
      melee: true,
      soundType: 'knife',
      desc: 'Velocidade maxima! Dir: golpe forte',
    },
  ];

  // Shared materials for procedural 3D weapon viewmodels
  const MATS = {
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.42, metalness: 0.78 }),
    gunMetal: new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.38, metalness: 0.82 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.22, metalness: 0.92 }),
    polymer: new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.75, metalness: 0.15 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8f562b, roughness: 0.72, metalness: 0.05 }),
    olive: new THREE.MeshStandardMaterial({ color: 0x4b5d3f, roughness: 0.65, metalness: 0.18 }),
    accent: new THREE.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.4, metalness: 0.6 }),
    crimsonBlade: new THREE.MeshStandardMaterial({ color: 0xb82432, roughness: 0.2, metalness: 0.88 }),
    lens: new THREE.MeshStandardMaterial({ color: 0x1e6091, roughness: 0.1, metalness: 0.9, emissive: 0x0a2540 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x2b313a, roughness: 0.85, metalness: 0.05 }),
    sleeve: new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.9, metalness: 0.02 }),
    muzzle: new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.92 }),
  };

  function part(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    return m;
  }

  function addHands(group, isPistol, isKnife) {
    if (isKnife) {
      // Right tactical forearm & glove gripping karambit
      group.add(part(new THREE.BoxGeometry(0.085, 0.085, 0.28), MATS.sleeve, 0.04, -0.10, 0.20, 0.2, -0.15, 0));
      group.add(part(new THREE.BoxGeometry(0.075, 0.075, 0.10), MATS.glove, 0.01, -0.04, 0.04, 0.1, -0.1, 0));
      return;
    }
    // Right trigger hand + forearm
    group.add(part(new THREE.BoxGeometry(0.08, 0.08, 0.24), MATS.sleeve, 0.03, -0.13, 0.23, 0.18, -0.12, 0));
    group.add(part(new THREE.BoxGeometry(0.068, 0.075, 0.09), MATS.glove, 0.0, -0.09, 0.09, 0.2, 0, 0));
    if (!isPistol) {
      // Left support hand holding foregrip/handguard
      group.add(part(new THREE.BoxGeometry(0.075, 0.075, 0.26), MATS.sleeve, -0.14, -0.12, -0.02, 0.12, 0.55, 0.15));
      group.add(part(new THREE.BoxGeometry(0.07, 0.068, 0.095), MATS.glove, -0.02, -0.055, -0.18, 0, 0.25, 0));
    }
  }

  function addMuzzleFlashMesh(group, x, y, z, scale = 1) {
    const flash = new THREE.Group();
    flash.position.set(x, y, z);
    const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.065 * scale, 0), MATS.muzzle);
    s1.scale.set(1.2, 1.2, 2.2);
    const s2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18 * scale, 0.18 * scale),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    flash.add(s1, s2);
    flash.visible = false;
    group.add(flash);
    group.userData.muzzleFlash = flash;
  }

  // Build detailed procedural 3D first-person model for each weapon
  window.CS3D.buildWeaponModel = function (weaponId) {
    const g = new THREE.Group();

    switch (weaponId) {
      case 'ak47': {
        // Receiver
        g.add(part(new THREE.BoxGeometry(0.058, 0.075, 0.34), MATS.darkMetal, 0, 0, -0.04));
        // Dust cover top
        g.add(part(new THREE.BoxGeometry(0.048, 0.025, 0.26), MATS.gunMetal, 0, 0.042, -0.02));
        // Wooden handguard
        g.add(part(new THREE.BoxGeometry(0.052, 0.062, 0.22), MATS.wood, 0, -0.002, -0.29));
        // Wooden stock
        g.add(part(new THREE.BoxGeometry(0.048, 0.08, 0.22), MATS.wood, 0, -0.02, 0.22, -0.12, 0, 0));
        // Pistol grip
        g.add(part(new THREE.BoxGeometry(0.04, 0.11, 0.048), MATS.wood, 0, -0.08, 0.07, 0.28, 0, 0));
        // Barrel & gas tube
        g.add(part(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 10), MATS.darkMetal, 0, 0.012, -0.52, Math.PI / 2));
        g.add(part(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 8), MATS.gunMetal, 0, 0.036, -0.44, Math.PI / 2));
        // Front sight
        g.add(part(new THREE.BoxGeometry(0.014, 0.045, 0.02), MATS.darkMetal, 0, 0.035, -0.63));
        // Curved banana magazine (two angled blocks)
        g.add(part(new THREE.BoxGeometry(0.038, 0.11, 0.062), MATS.wood, 0, -0.09, -0.13, -0.22, 0, 0));
        g.add(part(new THREE.BoxGeometry(0.036, 0.10, 0.058), MATS.wood, 0, -0.18, -0.165, -0.46, 0, 0));
        addHands(g, false, false);
        addMuzzleFlashMesh(g, 0, 0.012, -0.71, 1.15);
        g.position.set(0.24, -0.21, -0.34);
        break;
      }

      case 'm4a1s': {
        // Upper & lower receiver
        g.add(part(new THREE.BoxGeometry(0.056, 0.078, 0.32), MATS.polymer, 0, 0, -0.03));
        // Tactical rail + Holo/red dot sight
        g.add(part(new THREE.BoxGeometry(0.032, 0.018, 0.44), MATS.gunMetal, 0, 0.046, -0.14));
        g.add(part(new THREE.BoxGeometry(0.042, 0.042, 0.085), MATS.darkMetal, 0, 0.072, -0.04));
        g.add(part(new THREE.BoxGeometry(0.026, 0.026, 0.01), MATS.lens, 0, 0.072, -0.082));
        // Handguard
        g.add(part(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 12), MATS.polymer, 0, 0.01, -0.30, Math.PI / 2));
        // Long Silencer / Suppressor
        g.add(part(new THREE.CylinderGeometry(0.022, 0.022, 0.30, 14), MATS.darkMetal, 0, 0.012, -0.58, Math.PI / 2));
        // Straight Mag
        g.add(part(new THREE.BoxGeometry(0.034, 0.15, 0.055), MATS.gunMetal, 0, -0.105, -0.11, -0.1, 0, 0));
        // Stock & Grip
        g.add(part(new THREE.BoxGeometry(0.044, 0.09, 0.22), MATS.polymer, 0, -0.01, 0.21));
        g.add(part(new THREE.BoxGeometry(0.038, 0.105, 0.046), MATS.polymer, 0, -0.08, 0.07, 0.26, 0, 0));
        addHands(g, false, false);
        addMuzzleFlashMesh(g, 0, 0.012, -0.75, 0.45);
        g.position.set(0.23, -0.21, -0.32);
        break;
      }

      case 'awp': {
        // Olive tactical sniper chassis
        g.add(part(new THREE.BoxGeometry(0.062, 0.082, 0.56), MATS.olive, 0, -0.01, -0.10));
        g.add(part(new THREE.BoxGeometry(0.052, 0.10, 0.24), MATS.olive, 0, -0.025, 0.26));
        // Heavy long barrel + muzzle brake
        g.add(part(new THREE.CylinderGeometry(0.015, 0.018, 0.56, 12), MATS.darkMetal, 0, 0.022, -0.62, Math.PI / 2));
        g.add(part(new THREE.BoxGeometry(0.032, 0.028, 0.07), MATS.gunMetal, 0, 0.022, -0.90));
        // Bolt handle
        g.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8), MATS.chrome, 0.045, 0.018, 0.03, 0, 0, Math.PI / 2));
        // Scope rings + huge sniper scope
        g.add(part(new THREE.BoxGeometry(0.022, 0.035, 0.022), MATS.darkMetal, 0, 0.052, -0.02));
        g.add(part(new THREE.BoxGeometry(0.022, 0.035, 0.022), MATS.darkMetal, 0, 0.052, -0.18));
        g.add(part(new THREE.CylinderGeometry(0.026, 0.022, 0.34, 14), MATS.polymer, 0, 0.088, -0.12, Math.PI / 2));
        g.add(part(new THREE.CylinderGeometry(0.034, 0.026, 0.08, 14), MATS.darkMetal, 0, 0.088, -0.31, Math.PI / 2));
        g.add(part(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), MATS.lens, 0, 0.088, 0.052, Math.PI / 2));
        // Box mag
        g.add(part(new THREE.BoxGeometry(0.04, 0.08, 0.075), MATS.darkMetal, 0, -0.08, -0.08));
        addHands(g, false, false);
        addMuzzleFlashMesh(g, 0, 0.022, -0.96, 1.5);
        g.position.set(0.24, -0.22, -0.30);
        break;
      }

      case 'p90': {
        // Futuristic compact bullpup body
        g.add(part(new THREE.BoxGeometry(0.064, 0.11, 0.42), MATS.polymer, 0, -0.01, -0.05));
        // Top translucent/amber horizontal magazine
        g.add(part(new THREE.BoxGeometry(0.046, 0.032, 0.32), MATS.accent, 0, 0.052, -0.08));
        // Raised sight bridge
        g.add(part(new THREE.BoxGeometry(0.038, 0.055, 0.11), MATS.darkMetal, 0, 0.082, -0.19));
        // Short barrel tip
        g.add(part(new THREE.CylinderGeometry(0.014, 0.014, 0.10, 10), MATS.gunMetal, 0, 0.012, -0.29, Math.PI / 2));
        // Front ergonomic loop
        g.add(part(new THREE.BoxGeometry(0.048, 0.09, 0.04), MATS.polymer, 0, -0.06, -0.22));
        addHands(g, false, false);
        addMuzzleFlashMesh(g, 0, 0.012, -0.37, 0.85);
        g.position.set(0.22, -0.21, -0.34);
        break;
      }

      case 'xm1014': {
        // Shotgun receiver
        g.add(part(new THREE.BoxGeometry(0.064, 0.082, 0.32), MATS.gunMetal, 0, 0, -0.02));
        // Heavy barrel + underbarrel tube magazine
        g.add(part(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 12), MATS.darkMetal, 0, 0.022, -0.40, Math.PI / 2));
        g.add(part(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 12), MATS.gunMetal, 0, -0.016, -0.37, Math.PI / 2));
        // Ribbed tactical forend
        g.add(part(new THREE.BoxGeometry(0.058, 0.058, 0.22), MATS.polymer, 0, -0.018, -0.28));
        // Tactical stock & grip
        g.add(part(new THREE.BoxGeometry(0.05, 0.088, 0.24), MATS.polymer, 0, -0.018, 0.22, -0.08, 0, 0));
        g.add(part(new THREE.BoxGeometry(0.042, 0.10, 0.048), MATS.polymer, 0, -0.08, 0.07, 0.3, 0, 0));
        // Red shell holders on side
        for (let i = 0; i < 4; i++) {
          g.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8), MATS.crimsonBlade, -0.036, 0.005, -0.08 + i * 0.024));
        }
        addHands(g, false, false);
        addMuzzleFlashMesh(g, 0, 0.022, -0.68, 1.45);
        g.position.set(0.24, -0.21, -0.32);
        break;
      }

      case 'deagle': {
        // Massive chrome Desert Eagle slide & barrel
        g.add(part(new THREE.BoxGeometry(0.048, 0.056, 0.28), MATS.chrome, 0, 0.022, -0.08));
        g.add(part(new THREE.BoxGeometry(0.042, 0.024, 0.25), MATS.gunMetal, 0, -0.012, -0.06));
        // Heavy dark rubber grip
        g.add(part(new THREE.BoxGeometry(0.044, 0.125, 0.064), MATS.polymer, 0, -0.075, 0.03, 0.26, 0, 0));
        // Front sight
        g.add(part(new THREE.BoxGeometry(0.012, 0.018, 0.022), MATS.darkMetal, 0, 0.055, -0.19));
        addHands(g, true, false);
        addMuzzleFlashMesh(g, 0, 0.024, -0.25, 1.15);
        g.position.set(0.21, -0.20, -0.36);
        break;
      }

      case 'glock': {
        // Compact matte slide
        g.add(part(new THREE.BoxGeometry(0.038, 0.042, 0.22), MATS.darkMetal, 0, 0.02, -0.05));
        // Polymer frame + grip
        g.add(part(new THREE.BoxGeometry(0.036, 0.022, 0.20), MATS.polymer, 0, -0.008, -0.04));
        g.add(part(new THREE.BoxGeometry(0.036, 0.11, 0.052), MATS.polymer, 0, -0.068, 0.03, 0.28, 0, 0));
        addHands(g, true, false);
        addMuzzleFlashMesh(g, 0, 0.022, -0.19, 0.72);
        g.position.set(0.20, -0.20, -0.36);
        break;
      }

      case 'knife': {
        // Karambit curved handle + finger ring + crimson curved blade
        const bladeGroup = new THREE.Group();
        // Finger ring
        bladeGroup.add(part(new THREE.TorusGeometry(0.024, 0.007, 8, 16), MATS.darkMetal, 0, -0.07, 0.04, 0, Math.PI / 2, 0));
        // Curved ergonomic grip
        bladeGroup.add(part(new THREE.BoxGeometry(0.022, 0.095, 0.034), MATS.polymer, 0, -0.015, 0.01, -0.22, 0, 0));
        // Curved claw blade (3 tapered segments)
        bladeGroup.add(part(new THREE.BoxGeometry(0.008, 0.085, 0.036), MATS.crimsonBlade, 0, 0.06, -0.02, -0.45, 0, 0));
        bladeGroup.add(part(new THREE.BoxGeometry(0.007, 0.085, 0.028), MATS.crimsonBlade, 0, 0.115, -0.075, -0.95, 0, 0));
        bladeGroup.add(part(new THREE.ConeGeometry(0.015, 0.065, 4), MATS.chrome, 0, 0.135, -0.135, -1.45, 0, 0));
        bladeGroup.rotation.set(0.2, -0.35, 0.25);
        g.add(bladeGroup);
        addHands(g, false, true);
        g.position.set(0.23, -0.22, -0.36);
        break;
      }
    }

    g.userData.basePos = g.position.clone();
    return g;
  };
})();
