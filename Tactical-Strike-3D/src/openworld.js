(function () {
  window.CS3D = window.CS3D || {};

  // Mapa Grande de Mundo Aberto (180m x 180m: -90 a +90 em X e Z)
  // Inclui estradas, 12 casas entráveis com portas reais, galpão industrial, praça, árvores e 60+ pontos de loot!
  window.CS3D.buildOpenWorldMap = function (scene, textures) {
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const colliders = [];
    const worldMeshes = [];
    const radarBoxes = [];
    const lootSpots = [];

    const matBrick = new THREE.MeshStandardMaterial({ map: textures.terracottaBrick, roughness: 0.92, metalness: 0.03 });
    const matYellow = new THREE.MeshStandardMaterial({ map: textures.favelaYellow, roughness: 0.88, metalness: 0.03 });
    const matBlue = new THREE.MeshStandardMaterial({ map: textures.favelaBlue, roughness: 0.88, metalness: 0.03 });
    const matCoral = new THREE.MeshStandardMaterial({ map: textures.favelaCoral, roughness: 0.88, metalness: 0.03 });
    const matGreen = new THREE.MeshStandardMaterial({ map: textures.favelaGreen, roughness: 0.88, metalness: 0.03 });
    const matCream = new THREE.MeshStandardMaterial({ map: textures.favelaCream, roughness: 0.9, metalness: 0.03 });
    const matConcrete = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.86, metalness: 0.05 });
    const matRoof = new THREE.MeshStandardMaterial({ map: textures.zincRoof, roughness: 0.58, metalness: 0.42 });
    const matTank = new THREE.MeshStandardMaterial({ map: textures.waterTankBlue, roughness: 0.42, metalness: 0.14 });
    const matGraffiti = new THREE.MeshStandardMaterial({ map: textures.graffitiWall, roughness: 0.88, metalness: 0.03 });
    const matCrate = new THREE.MeshStandardMaterial({ map: textures.woodCrate, roughness: 0.86, metalness: 0.04 });
    const matGate = new THREE.MeshStandardMaterial({ map: textures.metalGate, roughness: 0.56, metalness: 0.46 });
    const matRoad = new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.92, metalness: 0.04 });
    const matGrass = new THREE.MeshStandardMaterial({ color: 0x5c6f46, roughness: 0.96, metalness: 0.02 });
    const matTrunk = new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.95 });
    const matLeaves = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.9 });
    const matBarrel = new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.45, metalness: 0.25 });

    // Chão amplo (196 x 196)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(196, 196),
      new THREE.MeshStandardMaterial({ map: textures.favelaGround, roughness: 0.94, metalness: 0.04 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isWorld = true;
    rootGroup.add(ground);
    worldMeshes.push(ground);

    // Zonas de grama natural nos cantos do mundo aberto
    [[-64, -64], [64, -64], [-64, 64], [64, 64]].forEach(([gx, gz]) => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), matGrass);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(gx, 0.02, gz);
      patch.receiveShadow = true;
      rootGroup.add(patch);
    });

    // Avenidas principais cruzando o mapa (Norte-Sul e Leste-Oeste)
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(11, 178), matRoad);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(0, 0.03, 0);
    roadNS.receiveShadow = true;
    rootGroup.add(roadNS);

    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(178, 11), matRoad);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.set(0, 0.035, 0);
    roadEW.receiveShadow = true;
    rootGroup.add(roadEW);

    function addBox(x, y, z, w, h, d, material, opts = {}) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y + h / 2, z);
      mesh.castShadow = opts.castShadow !== false;
      mesh.receiveShadow = true;
      mesh.userData.isWorld = true;
      rootGroup.add(mesh);
      worldMeshes.push(mesh);

      if (opts.solid !== false) {
        colliders.push({
          minX: x - w / 2,
          maxX: x + w / 2,
          minY: y,
          maxY: y + h,
          minZ: z - d / 2,
          maxZ: z + d / 2,
        });
      }

      if (opts.radar !== false) {
        radarBoxes.push({
          x: x - w / 2,
          z: z - d / 2,
          w,
          d,
          color: opts.radarColor || '#9a6044',
        });
      }
      return mesh;
    }

    function addWaterTank(x, y, z) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.58, 1.15, 10), matTank);
      tank.position.set(x, y + 0.58, z);
      rootGroup.add(tank);
    }

    function addTree(x, z) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.2, 7), matTrunk);
      trunk.position.set(x, 1.6, z);
      trunk.castShadow = true;
      trunk.userData.isWorld = true;
      rootGroup.add(trunk);
      worldMeshes.push(trunk);
      colliders.push({ minX: x - 0.45, maxX: x + 0.45, minY: 0, maxY: 3.2, minZ: z - 0.45, maxZ: z + 0.45 });

      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), matLeaves);
      crown.position.set(x, 4.3, z);
      crown.castShadow = true;
      rootGroup.add(crown);
    }

    function addBarrel(x, z) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.0, 10), matBarrel);
      b.position.set(x, 0.5, z);
      b.castShadow = true;
      b.userData.isWorld = true;
      rootGroup.add(b);
      worldMeshes.push(b);
      colliders.push({ minX: x - 0.4, maxX: x + 0.4, minY: 0, maxY: 1.0, minZ: z - 0.4, maxZ: z + 0.4 });
    }

    // === CASA REAL ENTRÁVEL (4 paredes com portas largas, piso interno, teto e loots lá dentro!) ===
    function addEnterableHouse(cx, cz, w, d, h, wallMat, radarColor, doorSides = ['south']) {
      const t = 0.45; // espessura da parede
      const doorW = 2.6;

      // Piso interno de concreto
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w - t, d - t), matConcrete);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(cx, 0.04, cz);
      floor.receiveShadow = true;
      rootGroup.add(floor);

      // Parede Norte (z = cz - d/2)
      if (doorSides.includes('north')) {
        const segW = (w - doorW) / 2;
        addBox(cx - (doorW / 2 + segW / 2), 0, cz - d / 2, segW, h, t, wallMat, { radarColor });
        addBox(cx + (doorW / 2 + segW / 2), 0, cz - d / 2, segW, h, t, wallMat, { radarColor });
        addBox(cx, h - 0.9, cz - d / 2, doorW, 0.9, t, wallMat, { solid: false, radar: false });
      } else {
        addBox(cx, 0, cz - d / 2, w, h, t, wallMat, { radarColor });
      }

      // Parede Sul (z = cz + d/2)
      if (doorSides.includes('south')) {
        const segW = (w - doorW) / 2;
        addBox(cx - (doorW / 2 + segW / 2), 0, cz + d / 2, segW, h, t, wallMat, { radarColor });
        addBox(cx + (doorW / 2 + segW / 2), 0, cz + d / 2, segW, h, t, wallMat, { radarColor });
        addBox(cx, h - 0.9, cz + d / 2, doorW, 0.9, t, wallMat, { solid: false, radar: false });
      } else {
        addBox(cx, 0, cz + d / 2, w, h, t, wallMat, { radarColor });
      }

      // Parede Oeste (x = cx - w/2)
      if (doorSides.includes('west')) {
        const segD = (d - doorW) / 2;
        addBox(cx - w / 2, 0, cz - (doorW / 2 + segD / 2), t, h, segD, wallMat, { radarColor });
        addBox(cx - w / 2, 0, cz + (doorW / 2 + segD / 2), t, h, segD, wallMat, { radarColor });
        addBox(cx - w / 2, h - 0.9, cz, t, 0.9, doorW, wallMat, { solid: false, radar: false });
      } else {
        addBox(cx - w / 2, 0, cz, t, h, d, wallMat, { radarColor });
      }

      // Parede Leste (x = cx + w/2)
      if (doorSides.includes('east')) {
        const segD = (d - doorW) / 2;
        addBox(cx + w / 2, 0, cz - (doorW / 2 + segD / 2), t, h, segD, wallMat, { radarColor });
        addBox(cx + w / 2, 0, cz + (doorW / 2 + segD / 2), t, h, segD, wallMat, { radarColor });
        addBox(cx + w / 2, h - 0.9, cz, t, 0.9, doorW, wallMat, { solid: false, radar: false });
      } else {
        addBox(cx + w / 2, 0, cz, t, h, d, wallMat, { radarColor });
      }

      // Laje / Telhado
      addBox(cx, h, cz, w + 0.5, 0.28, d + 0.5, matRoof, { radar: false, castShadow: false });
      if (Math.random() < 0.7) {
        addWaterTank(cx + (Math.random() - 0.5) * (w * 0.4), h + 0.28, cz + (Math.random() - 0.5) * (d * 0.4));
      }

      // 2 pontos de loot garantidos DENTRO de cada casa!
      lootSpots.push({ x: cx - w * 0.22, y: 0, z: cz - d * 0.18, indoor: true });
      lootSpots.push({ x: cx + w * 0.22, y: 0, z: cz + d * 0.18, indoor: true });
    }

    // === MURALHA PERIMETRAL DO MUNDO ABERTO (180 x 180: -90..90) ===
    const H_PERIM = 7.5;
    addBox(0, 0, -90.5, 182, H_PERIM, 1.2, matBrick, { radarColor: '#5e3b2a' });
    addBox(0, 0, 90.5, 182, H_PERIM, 1.2, matBrick, { radarColor: '#5e3b2a' });
    addBox(-90.5, 0, 0, 1.2, H_PERIM, 180, matBrick, { radarColor: '#5e3b2a' });
    addBox(90.5, 0, 0, 1.2, H_PERIM, 180, matBrick, { radarColor: '#5e3b2a' });

    // === 12 CASAS ENTRÁVEIS ESPALHADAS PELOS 4 QUADRANTES ===
    // Quadrante Noroeste (Vila Alta)
    addEnterableHouse(-26, -24, 10, 9, 3.6, matYellow, '#c9993c', ['south', 'east']);
    addEnterableHouse(-52, -26, 11, 10, 3.8, matBrick, '#a85a3a', ['south', 'east']);
    addEnterableHouse(-30, -56, 10, 10, 3.6, matBlue, '#487ea3', ['south', 'west']);
    addEnterableHouse(-62, -58, 12, 10, 3.8, matCoral, '#bf654d', ['east', 'south']);

    // Quadrante Nordeste (Bairro das Lajes)
    addEnterableHouse(26, -24, 10, 9, 3.6, matCoral, '#bf654d', ['south', 'west']);
    addEnterableHouse(54, -28, 11, 10, 3.8, matGreen, '#4f8c69', ['south', 'west']);
    addEnterableHouse(32, -58, 10, 9, 3.6, matBrick, '#a85a3a', ['south', 'east']);

    // Quadrante Sudoeste (Comunidade & Becos)
    addEnterableHouse(-26, 26, 10, 9, 3.6, matGreen, '#4f8c69', ['north', 'east']);
    addEnterableHouse(-56, 30, 11, 10, 3.8, matCream, '#9d9584', ['north', 'east']);
    addEnterableHouse(-32, 60, 10, 10, 3.6, matYellow, '#c9993c', ['north', 'west']);

    // Quadrante Sudeste (Galpão Industrial + Casas)
    addEnterableHouse(28, 28, 11, 10, 3.6, matBlue, '#487ea3', ['north', 'west']);
    // Grande Galpão Industrial Entrável (rico em armas raras!)
    addEnterableHouse(58, 52, 18, 14, 4.6, matGate, '#465869', ['north', 'west', 'south']);
    lootSpots.push({ x: 58, y: 0, z: 52, indoor: true, highTier: true });
    lootSpots.push({ x: 53, y: 0, z: 52, indoor: true, highTier: true });
    lootSpots.push({ x: 63, y: 0, z: 52, indoor: true, highTier: true });

    // === PRAÇA CENTRAL (X=0, Z=0 — PONTO QUENTE COM LOOT RARO!) ===
    addBox(0, 0, 0, 8, 0.45, 8, matConcrete, { radarColor: '#7a828a' });
    addBox(-5.5, 0, -5.5, 2.4, 1.45, 1.0, matBrick, { radarColor: '#b55d3d' });
    addBox(5.5, 0, 5.5, 2.4, 1.45, 1.0, matBrick, { radarColor: '#b55d3d' });
    addBox(-5.5, 0, 5.5, 1.0, 1.45, 2.4, matBrick, { radarColor: '#b55d3d' });
    addBox(5.5, 0, -5.5, 1.0, 1.45, 2.4, matBrick, { radarColor: '#b55d3d' });
    lootSpots.push({ x: 0, y: 0.45, z: 0, indoor: false, highTier: true });
    lootSpots.push({ x: -2.2, y: 0.45, z: 2.2, indoor: false });
    lootSpots.push({ x: 2.2, y: 0.45, z: -2.2, indoor: false });

    // === COBERTURAS DE RUA, BARRICADAS, CAIXAS E MUROS DE GRAFITE ===
    const coverProps = [
      [0, -24, 4.2, 1.5, 1.2, matConcrete],
      [0, 24, 4.2, 1.5, 1.2, matConcrete],
      [-24, 0, 1.2, 1.5, 4.2, matConcrete],
      [24, 0, 1.2, 1.5, 4.2, matConcrete],
      [0, -56, 4.8, 1.6, 1.2, matGate],
      [0, 56, 4.8, 1.6, 1.2, matGate],
      [-56, 0, 1.2, 1.6, 4.8, matGate],
      [56, 0, 1.2, 1.6, 4.8, matGate],
      [-16, -40, 2.6, 1.6, 2.6, matCrate],
      [16, -40, 2.6, 1.6, 2.6, matCrate],
      [-16, 40, 2.6, 1.6, 2.6, matCrate],
      [16, 40, 2.6, 1.6, 2.6, matCrate],
      [-42, -14, 5.0, 2.6, 1.2, matGraffiti],
      [42, -14, 5.0, 2.6, 1.2, matGraffiti],
      [-42, 14, 5.0, 2.6, 1.2, matGraffiti],
      [42, 14, 5.0, 2.6, 1.2, matGraffiti],
      [68, -54, 4.0, 2.2, 2.4, matCrate],
      [-68, 54, 4.0, 2.2, 2.4, matCrate],
      [40, 68, 3.0, 1.8, 3.0, matCrate],
      [-44, -72, 3.4, 1.8, 2.4, matCrate],
    ];
    coverProps.forEach(([x, z, w, h, d, mat]) => {
      addBox(x, 0, z, w, h, d, mat, { radarColor: '#7a756c' });
    });

    // Tambores & Árvores espalhadas pelo mapa
    [
      [-9, -15], [9, 15], [14, -9], [-14, 9],
      [-40, -40], [40, -40], [-40, 40], [40, 40],
      [68, 12], [-68, -12], [12, 68], [-12, -68],
    ].forEach(([bx, bz]) => addBarrel(bx, bz));

    [
      [-76, -74], [-78, -42], [-46, -76], [76, -72], [74, -44], [52, -76],
      [-76, 74], [-78, 44], [-52, 76], [76, 74], [80, 22], [20, 78],
      [-18, -74], [18, -74], [-74, 14], [74, -14],
    ].forEach(([tx, tz]) => addTree(tx, tz));

    // Pontos de loot externos (ruas, becos, praças e barricadas)
    const outdoorLootCoords = [
      [0, -14], [0, 14], [-14, 0], [14, 0],
      [0, -38], [0, 38], [-38, 0], [38, 0],
      [0, -72], [0, 72], [-72, 0], [72, 0],
      [-16, -34], [16, -34], [-16, 34], [16, 34],
      [-42, -38], [42, -38], [-42, 42], [42, 42],
      [-68, -28], [68, -28], [-68, 28], [68, 28],
      [-14, -64], [14, -64], [-14, 64], [14, 64],
      [-72, -70], [72, -70], [-72, 70], [74, 68],
      [44, 24], [-44, -24], [44, -20], [-44, 20],
    ];
    outdoorLootCoords.forEach(([x, z], idx) => {
      lootSpots.push({ x, y: 0, z, indoor: false, highTier: idx % 7 === 0 });
    });

    // Spawns seguros para o jogador e para os 20 NPCs espalhados pelo mapa inteiro
    const ctSpawns = [
      new THREE.Vector3(0, 0, -80),
      new THREE.Vector3(-80, 0, 0),
      new THREE.Vector3(0, 0, 80),
      new THREE.Vector3(80, 0, 0),
    ];

    const tSpawns = [
      new THREE.Vector3(-74, 0, -72),
      new THREE.Vector3(-42, 0, -72),
      new THREE.Vector3(-12, 0, -68),
      new THREE.Vector3(18, 0, -74),
      new THREE.Vector3(54, 0, -72),
      new THREE.Vector3(76, 0, -64),
      new THREE.Vector3(76, 0, -24),
      new THREE.Vector3(76, 0, 12),
      new THREE.Vector3(74, 0, 44),
      new THREE.Vector3(74, 0, 74),
      new THREE.Vector3(38, 0, 74),
      new THREE.Vector3(10, 0, 72),
      new THREE.Vector3(-18, 0, 74),
      new THREE.Vector3(-48, 0, 74),
      new THREE.Vector3(-76, 0, 68),
      new THREE.Vector3(-76, 0, 36),
      new THREE.Vector3(-76, 0, -14),
      new THREE.Vector3(-74, 0, -44),
      new THREE.Vector3(-40, 0, -10),
      new THREE.Vector3(40, 0, 10),
      new THREE.Vector3(-14, 0, -14),
      new THREE.Vector3(14, 0, 14),
    ];

    // Waypoints abrangendo estradas, praça central e portas/interiores de casas
    const waypoints = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -16), new THREE.Vector3(0, 0, 16),
      new THREE.Vector3(-16, 0, 0), new THREE.Vector3(16, 0, 0),
      new THREE.Vector3(0, 0, -44), new THREE.Vector3(0, 0, 44),
      new THREE.Vector3(-44, 0, 0), new THREE.Vector3(44, 0, 0),
      new THREE.Vector3(0, 0, -74), new THREE.Vector3(0, 0, 74),
      new THREE.Vector3(-74, 0, 0), new THREE.Vector3(74, 0, 0),
      // Interiores & arredores das casas
      new THREE.Vector3(-26, 0, -24), new THREE.Vector3(-52, 0, -26),
      new THREE.Vector3(-30, 0, -56), new THREE.Vector3(-62, 0, -58),
      new THREE.Vector3(26, 0, -24), new THREE.Vector3(54, 0, -28),
      new THREE.Vector3(32, 0, -58),
      new THREE.Vector3(-26, 0, 26), new THREE.Vector3(-56, 0, 30),
      new THREE.Vector3(-32, 0, 60),
      new THREE.Vector3(28, 0, 28), new THREE.Vector3(58, 0, 52),
      // Cruzamentos nos 4 quadrantes
      new THREE.Vector3(-40, 0, -42), new THREE.Vector3(40, 0, -42),
      new THREE.Vector3(-40, 0, 42), new THREE.Vector3(40, 0, 42),
      new THREE.Vector3(-68, 0, -40), new THREE.Vector3(68, 0, -40),
      new THREE.Vector3(-68, 0, 40), new THREE.Vector3(68, 0, 40),
    ];

    return {
      mapName: 'OPEN_WORLD',
      isOpenWorld: true,
      rootGroup,
      colliders,
      worldMeshes,
      radarBoxes,
      lootSpots,
      ctSpawns,
      tSpawns,
      waypoints,
      size: 180,
    };
  };
})();
