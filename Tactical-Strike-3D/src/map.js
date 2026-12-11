(function () {
  window.CS3D = window.CS3D || {};

  // Mapa Tático Realista Estilo Favela com 2º ANDAR ACESSÍVEL (DE_FAVELA)
  // 64m x 64m (-32 a +32 em X e Z) + Lajes e Passarela no 2º Andar (y = 3.2m)
  window.CS3D.buildMap = function (scene, textures) {
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const colliders = [];
    const worldMeshes = [];
    const radarBoxes = [];

    const matBrick = new THREE.MeshStandardMaterial({ map: textures.terracottaBrick, roughness: 0.92, metalness: 0.03 });
    const matYellow = new THREE.MeshStandardMaterial({ map: textures.favelaYellow, roughness: 0.88, metalness: 0.03 });
    const matBlueHouse = new THREE.MeshStandardMaterial({ map: textures.favelaBlue, roughness: 0.88, metalness: 0.03 });
    const matCoral = new THREE.MeshStandardMaterial({ map: textures.favelaCoral, roughness: 0.88, metalness: 0.03 });
    const matGreen = new THREE.MeshStandardMaterial({ map: textures.favelaGreen, roughness: 0.88, metalness: 0.03 });
    const matCream = new THREE.MeshStandardMaterial({ map: textures.favelaCream, roughness: 0.9, metalness: 0.03 });
    const matConcrete = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.86, metalness: 0.05 });
    const matRoof = new THREE.MeshStandardMaterial({ map: textures.zincRoof, roughness: 0.58, metalness: 0.42 });
    const matTank = new THREE.MeshStandardMaterial({ map: textures.waterTankBlue, roughness: 0.42, metalness: 0.14 });
    const matGraffiti = new THREE.MeshStandardMaterial({ map: textures.graffitiWall, roughness: 0.88, metalness: 0.03 });
    const matCrate = new THREE.MeshStandardMaterial({ map: textures.woodCrate, roughness: 0.86, metalness: 0.04 });
    const matGate = new THREE.MeshStandardMaterial({ map: textures.metalGate, roughness: 0.56, metalness: 0.46 });
    const matDoor = new THREE.MeshStandardMaterial({ map: textures.woodDoor, roughness: 0.82, metalness: 0.08 });
    const matPole = new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.8, metalness: 0.35 });
    const matRebar = new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.65, metalness: 0.7 });
    const matAcUnit = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.65, metalness: 0.25 });
    const matBarrel = new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.45, metalness: 0.25 });
    const matLampGlow = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });
    const matWire = new THREE.MeshBasicMaterial({ color: 0x15171b });

    // === SKY DOME REALISTA (FIM DE TARDE TROPICAL) ===
    const skyGeo = new THREE.SphereGeometry(145, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: textures.skyDome, side: THREE.BackSide, fog: false });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // Disco solar quente no horizonte
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff1c4, fog: false })
    );
    sunDisc.position.set(62, 42, 46);
    scene.add(sunDisc);

    // === CHÃO URBANO / CALÇAMENTO ===
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 82),
      new THREE.MeshStandardMaterial({ map: textures.favelaGround, roughness: 0.94, metalness: 0.04 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isWorld = true;
    rootGroup.add(ground);
    worldMeshes.push(ground);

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
          color: opts.radarColor || '#a85a3a',
          upper: y >= 2.5,
        });
      }
      return mesh;
    }

    // Helper: Escada suave subível sem pular (degraus de 0.40m, STEP_HEIGHT = 0.62)
    function addStaircase(startX, startZ, startY, width, length, totalHeight, axis, dir) {
      const steps = Math.max(2, Math.ceil(totalHeight / 0.40));
      const stepH = totalHeight / steps;
      const stepLen = length / steps;

      for (let i = 0; i < steps; i++) {
        const curH = stepH * (i + 1);
        const offset = stepLen * (i + 0.5) * dir;
        if (axis === 'z') {
          addBox(startX, startY, startZ + offset, width, curH, stepLen + 0.06, matConcrete, {
            radarColor: '#98a6b8',
          });
        } else {
          addBox(startX + offset, startY, startZ, stepLen + 0.06, curH, width, matConcrete, {
            radarColor: '#98a6b8',
          });
        }
      }
    }

    // Detalhes realistas de favela (vergalhões, caixa d'água, barril, ar-condicionado, porta, poste)
    function addRebarCluster(x, y, z) {
      for (let i = 0; i < 4; i++) {
        const rx = (i % 2 === 0 ? -0.09 : 0.09);
        const rz = (i < 2 ? -0.09 : 0.09);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 5), matRebar);
        rod.position.set(x + rx, y + 0.31, z + rz);
        rod.rotation.z = (Math.random() - 0.5) * 0.14;
        rootGroup.add(rod);
      }
    }

    function addWaterTank(x, y, z) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.58, 1.15, 14), matTank);
      tank.position.set(x, y + 0.58, z);
      tank.castShadow = true;
      tank.receiveShadow = true;
      rootGroup.add(tank);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 14), matTank);
      lid.position.set(x, y + 1.18, z);
      rootGroup.add(lid);
    }

    function addBarrel(x, y, z) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.96, 12), matBarrel);
      barrel.position.set(x, y + 0.48, z);
      barrel.castShadow = true;
      barrel.receiveShadow = true;
      barrel.userData.isWorld = true;
      rootGroup.add(barrel);
      worldMeshes.push(barrel);
      colliders.push({ minX: x - 0.38, maxX: x + 0.38, minY: y, maxY: y + 0.96, minZ: z - 0.38, maxZ: z + 0.38 });
    }

    function addAcUnit(x, y, z) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.34), matAcUnit);
      ac.position.set(x, y, z);
      ac.castShadow = true;
      rootGroup.add(ac);
    }

    function addDoorProp(x, y, z, rotY = 0) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), matDoor);
      door.position.set(x, y + 1.05, z);
      door.rotation.y = rotY;
      rootGroup.add(door);
    }

    function addCable(x1, y1, z1, x2, y2, z2) {
      const p1 = new THREE.Vector3(x1, y1, z1);
      const p2 = new THREE.Vector3(x2, y2, z2);
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y -= 0.42;
      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 4, false), matWire);
      rootGroup.add(wire);
    }

    function addStreetLamp(x, z) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 6.8, 8), matPole);
      pole.position.set(x, 3.4, z);
      pole.castShadow = true;
      rootGroup.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.11), matPole);
      arm.position.set(x, 6.4, z);
      rootGroup.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.22), matLampGlow);
      bulb.position.set(x + (x < 0 ? 0.55 : -0.55), 6.32, z);
      rootGroup.add(bulb);
    }

    function addFavelaHouse(x, z, w, d, h1, h2, matBottom, matTop, opts = {}) {
      addBox(x, 0, z, w, h1, d, matBottom, { radarColor: opts.radarColor || '#b55d3d' });
      if (h2 > 0) {
        addBox(x, h1, z, w + 0.26, h2, d + 0.26, matTop, { solid: false, radar: false });
        addBox(x, h1 + h2, z, w + 0.55, 0.24, d + 0.55, matRoof, { solid: false, radar: false });
        if (opts.waterTank) addWaterTank(x + (opts.tankOffsetX || 0), h1 + h2 + 0.24, z + (opts.tankOffsetZ || 0));
      } else {
        addBox(x, h1, z, w + 0.3, 0.22, d + 0.3, matRoof, { solid: false, radar: false });
      }
    }

    // === PERÍMETRO DO MORRO (64 x 64) ===
    const H_PERIM = 7.6;
    addBox(0, 0, -32.5, 66, H_PERIM, 1, matBrick, { radarColor: '#7a4530' });
    addBox(0, 0, 32.5, 66, H_PERIM, 1, matBrick, { radarColor: '#7a4530' });
    addBox(-32.5, 0, 0, 1, H_PERIM, 64, matBrick, { radarColor: '#7a4530' });
    addBox(32.5, 0, 0, 1, H_PERIM, 64, matBrick, { radarColor: '#7a4530' });

    // === PANORAMA DE MORRO COM CASAS EMPILHADAS SUBINDO A ENCOSTA ===
    const hillsideMats = [matBrick, matYellow, matBlueHouse, matCoral, matGreen, matCream];
    const skylineHouses = [
      [-26, 0, 40, 11, 13, 9, 0], [-14, 0, 42, 12, 17, 10, 1], [-1, 0, 41, 13, 21, 10, 2],
      [13, 0, 42, 12, 16, 9, 3], [26, 0, 40, 11, 14, 9, 4],
      [-19, 0, 52, 14, 26, 10, 3], [0, 0, 54, 16, 30, 12, 0], [19, 0, 52, 14, 25, 10, 1],
      [-24, 0, -41, 12, 12, 9, 5], [-9, 0, -43, 14, 15, 10, 2], [9, 0, -42, 13, 14, 9, 0], [25, 0, -41, 12, 12, 9, 1],
      [41, 0, -24, 10, 15, 12, 3], [42, 0, -8, 11, 19, 13, 1], [41, 0, 10, 10, 17, 12, 0], [42, 0, 25, 11, 22, 12, 4],
      [-41, 0, -24, 10, 14, 12, 2], [-42, 0, -6, 11, 18, 13, 0], [-41, 0, 11, 10, 16, 12, 1], [-42, 0, 25, 11, 21, 12, 3],
    ];
    skylineHouses.forEach(([x, y, z, w, h, d, mIdx], idx) => {
      addBox(x, y, z, w, h, d, hillsideMats[mIdx % hillsideMats.length], { solid: false, radar: false, castShadow: false });
      addBox(x, y + h, z, w + 0.5, 0.28, d + 0.5, matRoof, { solid: false, radar: false, castShadow: false });
      if (idx % 3 === 0) addWaterTank(x, y + h + 0.28, z);
    });

    // =========================================================================
    // === 1º ANDAR (TÉRREO) + ESTRUTURA DO 2º ANDAR ACESSÍVEL (y = 3.2m) ===
    // =========================================================================
    const F2 = 3.2; // Altura exata do piso do 2º andar!
    const SLAB_H = 0.28;

    // --- TÉRREO DAS CASAS CENTRAIS (deixa passagens amplas de Mid -> A e Mid -> B!) ---
    // Bloco Térreo Oeste-Norte (x = -11.2, z = -14.5..-7.5)
    addBox(-11.2, 0, -11.0, 4.0, F2 - SLAB_H, 7.0, matBrick, { radarColor: '#487ea3' });
    addDoorProp(-9.18, 0, -11.0, Math.PI / 2);
    addAcUnit(-9.05, 2.35, -9.2);

    // Bloco Térreo Oeste-Sul (x = -11.2, z = 4.5..14.5)
    addBox(-11.2, 0, 9.5, 4.0, F2 - SLAB_H, 10.0, matYellow, { radarColor: '#c9993c' });
    addDoorProp(-9.18, 0, 9.5, Math.PI / 2);

    // Bloco Térreo Leste-Norte (x = +11.2, z = -14.5..-5.5)
    addBox(11.2, 0, -10.0, 4.0, F2 - SLAB_H, 9.0, matCoral, { radarColor: '#bf654d' });
    addDoorProp(9.18, 0, -10.0, -Math.PI / 2);
    addAcUnit(9.05, 2.35, -7.8);

    // Bloco Térreo Leste-Sul (x = +11.2, z = 4.0..12.0)
    addBox(11.2, 0, 8.0, 4.0, F2 - SLAB_H, 8.0, matGreen, { radarColor: '#4f8c69' });
    addDoorProp(9.18, 0, 8.0, -Math.PI / 2);

    // Pilares de concreto sustentando os vãos abertos do 2º andar (passagens Mid <-> A/B)
    [
      [-12.8, -5.0], [-9.6, -5.0], [-12.8, 2.0], [-9.6, 2.0],
      [9.6, -3.5], [12.8, -3.5], [9.6, 2.0], [12.8, 2.0],
    ].forEach(([px, pz]) => {
      addBox(px, 0, pz, 0.45, F2 - SLAB_H, 0.45, matConcrete, { radar: false });
    });

    // === LAJES DO 2º ANDAR (TOTALMENTE CAMINHÁVEIS, y = 3.2m) ===
    // 1) Laje 2º Andar Oeste (x = -13.4..-9.0, z = -14.5..14.5)
    addBox(-11.2, F2 - SLAB_H, 0.0, 4.4, SLAB_H, 29.0, matConcrete, { radarColor: '#6f7e91' });
    // Muretas táticas de tijolo no 2º Andar Oeste (com vãos para atirar sobre o Beco Central e Praça B!)
    addBox(-9.15, F2, -10.2, 0.35, 1.05, 7.6, matBrick, { radar: false });
    addBox(-9.15, F2, 9.6, 0.35, 1.05, 8.6, matBrick, { radar: false });
    addBox(-13.25, F2, -10.0, 0.35, 1.05, 7.5, matBrick, { radar: false });
    addBox(-13.25, F2, 8.5, 0.35, 1.05, 11.0, matBrick, { radar: false });
    // Pilares com vergalhões e cobertura no 2º Andar Oeste
    addBox(-10.3, F2, -12.2, 1.4, 1.15, 1.3, matCrate, { radar: false });
    addBox(-10.3, F2, 11.0, 1.4, 1.15, 1.3, matCrate, { radar: false });
    addBox(-9.2, F2, -14.1, 0.4, 2.1, 0.4, matConcrete, { radar: false });
    addRebarCluster(-9.2, F2 + 2.1, -14.1);
    addBox(-9.2, F2, 14.1, 0.4, 2.1, 0.4, matConcrete, { radar: false });
    addRebarCluster(-9.2, F2 + 2.1, 14.1);
    // Pequeno telhado de zinco sobre parte da laje Oeste (sombra realista)
    addBox(-11.2, F2 + 2.75, 9.5, 4.8, 0.2, 7.5, matRoof, { solid: false, radar: false });

    // 2) Laje 2º Andar Leste (x = 9.0..13.4, z = -14.5..12.0)
    addBox(11.2, F2 - SLAB_H, -1.25, 4.4, SLAB_H, 26.5, matConcrete, { radarColor: '#6f7e91' });
    // Muretas táticas de tijolo no 2º Andar Leste
    addBox(9.15, F2, -10.2, 0.35, 1.05, 7.6, matBrick, { radar: false });
    addBox(9.15, F2, 7.8, 0.35, 1.05, 7.6, matBrick, { radar: false });
    addBox(13.25, F2, -11.2, 0.35, 1.05, 5.6, matBrick, { radar: false });
    addBox(13.25, F2, 6.8, 0.35, 1.05, 9.2, matBrick, { radar: false });
    // Cobertura e pilares com vergalhões no 2º Andar Leste
    addBox(10.3, F2, -11.2, 1.4, 1.15, 1.3, matCrate, { radar: false });
    addBox(10.3, F2, 9.2, 1.4, 1.15, 1.3, matCrate, { radar: false });
    addBox(9.2, F2, -14.1, 0.4, 2.1, 0.4, matConcrete, { radar: false });
    addRebarCluster(9.2, F2 + 2.1, -14.1);
    addBox(9.2, F2, 11.6, 0.4, 2.1, 0.4, matConcrete, { radar: false });
    addRebarCluster(9.2, F2 + 2.1, 11.6);
    addBox(11.2, F2 + 2.75, -10.0, 4.8, 0.2, 7.2, matRoof, { solid: false, radar: false });

    // 3) PASSARELA CENTRAL DO 2º ANDAR (liga Laje Oeste <-> Laje Leste por cima do Beco Central!)
    addBox(0, F2 - SLAB_H, -1.6, 18.0, SLAB_H, 3.6, matConcrete, { radarColor: '#7a8ea8' });
    // Muretas baixas com frestas táticas na Passarela Central (norte e sul)
    addBox(-5.2, F2, -3.25, 6.2, 1.0, 0.32, matBrick, { radar: false });
    addBox(5.2, F2, -3.25, 6.2, 1.0, 0.32, matBrick, { radar: false });
    addBox(-5.2, F2, 0.05, 6.2, 1.0, 0.32, matBrick, { radar: false });
    addBox(5.2, F2, 0.05, 6.2, 1.0, 0.32, matBrick, { radar: false });
    // Caixa central na passarela para cobertura de combate no 2º andar
    addBox(0, F2, -1.6, 1.7, 1.15, 1.4, matCrate, { radar: false });

    // === 4 ESCADARIAS SUAVES PARA SUBIR AO 2º ANDAR (CT, TR, LAJE A, PRAÇA B) ===
    // 1) Escada CT-Leste: sobe de z = -21.5 até z = -14.5 (encosta na Laje Leste)
    addStaircase(11.2, -21.5, 0, 3.6, 7.0, F2, 'z', 1);
    // 2) Escada TR-Oeste: sobe de z = +21.5 até z = +14.5 (encosta na Laje Oeste)
    addStaircase(-11.2, 21.5, 0, 3.6, 7.0, F2, 'z', -1);
    // 3) Escada Laje A (y=1.0 -> y=3.2): sobe de x = 18.4 até x = 13.4 em z = -6.6
    addStaircase(18.4, -6.6, 1.0, 2.8, 5.0, F2 - 1.0, 'x', -1);
    // 4) Escada Praça B (y=0.0 -> y=3.2): sobe de x = -19.8 até x = -13.4 em z = -3.8
    addStaircase(-19.8, -3.8, 0, 3.0, 6.4, F2, 'x', 1);

    // === BECO CENTRAL (TÉRREO SOB A PASSARELA) ===
    addBox(-4.2, 0, -1.6, 3.8, 2.7, 0.55, matGate, { radarColor: '#465869' });
    addBox(4.2, 0, -1.6, 3.8, 2.7, 0.55, matGate, { radarColor: '#465869' });
    addBox(0, 0, 6.5, 2.8, 1.4, 2.2, matBrick, { radarColor: '#b55d3d' });
    addBox(4.8, 0, -10.8, 2.2, 1.4, 2.2, matCrate, { radarColor: '#b3824d' });
    addBox(-4.8, 0, 14.8, 2.4, 1.4, 2.2, matBrick, { radarColor: '#b55d3d' });
    addBarrel(2.4, 0, 6.4);
    addBarrel(-2.6, 0, -10.2);

    // Postes de luz e fios cruzando o morro
    addStreetLamp(-8.4, -15.5);
    addStreetLamp(8.4, -15.5);
    addStreetLamp(-8.4, 14.5);
    addStreetLamp(8.4, 14.5);
    addCable(-8.4, 6.2, -15.5, 8.4, 6.2, -15.5);
    addCable(-8.4, 5.9, -15.5, 8.4, 6.0, 14.5);
    addCable(-8.4, 6.2, 14.5, 8.4, 6.2, 14.5);
    addCable(-8.4, 6.0, 14.5, 8.4, 5.9, -15.5);

    // === LAJE A & ESCADÃO (LESTE / +X) ===
    addBox(23.0, 0, -11.5, 11.6, 1.0, 12.6, matConcrete, { radarColor: '#7a828a' });
    // Escada Sul da Laje A
    addBox(23.0, 0, -4.3, 6.0, 0.5, 1.8, matConcrete, { radarColor: '#7a828a' });
    // Cobertura em cima da Laje A
    addBox(24.5, 1.0, -13.2, 2.4, 1.75, 2.2, matBrick, { radarColor: '#b55d3d' });
    addBox(26.9, 1.0, -13.2, 2.0, 1.15, 2.0, matCrate, { radarColor: '#b3824d' });
    addBox(20.5, 1.0, -9.8, 2.0, 1.35, 1.8, matCrate, { radarColor: '#b3824d' });
    addBarrel(22.2, 1.0, -14.8);
    // Casinha lateral na Laje A com caixa d'água
    addFavelaHouse(29.8, -16.8, 4.0, 5.2, 3.6, 2.8, matCream, matYellow, { waterTank: true });

    // Acesso Sul-Leste (Escadão A)
    addFavelaHouse(22.5, 9.5, 6.4, 3.0, 3.6, 2.8, matBrick, matBlueHouse, { waterTank: true });
    addBox(26.8, 0, 17.5, 2.6, 1.7, 4.6, matBrick, { radarColor: '#b55d3d' });
    addBox(17.5, 0, 19.8, 2.2, 1.45, 2.2, matCrate, { radarColor: '#b3824d' });

    // === PRAÇA B & BECO B (OESTE / -X) ===
    addFavelaHouse(-23.0, -14.5, 7.2, 3.2, 3.6, 3.0, matBrick, matCoral, { waterTank: true });
    addBox(-26.6, 0, -4.5, 2.6, 3.2, 6.8, matGraffiti, { radarColor: '#d97706' });
    addBox(-19.5, 0, -9.2, 2.2, 1.6, 2.2, matCrate, { radarColor: '#b3824d' });
    addBarrel(-21.8, 0, -8.5);
    addFavelaHouse(-22.0, 8.0, 7.8, 2.8, 4.0, 2.8, matBrick, matGreen, { waterTank: true });
    addBox(-26.2, 0, 16.5, 2.4, 1.6, 2.4, matCrate, { radarColor: '#b3824d' });
    addBox(-17.8, 0, 20.4, 5.0, 2.4, 2.2, matGraffiti, { radarColor: '#3b82f6' });

    // === BASES CT (-Z) E TR (+Z) ===
    addBox(0, 0, -23.8, 6.8, 2.2, 2.2, matGate, { radarColor: '#37628a' });
    addBox(-18.5, 0, -24.5, 2.4, 1.5, 2.4, matCrate, { radarColor: '#b3824d' });
    addBox(19.5, 0, -24.5, 2.4, 1.5, 2.4, matCrate, { radarColor: '#b3824d' });

    addBox(0, 0, 24.0, 7.2, 2.4, 2.4, matBrick, { radarColor: '#b55d3d' });
    addBox(10.0, 0, 25.4, 2.2, 1.5, 2.2, matCrate, { radarColor: '#b3824d' });

    // Marcações A e B
    function addDecal(tex, x, y, z, rotX, rotY, size = 3.2) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
      );
      mesh.position.set(x, y, z);
      mesh.rotation.x = rotX;
      mesh.rotation.y = rotY;
      rootGroup.add(mesh);
    }
    addDecal(textures.siteA, 23, 1.03, -10.5, -Math.PI / 2, 0, 3.6);
    addDecal(textures.siteA, 31.9, 3.2, -10.5, 0, -Math.PI / 2, 2.8);
    addDecal(textures.siteB, -22, 0.04, -8.5, -Math.PI / 2, 0, 3.6);
    addDecal(textures.siteB, -31.9, 3.2, -10, 0, Math.PI / 2, 2.8);

    // Spawns 4v4 livres de obstáculos
    const ctSpawns = [
      new THREE.Vector3(-8.5, 0, -28.5),
      new THREE.Vector3(-2.8, 0, -28.5),
      new THREE.Vector3(2.8, 0, -28.5),
      new THREE.Vector3(8.5, 0, -28.5),
    ];

    const tSpawns = [
      new THREE.Vector3(-8.5, 0, 28.5),
      new THREE.Vector3(-2.8, 0, 28.5),
      new THREE.Vector3(2.8, 0, 28.5),
      new THREE.Vector3(8.5, 0, 28.5),
      new THREE.Vector3(-22, 0, 26.5),
      new THREE.Vector3(22, 0, 26.5),
      new THREE.Vector3(-24, 0, 12.5),
      new THREE.Vector3(24, 0, 13.5),
    ];

    // Waypoints incluindo TÉRREO, ESCADAS e 2º ANDAR (bots sobem e lutam lá em cima!)
    const waypoints = [
      // Térreo
      new THREE.Vector3(0, 0, 16),       // Beco Sul
      new THREE.Vector3(0, 0, 2.2),      // Beco Central Sul
      new THREE.Vector3(0, 0, -6.5),     // Beco Central Norte
      new THREE.Vector3(0, 0, -18),      // Entrada Mid CT
      new THREE.Vector3(-16, 0, 14),     // Viela B Sul
      new THREE.Vector3(-22, 0, 1.5),    // Entrada Praça B
      new THREE.Vector3(-22, 0, -8.5),   // Praça B
      new THREE.Vector3(-16, 0, -20),    // Ligação B-CT
      new THREE.Vector3(16, 0, 14),      // Escadão A Sul
      new THREE.Vector3(22, 0, 2.0),     // Escadão A Norte
      new THREE.Vector3(22, 1, -10.5),   // Laje A
      new THREE.Vector3(16, 0, -20),     // Ligação A-CT
      // Acessos e 2º Andar (y = 3.2m)
      new THREE.Vector3(11.2, 0, -22.2),   // Pé da Escada CT-Leste
      new THREE.Vector3(11.2, 3.2, -8.5),  // 2º Andar Leste Norte
      new THREE.Vector3(11.2, 3.2, -1.6),  // 2º Andar Leste Meio
      new THREE.Vector3(11.2, 3.2, 5.5),   // 2º Andar Leste Sul
      new THREE.Vector3(0, 3.2, -1.6),     // Passarela Central (2º Andar!)
      new THREE.Vector3(-11.2, 3.2, -1.6), // 2º Andar Oeste Meio
      new THREE.Vector3(-11.2, 3.2, -8.5), // 2º Andar Oeste Norte
      new THREE.Vector3(-11.2, 3.2, 7.5),  // 2º Andar Oeste Sul
      new THREE.Vector3(-11.2, 0, 22.2),   // Pé da Escada TR-Oeste
    ];

    return {
      mapName: 'DE_FAVELA',
      isOpenWorld: false,
      rootGroup,
      floor2Y: F2,
      colliders,
      worldMeshes,
      radarBoxes,
      ctSpawns,
      tSpawns,
      waypoints,
      size: 64,
    };
  };

  // Player/Bot cylinder vs map AABB collision with smooth stair step-up
  window.CS3D.resolveMovement = function (pos, vel, radius, height, colliders, dt) {
    const STEP_HEIGHT = 0.62;
    let onGround = false;

    // Horizontal move X
    const nextX = pos.x + vel.x * dt;
    let blockedX = false;
    let stepTargetY = pos.y;

    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (pos.y + height <= b.minY + 0.02 || pos.y >= b.maxY - 0.02) continue;
      if (pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
        if (nextX + radius > b.minX && nextX - radius < b.maxX) {
          if (b.maxY - pos.y <= STEP_HEIGHT && b.maxY > stepTargetY) {
            stepTargetY = b.maxY;
          } else {
            blockedX = true;
            break;
          }
        }
      }
    }
    if (!blockedX) {
      pos.x = nextX;
      if (stepTargetY > pos.y) pos.y = stepTargetY;
    } else {
      vel.x = 0;
    }

    // Horizontal move Z
    const nextZ = pos.z + vel.z * dt;
    let blockedZ = false;
    stepTargetY = pos.y;

    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (pos.y + height <= b.minY + 0.02 || pos.y >= b.maxY - 0.02) continue;
      if (pos.x + radius > b.minX && pos.x - radius < b.maxX) {
        if (nextZ + radius > b.minZ && nextZ - radius < b.maxZ) {
          if (b.maxY - pos.y <= STEP_HEIGHT && b.maxY > stepTargetY) {
            stepTargetY = b.maxY;
          } else {
            blockedZ = true;
            break;
          }
        }
      }
    }
    if (!blockedZ) {
      pos.z = nextZ;
      if (stepTargetY > pos.y) pos.y = stepTargetY;
    } else {
      vel.z = 0;
    }

    // Vertical move Y (gravity & floor/ceiling)
    const prevY = pos.y;
    pos.y += vel.y * dt;

    if (pos.y <= 0) {
      pos.y = 0;
      vel.y = 0;
      onGround = true;
    }

    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (pos.x + radius > b.minX && pos.x - radius < b.maxX &&
          pos.z + radius > b.minZ && pos.z - radius < b.maxZ) {
        if (vel.y <= 0 && prevY >= b.maxY - 0.18 && pos.y <= b.maxY) {
          pos.y = b.maxY;
          vel.y = 0;
          onGround = true;
        } else if (vel.y > 0 && prevY + height <= b.minY + 0.15 && pos.y + height >= b.minY) {
          pos.y = b.minY - height;
          vel.y = 0;
        }
      }
    }

    return onGround;
  };
})();
