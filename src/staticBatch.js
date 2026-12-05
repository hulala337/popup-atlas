import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { registerSeasonalMaterial } from './seasons.js';

// ============================================================================
// staticBatch.js — Draw-call reduction for the pop-up book.
//  * bakeStaticObject(root): merges every STATIC sub-mesh of a pop-up into one
//    multi-material mesh. Animated pop-ups are probed (animate(t) at several
//    times) so only the truly moving parts stay separate.
//  * Identical materials are canonicalised so same-colour parts share a group.
//  * Shadow casting goes through a single-draw "shadow proxy" that lives on
//    layer 1 (rendered only by the sun's shadow camera).
//  * buildInstanceProto(obj): prototype geometry + materials for InstancedMesh.
// ============================================================================

export const SHADOW_PROXY_LAYER = 1;
const SHADOW_PROXY_MAT = new THREE.MeshBasicMaterial({ color: 0x000000 });

const _inv = new THREE.Matrix4();
const _rel = new THREE.Matrix4();

// ---------------------------------------------------------------------------
// Material canonicalisation
// ---------------------------------------------------------------------------
const canon = new Map();
const clipIds = new WeakMap();
let clipSeq = 1;
function clipId(arr) {
  if (!arr || !arr.length) return 0;
  if (!clipIds.has(arr)) clipIds.set(arr, clipSeq++);
  return clipIds.get(arr);
}
const hex = (c) => (c && c.isColor ? c.getHexString() : '');
function canonicalMaterial(m) {
  if (!m || m.isShaderMaterial || m.userData?.noCanon) return m;
  const sb = m.userData && m.userData.seasonBase && m.userData.seasonBase.isColor ? m.userData.seasonBase : null;
  const key = [
    m.type,
    sb ? 's' + hex(sb) : hex(m.color),
    m.map?.uuid, m.bumpMap?.uuid, m.normalMap?.uuid, m.emissiveMap?.uuid, m.alphaMap?.uuid,
    m.bumpScale, m.roughness, m.metalness, m.side, m.transparent, m.opacity, m.depthWrite,
    hex(m.emissive), m.emissiveIntensity, clipId(m.clippingPlanes), m.vertexColors, m.flatShading,
    m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : '', m.alphaTest
  ].join('|');
  if (!canon.has(key)) canon.set(key, m);
  return canon.get(key);
}

// ---------------------------------------------------------------------------
// Geometry extraction
// ---------------------------------------------------------------------------
function extractPart(srcGeo, start, count, matrix) {
  const pos = srcGeo.attributes.position;
  if (!pos) return null;
  const nor = srcGeo.attributes.normal;
  const uvA = srcGeo.attributes.uv;
  const index = srcGeo.index;
  const total = index ? index.count : pos.count;
  const s = Math.max(0, start || 0);
  const c = Math.min(count === undefined || count === Infinity ? total - s : count, total - s);
  const triCount = Math.floor(c / 3);
  if (triCount <= 0) return null;
  const n = triCount * 3;

  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const vi = index ? index.getX(s + i) : s + i;
    P[i * 3] = pos.getX(vi);
    P[i * 3 + 1] = pos.getY(vi);
    P[i * 3 + 2] = pos.getZ(vi);
    if (nor) {
      N[i * 3] = nor.getX(vi);
      N[i * 3 + 1] = nor.getY(vi);
      N[i * 3 + 2] = nor.getZ(vi);
    }
    if (uvA) {
      U[i * 2] = uvA.getX(vi);
      U[i * 2 + 1] = uvA.getY(vi);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (!nor) g.computeVertexNormals();
  g.applyMatrix4(matrix);

  if (matrix.determinant() < 0) {
    const p = g.attributes.position.array;
    const nn = g.attributes.normal.array;
    const uu = g.attributes.uv.array;
    for (let t = 0; t < n; t += 3) {
      const i1 = t + 1;
      const i2 = t + 2;
      for (let k = 0; k < 3; k++) {
        let tmp = p[i1 * 3 + k]; p[i1 * 3 + k] = p[i2 * 3 + k]; p[i2 * 3 + k] = tmp;
        tmp = nn[i1 * 3 + k]; nn[i1 * 3 + k] = nn[i2 * 3 + k]; nn[i2 * 3 + k] = tmp;
      }
      for (let k = 0; k < 2; k++) {
        const tmp = uu[i1 * 2 + k]; uu[i1 * 2 + k] = uu[i2 * 2 + k]; uu[i2 * 2 + k] = tmp;
      }
    }
  }
  return g;
}

// ---------------------------------------------------------------------------
// Animation probing: find which nodes actually move / change
// ---------------------------------------------------------------------------
function snapNode(o, out, off) {
  const p = o.position, q = o.quaternion, s = o.scale;
  out[off] = p.x; out[off + 1] = p.y; out[off + 2] = p.z;
  out[off + 3] = q.x; out[off + 4] = q.y; out[off + 5] = q.z; out[off + 6] = q.w;
  out[off + 7] = s.x; out[off + 8] = s.y; out[off + 9] = s.z;
  out[off + 10] = o.visible ? 1 : 0;
  let m = o.isMesh ? (Array.isArray(o.material) ? o.material[0] : o.material) : null;
  out[off + 11] = m ? m.id : -1;
  out[off + 12] = m && m.color ? m.color.r + m.color.g * 3.1 + m.color.b * 7.3 : 0;
  out[off + 13] = m ? (m.opacity ?? 1) + (m.emissiveIntensity ?? 0) * 5.7 + (m.visible ? 0 : 11) : 0;
}
const SNAP = 14;

function probeDynamicNodes(root) {
  const dyn = new Set();
  const nodes = [];
  root.traverse((o) => { if (o !== root) nodes.push(o); });
  // Nested self-animating nodes are always dynamic
  nodes.forEach((o) => {
    const ud = o.userData;
    if (ud && (typeof ud.animate === 'function' || typeof ud.update === 'function')) dyn.add(o);
  });
  if (typeof root.userData.animate === 'function') {
    const base = new Float64Array(nodes.length * SNAP);
    const cur = new Float64Array(SNAP);
    nodes.forEach((o, i) => snapNode(o, base, i * SNAP));
    const times = [0.0, 1.37, 3.91, 7.33];
    for (const t of times) {
      try {
        root.userData.animate(t);
      } catch (e) {
        return null; // unpredictable -> do not bake at all
      }
      for (let i = 0; i < nodes.length; i++) {
        if (dyn.has(nodes[i])) continue;
        snapNode(nodes[i], cur, 0);
        const o = i * SNAP;
        for (let k = 0; k < SNAP; k++) {
          if (Math.abs(cur[k] - base[o + k]) > 1e-5) {
            dyn.add(nodes[i]);
            break;
          }
        }
      }
    }
  }
  // Close over descendants
  const closed = new Set();
  dyn.forEach((o) => o.traverse((d) => closed.add(d)));
  return closed;
}

function rootHasForeignHooks(root) {
  const ud = root.userData;
  if (!ud) return false;
  for (const k in ud) {
    if (k !== 'animate' && typeof ud[k] === 'function') return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Collect static parts
// ---------------------------------------------------------------------------
function collectParts(root, { skipShadows = false, dynamic = null, canonical = true } = {}) {
  root.updateMatrixWorld(true);
  _inv.copy(root.matrixWorld).invert();
  const buckets = new Map();
  const proxyGeos = [];
  const consumed = [];

  root.traverse((o) => {
    if (o === root || !o.isMesh) return;
    if (o.isInstancedMesh || o.isSkinnedMesh || o.userData.noBake) return;
    if (dynamic && dynamic.has(o)) return;
    for (let p = o; p && p !== root; p = p.parent) {
      if (!p.visible) return;
      if (dynamic && dynamic.has(p)) return;
    }
    if (skipShadows && o.userData.isContactShadow) {
      consumed.push(o);
      return;
    }

    _rel.multiplyMatrices(_inv, o.matrixWorld);
    const geo = o.geometry;
    const matList = Array.isArray(o.material) ? o.material : null;
    const pushPart = (rawMat, start, count) => {
      if (!rawMat) return;
      const mat = canonical ? canonicalMaterial(rawMat) : rawMat;
      const part = extractPart(geo, start, count, _rel);
      if (!part) return;
      const key = `${mat.uuid}|${o.receiveShadow ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) {
        b = { material: mat, receive: o.receiveShadow, geos: [] };
        buckets.set(key, b);
      }
      b.geos.push(part);
      if (o.castShadow && !mat.transparent) proxyGeos.push(part);
    };

    if (matList) {
      if (geo.groups && geo.groups.length) {
        geo.groups.forEach((gr) => pushPart(matList[gr.materialIndex ?? 0], gr.start, gr.count));
      } else {
        pushPart(matList[0], 0, Infinity);
      }
    } else {
      pushPart(o.material, 0, Infinity);
    }
    consumed.push(o);
  });

  return { buckets, consumed, proxyGeos };
}

function mergeBucketList(list) {
  const geos = [];
  const mats = [];
  list.forEach((b) => {
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (merged) {
      geos.push(merged);
      mats.push(b.material);
    }
  });
  if (!geos.length) return null;
  const geometry = geos.length === 1 ? geos[0].clone() : mergeGeometries(geos, true);
  if (geos.length === 1) {
    geometry.clearGroups();
    geometry.addGroup(0, geometry.attributes.position.count, 0);
  }
  return { geometry, materials: mats };
}

function makeShadowProxy(proxyGeos) {
  if (!proxyGeos.length) return null;
  const g = proxyGeos.length === 1 ? proxyGeos[0].clone() : mergeGeometries(proxyGeos, false);
  if (!g) return null;
  g.deleteAttribute('uv');
  const proxy = new THREE.Mesh(g, SHADOW_PROXY_MAT);
  proxy.castShadow = true;
  proxy.receiveShadow = false;
  proxy.layers.set(SHADOW_PROXY_LAYER);
  proxy.userData.shadowProxy = true;
  return proxy;
}

/**
 * Merge all static sub-meshes under `root` (animated parts stay live).
 * Returns true when anything was baked.
 */
export function bakeStaticObject(root, { force = false } = {}) {
  if (!root) return false;
  if (!force && rootHasForeignHooks(root)) return false;
  const dynamic = force ? null : probeDynamicNodes(root);
  if (dynamic === null && !force) return false;

  const { buckets, consumed, proxyGeos } = collectParts(root, { dynamic });
  if (consumed.length < 2) return false;

  consumed.forEach((o) => {
    if (o.parent) o.parent.remove(o);
  });
  const empties = [];
  root.traverse((o) => {
    if (o !== root && !o.isMesh && o.children.length === 0 && o.type === 'Group' && !(dynamic && dynamic.has(o))) {
      empties.push(o);
    }
  });
  empties.forEach((o) => o.parent && o.parent.remove(o));

  const byReceive = new Map();
  buckets.forEach((b) => {
    const k = b.receive ? 1 : 0;
    if (!byReceive.has(k)) byReceive.set(k, []);
    byReceive.get(k).push(b);
  });
  byReceive.forEach((list, k) => {
    const res = mergeBucketList(list);
    if (!res) return;
    const mesh = new THREE.Mesh(res.geometry, res.materials);
    mesh.castShadow = false;
    mesh.receiveShadow = k === 1;
    mesh.userData.baked = true;
    root.add(mesh);
  });
  const proxy = makeShadowProxy(proxyGeos);
  if (proxy) root.add(proxy);
  return true;
}

/**
 * Bake a prototype into { geometry (with groups), materials, shadowGeometry }.
 * Contact-shadow planes are dropped (instanced batches draw their own).
 */
export function buildInstanceProto(obj) {
  const { buckets, proxyGeos } = collectParts(obj, { skipShadows: true, canonical: false });
  const list = [];
  buckets.forEach((b) => list.push(b));
  const res = mergeBucketList(list);
  if (!res) return null;
  // Dedicated material clones: sharing one material between instanced & plain meshes
  // forces three.js to swap shader programs every draw (hidden CPU cost).
  res.materials = res.materials.map((m) => {
    const c = m.clone();
    if (m.userData && m.userData.seasonBase && m.userData.seasonBase.isColor) {
      c.userData = {};
      c.color.copy(m.userData.seasonBase);
      registerSeasonalMaterial(c);
    }
    return c;
  });
  res.geometry.userData.pooled = true;
  res.geometry.computeBoundingSphere();
  const sg = proxyGeos.length ? (proxyGeos.length === 1 ? proxyGeos[0].clone() : mergeGeometries(proxyGeos, false)) : null;
  if (sg) {
    sg.deleteAttribute('uv');
    sg.userData.pooled = true;
  }
  res.shadowGeometry = sg;
  res.shadowMaterial = SHADOW_PROXY_MAT;
  return res;
}
