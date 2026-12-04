// Procedural Web Audio Foley & Pentatonic Celesta Chimes (Zero external dependencies)
export class PaperSoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.noiseBuffer = null;
    this.lastRustleTime = 0;
    this.lastStepTime = 0;
  }

  ensureContext() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  buildNoiseBuffer() {
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      ch[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
    }
    this.noiseBuffer = buf;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.ensureContext();
    return this.enabled;
  }

  // Soft crisp cardstock fold / unfold rustle
  playPaperFold(pitch = 1.0, volume = 0.09) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastRustleTime < 0.065) return;
    this.lastRustleTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = (0.85 + Math.random() * 0.35) * pitch;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 * pitch, now);
    bp.frequency.exponentialRampToValueAtTime(2400 * pitch, now + 0.11);
    bp.Q.value = 2.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.7, 0.17);
  }

  // Tactile pull-tab cardboard slide + mechanical pop snap
  playPullTab() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.92;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.frequency.exponentialRampToValueAtTime(2900, now + 0.34);
    filter.Q.value = 1.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, 0.1, 0.4);

    // Warm harmonic chord on mechanism completion
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playChimeNote(freq, now + 0.12 + idx * 0.055, 0.065, 0.55);
    });
  }

  // Footstep tap on thick paper / gentle water ripple
  playStep(mode = 'walk') {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const minGap = mode === 'boat' ? 0.32 : 0.24;
    if (now - this.lastStepTime < minGap) return;
    this.lastStepTime = now;

    if (mode === 'glide') return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = mode === 'boat' ? 'lowpass' : 'bandpass';
    filter.frequency.value = mode === 'boat' ? 680 + Math.random() * 240 : 1650 + Math.random() * 400;
    filter.Q.value = 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(mode === 'boat' ? 0.045 : 0.032, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.8, 0.09);
  }

  playChimeNote(freq, startTime, peakGain = 0.08, duration = 0.65) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const g = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.45);

    osc.connect(g);
    osc2.connect(g2);
    g.connect(this.ctx.destination);
    g2.connect(this.ctx.destination);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.02);
    osc2.stop(startTime + duration + 0.02);
  }

  playLanternIgnite(combo = 0) {
    if (!this.ensureContext()) return;
    const scale = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const f = scale[combo % scale.length];
    const now = this.ctx.currentTime;
    this.playPaperFold(1.25, 0.06);
    this.playChimeNote(f, now + 0.01, 0.075, 0.72);
  }

  playWonderStamp() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playPaperFold(0.7, 0.16);
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      this.playChimeNote(f, now + 0.04 + i * 0.07, 0.085, 0.95);
    });
  }
}
