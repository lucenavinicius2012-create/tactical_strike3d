(function () {
  window.CS3D = window.CS3D || {};

  // Sistema de Vozes Táticas em Inglês (Web Speech API + Rádio Squelch + Feed no HUD)
  const LINES = {
    roundStart: [
      'Go, go, go! Move out!',
      'Run! Take the high ground!',
      'Stay sharp, team! Watch the second floor!',
      'Move up! Check your corners!',
    ],
    enemySpotted: [
      'Watch out! Enemy spotted!',
      'Contact ahead! Be careful!',
      'Hostile in sight! Take cover!',
      'Watch out! Shooter ahead!',
    ],
    enemyUpper: [
      'Watch out! Enemy on the second floor!',
      'Look up! Hostile on the roof!',
      'Be careful! Shooter on the upper walkway!',
    ],
    dangerRun: [
      'Watch out! Run, get to cover!',
      'Fall back! Run, run, run!',
      'Get down! Taking heavy fire!',
      'Careful! Move to cover right now!',
    ],
    reload: [
      'Cover me, I am reloading!',
      'Reloading! Watch my back!',
    ],
    kill: [
      'Target down! Nice shot!',
      'Enemy neutralized! Keep moving!',
      'Good kill! Stay sharp!',
    ],
    headshot: [
      'Headshot! Clean kill!',
      'Target eliminated! Nice shot!',
    ],
    allyDown: [
      'Man down! Watch out!',
      'We lost a teammate! Stay careful!',
    ],
    trShout: [
      'Watch out! They are pushing the alley!',
      'Run! Take cover!',
      'Hold the second floor! Fire!',
    ],
    playerCmd: [
      'Run! Move up, team!',
      'Watch out! Cover me!',
      'Fall back! Get to cover!',
      'Push the second floor! Go, go, go!',
    ],
    allyReply: [
      'Copy that! Moving!',
      'Roger! Got your back!',
      'Affirmative! Watch out!',
    ],
  };

  class TacticalVoices {
    constructor() {
      this.englishVoices = [];
      this.lastSpokenAt = 0;
      this.lastByType = {};
      this.cmdIndex = 0;
      this._loadVoices();
      if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.onvoiceschanged = () => this._loadVoices();
      }
    }

    _loadVoices() {
      if (typeof window.speechSynthesis === 'undefined') return;
      const all = window.speechSynthesis.getVoices() || [];
      this.englishVoices = all.filter((v) => /^en[-_]/i.test(v.lang));
      // Prefere vozes en-US masculinas/nítidas quando disponíveis
      this.englishVoices.sort((a, b) => {
        const score = (v) =>
          (/en-US/i.test(v.lang) ? 4 : 0) +
          (/David|Mark|Guy|Daniel|Google US English/i.test(v.name) ? 3 : 0);
        return score(b) - score(a);
      });
    }

    _playRadioClick() {
      const sound = window.CS3D.sound;
      if (!sound || sound.muted || !sound.ctx || sound.ctx.state !== 'running') return;
      try {
        const ctx = sound.ctx;
        const now = ctx.currentTime;
        // Breve estática de walkie-talkie + bip agudo curto
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1450, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain);
        gain.connect(sound.masterBus || ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } catch (_) {}
    }

    _showRadioSubtitle(speaker, text, team = 'ct') {
      const feed = document.getElementById('radio-feed');
      if (!feed) return;
      const item = document.createElement('div');
      item.className = `radio-line ${team === 'tr' ? 'tr' : 'ct'}`;
      item.innerHTML = `<span class="radio-icon">📻</span><strong class="radio-speaker">${speaker}:</strong> <span class="radio-text">"${text}"</span>`;
      feed.prepend(item);
      while (feed.children.length > 3) {
        feed.lastChild.remove();
      }
      setTimeout(() => {
        if (item.parentNode) item.remove();
      }, 4200);
    }

    speak(type, speaker = 'HQ', opts = {}) {
      const sound = window.CS3D.sound;
      if (sound && sound.muted) return;

      const now = performance.now();
      const globalCooldown = opts.priority ? 1500 : 3200;
      const typeCooldown = opts.typeCooldown || 5000;

      if (!opts.force && now - this.lastSpokenAt < globalCooldown) return;
      if (!opts.force && this.lastByType[type] && now - this.lastByType[type] < typeCooldown) return;

      const pool = LINES[type];
      if (!pool || pool.length === 0) return;

      const text = opts.customText || pool[Math.floor(Math.random() * pool.length)];
      this.lastSpokenAt = now;
      this.lastByType[type] = now;

      const team = opts.team || 'ct';
      this._playRadioClick();
      this._showRadioSubtitle(speaker, text, team);

      if (typeof window.speechSynthesis === 'undefined') return;
      try {
        if (this.englishVoices.length === 0) this._loadVoices();
        if (opts.priority || opts.force) {
          window.speechSynthesis.cancel();
        } else if (window.speechSynthesis.speaking) {
          return;
        }

        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        if (this.englishVoices.length > 0) {
          const voiceIdx = team === 'tr'
            ? Math.min(1, this.englishVoices.length - 1)
            : 0;
          utter.voice = this.englishVoices[voiceIdx];
        }
        utter.rate = team === 'tr' ? 1.12 : 1.18;
        utter.pitch = team === 'tr'
          ? 0.82 + Math.random() * 0.08
          : 0.96 + Math.random() * 0.14;
        utter.volume = 0.85;
        window.speechSynthesis.speak(utter);
      } catch (_) {}
    }

    triggerPlayerRadio(aliveAllies) {
      const pool = LINES.playerCmd;
      const line = pool[this.cmdIndex % pool.length];
      this.cmdIndex++;
      this.speak('playerCmd', 'You (CT)', { customText: line, force: true, team: 'ct' });

      if (aliveAllies && aliveAllies.length > 0) {
        const ally = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
        setTimeout(() => {
          if (ally.alive) {
            this.speak('allyReply', ally.name, { force: true, team: 'ct' });
          }
        }, 1650);
      }
    }

    stopAll() {
      if (typeof window.speechSynthesis !== 'undefined') {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
    }
  }

  window.CS3D.voices = new TacticalVoices();
})();
