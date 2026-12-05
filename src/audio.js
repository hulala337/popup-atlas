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

  // Footstep tap on thick paper / gentle water ripple / winter ice-skate shimmer
  playStep(mode = 'walk') {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const minGap = mode === 'boat' ? 0.32 : mode === 'skate' ? 0.30 : 0.24;
    if (now - this.lastStepTime < minGap) return;
    this.lastStepTime = now;

    if (mode === 'glide') return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = mode === 'boat' ? 'lowpass' : mode === 'skate' ? 'highpass' : 'bandpass';
    filter.frequency.value =
      mode === 'boat' ? 680 + Math.random() * 240 :
      mode === 'skate' ? 3100 + Math.random() * 650 :
      1650 + Math.random() * 400;
    filter.Q.value = mode === 'skate' ? 1.8 : 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(mode === 'boat' ? 0.045 : mode === 'skate' ? 0.026 : 0.032, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (mode === 'skate' ? 0.13 : 0.075));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.8, mode === 'skate' ? 0.15 : 0.09);
  }

  // Heavy 300gsm folio page-turn whoosh + gentle celesta sparkle
  playPageTurnSweep() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.82;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.42);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.88);
    bp.Q.value = 1.3;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.90);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, 0.05, 0.92);

    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playChimeNote(f, now + 0.34 + idx * 0.07, 0.045, 0.75);
    });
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

  // --------------------------------------------------------------------------
  // Mini-game foley palette (all synthesised, gentle, no harsh transients)
  // --------------------------------------------------------------------------
  chime(freq = 880, gain = 0.07, dur = 0.7) {
    if (!this.ensureContext()) return;
    this.playChimeNote(freq, this.ctx.currentTime + 0.005, gain, dur);
  }

  // Pentatonic note by index (C major pentatonic across 3 octaves)
  note(idx = 0, gain = 0.07, dur = 0.65) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const oct = Math.floor(idx / scale.length);
    const f = scale[((idx % scale.length) + scale.length) % scale.length] * Math.pow(2, oct);
    this.chime(f, gain, dur);
  }

  fold(pitch = 1.0, vol = 0.08) {
    this.lastRustleTime = 0;
    this.playPaperFold(pitch, vol);
  }

  // Hollow bamboo "kokon" strike (shishi-odoshi)
  clack(pitch = 1.0, vol = 0.22) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    [1, 2.76, 5.4].forEach((mult, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(310 * pitch * mult, now);
      osc.frequency.exponentialRampToValueAtTime(240 * pitch * mult, now + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol / (i + 1), now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22 - i * 0.05);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
    // woody knock noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400 * pitch;
    bp.Q.value = 4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.5, 0.06);
  }

  // Soft water splash / pour
  splash(vol = 0.12, dur = 0.45) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2600, now);
    lp.frequency.exponentialRampToValueAtTime(500, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.6, dur + 0.05);
  }

  // Bamboo whisk froth swish
  whisk(vol = 0.05) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastRustleTime < 0.05) return;
    this.lastRustleTime = now;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2800 + Math.random() * 1400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.8, 0.1);
  }

  // Temple bell (rin) with long shimmering tail
  bell(freq = 660, vol = 0.09) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    [1, 2.01, 2.74, 4.1].forEach((m, i) => {
      this.playChimeNote(freq * m, now + i * 0.004, vol / (i + 1.2), 2.4 - i * 0.4);
    });
  }

  // Wooden clap (kashiwade) for shrine
  clap(vol = 0.16) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now, Math.random() * 0.6, 0.13);
  }

  tick(vol = 0.03) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1760;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  pop(vol = 0.06) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  success() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      this.playChimeNote(f, now + i * 0.08, 0.07, 0.9);
    });
  }

  miss() {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  // Seasonal glissando when the world changes season
  seasonSweep(seasonIdx = 0) {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const roots = [523.25, 587.33, 493.88, 440.0];
    const root = roots[seasonIdx % 4];
    [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5].forEach((m, i) => {
      this.playChimeNote(root * m, now + i * 0.065, 0.055, 1.1);
    });
    this.playPaperFold(0.8, 0.14);
  }
}
