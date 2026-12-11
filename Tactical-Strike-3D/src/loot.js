(function () {
  window.CS3D = window.CS3D || {};

  // Classificação de armas para raridade de loot e decisões inteligentes dos NPCs
  const WEAPON_LOOT_STATS = {
    glock:  { tier: 1, name: 'Glock-18',     color: 0x94a3b8, dmg: 9,  fireInterval: 0.34, range: 36, sound: 'glock' },
    p90:    { tier: 2, name: 'P90',          color: 0x22c55e, dmg: 10, fireInterval: 0.16, range: 40, sound: 'p90' },
    xm1014: { tier: 2, name: 'XM1014',       color: 0x22c55e, dmg: 18, fireInterval: 0.52, range: 26, sound: 'xm1014' },
    deagle: { tier: 3, name: 'Desert Eagle', color: 0x38bdf8, dmg: 22, fireInterval: 0.44, range: 48, sound: 'deagle' },
    m4a1s:  { tier: 4, name: 'M4A1-S',       color: 0x818cf8, dmg: 14, fireInterval: 0.22, range: 56, sound: 'm4a1s' },
    ak47:   { tier: 4, name: 'AK-47',        color: 0xa855f7, dmg: 16, fireInterval: 0.24, range: 56, sound: 'ak47' },
    awp:    { tier: 5, name: 'AWP Sniper',   color: 0xfbbf24, dmg: 42, fireInterval: 1.05, range: 76, sound: 'awp' },
  };

  window.CS3D.WEAPON_LOOT_STATS = WEAPON_LOOT_STATS;

  // Geometrias compartilhadas (alta performance mesmo com 65+ loots ativos)
  const LOOT_GEOS = {
    ring: new THREE.RingGeometry(0.42, 0.56, 16),
    gunBody: new THREE.BoxGeometry(0.14, 0.16, 0.78),
    gunStock: new THREE.BoxGeometry(0.12, 0.24, 0.22),
    ammoBox: new THREE.BoxGeometry(0.46, 0.28, 0.34),
    vest: new THREE.BoxGeometry(0.52, 0.54, 0.24),
    medBox: new THREE.BoxGeometry(0.48, 0.30, 0.42),
    crossH: new THREE.BoxGeometry(0.28, 0.04, 0.09),
    crossV: new THREE.BoxGeometry(0.09, 0.04, 0.28),
  };

  const LOOT_MATS = {
    gunMetal: new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.4, metalness: 0.8 }),
    ammo: new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.6, metalness: 0.25 }),
    armor: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55, metalness: 0.2 }),
    medWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
    medRed: new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  };

  class LootManager {
    constructor(scene) {
      this.scene = scene;
      this.group = new THREE.Group();
      this.scene.add(this.group);
      this.items = [];
      this.nextId = 1;
    }

    clear() {
      while (this.group.children.length > 0) {
        this.group.remove(this.group.children[0]);
      }
      this.items = [];
    }

    spawnItem(type, pos, weaponId = null) {
      const container = new THREE.Group();
      container.position.set(pos.x, pos.y || 0, pos.z);

      let colorHex = 0xfbbf24;
      let label = 'Item';
      let tier = 0;

      const visual = new THREE.Group();
      visual.position.y = 0.42;

      if (type === 'weapon') {
        const wId = weaponId || 'ak47';
        const info = WEAPON_LOOT_STATS[wId] || WEAPON_LOOT_STATS.ak47;
        colorHex = info.color;
        label = info.name;
        tier = info.tier;

        const body = new THREE.Mesh(LOOT_GEOS.gunBody, LOOT_MATS.gunMetal);
        const accent = new THREE.Mesh(
          LOOT_GEOS.gunStock,
          new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45, metalness: 0.35 })
        );
        accent.position.set(0, -0.06, -0.26);
        visual.add(body, accent);
      } else if (type === 'ammo') {
        colorHex = 0xf59e0b;
        label = 'Munição';
        const box = new THREE.Mesh(LOOT_GEOS.ammoBox, LOOT_MATS.ammo);
        visual.add(box);
      } else if (type === 'armor') {
        colorHex = 0x3b82f6;
        label = 'Colete (+50)';
        const vest = new THREE.Mesh(LOOT_GEOS.vest, LOOT_MATS.armor);
        visual.add(vest);
      } else if (type === 'medkit') {
        colorHex = 0x22c55e;
        label = 'Kit Médico';
        const box = new THREE.Mesh(LOOT_GEOS.medBox, LOOT_MATS.medWhite);
        const c1 = new THREE.Mesh(LOOT_GEOS.crossH, LOOT_MATS.medRed);
        c1.position.y = 0.16;
        const c2 = new THREE.Mesh(LOOT_GEOS.crossV, LOOT_MATS.medRed);
        c2.position.y = 0.16;
        visual.add(box, c1, c2);
      }

      // Halo luminoso no chão para facilitar localização do loot
      const ring = new THREE.Mesh(
        LOOT_GEOS.ring,
        new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;

      container.add(visual, ring);
      this.group.add(container);

      const item = {
        id: this.nextId++,
        type, // 'weapon' | 'ammo' | 'armor' | 'medkit'
        weaponId: type === 'weapon' ? (weaponId || 'ak47') : null,
        tier,
        label,
        color: '#' + colorHex.toString(16).padStart(6, '0'),
        pos: new THREE.Vector3(pos.x, pos.y || 0, pos.z),
        container,
        visual,
        bobPhase: Math.random() * Math.PI * 2,
      };
      this.items.push(item);
      return item;
    }

    pickRandomWeapon(highTier = false) {
      const pool = highTier
        ? ['ak47', 'm4a1s', 'awp', 'deagle', 'ak47', 'm4a1s']
        : ['p90', 'xm1014', 'deagle', 'ak47', 'm4a1s', 'p90', 'glock', 'awp'];
      return pool[Math.floor(Math.random() * pool.length)];
    }

    populate(lootSpots) {
      this.clear();
      if (!lootSpots || lootSpots.length === 0) return;

      lootSpots.forEach((spot) => {
        const r = Math.random();
        if (spot.highTier) {
          if (r < 0.62) this.spawnItem('weapon', spot, this.pickRandomWeapon(true));
          else if (r < 0.82) this.spawnItem('armor', spot);
          else this.spawnItem('medkit', spot);
        } else if (spot.indoor) {
          // Dentro das casas: ótima chance de arma boa, kit médico e colete!
          if (r < 0.42) this.spawnItem('weapon', spot, this.pickRandomWeapon(false));
          else if (r < 0.66) this.spawnItem('medkit', spot);
          else if (r < 0.84) this.spawnItem('armor', spot);
          else this.spawnItem('ammo', spot);
        } else {
          if (r < 0.34) this.spawnItem('weapon', spot, this.pickRandomWeapon(false));
          else if (r < 0.58) this.spawnItem('ammo', spot);
          else if (r < 0.80) this.spawnItem('medkit', spot);
          else this.spawnItem('armor', spot);
        }
      });
    }

    dropFromBot(pos, weaponId) {
      const base = new THREE.Vector3(pos.x, pos.y || 0, pos.z);
      if (weaponId && WEAPON_LOOT_STATS[weaponId]) {
        this.spawnItem('weapon', { x: base.x + 0.5, y: base.y, z: base.z }, weaponId);
      }
      const extraType = Math.random() < 0.55 ? 'medkit' : 'ammo';
      this.spawnItem(extraType, { x: base.x - 0.5, y: base.y, z: base.z + 0.4 });
    }

    consume(item) {
      const idx = this.items.indexOf(item);
      if (idx >= 0) {
        this.items.splice(idx, 1);
      }
      if (item.container && item.container.parent) {
        item.container.parent.remove(item.container);
      }
    }

    findNearest(pos, maxDist, filterFn = null) {
      let best = null;
      let bestDistSq = maxDist * maxDist;
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        if (filterFn && !filterFn(it)) continue;
        const dx = it.pos.x - pos.x;
        const dz = it.pos.z - pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = it;
        }
      }
      return best;
    }

    update(dt) {
      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        it.bobPhase += dt * 2.4;
        it.visual.rotation.y += dt * 1.4;
        it.visual.position.y = 0.42 + Math.sin(it.bobPhase) * 0.08;
      }
    }
  }

  window.CS3D.LootManager = LootManager;
})();
