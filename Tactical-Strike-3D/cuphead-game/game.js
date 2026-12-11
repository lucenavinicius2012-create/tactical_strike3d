(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;   // 960
  const H = canvas.height;  // 540
  const GROUND_Y = 460;

  const STORAGE_KEY = "cupbrawl_save_v1";

  // DOM
  const stageStatusEl = document.getElementById("stage-status");
  const musicBtn = document.getElementById("music-btn");
  const mapBtn = document.getElementById("map-btn");
  const hudEl = document.getElementById("hud");
  const hudHpEl = document.getElementById("hud-hp");
  const hudCardsEl = document.getElementById("hud-cards");
  const hudWeaponEl = document.getElementById("hud-weapon");
  const hudCoinsEl = document.getElementById("hud-coins");
  const hudProgressEl = document.getElementById("hud-progress");

  const bossHudEl = document.getElementById("boss-hud");
  const bossNameEl = document.getElementById("boss-name");
  const bossPhaseEl = document.getElementById("boss-phase");
  const bossBarFill = document.getElementById("boss-bar-fill");

  const splashBanner = document.getElementById("splash-banner");
  const splashText = document.getElementById("splash-text");
  const splashSub = document.getElementById("splash-sub");

  const menuOverlay = document.getElementById("menu-overlay");
  const stageCardsEl = document.getElementById("stage-cards");
  const directBossToggle = document.getElementById("direct-boss-toggle");

  const deathOverlay = document.getElementById("death-overlay");
  const deathQuoteEl = document.getElementById("death-quote");
  const deathBarEl = document.getElementById("death-bar");
  const deathPctEl = document.getElementById("death-percent");
  const retryBtn = document.getElementById("retry-btn");
  const deathMapBtn = document.getElementById("death-map-btn");

  const victoryOverlay = document.getElementById("victory-overlay");
  const victoryBossEl = document.getElementById("victory-boss");
  const resTimeEl = document.getElementById("res-time");
  const resHpEl = document.getElementById("res-hp");
  const resParryEl = document.getElementById("res-parry");
  const resGradeEl = document.getElementById("res-grade");
  const nextStageBtn = document.getElementById("next-stage-btn");
  const victoryMapBtn = document.getElementById("victory-map-btn");

  // Save data (grades)
  function loadSave() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"grades":{}}');
    } catch {
      return { grades: {} };
    }
  }
  const saveData = loadSave();
  function persistSave() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  }

  // Input
  const keys = {};
  let mouseFire = false;
  let musicOn = true;

  // Game state
  let mode = "menu"; // "menu" | "playing" | "dead" | "victory"
  let currentStageIdx = 0;
  let stage = null;
  let inBossArena = false;
  let cameraX = 0;
  let elapsed = 0;
  let stageTimer = 0;
  let hitstop = 0;
  let shakeTimer = 0;
  let shakeMag = 0;
  let splashTimer = 0;
  let coinsCollected = 0;
  let parryCount = 0;

  // Entities
  let player = null;
  let platforms = [];
  let coins = [];
  let enemies = [];
  let boss = null;
  let pBullets = [];
  let eBullets = [];
  let hazards = []; // fire pillars / telegraphs
  let particles = [];
  let superBeam = null;

  // ==========================================
  // PLAYER (XICRINHO)
  // ==========================================
  function createPlayer(startX) {
    return {
      x: startX,
      y: GROUND_Y - 56,
      w: 36,
      h: 56,
      vx: 0,
      vy: 0,
      facing: 1,
      aimX: 1,
      aimY: 0,
      onGround: false,
      ducking: false,
      hp: 3,
      maxHp: 3,
      invuln: 0,
      weapon: "peashooter", // "peashooter" | "spread"
      fireCooldown: 0,
      superMeter: 0, // 0..500 (100 = 1 card, 500 = 5 cards)
      dashTimer: 0,
      dashCooldown: 0,
      airDashReady: true,
      parryWindow: 0,
      runPhase: 0,
      exCooldown: 0,
    };
  }

  // ==========================================
  // STAGE SETUP
  // ==========================================
  function startStage(stageIdx) {
    window.CupAudio.ensure();
    if (musicOn) window.CupAudio.startMusic();

    currentStageIdx = stageIdx;
    stage = window.CUP_STAGES[stageIdx];
    const directBoss = directBossToggle.checked;

    mode = "playing";
    inBossArena = directBoss;
    stageTimer = 0;
    hitstop = 0;
    shakeTimer = 0;
    coinsCollected = 0;
    parryCount = 0;
    pBullets = [];
    eBullets = [];
    hazards = [];
    particles = [];
    superBeam = null;

    platforms = stage.platforms.map((p) => ({ ...p, h: 18 }));
    coins = stage.coins.map((c) => ({ ...c, taken: false, bob: Math.random() * 6 }));
    enemies = directBoss
      ? []
      : stage.enemies.map((e) => ({
          ...e,
          homeX: e.x,
          homeY: e.y,
          w: 44,
          h: 46,
          vx: e.type === "walker" ? 95 : 0,
          vy: 0,
          alive: true,
          hitFlash: 0,
          shootTimer: 1.0 + Math.random() * 1.1,
          phase: Math.random() * 6,
        }));

    boss = {
      ...stage.boss,
      homeX: stage.boss.x,
      homeY: stage.boss.y,
      hp: stage.boss.maxHp,
      phase: 1,
      alive: true,
      active: directBoss,
      hitFlash: 0,
      attackTimer: 1.5,
      subTimer: 0,
      chargeState: "idle", // for clown bumper car
      chargeDir: -1,
      vx: 0,
      vy: 0,
      anim: 0,
    };

    const startX = directBoss ? stage.arenaStartX + 110 : 90;
    player = createPlayer(startX);
    cameraX = directBoss ? stage.arenaStartX : 0;

    menuOverlay.classList.remove("visible");
    deathOverlay.classList.remove("visible");
    victoryOverlay.classList.remove("visible");
    hudEl.classList.remove("hidden");
    mapBtn.classList.remove("hidden");
    bossHudEl.classList.toggle("hidden", !directBoss);
    stageStatusEl.textContent = `${stage.code} — ${stage.name.toUpperCase()}`;

    updateHud();
    showSplash(
      "WALLOP!",
      directBoss ? `CHEFE: ${boss.name}` : `${stage.code}: ${stage.name.toUpperCase()}`,
      1.7
    );
    window.CupAudio.playWallop();
  }

  function showSplash(mainText, subText, duration = 1.6) {
    splashText.textContent = mainText;
    splashSub.textContent = subText;
    splashBanner.classList.remove("hidden");
    splashTimer = duration;
  }

  function addShake(mag, dur) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTimer = Math.max(shakeTimer, dur);
  }

  function spawnParticles(x, y, color, count = 8, speed = 170) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 35,
        r: 3 + Math.random() * 5,
        color,
        life: 0.25 + Math.random() * 0.28,
        maxLife: 0.53,
      });
    }
  }

  // ==========================================
  // STAGE MAP MENU
  // ==========================================
  function renderStageMenu() {
    stageCardsEl.innerHTML = "";
    window.CUP_STAGES.forEach((st, idx) => {
      const grade = saveData.grades[st.id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-card";
      btn.innerHTML = `
        <div class="stage-card-head">
          <span class="stage-num">${st.code}</span>
          <span class="stage-grade">${grade ? `NOTA ${grade}` : "NOVO"}</span>
        </div>
        <h3>${st.name}</h3>
        <p>${st.subtitle}</p>
        <div class="stage-boss-tag">👹 Boss: ${st.bossName}</div>
      `;
      btn.addEventListener("click", () => startStage(idx));
      stageCardsEl.appendChild(btn);
    });
  }

  function openMenu() {
    mode = "menu";
    menuOverlay.classList.add("visible");
    deathOverlay.classList.remove("visible");
    victoryOverlay.classList.remove("visible");
    hudEl.classList.add("hidden");
    bossHudEl.classList.add("hidden");
    mapBtn.classList.add("hidden");
    stageStatusEl.textContent = "SELEÇÃO DE FASES";
    renderStageMenu();
  }

  // ==========================================
  // HUD UPDATES
  // ==========================================
  function updateHud() {
    if (!player || !stage) return;
    hudHpEl.textContent = `HP ${player.hp}`;
    hudHpEl.classList.toggle("low", player.hp <= 1);
    hudWeaponEl.textContent =
      player.weapon === "peashooter" ? "🔵 TIRO RÁPIDO (E)" : "🔴 DISPERSO (E)";
    hudCoinsEl.textContent = `🪙 ${coinsCollected}`;
    hudProgressEl.textContent = inBossArena ? "⚔️ CHEFE" : stage.code;

    // 5 cartas de Super
    hudCardsEl.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const fillPct = Math.max(0, Math.min(100, player.superMeter - i * 100));
      const card = document.createElement("div");
      card.className = `super-card${fillPct >= 100 ? " full" : ""}`;
      card.innerHTML = `<div class="super-card-fill" style="height:${fillPct}%"></div>`;
      hudCardsEl.appendChild(card);
    }

    if (inBossArena && boss) {
      bossHudEl.classList.remove("hidden");
      bossNameEl.textContent = boss.name;
      bossPhaseEl.textContent = `FASE ${boss.phase}`;
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      bossBarFill.style.width = `${pct}%`;
    }
  }

  // ==========================================
  // PLAYER COMBAT (8-WAY AIM, PARRY, EX, SUPER)
  // ==========================================
  function tryJumpOrParry() {
    if (mode !== "playing" || !player) return;

    if (player.onGround) {
      player.vy = -660;
      player.onGround = false;
      player.ducking = false;
      spawnParticles(player.x + player.w / 2, GROUND_Y, "#f5ebd1", 6, 90);
      window.CupAudio.playJump();
      return;
    }

    // No ar: ativa janela de PARRY para projéteis ROSA!
    player.parryWindow = 0.2;
    checkParryImmediate();
  }

  function checkParryImmediate() {
    if (!player || player.parryWindow <= 0) return;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      if (!b.pink) continue;
      const dist = Math.hypot(b.x - px, b.y - py);
      if (dist <= b.r + 36) {
        // PARRY PERFEITO!
        eBullets.splice(i, 1);
        player.vy = -580;
        player.airDashReady = true;
        player.parryWindow = 0;
        player.superMeter = Math.min(500, player.superMeter + 100);
        parryCount++;
        hitstop = 0.08;
        addShake(5, 0.14);
        spawnParticles(b.x, b.y, "#ff6ec7", 16, 220);
        window.CupAudio.playParry();
        updateHud();
        return;
      }
    }
  }

  function tryDash() {
    if (mode !== "playing" || !player) return;
    if (player.dashCooldown > 0 || player.dashTimer > 0) return;
    if (!player.onGround && !player.airDashReady) return;

    if (!player.onGround) player.airDashReady = false;
    player.dashTimer = 0.17;
    player.dashCooldown = 0.42;
    player.vy = 0;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#f5ebd1", 10, 120);
    window.CupAudio.playDash();
  }

  function switchWeapon() {
    if (mode !== "playing" || !player) return;
    player.weapon = player.weapon === "peashooter" ? "spread" : "peashooter";
    updateHud();
  }

  function fireExOrSuper() {
    if (mode !== "playing" || !player || player.exCooldown > 0) return;
    if (player.superMeter < 100) return;

    // 5 cartas cheias -> SUPER RAIO!
    if (player.superMeter >= 500) {
      player.superMeter = 0;
      player.invuln = Math.max(player.invuln, 1.1);
      player.exCooldown = 0.9;
      superBeam = {
        x: player.x + (player.facing > 0 ? player.w : 0),
        y: player.y + player.h * 0.45,
        dir: player.facing,
        timer: 0.65,
        dmgTick: 0,
      };
      hitstop = 0.09;
      addShake(11, 0.55);
      window.CupAudio.playSuperBeam();
      updateHud();
      return;
    }

    // 1 carta -> EX MEGA BLAST
    player.superMeter -= 100;
    player.exCooldown = 0.4;
    const len = Math.hypot(player.aimX, player.aimY) || 1;
    const dx = player.aimX / len;
    const dy = player.aimY / len;

    pBullets.push({
      x: player.x + player.w / 2 + dx * 20,
      y: player.y + (player.ducking ? 24 : 26) + dy * 14,
      vx: dx * 560,
      vy: dy * 560,
      r: 18,
      dmg: 32,
      color: "#ffd166",
      isEx: true,
      pierce: 4,
      life: 1.5,
    });
    addShake(5, 0.14);
    window.CupAudio.playEx();
    updateHud();
  }

  function firePrimary() {
    const len = Math.hypot(player.aimX, player.aimY) || 1;
    const dx = player.aimX / len;
    const dy = player.aimY / len;
    const sx = player.x + player.w / 2 + dx * 22;
    const sy = player.y + (player.ducking ? 28 : 26) + dy * 16;

    if (player.weapon === "peashooter") {
      player.fireCooldown = 0.14;
      pBullets.push({
        x: sx,
        y: sy,
        vx: dx * 760,
        vy: dy * 760,
        r: 7,
        dmg: 8,
        color: "#4cc9f0",
        isEx: false,
        pierce: 1,
        life: 1.2,
      });
    } else {
      // Tiro Disperso (3 projéteis em leque, curto alcance, alto dano)
      player.fireCooldown = 0.2;
      const baseAngle = Math.atan2(dy, dx);
      [-0.22, 0, 0.22].forEach((offset) => {
        const ang = baseAngle + offset;
        pBullets.push({
          x: sx,
          y: sy,
          vx: Math.cos(ang) * 660,
          vy: Math.sin(ang) * 660,
          r: 6,
          dmg: 6.5,
          color: "#ff595e",
          isEx: false,
          pierce: 1,
          life: 0.42,
        });
      });
    }
    window.CupAudio.playShoot(player.weapon);
  }

  function hurtPlayer() {
    if (!player || player.invuln > 0 || player.dashTimer > 0 || mode !== "playing") return;
    player.hp--;
    player.invuln = 1.5;
    addShake(9, 0.28);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#ff4d5a", 14, 190);
    window.CupAudio.playHurt();
    updateHud();

    if (player.hp <= 0) {
      triggerDeath();
    }
  }

  function triggerDeath() {
    mode = "dead";
    let pct = 0;
    if (!inBossArena) {
      pct = Math.min(50, Math.round((player.x / stage.arenaStartX) * 50));
    } else {
      const bossProg = 1 - Math.max(0, boss.hp / boss.maxHp);
      pct = Math.min(99, 50 + Math.round(bossProg * 50));
    }
    const quotes = stage.deathQuotes;
    deathQuoteEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    deathBarEl.style.width = `${pct}%`;
    deathPctEl.textContent = `${pct}% concluído`;
    deathOverlay.classList.add("visible");
  }

  function triggerVictory() {
    mode = "victory";
    boss.alive = false;
    eBullets = [];
    hazards = [];
    hitstop = 0.18;
    addShake(14, 0.5);
    spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ffd166", 36, 300);
    spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ff595e", 24, 240);
    window.CupAudio.playKnockout();
    showSplash("KNOCKOUT!!", `${boss.name} DERROTADO!`, 1.8);

    // Nota estilo Cuphead
    let scorePts = player.hp * 30 + Math.min(3, parryCount) * 10 + (stageTimer < 95 ? 10 : 0);
    let grade = "C";
    if (scorePts >= 115) grade = "A+";
    else if (scorePts >= 95) grade = "A";
    else if (scorePts >= 70) grade = "B";

    const rankOrder = { C: 1, B: 2, A: 3, "A+": 4 };
    const prev = saveData.grades[stage.id];
    if (!prev || rankOrder[grade] > rankOrder[prev]) {
      saveData.grades[stage.id] = grade;
      persistSave();
    }

    setTimeout(() => {
      if (mode !== "victory") return;
      const mins = String(Math.floor(stageTimer / 60)).padStart(2, "0");
      const secs = String(Math.floor(stageTimer % 60)).padStart(2, "0");
      victoryBossEl.textContent = `${boss.name} DERROTADO!`;
      resTimeEl.textContent = `${mins}:${secs}`;
      resHpEl.textContent = `${player.hp}/${player.maxHp}`;
      resParryEl.textContent = String(parryCount);
      resGradeEl.textContent = grade;
      nextStageBtn.classList.toggle("hidden", currentStageIdx >= window.CUP_STAGES.length - 1);
      victoryOverlay.classList.add("visible");
    }, 1500);
  }

  // ==========================================
  // BOSS AI (3 CHEFÕES ÚNICOS MULTI-FASES)
  // ==========================================
  function spawnEnemyBullet(x, y, vx, vy, r, color, opts = {}) {
    eBullets.push({
      x,
      y,
      vx,
      vy,
      r,
      color: opts.pink ? "#ff6ec7" : color,
      pink: !!opts.pink,
      homing: !!opts.homing,
      gravity: opts.gravity || 0,
      bounce: !!opts.bounce,
      life: opts.life || 5.5,
      spin: 0,
      shape: opts.shape || "orb",
    });
  }

  function updateBoss(dt) {
    if (!boss || !boss.alive || !boss.active) return;

    boss.anim += dt;
    if (boss.hitFlash > 0) boss.hitFlash -= dt;

    const hpPct = boss.hp / boss.maxHp;
    const prevPhase = boss.phase;
    if (boss.kind === "devil") {
      boss.phase = hpPct <= 0.32 ? 3 : (hpPct <= 0.65 ? 2 : 1);
    } else {
      boss.phase = hpPct <= 0.5 ? 2 : 1;
    }

    if (boss.phase !== prevPhase) {
      addShake(10, 0.35);
      spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ffd166", 24, 240);
      showSplash(`FASE ${boss.phase}!`, `${boss.name} FICOU FURIOSO!`, 1.3);
      updateHud();
    }

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const bx = boss.x + boss.w / 2;
    const by = boss.y + boss.h / 2;

    boss.attackTimer -= dt;

    // --- BOSS 1: SR. CENOURÃO PSÍQUICO ---
    if (boss.kind === "carrot") {
      boss.y = boss.homeY + Math.sin(boss.anim * 2.6) * 10;

      if (boss.attackTimer <= 0) {
        if (boss.phase === 1) {
          boss.attackTimer = 1.55;
          // Dispara cenourinhas teleguiadas + 1 semente rosa de parry
          for (let i = 0; i < 2; i++) {
            const sx = stage.arenaStartX + 160 + Math.random() * 680;
            spawnEnemyBullet(sx, 20, 0, 125, 13, "#f97316", {
              homing: true,
              shape: "carrot",
              life: 4.5,
            });
          }
          // Terrão quicando ou semente rosa
          const isPink = Math.random() < 0.45;
          spawnEnemyBullet(bx - 40, by + 30, -240 - Math.random() * 110, -240, 13, "#a16207", {
            pink: isPink,
            gravity: 540,
            bounce: true,
            life: 4.2,
          });
        } else {
          // Fase 2: Terceiro olho psíquico dispara anéis energéticos mirados!
          boss.attackTimer = 1.15;
          const ang = Math.atan2(py - (boss.y + 55), px - bx);
          const isPink = Math.random() < 0.35;
          for (let k = -1; k <= 1; k++) {
            const a = ang + k * 0.16;
            spawnEnemyBullet(bx - 10, boss.y + 55, Math.cos(a) * 330, Math.sin(a) * 330, 13, "#38bdf8", {
              pink: isPink && k === 0,
              shape: "ring",
              life: 4.0,
            });
          }
          // Cenourinha extra do alto
          spawnEnemyBullet(stage.arenaStartX + 120 + Math.random() * 640, 20, 0, 145, 13, "#f97316", {
            homing: true,
            shape: "carrot",
            life: 4.2,
          });
        }
      }
    }

    // --- BOSS 2: BEPPI, O PALHAÇO ELÉTRICO ---
    if (boss.kind === "clown") {
      const leftWall = stage.arenaStartX + 20;
      const rightWall = stage.arenaStartX + W - boss.w - 20;

      if (boss.phase === 1) {
        // Fase 1: Carrinho Bate-Bate cruzando a arena!
        if (boss.chargeState === "idle") {
          boss.y = GROUND_Y - boss.h;
          if (boss.attackTimer <= 0) {
            boss.chargeState = "telegraph";
            boss.subTimer = 0.65;
            boss.chargeDir = bx > px ? -1 : 1;
            // Joga 2 bolas de circo (1 rosa!) antes de arrancar
            spawnEnemyBullet(bx, by - 35, boss.chargeDir * 190, -340, 13, "#facc15", {
              pink: true,
              gravity: 560,
              bounce: true,
              life: 4.5,
            });
            spawnEnemyBullet(bx, by - 35, boss.chargeDir * 310, -240, 12, "#ef4444", {
              gravity: 560,
              bounce: true,
              life: 4.2,
            });
          }
        } else if (boss.chargeState === "telegraph") {
          boss.subTimer -= dt;
          if (boss.subTimer <= 0) {
            boss.chargeState = "charging";
            addShake(5, 0.2);
          }
        } else if (boss.chargeState === "charging") {
          boss.x += boss.chargeDir * 560 * dt;
          if (boss.x <= leftWall) {
            boss.x = leftWall;
            boss.chargeState = "idle";
            boss.attackTimer = 1.15;
          } else if (boss.x >= rightWall) {
            boss.x = rightWall;
            boss.chargeState = "idle";
            boss.attackTimer = 1.15;
          }
        }
      } else {
        // Fase 2: Palhaço Balão gigante flutuando no centro e chovendo ferraduras + balões rosa
        const targetX = stage.arenaStartX + W * 0.5 - boss.w / 2 + Math.sin(boss.anim * 1.6) * 210;
        const targetY = 95 + Math.cos(boss.anim * 2.2) * 22;
        boss.x += (targetX - boss.x) * Math.min(1, dt * 4);
        boss.y += (targetY - boss.y) * Math.min(1, dt * 4);

        if (boss.attackTimer <= 0) {
          boss.attackTimer = 1.1;
          const count = 5;
          for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 0.2) + (i / (count - 1)) * (Math.PI * 0.6);
            spawnEnemyBullet(bx, by + 40, Math.cos(ang) * 290, Math.sin(ang) * 290, 12, "#f59e0b", {
              pink: i === 2,
              shape: "star",
              life: 4.2,
            });
          }
        }
      }
    }

    // --- BOSS 3: O DIABÃO DO TINTEIRO (3 FASES!) ---
    if (boss.kind === "devil") {
      boss.y = boss.homeY + Math.sin(boss.anim * 2.4) * 14;

      if (boss.attackTimer <= 0) {
        if (boss.phase === 1) {
          boss.attackTimer = 1.35;
          // Leque de fogo infernal + ficha rosa
          const baseAng = Math.atan2(py - by, px - bx);
          for (let k = -2; k <= 2; k++) {
            const a = baseAng + k * 0.17;
            spawnEnemyBullet(bx - 30, by - 10, Math.cos(a) * 320, Math.sin(a) * 320, 12, "#fb923c", {
              pink: k === 0,
              shape: "orb",
              life: 4.5,
            });
          }
          // Onda rasteira no chão
          spawnEnemyBullet(bx - 40, GROUND_Y - 16, -340, 0, 15, "#ef4444", {
            shape: "orb",
            life: 4.0,
          });
        } else if (boss.phase === 2) {
          boss.attackTimer = 1.4;
          // Pilares de fogo no chão com aviso prévio!
          for (let i = 0; i < 2; i++) {
            const hx = stage.arenaStartX + 90 + Math.random() * 580;
            hazards.push({
              x: hx,
              w: 58,
              warnTimer: 0.95,
              activeTimer: 0.75,
            });
          }
          // Bola teleguiada + orbe rosa
          spawnEnemyBullet(bx - 20, by - 40, -180, -80, 14, "#ff6ec7", {
            pink: true,
            homing: true,
            life: 4.4,
          });
        } else {
          // Fase 3: Chuva frenética de lágrimas de fogo azul & rosa!
          boss.attackTimer = 0.85;
          for (let i = 0; i < 4; i++) {
            const rx = stage.arenaStartX + 60 + Math.random() * 680;
            spawnEnemyBullet(rx, 15, (Math.random() - 0.5) * 60, 260 + Math.random() * 120, 13, "#38bdf8", {
              pink: i === 1,
              shape: "ring",
              life: 3.5,
            });
          }
          const ang = Math.atan2(py - by, px - bx);
          spawnEnemyBullet(bx - 30, by, Math.cos(ang) * 360, Math.sin(ang) * 360, 13, "#f43f5e", {
            life: 3.6,
          });
        }
      }
    }
  }

  // ==========================================
  // UPDATE LOOP
  // ==========================================
  function rectsHit(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function update(dt) {
    elapsed += dt;
    if (splashTimer > 0) {
      splashTimer -= dt;
      if (splashTimer <= 0) splashBanner.classList.add("hidden");
    }
    if (shakeTimer > 0) {
      shakeTimer -= dt;
      if (shakeTimer <= 0) shakeMag = 0;
    }

    if (mode !== "playing") return;

    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }

    stageTimer += dt;

    // --- PLAYER INPUT & PHYSICS ---
    const moveLeft = keys["ArrowLeft"] || keys["KeyA"];
    const moveRight = keys["ArrowRight"] || keys["KeyD"];
    const holdUp = keys["ArrowUp"] || keys["KeyW"];
    const holdDown = keys["ArrowDown"] || keys["KeyS"];
    const lockAim = keys["ShiftLeft"] || keys["ShiftRight"];
    const wantShoot = keys["KeyJ"] || keys["KeyZ"] || mouseFire;

    let dirX = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    let dirY = (holdDown ? 1 : 0) - (holdUp ? 1 : 0);

    if (dirX !== 0) player.facing = dirX;

    // 8 direções de mira
    if (dirX !== 0 || dirY !== 0) {
      if (player.onGround && holdDown && !lockAim && dirX === 0) {
        player.aimX = player.facing;
        player.aimY = 0;
      } else {
        player.aimX = dirX !== 0 ? dirX : (holdUp ? 0 : player.facing);
        player.aimY = dirY;
      }
    } else {
      player.aimX = player.facing;
      player.aimY = 0;
    }

    const prevH = player.h;
    player.ducking = player.onGround && holdDown && !lockAim && player.dashTimer <= 0;
    player.h = player.ducking ? 34 : 56;
    if (player.h !== prevH) {
      player.y += prevH - player.h;
    }

    if (player.invuln > 0) player.invuln -= dt;
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.exCooldown > 0) player.exCooldown -= dt;
    if (player.parryWindow > 0) {
      player.parryWindow -= dt;
      checkParryImmediate();
    }

    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      player.vx = player.facing * 660;
      player.vy = 0;
      if (Math.random() < 0.6) {
        spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#f5ebd1", 1, 40);
      }
    } else {
      player.vx = lockAim || player.ducking ? 0 : dirX * 300;
      player.vy += 1720 * dt;
    }

    const prevBottom = player.y + player.h;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Limites horizontais (travado na arena do boss quando entrar)
    const minX = inBossArena ? stage.arenaStartX + 12 : 12;
    const maxX = inBossArena ? stage.arenaStartX + W - player.w - 12 : stage.arenaStartX + W - 80;
    player.x = Math.max(minX, Math.min(maxX, player.x));

    // Colisão com plataformas (one-way top) e chão
    player.onGround = false;
    if (player.vy >= 0) {
      for (const p of platforms) {
        if (
          player.x + player.w - 6 > p.x &&
          player.x + 6 < p.x + p.w &&
          prevBottom <= p.y + 8 &&
          player.y + player.h >= p.y
        ) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.airDashReady = true;
          break;
        }
      }
    }

    if (player.y + player.h >= GROUND_Y) {
      player.y = GROUND_Y - player.h;
      player.vy = 0;
      player.onGround = true;
      player.airDashReady = true;
    }

    if (Math.abs(player.vx) > 20 && player.onGround) {
      player.runPhase += dt * 15;
    }

    // Atirar
    if (wantShoot && player.fireCooldown <= 0 && player.dashTimer <= 0) {
      firePrimary();
    }

    // Entrada na arena do Boss
    if (!inBossArena && player.x >= stage.arenaStartX + 90) {
      inBossArena = true;
      boss.active = true;
      enemies = []; // limpa inimigos anteriores para focar 100% no Boss!
      showSplash("CHEFE!", boss.name, 1.7);
      window.CupAudio.playWallop();
      updateHud();
    }

    // Câmera suave
    const targetCamX = inBossArena
      ? stage.arenaStartX
      : Math.max(0, Math.min(stage.arenaStartX, player.x - W * 0.35));
    cameraX += (targetCamX - cameraX) * Math.min(1, dt * 8);

    // Moedas
    for (const c of coins) {
      if (c.taken) continue;
      c.bob += dt * 4;
      if (rectsHit(player.x, player.y, player.w, player.h, c.x - 14, c.y - 14, 28, 28)) {
        c.taken = true;
        coinsCollected++;
        player.superMeter = Math.min(500, player.superMeter + 50);
        spawnParticles(c.x, c.y, "#ffd166", 10, 150);
        window.CupAudio.playCoin();
        updateHud();
      }
    }

    // Super Raio ativo
    if (superBeam) {
      superBeam.timer -= dt;
      superBeam.dmgTick -= dt;
      superBeam.x = player.x + (superBeam.dir > 0 ? player.w : 0);
      superBeam.y = player.y + player.h * 0.45;
      const beamX = superBeam.dir > 0 ? superBeam.x : superBeam.x - 900;
      const beamW = 900;
      const beamY = superBeam.y - 42;
      const beamH = 84;

      if (superBeam.dmgTick <= 0) {
        superBeam.dmgTick = 0.08;
        for (const e of enemies) {
          if (e.alive && rectsHit(beamX, beamY, beamW, beamH, e.x, e.y, e.w, e.h)) {
            damageEnemy(e, 24);
          }
        }
        if (boss && boss.alive && boss.active && rectsHit(beamX, beamY, beamW, beamH, boss.x, boss.y, boss.w, boss.h)) {
          damageBoss(18);
        }
      }
      if (superBeam.timer <= 0) superBeam = null;
    }

    // Projéteis do jogador
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      let removed = b.life <= 0 || b.x < cameraX - 60 || b.x > cameraX + W + 60 || b.y < -60 || b.y > H + 60;

      if (!removed) {
        for (const e of enemies) {
          if (!e.alive) continue;
          if (rectsHit(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, e.x, e.y, e.w, e.h)) {
            damageEnemy(e, b.dmg);
            if (!b.isEx) player.superMeter = Math.min(500, player.superMeter + 6);
            b.pierce--;
            if (b.pierce <= 0) {
              removed = true;
              break;
            }
          }
        }
      }

      if (!removed && boss && boss.alive && boss.active) {
        if (rectsHit(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, boss.x, boss.y, boss.w, boss.h)) {
          damageBoss(b.dmg);
          if (!b.isEx) player.superMeter = Math.min(500, player.superMeter + 5);
          b.pierce--;
          if (b.pierce <= 0) removed = true;
        }
      }

      if (removed) pBullets.splice(i, 1);
    }

    // Inimigos do trecho Run-and-Gun
    for (const e of enemies) {
      if (!e.alive) continue;
      e.phase += dt * 4;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      const distToPlayer = Math.abs(e.x - player.x);
      if (distToPlayer > W * 0.9) continue;

      if (e.type === "walker") {
        e.x += e.vx * dt;
        if (Math.abs(e.x - e.homeX) > e.patrol) e.vx *= -1;
        e.y = GROUND_Y - e.h;
      } else if (e.type === "flyer") {
        e.x = e.homeX + Math.sin(e.phase * 0.7) * 90;
        e.y = e.homeY + Math.cos(e.phase * 1.4) * 34;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && distToPlayer < 520) {
          e.shootTimer = 2.0;
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          spawnEnemyBullet(e.x + e.w / 2, e.y + e.h / 2, Math.cos(ang) * 240, Math.sin(ang) * 240, 10, "#facc15", {
            pink: Math.random() < 0.45,
          });
        }
      } else if (e.type === "shooter") {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && distToPlayer < 580) {
          e.shootTimer = 1.75;
          const dir = player.x < e.x ? -1 : 1;
          spawnEnemyBullet(e.x + e.w / 2, e.y + 18, dir * 285, -35, 11, "#84cc16", {
            pink: Math.random() < 0.5,
          });
        }
      }

      if (rectsHit(player.x + 4, player.y + 4, player.w - 8, player.h - 6, e.x + 4, e.y + 4, e.w - 8, e.h - 8)) {
        hurtPlayer();
      }
    }

    // Atualizar Boss
    updateBoss(dt);
    if (boss && boss.alive && boss.active) {
      if (rectsHit(player.x + 5, player.y + 5, player.w - 10, player.h - 8, boss.x + 10, boss.y + 10, boss.w - 20, boss.h - 14)) {
        hurtPlayer();
      }
    }

    // Hazards (Pilares de fogo do Diabão)
    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      if (hz.warnTimer > 0) {
        hz.warnTimer -= dt;
      } else {
        hz.activeTimer -= dt;
        if (rectsHit(player.x + 4, player.y + 4, player.w - 8, player.h - 8, hz.x, 80, hz.w, GROUND_Y - 80)) {
          hurtPlayer();
        }
        if (hz.activeTimer <= 0) hazards.splice(i, 1);
      }
    }

    // Projéteis inimigos
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.life -= dt;
      b.spin += dt * 7;

      if (b.homing) {
        const ang = Math.atan2(player.y + player.h / 2 - b.y, player.x + player.w / 2 - b.x);
        b.vx += (Math.cos(ang) * 230 - b.vx) * Math.min(1, dt * 2.2);
        b.vy += (Math.sin(ang) * 230 - b.vy) * Math.min(1, dt * 2.2);
      }
      if (b.gravity) b.vy += b.gravity * dt;

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.bounce && b.y + b.r >= GROUND_Y) {
        b.y = GROUND_Y - b.r;
        b.vy = -Math.abs(b.vy) * 0.78;
      }

      if (rectsHit(player.x + 5, player.y + 5, player.w - 10, player.h - 10, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2)) {
        if (b.pink && player.parryWindow > 0) {
          checkParryImmediate();
          continue;
        }
        eBullets.splice(i, 1);
        hurtPlayer();
        continue;
      }

      if (b.life <= 0 || b.x < cameraX - 100 || b.x > cameraX + W + 100 || b.y > H + 80) {
        eBullets.splice(i, 1);
      }
    }

    // Partículas
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    updateHud();
  }

  function damageEnemy(e, dmg) {
    e.hp -= dmg;
    e.hitFlash = 0.08;
    window.CupAudio.playHitEnemy();
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#fff8e7", 4, 110);
    if (e.hp <= 0) {
      e.alive = false;
      spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#ffd166", 14, 190);
      addShake(3, 0.1);
    }
  }

  function damageBoss(dmg) {
    if (!boss || !boss.alive) return;
    boss.hp -= dmg;
    boss.hitFlash = 0.07;
    window.CupAudio.playHitEnemy();
    spawnParticles(boss.x + boss.w * 0.3, boss.y + Math.random() * boss.h, "#fff8e7", 3, 120);
    if (boss.hp <= 0) {
      boss.hp = 0;
      triggerVictory();
    }
  }

  // ==========================================
  // CARTOON 1930 RENDERER
  // ==========================================
  function drawPieEye(x, y, r, lookX = 1) {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupila estilo "pie-cut" dos anos 1930
    const px = x + lookX * (r * 0.28);
    ctx.fillStyle = "#1a1410";
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.arc(px, y, r * 0.56, 0.35, Math.PI * 1.9);
    ctx.closePath();
    ctx.fill();
  }

  function drawBackground() {
    const th = stage ? stage.theme : window.CUP_STAGES[0].theme;
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, th.skyTop);
    grad.addColorStop(1, th.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GROUND_Y);

    // Nuvens / cenário distante em parallax
    ctx.fillStyle = "rgba(255, 248, 231, 0.55)";
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 230 - cameraX * 0.15) % (W + 240) + (W + 240)) % (W + 240) - 120;
      const cy = 65 + (i % 3) * 38;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 10, 30, 0, Math.PI * 2);
      ctx.arc(cx + 54, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Colinas / Tendas de Circo / Cortinas do Cassino
    ctx.fillStyle = th.hillBack;
    for (let i = -1; i < 6; i++) {
      const hx = i * 260 - ((cameraX * 0.25) % 260);
      ctx.beginPath();
      ctx.arc(hx + 130, GROUND_Y, 170, Math.PI, 0);
      ctx.fill();
    }

    ctx.fillStyle = th.hillFront;
    for (let i = -1; i < 7; i++) {
      const hx = i * 210 - ((cameraX * 0.45) % 210);
      ctx.beginPath();
      ctx.arc(hx + 105, GROUND_Y + 25, 130, Math.PI, 0);
      ctx.fill();
    }

    // Chão com contorno de nanquim grosso
    ctx.fillStyle = th.groundBody;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = th.groundTop;
    ctx.fillRect(0, GROUND_Y, W, 22);
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(W, GROUND_Y);
    ctx.stroke();

    // Detalhes no chão
    ctx.fillStyle = "rgba(26, 20, 16, 0.22)";
    for (let i = -1; i < 14; i++) {
      const gx = i * 90 - (cameraX % 90);
      ctx.fillRect(gx, GROUND_Y + 34, 34, 8);
    }
  }

  function drawPlatforms() {
    const th = stage.theme;
    for (const p of platforms) {
      const sx = p.x - cameraX;
      if (sx + p.w < -20 || sx > W + 20) continue;
      ctx.fillStyle = th.platBody;
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(sx, p.y, p.w, p.h, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = th.platTop;
      ctx.fillRect(sx + 3, p.y + 2, p.w - 6, 7);
    }
  }

  function drawCoins() {
    for (const c of coins) {
      if (c.taken) continue;
      const sx = c.x - cameraX;
      const sy = c.y + Math.sin(c.bob) * 5;
      if (sx < -30 || sx > W + 30) continue;
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#b45309";
      ctx.font = "900 13px Trebuchet MS";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("¢", sx, sy + 1);
    }
  }

  function drawPlayer() {
    if (!player) return;
    if (player.invuln > 0 && Math.floor(elapsed * 22) % 2 === 0) return;

    const sx = player.x - cameraX + player.w / 2;
    const sy = player.y + player.h;
    const dir = player.facing;

    ctx.save();
    ctx.translate(sx, sy);

    // Sombra no chão
    ctx.fillStyle = "rgba(26, 20, 16, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pernas estilo rubber-hose
    const legSwing = player.onGround && Math.abs(player.vx) > 20 ? Math.sin(player.runPhase) * 8 : 0;
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, -18);
    ctx.lineTo(-8 + legSwing, -3);
    ctx.moveTo(6, -18);
    ctx.lineTo(8 - legSwing, -3);
    ctx.stroke();

    // Sapatos marrons
    ctx.fillStyle = "#8c4a27";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-8 + legSwing, -3, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(8 - legSwing, -3, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bodyH = player.ducking ? 26 : 44;

    // Shorts vermelhos + torso preto
    ctx.fillStyle = "#1a1410";
    ctx.beginPath();
    ctx.roundRect(-11, -bodyH + 12, 22, bodyH - 22, 6);
    ctx.fill();

    ctx.fillStyle = "#d6362f";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-12, -22, 24, 11, 4);
    ctx.fill();
    ctx.stroke();

    // Cabeça de xícara (porcelana branca)
    const headY = -bodyH + 2;
    // Alça da xícara atrás
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-dir * 14, headY + 2, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#fff8e7";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Canudo listrado vermelho e branco
    ctx.save();
    ctx.translate(-dir * 5, headY - 12);
    ctx.rotate(-dir * 0.35);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -14, 8, 16);
    ctx.strokeRect(-4, -14, 8, 16);
    ctx.fillStyle = "#d6362f";
    ctx.fillRect(-3, -10, 6, 4);
    ctx.fillRect(-3, -3, 6, 3);
    ctx.restore();

    // Corpo da xícara
    ctx.fillStyle = "#fff8e7";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-15, headY - 12, 30, 25, [4, 4, 12, 12]);
    ctx.fill();
    ctx.stroke();

    // Narizinho vermelho + olhos pie-cut
    drawPieEye(dir * 2, headY - 2, 6, dir);
    drawPieEye(dir * 10, headY - 2, 5.5, dir);
    ctx.fillStyle = "#d6362f";
    ctx.beginPath();
    ctx.arc(dir * 6, headY + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Braço com luva branca apontando na direção da mira
    const aimAng = Math.atan2(player.aimY, player.aimX);
    const gx = Math.cos(aimAng) * 20;
    const gy = -bodyH * 0.52 + Math.sin(aimAng) * 18;
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(dir * 6, -bodyH * 0.55);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(gx, gy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Halo rosa visual quando der Parry no ar
    if (player.parryWindow > 0) {
      ctx.strokeStyle = "#ff6ec7";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -bodyH / 2, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEnemies() {
    for (const e of enemies) {
      if (!e.alive) continue;
      const sx = e.x - cameraX;
      if (sx + e.w < -40 || sx > W + 40) continue;
      const cx = sx + e.w / 2;
      const cy = e.y + e.h / 2;
      const bounce = Math.sin(e.phase * 1.5) * 3;

      ctx.save();
      ctx.translate(cx, cy + bounce);

      const flash = e.hitFlash > 0;
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 3;

      if (e.style === "onion" || e.style === "clown" || e.style === "dice") {
        ctx.fillStyle = flash
          ? "#ffffff"
          : e.style === "onion"
          ? "#c084fc"
          : e.style === "clown"
          ? "#f97316"
          : "#f8fafc";
        ctx.beginPath();
        if (e.style === "dice") ctx.roundRect(-20, -20, 40, 40, 8);
        else ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPieEye(-7, -4, 6, e.vx >= 0 ? 1 : -1);
        drawPieEye(7, -4, 6, e.vx >= 0 ? 1 : -1);
      } else if (e.style === "bee" || e.style === "balloon" || e.style === "chip") {
        // Asinhas animadas
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        const wingY = Math.sin(elapsed * 26) * 6;
        ctx.beginPath();
        ctx.ellipse(-12, -16 + wingY, 10, 6, -0.4, 0, Math.PI * 2);
        ctx.ellipse(12, -16 - wingY, 10, 6, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = flash
          ? "#ffffff"
          : e.style === "bee"
          ? "#facc15"
          : e.style === "balloon"
          ? "#f43f5e"
          : "#ef4444";
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawPieEye(-6, -2, 5.5, -1);
        drawPieEye(6, -2, 5.5, -1);
      } else {
        // Plant / Cannon / Imp (shooters)
        ctx.fillStyle = flash
          ? "#ffffff"
          : e.style === "plant"
          ? "#22c55e"
          : e.style === "cannon"
          ? "#334155"
          : "#dc2626";
        ctx.beginPath();
        ctx.roundRect(-21, -22, 42, 44, 12);
        ctx.fill();
        ctx.stroke();
        drawPieEye(-7, -6, 6, -1);
        drawPieEye(7, -6, 6, -1);
        ctx.fillStyle = "#1a1410";
        ctx.beginPath();
        ctx.arc(0, 10, 7, 0, Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBoss() {
    if (!boss || !boss.alive || !boss.active) return;
    const sx = boss.x - cameraX;
    const sy = boss.y;
    const cx = sx + boss.w / 2;
    const cy = sy + boss.h / 2;
    const flash = boss.hitFlash > 0;

    ctx.save();
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 4;

    if (boss.kind === "carrot") {
      // Folhas verdes no topo
      ctx.fillStyle = flash ? "#fff" : "#22c55e";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + i * 22, sy + 6, 16, 36, i * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Corpo cônico gigante da cenoura
      ctx.fillStyle = flash ? "#fff" : "#f97316";
      ctx.beginPath();
      ctx.moveTo(sx + 10, sy + 24);
      ctx.quadraticCurveTo(cx, sy - 6, sx + boss.w - 10, sy + 24);
      ctx.lineTo(cx + 36, sy + boss.h);
      ctx.lineTo(cx - 36, sy + boss.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Terceiro olho psíquico na Fase 2!
      if (boss.phase >= 2) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(cx, sy + 56, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.arc(cx, sy + 56, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      drawPieEye(cx - 24, sy + 102, 15, -1);
      drawPieEye(cx + 24, sy + 102, 15, -1);

      // Sorriso maligno
      ctx.fillStyle = "#1a1410";
      ctx.beginPath();
      ctx.arc(cx, sy + 145, 28, 0, Math.PI);
      ctx.fill();
    } else if (boss.kind === "clown") {
      if (boss.phase === 1) {
        // Carrinho Bate-Bate
        ctx.fillStyle = flash ? "#fff" : "#ef4444";
        ctx.beginPath();
        ctx.roundRect(sx, sy + 58, boss.w, 64, 24);
        ctx.fill();
        ctx.stroke();
        // Para-choque preto
        ctx.fillStyle = "#1a1410";
        ctx.fillRect(sx - 6, sy + 104, boss.w + 12, 22);
        // Cabeça do Palhaço
        ctx.fillStyle = flash ? "#fff" : "#fff8e7";
        ctx.beginPath();
        ctx.arc(cx, sy + 42, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Palhaço Balão Gigante Fase 2
        ctx.fillStyle = flash ? "#fff" : "#f43f5e";
        ctx.beginPath();
        ctx.arc(cx, cy, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Nariz vermelho + olhos
      drawPieEye(cx - 16, sy + 36, 11, boss.chargeDir);
      drawPieEye(cx + 16, sy + 36, 11, boss.chargeDir);
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(cx, sy + 48, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (boss.chargeState === "telegraph") {
        ctx.fillStyle = "#ffd166";
        ctx.font = "900 22px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText("CUIDADO!!", cx, sy - 12);
      }
    } else if (boss.kind === "devil") {
      // Chifres curvos
      ctx.fillStyle = flash ? "#fff" : "#f5ebd1";
      ctx.beginPath();
      ctx.moveTo(cx - 34, sy + 36);
      ctx.quadraticCurveTo(cx - 68, sy - 26, cx - 20, sy - 14);
      ctx.lineTo(cx - 14, sy + 30);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 34, sy + 36);
      ctx.quadraticCurveTo(cx + 68, sy - 26, cx + 20, sy - 14);
      ctx.lineTo(cx + 14, sy + 30);
      ctx.fill();
      ctx.stroke();

      // Corpo peludo escuro do Diabão
      ctx.fillStyle = flash ? "#fff" : "#1f1924";
      ctx.beginPath();
      ctx.roundRect(sx + 12, sy + 26, boss.w - 24, boss.h - 26, 48);
      ctx.fill();
      ctx.stroke();

      // Olhos amarelos brilhantes (vermelhos na Fase 3!)
      const eyeBg = boss.phase >= 3 ? "#ef4444" : "#facc15";
      ctx.fillStyle = eyeBg;
      ctx.beginPath();
      ctx.ellipse(cx - 26, sy + 86, 18, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, sy + 86, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1a1410";
      ctx.beginPath();
      ctx.arc(cx - 30, sy + 88, 8, 0, Math.PI * 2);
      ctx.arc(cx + 22, sy + 88, 8, 0, Math.PI * 2);
      ctx.fill();

      // Sorriso afiado
      ctx.fillStyle = "#f5ebd1";
      ctx.beginPath();
      ctx.arc(cx, sy + 142, 34, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBulletsAndHazards() {
    // Hazards (pilares de fogo)
    for (const hz of hazards) {
      const sx = hz.x - cameraX;
      if (hz.warnTimer > 0) {
        const pulse = 0.3 + 0.3 * Math.sin(elapsed * 24);
        ctx.fillStyle = `rgba(255, 80, 50, ${pulse})`;
        ctx.fillRect(sx, 80, hz.w, GROUND_Y - 80);
        ctx.fillStyle = "#ffd166";
        ctx.font = "900 22px Trebuchet MS";
        ctx.textAlign = "center";
        ctx.fillText("!", sx + hz.w / 2, GROUND_Y - 16);
      } else {
        const grad = ctx.createLinearGradient(sx, 0, sx + hz.w, 0);
        grad.addColorStop(0, "#dc2626");
        grad.addColorStop(0.5, "#fde047");
        grad.addColorStop(1, "#dc2626");
        ctx.fillStyle = grad;
        ctx.fillRect(sx, 70, hz.w, GROUND_Y - 70);
      }
    }

    // Super Raio
    if (superBeam) {
      const bx = (superBeam.dir > 0 ? superBeam.x : superBeam.x - 900) - cameraX;
      const by = superBeam.y - 40;
      ctx.save();
      ctx.fillStyle = "rgba(76, 201, 240, 0.85)";
      ctx.fillRect(bx, by, 900, 80);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx, by + 20, 900, 40);
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 4;
      ctx.strokeRect(bx, by, 900, 80);
      ctx.restore();
    }

    // Tiros do jogador
    for (const b of pBullets) {
      const sx = b.x - cameraX;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tiros inimigos (ROSA = PARRY!)
    for (const b of eBullets) {
      const sx = b.x - cameraX;
      ctx.save();
      ctx.translate(sx, b.y);
      ctx.rotate(b.spin);
      ctx.fillStyle = b.color;
      ctx.strokeStyle = b.pink ? "#ffffff" : "#1a1410";
      ctx.lineWidth = b.pink ? 3.5 : 2.5;

      if (b.shape === "carrot") {
        ctx.beginPath();
        ctx.moveTo(0, b.r + 6);
        ctx.lineTo(-b.r * 0.8, -b.r);
        ctx.lineTo(b.r * 0.8, -b.r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (b.shape === "ring") {
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Partículas
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = "#1a1410";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x - cameraX, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawVintageFilmOverlay() {
    // Vinheta retrô de cinema anos 1930
    const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.65);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(26, 16, 10, 0.34)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Risco ocasional de película antiga
    if (Math.random() < 0.08) {
      const rx = Math.random() * W;
      ctx.strokeStyle = "rgba(255, 248, 220, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + (Math.random() - 0.5) * 8, H);
      ctx.stroke();
    }
  }

  function render() {
    ctx.save();
    if (shakeTimer > 0 && shakeMag > 0) {
      ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    }

    drawBackground();
    if (stage) {
      drawPlatforms();
      drawCoins();
      drawEnemies();
      drawBoss();
      drawPlayer();
      drawBulletsAndHazards();
    }
    ctx.restore();

    drawVintageFilmOverlay();
  }

  // ==========================================
  // EVENTS & MAIN LOOP
  // ==========================================
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(code)) {
      e.preventDefault();
    }
    keys[code] = true;

    if (e.repeat) return;

    if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
      tryJumpOrParry();
    } else if (code === "KeyK" || code === "KeyC") {
      tryDash();
    } else if (code === "KeyE" || code === "Tab") {
      switchWeapon();
    } else if (code === "KeyX" || code === "KeyL" || code === "KeyV") {
      fireExOrSuper();
    } else if (code === "KeyR" && mode === "dead") {
      startStage(currentStageIdx);
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button === 0) mouseFire = true;
    if (e.button === 2) tryDash();
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) mouseFire = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  musicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    window.CupAudio.setMusicEnabled(musicOn);
    musicBtn.textContent = musicOn ? "🎵 Música: ON" : "🔇 Música: OFF";
  });

  mapBtn.addEventListener("click", openMenu);
  retryBtn.addEventListener("click", () => startStage(currentStageIdx));
  deathMapBtn.addEventListener("click", openMenu);
  victoryMapBtn.addEventListener("click", openMenu);
  nextStageBtn.addEventListener("click", () => {
    if (currentStageIdx + 1 < window.CUP_STAGES.length) {
      startStage(currentStageIdx + 1);
    }
  });

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  renderStageMenu();
  requestAnimationFrame(loop);
})();
