(function () {
  window.CupAudio = (function () {
    let ctx = null;
    let musicEnabled = true;
    let musicTimer = null;
    let beatStep = 0;

    function ensure() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type = "square", vol = 0.08, endFreq = null, delay = 0) {
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
    }

    function playShoot(weapon) {
      if (weapon === "spread") {
        tone(520, 0.06, "sawtooth", 0.055, 240);
      } else {
        tone(680, 0.055, "square", 0.045, 360);
      }
    }

    function playEx() {
      tone(220, 0.22, "sawtooth", 0.1, 880);
      tone(440, 0.25, "triangle", 0.09, 1120, 0.04);
    }

    function playSuperBeam() {
      tone(160, 0.55, "sawtooth", 0.12, 640);
      tone(320, 0.55, "square", 0.08, 960, 0.05);
    }

    function playJump() {
      tone(260, 0.11, "triangle", 0.08, 540);
    }

    function playDash() {
      tone(420, 0.09, "sine", 0.08, 120);
    }

    function playParry() {
      tone(784, 0.09, "triangle", 0.12, 1175);
      tone(1046, 0.14, "sine", 0.11, 1568, 0.05);
    }

    function playHitEnemy() {
      tone(190, 0.04, "triangle", 0.055, 95);
    }

    function playHurt() {
      tone(240, 0.24, "sawtooth", 0.12, 65);
    }

    function playCoin() {
      tone(988, 0.07, "square", 0.06);
      tone(1319, 0.12, "square", 0.06, null, 0.06);
    }

    function playWallop() {
      // Fanfarra de metais anos 1930
      tone(392, 0.1, "sawtooth", 0.08, null, 0.0);
      tone(494, 0.1, "sawtooth", 0.08, null, 0.1);
      tone(587, 0.14, "sawtooth", 0.09, null, 0.2);
      tone(784, 0.28, "sawtooth", 0.1, null, 0.34);
    }

    function playKnockout() {
      // Sino de ringue + acorde triunfal
      tone(1180, 0.4, "sine", 0.13, 1140, 0.0);
      tone(523, 0.35, "sawtooth", 0.08, null, 0.08);
      tone(659, 0.35, "sawtooth", 0.08, null, 0.18);
      tone(784, 0.45, "sawtooth", 0.09, null, 0.28);
      tone(1046, 0.55, "triangle", 0.11, null, 0.38);
    }

    // Linha de baixo estilo swing / ragtime 1930 suave
    const WALKING_BASS = [
      130.8, 164.8, 196.0, 220.0,
      196.0, 164.8, 146.8, 174.6,
      196.0, 246.9, 220.0, 196.0,
      174.6, 164.8, 146.8, 123.5,
    ];
    const MELODY_HITS = [
      523.2, 0, 659.2, 587.3,
      523.2, 0, 440.0, 0,
      392.0, 493.9, 587.3, 0,
      659.2, 587.3, 523.2, 0,
    ];

    function startMusic() {
      if (!musicEnabled || musicTimer) return;
      ensure();
      musicTimer = setInterval(() => {
        if (!musicEnabled || !ctx || ctx.state !== "running") return;
        const bass = WALKING_BASS[beatStep % WALKING_BASS.length];
        const mel = MELODY_HITS[beatStep % MELODY_HITS.length];
        tone(bass, 0.15, "triangle", 0.032, bass * 0.98);
        if (mel > 0 && beatStep % 2 === 0) {
          tone(mel, 0.11, "sine", 0.018);
        }
        beatStep++;
      }, 215);
    }

    function stopMusic() {
      if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function setMusicEnabled(enabled) {
      musicEnabled = enabled;
      if (enabled) startMusic();
      else stopMusic();
    }

    return {
      ensure,
      playShoot,
      playEx,
      playSuperBeam,
      playJump,
      playDash,
      playParry,
      playHitEnemy,
      playHurt,
      playCoin,
      playWallop,
      playKnockout,
      startMusic,
      stopMusic,
      setMusicEnabled,
    };
  })();
})();
