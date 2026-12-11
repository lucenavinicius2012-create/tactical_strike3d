(function () {
  window.CS3D = window.CS3D || {};

  // Zero-leak, realistic pooled Web Audio engine:
  // 1. Pre-synthesizes realistic layered PCM AudioBuffers ONCE on init (zero filters/shapers/oscillators per shot!)
  // 2. Uses a fixed pool of reusable GainNode voice slots (MAX_VOICES = 10) with clean stop & disconnect
  // 3. Enforces per-type throttling so intense gunfights never overload audio/memory
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterBus = null;
      this.buffers = {};
      this.muted = false;

      // Fixed reusable voice channel pool
      this.MAX_VOICES = 10;
      this.voices = [];
      this.lastPlayTime = {};
    }

    init() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -10;
        compressor.knee.value = 14;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.002;
        compressor.release.value = 0.1;

        this.masterBus = this.ctx.createGain();
        this.masterBus.gain.value = 0.88;
        this.masterBus.connect(compressor);
        compressor.connect(this.ctx.destination);

        // Allocate fixed reusable GainNode voice slots once
        this.voices = [];
        for (let i = 0; i < this.MAX_VOICES; i++) {
          const gainNode = this.ctx.createGain();
          gainNode.connect(this.masterBus);
          this.voices.push({
            gainNode,
            source: null,
            busy: false,
            priority: 0,
            startedAt: 0,
          });
        }

        this._buildAllBuffers();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    // Helper: synthesize realistic mono PCM AudioBuffer offline in pure JS (fast & constant RAM)
    _bakeBuffer(durationSec, renderFn) {
      const sr = this.ctx.sampleRate;
      const len = Math.max(1, Math.floor(sr * durationSec));
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      renderFn(data, sr, len);

      // Soft analog tanh limiter + normalize safety
      for (let i = 0; i < len; i++) {
        data[i] = Math.tanh(data[i] * 1.45) * 0.92;
      }
      return buf;
    }

    // Bake realistic outdoor slapback echo directly into gunfire buffers (zero live ConvolverNode CPU cost!)
    _addOutdoorTail(data, sr, echoGain = 0.28) {
      const len = data.length;
      const taps = [
        { delay: Math.floor(sr * 0.048), gain: echoGain * 0.65 },
        { delay: Math.floor(sr * 0.105), gain: echoGain * 0.42 },
        { delay: Math.floor(sr * 0.175), gain: echoGain * 0.24 },
      ];
      // Copy original dry impulse first
      const dry = new Float32Array(data);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        let wet = 0;
        for (let t = 0; t < taps.length; t++) {
          const idx = i - taps[t].delay;
          if (idx >= 0) wet += dry[idx] * taps[t].gain;
        }
        // Simple low-pass filter on the echo so distant reflections sound warm & natural
        lp += (wet - lp) * 0.18;
        data[i] += lp;
      }
    }

    // Bake realistic layered firearm shot into a single reusable AudioBuffer
    _bakeGunshot({
      duration,
      crackGain,
      crackDecay,
      bodyGain,
      bodyDecay,
      bodyFilter, // 0.05 (deep boom) .. 0.45 (snappy bright)
      subFreqStart,
      subFreqEnd,
      subGain,
      subDecay,
      echoGain,
      boltClicks = [], // [{ time, freq, gain }]
      shellTime = 0,
    }) {
      return this._bakeBuffer(duration, (data, sr, len) => {
        let lpBody = 0;
        let phase = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;

          // 1. Supersonic muzzle crack (first ~15-35ms)
          const crackEnv = Math.exp(-t / crackDecay);
          const crack = white * crackEnv * crackGain;

          // 2. Low-passed gunpowder roar body
          lpBody += (white - lpBody) * bodyFilter;
          const bodyEnv = Math.exp(-t / bodyDecay);
          const body = lpBody * bodyEnv * bodyGain;

          // 3. Sub-bass chest thump with pitch drop
          const subFreq = subFreqEnd + (subFreqStart - subFreqEnd) * Math.exp(-t / (subDecay * 0.45));
          phase += (2 * Math.PI * subFreq) / sr;
          const sub = Math.sin(phase) * Math.exp(-t / subDecay) * subGain;

          let sample = crack + body + sub;

          // 4. Mechanical bolt/slide clicks
          for (let c = 0; c < boltClicks.length; c++) {
            const clk = boltClicks[c];
            const dt = t - clk.time;
            if (dt >= 0 && dt < 0.032) {
              const env = Math.exp(-dt / 0.007);
              sample += (Math.sin(2 * Math.PI * clk.freq * dt) * 0.6 + white * 0.4) * env * clk.gain;
            }
          }

          // 5. Subtle brass shell casing clinking on desert floor
          if (shellTime > 0) {
            const dt1 = t - shellTime;
            if (dt1 >= 0 && dt1 < 0.035) {
              sample += Math.sin(2 * Math.PI * 5600 * dt1) * Math.exp(-dt1 / 0.009) * 0.06;
            }
            const dt2 = t - (shellTime + 0.09);
            if (dt2 >= 0 && dt2 < 0.025) {
              sample += Math.sin(2 * Math.PI * 6350 * dt2) * Math.exp(-dt2 / 0.007) * 0.035;
            }
          }

          data[i] = sample;
        }
        if (echoGain > 0) this._addOutdoorTail(data, sr, echoGain);
      });
    }

    _buildAllBuffers() {
      // 1. AK-47 (7.62mm heavy metallic bark + punch + echo)
      this.buffers.ak47 = this._bakeGunshot({
        duration: 0.62,
        crackGain: 0.95, crackDecay: 0.014,
        bodyGain: 1.35, bodyDecay: 0.065, bodyFilter: 0.20,
        subFreqStart: 165, subFreqEnd: 36, subGain: 0.85, subDecay: 0.055,
        echoGain: 0.36,
        boltClicks: [{ time: 0.018, freq: 2450, gain: 0.22 }],
        shellTime: 0.34,
      });

      // 2. M4A1-S (Suppressed 5.56mm pressurized gas hiss + crisp bolt clack)
      this.buffers.m4a1s = this._bakeGunshot({
        duration: 0.44,
        crackGain: 0.40, crackDecay: 0.012,
        bodyGain: 0.45, bodyDecay: 0.032, bodyFilter: 0.42,
        subFreqStart: 190, subFreqEnd: 65, subGain: 0.34, subDecay: 0.028,
        echoGain: 0.07,
        boltClicks: [{ time: 0.012, freq: 3250, gain: 0.25 }],
        shellTime: 0.30,
      });

      // 3. AWP (.338 Lapua thunder cannon + long canyon echo + 3-step bolt cycle)
      this.buffers.awp = this._bakeGunshot({
        duration: 1.05,
        crackGain: 1.15, crackDecay: 0.022,
        bodyGain: 1.75, bodyDecay: 0.14, bodyFilter: 0.13,
        subFreqStart: 145, subFreqEnd: 26, subGain: 1.10, subDecay: 0.13,
        echoGain: 0.55,
        boltClicks: [
          { time: 0.48, freq: 2100, gain: 0.22 },
          { time: 0.62, freq: 1450, gain: 0.20 },
          { time: 0.78, freq: 2600, gain: 0.24 },
        ],
        shellTime: 0.74,
      });

      // 4. P90 (High-RPM tight 5.7mm crack)
      this.buffers.p90 = this._bakeGunshot({
        duration: 0.32,
        crackGain: 0.62, crackDecay: 0.010,
        bodyGain: 0.80, bodyDecay: 0.036, bodyFilter: 0.34,
        subFreqStart: 225, subFreqEnd: 60, subGain: 0.48, subDecay: 0.032,
        echoGain: 0.18,
        boltClicks: [{ time: 0.01, freq: 3400, gain: 0.15 }],
      });

      // 5. XM1014 (12-gauge combat shotgun boom)
      this.buffers.shotgun = this._bakeGunshot({
        duration: 0.72,
        crackGain: 1.05, crackDecay: 0.020,
        bodyGain: 1.70, bodyDecay: 0.11, bodyFilter: 0.12,
        subFreqStart: 132, subFreqEnd: 28, subGain: 1.05, subDecay: 0.095,
        echoGain: 0.46,
        boltClicks: [{ time: 0.075, freq: 1550, gain: 0.24 }],
        shellTime: 0.42,
      });

      // 6. Desert Eagle (.50 AE metallic whip-crack cannon)
      this.buffers.deagle = this._bakeGunshot({
        duration: 0.65,
        crackGain: 1.05, crackDecay: 0.016,
        bodyGain: 1.45, bodyDecay: 0.085, bodyFilter: 0.22,
        subFreqStart: 185, subFreqEnd: 36, subGain: 0.90, subDecay: 0.068,
        echoGain: 0.42,
        boltClicks: [{ time: 0.025, freq: 2950, gain: 0.26 }],
        shellTime: 0.38,
      });

      // 7. Glock-18 (Snappy 9mm pistol)
      this.buffers.glock = this._bakeGunshot({
        duration: 0.45,
        crackGain: 0.68, crackDecay: 0.010,
        bodyGain: 0.85, bodyDecay: 0.042, bodyFilter: 0.29,
        subFreqStart: 235, subFreqEnd: 56, subGain: 0.52, subDecay: 0.038,
        echoGain: 0.22,
        boltClicks: [{ time: 0.018, freq: 3100, gain: 0.18 }],
        shellTime: 0.31,
      });

      // 8. Karambit Knife Whoosh
      this.buffers.knife = this._bakeBuffer(0.18, (data, sr, len) => {
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.sin(Math.min(1, t / 0.14) * Math.PI) * Math.exp(-t / 0.09);
          const white = Math.random() * 2 - 1;
          lp += (white - lp) * 0.38;
          data[i] = (white - lp) * env * 0.48 + Math.sin(2 * Math.PI * (650 - t * 2400) * t) * env * 0.14;
        }
      });

      // Headshot metallic helmet "DINK!"
      this.buffers.headshot = this._bakeBuffer(0.16, (data, sr, len) => {
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.exp(-t / 0.032);
          const white = Math.random() * 2 - 1;
          const ring1 = Math.sin(2 * Math.PI * (2450 - t * 5000) * t);
          const ring2 = Math.sin(2 * Math.PI * 3750 * t) * 0.6;
          const thud = Math.sin(2 * Math.PI * 150 * t) * Math.exp(-t / 0.02);
          data[i] = (ring1 * 0.42 + ring2 * 0.28 + white * 0.28) * env + thud * 0.35;
        }
      });

      // Body Kevlar/Flesh Hit
      this.buffers.hit = this._bakeBuffer(0.08, (data, sr, len) => {
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;
          lp += (white - lp) * 0.16;
          data[i] = (lp * 0.55 + Math.sin(2 * Math.PI * 170 * t) * 0.45) * Math.exp(-t / 0.022);
        }
      });

      // 4-step Tactical Reload Foley
      this.buffers.reload = this._bakeBuffer(1.35, (data, sr, len) => {
        const clicks = [
          { time: 0.05, freq: 2200, gain: 0.32, dur: 0.03 }, // Mag release
          { time: 0.62, freq: 1250, gain: 0.45, dur: 0.05 }, // Mag slap in
          { time: 1.02, freq: 2400, gain: 0.34, dur: 0.03 }, // Bolt pull
          { time: 1.16, freq: 3150, gain: 0.42, dur: 0.035 }, // Bolt forward lock
        ];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;
          let s = 0;
          for (let c = 0; c < clicks.length; c++) {
            const cl = clicks[c];
            const dt = t - cl.time;
            if (dt >= 0 && dt < cl.dur) {
              const env = Math.exp(-dt / (cl.dur * 0.28));
              s += (Math.sin(2 * Math.PI * cl.freq * dt) * 0.55 + white * 0.45) * env * cl.gain;
            }
          }
          // Subtle mag slide scrape around 0.20s
          if (t > 0.18 && t < 0.32) {
            s += white * Math.sin(((t - 0.18) / 0.14) * Math.PI) * 0.12;
          }
          data[i] = s;
        }
      });

      // Dry fire click
      this.buffers.dryFire = this._bakeBuffer(0.05, (data, sr, len) => {
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          data[i] = (Math.sin(2 * Math.PI * 3100 * t) * 0.6 + (Math.random() * 2 - 1) * 0.4) * Math.exp(-t / 0.007) * 0.4;
        }
      });

      // Desert sand / gravel boot footstep
      this.buffers.footstep = this._bakeBuffer(0.11, (data, sr, len) => {
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;
          lp += (white - lp) * 0.22;
          const gritEnv = Math.sin(Math.min(1, t / 0.09) * Math.PI) * Math.exp(-t / 0.04);
          const heel = Math.sin(2 * Math.PI * (95 - t * 400) * t) * Math.exp(-t / 0.025);
          data[i] = lp * gritEnv * 0.38 + heel * 0.32;
        }
      });

      // Scope click & Weapon draw
      this.buffers.scope = this._bakeBuffer(0.06, (data, sr, len) => {
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          data[i] = (Math.sin(2 * Math.PI * 2600 * t) * 0.45 + Math.sin(2 * Math.PI * 1350 * t) * 0.3) * Math.exp(-t / 0.012) * 0.32;
        }
      });

      this.buffers.draw = this._bakeBuffer(0.12, (data, sr, len) => {
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;
          lp += (white - lp) * 0.3;
          let s = lp * Math.exp(-t / 0.035) * 0.22;
          if (t > 0.05 && t < 0.09) {
            s += Math.sin(2 * Math.PI * 2500 * (t - 0.05)) * Math.exp(-(t - 0.05) / 0.008) * 0.28;
          }
          data[i] = s;
        }
      });

      // Buy sound
      this.buffers.buy = this._bakeBuffer(0.22, (data, sr, len) => {
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          let s = 0;
          if (t < 0.09) s += Math.sin(2 * Math.PI * 780 * t) * Math.exp(-t / 0.035) * 0.32;
          if (t >= 0.06) s += Math.sin(2 * Math.PI * 1175 * (t - 0.06)) * Math.exp(-(t - 0.06) / 0.05) * 0.32;
          data[i] = s;
        }
      });

      // Player Hurt (kevlar thud)
      this.buffers.hurt = this._bakeBuffer(0.16, (data, sr, len) => {
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const white = Math.random() * 2 - 1;
          lp += (white - lp) * 0.14;
          data[i] = (lp * 0.6 + Math.sin(2 * Math.PI * (125 - t * 450) * t) * 0.7) * Math.exp(-t / 0.05);
        }
      });

      // Round Win / Loss stingers
      this.buffers.roundWin = this._bakeBuffer(0.65, (data, sr, len) => {
        const notes = [[0, 523.25], [0.13, 659.25], [0.26, 783.99], [0.39, 1046.5]];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          let s = 0;
          for (let n = 0; n < notes.length; n++) {
            const dt = t - notes[n][0];
            if (dt >= 0) s += Math.sin(2 * Math.PI * notes[n][1] * dt) * Math.exp(-dt / 0.14) * 0.22;
          }
          data[i] = s;
        }
      });

      this.buffers.roundLoss = this._bakeBuffer(0.65, (data, sr, len) => {
        const notes = [[0, 293.66], [0.18, 261.63], [0.36, 196.0]];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          let s = 0;
          for (let n = 0; n < notes.length; n++) {
            const dt = t - notes[n][0];
            if (dt >= 0) s += Math.sin(2 * Math.PI * notes[n][1] * dt) * Math.exp(-dt / 0.18) * 0.22;
          }
          data[i] = s;
        }
      });
    }

    // Play a pre-baked buffer using one of the fixed reusable voice slots
    _playPooled(bufferName, { volume = 1.0, rate = 1.0, priority = 1, cooldownMs = 0, throttleKey = null } = {}) {
      if (this.muted) return;
      this.init();
      const buf = this.buffers[bufferName];
      if (!buf || !this.ctx) return;

      const nowMs = performance.now();
      const key = throttleKey || bufferName;
      if (cooldownMs > 0) {
        const prev = this.lastPlayTime[key] || 0;
        if (nowMs - prev < cooldownMs) return;
      }
      this.lastPlayTime[key] = nowMs;

      // Pick a free voice slot, or steal the oldest lowest-priority voice
      let slot = null;
      for (let i = 0; i < this.voices.length; i++) {
        if (!this.voices[i].busy) {
          slot = this.voices[i];
          break;
        }
      }

      if (!slot) {
        let bestSteal = null;
        for (let i = 0; i < this.voices.length; i++) {
          const v = this.voices[i];
          if (v.priority <= priority) {
            if (!bestSteal || v.priority < bestSteal.priority || (v.priority === bestSteal.priority && v.startedAt < bestSteal.startedAt)) {
              bestSteal = v;
            }
          }
        }
        if (!bestSteal) return; // All voices occupied by higher priority audio
        slot = bestSteal;
        if (slot.source) {
          try {
            slot.source.onended = null;
            slot.source.stop();
            slot.source.disconnect();
          } catch (_) {}
          slot.source = null;
        }
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;

      const t = this.ctx.currentTime;
      slot.gainNode.gain.cancelScheduledValues(t);
      slot.gainNode.gain.setValueAtTime(Math.max(0.001, Math.min(1.2, volume)), t);

      src.connect(slot.gainNode);
      slot.source = src;
      slot.busy = true;
      slot.priority = priority;
      slot.startedAt = nowMs;

      src.onended = () => {
        try { src.disconnect(); } catch (_) {}
        if (slot.source === src) {
          slot.source = null;
          slot.busy = false;
        }
      };

      src.start(t);
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.muted && this.ctx) {
        // Stop all active voices and suspend AudioContext so no audio-state-changed events fire
        for (let i = 0; i < this.voices.length; i++) {
          const slot = this.voices[i];
          if (slot.source) {
            try {
              slot.source.onended = null;
              slot.source.stop();
              slot.source.disconnect();
            } catch (_) {}
            slot.source = null;
            slot.busy = false;
          }
        }
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (!this.muted) {
        this.init();
      }
    }

    playWeaponFire(soundType, volumeScale = 1.0) {
      const isPlayer = volumeScale >= 0.95;
      const rate = 0.95 + Math.random() * 0.10;
      this._playPooled(soundType, {
        volume: (isPlayer ? 0.92 : 0.72) * volumeScale,
        rate,
        priority: isPlayer ? 4 : 2,
        cooldownMs: isPlayer ? 35 : 75, // Throttle bot gunfire storms cleanly
        throttleKey: isPlayer ? `player_${soundType}` : 'bot_fire',
      });
    }

    playHeadshot() {
      this._playPooled('headshot', { volume: 0.85, rate: 0.97 + Math.random() * 0.06, priority: 5, cooldownMs: 40 });
    }

    playHit() {
      this._playPooled('hit', { volume: 0.65, rate: 0.92 + Math.random() * 0.16, priority: 3, cooldownMs: 45 });
    }

    playReload() {
      this._playPooled('reload', { volume: 0.72, rate: 1.0, priority: 3, cooldownMs: 250 });
    }

    playDryFire() {
      this._playPooled('dryFire', { volume: 0.65, rate: 1.0, priority: 3, cooldownMs: 120 });
    }

    playFootstep(sprinting = false) {
      this._playPooled('footstep', {
        volume: sprinting ? 0.50 : 0.30,
        rate: (sprinting ? 1.06 : 0.92) + Math.random() * 0.16,
        priority: 1,
        cooldownMs: 160,
      });
    }

    playScope() {
      this._playPooled('scope', { volume: 0.55, priority: 3, cooldownMs: 60 });
    }

    playWeaponDraw() {
      this._playPooled('draw', { volume: 0.55, priority: 2, cooldownMs: 80 });
    }

    playBuy() {
      this._playPooled('buy', { volume: 0.65, priority: 4, cooldownMs: 60 });
    }

    playRoundEnd(won) {
      this._playPooled(won ? 'roundWin' : 'roundLoss', { volume: 0.75, priority: 5, cooldownMs: 500 });
    }

    playPlayerHurt() {
      this._playPooled('hurt', { volume: 0.75, rate: 0.92 + Math.random() * 0.16, priority: 4, cooldownMs: 90 });
    }
  }

  window.CS3D.sound = new SoundEngine();
})();
