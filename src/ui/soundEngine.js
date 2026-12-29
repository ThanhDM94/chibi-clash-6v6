// Procedural Manga/Arcade Web Audio Engine (Zero external audio assets needed)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmPlaying = false;
    this.bgmStep = 0;
    try {
      const saved = localStorage.getItem('chibi_clash_muted');
      if (saved === '1') this.muted = true;
    } catch (_) {}
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem('chibi_clash_muted', this.muted ? '1' : '0');
    } catch (_) {}
    if (this.muted) {
      this.stopBgm();
    } else if (this.bgmWanted) {
      this.startBgm();
      this.playSfx('select');
    }
    return this.muted;
  }

  tone(freq, duration = 0.12, type = 'triangle', gainVal = 0.12, slideTo = null, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration = 0.15, gainVal = 0.14, bandFreq = 900, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(bandFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playSfx(kind) {
    if (this.muted) return;
    switch (kind) {
      case 'select':
        this.tone(540, 0.07, 'triangle', 0.1, 760);
        break;
      case 'assign':
        this.tone(440, 0.08, 'sine', 0.11, 660);
        this.tone(880, 0.1, 'triangle', 0.09, 980, 0.05);
        break;
      case 'synergy':
        this.tone(587.3, 0.09, 'triangle', 0.13);
        this.tone(784.0, 0.1, 'triangle', 0.13, null, 0.06);
        this.tone(1174.7, 0.22, 'sine', 0.15, 1318.5, 0.12);
        break;
      case 'turn_start':
        this.tone(392, 0.1, 'triangle', 0.1);
        this.tone(523.25, 0.14, 'triangle', 0.12, null, 0.08);
        break;
      case 'hit_FIRE':
        this.noise(0.22, 0.2, 620);
        this.tone(210, 0.18, 'sawtooth', 0.14, 75);
        break;
      case 'hit_WIND':
        this.noise(0.16, 0.16, 1850);
        this.tone(920, 0.13, 'sine', 0.11, 320);
        break;
      case 'hit_EARTH':
        this.noise(0.24, 0.22, 260);
        this.tone(130, 0.22, 'square', 0.15, 48);
        break;
      case 'hit_WATER':
        this.noise(0.18, 0.15, 1200);
        this.tone(620, 0.15, 'triangle', 0.12, 280);
        break;
      case 'ult_cutin':
        this.tone(260, 0.22, 'sawtooth', 0.14, 880);
        this.tone(523.25, 0.14, 'triangle', 0.14, null, 0.16);
        this.tone(783.99, 0.28, 'sawtooth', 0.15, 1046.5, 0.26);
        this.noise(0.25, 0.14, 1500, 0.18);
        break;
      case 'super_counter':
        this.tone(740, 0.09, 'square', 0.12, 1180);
        this.tone(1180, 0.16, 'triangle', 0.14, 1480, 0.07);
        break;
      case 'overkill':
        this.noise(0.36, 0.26, 380);
        this.tone(180, 0.34, 'sawtooth', 0.18, 42);
        this.tone(520, 0.22, 'square', 0.12, 140, 0.06);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.tone(f, idx === 3 ? 0.38 : 0.13, 'triangle', 0.14, null, idx * 0.1);
        });
        break;
      case 'lose':
        [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
          this.tone(f, idx === 3 ? 0.42 : 0.15, 'sawtooth', 0.1, null, idx * 0.12);
        });
        break;
      case 'emote':
        this.tone(660, 0.08, 'sine', 0.11, 880);
        break;
      default:
        this.tone(480, 0.08, 'triangle', 0.09);
        break;
    }
  }

  startBgm() {
    this.bgmWanted = true;
    if (this.muted || this.bgmPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.bgmPlaying = true;
    const melody = [
      329.63, 392.0, 440.0, 523.25, 493.88, 440.0, 392.0, 329.63,
      293.66, 349.23, 440.0, 587.33, 523.25, 493.88, 440.0, 392.0,
    ];
    const bass = [164.81, 164.81, 196.0, 196.0, 146.83, 146.83, 174.61, 196.0];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmPlaying) return;
      const m = melody[this.bgmStep % melody.length];
      const b = bass[Math.floor(this.bgmStep / 2) % bass.length];
      this.tone(m, 0.16, 'triangle', 0.028);
      if (this.bgmStep % 2 === 0) {
        this.tone(b, 0.24, 'sine', 0.032);
      }
      this.bgmStep++;
    }, 240);
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
