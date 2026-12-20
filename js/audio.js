(function () {
  window.ADV = window.ADV || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    _osc(type, freq, endFreq, duration, vol = 0.16, delay = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    _noise(duration, vol = 0.12, filterFreq = 1200) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;
      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    }

    chop() {
      this._noise(0.11, 0.22, 900);
      this._osc('triangle', 170, 75, 0.1, 0.16);
    }

    mine() {
      this._osc('square', 780, 320, 0.08, 0.1);
      this._osc('triangle', 1200, 520, 0.09, 0.08, 0.02);
      this._noise(0.07, 0.12, 2400);
    }

    slash() {
      this._noise(0.12, 0.16, 2800);
      this._osc('sawtooth', 420, 140, 0.11, 0.09);
    }

    gunshot(kind = 'gun') {
      if (kind === 'pistol') {
        this._noise(0.14, 0.24, 2400);
        this._osc('sawtooth', 360, 75, 0.12, 0.16);
      } else if (kind === 'shotgun') {
        this._noise(0.34, 0.42, 950);
        this._osc('sawtooth', 165, 30, 0.28, 0.28);
      } else if (kind === 'smg') {
        this._noise(0.09, 0.2, 2600);
        this._osc('square', 310, 88, 0.08, 0.14);
      } else if (kind === 'sniper') {
        this._noise(0.38, 0.44, 1500);
        this._osc('sawtooth', 220, 26, 0.34, 0.3);
        this._osc('triangle', 480, 90, 0.18, 0.14, 0.02);
      } else {
        this._noise(0.22, 0.32, 1800);
        this._osc('sawtooth', 260, 42, 0.18, 0.22);
      }
    }

    emptyClick() {
      this._osc('square', 680, 420, 0.04, 0.09);
    }

    swimStroke() {
      this._noise(0.22, 0.12, 760);
      this._osc('sine', 210, 320, 0.14, 0.04);
    }

    bowShoot() {
      this._osc('triangle', 320, 140, 0.16, 0.14);
      this._noise(0.14, 0.12, 2600);
    }

    hammerSlam() {
      this._noise(0.24, 0.3, 450);
      this._osc('sawtooth', 140, 36, 0.25, 0.24);
    }

    magicCast() {
      this._osc('sine', 520, 980, 0.18, 0.12);
      this._osc('triangle', 760, 420, 0.22, 0.08, 0.04);
    }

    bombThrow() {
      this._noise(0.12, 0.12, 1600);
      this._osc('sine', 280, 160, 0.14, 0.09);
    }

    explosion() {
      this._noise(0.48, 0.42, 620);
      this._osc('sawtooth', 110, 26, 0.42, 0.3);
      this._osc('triangle', 75, 22, 0.45, 0.22, 0.04);
    }

    fishBite() {
      this._osc('sine', 740, 1020, 0.14, 0.15);
      this._osc('sine', 1020, 1320, 0.16, 0.13, 0.1);
      this._noise(0.16, 0.14, 1400);
    }

    fishCatch() {
      this._noise(0.24, 0.18, 1300);
      this._osc('triangle', 523, 659, 0.14, 0.14);
      this._osc('triangle', 659, 784, 0.14, 0.14, 0.1);
      this._osc('triangle', 784, 1046, 0.24, 0.16, 0.2);
    }

    harpoonFire() {
      this._noise(0.18, 0.26, 2000);
      this._osc('sawtooth', 420, 120, 0.18, 0.16);
    }

    waterBlast() {
      this._noise(0.36, 0.3, 1100);
      this._osc('sine', 240, 520, 0.22, 0.14);
      this._osc('triangle', 520, 180, 0.24, 0.1, 0.08);
    }

    shieldBlock() {
      this._osc('triangle', 520, 380, 0.16, 0.18);
      this._osc('sine', 960, 620, 0.18, 0.12, 0.02);
    }

    eat() {
      this._noise(0.08, 0.14, 1500);
      this._osc('sine', 340, 480, 0.08, 0.09, 0.06);
      this._noise(0.08, 0.12, 1600);
    }

    splash() {
      this._noise(0.28, 0.18, 1100);
      this._osc('sine', 300, 620, 0.18, 0.08);
    }

    build() {
      this._osc('triangle', 190, 95, 0.12, 0.2);
      this._osc('sine', 420, 560, 0.1, 0.1, 0.05);
    }

    pickup() {
      this._osc('sine', 540, 820, 0.12, 0.11);
    }

    craft() {
      this._osc('triangle', 440, 660, 0.12, 0.12);
      this._osc('triangle', 660, 880, 0.16, 0.12, 0.09);
    }

    discover() {
      this._osc('sine', 440, 554, 0.16, 0.11);
      this._osc('sine', 554, 659, 0.16, 0.11, 0.12);
      this._osc('sine', 659, 880, 0.28, 0.12, 0.24);
    }

    levelUp() {
      this._osc('triangle', 523, 523, 0.13, 0.16, 0);
      this._osc('triangle', 659, 659, 0.13, 0.16, 0.1);
      this._osc('triangle', 784, 784, 0.14, 0.16, 0.2);
      this._osc('triangle', 1046, 1175, 0.36, 0.2, 0.31);
    }

    hurt() {
      this._osc('sawtooth', 170, 65, 0.2, 0.2);
      this._noise(0.14, 0.16, 700);
    }

    monsterHit() {
      this._osc('sawtooth', 240, 110, 0.12, 0.14);
    }

    // Species-specific realistic synthesized monster cries, roars, and defeat wails!
    monsterCry(kind = 'goblin', mode = 'aggro', volScale = 1.0) {
      if (!this.enabled || volScale <= 0.04) return;
      this.init();
      if (!this.ctx) return;

      const v = Math.max(0.03, Math.min(1.0, volScale)) * (mode === 'ambient' ? 0.65 : 1.0);
      const pitchMul = mode === 'death' ? 0.72 : (mode === 'attack' ? 1.15 : 1.0);
      const durMul = mode === 'death' ? 1.45 : (mode === 'attack' ? 0.75 : 1.0);

      if (kind === 'goblin') {
        // High raspy goblin cackle / screech
        this._osc('sawtooth', 520 * pitchMul, 310 * pitchMul, 0.14 * durMul, 0.11 * v);
        this._osc('square', 680 * pitchMul, 240 * pitchMul, 0.18 * durMul, 0.07 * v, 0.06);
        this._noise(0.16 * durMul, 0.09 * v, 2100);
      } else if (kind === 'slime') {
        // Squelchy bubbly warble
        this._osc('sine', 260 * pitchMul, 520 * pitchMul, 0.11 * durMul, 0.12 * v);
        this._osc('sine', 490 * pitchMul, 180 * pitchMul, 0.16 * durMul, 0.11 * v, 0.09);
        this._noise(0.15 * durMul, 0.08 * v, 950);
      } else if (kind === 'beast') {
        // Guttural snarling shadow beast growl
        this._osc('sawtooth', 145 * pitchMul, 68 * pitchMul, 0.38 * durMul, 0.16 * v);
        this._osc('sawtooth', 152 * pitchMul, 62 * pitchMul, 0.4 * durMul, 0.13 * v, 0.03);
        this._noise(0.35 * durMul, 0.16 * v, 680);
      } else if (kind === 'shark' || kind === 'sea_serpent') {
        // Hissing aquatic sea-monster shriek + splash
        this._osc('sawtooth', 310 * pitchMul, 125 * pitchMul, 0.34 * durMul, 0.13 * v);
        this._osc('triangle', 620 * pitchMul, 240 * pitchMul, 0.28 * durMul, 0.09 * v, 0.04);
        this._noise(0.32 * durMul, 0.14 * v, 1400);
      } else if (kind === 'ore_boss') {
        // Rumbling seismic stone-grinding golem groan
        this._osc('sawtooth', 88 * pitchMul, 38 * pitchMul, 0.65 * durMul, 0.22 * v);
        this._osc('square', 64 * pitchMul, 32 * pitchMul, 0.62 * durMul, 0.14 * v, 0.04);
        this._noise(0.55 * durMul, 0.2 * v, 420);
      } else if (kind === 'ruin_boss') {
        // Eerie ghostly spectral knight wail
        this._osc('sine', 460 * pitchMul, 210 * pitchMul, 0.62 * durMul, 0.14 * v);
        this._osc('triangle', 475 * pitchMul, 195 * pitchMul, 0.66 * durMul, 0.11 * v, 0.05);
        this._noise(0.45 * durMul, 0.1 * v, 1750);
      } else if (kind === 'mystic_boss') {
        // Piercing crystal dragon screech + harmonic shimmer
        this._osc('sawtooth', 420 * pitchMul, 165 * pitchMul, 0.56 * durMul, 0.16 * v);
        this._osc('sine', 960 * pitchMul, 640 * pitchMul, 0.5 * durMul, 0.11 * v, 0.03);
        this._noise(0.42 * durMul, 0.14 * v, 2400);
      } else if (kind === 'kraken_boss') {
        // Deep booming underwater kraken bellow
        this._osc('sawtooth', 96 * pitchMul, 42 * pitchMul, 0.7 * durMul, 0.22 * v);
        this._osc('sine', 150 * pitchMul, 54 * pitchMul, 0.68 * durMul, 0.16 * v, 0.05);
        this._noise(0.55 * durMul, 0.18 * v, 620);
      } else if (kind === 'leviathan_boss') {
        // Colossal abyssal Leviathan deep horn-dragon roar!
        this._osc('sawtooth', 72 * pitchMul, 30 * pitchMul, 1.05 * durMul, 0.26 * v);
        this._osc('sawtooth', 108 * pitchMul, 44 * pitchMul, 0.98 * durMul, 0.18 * v, 0.06);
        this._osc('triangle', 220 * pitchMul, 68 * pitchMul, 0.85 * durMul, 0.12 * v, 0.1);
        this._noise(0.85 * durMul, 0.22 * v, 520);
      } else {
        // Forest Boss ("숲의 대왕 괴물"): echoing deep beastly roar
        this._osc('sawtooth', 120 * pitchMul, 48 * pitchMul, 0.62 * durMul, 0.22 * v);
        this._osc('square', 92 * pitchMul, 40 * pitchMul, 0.58 * durMul, 0.14 * v, 0.05);
        this._noise(0.5 * durMul, 0.18 * v, 650);
      }
    }

    monsterGrowl(kind = 'beast') {
      this.monsterCry(kind, 'aggro', 0.95);
    }

    voxelClick() {
      this._osc('triangle', 480, 640, 0.07, 0.1);
    }

    step(surface) {
      if (surface === 'water') {
        this._noise(0.09, 0.08, 900);
      } else if (surface === 'sand') {
        this._noise(0.06, 0.05, 1800);
      } else {
        this._noise(0.05, 0.05, 700);
      }
    }
  }

  ADV.audio = new SoundEngine();
})();
