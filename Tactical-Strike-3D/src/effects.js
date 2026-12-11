(function () {
  window.CS3D = window.CS3D || {};

  // Zero-allocation Object-Pooled visual effects manager (tracers, impact sparks, bullet decals)
  window.CS3D.createEffectsManager = function (scene) {
    // 1. Pooled Bullet Tracers (24 fixed Line objects)
    const MAX_TRACERS = 24;
    const tracerPool = [];
    let tracerCursor = 0;

    for (let i = 0; i < MAX_TRACERS; i++) {
      const positions = new Float32Array(6);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffe082,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.frustumCulled = false;
      scene.add(line);
      tracerPool.push({ line, geo, mat, positions, life: 0, maxLife: 0.07 });
    }

    // 2. Pooled Impact Sparks / Blood Particles (64 fixed Meshes, 2 shared Materials!)
    const MAX_PARTICLES = 64;
    const sparkGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0xd92638 });
    const particlePool = [];
    let particleCursor = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMat);
      mesh.visible = false;
      scene.add(mesh);
      particlePool.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
      });
    }

    // 3. Pooled Bullet Hole Decals (48 fixed ring-buffer Meshes, 1 shared Geometry & Material!)
    const MAX_DECALS = 48;
    const decalGeo = new THREE.CircleGeometry(0.065, 8);
    const decalMat = new THREE.MeshBasicMaterial({
      color: 0x121212,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const decalPool = [];
    let decalCursor = 0;
    const tempTarget = new THREE.Vector3();

    for (let i = 0; i < MAX_DECALS; i++) {
      const mesh = new THREE.Mesh(decalGeo, decalMat);
      mesh.visible = false;
      scene.add(mesh);
      decalPool.push(mesh);
    }

    function spawnTracer(startPos, endPos, color = 0xffe082) {
      const t = tracerPool[tracerCursor];
      tracerCursor = (tracerCursor + 1) % MAX_TRACERS;

      t.positions[0] = startPos.x;
      t.positions[1] = startPos.y;
      t.positions[2] = startPos.z;
      t.positions[3] = endPos.x;
      t.positions[4] = endPos.y;
      t.positions[5] = endPos.z;
      t.geo.attributes.position.needsUpdate = true;
      t.mat.color.setHex(color);
      t.mat.opacity = 0.85;
      t.life = t.maxLife;
      t.line.visible = true;
    }

    function spawnImpact(point, normal, isBlood = false) {
      const count = isBlood ? 5 : 4;
      const mat = isBlood ? bloodMat : sparkMat;

      for (let i = 0; i < count; i++) {
        const p = particlePool[particleCursor];
        particleCursor = (particleCursor + 1) % MAX_PARTICLES;

        p.mesh.material = mat;
        p.mesh.position.copy(point);
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
        p.vel.set(
          (Math.random() - 0.5) * 4.5,
          Math.random() * 3.8 + 0.5,
          (Math.random() - 0.5) * 4.5
        );
        if (normal) p.vel.addScaledVector(normal, 2.2);
        p.life = 0.22 + Math.random() * 0.16;
      }

      if (!isBlood && normal) {
        const decal = decalPool[decalCursor];
        decalCursor = (decalCursor + 1) % MAX_DECALS;

        decal.position.copy(point).addScaledVector(normal, 0.015);
        tempTarget.copy(point).add(normal);
        decal.lookAt(tempTarget);
        decal.visible = true;
      }
    }

    function update(dt) {
      for (let i = 0; i < MAX_TRACERS; i++) {
        const t = tracerPool[i];
        if (t.life <= 0) continue;
        t.life -= dt;
        if (t.life <= 0) {
          t.line.visible = false;
        } else {
          t.mat.opacity = (t.life / t.maxLife) * 0.85;
        }
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particlePool[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
        } else {
          p.vel.y -= 13 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.scale.setScalar(Math.max(0.1, p.life * 2.5));
        }
      }
    }

    function clearDecals() {
      for (let i = 0; i < MAX_DECALS; i++) {
        decalPool[i].visible = false;
      }
      decalCursor = 0;
    }

    return { spawnTracer, spawnImpact, update, clearDecals };
  };
})();
