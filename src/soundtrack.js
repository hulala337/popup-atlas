// ============================================================================
// soundtrack.js — Adaptive Multi-Track Generative Soundtrack Engine
// Real-time procedural Music Box, Guzheng/Koto Plucks, Bamboo Flute, Ice Celesta
// & Soaring Strings Pad — reacts to Traversal Mode (walk/boat/skate/glide),
// Active Season / Chapter modality, and ducks gracefully during mini-games.
// ============================================================================

const SEASON_SCALES = {
  // Spring / Ch.0: Airy C-Lydian Pentatonic (C D E G A + B)
  spring: [261.63, 293.66, 329.63, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25, 783.99, 880.00],
  // Summer / Ch.1: Warm Sunlit G Pentatonic (D E G A B)
  summer: [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00, 987.77, 1174.66],
  // Autumn / Ch.2: Poetic Sunset Hirajoshi / D-Dorian Pentatonic (D E F A C / D F G A C)
  autumn: [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 783.99, 880.00, 1046.50],
  // Winter / Ch.3: Crystalline Alpine A-Minor9 Pentatonic (A C E G B)
  winter: [220.00, 261.63, 329.63, 392.00, 493.88, 523.25, 659.25, 783.99, 987.77, 1046.50]
};

const CHAPTER_TO_SCALE = ['spring', 'summer', 'autumn', 'winter'];

// Curated melodic motifs (scale degree indices) so phrases feel musical & memorable
const MOTIFS = [
  [0, 2, 4, 6, 4, 2, -1, 1],
  [4, 5, 6, 8, 6, 4, 2, -1],
  [2, 4, 7, 6, 4, 3, 2, 0],
  [6, 4, 2, 0, 2, 4, 5, -1]
];

export class PaperSymphonyEngine {
  constructor(paperAudio) {
    this.paperAudio = paperAudio;
    this.enabled = true;
    this.bus = null;
    this.padNodes = null;

    this.mode = 'walk';
    this.scaleKey = 'spring';
    this.ducked = false;
    this.speed = 0;

    this.stepTimer = 0;
    this.stepIndex = 0;
    this.motifIndex = 0;
    this.barCount = 0;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.bus && this.paperAudio?.ctx) {
      const now = this.paperAudio.ctx.currentTime;
      this.bus.master.gain.setTargetAtTime(this._targetMasterGain(), now, 0.18);
    }
    return this.enabled;
  }

  _targetMasterGain() {
    if (!this.enabled || !this.paperAudio?.enabled) return 0.0001;
    return this.ducked ? 0.16 : 0.62;
  }

  _ensureBus() {
    const ctx = this.paperAudio?.ctx;
    if (!ctx || ctx.state !== 'running') return null;
    if (this.bus && this.bus.ctx === ctx) return this.bus;

    const master = ctx.createGain();
    master.gain.value = this._targetMasterGain();
    master.connect(ctx.destination);

    // Delicate warm studio delay echo (zero mud, pure spaciousness)
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const fb = ctx.createGain();
    fb.gain.value = 0.26;
    const echoLP = ctx.createBiquadFilter();
    echoLP.type = 'lowpass';
    echoLP.frequency.value = 2100;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;

    delay.connect(echoLP);
    echoLP.connect(fb);
    fb.connect(delay);
    echoLP.connect(wet);
    wet.connect(master);

    // Persistent ultra-soft soaring strings pad for Glider flight
    const padGain = ctx.createGain();
    padGain.gain.value = 0.0001;
    const padLP = ctx.createBiquadFilter();
    padLP.type = 'lowpass';
    padLP.frequency.value = 920;

    const padOscA = ctx.createOscillator();
    const padOscB = ctx.createOscillator();
    padOscA.type = 'triangle';
    padOscB.type = 'sine';
    padOscA.frequency.value = 261.63;
    padOscB.frequency.value = 392.00;
    padOscA.detune.value = -5;
    padOscB.detune.value = 6;

    padOscA.connect(padLP);
    padOscB.connect(padLP);
    padLP.connect(padGain);
    padGain.connect(master);
    padGain.connect(delay);
    padOscA.start();
    padOscB.start();

    this.bus = { ctx, master, delay, padGain, padOscA, padOscB };
    return this.bus;
  }

  _playMusicBoxTine(bus, freq, when, gain = 0.052, dur = 1.15) {
    const { ctx, master, delay } = bus;
    const osc = ctx.createOscillator();
    const bell = ctx.createOscillator();
    osc.type = 'sine';
    bell.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    bell.frequency.setValueAtTime(freq * 3.0, when);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.010);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    const gb = ctx.createGain();
    gb.gain.setValueAtTime(0.0001, when);
    gb.gain.linearRampToValueAtTime(gain * 0.16, when + 0.004);
    gb.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);

    osc.connect(g);
    bell.connect(gb);
    g.connect(master);
    g.connect(delay);
    gb.connect(master);

    osc.start(when);
    bell.start(when);
    osc.stop(when + dur + 0.03);
    bell.stop(when + 0.18);
  }

  _playGuzhengPluck(bus, freq, when, gain = 0.058, dur = 1.45) {
    const { ctx, master, delay } = bus;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.994, when);
    osc.frequency.exponentialRampToValueAtTime(freq, when + 0.045);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 4.5, when);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.4, when + dur * 0.75);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    g.connect(delay);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  _playBambooFluteBreath(bus, freq, when, gain = 0.030, dur = 1.6) {
    const { ctx, master, delay } = bus;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + 0.28);
    g.gain.setValueAtTime(gain * 0.85, when + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(g);
    g.connect(master);
    g.connect(delay);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  update(dt, { mode = 'walk', seasonId = null, chapterId = 0, ducked = false, speed = 0 } = {}) {
    this.mode = mode;
    this.scaleKey = seasonId || CHAPTER_TO_SCALE[chapterId % 4] || 'spring';
    this.ducked = ducked;
    this.speed = speed;

    const bus = this._ensureBus();
    if (!bus) return;

    const now = bus.ctx.currentTime;
    bus.master.gain.setTargetAtTime(this._targetMasterGain(), now, 0.25);

    const scale = SEASON_SCALES[this.scaleKey] || SEASON_SCALES.spring;
    const isGlide = mode === 'glide' && this.enabled && this.paperAudio?.enabled && !ducked;
    bus.padOscA.frequency.setTargetAtTime(scale[0], now, 0.35);
    bus.padOscB.frequency.setTargetAtTime(scale[3], now, 0.35);
    bus.padGain.gain.setTargetAtTime(isGlide ? 0.026 : 0.0001, now, 0.45);

    if (!this.enabled || !this.paperAudio?.enabled) return;

    // Tempo adapts subtly to traversal mode (gliding & skating sparkle faster; boating breathes)
    const stepInterval =
      mode === 'glide' ? 0.30 :
      mode === 'skate' ? 0.34 :
      mode === 'boat' ? 0.48 : 0.42;

    this.stepTimer += dt;
    if (this.stepTimer < stepInterval) return;
    this.stepTimer -= stepInterval;

    const motif = MOTIFS[this.motifIndex % MOTIFS.length];
    const deg = motif[this.stepIndex % motif.length];

    // Warm root bass harmonic on downbeat every 8 steps
    if (this.stepIndex % 8 === 0) {
      const bassFreq = scale[0] * 0.5;
      this._playMusicBoxTine(bus, bassFreq, now + 0.01, 0.036, 1.8);
      if (mode === 'boat') {
        this._playBambooFluteBreath(bus, scale[4], now + 0.04, 0.024, 1.75);
      }
    }

    if (deg >= 0) {
      const freq = scale[deg % scale.length];
      if (mode === 'boat') {
        this._playGuzhengPluck(bus, freq, now + 0.01, 0.052, 1.45);
      } else if (mode === 'skate') {
        this._playMusicBoxTine(bus, freq * 2, now + 0.01, 0.036, 0.95);
        this._playMusicBoxTine(bus, freq, now + 0.02, 0.032, 1.1);
      } else if (mode === 'glide') {
        this._playGuzhengPluck(bus, freq, now + 0.01, 0.042, 1.1);
        if (this.stepIndex % 2 === 0) {
          this._playMusicBoxTine(bus, scale[(deg + 2) % scale.length], now + 0.14, 0.032, 0.9);
        }
      } else {
        this._playMusicBoxTine(bus, freq, now + 0.01, 0.046, 1.25);
      }
    }

    this.stepIndex++;
    if (this.stepIndex % 8 === 0) {
      this.barCount++;
      this.motifIndex = (this.motifIndex + 1 + (this.barCount % 2)) % MOTIFS.length;
    }
  }
}
