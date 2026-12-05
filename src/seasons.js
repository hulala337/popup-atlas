import * as THREE from 'three';

// ============================================================================
// seasons.js — Global Four-Season Transition System
// Every cardstock material created through mats.makeCard() is registered here
// (via WeakRef so disposed chunks can be garbage-collected). When a season is
// chosen (e.g. after the tea ceremony), foliage / blossom / gold hues glide
// smoothly to their seasonal tones across the whole pop-up book.
// ============================================================================

export const SEASONS = [
  { id: 'spring', idx: 0, zh: '春 · 樱', en: 'Spring', lightPreset: 0, particle: 0, seal: '春' },
  { id: 'summer', idx: 1, zh: '夏 · 荷', en: 'Summer', lightPreset: 1, particle: 1, seal: '夏' },
  { id: 'autumn', idx: 2, zh: '秋 · 枫', en: 'Autumn', lightPreset: 2, particle: 2, seal: '秋' },
  { id: 'winter', idx: 3, zh: '冬 · 雪', en: 'Winter', lightPreset: 3, particle: 3, seal: '冬' }
];

const HAS_WEAKREF = typeof WeakRef !== 'undefined';
const registry = new Set();
let currentSeason = null; // null = natural (chapter-native) palette

const _hsl = { h: 0, s: 0, l: 0 };
const _tmp = new THREE.Color();

function jitterFor(mat) {
  const x = Math.sin((mat.id + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Seasonal colour transform of a base cardstock colour.
 * Only foliage greens, blossom pinks and ginkgo golds react strongly; neutral
 * paper, kraft, roofs and stone stay almost untouched so architecture remains crisp.
 */
export function computeSeasonalColor(base, seasonId, out, jitter = 0.5) {
  base.getHSL(_hsl);
  let { h, s, l } = _hsl;
  const isFoliage = s > 0.16 && h > 0.17 && h < 0.47;
  const isBlossom = s > 0.22 && (h > 0.9 || h < 0.03) && l > 0.66;
  const isGold = s > 0.38 && h >= 0.09 && h <= 0.16 && l > 0.48;

  switch (seasonId) {
    case 'summer':
      if (isFoliage) {
        h = h + (0.34 - h) * 0.18;
        s = Math.min(1, s * 1.14 + 0.04);
        l = l * 0.88;
      } else if (isBlossom) {
        s = Math.min(1, s * 1.05);
      }
      break;
    case 'autumn':
      if (isFoliage) {
        const t = THREE.MathUtils.clamp((h - 0.17) / 0.3, 0, 1);
        h = 0.035 + t * 0.085 + (jitter - 0.5) * 0.035;
        s = Math.min(0.88, s * 1.05 + 0.24);
        l = THREE.MathUtils.clamp(l * 0.96 + 0.03, 0.32, 0.72);
      } else if (isBlossom) {
        h = 0.018;
        s = 0.66;
        l = 0.6;
      } else if (isGold) {
        s = Math.min(1, s * 1.1);
        l = l * 0.9;
      }
      break;
    case 'winter':
      if (isFoliage) {
        s *= 0.3;
        l = l + (0.84 - l) * 0.55;
        h = h + (0.5 - h) * 0.3;
      } else if (isBlossom) {
        s *= 0.32;
        l = l + (0.93 - l) * 0.6;
      } else if (isGold) {
        s *= 0.5;
        l = l + (0.86 - l) * 0.38;
      } else if (s > 0.2) {
        s *= 0.84;
        l = l + (0.92 - l) * 0.08;
      }
      break;
    case 'spring':
    default:
      break;
  }
  out.setHSL(h, s, l);
  return out;
}

/** Called by mats.makeCard for every new cardstock material. */
export function registerSeasonalMaterial(mat) {
  if (!mat || !mat.color) return mat;
  mat.userData.seasonBase = mat.color.clone();
  mat.userData.seasonJitter = jitterFor(mat);
  if (currentSeason && currentSeason !== 'spring') {
    computeSeasonalColor(mat.userData.seasonBase, currentSeason, mat.color, mat.userData.seasonJitter);
  }
  registry.add(HAS_WEAKREF ? new WeakRef(mat) : mat);
  return mat;
}

function forEachLive(fn) {
  for (const ref of registry) {
    const m = HAS_WEAKREF ? ref.deref() : ref;
    if (!m) {
      registry.delete(ref);
      continue;
    }
    fn(m);
  }
}

export class SeasonSystem {
  constructor({ lighting, audio, onChange } = {}) {
    this.lighting = lighting;
    this.audio = audio;
    this.onChange = onChange;
    this.season = null;
    this.transition = null; // { t, dur, target }
  }

  get current() {
    return this.season;
  }

  getInfo(id = this.season) {
    return SEASONS.find((s) => s.id === id) || null;
  }

  /** Particle palette index to use (falls back to chapter when natural). */
  particleIndex(chapterIdx) {
    const info = this.getInfo();
    return info ? info.particle : chapterIdx;
  }

  setSeason(id, { instant = false } = {}) {
    const info = this.getInfo(id);
    this.season = info ? info.id : null;
    currentSeason = this.season;

    if (instant) {
      forEachLive((m) => {
        const base = m.userData.seasonBase;
        if (!base) return;
        if (this.season && this.season !== 'spring') {
          computeSeasonalColor(base, this.season, m.color, m.userData.seasonJitter ?? 0.5);
        } else {
          m.color.copy(base);
        }
        delete m.userData.seasonFrom;
      });
      this.transition = null;
    } else {
      // Capture starting colours for a smooth glide
      forEachLive((m) => {
        m.userData.seasonFrom = m.color.clone();
      });
      this.transition = { t: 0, dur: 2.8, target: this.season };
    }

    if (this.lighting && info) this.lighting.setPreset(info.lightPreset);
    if (this.audio && info && !instant) this.audio.seasonSweep(info.idx);
    if (this.onChange) this.onChange(this.season, info);
  }

  clear(chapterPreset = 0) {
    this.setSeason(null);
    if (this.lighting) this.lighting.setPreset(chapterPreset);
  }

  update(dt) {
    if (!this.transition) return;
    const tr = this.transition;
    const step = Math.max(0, dt) / Math.max(0.001, tr.dur);
    tr.t = THREE.MathUtils.clamp(tr.t + step, 0, 1);
    const k = tr.t < 1 ? 1 - Math.pow(1 - tr.t, 3) : 1;
    forEachLive((m) => {
      const base = m.userData.seasonBase;
      if (!base) return;
      if (tr.target && tr.target !== 'spring') {
        computeSeasonalColor(base, tr.target, _tmp, m.userData.seasonJitter ?? 0.5);
      } else {
        _tmp.copy(base);
      }
      const from = m.userData.seasonFrom || m.color;
      m.color.lerpColors(from, _tmp, k);
    });
    if (tr.t >= 1) {
      forEachLive((m) => {
        delete m.userData.seasonFrom;
      });
      this.transition = null;
    }
  }
}
