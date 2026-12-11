(function () {
  window.CS3D = window.CS3D || {};

  const TR_NAMES = [
    'Viper', 'Kobra', 'Sombra', 'Coringa',
    'Furao', 'Lobo', 'Reaper', 'Trovao',
    'Falcao', 'Tigre', 'Ghost', 'Nomade',
    'Raptor', 'Bandido', 'Spectre', 'Mamba',
    'Jaguar', 'Cobra', 'Titan', 'Brutus',
  ];

  const CT_NAMES = [
    'BOPE_Silva', 'Alpha_Lima', 'Delta_Rocha', 'Bravo_Costa',
    'Tatico_Nunes', 'Echo_Dias',
  ];

  const TEAM_MATS = {
    tr: {
      pants: new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.9 }),
      shirt: new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.88 }),
      vest: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.78 }),
      head: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.85 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.78 }),
    },
    ct: {
      pants: new THREE.MeshStandardMaterial({ color: 0x1f2d3d, roughness: 0.88 }),
      shirt: new THREE.MeshStandardMaterial({ color: 0x28476b, roughness: 0.85 }),
      vest: new THREE.MeshStandardMaterial({ color: 0x17202b, roughness: 0.75 }),
      head: new THREE.MeshStandardMaterial({ color: 0x1c2b3a, roughness: 0.8 }),
      accent: new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 }),
    },
    ffa: {
      pants: new THREE.MeshStandardMaterial({ color: 0x2f363d, roughness: 0.9 }),
      shirt: new THREE.MeshStandardMaterial({ color: 0x4d5d46, roughness: 0.88 }),
      vest: new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.78 }),
      head: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.85 }),
      accent: new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.75 }),
    },
  };

  const SHARED_MATS = {
    skin: new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.75 }),
    gun: new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.45, metalness: 0.75 }),
    muzzle: new THREE.MeshBasicMaterial({ color: 0xffc857 }),
  };

  const BOT_GEOS = {
    leg: new THREE.BoxGeometry(0.22, 0.76, 0.24),
    torso: new THREE.BoxGeometry(0.54, 0.64, 0.30),
    vest: new THREE.BoxGeometry(0.58, 0.48, 0.34),
    arm: new THREE.BoxGeometry(0.16, 0.52, 0.16),
    rifle: new THREE.BoxGeometry(0.08, 0.12, 0.78),
    muzzle: new THREE.OctahedronGeometry(0.11, 0),
    head: new THREE.BoxGeometry(0.32, 0.32, 0.32),
    band: new THREE.BoxGeometry(0.35, 0.09, 0.35),
    visor: new THREE.BoxGeometry(0.24, 0.07, 0.05),
  };

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  class TacticalBot {
    constructor(scene, mapData, index, difficulty, team = 'tr') {
      this.scene = scene;
      this.map = mapData;
      this.team = team; // 'ct' | 'tr' | 'ffa'
      const pool = team === 'ct' ? CT_NAMES : TR_NAMES;
      this.name = pool[index % pool.length];
      this.difficulty = difficulty;
      this.alive = true;
      this.hp = 100;
      this.maxHp = 100;
      this.armor = 0;
      this.medkits = team === 'ffa' ? 1 : 0;
      this.isHealing = false;
      this.healTimer = 0;

      this.radius = 0.42;
      this.height = 1.78;
      this.kills = 0;
      this.deaths = 0;

      // Equipamento inicial (no Mundo Aberto começa com pistola/SMG e faz upgrade pegando loots!)
      if (team === 'ffa') {
        const starter = index % 3 === 0 ? 'p90' : 'glock';
        this._setWeaponStats(starter);
      } else if (team === 'ct') {
        this._setWeaponStats('m4a1s');
      } else {
        this._setWeaponStats('ak47');
      }

      const diffPresets = {
        easy:   { reaction: 0.65, accuracy: 0.14,  fireScale: 1.35, dmgScale: 0.72, speed: 3.4 },
        medium: { reaction: 0.38, accuracy: 0.085, fireScale: 1.0,  dmgScale: 1.0,  speed: 4.1 },
        hard:   { reaction: 0.20, accuracy: 0.048, fireScale: 0.78, dmgScale: 1.22, speed: 4.7 },
      };
      this.cfg = diffPresets[difficulty] || diffPresets.medium;

      this.pos = new THREE.Vector3();
      this.vel = new THREE.Vector3();
      this.yaw = 0;
      this.targetWaypoint = null;
      this.targetLoot = null;
      this.fireCooldown = 0.5 + Math.random() * 0.6;
      this.spotTimer = 0;
      this.strafeDir = Math.random() > 0.5 ? 1 : -1;
      this.strafeTimer = 1.0 + Math.random() * 1.5;
      this.walkPhase = Math.random() * 10;
      this.muzzleTimer = 0;
      this.deathAnim = 0;
      this.spottedByPlayer = false;
      this.alertTimer = 0;
      this.alertPos = null;
      this.losCooldown = Math.random() * 0.14;
      this.cachedTarget = null;
      this.cachedTargetDist = Infinity;

      this.group = new THREE.Group();
      this.hitMeshes = [];
      this.buildModel();
      this.buildNameTag();
      scene.add(this.group);
    }

    _setWeaponStats(weaponId) {
      const statsMap = window.CS3D.WEAPON_LOOT_STATS || {};
      const st = statsMap[weaponId] || { tier: 4, name: 'AK-47', dmg: 14, fireInterval: 0.26, range: 54, sound: 'ak47' };
      this.weaponId = weaponId;
      this.weaponName = st.name;
      this.weaponTier = st.tier;
      this.weaponDmg = st.dmg;
      this.weaponFireInterval = st.fireInterval;
      this.weaponRange = st.range;
      this.weaponSound = st.sound;
    }

    equipLootWeapon(weaponId) {
      this._setWeaponStats(weaponId);
      if (this.nameCtx) this.updateNameTag();
    }

    buildModel() {
      const mats = TEAM_MATS[this.team] || TEAM_MATS.tr;
      const addPart = (geo, mat, x, y, z, hitbox) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        m.receiveShadow = true;
        if (hitbox) {
          m.userData.bot = this;
          m.userData.hitbox = hitbox;
          this.hitMeshes.push(m);
        }
        return m;
      };

      this.leftLeg = addPart(BOT_GEOS.leg, mats.pants, -0.15, 0.38, 0, 'body');
      this.rightLeg = addPart(BOT_GEOS.leg, mats.pants, 0.15, 0.38, 0, 'body');
      this.group.add(this.leftLeg, this.rightLeg);

      const torso = addPart(BOT_GEOS.torso, mats.shirt, 0, 1.08, 0, 'body');
      const vest = addPart(BOT_GEOS.vest, mats.vest, 0, 1.10, 0, 'body');
      this.group.add(torso, vest);

      const leftArm = addPart(BOT_GEOS.arm, mats.shirt, -0.34, 1.10, 0.12, 'body');
      leftArm.rotation.x = -0.85;
      const rightArm = addPart(BOT_GEOS.arm, mats.shirt, 0.34, 1.10, 0.14, 'body');
      rightArm.rotation.x = -1.0;
      this.group.add(leftArm, rightArm);

      const rifle = new THREE.Mesh(BOT_GEOS.rifle, SHARED_MATS.gun);
      rifle.position.set(0.22, 1.14, 0.48);
      this.group.add(rifle);

      this.muzzleFlash = new THREE.Mesh(BOT_GEOS.muzzle, SHARED_MATS.muzzle);
      this.muzzleFlash.position.set(0.22, 1.14, 0.92);
      this.muzzleFlash.visible = false;
      this.group.add(this.muzzleFlash);

      const head = addPart(BOT_GEOS.head, mats.head, 0, 1.58, 0, 'head');
      const band = addPart(BOT_GEOS.band, mats.accent, 0, 1.66, 0, 'head');
      const visor = new THREE.Mesh(BOT_GEOS.visor, SHARED_MATS.skin);
      visor.position.set(0, 1.59, 0.15);
      this.group.add(head, band, visor);
    }

    buildNameTag() {
      this.nameCanvas = document.createElement('canvas');
      this.nameCanvas.width = 360;
      this.nameCanvas.height = 96;
      this.nameCtx = this.nameCanvas.getContext('2d');

      this.nameTexture = new THREE.CanvasTexture(this.nameCanvas);
      this.nameTexture.minFilter = THREE.LinearFilter;
      this.nameTexture.encoding = THREE.sRGBEncoding;

      const isCT = this.team === 'ct';
      this.nameMaterial = new THREE.SpriteMaterial({
        map: this.nameTexture,
        transparent: true,
        depthTest: !isCT,
        depthWrite: false,
      });

      this.nameSprite = new THREE.Sprite(this.nameMaterial);
      this.nameSprite.position.set(0, 2.18, 0);
      this.nameSprite.scale.set(1.75, 0.46, 1);
      if (isCT) this.nameSprite.renderOrder = 10;
      this.group.add(this.nameSprite);
      this.updateNameTag();
    }

    updateNameTag() {
      const ctx = this.nameCtx;
      const w = this.nameCanvas.width;
      const h = this.nameCanvas.height;
      const isCT = this.team === 'ct';
      const isFFA = this.team === 'ffa';
      const hpRatio = Math.max(0, Math.min(1, this.hp / this.maxHp));

      ctx.clearRect(0, 0, w, h);

      drawRoundedRect(ctx, 8, 6, w - 16, h - 12, 16);
      ctx.fillStyle = this.isHealing
        ? 'rgba(10, 42, 26, 0.88)'
        : (isCT ? 'rgba(10, 24, 44, 0.84)' : (isFFA ? 'rgba(26, 20, 12, 0.84)' : 'rgba(34, 12, 16, 0.84)'));
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = this.isHealing
        ? '#22c55e'
        : (isCT ? 'rgba(94, 168, 255, 0.92)' : (isFFA ? 'rgba(251, 191, 36, 0.92)' : 'rgba(255, 88, 88, 0.92)'));
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;

      if (this.isHealing) {
        ctx.font = '900 24px Segoe UI, sans-serif';
        ctx.fillStyle = '#4ade80';
        ctx.fillText(`+ ${this.name} (HEALING)`, w / 2, 34);
      } else {
        ctx.font = '800 26px Segoe UI, sans-serif';
        ctx.fillStyle = isCT ? '#8ec5ff' : (isFFA ? '#fde68a' : '#ffb4a2');
        const label = isFFA ? `${this.name} [${this.weaponName}]` : this.name;
        ctx.fillText(label, w / 2, 34);
      }
      ctx.shadowBlur = 0;

      // Barra de vida
      const barX = 34;
      const barY = 60;
      const barW = w - 68;
      const barH = 11;
      drawRoundedRect(ctx, barX, barY, barW, barH, 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fill();

      if (hpRatio > 0) {
        drawRoundedRect(ctx, barX, barY, Math.max(8, barW * hpRatio), barH, 5);
        ctx.fillStyle = this.isHealing
          ? '#22c55e'
          : (isCT ? '#38bdf8' : (hpRatio > 0.35 ? '#ef4444' : '#f97316'));
        ctx.fill();
      }

      // Barra fina de colete acima da vida quando o NPC pegou colete!
      if (this.armor > 0) {
        const armorRatio = Math.min(1, this.armor / 100);
        drawRoundedRect(ctx, barX, barY + 13, Math.max(6, barW * armorRatio), 5, 2);
        ctx.fillStyle = '#60a5fa';
        ctx.fill();
      }

      this.nameTexture.needsUpdate = true;
    }

    spawn(spawnVec) {
      this.alive = true;
      this.hp = this.maxHp;
      this.armor = this.team === 'ffa' ? 0 : 0;
      this.medkits = this.team === 'ffa' ? 1 : 0;
      this.isHealing = false;
      this.healTimer = 0;
      this.pos.copy(spawnVec);
      this.pos.x += (Math.random() - 0.5) * 1.4;
      this.pos.z += (Math.random() - 0.5) * 1.4;
      this.vel.set(0, 0, 0);
      this.deathAnim = 0;
      this.spotTimer = 0;
      this.alertTimer = 0;
      this.alertPos = null;
      this.targetLoot = null;
      this.cachedTarget = null;
      this.fireCooldown = 0.6 + Math.random() * 0.6;
      this.group.visible = true;
      this.nameSprite.visible = true;
      this.updateNameTag();
      this.group.rotation.set(0, 0, 0);
      this.group.position.copy(this.pos);
      this.pickNewWaypoint();
    }

    pickNewWaypoint() {
      const wps = this.map.waypoints;
      this.targetWaypoint = wps[Math.floor(Math.random() * wps.length)];
    }

    takeDamage(dmg, attackerPos = null) {
      if (!this.alive) return false;
      let hpDmg = dmg;
      if (this.armor > 0) {
        const absorbed = Math.min(this.armor, Math.ceil(dmg * 0.4));
        this.armor -= absorbed;
        hpDmg = Math.max(1, dmg - absorbed);
      }
      this.hp -= hpDmg;
      this.alertTimer = 4.2;
      if (attackerPos) {
        this.alertPos = attackerPos.clone();
      }
      if (this.hp <= 0) {
        this.hp = 0;
        this.alive = false;
        this.isHealing = false;
        this.deaths++;
        this.muzzleFlash.visible = false;
        this.nameSprite.visible = false;
        this.updateNameTag();
        return true;
      }
      this.updateNameTag();
      return false;
    }

    hasLineOfSight(targetEyePos, raycaster, maxRange = 54) {
      const botEye = new THREE.Vector3(this.pos.x, this.pos.y + 1.52, this.pos.z);
      const dir = new THREE.Vector3().subVectors(targetEyePos, botEye);
      const dist = dir.length();
      if (dist > maxRange) return false;
      dir.normalize();
      raycaster.set(botEye, dir);
      raycaster.far = dist;
      const hits = raycaster.intersectObjects(this.map.worldMeshes, false);
      return hits.length === 0;
    }

    // Procura loots úteis (armas melhores, kit médico se ferido, colete se sem colete)
    _evaluateLoot(lootManager, onLootEvent) {
      if (!lootManager || this.team !== 'ffa') return;

      // Verifica se já está em cima do loot alvo para coletar!
      if (this.targetLoot && lootManager.items.includes(this.targetLoot)) {
        const distSq = (this.targetLoot.pos.x - this.pos.x) ** 2 + (this.targetLoot.pos.z - this.pos.z) ** 2;
        if (distSq < 2.25) {
          const item = this.targetLoot;
          this.targetLoot = null;
          if (item.type === 'weapon' && item.tier > this.weaponTier) {
            this.equipLootWeapon(item.weaponId);
            lootManager.consume(item);
            if (onLootEvent) onLootEvent(this, 'weapon', item.label);
          } else if (item.type === 'medkit' && this.medkits < 2) {
            this.medkits++;
            lootManager.consume(item);
            if (onLootEvent) onLootEvent(this, 'medkit', item.label);
          } else if (item.type === 'armor' && this.armor < 90) {
            this.armor = Math.min(100, this.armor + 50);
            this.updateNameTag();
            lootManager.consume(item);
            if (onLootEvent) onLootEvent(this, 'armor', item.label);
          } else if (item.type === 'ammo') {
            lootManager.consume(item);
          }
          return;
        }
      } else {
        this.targetLoot = null;
      }

      // Escolhe novo loot inteligente por perto (raio 28m)
      const needMedkit = (this.hp < 65 && this.medkits === 0) || this.medkits < 1;
      const needArmor = this.armor < 55;

      const best = lootManager.findNearest(this.pos, 28, (it) => {
        if (it.type === 'weapon' && it.tier > this.weaponTier) return true;
        if (it.type === 'medkit' && needMedkit) return true;
        if (it.type === 'armor' && needArmor) return true;
        return false;
      });
      if (best) this.targetLoot = best;
    }

    update(dt, enemyTargets, raycaster, onBotFire, lootManager = null, onLootEvent = null) {
      if (!this.alive) {
        if (this.deathAnim < 1) {
          this.deathAnim = Math.min(1, this.deathAnim + dt * 3.8);
          this.group.rotation.x = -this.deathAnim * (Math.PI / 2);
          this.group.position.y = this.pos.y + 0.12;
        }
        return;
      }

      if (this.muzzleTimer > 0) {
        this.muzzleTimer -= dt;
        if (this.muzzleTimer <= 0) this.muzzleFlash.visible = false;
      }
      if (this.alertTimer > 0) this.alertTimer -= dt;

      // === AUTO-CURA INTELIGENTE ===
      if (this.isHealing) {
        this.healTimer -= dt;
        // Enquanto se cura, anda devagar recuando para cobertura
        if (this.alertPos) {
          const away = new THREE.Vector3().subVectors(this.pos, this.alertPos).setY(0);
          if (away.lengthSq() > 0.01) {
            away.normalize();
            this.vel.x = away.x * 2.1;
            this.vel.z = away.z * 2.1;
            this.yaw = Math.atan2(away.x, away.z);
          }
        } else {
          this.vel.x *= 0.85;
          this.vel.z *= 0.85;
        }
        this.vel.y -= 20 * dt;
        window.CS3D.resolveMovement(this.pos, this.vel, this.radius, this.height, this.map.colliders, dt);
        this.group.position.copy(this.pos);
        this.group.rotation.y = this.yaw;

        if (this.healTimer <= 0) {
          this.isHealing = false;
          this.medkits = Math.max(0, this.medkits - 1);
          this.hp = Math.min(this.maxHp, this.hp + 55);
          this.updateNameTag();
          if (onLootEvent) onLootEvent(this, 'healed', '+55 HP');
        }
        return;
      }

      // Decide se precisa se curar agora (HP <= 45 e tem kit médico!)
      if (this.hp <= 45 && this.medkits > 0) {
        this.isHealing = true;
        this.healTimer = 2.4;
        this.updateNameTag();
        if (onLootEvent) onLootEvent(this, 'healing_start', 'Medkit');
        return;
      }

      // === BUSCA DE ALVO (STAGGERED LOS PARA 20 NPCS SEM LAG!) ===
      this.losCooldown -= dt;
      if (this.losCooldown <= 0) {
        this.losCooldown = this.team === 'ffa' ? 0.14 : 0.06;
        let bestTarget = null;
        let bestDist = Infinity;
        this.spottedByPlayer = false;
        const maxSight = Math.max(50, this.weaponRange);

        for (let i = 0; i < enemyTargets.length; i++) {
          const t = enemyTargets[i];
          if (t.bot === this) continue;
          const d = this.pos.distanceTo(t.pos);
          if (d > maxSight) continue;
          if (this.hasLineOfSight(t.eyePos, raycaster, maxSight)) {
            if (t.isPlayer) this.spottedByPlayer = true;
            if (d < bestDist) {
              bestDist = d;
              bestTarget = t;
            }
          }
        }
        this.cachedTarget = bestTarget;
        this.cachedTargetDist = bestDist;

        // Avalia loots próximos no mesmo ritmo leve
        this._evaluateLoot(lootManager, onLootEvent);
      }

      // Valida se alvo em cache ainda está vivo
      let bestTarget = this.cachedTarget;
      if (bestTarget && !bestTarget.isPlayer && bestTarget.bot && !bestTarget.bot.alive) {
        bestTarget = null;
        this.cachedTarget = null;
      }
      const bestDist = bestTarget ? this.pos.distanceTo(bestTarget.pos) : Infinity;

      let moveDir = new THREE.Vector3();

      if (bestTarget) {
        const toTarget = new THREE.Vector3().subVectors(bestTarget.pos, this.pos);
        this.yaw = Math.atan2(toTarget.x, toTarget.z);
        this.spotTimer += dt;

        this.strafeTimer -= dt;
        if (this.strafeTimer <= 0) {
          this.strafeDir *= -1;
          this.strafeTimer = 0.8 + Math.random() * 1.4;
        }

        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        moveDir.addScaledVector(right, this.strafeDir * 0.72);
        const flatDir = toTarget.clone().setY(0);
        if (flatDir.lengthSq() > 0.001) flatDir.normalize();

        const idealDist = this.weaponId === 'xm1014' ? 10 : (this.weaponId === 'awp' ? 30 : 19);
        if (bestDist > idealDist + 4) {
          moveDir.addScaledVector(flatDir, 0.58);
        } else if (bestDist < Math.max(6, idealDist - 8)) {
          moveDir.addScaledVector(flatDir, -0.45);
        }

        this.fireCooldown -= dt;
        const interval = this.weaponFireInterval * this.cfg.fireScale;
        if (this.spotTimer >= this.cfg.reaction && this.fireCooldown <= 0) {
          this.fireCooldown = interval * (0.85 + Math.random() * 0.35);
          this.muzzleFlash.visible = true;
          this.muzzleTimer = 0.055;
          const muzzleWorld = new THREE.Vector3(this.pos.x, this.pos.y + 1.25, this.pos.z);
          onBotFire(this, bestTarget, muzzleWorld, bestDist);
        }
      } else {
        this.spotTimer = Math.max(0, this.spotTimer - dt * 1.5);

        // Prioridade 1 sem inimigo visível: buscar loot melhor / kit médico / colete!
        if (this.targetLoot && lootManager && lootManager.items.includes(this.targetLoot)) {
          const toLoot = new THREE.Vector3().subVectors(this.targetLoot.pos, this.pos).setY(0);
          if (toLoot.lengthSq() > 0.04) {
            moveDir.copy(toLoot.normalize());
          }
        } else if (this.alertTimer > 0 && this.alertPos) {
          const toAlert = new THREE.Vector3().subVectors(this.alertPos, this.pos).setY(0);
          if (toAlert.lengthSq() > 1.2) moveDir.copy(toAlert.normalize());
          else this.alertTimer = 0;
        } else {
          if (!this.targetWaypoint || this.pos.distanceTo(this.targetWaypoint) < 2.6) {
            this.pickNewWaypoint();
          }
          const toWp = new THREE.Vector3().subVectors(this.targetWaypoint, this.pos);
          toWp.y = 0;
          if (toWp.lengthSq() > 0.01) moveDir.copy(toWp.normalize());
        }

        if (moveDir.lengthSq() > 0.001) {
          this.yaw = Math.atan2(moveDir.x, moveDir.z);
        }
      }

      const prevX = this.pos.x;
      const prevZ = this.pos.z;
      this.vel.x = moveDir.x * this.cfg.speed;
      this.vel.z = moveDir.z * this.cfg.speed;
      this.vel.y -= 20 * dt;

      window.CS3D.resolveMovement(this.pos, this.vel, this.radius, this.height, this.map.colliders, dt);

      const movedSq = (this.pos.x - prevX) ** 2 + (this.pos.z - prevZ) ** 2;
      if (!bestTarget && movedSq < 0.0002 && Math.random() < 0.1) {
        this.targetLoot = null;
        this.pickNewWaypoint();
      }

      const speedSq = this.vel.x * this.vel.x + this.vel.z * this.vel.z;
      if (speedSq > 0.2) {
        this.walkPhase += dt * 9.5;
        this.leftLeg.rotation.x = Math.sin(this.walkPhase) * 0.5;
        this.rightLeg.rotation.x = -Math.sin(this.walkPhase) * 0.5;
      } else {
        this.leftLeg.rotation.x *= 0.85;
        this.rightLeg.rotation.x *= 0.85;
      }

      this.group.position.copy(this.pos);
      this.group.rotation.y = this.yaw;
    }

    destroy() {
      this.scene.remove(this.group);
      if (this.nameTexture) this.nameTexture.dispose();
      if (this.nameMaterial) this.nameMaterial.dispose();
    }
  }

  window.CS3D.TacticalBot = TacticalBot;
})();
