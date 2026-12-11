(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("score");
  const highScoreEl = document.getElementById("high-score");
  const finalScoreEl = document.getElementById("final-score");
  const newRecordBadge = document.getElementById("new-record-badge");
  const startOverlay = document.getElementById("start-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const startBtn = document.getElementById("start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const muteBtn = document.getElementById("mute-btn");

  // Dimensões lógicas do canvas
  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GROUND_Y = HEIGHT - 54;

  // Configurações físicas
  const GRAVITY = 2350;
  const JUMP_VELOCITY = -760;
  const FAST_FALL_GRAVITY = 4800;
  const BASE_SPEED = 410;
  const MAX_SPEED = 880;
  const SPEED_ACCELERATION = 10; // px/s por segundo

  const STORAGE_KEY = "dino_runner_high_score_v1";

  // Estado do jogo
  let gameState = "idle"; // "idle" | "playing" | "paused" | "gameover"
  let speed = BASE_SPEED;
  let score = 0;
  let highScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let lastMilestone = 0;
  let nightMode = false;
  let nightBlend = 0; // 0 = dia, 1 = noite
  let elapsed = 0;
  let lastTimestamp = 0;

  // Controles ativos
  const keys = {
    jumpHeld: false,
    duckHeld: false,
  };

  // Áudio retrô com Web Audio API (sem arquivos externos)
  let audioCtx = null;
  let isMuted = false;

  function ensureAudio() {
    if (!audioCtx && !isMuted) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = "square", volume = 0.08, endFreq = null) {
    if (isMuted) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playJumpSound() {
    playTone(320, 0.11, "square", 0.06, 560);
  }

  function playMilestoneSound() {
    playTone(660, 0.08, "square", 0.06);
    setTimeout(() => playTone(880, 0.14, "square", 0.06), 85);
  }

  function playHitSound() {
    playTone(210, 0.22, "sawtooth", 0.09, 65);
  }

  // Jogador (Dino)
  const player = {
    x: 86,
    standW: 44,
    standH: 52,
    duckW: 58,
    duckH: 30,
    y: GROUND_Y - 52,
    vy: 0,
    onGround: true,
    ducking: false,
    legTimer: 0,
    legFrame: 0,

    get width() {
      return this.ducking && this.onGround ? this.duckW : this.standW;
    },

    get height() {
      return this.ducking && this.onGround ? this.duckH : this.standH;
    },

    reset() {
      this.ducking = false;
      this.y = GROUND_Y - this.standH;
      this.vy = 0;
      this.onGround = true;
      this.legTimer = 0;
      this.legFrame = 0;
    },

    jump() {
      if (!this.onGround) return;
      this.vy = JUMP_VELOCITY;
      this.onGround = false;
      this.ducking = false;
      spawnDust(this.x + 14, GROUND_Y, 6);
      playJumpSound();
    },

    getHitbox() {
      // Hitbox levemente menor que o desenho para colisões mais justas
      return {
        x: this.x + 8,
        y: this.y + 6,
        w: this.width - 16,
        h: this.height - 10,
      };
    },
  };

  // Listas de entidades
  let obstacles = [];
  let spawnTimer = 0.9;
  let particles = [];
  let clouds = [];
  let stars = [];
  let hills = [];
  let groundPebbles = [];

  function initEnvironment() {
    clouds = Array.from({ length: 5 }, (_, i) => ({
      x: i * 210 + Math.random() * 80,
      y: 36 + Math.random() * 75,
      scale: 0.75 + Math.random() * 0.55,
      speedFactor: 0.12 + Math.random() * 0.08,
    }));

    stars = Array.from({ length: 28 }, () => ({
      x: Math.random() * WIDTH,
      y: 16 + Math.random() * 140,
      r: Math.random() > 0.7 ? 2 : 1.2,
      phase: Math.random() * Math.PI * 2,
    }));

    hills = Array.from({ length: 6 }, (_, i) => ({
      x: i * 220,
      w: 240 + Math.random() * 110,
      h: 35 + Math.random() * 45,
    }));

    groundPebbles = Array.from({ length: 34 }, () => ({
      x: Math.random() * WIDTH,
      y: GROUND_Y + 8 + Math.random() * 34,
      w: 3 + Math.random() * 8,
      h: 2,
    }));
  }

  function spawnDust(x, y, count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y - Math.random() * 4,
        vx: -80 - Math.random() * 110,
        vy: -25 - Math.random() * 85,
        size: 2.5 + Math.random() * 3,
        life: 0.32 + Math.random() * 0.2,
        maxLife: 0.52,
      });
    }
  }

  function spawnObstacle() {
    const canSpawnBird = score >= 200;
    const roll = Math.random();

    if (canSpawnBird && roll < 0.28) {
      // Pássaro em 2 alturas possíveis: médio (abaixar ou pular) ou baixo (pular)
      const highBird = Math.random() < 0.6;
      const y = highBird ? GROUND_Y - 62 : GROUND_Y - 34;
      obstacles.push({
        type: "bird",
        x: WIDTH + 30,
        y,
        w: 44,
        h: 28,
        wingTimer: 0,
        wingUp: true,
      });
    } else {
      // Cactos variados (pequeno, alto, duplo)
      const variants = [
        { w: 26, h: 46, count: 1 },
        { w: 32, h: 60, count: 1 },
        { w: 50, h: 46, count: 2 },
        { w: 62, h: 52, count: 3 },
      ];
      const maxIndex = score > 150 ? variants.length : 3;
      const chosen = variants[Math.floor(Math.random() * maxIndex)];
      obstacles.push({
        type: "cactus",
        x: WIDTH + 30,
        y: GROUND_Y - chosen.h,
        w: chosen.w,
        h: chosen.h,
        count: chosen.count,
      });
    }

    // Intervalo adaptativo conforme velocidade
    const speedRatio = (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
    const minGap = 0.72 - speedRatio * 0.24;
    const maxGap = 1.45 - speedRatio * 0.42;
    spawnTimer = minGap + Math.random() * (maxGap - minGap);
  }

  function formatScore(val) {
    return String(Math.floor(val)).padStart(5, "0");
  }

  function updateHud() {
    scoreEl.textContent = formatScore(score);
    highScoreEl.textContent = formatScore(highScore);
  }

  function startGame() {
    ensureAudio();
    gameState = "playing";
    speed = BASE_SPEED;
    score = 0;
    lastMilestone = 0;
    nightMode = false;
    nightBlend = 0;
    obstacles = [];
    particles = [];
    spawnTimer = 0.85;
    player.reset();
    newRecordBadge.classList.add("hidden");
    startOverlay.classList.remove("visible");
    gameoverOverlay.classList.remove("visible");
    updateHud();
  }

  function triggerGameOver() {
    gameState = "gameover";
    playHitSound();

    const finalInt = Math.floor(score);
    finalScoreEl.textContent = formatScore(finalInt);

    if (finalInt > highScore) {
      highScore = finalInt;
      localStorage.setItem(STORAGE_KEY, String(highScore));
      newRecordBadge.classList.remove("hidden");
    } else {
      newRecordBadge.classList.add("hidden");
    }

    updateHud();
    gameoverOverlay.classList.add("visible");
  }

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(rgbA, rgbB, t) {
    const r = Math.round(lerp(rgbA[0], rgbB[0], t));
    const g = Math.round(lerp(rgbA[1], rgbB[1], t));
    const b = Math.round(lerp(rgbA[2], rgbB[2], t));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function update(dt) {
    elapsed += dt;

    if (gameState !== "playing") return;

    // Aumentar velocidade e pontuação
    speed = Math.min(MAX_SPEED, speed + SPEED_ACCELERATION * dt);
    score += dt * (speed / 28);

    // Som a cada 100 pontos
    const milestone = Math.floor(score / 100);
    if (milestone > lastMilestone) {
      lastMilestone = milestone;
      playMilestoneSound();
    }

    // Alterna dia e noite a cada 500 pontos
    nightMode = Math.floor(score / 500) % 2 === 1;
    const targetBlend = nightMode ? 1 : 0;
    nightBlend += (targetBlend - nightBlend) * Math.min(1, dt * 2.5);

    // Atualiza estado de agachar
    const wasDucking = player.ducking;
    player.ducking = keys.duckHeld && player.onGround;
    if (player.onGround && wasDucking !== player.ducking) {
      player.y = GROUND_Y - player.height;
    }

    // Física vertical do jogador
    if (!player.onGround) {
      let currentGravity = GRAVITY;
      if (keys.duckHeld) {
        currentGravity = FAST_FALL_GRAVITY;
      } else if (!keys.jumpHeld && player.vy < -220) {
        // Pulo mais curto ao soltar o botão cedo
        currentGravity = GRAVITY * 1.95;
      }

      player.vy += currentGravity * dt;
      player.y += player.vy * dt;

      const floorTop = GROUND_Y - player.height;
      if (player.y >= floorTop) {
        player.y = floorTop;
        player.vy = 0;
        player.onGround = true;
        spawnDust(player.x + 16, GROUND_Y, 5);
        if (keys.duckHeld) {
          player.ducking = true;
          player.y = GROUND_Y - player.height;
        }
      }
    } else {
      // Animação de corrida
      player.legTimer += dt * (speed / BASE_SPEED);
      if (player.legTimer >= 0.095) {
        player.legTimer = 0;
        player.legFrame = 1 - player.legFrame;
        if (Math.random() < 0.45) {
          spawnDust(player.x + 10, GROUND_Y, 1);
        }
      }
    }

    // Fundo parallax
    for (const cloud of clouds) {
      cloud.x -= speed * cloud.speedFactor * dt;
      if (cloud.x < -90) {
        cloud.x = WIDTH + 40 + Math.random() * 80;
        cloud.y = 32 + Math.random() * 85;
      }
    }

    for (const hill of hills) {
      hill.x -= speed * 0.22 * dt;
      if (hill.x + hill.w < 0) {
        hill.x = WIDTH + Math.random() * 40;
      }
    }

    for (const p of groundPebbles) {
      p.x -= speed * dt;
      if (p.x + p.w < 0) {
        p.x = WIDTH + Math.random() * 30;
        p.y = GROUND_Y + 8 + Math.random() * 34;
      }
    }

    // Partículas de poeira
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
      }
    }

    // Geração e movimento de obstáculos
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
    }

    const playerBox = player.getHitbox();
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      const obsSpeed = obs.type === "bird" ? speed * 1.12 : speed;
      obs.x -= obsSpeed * dt;

      if (obs.type === "bird") {
        obs.wingTimer += dt;
        if (obs.wingTimer >= 0.16) {
          obs.wingTimer = 0;
          obs.wingUp = !obs.wingUp;
        }
      }

      const obsBox = {
        x: obs.x + 5,
        y: obs.y + 5,
        w: obs.w - 10,
        h: obs.h - 10,
      };

      if (rectsOverlap(playerBox, obsBox)) {
        triggerGameOver();
        return;
      }

      if (obs.x + obs.w < -40) {
        obstacles.splice(i, 1);
      }
    }

    updateHud();
  }

  function drawSky() {
    const topColor = lerpColor([224, 242, 254], [15, 23, 42], nightBlend);
    const bottomColor = lerpColor([248, 250, 252], [30, 41, 59], nightBlend);
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, GROUND_Y);

    // Estrelas à noite
    if (nightBlend > 0.05) {
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 3 + s.phase);
        ctx.fillStyle = `rgba(248, 250, 252, ${nightBlend * twinkle * 0.85})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sol / Lua
    const celestialX = WIDTH - 110;
    const celestialY = 58;
    ctx.save();
    if (nightBlend < 0.5) {
      ctx.globalAlpha = 1 - nightBlend * 2;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalAlpha = (nightBlend - 0.5) * 2;
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(celestialX, celestialY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.arc(celestialX + 7, celestialY - 4, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Nuvens
    ctx.fillStyle = lerpColor([255, 255, 255], [71, 85, 105], nightBlend);
    for (const c of clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.arc(16, -6, 18, 0, Math.PI * 2);
      ctx.arc(34, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Montanhas distantes
    ctx.fillStyle = lerpColor([203, 213, 225], [51, 65, 85], nightBlend);
    for (const h of hills) {
      ctx.beginPath();
      ctx.moveTo(h.x, GROUND_Y);
      ctx.quadraticCurveTo(h.x + h.w * 0.5, GROUND_Y - h.h * 2, h.x + h.w, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGround() {
    ctx.fillStyle = lerpColor([226, 232, 240], [15, 23, 42], nightBlend);
    ctx.fillRect(0, GROUND_Y, WIDTH, HEIGHT - GROUND_Y);

    ctx.strokeStyle = lerpColor([100, 116, 139], [148, 163, 184], nightBlend);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(WIDTH, GROUND_Y);
    ctx.stroke();

    ctx.fillStyle = lerpColor([148, 163, 184], [71, 85, 105], nightBlend);
    for (const p of groundPebbles) {
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
  }

  function drawPlayer() {
    const bodyColor = lerpColor([15, 118, 110], [52, 211, 153], nightBlend);
    const bellyColor = lerpColor([45, 212, 191], [167, 243, 208], nightBlend);
    const eyeBg = "#ffffff";
    const eyePupil = "#0f172a";

    const x = player.x;
    const y = player.y;

    ctx.save();

    if (player.ducking && player.onGround) {
      // Dino abaixado
      // Cauda
      ctx.fillStyle = bodyColor;
      ctx.fillRect(x - 10, y + 8, 14, 10);
      // Corpo alongado
      ctx.fillRect(x, y + 4, 42, 20);
      // Cabeça para frente
      ctx.fillRect(x + 36, y, 22, 18);
      // Barriga
      ctx.fillStyle = bellyColor;
      ctx.fillRect(x + 12, y + 18, 22, 5);
      // Olho
      ctx.fillStyle = eyeBg;
      ctx.fillRect(x + 46, y + 4, 5, 5);
      ctx.fillStyle = eyePupil;
      ctx.fillRect(x + 49, y + 5, 2, 3);
      // Pernas correndo
      ctx.fillStyle = bodyColor;
      if (player.legFrame === 0) {
        ctx.fillRect(x + 10, y + 24, 7, 6);
        ctx.fillRect(x + 26, y + 24, 7, 3);
      } else {
        ctx.fillRect(x + 10, y + 24, 7, 3);
        ctx.fillRect(x + 26, y + 24, 7, 6);
      }
    } else {
      // Dino em pé / pulando
      ctx.fillStyle = bodyColor;
      // Cauda
      ctx.fillRect(x - 8, y + 22, 12, 10);
      ctx.fillRect(x - 12, y + 18, 6, 7);
      // Tronco
      ctx.fillRect(x + 2, y + 16, 26, 24);
      // Cabeça
      ctx.fillRect(x + 18, y, 26, 20);
      // Focinho / boca
      ctx.fillRect(x + 36, y + 12, 8, 5);
      // Braço pequeno
      ctx.fillRect(x + 28, y + 24, 9, 4);
      // Barriga
      ctx.fillStyle = bellyColor;
      ctx.fillRect(x + 14, y + 22, 12, 15);
      // Olho
      ctx.fillStyle = eyeBg;
      ctx.fillRect(x + 28, y + 4, 6, 6);
      ctx.fillStyle = eyePupil;
      ctx.fillRect(x + 31, y + 5, 3, 4);

      // Pernas
      ctx.fillStyle = bodyColor;
      if (!player.onGround) {
        ctx.fillRect(x + 6, y + 40, 7, 10);
        ctx.fillRect(x + 19, y + 40, 7, 10);
      } else if (player.legFrame === 0) {
        ctx.fillRect(x + 6, y + 40, 7, 12);
        ctx.fillRect(x + 19, y + 40, 7, 6);
      } else {
        ctx.fillRect(x + 6, y + 40, 7, 6);
        ctx.fillRect(x + 19, y + 40, 7, 12);
      }
    }

    ctx.restore();
  }

  function drawCactus(obs) {
    const color = lerpColor([22, 101, 52], [34, 197, 94], nightBlend);
    const highlight = lerpColor([21, 128, 61], [74, 222, 128], nightBlend);
    const unitW = obs.w / obs.count;

    for (let i = 0; i < obs.count; i++) {
      const cx = obs.x + i * unitW + unitW * 0.5;
      const stemW = Math.min(14, unitW * 0.48);
      const h = i % 2 === 1 ? obs.h * 0.82 : obs.h;
      const topY = GROUND_Y - h;

      ctx.fillStyle = color;
      // Tronco central
      ctx.fillRect(cx - stemW / 2, topY, stemW, h);
      // Braço esquerdo
      ctx.fillRect(cx - stemW / 2 - 7, topY + h * 0.3, 7, 5);
      ctx.fillRect(cx - stemW / 2 - 7, topY + h * 0.14, 5, h * 0.2);
      // Braço direito
      ctx.fillRect(cx + stemW / 2, topY + h * 0.42, 7, 5);
      ctx.fillRect(cx + stemW / 2 + 2, topY + h * 0.24, 5, h * 0.22);

      // Detalhe de brilho
      ctx.fillStyle = highlight;
      ctx.fillRect(cx - stemW / 2 + 2, topY + 4, 3, h - 8);
    }
  }

  function drawBird(obs) {
    const color = lerpColor([185, 28, 28], [248, 113, 113], nightBlend);
    const beak = "#f59e0b";
    const { x, y } = obs;

    ctx.fillStyle = color;
    // Corpo
    ctx.fillRect(x + 10, y + 10, 24, 11);
    // Cabeça
    ctx.fillRect(x + 4, y + 8, 10, 9);
    // Cauda
    ctx.fillRect(x + 34, y + 12, 8, 5);
    // Bico
    ctx.fillStyle = beak;
    ctx.fillRect(x - 2, y + 11, 7, 4);
    // Olho
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 7, y + 10, 3, 3);

    // Asas batendo
    ctx.fillStyle = color;
    if (obs.wingUp) {
      ctx.fillRect(x + 16, y, 11, 11);
    } else {
      ctx.fillRect(x + 16, y + 19, 11, 10);
    }
  }

  function drawParticles() {
    const dustColor = lerpColor([100, 116, 139], [148, 163, 184], nightBlend);
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.7;
      ctx.fillStyle = dustColor;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      ctx.restore();
    }
  }

  function drawPauseBanner() {
    if (gameState !== "paused") return;
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSADO", WIDTH / 2, HEIGHT / 2 - 6);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 15px 'Segoe UI', sans-serif";
    ctx.fillText("Pressione P para continuar", WIDTH / 2, HEIGHT / 2 + 22);
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawSky();
    drawGround();
    drawParticles();

    for (const obs of obstacles) {
      if (obs.type === "bird") {
        drawBird(obs);
      } else {
        drawCactus(obs);
      }
    }

    drawPlayer();
    drawPauseBanner();
  }

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // Eventos de teclado
  window.addEventListener("keydown", (e) => {
    const code = e.code;

    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      e.preventDefault();
      if (e.repeat) return;
      keys.jumpHeld = true;

      if (gameState === "idle" || gameState === "gameover") {
        startGame();
      } else if (gameState === "playing") {
        player.jump();
      }
    }

    if (code === "ArrowDown" || code === "KeyS") {
      e.preventDefault();
      keys.duckHeld = true;
    }

    if (code === "KeyP" && !e.repeat) {
      if (gameState === "playing") {
        gameState = "paused";
      } else if (gameState === "paused") {
        gameState = "playing";
      }
    }

    if (code === "KeyR" && !e.repeat && gameState === "gameover") {
      startGame();
    }

    if (code === "KeyM" && !e.repeat) {
      toggleMute();
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      keys.jumpHeld = false;
    }
    if (code === "ArrowDown" || code === "KeyS") {
      keys.duckHeld = false;
    }
  });

  // Suporte a clique / toque na tela
  canvas.addEventListener("pointerdown", () => {
    keys.jumpHeld = true;
    if (gameState === "idle" || gameState === "gameover") {
      startGame();
    } else if (gameState === "playing") {
      player.jump();
    }
  });

  window.addEventListener("pointerup", () => {
    keys.jumpHeld = false;
  });

  function toggleMute() {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? "🔇" : "🔊";
  }

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  muteBtn.addEventListener("click", toggleMute);

  // Inicialização
  initEnvironment();
  updateHud();
  requestAnimationFrame(loop);
})();
