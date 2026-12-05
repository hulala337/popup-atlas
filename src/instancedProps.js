import * as THREE from 'three';
import { createSlottedTree, getContactShadowMaterial, SHADOW_GEO } from './models.js';
import { buildInstanceProto, SHADOW_PROXY_LAYER } from './staticBatch.js';
import { registerSeasonalMaterial } from './seasons.js';

// ============================================================================
// instancedProps.js — Dense, cheap fill for the folio:
//  * InstancedPopupBatch: whole forests rendered with a handful of draw calls,
//    yet every tree still folds up / down like a real pop-up card.
//  * Ground cover: grass tufts, wildflowers, pebbles, shrubs, snow mounds.
// ============================================================================

const protoCache = new Map();
let instancedShadowMat = null;
function getInstancedShadowMat(mats) {
  if (!instancedShadowMat) instancedShadowMat = getContactShadowMaterial(mats, 0.4).clone();
  return instancedShadowMat;
}
export function getTreeProto(mats, species) {
  const key = species;
  if (protoCache.has(key)) return protoCache.get(key);
  const obj = createSlottedTree(mats, species, 1.0, 0.37);
  const proto = buildInstanceProto(obj);
  protoCache.set(key, proto);
  return proto;
}

const _m1 = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _m3 = new THREE.Matrix4();

export class InstancedPopupBatch {
  constructor(proto, capacity, mats, shadowRadius = 0.44) {
    this.capacity = capacity;
    this.n = 0;
    this.mesh = new THREE.InstancedMesh(proto.geometry, proto.materials, capacity);
    this.mesh.castShadow = !proto.shadowGeometry;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;

    // One-draw shadow caster sharing the same instance matrices (shadow camera layer only)
    this.caster = null;
    if (proto.shadowGeometry) {
      this.caster = new THREE.InstancedMesh(proto.shadowGeometry, proto.shadowMaterial, capacity);
      this.caster.instanceMatrix = this.mesh.instanceMatrix;
      this.caster.castShadow = true;
      this.caster.receiveShadow = false;
      this.caster.frustumCulled = false;
      this.caster.count = 0;
      this.caster.layers.set(SHADOW_PROXY_LAYER);
    }

    this.shadow = new THREE.InstancedMesh(SHADOW_GEO, getInstancedShadowMat(mats), capacity);
    this.shadow.frustumCulled = false;
    this.shadow.count = 0;
    this.shadow.renderOrder = 1;
    this.shadowRadius = shadowRadius;

    this.data = new Float32Array(capacity * 8); // x,y,z,yaw,sx,sy,sz,progress
    this.base = [];
    this.written = new Float32Array(capacity).fill(-1);
  }

  add(x, y, z, yaw, sx, sy, sz) {
    if (this.n >= this.capacity) return false;
    const i = this.n++;
    const d = this.data;
    d[i * 8] = x; d[i * 8 + 1] = y; d[i * 8 + 2] = z; d[i * 8 + 3] = yaw;
    d[i * 8 + 4] = sx; d[i * 8 + 5] = sy; d[i * 8 + 6] = sz; d[i * 8 + 7] = 0;
    const m = new THREE.Matrix4().makeRotationY(yaw);
    m.scale(new THREE.Vector3(sx, sy, sz));
    this.base.push(m);
    return true;
  }

  finalize() {
    this.mesh.count = this.n;
    this.shadow.count = this.n;
    if (this.caster) this.caster.count = this.n;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this.n; i++) {
      this.mesh.setMatrixAt(i, zero);
      this.shadow.setMatrixAt(i, zero);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.shadow.instanceMatrix.needsUpdate = true;
  }

  update(dt, anchorZ, pageFold, waveTime, waveOriginZ) {
    const d = this.data;
    const k = Math.min(1, dt * (pageFold < 0.99 ? 14.5 : 6.8));
    let dirty = false;
    for (let i = 0; i < this.n; i++) {
      const o = i * 8;
      const relZ = d[o + 2] - anchorZ;
      let target = 1;
      if (relZ < -18.5) target = Math.max(0, 1 - (-18.5 - relZ) / 4.8);
      else if (relZ > 13.4) target = Math.max(0, 1 - (relZ - 13.4) / 3.8);
      if (waveTime >= 0) {
        const wf = Math.abs(d[o + 2] - waveOriginZ) - waveTime * 18;
        if (Math.abs(wf) < 3.5) target *= Math.max(0.12, 1 - Math.cos((wf / 3.5) * Math.PI * 0.5) * 0.85);
      }
      target *= pageFold;

      let p = d[o + 7];
      if (Math.abs(target - p) < 0.002) p = target;
      else p += (target - p) * k;
      d[o + 7] = p;
      if (this.written[i] === p) continue;
      this.written[i] = p;
      dirty = true;

      const eased = p < 1 ? 1 - Math.pow(1 - p, 2.4) : 1;
      if (eased <= 0.015) {
        _m3.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _m3);
        this.shadow.setMatrixAt(i, _m3);
        continue;
      }
      if (eased >= 0.999) {
        _m3.copy(this.base[i]);
      } else {
        _m1.makeRotationX((1 - eased) * (Math.PI * 0.48) * (relZ < 0 ? -1 : 1));
        _m2.makeScale(1, Math.max(0.02, eased), Math.max(0.18, eased));
        _m1.multiply(_m2);
        _m3.multiplyMatrices(_m1, this.base[i]);
      }
      _m3.setPosition(d[o], d[o + 1], d[o + 2]);
      this.mesh.setMatrixAt(i, _m3);

      const sr = this.shadowRadius * d[o + 4] * eased;
      _m3.makeScale(sr, 1, sr);
      _m3.setPosition(d[o], d[o + 1] + 0.012, d[o + 2]);
      this.shadow.setMatrixAt(i, _m3);
    }
    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.shadow.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.mesh.dispose();
    this.shadow.dispose();
  }
}

// ----------------------------------------------------------------------------
// GROUND COVER (static instanced micro-props, clipped to the folio)
// ----------------------------------------------------------------------------
let COVER = null;
function getCoverAssets(clipPlanes) {
  if (COVER) return COVER;
  const mk = (hex, seasonal = true, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.96,
      metalness: 0,
      flatShading: true,
      clippingPlanes: clipPlanes,
      ...extra
    });
    if (seasonal) registerSeasonalMaterial(m);
    return m;
  };
  const tuftGeo = new THREE.ConeGeometry(0.05, 0.17, 3);
  tuftGeo.translate(0, 0.085, 0);
  const flowerGeo = new THREE.OctahedronGeometry(0.042, 0);
  flowerGeo.translate(0, 0.14, 0);
  const pebbleGeo = new THREE.DodecahedronGeometry(0.075, 0);
  pebbleGeo.scale(1, 0.55, 1);
  const shrubGeo = new THREE.IcosahedronGeometry(0.15, 0);
  shrubGeo.scale(1, 0.72, 1);
  shrubGeo.translate(0, 0.08, 0);
  const moundGeo = new THREE.IcosahedronGeometry(0.2, 0);
  moundGeo.scale(1.2, 0.42, 1);
  const rockGeo = new THREE.DodecahedronGeometry(0.2, 0);
  rockGeo.scale(1, 0.7, 0.9);
  rockGeo.translate(0, 0.06, 0);
  [tuftGeo, flowerGeo, pebbleGeo, shrubGeo, moundGeo, rockGeo].forEach((g) => { g.userData.pooled = true; });

  COVER = {
    tuftGeo, flowerGeo, pebbleGeo, shrubGeo, moundGeo, rockGeo,
    grassMat: mk(0x84b36e),
    meadowMat: mk(0x9cc277),
    flowerMat: mk(0xffffff, false),
    pebbleMat: mk(0xc2bcae, false),
    shrubMat: mk(0xc47b43, false),    // Warm Northwest desert tamarisk scrub (zero green lawn bushes in Danxia!)
    sageMat: mk(0xcfa168, false),     // Sun-baked Gobi ochre scrub
    snowMat: mk(0xe6ecef, false, { roughness: 0.96 }),
    rockMat: mk(0x9aa6ad, false),
    sandRockMat: mk(0xbd6846, false)  // Danxia mineral terracotta-ochre rock outcrop
  };
  return COVER;
}

const FLOWER_COLORS = [0xf4b2bd, 0xf2d066, 0xfaf3e6, 0xb6a5de, 0xe9846c].map((h) => new THREE.Color(h));
const _dummy = new THREE.Object3D();
const _c = new THREE.Color();

/**
 * Build instanced ground cover for a chunk.
 * specs: [{ kind, x, y, z, s, yaw, color? }]
 */
export function buildGroundCover(specs, clipPlanes) {
  const A = getCoverAssets(clipPlanes);
  const kinds = {
    tuft: { geo: A.tuftGeo, mat: A.grassMat },
    meadow: { geo: A.tuftGeo, mat: A.meadowMat },
    flower: { geo: A.flowerGeo, mat: A.flowerMat },
    pebble: { geo: A.pebbleGeo, mat: A.pebbleMat },
    shrub: { geo: A.shrubGeo, mat: A.shrubMat },
    sage: { geo: A.shrubGeo, mat: A.sageMat },
    mound: { geo: A.moundGeo, mat: A.snowMat },
    rock: { geo: A.rockGeo, mat: A.rockMat },
    sandrock: { geo: A.rockGeo, mat: A.sandRockMat }
  };
  const byKind = new Map();
  specs.forEach((s) => {
    if (!byKind.has(s.kind)) byKind.set(s.kind, []);
    byKind.get(s.kind).push(s);
  });
  const group = new THREE.Group();
  byKind.forEach((list, kind) => {
    const K = kinds[kind];
    if (!K || !list.length) return;
    const im = new THREE.InstancedMesh(K.geo, K.mat, list.length);
    im.frustumCulled = false;
    im.castShadow = kind === 'rock' || kind === 'sandrock' || kind === 'shrub';
    im.receiveShadow = true;
    list.forEach((s, i) => {
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(0, s.yaw || 0, 0);
      _dummy.scale.set(s.s, s.sy ?? s.s, s.s);
      _dummy.updateMatrix();
      im.setMatrixAt(i, _dummy.matrix);
      if (kind === 'flower') {
        im.setColorAt(i, FLOWER_COLORS[s.color % FLOWER_COLORS.length]);
      } else {
        const v = s.tint ?? 1;
        im.setColorAt(i, _c.setRGB(v, v, v));
      }
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    group.add(im);
  });
  return group;
}
