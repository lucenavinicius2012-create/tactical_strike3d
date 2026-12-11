(function () {
  window.CS3D = window.CS3D || {};

  const WEAPONS = window.CS3D.WEAPONS;
  const sound = window.CS3D.sound;
  const voices = window.CS3D.voices;

  // === DOM References ===
  const container = document.getElementById('game-container');
  const hud = document.getElementById('hud');
  const mainMenu = document.getElementById('main-menu');
  const pauseMenu = document.getElementById('pause-menu');
  const buyMenu = document.getElementById('buy-menu');
  const scoreboard = document.getElementById('scoreboard');
  const scoreboardBody = document.getElementById('scoreboard-body');
  const scopeOverlay = document.getElementById('scope-overlay');
  const damageOverlay = document.getElementById('damage-overlay');
  const killFlash = document.getElementById('kill-flash');
  const crosshairEl = document.getElementById('crosshair');
  const chTop = document.getElementById('ch-top');
  const chBottom = document.getElementById('ch-bottom');
  const chLeft = document.getElementById('ch-left');
  const chRight = document.getElementById('ch-right');
  const hitmarkerEl = document.getElementById('hitmarker');
  const reloadIndicator = document.getElementById('reload-indicator');
  const reloadTextEl = document.getElementById('reload-text');
  const reloadFill = document.getElementById('reload-fill');
  const lootPromptEl = document.getElementById('loot-prompt');
  const medkitCardEl = document.getElementById('medkit-card');
  const medkitValEl = document.getElementById('medkit-val');
  const centerBanner = document.getElementById('center-banner');
  const bannerTitle = document.getElementById('banner-title');
  const bannerSub = document.getElementById('banner-sub');
  const killfeedEl = document.getElementById('killfeed');
  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');
  const radarZoneEl = document.getElementById('radar-zone');

  const hpValEl = document.getElementById('hp-val');
  const hpBarEl = document.getElementById('hp-bar');
  const armorValEl = document.getElementById('armor-val');
  const armorBarEl = document.getElementById('armor-bar');
  const moneyEl = document.getElementById('money-display');
  const buyMoneyEl = document.getElementById('buy-money');
  const activeWeaponNameEl = document.getElementById('active-weapon-name');
  const ammoMagEl = document.getElementById('ammo-mag');
  const ammoReserveEl = document.getElementById('ammo-reserve');
  const weaponListEl = document.getElementById('weapon-list');
  const scoreCtEl = document.getElementById('score-ct');
  const scoreTEl = document.getElementById('score-t');
  const teamLabelCtEl = document.getElementById('team-label-ct');
  const teamLabelTEl = document.getElementById('team-label-t');
  const roundTimerEl = document.getElementById('round-timer');
  const roundLabelEl = document.getElementById('round-label');

  // === Three.js Setup ===
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6e9bc2);
  scene.fog = new THREE.FogExp2(0xc7b6a4, 0.0055);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 260);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  }, false);
  container.appendChild(renderer.domElement);

  // Iluminação realista de fim de tarde (Golden Hour + sombras nítidas)
  const hemiLight = new THREE.HemisphereLight(0xaad0f5, 0x6b5340, 0.68);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffe1b8, 1.28);
  sunLight.position.set(34, 42, 26);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 135;
  sunLight.shadow.camera.left = -42;
  sunLight.shadow.camera.right = 42;
  sunLight.shadow.camera.top = 42;
  sunLight.shadow.camera.bottom = -42;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  // Muzzle flash point light attached to camera
  const muzzleLight = new THREE.PointLight(0xffb84d, 0, 7);
  muzzleLight.position.set(0.25, -0.15, -0.8);
  camera.add(muzzleLight);

  // Build textures, maps (Favela + Open World), loot manager, and effects
  const textures = window.CS3D.createTextures();
  const favelaMap = window.CS3D.buildMap(scene, textures);
  const openWorldMap = window.CS3D.buildOpenWorldMap(scene, textures);
  openWorldMap.rootGroup.visible = false;
  let mapData = favelaMap;
  const lootManager = new window.CS3D.LootManager(scene);
  const effects = window.CS3D.createEffectsManager(scene);

  function setActiveMap(useOpenWorld) {
    favelaMap.rootGroup.visible = !useOpenWorld;
    openWorldMap.rootGroup.visible = useOpenWorld;
    mapData = useOpenWorld ? openWorldMap : favelaMap;
    const span = useOpenWorld ? 95 : 42;
    sunLight.shadow.camera.left = -span;
    sunLight.shadow.camera.right = span;
    sunLight.shadow.camera.top = span;
    sunLight.shadow.camera.bottom = -span;
    sunLight.shadow.camera.far = useOpenWorld ? 210 : 135;
    sunLight.shadow.camera.updateProjectionMatrix();
  }

  // Build 3D viewmodels for all 8 weapons attached to camera
  const viewModelHolder = new THREE.Group();
  camera.add(viewModelHolder);
  const weaponModels = {};
  WEAPONS.forEach((w) => {
    const model = window.CS3D.buildWeaponModel(w.id);
    model.visible = false;
    viewModelHolder.add(model);
    weaponModels[w.id] = model;
  });

  // === Game State ===
  const state = {
    started: false,
    paused: false,
    buyOpen: false,
    mode: 'openworld', // 'openworld' | '4v4' | 'arsenal' | 'classic'
    botCount: 5,
    difficulty: 'medium',
    sensitivity: 1.0,
    medkits: 1,
    healing: false,
    healTimer: 0,
    nearbyLoot: null,
    lootToastTimer: 0,

    // Round & Score
    round: 1,
    scoreCT: 0,
    scoreT: 0,
    roundTime: 105,
    roundOver: false,
    roundResetTimer: 0,
    playerRespawnTimer: 0,

    // Player stats
    hp: 100,
    armor: 100,
    money: 1600,
    alive: true,
    kills: 0,
    deaths: 0,

    // Player transform & physics
    pos: new THREE.Vector3(0, 0, -28),
    vel: new THREE.Vector3(),
    yaw: Math.PI, // Facing +Z initially (south toward Mid)
    pitch: 0,
    eyeHeight: 1.65,
    onGround: true,
    crouching: false,
    walking: false,
    sprinting: false,
    sprintHoldStart: 0,
    sprintAnim: 0,
    currentFov: 75,
    aimAssistLocked: false,
    aimFriction: 1.0,
    stepTimer: 0,

    // Weapons inventory
    owned: {},
    ammo: {},
    activeWeaponId: 'ak47',
    lastWeaponId: 'glock',
    fireTimer: 0,
    reloading: false,
    reloadTimer: 0,
    scopeLevel: 0, // 0, 1, 2 (AWP)

    // Recoil & weapon feel
    recoilBloom: 0,
    recoilPitchOffset: 0,
    recoilYawOffset: 0,
    weaponKickZ: 0,
    weaponKickRot: 0,
    weaponEquipAnim: 0,
    knifeSwingAnim: 0,
    swayX: 0,
    swayY: 0,
    bobPhase: 0,
    muzzleFlashTimer: 0,
    lastMouseMoveTime: 0,
    lockGraceUntil: 0,

    // Input
    keys: {},
    mouseDownLeft: false,
    semiShotLocked: false,

    // Entities
    bots: [],
    botRespawnTimers: [],
    hitmarkerTimer: 0,
    bannerTimer: 0,
  };

  const raycaster = new THREE.Raycaster();

  // === Helpers ===
  function getWeaponDef(id) {
    return WEAPONS.find((w) => w.id === id);
  }

  function showBanner(title, sub, duration = 2.6, color = '#ffffff') {
    bannerTitle.textContent = title;
    bannerTitle.style.color = color;
    bannerSub.textContent = sub;
    centerBanner.classList.add('visible');
    state.bannerTimer = duration;
  }

  function addKillfeed(killer, weaponName, victim, isHS, killerIsEnemy) {
    const item = document.createElement('div');
    item.className = 'kill-item' + (isHS ? ' hs' : '');
    item.innerHTML = `
      <span class="kill-killer ${killerIsEnemy ? 'enemy' : ''}">${killer}</span>
      <span class="kill-weapon">${weaponName}</span>
      ${isHS ? '<span class="kill-hs-badge">☠ HS</span>' : ''}
      <span class="kill-victim ${killerIsEnemy ? 'player' : ''}">${victim}</span>
    `;
    killfeedEl.prepend(item);
    while (killfeedEl.children.length > 5) {
      killfeedEl.lastChild.remove();
    }
    setTimeout(() => {
      if (item.parentNode) item.remove();
    }, 5500);
  }

  function triggerHitmarker(isHS) {
    hitmarkerEl.classList.add('show');
    hitmarkerEl.classList.toggle('hs', !!isHS);
    state.hitmarkerTimer = 0.14;
  }

  function flashDamage() {
    damageOverlay.style.opacity = '0.9';
    setTimeout(() => { damageOverlay.style.opacity = '0'; }, 140);
  }

  function flashKill() {
    killFlash.style.opacity = '1';
    setTimeout(() => { killFlash.style.opacity = '0'; }, 180);
  }

  // === Inventory & Weapon Switching ===
  function resetInventory(fullArsenal) {
    state.owned = {};
    state.ammo = {};
    WEAPONS.forEach((w) => {
      const unlock = fullArsenal || w.id === 'glock' || w.id === 'knife';
      state.owned[w.id] = unlock;
      state.ammo[w.id] = { mag: w.magSize, reserve: w.reserveMax };
    });
    equipWeapon(fullArsenal ? 'ak47' : 'glock', true);
    state.lastWeaponId = fullArsenal ? 'deagle' : 'knife';
    renderWeaponList();
  }

  function refillAllAmmo() {
    WEAPONS.forEach((w) => {
      if (state.owned[w.id]) {
        state.ammo[w.id] = { mag: w.magSize, reserve: w.reserveMax };
      }
    });
    updateHudAmmo();
  }

  function setScope(level) {
    state.scopeLevel = level;
    const isScoped = level > 0;
    scopeOverlay.classList.toggle('active', isScoped);
    crosshairEl.classList.toggle('hidden', isScoped);
    viewModelHolder.visible = !isScoped;
    camera.fov = level === 0 ? 75 : (level === 1 ? 30 : 14);
    camera.updateProjectionMatrix();
  }

  function equipWeapon(id, silent = false) {
    if (!state.owned[id]) return;
    if (state.activeWeaponId === id && weaponModels[id].visible) return;
    if (state.activeWeaponId !== id) {
      state.lastWeaponId = state.activeWeaponId;
    }
    state.activeWeaponId = id;
    state.reloading = false;
    state.reloadTimer = 0;
    reloadIndicator.classList.remove('active');
    setScope(0);
    state.weaponEquipAnim = 1.0;
    state.fireTimer = 0.22;

    Object.keys(weaponModels).forEach((k) => {
      weaponModels[k].visible = k === id;
    });
    if (!silent) sound.playWeaponDraw();
    renderWeaponList();
    updateHudAmmo();
  }

  function cycleWeapon(dir) {
    const ownedIds = WEAPONS.filter((w) => state.owned[w.id]).map((w) => w.id);
    if (ownedIds.length <= 1) return;
    const idx = ownedIds.indexOf(state.activeWeaponId);
    const nextIdx = (idx + dir + ownedIds.length) % ownedIds.length;
    equipWeapon(ownedIds[nextIdx]);
  }

  function startReload() {
    const w = getWeaponDef(state.activeWeaponId);
    if (!w || w.melee || state.reloading || state.healing) return;
    const am = state.ammo[w.id];
    if (am.mag >= w.magSize || am.reserve <= 0) return;
    state.reloading = true;
    state.reloadTimer = w.reloadTime;
    setScope(0);
    if (reloadTextEl) reloadTextEl.textContent = 'RECARREGANDO...';
    reloadFill.style.background = '#f5a623';
    reloadIndicator.classList.add('active');
    sound.playReload();
    if (voices) voices.speak('reload', 'You (CT)', { team: 'ct', typeCooldown: 6500 });
  }

  function startMedkitHeal() {
    if (!state.alive || state.healing || state.reloading) return;
    if (state.medkits <= 0 || state.hp >= 100) return;
    state.healing = true;
    state.healTimer = 2.2;
    setScope(0);
    if (reloadTextEl) reloadTextEl.textContent = 'USANDO KIT MÉDICO...';
    reloadFill.style.background = '#2ed573';
    reloadIndicator.classList.add('active');
    if (voices) voices.speak('dangerRun', 'You', { customText: 'Patching up! Cover me!', team: 'ct', typeCooldown: 4000 });
  }

  function finishMedkitHeal() {
    state.healing = false;
    state.medkits = Math.max(0, state.medkits - 1);
    state.hp = Math.min(100, state.hp + 55);
    reloadIndicator.classList.remove('active');
    reloadFill.style.background = '#f5a623';
    sound.playBuy();
    updateHudVitals();
    showLootFeedback('✚ +55 HP recuperado!');
  }

  function showLootFeedback(msg) {
    if (!lootPromptEl) return;
    lootPromptEl.textContent = msg;
    lootPromptEl.classList.add('show');
    state.lootToastTimer = 1.6;
  }

  function pickupLootItem(item) {
    if (!item) return;
    if (item.type === 'weapon') {
      const wDef = getWeaponDef(item.weaponId);
      if (!wDef) return;
      const alreadyOwned = !!state.owned[wDef.id];
      state.owned[wDef.id] = true;
      if (!alreadyOwned) {
        state.ammo[wDef.id] = { mag: wDef.magSize, reserve: wDef.reserveMax };
        equipWeapon(wDef.id);
        showLootFeedback(`🔫 Equipou ${wDef.name}!`);
      } else {
        state.ammo[wDef.id].reserve = Math.min(wDef.reserveMax, state.ammo[wDef.id].reserve + wDef.magSize * 2);
        updateHudAmmo();
        showLootFeedback(`📦 +Munição para ${wDef.name}`);
      }
      renderWeaponList();
      sound.playWeaponDraw();
      lootManager.consume(item);
    } else if (item.type === 'ammo') {
      WEAPONS.forEach((w) => {
        if (state.owned[w.id] && !w.melee) {
          state.ammo[w.id].reserve = Math.min(w.reserveMax, state.ammo[w.id].reserve + w.magSize * 2);
        }
      });
      updateHudAmmo();
      sound.playBuy();
      showLootFeedback('📦 Munição reabastecida!');
      lootManager.consume(item);
    } else if (item.type === 'armor') {
      if (state.armor >= 100) return;
      state.armor = Math.min(100, state.armor + 50);
      updateHudVitals();
      sound.playBuy();
      showLootFeedback('🛡 +50 Colete equipado!');
      lootManager.consume(item);
    } else if (item.type === 'medkit') {
      if (state.medkits >= 4) {
        if (state.hp < 100) {
          state.hp = Math.min(100, state.hp + 45);
          updateHudVitals();
          sound.playBuy();
          showLootFeedback('✚ Kit Médico usado (+45 HP)!');
          lootManager.consume(item);
        }
        return;
      }
      state.medkits++;
      updateHudVitals();
      sound.playBuy();
      showLootFeedback('✚ Kit Médico coletado! ([H] para curar)');
      lootManager.consume(item);
    }
  }

  function updatePlayerLoot(dt) {
    if (state.mode !== 'openworld' || !state.alive) {
      if (lootPromptEl && state.lootToastTimer <= 0) lootPromptEl.classList.remove('show');
      state.nearbyLoot = null;
      return;
    }

    if (state.lootToastTimer > 0) {
      state.lootToastTimer -= dt;
      if (state.lootToastTimer <= 0 && !state.nearbyLoot && lootPromptEl) {
        lootPromptEl.classList.remove('show');
      }
    }

    // Coleta automática ao passar por cima de munição, colete, kit ou arma nova
    const autoItem = lootManager.findNearest(state.pos, 1.65, (it) => {
      if (it.type === 'armor') return state.armor < 100;
      if (it.type === 'medkit') return state.medkits < 4 || state.hp < 100;
      if (it.type === 'ammo') return true;
      if (it.type === 'weapon') return !state.owned[it.weaponId];
      return false;
    });
    if (autoItem) {
      pickupLootItem(autoItem);
      return;
    }

    // Prompt manual [E] para pegar armas/itens próximos
    const near = lootManager.findNearest(state.pos, 2.7);
    state.nearbyLoot = near;
    if (near && state.lootToastTimer <= 0 && lootPromptEl) {
      lootPromptEl.textContent = `[E] Pegar ${near.label}`;
      lootPromptEl.classList.add('show');
    } else if (!near && state.lootToastTimer <= 0 && lootPromptEl) {
      lootPromptEl.classList.remove('show');
    }
  }

  function onNpcLootEvent(bot, kind, label) {
    const dist = bot.pos.distanceTo(state.pos);
    if (kind === 'healing_start' && dist < 34 && voices) {
      voices.speak('dangerRun', bot.name, { customText: 'Take cover! Healing up!', team: 'tr', typeCooldown: 6500 });
    } else if (kind === 'weapon' && dist < 24) {
      addKillfeed(bot.name, 'LOOT', label, false, true);
    }
  }

  function finishReload() {
    const w = getWeaponDef(state.activeWeaponId);
    const am = state.ammo[w.id];
    const need = w.magSize - am.mag;
    const take = Math.min(need, am.reserve);
    am.mag += take;
    am.reserve -= take;
    state.reloading = false;
    reloadIndicator.classList.remove('active');
    updateHudAmmo();
  }

  // === Shooting & Combat ===
  function computeCurrentSpread(w) {
    if (w.melee) return 0;
    const horizSpeed = Math.hypot(state.vel.x, state.vel.z);
    let spread = w.spreadBase;
    if (w.scope && state.scopeLevel === 0) {
      spread = w.spreadUnscoped || 0.06;
    }
    if (!state.onGround) {
      spread += w.spreadJump;
    } else if (horizSpeed > 0.6) {
      const moveFactor = Math.min(1, horizSpeed / 6.0);
      spread += w.spreadMove * moveFactor;
    }
    if (state.crouching) spread *= 0.62;
    spread += state.recoilBloom;
    return spread;
  }

  function fireWeapon(isHeavyMelee = false) {
    if (!state.alive || state.reloading || state.healing || state.fireTimer > 0) return;
    const w = getWeaponDef(state.activeWeaponId);
    if (!w) return;

    if (!w.melee) {
      const am = state.ammo[w.id];
      if (am.mag <= 0) {
        sound.playDryFire();
        state.fireTimer = 0.25;
        if (am.reserve > 0) startReload();
        return;
      }
      am.mag--;
      updateHudAmmo();
    }

    state.fireTimer = w.melee && isHeavyMelee ? 0.65 : 60 / w.fireRate;
    sound.playWeaponFire(w.soundType);

    if (w.melee) {
      state.knifeSwingAnim = isHeavyMelee ? 1.35 : 1.0;
    } else {
      state.weaponKickZ = Math.min(0.14, w.recoilKick * 2.1);
      state.weaponKickRot = Math.min(0.28, w.recoilKick * 3.8);
      state.muzzleFlashTimer = 0.048;
      muzzleLight.intensity = w.id === 'm4a1s' ? 0.6 : 2.2;
      const flashMesh = weaponModels[w.id].userData.muzzleFlash;
      if (flashMesh) {
        flashMesh.visible = true;
        flashMesh.rotation.z = Math.random() * Math.PI * 2;
      }
    }

    // Collect all alive ENEMY (TR / FFA) bot hitboxes (friendly fire disabled!)
    const botHitMeshes = [];
    for (let i = 0; i < state.bots.length; i++) {
      if (state.bots[i].alive && state.bots[i].team !== 'ct') {
        botHitMeshes.push(...state.bots[i].hitMeshes);
      }
    }
    const targets = [...mapData.worldMeshes, ...botHitMeshes];
    const spread = computeCurrentSpread(w);

    // Approximate muzzle world start for tracers
    const muzzleStart = new THREE.Vector3(0.18, -0.14, -0.75).applyMatrix4(camera.matrixWorld);
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);

    let hitAnyBot = false;
    let hitAnyHS = false;

    for (let p = 0; p < w.pellets; p++) {
      const forward = new THREE.Vector3(0, 0, -1);
      // Apply spread cone
      if (spread > 0) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * spread;
        forward.x += Math.cos(angle) * r;
        forward.y += Math.sin(angle) * r;
        forward.normalize();
      }
      forward.applyQuaternion(camera.quaternion);

      raycaster.set(camPos, forward);
      raycaster.far = w.range;
      const hits = raycaster.intersectObjects(targets, false);

      let endPoint = camPos.clone().addScaledVector(forward, Math.min(w.range, 70));

      if (hits.length > 0) {
        const hit = hits[0];
        endPoint = hit.point.clone();

        if (hit.object.userData.bot) {
          const bot = hit.object.userData.bot;
          const isHS = hit.object.userData.hitbox === 'head';
          const baseDmg = w.melee && isHeavyMelee ? w.heavyDamage : w.damage;
          const dmg = Math.round(baseDmg * (isHS ? w.hsMultiplier : 1));
          const killed = bot.takeDamage(dmg, state.pos);
          effects.spawnImpact(hit.point, null, true);

          hitAnyBot = true;
          if (isHS) hitAnyHS = true;

          if (killed) {
            onBotKilled(bot, w, isHS);
          }
        } else {
          const normal = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : null;
          effects.spawnImpact(hit.point, normal, false);
        }
      }

      if (!w.melee) {
        effects.spawnTracer(muzzleStart, endPoint, w.id === 'awp' ? 0xffffff : 0xffe082);
      }
    }

    if (hitAnyBot) {
      triggerHitmarker(hitAnyHS);
      if (hitAnyHS) sound.playHeadshot();
      else sound.playHit();
    }

    // Apply smooth temporary recoil kick (auto-recovers smoothly instead of drifting camera permanently)
    if (!w.melee) {
      const crouchFactor = state.crouching ? 0.65 : 1.0;
      const pitchKick = w.recoilKick * 0.45 * crouchFactor;
      const yawKick = (Math.random() - 0.5) * w.recoilHoriz * 0.7 * crouchFactor;
      state.recoilPitchOffset = Math.min(0.16, state.recoilPitchOffset + pitchKick);
      state.recoilYawOffset = Math.max(-0.045, Math.min(0.045, state.recoilYawOffset + yawKick));
      state.recoilBloom = Math.min(0.07, state.recoilBloom + w.recoilSpread * crouchFactor);

      // Unscope AWP briefly after firing bolt-action shot
      if (w.scope && state.scopeLevel > 0) {
        setScope(0);
      }
    }
  }

  function updateTeamAliveLabels() {
    if (state.mode === 'openworld') {
      const aliveTotal = (state.alive ? 1 : 0) + state.bots.filter((b) => b.alive).length;
      if (teamLabelCtEl) teamLabelCtEl.textContent = 'VIVOS';
      if (teamLabelTEl) teamLabelTEl.textContent = 'ABATES';
      scoreCtEl.textContent = String(aliveTotal);
      scoreTEl.textContent = String(state.kills);
    } else if (state.mode === '4v4') {
      const aliveCT = (state.alive ? 1 : 0) + state.bots.filter((b) => b.alive && b.team === 'ct').length;
      const aliveTR = state.bots.filter((b) => b.alive && b.team === 'tr').length;
      if (teamLabelCtEl) teamLabelCtEl.textContent = `CT (${aliveCT}/4)`;
      if (teamLabelTEl) teamLabelTEl.textContent = `TR (${aliveTR}/4)`;
    } else {
      if (teamLabelCtEl) teamLabelCtEl.textContent = 'CT (VOCÊ)';
      if (teamLabelTEl) teamLabelTEl.textContent = 'BOTS (TR)';
    }
  }

  function checkTeamRoundEnd() {
    if (state.roundOver) return;
    if (state.mode === 'openworld') {
      const aliveNPCs = state.bots.filter((b) => b.alive).length;
      updateTeamAliveLabels();
      if (state.alive && aliveNPCs === 0) {
        state.roundOver = true;
        state.roundResetTimer = 5.0;
        sound.playRoundEnd(true);
        showBanner('🏆 VITÓRIA REAL!', `Último sobrevivente com ${state.kills} abates! Reiniciando...`, 4.8, '#2ed573');
        if (voices) voices.speak('kill', 'HQ', { customText: 'Mission complete! Last survivor standing!', force: true, team: 'ct' });
      }
    } else if (state.mode === '4v4') {
      const aliveCT = (state.alive ? 1 : 0) + state.bots.filter((b) => b.alive && b.team === 'ct').length;
      const aliveTR = state.bots.filter((b) => b.alive && b.team === 'tr').length;
      updateTeamAliveLabels();
      if (aliveTR === 0) {
        endRound(true, 'Todos os 4 inimigos foram eliminados!');
      } else if (aliveCT === 0) {
        endRound(false, 'Todo o esquadrão CT foi eliminado!');
      }
    } else if (state.mode === 'classic') {
      const aliveTR = state.bots.filter((b) => b.alive && b.team === 'tr').length;
      if (aliveTR === 0) {
        endRound(true, 'Todos os inimigos foram eliminados!');
      }
    }
  }

  function onBotKilled(bot, weapon, isHS) {
    state.kills++;
    const reward = weapon.melee ? 600 : (isHS ? 450 : 300);
    state.money = Math.min(16000, state.money + reward);
    flashKill();
    addKillfeed('Você', weapon.name, bot.name, isHS, false);
    if (state.mode === 'openworld') {
      lootManager.dropFromBot(bot.pos, bot.weaponId);
    }
    if (voices) {
      const ally = state.bots.find((b) => b.alive && b.team === 'ct');
      voices.speak(isHS ? 'headshot' : 'kill', ally ? ally.name : 'HQ', { team: 'ct', typeCooldown: 4500 });
    }
    updateHudVitals();
    updateScoreboard();

    if (state.mode === 'arsenal') {
      state.scoreCT++;
      scoreCtEl.textContent = state.scoreCT;
      state.botRespawnTimers.push({ bot, timer: 2.5 });
    } else {
      checkTeamRoundEnd();
    }
  }

  function onBotFire(attackerBot, target, muzzleWorld, distToTarget) {
    const distToPlayer = muzzleWorld.distanceTo(state.pos);
    if (distToPlayer < 65) {
      const vol = Math.max(0.06, 1 - distToPlayer / 65);
      sound.playWeaponFire(attackerBot.weaponSound || 'ak47', vol * 0.56);
    }

    const targetCenter = target.isPlayer
      ? new THREE.Vector3(state.pos.x, state.pos.y + state.eyeHeight - 0.25, state.pos.z)
      : new THREE.Vector3(target.pos.x, target.pos.y + 1.15, target.pos.z);

    const dir = new THREE.Vector3().subVectors(targetCenter, muzzleWorld).normalize();

    dir.x += (Math.random() - 0.5) * attackerBot.cfg.accuracy * 2;
    dir.y += (Math.random() - 0.5) * attackerBot.cfg.accuracy * 1.8;
    dir.z += (Math.random() - 0.5) * attackerBot.cfg.accuracy * 2;
    dir.normalize();

    const toTarget = new THREE.Vector3().subVectors(targetCenter, muzzleWorld);
    const proj = toTarget.dot(dir);
    const closestPoint = muzzleWorld.clone().addScaledVector(dir, Math.max(0, proj));
    const missDist = closestPoint.distanceTo(targetCenter);

    if (distToPlayer < 85) {
      const tracerColor = attackerBot.weaponId === 'awp'
        ? 0xffffff
        : (attackerBot.team === 'ct' ? 0x66c2ff : 0xff8a65);
      effects.spawnTracer(muzzleWorld, closestPoint, tracerColor);
    }

    const shotDmg = Math.max(5, Math.round((attackerBot.weaponDmg || 12) * (attackerBot.cfg.dmgScale || 1)));

    if (proj > 0 && missDist < 0.52) {
      if (target.isPlayer && state.alive) {
        applyDamageToPlayer(shotDmg, attackerBot);
      } else if (target.bot && target.bot.alive) {
        const botDmg = Math.round(shotDmg * 1.15);
        const killed = target.bot.takeDamage(botDmg, attackerBot.pos);
        if (distToPlayer < 75) effects.spawnImpact(closestPoint, null, true);
        if (killed) {
          attackerBot.kills++;
          if (state.mode === 'openworld') {
            lootManager.dropFromBot(target.bot.pos, target.bot.weaponId);
          }
          addKillfeed(
            attackerBot.name,
            attackerBot.weaponName,
            target.bot.name,
            false,
            attackerBot.team !== 'ct'
          );
          if (voices && state.mode !== 'openworld') {
            if (target.bot.team === 'ct') {
              voices.speak('allyDown', 'HQ', { team: 'ct', priority: true, typeCooldown: 4000 });
            } else {
              voices.speak('kill', attackerBot.name, { team: 'ct', typeCooldown: 5500 });
            }
          }
          updateScoreboard();
          checkTeamRoundEnd();
        }
      }
    }
  }

  function applyDamageToPlayer(rawDmg, attackerBot) {
    if (!state.alive) return;
    let hpDmg = rawDmg;
    if (state.armor > 0) {
      const absorbed = Math.min(state.armor, Math.ceil(rawDmg * 0.45));
      state.armor -= absorbed;
      hpDmg = Math.max(1, rawDmg - absorbed);
    }
    state.hp = Math.max(0, state.hp - hpDmg);
    sound.playPlayerHurt();
    flashDamage();
    updateHudVitals();

    if (voices && state.hp > 0 && state.hp <= 65) {
      const ally = state.bots.find((b) => b.alive && b.team === 'ct');
      voices.speak('dangerRun', ally ? ally.name : 'HQ', { team: 'ct', priority: true, typeCooldown: 5500 });
    }

    if (state.hp <= 0) {
      state.alive = false;
      state.deaths++;
      attackerBot.kills++;
      setScope(0);
      addKillfeed(attackerBot.name, 'AK-47', 'Você', false, true);
      updateScoreboard();

      if (state.mode === 'openworld') {
        const rank = state.bots.filter((b) => b.alive).length + 1;
        state.roundOver = true;
        state.roundResetTimer = 4.5;
        updateTeamAliveLabels();
        showBanner(`ELIMINADO — #${rank} DE 21`, `${attackerBot.name} (${attackerBot.weaponName}) eliminou você! Nova partida em 4s...`, 4.2, '#ff4757');
      } else if (state.mode === 'arsenal') {
        state.scoreT++;
        scoreTEl.textContent = state.scoreT;
        state.playerRespawnTimer = 2.6;
        showBanner('VOCÊ FOI ABATIDO', 'Renascendo em 2.5 segundos...', 2.5, '#ff4757');
      } else if (state.mode === '4v4') {
        const aliveAllies = state.bots.filter((b) => b.alive && b.team === 'ct').length;
        updateTeamAliveLabels();
        if (aliveAllies > 0) {
          showBanner('VOCÊ FOI ABATIDO', `Acompanhando seus ${aliveAllies} aliado(s) CT...`, 2.6, '#5ea8ff');
        }
        checkTeamRoundEnd();
      } else if (!state.roundOver) {
        endRound(false, `${attackerBot.name} eliminou você!`);
      }
    }
  }

  // === Round & Match Flow ===
  function spawnPlayer() {
    const sp = state.mode === '4v4'
      ? mapData.ctSpawns[0]
      : mapData.ctSpawns[Math.floor(Math.random() * mapData.ctSpawns.length)];
    state.pos.copy(sp);
    state.vel.set(0, 0, 0);
    state.yaw = Math.PI; // Looking South toward Beco Central
    state.pitch = 0;
    state.recoilPitchOffset = 0;
    state.recoilYawOffset = 0;
    state.recoilBloom = 0;
    state.hp = 100;
    state.alive = true;
    state.reloading = false;
    state.healing = false;
    reloadIndicator.classList.remove('active');
    setScope(0);
    if (state.mode === 'arsenal' || state.mode === '4v4') {
      state.armor = 100;
      refillAllAmmo();
    } else if (state.mode === 'openworld') {
      state.armor = 25;
      state.medkits = 1;
      // Aponta para o centro do mapa aberto
      state.yaw = Math.atan2(state.pos.x, state.pos.z);
    }
    updateHudVitals();
    updateHudAmmo();
  }

  function spawnBots() {
    state.bots.forEach((b) => b.destroy());
    state.bots = [];
    state.botRespawnTimers = [];

    if (state.mode === 'openworld') {
      // 20 NPCs inteligentes espalhados pelo mapa grande!
      for (let i = 0; i < 20; i++) {
        const npc = new window.CS3D.TacticalBot(scene, mapData, i, state.difficulty, 'ffa');
        const sp = mapData.tSpawns[i % mapData.tSpawns.length];
        npc.spawn(sp);
        state.bots.push(npc);
      }
    } else if (state.mode === '4v4') {
      for (let i = 0; i < 3; i++) {
        const ally = new window.CS3D.TacticalBot(scene, mapData, i, state.difficulty, 'ct');
        const sp = mapData.ctSpawns[(i + 1) % mapData.ctSpawns.length];
        ally.spawn(sp);
        state.bots.push(ally);
      }
      for (let i = 0; i < 4; i++) {
        const enemy = new window.CS3D.TacticalBot(scene, mapData, i, state.difficulty, 'tr');
        const sp = mapData.tSpawns[i % mapData.tSpawns.length];
        enemy.spawn(sp);
        state.bots.push(enemy);
      }
    } else {
      for (let i = 0; i < state.botCount; i++) {
        const bot = new window.CS3D.TacticalBot(scene, mapData, i, state.difficulty, 'tr');
        const sp = mapData.tSpawns[i % mapData.tSpawns.length];
        bot.spawn(sp);
        state.bots.push(bot);
      }
    }
  }

  function startRound() {
    state.roundOver = false;
    state.roundTime = (state.mode === 'arsenal' || state.mode === 'openworld') ? 900 : 105;
    effects.clearDecals();
    if (state.mode === 'openworld') {
      resetInventory(false);
      lootManager.populate(mapData.lootSpots);
    } else {
      lootManager.clear();
    }
    spawnPlayer();
    spawnBots();
    updateTeamAliveLabels();
    if (state.mode === 'openworld') {
      roundLabelEl.textContent = 'MUNDO ABERTO';
      showBanner('MUNDO ABERTO — 20 NPCs', 'Explore casas e ruas por Armas, Munição, Colete e Kits [H]!', 3.6, '#2ed573');
    } else if (state.mode === 'arsenal') {
      roundLabelEl.textContent = 'ARSENAL LIVRE';
      showBanner('ARSENAL LIVRE — FAVELA', 'Todas as 8 armas liberadas! Suba pelas escadas para o 2º andar', 3.0, '#f5a623');
    } else if (state.mode === '4v4') {
      roundLabelEl.textContent = `4v4 · ROUND ${state.round}`;
      showBanner(`MODO 4v4 — ROUND ${state.round}`, 'Você + 3 aliados CT vs 4 TR na Favela com 2º andar! Tecla V = Rádio', 3.2, '#5ea8ff');
    } else {
      roundLabelEl.textContent = `ROUND ${state.round}`;
      showBanner(`ROUND ${state.round}`, 'Pressione B para comprar armas · Elimine o esquadrão inimigo!', 3.0, '#5ea8ff');
    }
    if (voices) {
      const lead = state.bots.find((b) => b.alive && b.team === 'ct');
      voices.speak('roundStart', lead ? lead.name : 'HQ', { team: 'ct', force: true });
    }
    updateScoreboard();
  }

  function endRound(ctWon, reason) {
    state.roundOver = true;
    state.roundResetTimer = 3.6;
    if (ctWon) {
      state.scoreCT++;
      state.money = Math.min(16000, state.money + 3250);
      showBanner('VITÓRIA DOS CT!', `${reason} (+$3.250)`, 3.4, '#5ea8ff');
    } else {
      state.scoreT++;
      state.money = Math.min(16000, state.money + 1900);
      showBanner('INIMIGOS VENCERAM', `${reason} (+$1.900)`, 3.4, '#f2a93b');
    }
    sound.playRoundEnd(ctWon);
    scoreCtEl.textContent = state.scoreCT;
    scoreTEl.textContent = state.scoreT;
    updateHudVitals();
  }

  function startMatch() {
    const audioCheckbox = document.getElementById('audio-enabled');
    sound.setMuted(audioCheckbox ? !audioCheckbox.checked : false);
    if (!sound.muted) sound.init();
    state.mode = document.querySelector('.mode-btn.selected').dataset.mode;
    setActiveMap(state.mode === 'openworld');
    state.botCount = parseInt(document.getElementById('bot-count').value, 10);
    state.difficulty = document.getElementById('difficulty').value;
    state.sensitivity = parseFloat(document.getElementById('sensitivity').value);

    state.started = true;
    state.paused = false;
    state.buyOpen = false;
    state.round = 1;
    state.scoreCT = 0;
    state.scoreT = 0;
    state.kills = 0;
    state.deaths = 0;
    state.armor = state.mode === 'openworld' ? 25 : 100;
    state.medkits = state.mode === 'openworld' ? 1 : 0;
    state.money = (state.mode === 'arsenal' || state.mode === '4v4') ? 16000 : (state.mode === 'openworld' ? 500 : 1600);
    scoreCtEl.textContent = '0';
    scoreTEl.textContent = '0';
    killfeedEl.innerHTML = '';
    if (medkitCardEl) medkitCardEl.style.display = state.mode === 'openworld' ? 'flex' : 'none';

    resetInventory(state.mode === 'arsenal' || state.mode === '4v4');
    startRound();

    mainMenu.classList.remove('visible');
    pauseMenu.classList.remove('visible');
    buyMenu.classList.remove('visible');
    hud.classList.add('visible');
    lockPointer();
  }

  // === HUD & UI Rendering ===
  function updateHudVitals() {
    hpValEl.textContent = Math.max(0, Math.round(state.hp));
    hpBarEl.style.width = `${Math.max(0, state.hp)}%`;
    hpBarEl.style.background = state.hp > 35 ? '#2ed573' : '#ff4757';
    armorValEl.textContent = Math.max(0, Math.round(state.armor));
    armorBarEl.style.width = `${Math.max(0, state.armor)}%`;
    moneyEl.textContent = `$ ${state.money}`;
    buyMoneyEl.textContent = `$ ${state.money}`;
    if (medkitValEl) medkitValEl.textContent = String(state.medkits);
  }

  function updateHudAmmo() {
    const w = getWeaponDef(state.activeWeaponId);
    if (!w) return;
    activeWeaponNameEl.textContent = w.name;
    if (w.melee) {
      ammoMagEl.textContent = '∞';
      ammoMagEl.classList.remove('low');
      ammoReserveEl.textContent = '';
    } else {
      const am = state.ammo[w.id];
      ammoMagEl.textContent = am.mag;
      ammoMagEl.classList.toggle('low', am.mag <= Math.ceil(w.magSize * 0.25));
      ammoReserveEl.textContent = `/ ${am.reserve}`;
    }
  }

  function renderWeaponList() {
    weaponListEl.innerHTML = '';
    WEAPONS.forEach((w) => {
      const owned = !!state.owned[w.id];
      const active = state.activeWeaponId === w.id;
      const div = document.createElement('div');
      div.className = `weapon-slot ${owned ? 'owned' : 'locked'} ${active ? 'active' : ''}`;
      div.innerHTML = `<span>${w.name}</span><span class="slot-key">${w.slot}</span>`;
      weaponListEl.appendChild(div);
    });
  }

  function renderBuyMenu() {
    const grid = document.getElementById('buy-grid');
    grid.innerHTML = '';
    buyMoneyEl.textContent = `$ ${state.money}`;

    WEAPONS.filter((w) => w.price > 0).forEach((w) => {
      const owned = !!state.owned[w.id];
      const canAfford = state.money >= w.price;
      const btn = document.createElement('button');
      btn.className = `buy-item ${owned ? 'owned' : ''} ${!owned && !canAfford ? 'disabled' : ''}`;
      btn.innerHTML = `
        <div class="buy-cat">${w.category} · Tecla ${w.slot}</div>
        <div class="buy-top">
          <span class="buy-name">${w.name}</span>
          <span class="buy-price">${owned ? 'EQUIPAR' : '$' + w.price}</span>
        </div>
        <div class="buy-stats">${w.desc}</div>
        <div class="buy-stats">Dano: ${w.damage} · Pente: ${w.magSize}/${w.reserveMax}</div>
      `;
      btn.addEventListener('click', () => {
        if (owned) {
          equipWeapon(w.id);
          closeBuyMenu();
        } else if (canAfford) {
          state.money -= w.price;
          state.owned[w.id] = true;
          state.ammo[w.id] = { mag: w.magSize, reserve: w.reserveMax };
          sound.playBuy();
          equipWeapon(w.id, true);
          updateHudVitals();
          renderBuyMenu();
        }
      });
      grid.appendChild(btn);
    });
  }

  function openBuyMenu() {
    if (!state.started) return;
    state.buyOpen = true;
    state.paused = false;
    pauseMenu.classList.remove('visible');
    buyMenu.classList.add('visible');
    renderBuyMenu();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function closeBuyMenu() {
    state.buyOpen = false;
    buyMenu.classList.remove('visible');
    if (state.started && !state.paused) lockPointer();
  }

  function updateScoreboard() {
    let rows = `
      <tr class="sb-row-ct">
        <td>Você (CT)</td>
        <td>CT</td>
        <td>${state.kills}</td>
        <td>${state.deaths}</td>
        <td>${state.alive ? 'Vivo' : 'Abatido'}</td>
      </tr>
    `;
    const ctBots = state.bots.filter((b) => b.team === 'ct');
    const trBots = state.bots.filter((b) => b.team !== 'ct');

    ctBots.forEach((b) => {
      rows += `
        <tr class="sb-row-ct">
          <td>${b.name}</td>
          <td>CT</td>
          <td>${b.kills}</td>
          <td>${b.deaths}</td>
          <td>${b.alive ? 'Vivo' : 'Abatido'}</td>
        </tr>
      `;
    });
    trBots.forEach((b) => {
      const teamTxt = b.team === 'ffa' ? b.weaponName : 'TR';
      rows += `
        <tr class="sb-row-t">
          <td>${b.name}</td>
          <td>${teamTxt}</td>
          <td>${b.kills}</td>
          <td>${b.deaths}</td>
          <td>${b.alive ? (b.isHealing ? 'Curando' : 'Vivo') : 'Abatido'}</td>
        </tr>
      `;
    });
    scoreboardBody.innerHTML = rows;
  }

  function updateCrosshair(spread) {
    const pxGap = Math.round(5 + spread * 420);
    chTop.style.bottom = `${pxGap}px`;
    chBottom.style.top = `${pxGap}px`;
    chLeft.style.right = `${pxGap}px`;
    chRight.style.left = `${pxGap}px`;
    crosshairEl.classList.toggle('locked-target', state.aimAssistLocked);
  }

  // Clean Sticky Aim Assist: slows mouse over enemy & gently tracks ONLY while aiming/firing (zero idle drift)
  function applyAimAssist(dt) {
    state.aimAssistLocked = false;
    state.aimFriction = 1.0;
    if (!state.alive || state.bots.length === 0) return;

    const camPos = new THREE.Vector3(state.pos.x, state.pos.y + state.eyeHeight, state.pos.z);
    const camForward = new THREE.Vector3(
      -Math.sin(state.yaw) * Math.cos(state.pitch),
      Math.sin(state.pitch),
      -Math.cos(state.yaw) * Math.cos(state.pitch)
    ).normalize();

    const maxCone = state.scopeLevel > 0 ? 0.045 : 0.085; // Tight ~4.8 deg cone so it never yanks randomly
    let bestBot = null;
    let bestTargetPos = null;
    let bestAngle = maxCone;

    for (let i = 0; i < state.bots.length; i++) {
      const bot = state.bots[i];
      if (!bot.alive || bot.team === 'ct') continue;

      const chestPos = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.24, bot.pos.z);
      const headPos = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.56, bot.pos.z);
      const dist = camPos.distanceTo(chestPos);
      if (dist > 48 || dist < 1.2) continue;

      const dirChest = chestPos.clone().sub(camPos).normalize();
      const dirHead = headPos.clone().sub(camPos).normalize();
      const angChest = Math.acos(Math.max(-1, Math.min(1, camForward.dot(dirChest))));
      const angHead = Math.acos(Math.max(-1, Math.min(1, camForward.dot(dirHead))));

      const useHead = angHead < angChest * 1.05;
      const candAngle = useHead ? angHead : angChest;
      const candPos = useHead ? headPos : chestPos;

      if (candAngle < bestAngle) {
        const dir = candPos.clone().sub(camPos);
        const len = dir.length();
        raycaster.set(camPos, dir.normalize());
        raycaster.far = len - 0.25;
        const wallHits = raycaster.intersectObjects(mapData.worldMeshes, false);
        if (wallHits.length === 0) {
          bestAngle = candAngle;
          bestBot = bot;
          bestTargetPos = candPos;
        }
      }
    }

    if (!bestBot || !bestTargetPos) return;

    // Aim slowdown (sticky friction) whenever reticle is on/near an enemy
    if (bestAngle < maxCone * 0.72) {
      state.aimAssistLocked = true;
      state.aimFriction = 0.50;
    } else {
      state.aimFriction = 0.75;
    }

    // Gentle magnetic tracking ONLY when actively moving the mouse or firing (never drifts on its own!)
    const activeInput = state.mouseDownLeft || (performance.now() - state.lastMouseMoveTime < 140);
    if (!activeInput) return;

    const toTarget = bestTargetPos.clone().sub(camPos);
    const horizDist = Math.hypot(toTarget.x, toTarget.z);
    const desiredYaw = Math.atan2(-toTarget.x, -toTarget.z);
    const desiredPitch = Math.atan2(toTarget.y, horizDist);

    const dYaw = Math.atan2(Math.sin(desiredYaw - state.yaw), Math.cos(desiredYaw - state.yaw));
    const dPitch = desiredPitch - state.pitch;

    const proximity = 1 - bestAngle / maxCone;
    const pullRate = Math.min(0.18, dt * (1.8 + proximity * 2.4));

    state.yaw += dYaw * pullRate;
    state.pitch = Math.max(-1.48, Math.min(1.48, state.pitch + dPitch * pullRate));
  }

  function getZoneName(x, z, y = 0) {
    if (state.mode === 'openworld') {
      if (Math.hypot(x, z) < 12) return 'PRAÇA CENTRAL (LOOT RARO)';
      if (x > 40 && z > 34) return 'GALPÃO INDUSTRIAL';
      if (x < -12 && z < -12) return 'VILA ALTA (NOROESTE)';
      if (x > 12 && z < -12) return 'BAIRRO DAS LAJES (NORDESTE)';
      if (x < -12 && z > 12) return 'COMUNIDADE (SUDOESTE)';
      if (x > 12 && z > 12) return 'ZONA SUDESTE';
      return 'ESTRADA PRINCIPAL';
    }
    if (y >= 2.5) {
      if (Math.abs(x) < 9.2) return '2º ANDAR — PASSARELA';
      return x > 0 ? '2º ANDAR — LAJE LESTE' : '2º ANDAR — LAJE OESTE';
    }
    if (z < -20) return 'ENTRADA DO MORRO (CT)';
    if (z > 20) return 'TOPO DO MORRO (TR)';
    if (x > 13 && z < -3) return 'LAJE A';
    if (x > 13) return 'ESCADÃO A';
    if (x < -13 && z < -2) return 'PRAÇA B';
    if (x < -13) return 'BECO B';
    return 'BECO CENTRAL';
  }

  function drawRadar() {
    const w = radarCanvas.width;
    const h = radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = state.mode === 'openworld' ? 1.55 : 2.6;

    radarCtx.clearRect(0, 0, w, h);
    radarCtx.fillStyle = '#0d141d';
    radarCtx.fillRect(0, 0, w, h);

    // Subtle radar grid
    radarCtx.strokeStyle = 'rgba(255,255,255,0.06)';
    radarCtx.lineWidth = 1;
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, 42, 0, Math.PI * 2);
    radarCtx.arc(cx, cy, 78, 0, Math.PI * 2);
    radarCtx.stroke();

    radarCtx.save();
    radarCtx.translate(cx, cy);
    // Rotate radar so player always faces UP
    radarCtx.rotate(state.yaw);

    // Draw map geometry relative to player
    mapData.radarBoxes.forEach((b) => {
      const rx = (b.x - state.pos.x) * scale;
      const rz = (b.z - state.pos.z) * scale;
      radarCtx.fillStyle = b.color;
      radarCtx.fillRect(rx, rz, b.w * scale, b.d * scale);
    });

    // Site A & B markers (somente na Favela) ou Loots próximos (Mundo Aberto)
    if (state.mode === 'openworld') {
      for (let i = 0; i < lootManager.items.length; i++) {
        const it = lootManager.items[i];
        const lx = (it.pos.x - state.pos.x) * scale;
        const lz = (it.pos.z - state.pos.z) * scale;
        if (lx * lx + lz * lz > 85 * 85) continue;
        radarCtx.fillStyle = it.color;
        radarCtx.fillRect(lx - 1.8, lz - 1.8, 3.6, 3.6);
      }
    } else {
      radarCtx.font = 'bold 12px Segoe UI';
      radarCtx.textAlign = 'center';
      radarCtx.textBaseline = 'middle';
      radarCtx.fillStyle = '#ff5252';
      radarCtx.fillText('A', (22 - state.pos.x) * scale, (-10 - state.pos.z) * scale);
      radarCtx.fillText('B', (-21 - state.pos.x) * scale, (-8 - state.pos.z) * scale);
    }

    // Draw bots on radar (CT allies = cyan/blue, TR enemies = red)
    state.bots.forEach((b) => {
      if (!b.alive) return;
      const bx = (b.pos.x - state.pos.x) * scale;
      const bz = (b.pos.z - state.pos.z) * scale;
      if (b.team === 'ct') {
        radarCtx.fillStyle = '#5ea8ff';
        radarCtx.beginPath();
        radarCtx.arc(bx, bz, 4.0, 0, Math.PI * 2);
        radarCtx.fill();
        radarCtx.strokeStyle = '#ffffff';
        radarCtx.lineWidth = 1;
        radarCtx.stroke();
      } else {
        radarCtx.fillStyle = b.spottedByPlayer ? '#ff2e43' : 'rgba(255, 110, 80, 0.72)';
        radarCtx.beginPath();
        radarCtx.arc(bx, bz, b.spottedByPlayer ? 4.2 : 3.2, 0, Math.PI * 2);
        radarCtx.fill();
      }
    });

    radarCtx.restore();

    // Player FOV cone + green dot at center
    radarCtx.fillStyle = 'rgba(94, 168, 255, 0.22)';
    radarCtx.beginPath();
    radarCtx.moveTo(cx, cy);
    radarCtx.arc(cx, cy, 34, -Math.PI * 0.75, -Math.PI * 0.25);
    radarCtx.closePath();
    radarCtx.fill();

    radarCtx.fillStyle = '#2ed573';
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    radarCtx.fill();

    radarZoneEl.textContent = getZoneName(state.pos.x, state.pos.z, state.pos.y);
  }

  // === Pointer Lock & Input Listeners ===
  function lockPointer() {
    if (renderer.domElement.requestPointerLock) {
      renderer.domElement.requestPointerLock();
    }
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    if (!locked && state.started && !state.buyOpen) {
      state.paused = true;
      state.mouseDownLeft = false;
      pauseMenu.classList.add('visible');
    } else if (locked) {
      state.paused = false;
      state.lockGraceUntil = performance.now() + 65; // Ignore initial Pointer Lock jump glitch
      pauseMenu.classList.remove('visible');
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== renderer.domElement || !state.alive) return;
    const now = performance.now();
    if (now < state.lockGraceUntil) return;

    // Guard against browser Pointer Lock huge movementX/Y glitch spikes
    if (Math.abs(e.movementX) > 260 || Math.abs(e.movementY) > 260) return;
    const mx = Math.max(-80, Math.min(80, e.movementX));
    const my = Math.max(-80, Math.min(80, e.movementY));
    if (mx === 0 && my === 0) return;

    state.lastMouseMoveTime = now;
    const zoomScale = state.scopeLevel === 2 ? 0.25 : (state.scopeLevel === 1 ? 0.45 : 1.0);
    const sens = 0.0021 * state.sensitivity * zoomScale * state.aimFriction;
    state.yaw -= mx * sens;
    state.pitch = Math.max(-1.48, Math.min(1.48, state.pitch - my * sens));

    // Weapon sway
    state.swayX = Math.max(-0.035, Math.min(0.035, state.swayX - mx * 0.00018));
    state.swayY = Math.max(-0.035, Math.min(0.035, state.swayY + my * 0.00018));
  });

  document.addEventListener('mousedown', (e) => {
    if (!state.started || state.paused || state.buyOpen) return;
    if (document.pointerLockElement !== renderer.domElement) {
      lockPointer();
      return;
    }
    if (!state.alive) return;

    if (e.button === 0) {
      state.mouseDownLeft = true;
      const w = getWeaponDef(state.activeWeaponId);
      if (w && !w.auto && !state.semiShotLocked) {
        fireWeapon(false);
        state.semiShotLocked = true;
      }
    } else if (e.button === 2) {
      const w = getWeaponDef(state.activeWeaponId);
      if (w && w.scope && !state.reloading) {
        const nextLevel = (state.scopeLevel + 1) % 3;
        setScope(nextLevel);
        sound.playScope();
      } else if (w && w.melee) {
        fireWeapon(true); // Heavy knife stab
      }
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      state.mouseDownLeft = false;
      state.semiShotLocked = false;
    }
  });

  document.addEventListener('contextmenu', (e) => e.preventDefault());

  document.addEventListener('wheel', (e) => {
    if (!state.started || state.paused || state.buyOpen || !state.alive) return;
    cycleWeapon(e.deltaY > 0 ? 1 : -1);
  });

  document.addEventListener('keydown', (e) => {
    // Prevent Ctrl+W / Ctrl+R / Ctrl+S browser shortcuts while playing
    if (state.started && (e.ctrlKey || e.code === 'ControlLeft' || e.code === 'ControlRight')) {
      e.preventDefault();
    }

    const wasDown = !!state.keys[e.code];
    state.keys[e.code] = true;

    if (e.code === 'Tab' && state.started) {
      e.preventDefault();
      updateScoreboard();
      scoreboard.classList.add('visible');
    }

    if (!state.started) return;

    if (e.code === 'KeyB') {
      e.preventDefault();
      if (state.buyOpen) closeBuyMenu();
      else openBuyMenu();
      return;
    }

    if (state.paused || state.buyOpen || !state.alive) return;

    // Ctrl starts/toggles sprint (works both by holding Ctrl OR tapping Ctrl!)
    if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && !wasDown) {
      state.sprintHoldStart = performance.now();
      state.sprinting = !state.sprinting;
      if (state.sprinting && state.scopeLevel > 0) setScope(0);
    }

    if (e.code === 'KeyM') {
      sound.setMuted(!sound.muted);
      if (sound.muted && voices) voices.stopAll();
      const audioCheckbox = document.getElementById('audio-enabled');
      if (audioCheckbox) audioCheckbox.checked = !sound.muted;
      showBanner(sound.muted ? 'ÁUDIO DESATIVADO' : 'ÁUDIO ATIVADO', 'Pressione M para alternar', 1.4, '#f5a623');
    }

    if (e.code === 'KeyV' && !wasDown && voices) {
      const aliveAllies = state.bots.filter((b) => b.alive && b.team === 'ct');
      voices.triggerPlayerRadio(aliveAllies);
    }

    if (e.code === 'KeyE' && !wasDown && state.mode === 'openworld' && state.nearbyLoot) {
      pickupLootItem(state.nearbyLoot);
    }
    if (e.code === 'KeyH' && !wasDown && state.mode === 'openworld') {
      startMedkitHeal();
    }
    if (e.code === 'KeyR') startReload();
    if (e.code === 'KeyQ') equipWeapon(state.lastWeaponId);
    if (e.code.startsWith('Digit')) {
      const slot = parseInt(e.code.replace('Digit', ''), 10);
      const w = WEAPONS.find((item) => item.slot === slot);
      if (w && state.owned[w.id]) equipWeapon(w.id);
    }
  });

  document.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      // If held > 280ms, stop sprint when released; if tapped quickly, stay sprinting while moving
      if (performance.now() - state.sprintHoldStart > 280) {
        state.sprinting = false;
      }
    }
    if (e.code === 'Tab') {
      scoreboard.classList.remove('visible');
    }
  });

  // === Menu Buttons ===
  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  const sensInput = document.getElementById('sensitivity');
  const sensVal = document.getElementById('sens-val');
  sensInput.addEventListener('input', () => {
    sensVal.textContent = `${parseFloat(sensInput.value).toFixed(1)}x`;
    state.sensitivity = parseFloat(sensInput.value);
  });

  document.getElementById('btn-play').addEventListener('click', startMatch);
  document.getElementById('btn-resume').addEventListener('click', () => {
    pauseMenu.classList.remove('visible');
    lockPointer();
  });
  document.getElementById('btn-open-buy-from-pause').addEventListener('click', openBuyMenu);
  document.getElementById('btn-restart').addEventListener('click', startMatch);
  document.getElementById('btn-back-menu').addEventListener('click', () => {
    state.started = false;
    state.paused = false;
    state.healing = false;
    lootManager.clear();
    setActiveMap(false);
    hud.classList.remove('visible');
    pauseMenu.classList.remove('visible');
    buyMenu.classList.remove('visible');
    mainMenu.classList.add('visible');
  });
  document.getElementById('btn-close-buy').addEventListener('click', closeBuyMenu);

  document.getElementById('btn-buy-armor').addEventListener('click', () => {
    if (state.armor >= 100 || state.money < 650) return;
    state.money -= 650;
    state.armor = 100;
    sound.playBuy();
    updateHudVitals();
    renderBuyMenu();
  });

  document.getElementById('btn-buy-ammo').addEventListener('click', () => {
    if (state.money < 300) return;
    state.money -= 300;
    refillAllAmmo();
    sound.playBuy();
    updateHudVitals();
    renderBuyMenu();
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // === Main Game Loop ===
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!state.started) {
      // Orbit camera gently over Dust arena on title screen
      const t = now * 0.00018;
      camera.position.set(Math.sin(t) * 26, 13, Math.cos(t) * 26);
      camera.lookAt(0, 1.5, 0);
      renderer.render(scene, camera);
      return;
    }

    if (!state.paused && !state.buyOpen) {
      updateSimulation(dt);
    }

    renderer.render(scene, camera);
  }

  function updateSimulation(dt) {
    const w = getWeaponDef(state.activeWeaponId);

    // Timers & smooth recoil recovery
    if (state.fireTimer > 0) state.fireTimer -= dt;
    if (state.recoilBloom > 0) state.recoilBloom = Math.max(0, state.recoilBloom - dt * 0.11);
    const recoilDecay = Math.pow(0.0006, dt);
    state.recoilPitchOffset *= recoilDecay;
    state.recoilYawOffset *= recoilDecay;
    if (Math.abs(state.recoilPitchOffset) < 0.0002) state.recoilPitchOffset = 0;
    if (Math.abs(state.recoilYawOffset) < 0.0002) state.recoilYawOffset = 0;

    if (state.hitmarkerTimer > 0) {
      state.hitmarkerTimer -= dt;
      if (state.hitmarkerTimer <= 0) hitmarkerEl.classList.remove('show');
    }

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) centerBanner.classList.remove('visible');
    }

    if (state.muzzleFlashTimer > 0) {
      state.muzzleFlashTimer -= dt;
      if (state.muzzleFlashTimer <= 0) {
        muzzleLight.intensity = 0;
        const fm = weaponModels[state.activeWeaponId]?.userData.muzzleFlash;
        if (fm) fm.visible = false;
      }
    }

    // Reload or Medkit heal progress
    if (state.reloading) {
      state.reloadTimer -= dt;
      const pct = Math.min(100, (1 - state.reloadTimer / w.reloadTime) * 100);
      reloadFill.style.width = `${pct}%`;
      if (state.reloadTimer <= 0) finishReload();
    } else if (state.healing) {
      state.healTimer -= dt;
      const pct = Math.min(100, (1 - state.healTimer / 2.2) * 100);
      reloadFill.style.width = `${pct}%`;
      if (state.healTimer <= 0) finishMedkitHeal();
    }

    // Round timer & resets
    if (state.mode === 'openworld') {
      lootManager.update(dt);
      updatePlayerLoot(dt);
      if (state.roundOver) {
        state.roundResetTimer -= dt;
        if (state.roundResetTimer <= 0) {
          state.kills = 0;
          startRound();
        }
      }
    } else if (state.mode === 'classic' || state.mode === '4v4') {
      if (state.roundOver) {
        state.roundResetTimer -= dt;
        if (state.roundResetTimer <= 0) {
          state.round++;
          startRound();
        }
      } else {
        state.roundTime -= dt;
        if (state.roundTime <= 0) {
          state.roundTime = 0;
          endRound(false, 'Tempo esgotado!');
        }
      }
    } else {
      // Arsenal Livre respawns
      if (!state.alive && state.playerRespawnTimer > 0) {
        state.playerRespawnTimer -= dt;
        if (state.playerRespawnTimer <= 0) spawnPlayer();
      }
      for (let i = state.botRespawnTimers.length - 1; i >= 0; i--) {
        state.botRespawnTimers[i].timer -= dt;
        if (state.botRespawnTimers[i].timer <= 0) {
          const bot = state.botRespawnTimers[i].bot;
          const sp = mapData.tSpawns[Math.floor(Math.random() * mapData.tSpawns.length)];
          bot.spawn(sp);
          state.botRespawnTimers.splice(i, 1);
        }
      }
    }

    const mins = Math.floor(Math.max(0, state.roundTime) / 60);
    const secs = Math.floor(Math.max(0, state.roundTime) % 60);
    roundTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    // === Player Movement ===
    if (state.alive) {
      state.crouching = !!state.keys['KeyC'];
      state.walking = !!(state.keys['ShiftLeft'] || state.keys['ShiftRight']);
      const ctrlHeld = !!(state.keys['ControlLeft'] || state.keys['ControlRight']);

      const targetEye = state.crouching ? 1.12 : 1.65;
      state.eyeHeight += (targetEye - state.eyeHeight) * Math.min(1, dt * 14);

      const moveForward = (state.keys['KeyW'] ? 1 : 0) - (state.keys['KeyS'] ? 1 : 0);
      const moveRight = (state.keys['KeyD'] ? 1 : 0) - (state.keys['KeyA'] ? 1 : 0);
      const isMoving = moveForward !== 0 || moveRight !== 0;

      // Cancel toggled sprint if crouching, scoping, or stopped moving (unless holding Ctrl)
      if (state.crouching || state.walking || state.scopeLevel > 0) {
        state.sprinting = false;
      } else if (ctrlHeld) {
        state.sprinting = true;
      } else if (!isMoving) {
        state.sprinting = false;
      }

      const activelySprinting = state.sprinting && (moveForward > 0 || (isMoving && ctrlHeld));
      const sprintBadge = document.getElementById('sprint-badge');
      if (sprintBadge) sprintBadge.classList.toggle('active', activelySprinting);

      const forwardVec = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
      const rightVec = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
      const wishDir = new THREE.Vector3()
        .addScaledVector(forwardVec, moveForward)
        .addScaledVector(rightVec, moveRight);
      if (wishDir.lengthSq() > 0) wishDir.normalize();

      let maxSpeed = 6.2 * (w ? w.moveSpeed : 1.0);
      if (state.crouching) maxSpeed *= 0.52;
      else if (state.walking || state.scopeLevel > 0) maxSpeed *= 0.58;
      else if (activelySprinting) maxSpeed *= 1.52;

      const accel = state.onGround ? 14 : 4;
      state.vel.x += (wishDir.x * maxSpeed - state.vel.x) * Math.min(1, dt * accel);
      state.vel.z += (wishDir.z * maxSpeed - state.vel.z) * Math.min(1, dt * accel);

      if (state.keys['Space'] && state.onGround) {
        state.vel.y = 7.4;
        state.onGround = false;
      }
      state.vel.y -= 21 * dt;

      const playerHeight = state.crouching ? 1.25 : 1.80;
      state.onGround = window.CS3D.resolveMovement(state.pos, state.vel, 0.38, playerHeight, mapData.colliders, dt);

      // Smooth FOV boost when sprinting (unscoped)
      if (state.scopeLevel === 0) {
        const targetFov = activelySprinting ? 85 : 75;
        state.currentFov += (targetFov - state.currentFov) * Math.min(1, dt * 10);
        if (Math.abs(camera.fov - state.currentFov) > 0.05) {
          camera.fov = state.currentFov;
          camera.updateProjectionMatrix();
        }
      }

      // Smooth sprint weapon pose interpolation
      state.sprintAnim += ((activelySprinting && !state.mouseDownLeft ? 1 : 0) - state.sprintAnim) * Math.min(1, dt * 10);

      // Footsteps audio
      const horizSpeed = Math.hypot(state.vel.x, state.vel.z);
      if (state.onGround && horizSpeed > 1.8 && !state.walking && !state.crouching) {
        state.stepTimer -= dt;
        if (state.stepTimer <= 0) {
          sound.playFootstep(activelySprinting);
          state.stepTimer = activelySprinting ? 0.25 : 0.36;
        }
      }

      // Apply subtle aim assist (zero drift when idle)
      applyAimAssist(dt);

      // Update camera transform before shooting so raycasts match exact view
      camera.position.set(state.pos.x, state.pos.y + state.eyeHeight, state.pos.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = state.yaw + state.recoilYawOffset;
      camera.rotation.x = Math.max(-1.48, Math.min(1.48, state.pitch + state.recoilPitchOffset));
      camera.rotation.z = 0;
      camera.updateMatrixWorld();

      // Automatic firing
      if (state.mouseDownLeft && w && w.auto && state.fireTimer <= 0) {
        fireWeapon(false);
        camera.rotation.y = state.yaw + state.recoilYawOffset;
        camera.rotation.x = Math.max(-1.48, Math.min(1.48, state.pitch + state.recoilPitchOffset));
      }

      // Update viewmodel animation (sway, bob, recoil, reload, knife swing, sprint)
      updateViewModel(dt, horizSpeed);

      // Update crosshair dynamic gap
      updateCrosshair(computeCurrentSpread(w));
    } else {
      // Spectator cam on a surviving CT ally in 4v4, otherwise death camera drop
      const aliveAlly = state.mode === '4v4'
        ? state.bots.find((b) => b.alive && b.team === 'ct')
        : null;
      if (aliveAlly) {
        viewModelHolder.visible = false;
        const backX = -Math.sin(aliveAlly.yaw) * 3.4;
        const backZ = -Math.cos(aliveAlly.yaw) * 3.4;
        camera.position.set(aliveAlly.pos.x + backX, aliveAlly.pos.y + 2.4, aliveAlly.pos.z + backZ);
        camera.lookAt(aliveAlly.pos.x, aliveAlly.pos.y + 1.45, aliveAlly.pos.z);
      } else {
        camera.position.set(state.pos.x, state.pos.y + 0.38, state.pos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.z = 0.35;
      }
    }
    if (state.alive) {
      camera.rotation.z = 0;
      if (state.scopeLevel === 0) viewModelHolder.visible = true;
    }

    // Update bots (supports 4v4 CT allies vs TR enemies + Open World 20 FFA intelligent NPCs)
    const playerEyePos = new THREE.Vector3(state.pos.x, state.pos.y + state.eyeHeight, state.pos.z);

    if (state.mode === 'openworld') {
      const allTargets = [];
      if (state.alive) {
        allTargets.push({ isPlayer: true, pos: state.pos, eyePos: playerEyePos });
      }
      for (let i = 0; i < state.bots.length; i++) {
        const b = state.bots[i];
        if (!b.alive) continue;
        allTargets.push({
          isPlayer: false,
          bot: b,
          pos: b.pos,
          eyePos: new THREE.Vector3(b.pos.x, b.pos.y + 1.52, b.pos.z),
        });
      }
      for (let i = 0; i < state.bots.length; i++) {
        const b = state.bots[i];
        b.update(dt, allTargets, raycaster, onBotFire, lootManager, onNpcLootEvent);
      }
    } else {
      const ctTargets = [];
      if (state.alive) {
        ctTargets.push({ isPlayer: true, pos: state.pos, eyePos: playerEyePos });
      }
      const trTargets = [];

      for (let i = 0; i < state.bots.length; i++) {
        const b = state.bots[i];
        if (!b.alive) continue;
        const entry = {
          isPlayer: false,
          bot: b,
          pos: b.pos,
          eyePos: new THREE.Vector3(b.pos.x, b.pos.y + 1.52, b.pos.z),
        };
        if (b.team === 'ct') ctTargets.push(entry);
        else trTargets.push(entry);
      }

      for (let i = 0; i < state.bots.length; i++) {
        const b = state.bots[i];
        const opposing = b.team === 'ct' ? trTargets : ctTargets;
        b.update(dt, opposing, raycaster, onBotFire);

        if (voices && b.alive && b.team === 'tr' && b.spottedByPlayer) {
          if (b.pos.y >= 2.5) {
            const ally = state.bots.find((a) => a.alive && a.team === 'ct');
            voices.speak('enemyUpper', ally ? ally.name : 'HQ', { team: 'ct', typeCooldown: 9000 });
          } else if (Math.random() < 0.015) {
            const ally = state.bots.find((a) => a.alive && a.team === 'ct');
            if (Math.random() < 0.72) {
              voices.speak('enemySpotted', ally ? ally.name : 'HQ', { team: 'ct', typeCooldown: 7500 });
            } else {
              voices.speak('trShout', b.name, { team: 'tr', typeCooldown: 9500 });
            }
          }
        }
      }
    }

    effects.update(dt);
    drawRadar();
  }

  function updateViewModel(dt, horizSpeed) {
    const model = weaponModels[state.activeWeaponId];
    if (!model) return;
    const base = model.userData.basePos;

    // Decay sway & recoil kick
    state.swayX *= Math.pow(0.001, dt);
    state.swayY *= Math.pow(0.001, dt);
    state.weaponKickZ *= Math.pow(0.0002, dt);
    state.weaponKickRot *= Math.pow(0.0004, dt);
    if (state.weaponEquipAnim > 0) state.weaponEquipAnim = Math.max(0, state.weaponEquipAnim - dt * 4.5);
    if (state.knifeSwingAnim > 0) state.knifeSwingAnim = Math.max(0, state.knifeSwingAnim - dt * 5.2);

    // Walk / sprint bob
    let bobX = 0;
    let bobY = 0;
    if (state.onGround && horizSpeed > 0.5) {
      const bobBoost = 1 + state.sprintAnim * 0.75;
      state.bobPhase += dt * (horizSpeed * 1.85);
      bobX = Math.cos(state.bobPhase) * 0.009 * bobBoost;
      bobY = Math.abs(Math.sin(state.bobPhase)) * 0.011 * bobBoost;
    }

    const reloadDip = state.reloading ? Math.sin((state.reloadTimer / getWeaponDef(state.activeWeaponId).reloadTime) * Math.PI) * 0.14 : 0;
    const equipDip = state.weaponEquipAnim * 0.18;
    const swing = Math.sin(state.knifeSwingAnim * Math.PI);
    const sp = state.sprintAnim;

    model.position.set(
      base.x + state.swayX + bobX - swing * 0.14 - sp * 0.045,
      base.y + state.swayY - bobY - reloadDip - equipDip - swing * 0.04 - sp * 0.045,
      base.z + state.weaponKickZ - swing * 0.12 + sp * 0.03
    );

    model.rotation.set(
      state.weaponKickRot - reloadDip * 2.2 - equipDip * 1.8 - swing * 0.85 - sp * 0.24,
      swing * 0.9 + sp * 0.36,
      -state.swayX * 1.4 + swing * 0.4 + sp * 0.18
    );
  }

  // Start render loop
  requestAnimationFrame(animate);
})();
