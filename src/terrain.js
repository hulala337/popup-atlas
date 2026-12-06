import * as THREE from 'three';
import { BOOK_WIDTH } from './bookBase.js';

// ============================================================================
// terrain.js — Four distinct chapter LANDFORMS sharing one continuous world:
//   I  Valley  : brisk stream through rolling tea-hills
//   II Plains  : narrow brook across wide flat grassland & farmland
//   III Canyon : broad canyon floor walled by stratified sandstone cliffs & mesas
//   IV Alpine  : frozen glacier stream between soaring snowy massifs
// All functions are pure (x,z) -> value so chunks stitch seamlessly.
// ============================================================================

export const CHUNK_LEN = 12;
export const TERRAIN_HALF_W = BOOK_WIDTH * 0.5 - 1.5; // 17.5
export const GROUND_Y = 0.06;

const RAW_SEED = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('seed') : null;
export const ATLAS_SEED_STR = RAW_SEED || `atlas-${Math.floor(1000 + Math.random() * 9000)}`;
export const SEED_PHASE = [...ATLAS_SEED_STR].reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 17), 0) * 0.137;
const SEED_INT = [...ATLAS_SEED_STR].reduce((acc, ch) => Math.imul(acc ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);

export function seeded(n, salt = 0) {
  const x = Math.sin(n * 127.1 + salt * 311.7 + SEED_PHASE * 53.7 + 19.19) * 47453.5453123;
  return x - Math.floor(x);
}

// Fast integer lattice hash (no trig) for value-noise terrain
function ihash(ix, iz) {
  let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iz | 0, 668265263) ^ SEED_INT;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = ihash(ix, iz);
  const b = ihash(ix + 1, iz);
  const c = ihash(ix, iz + 1);
  const d = ihash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x, z) {
  return vnoise(x, z) * 0.57 + vnoise(x * 2.03 + 5.2, z * 2.03 + 1.3) * 0.29 + vnoise(x * 4.11 + 9.7, z * 4.11 + 3.1) * 0.14;
}

function smooth(e0, e1, v) {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// ----------------------------------------------------------------------------
// LANDFORM TABLE (river half-width + flat canyon/valley floor on each bank)
// floorL must clear the post-road (bank - 1.58 ± 0.6 ± 0.48) + riverside landmarks.
// ----------------------------------------------------------------------------
export const LANDFORMS = [
  { id: 'valley', zh: '江南水乡', corridor: 'canal',        river: 1.56, floorL: 3.3, floorR: 2.9, frozen: false },
  { id: 'plains', zh: '成都平原', corridor: 'avenue',       river: 1.28, floorL: 3.4, floorR: 3.2, frozen: false },
  { id: 'canyon', zh: '西北丹霞', corridor: 'canyon_sand',  river: 1.82, floorL: 5.0, floorR: 4.5, frozen: false },
  { id: 'alpine', zh: '雪域高原', corridor: 'glacier_road', river: 1.38, floorL: 5.2, floorR: 3.8, frozen: true }
];

export function getCorridorTypeAtChapter(chapterIdx) {
  return (LANDFORMS[chapterIdx] || LANDFORMS[0]).corridor;
}

const _blend = { i0: 0, i1: 1, t: 0 };
export function getLandformBlend(z, out = _blend) {
  const f = Math.max(0, -z + CHUNK_LEN * 0.5) / (CHUNK_LEN * 3);
  const fl = Math.floor(f);
  out.i0 = fl % 4;
  out.i1 = (out.i0 + 1) % 4;
  const frac = f - fl;
  out.t = frac > 0.8 ? smooth(0, 1, (frac - 0.8) / 0.2) : 0;
  return out;
}

export function isFrozenAt(z) {
  const b = getLandformBlend(z, { i0: 0, i1: 0, t: 0 });
  const id = b.t > 0.5 ? b.i1 : b.i0;
  return LANDFORMS[id].frozen;
}

// ----------------------------------------------------------------------------
// RIVER & POST-ROAD
// ----------------------------------------------------------------------------
export function getRiverCenterX(z) {
  return (
    Math.sin(z * 0.068 + SEED_PHASE * 0.37) * 2.85 +
    Math.cos(z * 0.031 + 1.15 + SEED_PHASE * 0.21) * 1.95 +
    Math.sin(z * 0.143 + SEED_PHASE * 0.63) * 0.55 +
    1.75
  );
}

export function getRiverHalfWidth(z) {
  const b = getLandformBlend(z);
  const base = LANDFORMS[b.i0].river + (LANDFORMS[b.i1].river - LANDFORMS[b.i0].river) * b.t;
  const k = base / 1.46;
  const swell = (Math.sin(z * 0.097 + 0.9 + SEED_PHASE * 0.29) * 0.26 + Math.cos(z * 0.213 + SEED_PHASE * 0.51) * 0.12) * k;
  return Math.max(0.62, base + swell);
}

export function getRoadCenterX(z) {
  const swing =
    Math.sin(z * 0.079 + 0.6 + SEED_PHASE * 0.33) * 0.42 +
    Math.cos(z * 0.19 + SEED_PHASE * 0.17) * 0.18;
  return getRiverCenterX(z) - getRiverHalfWidth(z) - 1.58 + swing;
}

// ----------------------------------------------------------------------------
// SUB-BRANCH ALCOVE LAYOUT (pure, so terrain can carve clearings & trails)
// ----------------------------------------------------------------------------
export const SUB_VIGNETTES = [
  { side: -1, type: 'tea_pavilion', style: 'stepping', zh: '子分支 · 樱花曲水茶亭', en: 'Sakura Brook Tea Pavilion' },
  { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 山涧三叠飞瀑', en: 'Three-Tier Paper Waterfall' },
  { side: -1, type: 'bamboo_grove', style: 'stepping', zh: '子分支 · 翠竹添水唐臼', en: 'Bamboo Shishi-Odoshi Grove' },
  { side:  1, type: 'flower_terraces', style: 'stepping', zh: '子分支 · 叠层梯田蜂箱', en: 'Terraced Flower Apiary' },
  { side: -1, type: 'woodland_booknook', style: 'boardwalk', zh: '子分支 · 古树秋千书屋', en: 'Woodland Swing & Book Nook' },
  { side: -1, type: 'glider_belvedere', style: 'stepping', zh: '子分支 · 旷野鲤鱼旗台', en: 'Pastoral Koinobori Belvedere' },
  { side:  1, type: 'mountain_shrine', style: 'stepping', zh: '子分支 · 峡谷鸟居石祠', en: 'Canyon Torii Stone Shrine' },
  { side: -1, type: 'tea_pavilion', style: 'boardwalk', zh: '子分支 · 桃霞临崖茶寮', en: 'Rosy Cliff Tea Arbor' },
  { side:  1, type: 'woodland_booknook', style: 'stepping', zh: '子分支 · 岩台古木书斋', en: 'Mesa Old-Tree Book Nook' },
  { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 霜林三叠冰瀑', en: 'Alpine Three-Tier Cascade' },
  { side: -1, type: 'glider_belvedere', style: 'boardwalk', zh: '子分支 · 晴雪观星露台', en: 'Alpine Starlight Belvedere' },
  { side:  1, type: 'mountain_shrine', style: 'stepping', zh: '子分支 · 云松绘马石祠', en: 'Cloud-Pine Ema Shrine' }
];

const alcoveCache = new Map();
export function getAlcoveLayout(chunkIdx) {
  if (chunkIdx > 0) return null;
  if (alcoveCache.has(chunkIdx)) return alcoveCache.get(chunkIdx);
  if (alcoveCache.size > 160) alcoveCache.clear();

  const halfW = TERRAIN_HALF_W;
  const zMid = chunkIdx * CHUNK_LEN;
  const localIdx = (-chunkIdx) % 12;
  const base = SUB_VIGNETTES[localIdx];
  const side = chunkIdx < -11 ? (seeded(chunkIdx, 301) > 0.5 ? 1 : -1) : base.side;
  const spec = { ...base, side };
  const forkZ = zMid + 2.3 + seeded(chunkIdx, 450) * 2.0;
  const destZ = zMid - 0.9 - seeded(chunkIdx, 451) * 1.85;
  const L = { spec, side, forkZ, destZ, destX: 0, pts: null, valid: false };

  if (side < 0) {
    const roadForkX = getRoadCenterX(forkZ);
    const destX = Math.max(-halfW + 4.3, -8.4 - seeded(chunkIdx, 452) * 3.1);
    if (Math.abs(destX - roadForkX) > 2.5) {
      const midX = THREE.MathUtils.lerp(roadForkX, destX, 0.46 + seeded(chunkIdx, 455) * 0.14);
      const midZ = (forkZ + destZ) * 0.5 + (seeded(chunkIdx, 456) - 0.3) * 1.5;
      L.destX = destX;
      L.roadForkX = roadForkX;
      L.pts = [
        new THREE.Vector3(roadForkX - 0.42, 0.064, forkZ),
        new THREE.Vector3(midX, 0.064, midZ),
        new THREE.Vector3(destX + 1.05, 0.064, destZ + 0.4)
      ];
      L.valid = true;
    }
  } else {
    const rightBankX = getRiverCenterX(forkZ) + getRiverHalfWidth(forkZ) + 0.9;
    const destX = Math.min(halfW - 4.2, rightBankX + 3.8 + seeded(chunkIdx, 460) * 2.6);
    if (destX - rightBankX > 2.2) {
      const midZ = (forkZ + destZ) * 0.5 + (seeded(chunkIdx, 461) - 0.5) * 1.3;
      L.destX = destX;
      L.rightBankX = rightBankX;
      L.pts = [
        new THREE.Vector3(rightBankX, 0.064, forkZ - 0.55),
        new THREE.Vector3((rightBankX + destX) * 0.5, 0.064, midZ),
        new THREE.Vector3(destX - 1.0, 0.064, destZ + 0.35)
      ];
      L.valid = true;
    }
  }

  if (L.valid) {
    const curve = new THREE.CatmullRomCurve3(L.pts);
    L.samples = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i <= 12; i++) {
      const p = curve.getPoint(i / 12);
      L.samples.push(p.x, p.z);
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    minX = Math.min(minX, L.destX); maxX = Math.max(maxX, L.destX);
    minZ = Math.min(minZ, L.destZ); maxZ = Math.max(maxZ, L.destZ);
    L.bbox = [minX - 4.5, maxX + 4.5, minZ - 4.5, maxZ + 4.5];
  }
  alcoveCache.set(chunkIdx, L);
  return L;
}

// Smooth carve mask (1 = fully flattened) for alcove clearings & their trails
function alcoveFlattenMask(x, z) {
  const c = Math.round(z / CHUNK_LEN);
  let m = 0;
  for (let k = c - 1; k <= c + 1; k++) {
    const L = getAlcoveLayout(k);
    if (!L || !L.valid) continue;
    const bb = L.bbox;
    if (x < bb[0] || x > bb[1] || z < bb[2] || z > bb[3]) continue;
    const dd = Math.hypot(x - L.destX, z - L.destZ);
    m = Math.max(m, 1 - smooth(2.9, 4.8, dd));
    if (m >= 0.999) return 1;
    const s = L.samples;
    let best = Infinity;
    for (let i = 0; i < s.length - 2; i += 2) {
      const ax = s[i], az = s[i + 1], bx = s[i + 2], bz = s[i + 3];
      const vx = bx - ax, vz = bz - az;
      const len2 = vx * vx + vz * vz || 1e-6;
      let t = ((x - ax) * vx + (z - az) * vz) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = ax + vx * t - x, pz = az + vz * t - z;
      const d2 = px * px + pz * pz;
      if (d2 < best) best = d2;
    }
    m = Math.max(m, 1 - smooth(1.7, 3.4, Math.sqrt(best)));
  }
  return m;
}

// ----------------------------------------------------------------------------
// LANDFORM HEIGHT PROFILES (d = distance from riverbank, >0 on land)
// ----------------------------------------------------------------------------
function landformHeight(id, x, z, d, left) {
  const LF = LANDFORMS[id];
  const F = left ? LF.floorL : LF.floorR;
  if (d <= F) return 0;
  switch (id) {
    case 0: { // Valley: rolling tea-hills rising toward the folio margins
      const r = smooth(F, F + 6.0, d);
      const far = smooth(F + 5.0, F + 12.0, d);
      return r * (0.42 + 0.92 * fbm(x * 0.16, z * 0.16)) + far * 0.55 * fbm(x * 0.08 + 3.1, z * 0.08 + 0.7);
    }
    case 1: { // Plains: almost flat grassland with whisper-soft swells
      const r = smooth(F, F + 2.5, d);
      return r * (0.02 + 0.08 * fbm(x * 0.11, z * 0.11));
    }
    case 2: { // Canyon: dramatic stepped Zhangye Seven-Color Danxia cliffs & mesas
      const cliff = smooth(F, F + 1.85, d);
      const plateau = 1.72 + 0.36 * fbm(x * 0.1, z * 0.1);
      const raw = cliff * plateau + smooth(F + 5.6, F + 7.4, d) * (0.82 + 0.28 * fbm(x * 0.2 + 4.0, z * 0.2));
      const step = 0.68;
      const q = raw / step;
      const fl = Math.floor(q);
      const tq = (fl + smooth(0.48, 0.90, q - fl)) * step;
      return raw + (tq - raw) * 0.80;
    }
    default: { // Alpine: soaring Himalayan ridged snowpeaks flanking glacier road
      const r = smooth(F, F + 3.8, d);
      const n = fbm(x * 0.14, z * 0.14);
      const ridgedN = 1 - Math.abs(2 * fbm(x * 0.21 + 7.0, z * 0.21 + 2.0) - 1);
      return r * (0.55 + 0.72 * n) + smooth(F + 1.8, F + 9.2, d) * (0.95 + 1.45 * ridgedN);
    }
  }
}

const _hb = { i0: 0, i1: 1, t: 0 };
export function getTerrainHeight(x, z) {
  const rc = getRiverCenterX(z);
  const hw = getRiverHalfWidth(z);
  const dx = x - rc;
  const d = Math.abs(dx) - hw;
  if (d <= 2.4) return 0;
  const left = dx < 0;
  getLandformBlend(z, _hb);
  let h = landformHeight(_hb.i0, x, z, d, left);
  if (_hb.t > 0.001) h += (landformHeight(_hb.i1, x, z, d, left) - h) * _hb.t;
  if (h <= 0.0005) return 0;
  const m = alcoveFlattenMask(x, z);
  return m >= 0.999 ? 0 : h * (1 - m);
}

export function getGroundY(x, z) {
  return GROUND_Y + getTerrainHeight(x, z);
}

export function getTerrainSlope(x, z, h0 = getTerrainHeight(x, z)) {
  const e = 0.22;
  const hx = getTerrainHeight(x + e, z) - h0;
  const hz = getTerrainHeight(x, z + e) - h0;
  return Math.sqrt(hx * hx + hz * hz) / e;
}

// Lowest ground under a circular footprint (so big pop-ups never float on slopes)
export function getFootprintGroundY(x, z, r = 0) {
  let h = getTerrainHeight(x, z);
  if (r > 0.05) {
    h = Math.min(
      h,
      getTerrainHeight(x + r, z),
      getTerrainHeight(x - r, z),
      getTerrainHeight(x, z + r),
      getTerrainHeight(x, z - r)
    );
  }
  return GROUND_Y + h;
}

// ----------------------------------------------------------------------------
// LANDFORM GROUND PALETTES (soft, restful watercolor tones in linear space)
// ----------------------------------------------------------------------------
const C = (hex) => new THREE.Color(hex);
const PAL = {
  // Papercraft Rule 9: muted, slightly paler regional paper floors so printed folk cutouts & landmarks POP!
  valley: { floor: C(0xd0dcc0), low: C(0xb4cca2), high: C(0x7aa688), light: C(0xdce2c4), dark: C(0x638e78), earth: C(0xc2b08d) },
  plains: { floor: C(0xdfe0bc), base: C(0xd4d9ad), gold: C(0xe9d899), deep: C(0xb2c493), earth: C(0xcfbe95) },
  canyon: {
    // Northwest Zhangye Seven-Color Danxia (pale sunlit Gobi sand floor + vivid diagonal mineral rock strata!)
    floor: C(0xe8d9bc), top: C(0xc4b089), topAlt: C(0xb4a27d), rim: C(0xf0dbb0),
    bands: [C(0xd46a44), C(0xe5aa50), C(0x9e5446), C(0xc7563a), C(0x6e828f), C(0xdf8856)]
  },
  alpine: { floor: C(0xe2e8ee), meadow: C(0xcad6dc), rock: C(0x8899a8), rockDark: C(0x687b8d), snow: C(0xf4f6f8) }
};

const _ca = new THREE.Color();
const _cb = new THREE.Color();

function landformColor(id, x, z, h, slope, out) {
  const n = fbm(x * 0.21 + 11.0, z * 0.21 + 4.0);
  switch (id) {
    case 0: {
      const P = PAL.valley;
      out.copy(P.floor).lerp(P.low, smooth(0.0, 0.25, h)).lerp(P.high, smooth(0.5, 1.7, h));
      out.lerp(P.light, smooth(0.58, 0.78, n) * 0.55);
      out.lerp(P.dark, smooth(0.36, 0.18, n) * 0.4);
      out.lerp(P.earth, smooth(0.55, 1.2, slope) * 0.4);
      return out;
    }
    case 1: {
      const P = PAL.plains;
      out.copy(P.base).lerp(P.floor, 1 - smooth(0.0, 0.08, h));
      out.lerp(P.gold, smooth(0.6, 0.78, n) * 0.6);
      out.lerp(P.deep, smooth(0.34, 0.16, n) * 0.5);
      return out;
    }
    case 2: {
      const P = PAL.canyon;
      if (h < 0.03) return out.copy(P.floor).lerp(P.rim, smooth(0.6, 0.85, n) * 0.22);
      // Tilt Zhangye Danxia mineral strata gently along X/Z for authentic geological folding!
      const strataCoord = h / 0.38 + (x * 0.08 + z * 0.05) + n * 0.4;
      const band = P.bands[Math.abs(Math.floor(strataCoord)) % P.bands.length];
      const flat = 1 - smooth(0.22, 0.62, slope);
      _ca.copy(P.top).lerp(P.topAlt, smooth(0.42, 0.72, n));
      const rimHint = smooth(0.18, 0.45, slope) * (1 - smooth(0.45, 0.78, slope)) * smooth(0.5, 1.2, h);
      out.copy(band).lerp(_ca, flat).lerp(P.rim, rimHint * 0.48);
      out.lerp(P.floor, 1 - smooth(0.02, 0.26, h));
      return out;
    }
    default: {
      const P = PAL.alpine;
      out.copy(P.floor).lerp(P.meadow, smooth(0.0, 0.3, h));
      _cb.copy(P.rock).lerp(P.rockDark, smooth(0.4, 0.7, n));
      out.lerp(_cb, smooth(0.35, 0.95, slope) * smooth(0.0, 0.4, h));
      const snowAmt = smooth(0.45, 1.25, h + (n - 0.5) * 0.5) * (1 - smooth(0.6, 1.15, slope) * 0.85);
      out.lerp(P.snow, snowAmt);
      return out;
    }
  }
}

const _cblend = { i0: 0, i1: 1, t: 0 };
const _c1 = new THREE.Color();
export function getTerrainColor(x, z, h, slope, out) {
  getLandformBlend(z, _cblend);
  landformColor(_cblend.i0, x, z, h, slope, out);
  if (_cblend.t > 0.001) {
    landformColor(_cblend.i1, x, z, h, slope, _c1);
    out.lerp(_c1, _cblend.t);
  }
  return out;
}
