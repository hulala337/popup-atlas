import * as THREE from 'three';
import { MINI_SCALE, makeDieCutMesh, addContactShadow, poolGeo } from './models.js';
import { registerSeasonalMaterial } from './seasons.js';

// ============================================================================
// INTERNAL SHARED HELPERS
// ============================================================================

function seeded(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function createClippedMatResolver(clipPlanes) {
  if (!clipPlanes) {
    return {
      get: (mat) => mat,
      makeCard: (mats, hex, opts = {}) => mats.makeCard(hex, opts)
    };
  }
  const cache = new Map();
  const get = (mat) => {
    if (!mat) return mat;
    if (cache.has(mat)) return cache.get(mat);
    const cloned = mat.clone();
    cloned.clippingPlanes = clipPlanes;
    cloned.clipShadows = true;
    if (mat.userData?.seasonBase) {
      cloned.color.copy(mat.userData.seasonBase);
      registerSeasonalMaterial(cloned);
    }
    cache.set(mat, cloned);
    return cloned;
  };
  const makeCard = (mats, hex, opts = {}) => {
    const m = mats.makeCard(hex, opts);
    m.clippingPlanes = clipPlanes;
    m.clipShadows = true;
    return m;
  };
  return { get, makeCard };
}

/**
 * Extrudes a flat 2D Shape into a horizontal papercraft slab resting at y = 0
 * with total height = `height` and pure cutEdgeRim edges.
 */
function makeFlatDieCutMesh(shape, height, faceMat, rimMat, bevel = 0.004, curveSegments = 10) {
  const depth = Math.max(0.004, height - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments
  });
  geo.rotateX(-Math.PI / 2);
  if (bevel > 0) geo.translate(0, bevel, 0);
  const mesh = new THREE.Mesh(geo, [faceMat, rimMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds an organic rounded pebble/flagstone 2D Shape.
 */
function makeOrganicStoneShape(rx, rz, seedOffset = 0, lobes = 10) {
  const shape = new THREE.Shape();
  const pts = [];
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const jitter = 0.86 + seeded(seedOffset + i * 2.31) * 0.24;
    pts.push(new THREE.Vector2(Math.cos(a) * rx * jitter, Math.sin(a) * rz * jitter));
  }
  const firstMidX = (pts[lobes - 1].x + pts[0].x) * 0.5;
  const firstMidY = (pts[lobes - 1].y + pts[0].y) * 0.5;
  shape.moveTo(firstMidX, firstMidY);
  for (let i = 0; i < lobes; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % lobes];
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    shape.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a clean rectangular-section continuous curb/beam strip along an offset of `curve`.
 */
function buildCurveCurbGeometry(curve, lateralOffset, width, height, yBase, segments) {
  const halfW = width * 0.5;
  const yTop = yBase + height;

  const leftPts = [];
  const rightPts = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const hLen = Math.hypot(t.x, t.z) || 1;
    const nx = -t.z / hLen;
    const nz = t.x / hLen;
    const cx = p.x + nx * lateralOffset;
    const cz = p.z + nz * lateralOffset;
    leftPts.push({ x: cx - nx * halfW, y: p.y, z: cz - nz * halfW });
    rightPts.push({ x: cx + nx * halfW, y: p.y, z: cz + nz * halfW });
  }

  const positions = [];
  const uvs = [];
  const indices = [];

  const pushQuad = (a, b, c, d, u0, u1) => {
    const base = positions.length / 3;
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  for (let i = 0; i < segments; i++) {
    const u0 = (i / segments) * 4;
    const u1 = ((i + 1) / segments) * 4;
    const l0 = leftPts[i];
    const r0 = rightPts[i];
    const l1 = leftPts[i + 1];
    const r1 = rightPts[i + 1];

    const l0B = [l0.x, l0.y + yBase, l0.z];
    const r0B = [r0.x, r0.y + yBase, r0.z];
    const l1B = [l1.x, l1.y + yBase, l1.z];
    const r1B = [r1.x, r1.y + yBase, r1.z];

    const l0T = [l0.x, l0.y + yTop, l0.z];
    const r0T = [r0.x, r0.y + yTop, r0.z];
    const l1T = [l1.x, l1.y + yTop, l1.z];
    const r1T = [r1.x, r1.y + yTop, r1.z];

    // Top face
    pushQuad(l0T, r0T, r1T, l1T, u0, u1);
    // Outer/inner side faces
    pushQuad(r0B, r1B, r1T, r0T, u0, u1);
    pushQuad(l1B, l0B, l0T, l1T, u0, u1);
  }

  // End caps (outward normals)
  const sL = leftPts[0];
  const sR = rightPts[0];
  pushQuad(
    [sL.x, sL.y + yBase, sL.z],
    [sR.x, sR.y + yBase, sR.z],
    [sR.x, sR.y + yTop, sR.z],
    [sL.x, sL.y + yTop, sL.z],
    0, 0.25
  );
  const eL = leftPts[segments];
  const eR = rightPts[segments];
  pushQuad(
    [eR.x, eR.y + yBase, eR.z],
    [eL.x, eL.y + yBase, eL.z],
    [eL.x, eL.y + yTop, eL.z],
    [eR.x, eR.y + yTop, eR.z],
    0, 0.25
  );

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a clean halo-free carved stone paper lantern (石灯笼 / 雪见灯笼).
 */
function createCarvedStoneLantern(mats, scale = 1.0, roofMat = null) {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const stoneMat = mats.ivoryCard;
  const plinthMat = mats.parchmentWarm;
  const capMat = roofMat ?? mats.roofSlate;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.10, 6), plinthMat);
  base.position.y = 0.05;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.34, 6), stoneMat);
  post.position.y = 0.27;
  post.castShadow = true;
  group.add(post);

  const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.07, 6), plinthMat);
  platform.position.y = 0.47;
  platform.castShadow = true;
  group.add(platform);

  // Warm backlit vellum core — strictly un-haloed (no THREE.Sprite!)
  const vellumCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.17, 6),
    mats.glowingVellum
  );
  vellumCore.position.y = 0.59;
  group.add(vellumCore);

  // 4 corner stone lattice mullions framing the vellum core
  const mullionGeo = new THREE.BoxGeometry(0.028, 0.19, 0.028);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const m = new THREE.Mesh(mullionGeo, stoneMat);
    m.position.set(Math.cos(a) * 0.105, 0.59, Math.sin(a) * 0.105);
    m.castShadow = true;
    group.add(m);
  }

  // Curved flared pagoda stone roof with crisp cutEdgeRim trim
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.27, 0.16, 6),
    [capMat, mats.cutEdgeRim]
  );
  roof.position.y = 0.76;
  roof.castShadow = true;
  group.add(roof);

  const roofRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.268, 0.276, 0.024, 6),
    mats.cutEdgeRim
  );
  roofRim.position.y = 0.688;
  group.add(roofRim);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), plinthMat);
  finial.position.y = 0.86;
  finial.castShadow = true;
  group.add(finial);

  return group;
}

/**
 * Creates a miniature slotted pine/accent shrub card.
 */
function createMiniSlottedShrub(mats, faceMat, width = 0.48, height = 0.72) {
  const g = new THREE.Group();
  const hw = width * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw * 0.16, 0);
  sh.lineTo(-hw * 0.16, height * 0.16);
  sh.lineTo(-hw, height * 0.14);
  sh.lineTo(-hw * 0.45, height * 0.52);
  sh.lineTo(-hw * 0.72, height * 0.49);
  sh.lineTo(0, height);
  sh.lineTo(hw * 0.72, height * 0.49);
  sh.lineTo(hw * 0.45, height * 0.52);
  sh.lineTo(hw, height * 0.14);
  sh.lineTo(hw * 0.16, height * 0.16);
  sh.lineTo(hw * 0.16, 0);
  sh.closePath();

  const cardA = makeDieCutMesh(sh, 0.026, faceMat, mats.cutEdgeRim, 0.006);
  cardA.position.z = -0.013;
  const cardB = makeDieCutMesh(sh, 0.026, faceMat, mats.cutEdgeRim, 0.006);
  cardB.rotation.y = Math.PI / 2;
  cardB.position.x = -0.013;
  g.add(cardA, cardB);
  return g;
}

/**
 * Builds a closed accordion-pleated waterfall paper ribbon sweeping down an S-curve profile.
 */
function buildPleatedCascadeGeometry(width, dropH, reachZ, pleats = 6, thickness = 0.036, steps = 12) {
  const cols = pleats * 2;
  const positions = [];
  const indices = [];

  const getProfile = (v) => {
    // Graceful waterfall crest at top (v=0) curving steeply down to splash base (v=1)
    const easeOut = 1 - Math.pow(1 - v, 2.1);
    const z = reachZ * Math.sin(v * Math.PI * 0.5);
    const y = dropH * (1 - easeOut);
    // Tangent along curve in (y, z)
    const dt = 0.01;
    const v2 = Math.min(1, v + dt);
    const z2 = reachZ * Math.sin(v2 * Math.PI * 0.5);
    const y2 = dropH * (1 - (1 - Math.pow(1 - v2, 2.1)));
    const dz = z2 - z;
    const dy = y2 - y;
    const len = Math.hypot(dy, dz) || 1;
    // Outward normal in YZ plane
    const ny = dz / len;
    const nz = -dy / len;
    return { y, z, ny, nz };
  };

  // Generate front & back vertex grids
  const ringStride = cols + 1;
  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    for (let r = 0; r <= steps; r++) {
      const v = r / steps;
      const prof = getProfile(v);
      const flare = 1 + v * 0.18;
      const pleatAmp = 0.032 * (0.6 + 0.4 * Math.sin(v * Math.PI));
      for (let c = 0; c <= cols; c++) {
        const u = c / cols - 0.5;
        const x = u * width * flare;
        const pleat = (c % 2 === 0 ? 1 : -1) * pleatAmp;
        const off = pleat + sign * thickness * 0.5;
        positions.push(x, prof.y + prof.ny * off, prof.z + prof.nz * off);
      }
    }
  }

  const backOffset = (steps + 1) * ringStride;
  for (let r = 0; r < steps; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * ringStride + c;
      const b = a + 1;
      const d = (r + 1) * ringStride + c;
      const e = d + 1;
      indices.push(a, d, b, b, d, e);

      const ba = backOffset + a;
      const bb = backOffset + b;
      const bd = backOffset + d;
      const be = backOffset + e;
      indices.push(ba, bb, bd, bb, be, bd);
    }
  }

  // Side walls (left c=0 and right c=cols)
  for (let r = 0; r < steps; r++) {
    const f0 = r * ringStride;
    const f1 = (r + 1) * ringStride;
    const b0 = backOffset + f0;
    const b1 = backOffset + f1;
    indices.push(f0, b0, f1, f1, b0, b1);

    const rf0 = r * ringStride + cols;
    const rf1 = (r + 1) * ringStride + cols;
    const rb0 = backOffset + rf0;
    const rb1 = backOffset + rf1;
    indices.push(rf0, rf1, rb0, rf1, rb1, rb0);
  }

  // Top & bottom caps
  for (let c = 0; c < cols; c++) {
    const ft0 = c;
    const ft1 = c + 1;
    const bt0 = backOffset + c;
    const bt1 = backOffset + c + 1;
    indices.push(ft0, ft1, bt0, ft1, bt1, bt0);

    const row = steps * ringStride;
    const fb0 = row + c;
    const fb1 = row + c + 1;
    const bb0 = backOffset + fb0;
    const bb1 = backOffset + fb1;
    indices.push(fb0, bb0, fb1, fb1, bb0, bb1);
  }

  const baseGeo = new THREE.BufferGeometry();
  baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  baseGeo.setIndex(indices);
  const nonIndexed = baseGeo.toNonIndexed();
  baseGeo.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

// ============================================================================
// 1. SUB-BRANCH PATHS: STEPPING STONES (汀步石) & ELEVATED WOOD BOARDWALK (木栈道)
// ============================================================================
export function createSubBranchPath(mats, localPoints, style = 'stepping', clipPlanes = null) {
  const group = new THREE.Group();
  if (!localPoints || localPoints.length < 2) return group;

  const pts = localPoints.map((p) =>
    p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(p.x, p.y ?? 0.06, p.z)
  );
  const curve = new THREE.CatmullRomCurve3(pts);
  const totalLen = curve.getLength();
  if (totalLen < 0.05) return group;

  const matRes = createClippedMatResolver(clipPlanes);

  if (style === 'boardwalk') {
    const birchLight = matRes.get(mats.kraftLight);
    const birchAlt = matRes.get(mats.parchmentWarm);
    const curbMat = matRes.get(mats.kraftMid);
    const postMat = matRes.get(mats.kraftDark);
    const capMat = matRes.get(mats.ivoryCard);

    const halfW = 0.27;
    const deckBaseY = 0.044;
    const plankThickness = 0.022;
    const plankSpacing = 0.135;
    const plankCount = Math.max(4, Math.round(totalLen / plankSpacing) + 1);

    const plankGeo = new THREE.BoxGeometry(halfW * 1.94, plankThickness, 0.094);
    const evenCount = Math.ceil(plankCount / 2);
    const oddCount = Math.floor(plankCount / 2);

    const evenPlanks = new THREE.InstancedMesh(plankGeo, birchLight, evenCount);
    evenPlanks.castShadow = true;
    evenPlanks.receiveShadow = true;
    evenPlanks.frustumCulled = false;

    const oddPlanks = new THREE.InstancedMesh(plankGeo, birchAlt, Math.max(1, oddCount));
    oddPlanks.castShadow = true;
    oddPlanks.receiveShadow = true;
    oddPlanks.frustumCulled = false;

    const dummy = new THREE.Object3D();
    let eIdx = 0;
    let oIdx = 0;

    for (let i = 0; i < plankCount; i++) {
      const u = plankCount === 1 ? 0 : i / (plankCount - 1);
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const yaw = Math.atan2(t.x, t.z);

      dummy.position.set(p.x, p.y + deckBaseY + plankThickness * 0.5, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();

      if (i % 2 === 0) {
        evenPlanks.setMatrixAt(eIdx++, dummy.matrix);
      } else {
        oddPlanks.setMatrixAt(oIdx++, dummy.matrix);
      }
    }
    evenPlanks.instanceMatrix.needsUpdate = true;
    oddPlanks.instanceMatrix.needsUpdate = true;
    group.add(evenPlanks);
    if (oddCount > 0) group.add(oddPlanks);

    // Continuous low side curbs following left & right offsets of the curve
    const curbSegs = Math.max(12, Math.ceil(totalLen * 5));
    const curbOffset = halfW + 0.015;
    const leftCurbGeo = buildCurveCurbGeometry(curve, -curbOffset, 0.044, 0.052, deckBaseY - 0.010, curbSegs);
    const rightCurbGeo = buildCurveCurbGeometry(curve, curbOffset, 0.044, 0.052, deckBaseY - 0.010, curbSegs);

    const leftCurb = new THREE.Mesh(leftCurbGeo, curbMat);
    leftCurb.castShadow = true;
    leftCurb.receiveShadow = true;
    const rightCurb = new THREE.Mesh(rightCurbGeo, curbMat);
    rightCurb.castShadow = true;
    rightCurb.receiveShadow = true;
    group.add(leftCurb, rightCurb);

    // Tiny corner & interval posts + ground support pilings
    const postInterval = 0.85;
    const postStations = Math.max(2, Math.round(totalLen / postInterval) + 1);
    const totalPosts = postStations * 2;
    const postGeo = new THREE.BoxGeometry(0.048, 0.138, 0.048);
    const postCapGeo = new THREE.BoxGeometry(0.056, 0.018, 0.056);

    const postsMesh = new THREE.InstancedMesh(postGeo, postMat, totalPosts);
    postsMesh.castShadow = true;
    postsMesh.receiveShadow = true;
    postsMesh.frustumCulled = false;

    const capsMesh = new THREE.InstancedMesh(postCapGeo, capMat, totalPosts);
    capsMesh.castShadow = true;
    capsMesh.frustumCulled = false;

    let pIdx = 0;
    for (let s = 0; s < postStations; s++) {
      const u = s / (postStations - 1);
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const hLen = Math.hypot(t.x, t.z) || 1;
      const nx = -t.z / hLen;
      const nz = t.x / hLen;
      const yaw = Math.atan2(t.x, t.z);

      for (const sideSign of [-1, 1]) {
        const px = p.x + nx * curbOffset * sideSign;
        const pz = p.z + nz * curbOffset * sideSign;

        dummy.position.set(px, p.y + 0.068, pz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postsMesh.setMatrixAt(pIdx, dummy.matrix);

        dummy.position.set(px, p.y + 0.144, pz);
        dummy.updateMatrix();
        capsMesh.setMatrixAt(pIdx, dummy.matrix);
        pIdx++;
      }
    }
    postsMesh.instanceMatrix.needsUpdate = true;
    capsMesh.instanceMatrix.needsUpdate = true;
    group.add(postsMesh, capsMesh);

    return group;
  }

  // Default style === 'stepping': alternating die-cut limestone/travertine & ivory stepping stones
  const rimMat = matRes.get(mats.cutEdgeRim);
  const travertineMat = matRes.makeCard(mats, 0xe7dfd0, { bumpScale: 0.017 });
  const ivoryMat = matRes.get(mats.ivoryCard);
  const mossMat = matRes.get(mats.pineMoss);
  const mossDarkMat = matRes.get(mats.pineDeep);
  const flowerMats = [
    matRes.get(mats.sakuraPink),
    matRes.get(mats.ginkgoGold),
    matRes.makeCard(mats, 0xa594d9, { bumpScale: 0.012 }),
    matRes.get(mats.snowCap)
  ];

  // Pooled stepping-stone, moss & flower bud prototypes (built once, reused across all sub-branches)
  if (!createSubBranchPath._protos) {
    const stoneHeight = 0.024;
    const bevel = 0.004;
    const depth = stoneHeight - bevel * 2;
    const stoneShapeA = makeOrganicStoneShape(0.165, 0.125, 1.3, 10);
    const stoneShapeB = makeOrganicStoneShape(0.150, 0.138, 7.9, 10);

    const sA = poolGeo(new THREE.ExtrudeGeometry(stoneShapeA, {
      depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, curveSegments: 8
    }));
    sA.rotateX(-Math.PI / 2);
    sA.translate(0, bevel, 0);

    const sB = poolGeo(new THREE.ExtrudeGeometry(stoneShapeB, {
      depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, curveSegments: 8
    }));
    sB.rotateX(-Math.PI / 2);
    sB.translate(0, bevel, 0);

    const mShape = makeOrganicStoneShape(0.088, 0.068, 14.2, 8);
    const mGeo = poolGeo(new THREE.ExtrudeGeometry(mShape, {
      depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 6
    }));
    mGeo.rotateX(-Math.PI / 2);
    mGeo.translate(0, 0.004, 0);

    const fGeo = poolGeo(new THREE.OctahedronGeometry(0.032, 0));
    createSubBranchPath._protos = { stoneGeoA: sA, stoneGeoB: sB, mossGeo: mGeo, flowerBudGeo: fGeo };
  }
  const { stoneGeoA, stoneGeoB, mossGeo, flowerBudGeo } = createSubBranchPath._protos;

  const spacing = 0.42;
  const count = Math.max(2, Math.round(totalLen / spacing) + 1);

  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0 : i / (count - 1);
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const hLen = Math.hypot(t.x, t.z) || 1;
    const nx = -t.z / hLen;
    const nz = t.x / hLen;

    const stagger = (i === 0 || i === count - 1)
      ? 0
      : (i % 2 === 0 ? 1 : -1) * 0.042 + (seeded(i * 3.17) - 0.5) * 0.022;
    const sx = p.x + nx * stagger;
    const sz = p.z + nz * stagger;
    const yaw = Math.atan2(t.x, t.z) + (seeded(i * 5.41) - 0.5) * 0.34;

    const isEven = i % 2 === 0;
    const stone = new THREE.Mesh(
      isEven ? stoneGeoA : stoneGeoB,
      [isEven ? travertineMat : ivoryMat, rimMat]
    );
    stone.position.set(sx, p.y + 0.001, sz);
    stone.rotation.y = yaw;
    const sc = 0.92 + seeded(i * 2.7) * 0.16;
    stone.scale.set(sc, 1, sc);
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);

    // Tiny moss cushion & pastel flower dots beside every 3rd stone
    if (i % 3 === 1) {
      const sideSign = Math.floor(i / 3) % 2 === 0 ? 1 : -1;
      const mx = p.x + nx * sideSign * 0.225;
      const mz = p.z + nz * sideSign * 0.225;
      const moss = new THREE.Mesh(mossGeo, i % 6 === 1 ? mossMat : mossDarkMat);
      moss.position.set(mx, p.y + 0.001, mz);
      moss.rotation.y = seeded(i * 8.1) * Math.PI;
      moss.castShadow = true;
      moss.receiveShadow = true;
      group.add(moss);

      const dotCount = 2 + (i % 2);
      for (let d = 0; d < dotCount; d++) {
        const ang = (d / dotCount) * Math.PI * 2 + seeded(i + d) * 0.9;
        const rad = 0.026 + d * 0.012;
        const fMat = flowerMats[(i + d) % flowerMats.length];
        const bud = new THREE.Mesh(flowerBudGeo, fMat);
        bud.position.set(
          mx + Math.cos(ang) * rad,
          p.y + 0.024 + (d % 2) * 0.008,
          mz + Math.sin(ang) * rad
        );
        bud.rotation.y = ang;
        bud.scale.set(1.0, 0.72, 1.0);
        bud.castShadow = true;
        group.add(bud);
      }
    }
  }

  return group;
}

// ============================================================================
// 2. MOUNTAIN TRIBUTARY & THREE-TIER FOLDED PAPER WATERFALL (山涧三叠折纸飞瀑)
// ============================================================================
export function createTributaryWaterfall(mats, side = -1) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  const dir = side >= 0 ? 1 : -1;
  addContactShadow(root, mats, 2.65, 2.25, 0.012, 0.44);

  // Palette for slate-blue & sage die-cut cliff cards
  const cliffMats = [
    mats.makeCard(0x567387, { bumpScale: 0.018 }), // Deep slate-blue back ridge
    mats.makeCard(0x5c8c74, { bumpScale: 0.018 }), // Botanical sage cliff
    mats.makeCard(0x6c8fa3, { bumpScale: 0.018 }), // Airy misty slate
    mats.makeCard(0x76a87d, { bumpScale: 0.018 })  // Soft moss-sage foreground rock
  ];

  // 4 layered die-cut rock cliff cards (total local height ~4.42 -> ~2.39 world units; width ~5.1 -> ~2.75 world units)
  const cliffSpecs = [
    {
      z: -1.36, w: 5.05, h: 4.42, notchW: 0.56, notchY: 3.46,
      lPeak: 0.96, rPeak: 0.84, mat: cliffMats[0], tilt: -0.03
    },
    {
      z: -0.96, w: 4.72, h: 3.68, notchW: 0.68, notchY: 2.66,
      lPeak: 0.88, rPeak: 0.94, mat: cliffMats[1], tilt: 0.025
    },
    {
      z: -0.52, w: 4.35, h: 2.58, notchW: 0.86, notchY: 1.54,
      lPeak: 0.92, rPeak: 0.82, mat: cliffMats[2], tilt: -0.02
    },
    {
      z: -0.06, w: 4.55, h: 1.48, notchW: 1.32, notchY: 0.34,
      lPeak: 0.88, rPeak: 0.90, mat: cliffMats[3], tilt: 0.02
    }
  ];

  cliffSpecs.forEach((spec, idx) => {
    const hw = spec.w * 0.5;
    // Mirror tall shoulder gracefully toward the outer folio wing (`dir`)
    const leftFactor = dir < 0 ? spec.lPeak : spec.rPeak;
    const rightFactor = dir < 0 ? spec.rPeak : spec.lPeak;

    const sh = new THREE.Shape();
    sh.moveTo(-hw, 0);
    sh.lineTo(-hw * 0.96, spec.h * 0.34 * leftFactor);
    sh.quadraticCurveTo(-hw * 0.68, spec.h * leftFactor, -spec.notchW * 1.15, spec.h * 0.88 * leftFactor);
    sh.lineTo(-spec.notchW, spec.notchY);
    sh.lineTo(spec.notchW, spec.notchY);
    sh.lineTo(spec.notchW * 1.15, spec.h * 0.86 * rightFactor);
    sh.quadraticCurveTo(hw * 0.68, spec.h * rightFactor, hw * 0.96, spec.h * 0.32 * rightFactor);
    sh.lineTo(hw, 0);
    sh.closePath();

    const card = makeDieCutMesh(sh, 0.075, spec.mat, mats.cutEdgeRim, 0.013);
    card.position.set(0, 0, spec.z);
    card.rotation.x = spec.tilt;
    root.add(card);

    // Base fold tab for crisp papercraft grounding
    const tab = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.72, 0.025, 0.16),
      spec.mat
    );
    tab.position.set(0, 0.012, spec.z + 0.07);
    tab.receiveShadow = true;
    root.add(tab);

    // Tiny slotted pine silhouettes perched on outer cliff shoulders
    if (idx === 1 || idx === 2) {
      const tree = createMiniSlottedShrub(
        mats,
        idx === 1 ? mats.pineDeep : mats.frostSpruce,
        0.54,
        0.86
      );
      const tx = (idx === 1 ? -1 : 1) * dir * (hw * 0.64);
      const ty = spec.h * (idx === 1 ? 0.68 : 0.62);
      tree.position.set(tx, ty, spec.z + 0.04);
      root.add(tree);
    }
  });

  // 3 stepped crystal-mint & aquamarine cascade pools (mats.riverStrata)
  const addPoolBasin = (cx, yTop, cz, rx, rz, layers) => {
    const basinGroup = new THREE.Group();
    basinGroup.position.set(cx, 0, cz);
    layers.forEach((l) => {
      const sh = makeOrganicStoneShape(rx * l.scale, rz * l.scale, l.seed, 12);
      const mesh = makeFlatDieCutMesh(sh, l.thick, l.mat, mats.cutEdgeRim, 0.008, 10);
      mesh.position.y = yTop - l.drop;
      basinGroup.add(mesh);
    });
    root.add(basinGroup);
  };

  // Tier 1 (Upper cascade pool)
  addPoolBasin(0, 2.66, -0.78, 0.92, 0.42, [
    { scale: 1.05, thick: 0.14, drop: 0.14, mat: mats.riverStrata[2], seed: 2.1 },
    { scale: 0.88, thick: 0.08, drop: 0.05, mat: mats.riverStrata[0], seed: 3.4 }
  ]);

  // Tier 2 (Middle plunge pool)
  addPoolBasin(0, 1.50, -0.26, 1.32, 0.56, [
    { scale: 1.06, thick: 0.16, drop: 0.16, mat: mats.riverStrata[3], seed: 5.2 },
    { scale: 0.92, thick: 0.10, drop: 0.08, mat: mats.riverStrata[1], seed: 6.7 },
    { scale: 0.76, thick: 0.06, drop: 0.02, mat: mats.riverStrata[0], seed: 8.1 }
  ]);

  // Tier 3 (Base splash lagoon)
  addPoolBasin(0, 0.14, 0.72, 2.26, 1.08, [
    { scale: 1.04, thick: 0.08, drop: 0.12, mat: mats.riverStrata[3], seed: 10.3 },
    { scale: 0.93, thick: 0.07, drop: 0.06, mat: mats.riverStrata[1], seed: 11.8 },
    { scale: 0.82, thick: 0.055, drop: 0.015, mat: mats.riverStrata[0], seed: 13.1 }
  ]);

  // Die-cut mossy river boulders framing the base splash pool
  const boulderSpecs = [
    { x: -1.95, z: 0.42, rx: 0.42, rz: 0.30, h: 0.28, m: cliffMats[1] },
    { x: 1.92, z: 0.36, rx: 0.45, rz: 0.32, h: 0.32, m: cliffMats[2] },
    { x: -1.62, z: 1.48, rx: 0.30, rz: 0.22, h: 0.16, m: cliffMats[3] },
    { x: 1.66, z: 1.44, rx: 0.32, rz: 0.24, h: 0.18, m: cliffMats[1] }
  ];
  boulderSpecs.forEach((b, i) => {
    const sh = makeOrganicStoneShape(b.rx, b.rz, 20 + i * 4.3, 9);
    const rock = makeFlatDieCutMesh(sh, b.h, b.m, mats.cutEdgeRim, 0.008, 8);
    rock.position.set(b.x, 0.02, b.z);
    root.add(rock);
  });

  // Animated pleated snow-white & seafoam waterfall paper ribbons
  const animatedRibbons = [];
  const foamCurls = [];
  const seafoamMat = mats.riverStrata[1];
  const mintMat = mats.riverStrata[0];

  const addCascadeDrop = (cx, yTop, yBot, zStart, zEnd, width, pleats, phase) => {
    const dropH = yTop - yBot;
    const reachZ = zEnd - zStart;

    const mainGeo = buildPleatedCascadeGeometry(width, dropH, reachZ, pleats, 0.036, 12);
    const mainRibbon = new THREE.Mesh(mainGeo, mats.snowCap);
    mainRibbon.position.set(cx, yBot, zStart);
    mainRibbon.castShadow = true;
    mainRibbon.receiveShadow = true;
    root.add(mainRibbon);
    animatedRibbons.push({ mesh: mainRibbon, baseY: yBot, baseZ: zStart, phase, amp: 0.035 });

    // Flanking seafoam-mint pleated streamlet ribbon slightly layered over front
    const accentGeo = buildPleatedCascadeGeometry(width * 0.46, dropH * 0.96, reachZ * 1.04, Math.max(3, pleats - 2), 0.026, 10);
    const accentRibbon = new THREE.Mesh(accentGeo, seafoamMat);
    accentRibbon.position.set(cx + dir * width * 0.18, yBot + 0.02, zStart + 0.045);
    accentRibbon.castShadow = true;
    root.add(accentRibbon);
    animatedRibbons.push({ mesh: accentRibbon, baseY: yBot + 0.02, baseZ: zStart + 0.045, phase: phase + 1.6, amp: 0.045 });
  };

  // Drop 1: Upper cliff crest -> Tier 1 pool
  addCascadeDrop(0, 3.52, 2.62, -1.26, -0.82, 0.92, 5, 0.0);
  // Drop 2: Tier 1 lip -> Tier 2 pool
  addCascadeDrop(0, 2.66, 1.46, -0.54, -0.18, 1.18, 6, 1.1);
  // Drop 3: Tier 2 lip -> Base splash lagoon (wide double-curtain cascade)
  addCascadeDrop(-0.36, 1.48, 0.12, 0.02, 0.42, 0.92, 5, 2.2);
  addCascadeDrop(0.36, 1.48, 0.12, 0.02, 0.42, 0.86, 5, 2.9);

  // Crisp bobbing origami white foam curls & splash crests at each pool landing
  const foamCurlGeo = new THREE.TorusGeometry(0.11, 0.042, 6, 10, Math.PI * 1.35);
  const foamPuffGeo = new THREE.OctahedronGeometry(0.095, 0);

  const addFoamCluster = (cx, cy, cz, count, spreadX) => {
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const fx = cx + u * spreadX;
      const fz = cz + (seeded(i * 4.7 + cy) - 0.5) * 0.18;
      const curl = new THREE.Mesh(
        i % 2 === 0 ? foamCurlGeo : foamPuffGeo,
        i % 3 === 2 ? mintMat : mats.snowCap
      );
      curl.position.set(fx, cy, fz);
      curl.rotation.set(
        Math.PI * 0.35 + seeded(i * 2.1) * 0.4,
        seeded(i * 6.3) * Math.PI,
        0
      );
      curl.castShadow = true;
      root.add(curl);
      foamCurls.push({
        mesh: curl,
        baseY: cy,
        baseScale: 0.85 + seeded(i * 3.1) * 0.42,
        phase: i * 1.37 + cy * 1.9
      });
    }
  };

  addFoamCluster(0, 2.70, -0.76, 4, 0.40);
  addFoamCluster(0, 1.54, -0.14, 5, 0.62);
  addFoamCluster(0, 0.18, 0.48, 7, 0.95);

  // Coral-Vermilion Arched Drum Footbridge (朱漆微缩拱桥) with white paper-cut railings
  const bridge = new THREE.Group();
  bridge.position.set(0, 0.06, 1.06);
  const bSpan = 3.85;
  const bWidth = 0.92;
  const archH = 0.72;

  const makeVermilionArchRib = () => {
    const sh = new THREE.Shape();
    const hs = bSpan * 0.5;
    sh.moveTo(-hs, 0);
    sh.quadraticCurveTo(0, archH * 1.88, hs, 0);
    sh.lineTo(hs - 0.18, 0);
    sh.quadraticCurveTo(0, archH * 1.42, -hs + 0.18, 0);
    sh.closePath();
    return makeDieCutMesh(sh, 0.065, mats.crimsonTab, mats.cutEdgeRim, 0.008);
  };

  [-bWidth * 0.5, bWidth * 0.5 - 0.065].forEach((zo) => {
    const rib = makeVermilionArchRib();
    rib.position.z = zo;
    bridge.add(rib);
  });

  // Curved arched bridge deck planks & white paper-cut railing posts
  const plankCount = 15;
  const plankGeo = new THREE.BoxGeometry((bSpan / plankCount) * 0.86, 0.044, bWidth - 0.06);
  const postGeo = new THREE.BoxGeometry(0.046, 0.34, 0.046);
  const balusterGeo = new THREE.BoxGeometry(0.028, 0.24, 0.022);
  const capJewelGeo = new THREE.OctahedronGeometry(0.044, 0);

  for (let i = 0; i < plankCount; i++) {
    const u = (i / (plankCount - 1)) * 2 - 1;
    const x = u * (bSpan * 0.47);
    const y = (1 - u * u) * archH + 0.06;
    const slope = (-2 * u * archH) / (bSpan * 0.47);

    const plank = new THREE.Mesh(
      plankGeo,
      i % 2 === 0 ? mats.kraftLight : mats.parchmentWarm
    );
    plank.position.set(x, y, 0);
    plank.rotation.z = Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);

    [-bWidth * 0.46, bWidth * 0.46].forEach((pz) => {
      if (i % 3 === 0) {
        const post = new THREE.Mesh(postGeo, mats.crimsonTab);
        post.position.set(x, y + 0.17, pz);
        post.castShadow = true;
        bridge.add(post);

        const cap = new THREE.Mesh(capJewelGeo, mats.goldFoil);
        cap.position.set(x, y + 0.365, pz);
        bridge.add(cap);
      } else {
        // White paper-cut pierced railing balusters between vermilion posts
        const bal = new THREE.Mesh(balusterGeo, mats.snowCap);
        bal.position.set(x, y + 0.13, pz);
        bal.castShadow = true;
        bridge.add(bal);
      }
    });
  }

  // White paper-cut curved top & mid railing strips
  [-bWidth * 0.46, bWidth * 0.46].forEach((rz) => {
    const topPts = [];
    const midPts = [];
    for (let k = 0; k <= 12; k++) {
      const u = (k / 12) * 2 - 1;
      const x = u * (bSpan * 0.47);
      const yBase = (1 - u * u) * archH + 0.06;
      topPts.push(new THREE.Vector3(x, yBase + 0.31, rz));
      midPts.push(new THREE.Vector3(x, yBase + 0.17, rz));
    }
    const topRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 16, 0.025, 6, false),
      mats.snowCap
    );
    topRail.castShadow = true;

    const midRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 16, 0.016, 6, false),
      mats.ivoryCard
    );
    midRail.castShadow = true;

    bridge.add(topRail, midRail);
  });

  root.add(bridge);

  outer.userData.animate = (time) => {
    for (let i = 0; i < animatedRibbons.length; i++) {
      const rb = animatedRibbons[i];
      const wave = Math.sin(time * 4.6 + rb.phase);
      const pulse = Math.cos(time * 6.2 + rb.phase * 1.3);
      rb.mesh.scale.set(1 + wave * 0.022, 1 + pulse * 0.032, 1 + wave * 0.035);
      rb.mesh.position.y = rb.baseY + wave * rb.amp * 0.45;
      rb.mesh.position.z = rb.baseZ + pulse * rb.amp * 0.35;
    }
    for (let i = 0; i < foamCurls.length; i++) {
      const fc = foamCurls[i];
      const bob = Math.sin(time * 3.8 + fc.phase);
      fc.mesh.position.y = fc.baseY + bob * 0.036;
      const sc = fc.baseScale * (0.90 + 0.16 * Math.sin(time * 4.9 + fc.phase));
      fc.mesh.scale.setScalar(sc);
      fc.mesh.rotation.z = Math.sin(time * 2.7 + fc.phase) * 0.25;
    }
  };

  return outer;
}

// ============================================================================
// 3. SIX SUB-BRANCH SECRET ALCOVE VIGNETTES (六大侧翼微缩秘境)
// ============================================================================
export function createSubBranchVignette(mats, type, seed = 0) {
  switch (type) {
    case 'tea_pavilion':
      return buildTeaPavilionVignette(mats, seed);
    case 'flower_terraces':
      return buildFlowerTerracesVignette(mats, seed);
    case 'mountain_shrine':
      return buildMountainShrineVignette(mats, seed);
    case 'woodland_booknook':
      return buildWoodlandBooknookVignette(mats, seed);
    case 'bamboo_grove':
      return buildBambooGroveVignette(mats, seed);
    case 'glider_belvedere':
      return buildGliderBelvedereVignette(mats, seed);
    default:
      return buildTeaPavilionVignette(mats, seed);
  }
}

// ----------------------------------------------------------------------------
// Vignette 1: 'tea_pavilion' (樱花曲水茶亭)
// ----------------------------------------------------------------------------
function buildTeaPavilionVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.6, 2.4, 0.012, 0.44);

  // Scalloped moss-ivory garden terrace base (~5.2 x 4.6 local -> ~2.8 x 2.5 world)
  const terraceShape = makeOrganicStoneShape(2.65, 2.25, 3.1 + seed, 14);
  const terrace = makeFlatDieCutMesh(terraceShape, 0.09, mats.pineMoss, mats.cutEdgeRim, 0.009, 12);
  root.add(terrace);

  // Curved winding streamlet (曲水) inlaid on front-right terrace
  const streamShape = new THREE.Shape();
  streamShape.moveTo(-1.85, -1.55);
  streamShape.quadraticCurveTo(-0.35, -1.05, 0.65, -1.48);
  streamShape.quadraticCurveTo(1.55, -1.85, 2.05, -0.95);
  streamShape.quadraticCurveTo(1.35, -0.92, 0.58, -1.10);
  streamShape.quadraticCurveTo(-0.38, -0.70, -1.68, -1.18);
  streamShape.closePath();

  const streamBed = makeFlatDieCutMesh(streamShape, 0.035, mats.riverStrata[2], mats.cutEdgeRim, 0.005, 12);
  streamBed.position.y = 0.078;
  const streamTop = makeFlatDieCutMesh(streamShape, 0.022, mats.riverStrata[0], mats.cutEdgeRim, 0.004, 12);
  streamTop.position.set(0.0, 0.095, 0.04);
  streamTop.scale.set(0.97, 1, 0.94);
  root.add(streamBed, streamTop);

  // Tiny drifting sakura petal boats on the winding stream
  const driftingPetals = [];
  const petalGeo = new THREE.OctahedronGeometry(0.065, 0);
  for (let p = 0; p < 3; p++) {
    const pet = new THREE.Mesh(petalGeo, mats.sakuraPink);
    pet.scale.set(1.2, 0.3, 0.8);
    const bx = -0.8 + p * 0.85;
    const bz = 1.25 + (p % 2 === 0 ? -0.1 : 0.14);
    pet.position.set(bx, 0.12, bz);
    root.add(pet);
    driftingPetals.push({ mesh: pet, baseX: bx, baseZ: bz, phase: p * 2.1 + seed });
  }

  // Open Hexagonal Timber-and-Terracotta Paper Gazebo
  const gazebo = new THREE.Group();
  gazebo.position.set(-0.32, 0.09, -0.24);
  root.add(gazebo);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.14, 6), mats.ivoryCard);
  plinth.position.y = 0.07;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  gazebo.add(plinth);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.15, 0.06, 6), mats.kraftLight);
  deck.position.y = 0.16;
  deck.castShadow = true;
  deck.receiveShadow = true;
  gazebo.add(deck);

  const postR = 0.96;
  const postH = 1.22;
  const pillarGeo = new THREE.CylinderGeometry(0.048, 0.055, postH, 6);
  const railGeo = new THREE.BoxGeometry(0.94, 0.045, 0.04);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const px = Math.cos(a) * postR;
    const pz = Math.sin(a) * postR;
    const pillar = new THREE.Mesh(pillarGeo, mats.kraftDark);
    pillar.position.set(px, 0.18 + postH * 0.5, pz);
    pillar.castShadow = true;
    gazebo.add(pillar);

    // Leave front two bays open for welcoming tea view
    if (i !== 0 && i !== 1) {
      const aNext = ((i + 1) * Math.PI) / 3;
      const nx = Math.cos(aNext) * postR;
      const nz = Math.sin(aNext) * postR;
      const mx = (px + nx) * 0.5;
      const mz = (pz + nz) * 0.5;
      const yaw = Math.atan2(-(nz - pz), nx - px);

      const topRail = new THREE.Mesh(railGeo, mats.kraftMid);
      topRail.position.set(mx, 0.46, mz);
      topRail.rotation.y = yaw;
      topRail.castShadow = true;

      const lowRail = new THREE.Mesh(railGeo, mats.ivoryCard);
      lowRail.position.set(mx, 0.28, mz);
      lowRail.rotation.y = yaw;
      gazebo.add(topRail, lowRail);
    }
  }

  // Hexagonal upturned eaves roof
  const roofGroup = new THREE.Group();
  roofGroup.position.y = 1.38;
  gazebo.add(roofGroup);

  const mainCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.38, 0.68, 6),
    [mats.roofTerracotta, mats.cutEdgeRim]
  );
  mainCone.position.y = 0.34;
  mainCone.castShadow = true;
  mainCone.receiveShadow = true;
  roofGroup.add(mainCone);

  const eaveRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.40, 1.44, 0.05, 6),
    mats.cutEdgeRim
  );
  eaveRim.position.y = 0.015;
  roofGroup.add(eaveRim);

  // Upturned corner ridge ribs & flared eave tips
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.48), mats.kraftDark);
    rib.position.set(Math.cos(a) * 1.34, 0.05, Math.sin(a) * 1.34);
    rib.rotation.y = -a + Math.PI / 2;
    rib.rotation.x = -0.36;
    rib.castShadow = true;
    roofGroup.add(rib);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), mats.roofTerracotta);
    tip.position.set(Math.cos(a) * 1.54, 0.14, Math.sin(a) * 1.54);
    tip.rotation.z = -Math.cos(a) * 0.45;
    tip.rotation.x = Math.sin(a) * 0.45;
    roofGroup.add(tip);
  }

  const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.18, 6), mats.goldFoil);
  roofCap.position.y = 0.72;
  const finialPearl = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.goldFoil);
  finialPearl.position.y = 0.86;
  roofGroup.add(roofCap, finialPearl);

  // Miniature low tea table + tiny teapot & cups inside gazebo
  const teaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 6), mats.kraftMid);
  teaTable.position.set(0, 0.34, 0);
  teaTable.castShadow = true;
  gazebo.add(teaTable);

  const tableBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), mats.kraftDark);
  tableBase.position.set(0, 0.25, 0);
  gazebo.add(tableBase);

  const teapot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.09, 8), mats.roofSlate);
  teapot.position.set(-0.04, 0.405, 0);
  teapot.castShadow = true;
  gazebo.add(teapot);

  const cupGeo = new THREE.CylinderGeometry(0.032, 0.024, 0.042, 6);
  [
    [0.11, 0.09],
    [0.08, -0.12]
  ].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(cupGeo, mats.snowCap);
    cup.position.set(cx, 0.382, cz);
    gazebo.add(cup);
  });

  // Two cozy floor cushions
  [
    [-0.45, 0.26, mats.sakuraPink],
    [0.44, -0.22, mats.pineMoss]
  ].forEach(([zx, zz, zm]) => {
    const zabuton = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.26), zm);
    zabuton.position.set(zx, 0.21, zz);
    zabuton.rotation.y = 0.4;
    gazebo.add(zabuton);
  });

  // Tilted Crimson-and-Ivory Paper Parasol beside the pavilion
  const parasol = new THREE.Group();
  parasol.position.set(1.22, 0.09, 0.18);
  parasol.rotation.set(0.10, 0.25, -0.22);
  root.add(parasol);

  const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.62, 6), mats.kraftDark);
  pPole.position.y = 0.81;
  pPole.castShadow = true;
  parasol.add(pPole);

  // 12-wedge alternating crimson & ivory umbrella canopy
  const wedgeGeo = new THREE.ConeGeometry(0.92, 0.30, 12, 1, false, 0, Math.PI / 6);
  for (let w = 0; w < 12; w++) {
    const wedge = new THREE.Mesh(wedgeGeo, w % 2 === 0 ? mats.crimsonTab : mats.ivoryCard);
    wedge.position.y = 1.56;
    wedge.rotation.y = (w * Math.PI) / 6;
    wedge.castShadow = true;
    parasol.add(wedge);
  }
  const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.91, 0.018, 5, 16), mats.cutEdgeRim);
  pRim.rotation.x = Math.PI / 2;
  pRim.position.y = 1.41;
  const pCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.08, 8), mats.kraftDark);
  pCap.position.y = 1.72;
  parasol.add(pRim, pCap);

  // Small wooden garden bench under the parasol
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.30), mats.kraftLight);
  bench.position.set(1.18, 0.28, 0.26);
  bench.rotation.y = -0.35;
  bench.castShadow = true;
  root.add(bench);
  [-0.28, 0.28].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.24), mats.kraftDark);
    leg.position.set(1.18 + Math.cos(-0.35) * bx, 0.18, 0.26 - Math.sin(-0.35) * bx);
    leg.rotation.y = -0.35;
    root.add(leg);
  });

  // Bamboo water basin (Tsukubai) beside the streamlet
  const basin = new THREE.Group();
  basin.position.set(0.86, 0.09, 1.02);
  const stoneRing = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 8), mats.parchmentWarm);
  stoneRing.position.y = 0.09;
  stoneRing.castShadow = true;
  const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 8), mats.riverStrata[1]);
  waterDisk.position.y = 0.182;
  const bambooPost = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.42, 6), mats.pineMoss);
  bambooPost.position.set(0.20, 0.21, -0.05);
  bambooPost.castShadow = true;
  const bambooSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6), mats.pineMoss);
  bambooSpout.position.set(0.11, 0.34, -0.02);
  bambooSpout.rotation.z = Math.PI / 2 - 0.18;
  const trickle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.16, 5), mats.riverStrata[0]);
  trickle.position.set(0.01, 0.24, -0.01);
  basin.add(stoneRing, waterDisk, bambooPost, bambooSpout, trickle);
  root.add(basin);

  // Un-haloed stone lantern
  const lantern = createCarvedStoneLantern(mats, 0.92, mats.roofSlate);
  lantern.position.set(-1.58, 0.09, 0.72);
  root.add(lantern);

  // Sculpted sakura accent tree behind the pavilion
  const sakura = new THREE.Group();
  sakura.position.set(1.28, 0.09, -1.08);
  const sTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.25, 6), mats.kraftDark);
  sTrunk.position.y = 0.62;
  sTrunk.rotation.z = 0.12;
  sTrunk.castShadow = true;
  sakura.add(sTrunk);

  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.78, 1.05);
  crownShape.lineTo(0.78, 1.05);
  crownShape.absarc(0.60, 1.54, 0.56, -Math.PI * 0.35, Math.PI * 0.55, false);
  crownShape.absarc(0, 2.08, 0.68, -Math.PI * 0.12, Math.PI * 1.12, false);
  crownShape.absarc(-0.60, 1.54, 0.56, Math.PI * 0.45, Math.PI * 1.35, false);
  crownShape.closePath();

  const sCardA = makeDieCutMesh(crownShape, 0.036, mats.sakuraPink, mats.cutEdgeRim, 0.008);
  sCardA.position.z = -0.018;
  const sCardB = makeDieCutMesh(crownShape, 0.036, mats.sakuraPink, mats.cutEdgeRim, 0.008);
  sCardB.rotation.y = Math.PI / 2;
  sCardB.position.x = -0.018;
  sakura.add(sCardA, sCardB);
  root.add(sakura);

  outer.userData.animate = (time) => {
    for (let i = 0; i < driftingPetals.length; i++) {
      const dp = driftingPetals[i];
      dp.mesh.position.x = dp.baseX + Math.sin(time * 1.2 + dp.phase) * 0.14;
      dp.mesh.position.z = dp.baseZ + Math.cos(time * 1.5 + dp.phase) * 0.06;
      dp.mesh.rotation.y = time * 0.6 + dp.phase;
    }
  };

  return outer;
}

// ----------------------------------------------------------------------------
// Vignette 2: 'flower_terraces' (叠层梯田花圃与蜂箱)
// ----------------------------------------------------------------------------
function buildFlowerTerracesVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.8, 2.4, 0.012, 0.44);

  // 4 contoured stepped pastel cardstock terraces rising gently (~5.4 x 4.6 local -> ~2.9 x 2.5 world)
  const terraceDefs = [
    { rx: 2.68, rz: 2.24, z: 0.0, h: 0.22, yBase: 0.0, color: 0x9ecb8e },
    { rx: 2.22, rz: 1.78, z: -0.28, h: 0.24, yBase: 0.22, color: 0x88bd7b },
    { rx: 1.72, rz: 1.32, z: -0.56, h: 0.24, yBase: 0.46, color: 0x73af6b },
    { rx: 1.18, rz: 0.88, z: -0.82, h: 0.24, yBase: 0.70, color: 0xaad18a }
  ];

  terraceDefs.forEach((td, i) => {
    const sh = makeOrganicStoneShape(td.rx, td.rz, 40 + i * 5.7 + seed, 14);
    const faceMat = mats.makeCard(td.color, { bumpScale: 0.016 });
    const tier = makeFlatDieCutMesh(sh, td.h, faceMat, mats.cutEdgeRim, 0.010, 12);
    tier.position.set((i % 2 === 0 ? -0.06 : 0.08), td.yBase, td.z);
    root.add(tier);
  });

  // Miniature timber stepping stairs ascending the left-front terrace slope
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), mats.kraftLight);
    step.position.set(-1.35 + s * 0.16, 0.16 + s * 0.22, 1.18 - s * 0.48);
    step.rotation.y = 0.22;
    step.castShadow = true;
    step.receiveShadow = true;
    root.add(step);
  }

  // Neat rows of miniature folded paper blooms in lavender, buttercup-gold & sakura-coral
  const lavenderMat = mats.makeCard(0x9b8ad4, { bumpScale: 0.014 });
  const buttercupMat = mats.makeCard(0xf4c44e, { bumpScale: 0.014 });
  const sakuraCoralMat = mats.makeCard(0xf08c7d, { bumpScale: 0.014 });
  const flowerMats = [lavenderMat, buttercupMat, sakuraCoralMat];

  const leafCupGeo = new THREE.CylinderGeometry(0.085, 0.045, 0.065, 5);
  const bloomGeo = new THREE.OctahedronGeometry(0.082, 0);

  const leafPositions = [];
  const bloomBuckets = [[], [], []];

  const rowSpecs = [
    { y: 0.22, z: 1.48, xMin: -1.15, xMax: 1.55, count: 9, colorIdx: 0 },
    { y: 0.22, z: 1.12, xMin: -0.95, xMax: 1.65, count: 9, colorIdx: 1 },
    { y: 0.46, z: 0.68, xMin: -0.82, xMax: 1.28, count: 8, colorIdx: 2 },
    { y: 0.46, z: 0.34, xMin: -0.95, xMax: 1.05, count: 7, colorIdx: 0 },
    { y: 0.70, z: -0.08, xMin: -0.78, xMax: 0.85, count: 6, colorIdx: 1 },
    { y: 0.94, z: -0.62, xMin: -0.58, xMax: 0.15, count: 4, colorIdx: 2 }
  ];

  rowSpecs.forEach((row, rIdx) => {
    for (let k = 0; k < row.count; k++) {
      const u = row.count === 1 ? 0.5 : k / (row.count - 1);
      const x = row.xMin + (row.xMax - row.xMin) * u;
      const arcZ = row.z + Math.cos((u - 0.5) * Math.PI) * 0.16;
      const yaw = seeded(rIdx * 11 + k) * Math.PI;
      leafPositions.push({ x, y: row.y + 0.032, z: arcZ, yaw });
      bloomBuckets[row.colorIdx].push({ x, y: row.y + 0.095, z: arcZ, yaw: yaw + 0.4 });
    }
  });

  const dummy = new THREE.Object3D();
  const leafInst = new THREE.InstancedMesh(leafCupGeo, mats.pineDeep, leafPositions.length);
  leafInst.castShadow = true;
  leafInst.receiveShadow = true;
  leafInst.frustumCulled = false;
  leafPositions.forEach((lp, idx) => {
    dummy.position.set(lp.x, lp.y, lp.z);
    dummy.rotation.set(0, lp.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    leafInst.setMatrixAt(idx, dummy.matrix);
  });
  leafInst.instanceMatrix.needsUpdate = true;
  root.add(leafInst);

  bloomBuckets.forEach((bucket, bIdx) => {
    const inst = new THREE.InstancedMesh(bloomGeo, flowerMats[bIdx], bucket.length);
    inst.castShadow = true;
    inst.frustumCulled = false;
    bucket.forEach((bp, idx) => {
      dummy.position.set(bp.x, bp.y, bp.z);
      dummy.rotation.set(0.2, bp.yaw, 0.15);
      dummy.scale.set(1.15, 0.78, 1.15);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
  });

  // 2 Tiny White Wooden Beehives perched on top terrace
  const addBeehive = (hx, hy, hz, rotY) => {
    const hive = new THREE.Group();
    hive.position.set(hx, hy, hz);
    hive.rotation.y = rotY;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), mats.kraftMid);
    stand.position.y = 0.04;
    hive.add(stand);

    for (let tier = 0; tier < 2; tier++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.34), mats.snowCap);
      box.position.y = 0.17 + tier * 0.19;
      box.castShadow = true;
      hive.add(box);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.36), mats.ginkgoGold);
      trim.position.y = 0.09 + tier * 0.19;
      hive.add(trim);
    }

    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.02), mats.kraftDark);
    slot.position.set(0, 0.10, 0.175);
    hive.add(slot);

    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 4), [mats.roofTerracotta, mats.cutEdgeRim]);
    lid.position.y = 0.52;
    lid.rotation.y = Math.PI / 4;
    lid.castShadow = true;
    hive.add(lid);

    root.add(hive);
  };

  addBeehive(0.45, 0.94, -0.96, -0.28);
  addBeehive(0.86, 0.94, -0.78, -0.45);

  // Tiny Straw-Hat Scarecrow standing cheerfully among the flower terraces
  const scarecrow = new THREE.Group();
  scarecrow.position.set(-1.12, 0.46, 0.18);
  scarecrow.rotation.y = 0.25;
  root.add(scarecrow);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.86, 5), mats.kraftDark);
  post.position.y = 0.43;
  post.castShadow = true;
  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.64, 5), mats.kraftDark);
  crossArm.position.y = 0.56;
  crossArm.rotation.z = Math.PI / 2;
  crossArm.castShadow = true;

  const tunic = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), mats.roofSlate);
  tunic.position.y = 0.44;
  tunic.castShadow = true;

  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.10, 0.08), mats.parchmentWarm);
  sleeve.position.y = 0.55;
  sleeve.castShadow = true;

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mats.ivoryCard);
  head.position.y = 0.72;
  head.castShadow = true;

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.022, 10), buttercupMat);
  hatBrim.position.y = 0.81;
  hatBrim.rotation.z = -0.14;
  hatBrim.castShadow = true;

  const hatCrown = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.15, 8), buttercupMat);
  hatCrown.position.set(0.02, 0.88, 0);
  hatCrown.rotation.z = -0.14;
  hatCrown.castShadow = true;

  scarecrow.add(post, crossArm, tunic, sleeve, head, hatBrim, hatCrown);

  // 3 tiny animated origami bees orbiting above the hives
  const bees = [];
  const beeBodyGeo = new THREE.OctahedronGeometry(0.032, 0);
  const wingGeo = new THREE.BoxGeometry(0.075, 0.008, 0.028);
  for (let b = 0; b < 3; b++) {
    const bee = new THREE.Group();
    const body = new THREE.Mesh(beeBodyGeo, buttercupMat);
    const wing = new THREE.Mesh(wingGeo, mats.snowCap);
    wing.position.y = 0.02;
    bee.add(body, wing);
    root.add(bee);
    bees.push({
      group: bee,
      wing,
      cx: 0.62 + (b - 1) * 0.28,
      cy: 1.56 + b * 0.11,
      cz: -0.82,
      phase: b * 2.1 + seed
    });
  }

  outer.userData.animate = (time) => {
    for (let i = 0; i < bees.length; i++) {
      const b = bees[i];
      const t = time * 2.4 + b.phase;
      b.group.position.set(
        b.cx + Math.cos(t) * 0.28,
        b.cy + Math.sin(t * 2.0) * 0.08,
        b.cz + Math.sin(t) * 0.22
      );
      b.group.rotation.y = -t;
      b.wing.rotation.z = Math.sin(time * 28 + b.phase) * 0.45;
    }
  };

  return outer;
}

// ----------------------------------------------------------------------------
// Vignette 3: 'mountain_shrine' (山涧鸟居石祠)
// ----------------------------------------------------------------------------
function buildMountainShrineVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.55, 2.45, 0.012, 0.45);

  // Layered stone & moss paper plinth (~4.8 x 4.6 local -> ~2.6 x 2.5 world)
  const baseShape = makeOrganicStoneShape(2.42, 2.32, 9.4 + seed, 12);
  const basePad = makeFlatDieCutMesh(baseShape, 0.09, mats.pineMoss, mats.cutEdgeRim, 0.008, 10);
  root.add(basePad);

  const stoneMat = mats.makeCard(0xdcd6ca, { bumpScale: 0.017 });
  const slateCardMat = mats.makeCard(0x5b7688, { bumpScale: 0.017 });

  // Backdrop layered forest & cliff die-cut cards
  const backCliffShape = new THREE.Shape();
  backCliffShape.moveTo(-2.1, 0);
  backCliffShape.lineTo(-1.85, 1.55);
  backCliffShape.quadraticCurveTo(-0.85, 2.45, 0.05, 2.15);
  backCliffShape.quadraticCurveTo(0.95, 2.55, 1.85, 1.45);
  backCliffShape.lineTo(2.1, 0);
  backCliffShape.closePath();

  const backCliff = makeDieCutMesh(backCliffShape, 0.065, slateCardMat, mats.cutEdgeRim, 0.012);
  backCliff.position.set(0, 0.08, -1.72);
  root.add(backCliff);

  // Accent pine trees flanking back of shrine
  const leftPine = createMiniSlottedShrub(mats, mats.pineDeep, 0.85, 1.55);
  leftPine.position.set(-1.62, 0.09, -1.15);
  const rightPine = createMiniSlottedShrub(mats, mats.pineMoss, 0.78, 1.38);
  rightPine.position.set(1.62, 0.09, -1.05);
  root.add(leftPine, rightPine);

  // Crisp Coral-Vermilion Miniature Paper Torii Gate in foreground
  const torii = new THREE.Group();
  torii.position.set(0, 0.09, 1.18);
  root.add(torii);

  const pillarX = 0.76;
  const pillarH = 1.62;
  const colGeo = new THREE.CylinderGeometry(0.072, 0.086, pillarH, 8);
  const plinthColGeo = new THREE.CylinderGeometry(0.11, 0.125, 0.22, 8);

  [-pillarX, pillarX].forEach((px, idx) => {
    const baseCol = new THREE.Mesh(plinthColGeo, mats.roofSlate);
    baseCol.position.set(px, 0.11, 0);
    baseCol.castShadow = true;

    const col = new THREE.Mesh(colGeo, mats.crimsonTab);
    col.position.set(px * 0.96, pillarH * 0.5 + 0.14, 0);
    col.rotation.z = idx === 0 ? -0.045 : 0.045;
    col.castShadow = true;
    torii.add(baseCol, col);
  });

  // Lower Nuki tie beam
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.095, 0.075), mats.crimsonTab);
  nuki.position.y = 1.38;
  nuki.castShadow = true;
  torii.add(nuki);

  // Center plaque (Gakuzuka)
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.09), mats.goldFoil);
  tablet.position.y = 1.54;
  torii.add(tablet);

  // Upper Shimaki vermilion lintel
  const shimaki = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.11, 0.12), mats.crimsonTab);
  shimaki.position.y = 1.68;
  shimaki.castShadow = true;
  torii.add(shimaki);

  // Upturned curved Kasagi top beam with crisp white cutEdgeRim edges
  const kasagiShape = new THREE.Shape();
  kasagiShape.moveTo(-1.28, 0.12);
  kasagiShape.quadraticCurveTo(0, -0.02, 1.28, 0.12);
  kasagiShape.lineTo(1.22, 0.01);
  kasagiShape.quadraticCurveTo(0, -0.10, -1.22, 0.01);
  kasagiShape.closePath();

  const kasagi = makeDieCutMesh(kasagiShape, 0.14, mats.roofSlate, mats.cutEdgeRim, 0.008);
  kasagi.position.set(0, 1.79, -0.07);
  torii.add(kasagi);

  // Stepped Ivory Stone-Paper Shrine (Hokora) with Slate Roof & Gold Ridge Bar
  const shrine = new THREE.Group();
  shrine.position.set(0, 0.09, -0.62);
  root.add(shrine);

  // 2-tier stone podium + front 3-step stairs
  const pod1 = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.75), stoneMat);
  pod1.position.y = 0.11;
  pod1.castShadow = true;
  pod1.receiveShadow = true;
  const pod2 = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.18, 1.32), mats.ivoryCard);
  pod2.position.y = 0.31;
  pod2.castShadow = true;
  pod2.receiveShadow = true;
  shrine.add(pod1, pod2);

  for (let s = 0; s < 3; s++) {
    const stair = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.22), mats.ivoryCard);
    stair.position.set(0, 0.055 + s * 0.11, 0.96 - s * 0.18);
    stair.castShadow = true;
    stair.receiveShadow = true;
    shrine.add(stair);
  }

  // Shrine body in crisp ivory stone-paper + solid triangular gable pediment
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.86, 0.82), mats.ivoryCard);
  body.position.y = 0.83;
  body.castShadow = true;
  body.receiveShadow = true;
  shrine.add(body);

  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-0.48, 0);
  pedimentShape.lineTo(0, 0.50);
  pedimentShape.lineTo(0.48, 0);
  pedimentShape.closePath();
  const pediment = makeDieCutMesh(pedimentShape, 0.82, mats.ivoryCard, mats.cutEdgeRim, 0.006);
  pediment.position.set(0, 1.25, -0.41);
  shrine.add(pediment);

  // Timber shrine door & offering box
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.05), mats.kraftMid);
  door.position.set(0, 0.72, 0.415);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.62, 0.03), mats.kraftDark);
  doorFrame.position.set(0, 0.72, 0.405);
  const offeringBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.22), mats.kraftLight);
  offeringBox.position.set(0, 0.48, 0.54);
  offeringBox.castShadow = true;
  shrine.add(doorFrame, door, offeringBox);

  // Gabled slate roof with crisp white cutEdgeRim & gold ridge bar
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.84, 0);
  roofShape.quadraticCurveTo(-0.36, 0.28, 0, 0.62);
  roofShape.quadraticCurveTo(0.36, 0.28, 0.84, 0);
  roofShape.lineTo(0.76, -0.06);
  roofShape.quadraticCurveTo(0.32, 0.20, 0, 0.50);
  roofShape.quadraticCurveTo(-0.32, 0.20, -0.76, -0.06);
  roofShape.closePath();

  const shrineRoof = makeDieCutMesh(roofShape, 1.16, mats.roofSlate, mats.cutEdgeRim, 0.01);
  shrineRoof.position.set(0, 1.24, -0.58);
  shrine.add(shrineRoof);

  const goldRidge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 1.24), mats.goldFoil);
  goldRidge.position.set(0, 1.84, 0);
  goldRidge.castShadow = true;
  shrine.add(goldRidge);

  // Crossed gold chigi roof finials
  [-0.36, 0.36].forEach((cz) => {
    const chigiA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), mats.goldFoil);
    chigiA.position.set(0, 1.94, cz);
    chigiA.rotation.z = 0.52;
    const chigiB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), mats.goldFoil);
    chigiB.position.set(0, 1.94, cz);
    chigiB.rotation.z = -0.52;
    shrine.add(chigiA, chigiB);
  });

  // Twin miniature stone lanterns (halo-free!)
  [-1.22, 1.22].forEach((lx) => {
    const lantern = createCarvedStoneLantern(mats, 0.88, mats.roofSlate);
    lantern.position.set(lx, 0.09, 0.25);
    root.add(lantern);
  });

  // Wooden Wishing-Plaque Rack (绘马架) with fluttering ivory paper tags
  const emaRack = new THREE.Group();
  emaRack.position.set(1.42, 0.09, 0.88);
  emaRack.rotation.y = -0.42;
  root.add(emaRack);

  [-0.42, 0.42].forEach((rx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.86, 0.048), mats.kraftDark);
    leg.position.set(rx, 0.43, 0);
    leg.castShadow = true;
    emaRack.add(leg);
  });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.036, 0.036), mats.kraftMid);
  bar1.position.y = 0.62;
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.036, 0.036), mats.kraftMid);
  bar2.position.y = 0.38;
  const rackRoof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.18, 4), [mats.roofSlate, mats.cutEdgeRim]);
  rackRoof.position.y = 0.92;
  rackRoof.rotation.y = Math.PI / 4;
  rackRoof.scale.set(1.35, 1, 0.55);
  rackRoof.castShadow = true;
  emaRack.add(bar1, bar2, rackRoof);

  // Pentagonal ivory & pastel-coral wishing plaques hanging from bars
  const emaShape = new THREE.Shape();
  emaShape.moveTo(-0.055, -0.09);
  emaShape.lineTo(0.055, -0.09);
  emaShape.lineTo(0.055, -0.02);
  emaShape.lineTo(0, 0.015);
  emaShape.lineTo(-0.055, -0.02);
  emaShape.closePath();

  const emaGeo = new THREE.ExtrudeGeometry(emaShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    curveSegments: 4
  });

  const emaTags = [];
  for (let row = 0; row < 2; row++) {
    const yRow = row === 0 ? 0.61 : 0.37;
    for (let t = 0; t < 4; t++) {
      const tx = -0.27 + t * 0.18;
      const tagMat = (row + t) % 3 === 0 ? mats.sakuraPink : mats.ivoryCard;
      const tag = new THREE.Mesh(emaGeo, [tagMat, mats.cutEdgeRim]);
      tag.position.set(tx, yRow, 0.022);
      tag.castShadow = true;
      emaRack.add(tag);
      emaTags.push({ mesh: tag, phase: row * 1.9 + t * 0.85 + seed });
    }
  }

  outer.userData.animate = (time) => {
    for (let i = 0; i < emaTags.length; i++) {
      const et = emaTags[i];
      et.mesh.rotation.x = Math.sin(time * 2.8 + et.phase) * 0.16;
      et.mesh.rotation.z = Math.cos(time * 2.1 + et.phase) * 0.06;
    }
  };

  return outer;
}

// ----------------------------------------------------------------------------
// Vignette 4: 'woodland_booknook' (古树秋千与林间书屋)
// ----------------------------------------------------------------------------
function buildWoodlandBooknookVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.75, 2.4, 0.012, 0.46);

  // Mossy woodland clearing base (~5.3 x 4.6 local -> ~2.86 x 2.48 world)
  const meadowShape = makeOrganicStoneShape(2.65, 2.25, 17.3 + seed, 14);
  const meadow = makeFlatDieCutMesh(meadowShape, 0.09, mats.pineMoss, mats.cutEdgeRim, 0.009, 12);
  root.add(meadow);

  // Grand multi-crown golden-ginkgo/oak slotted paper tree
  const tree = new THREE.Group();
  tree.position.set(-0.62, 0.09, -0.35);
  root.add(tree);

  const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 2.35, 7), mats.kraftDark);
  mainTrunk.position.y = 1.18;
  mainTrunk.castShadow = true;
  mainTrunk.receiveShadow = true;
  tree.add(mainTrunk);

  // Flared roots
  for (let r = 0; r < 4; r++) {
    const a = (r * Math.PI) / 2 + 0.4;
    const rt = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 5), mats.kraftDark);
    rt.position.set(Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22);
    rt.rotation.z = -Math.cos(a) * 0.55;
    rt.rotation.x = Math.sin(a) * 0.55;
    tree.add(rt);
  }

  // Sturdy horizontal oak swing-bough reaching right over the clearing
  const swingBough = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 1.55, 6), mats.kraftDark);
  swingBough.position.set(0.76, 2.14, 0.22);
  swingBough.rotation.z = -Math.PI / 2;
  swingBough.castShadow = true;
  tree.add(swingBough);

  // Multi-crown slotted golden-ginkgo & warm amber paper foliage clusters
  const crownAmber = mats.makeCard(0xeaa044, { bumpScale: 0.017 });
  const crownHoney = mats.makeCard(0xf2ca63, { bumpScale: 0.017 });

  const addSlottedCanopy = (cx, cy, cz, scale, mat) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const sh = new THREE.Shape();
    sh.moveTo(-0.76 * scale, 0);
    sh.lineTo(0.76 * scale, 0);
    sh.absarc(0.58 * scale, 0.48 * scale, 0.52 * scale, -Math.PI * 0.35, Math.PI * 0.55, false);
    sh.absarc(0, 1.02 * scale, 0.66 * scale, -Math.PI * 0.12, Math.PI * 1.12, false);
    sh.absarc(-0.58 * scale, 0.48 * scale, 0.52 * scale, Math.PI * 0.45, Math.PI * 1.35, false);
    sh.closePath();

    const cA = makeDieCutMesh(sh, 0.04, mat, mats.cutEdgeRim, 0.009);
    cA.position.z = -0.02;
    const cB = makeDieCutMesh(sh, 0.04, mat, mats.cutEdgeRim, 0.009);
    cB.rotation.y = Math.PI / 2;
    cB.position.x = -0.02;
    cg.add(cA, cB);
    tree.add(cg);
  };

  addSlottedCanopy(0, 2.05, 0, 1.25, mats.ginkgoGold);
  addSlottedCanopy(-0.72, 1.72, 0.32, 0.85, crownAmber);
  addSlottedCanopy(0.75, 2.24, 0.18, 0.90, crownHoney);
  addSlottedCanopy(0.12, 2.75, -0.25, 0.82, mats.ginkgoGold);

  // Animated Hanging Miniature Rope-and-Plank Swing (微缩秋千)
  const swingPivot = new THREE.Group();
  swingPivot.position.set(1.06, 2.14, 0.22);
  tree.add(swingPivot);

  const ropeLen = 1.54;
  const ropeGeo = new THREE.CylinderGeometry(0.015, 0.015, ropeLen, 5);
  [-0.22, 0.22].forEach((rx) => {
    const rope = new THREE.Mesh(ropeGeo, mats.parchmentWarm);
    rope.position.set(rx, -ropeLen * 0.5, 0);
    rope.castShadow = true;
    swingPivot.add(rope);
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.22), mats.kraftLight);
  seat.position.set(0, -ropeLen, 0);
  seat.castShadow = true;
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.18), mats.crimsonTab);
  cushion.position.set(0, -ropeLen + 0.036, 0);
  swingPivot.add(seat, cushion);

  // Cozy A-frame timber book-nook cabin
  const cabin = new THREE.Group();
  cabin.position.set(1.16, 0.09, -0.58);
  cabin.rotation.y = -0.32;
  root.add(cabin);

  const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.68), mats.ivoryCard);
  cabinBase.position.y = 0.07;
  cabinBase.castShadow = true;
  cabinBase.receiveShadow = true;
  cabin.add(cabinBase);

  // Steep A-frame gable wall prism
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.68, 0);
  gableShape.lineTo(0, 1.56);
  gableShape.lineTo(0.68, 0);
  gableShape.closePath();
  const cabinCore = makeDieCutMesh(gableShape, 1.38, mats.kraftLight, mats.cutEdgeRim, 0.008);
  cabinCore.position.set(0, 0.14, -0.69);
  cabin.add(cabinCore);

  // Terracotta A-frame roof shell with crisp white eaves
  const roofShellShape = new THREE.Shape();
  roofShellShape.moveTo(-0.84, -0.06);
  roofShellShape.lineTo(0, 1.72);
  roofShellShape.lineTo(0.84, -0.06);
  roofShellShape.lineTo(0.72, -0.06);
  roofShellShape.lineTo(0, 1.54);
  roofShellShape.lineTo(-0.72, -0.06);
  roofShellShape.closePath();
  const roofShell = makeDieCutMesh(roofShellShape, 1.56, mats.roofTerracotta, mats.cutEdgeRim, 0.01);
  roofShell.position.set(0, 0.14, -0.78);
  cabin.add(roofShell);

  // Round arched wooden front door & glowing vellum gable round window (zero sprite halo)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.06), mats.kraftDark);
  door.position.set(0, 0.43, 0.70);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), mats.kraftMid);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, 0.72, 0.70);
  const gableWin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 10), mats.glowingVellum);
  gableWin.rotation.x = Math.PI / 2;
  gableWin.position.set(0, 1.14, 0.70);
  const winRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 12), mats.ivoryCard);
  winRim.position.set(0, 1.14, 0.725);
  cabin.add(door, doorArch, gableWin, winRim);

  // Tiny chimney & paper book stack on the porch
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), mats.ivoryCard);
  chimney.position.set(0.42, 1.32, -0.35);
  chimney.castShadow = true;
  cabin.add(chimney);

  const bookColors = [mats.crimsonTab, mats.roofSlate, mats.ginkgoGold];
  for (let b = 0; b < 3; b++) {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.22 - b * 0.02, 0.055, 0.16), bookColors[b]);
    bk.position.set(-0.42, 0.168 + b * 0.055, 0.72);
    bk.rotation.y = b * 0.22;
    cabin.add(bk);
  }

  // Tiny reading bench beneath the tree + open miniature book
  const bench = new THREE.Group();
  bench.position.set(-0.18, 0.09, 1.16);
  bench.rotation.y = 0.24;
  root.add(bench);

  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.055, 0.34), mats.kraftLight);
  bSeat.position.y = 0.24;
  bSeat.castShadow = true;
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.26, 0.05), mats.kraftMid);
  bBack.position.set(0, 0.40, -0.14);
  bBack.rotation.x = -0.16;
  bBack.castShadow = true;
  [-0.32, 0.32].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.28), mats.kraftDark);
    leg.position.set(lx, 0.12, 0);
    bench.add(leg);
  });
  const openBookL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.18), mats.snowCap);
  openBookL.position.set(0.14, 0.28, 0.02);
  openBookL.rotation.z = 0.16;
  const openBookR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.18), mats.snowCap);
  openBookR.position.set(0.27, 0.28, 0.02);
  openBookR.rotation.z = -0.16;
  bench.add(bSeat, bBack, openBookL, openBookR);

  outer.userData.animate = (time) => {
    swingPivot.rotation.x = Math.sin(time * 1.65 + seed) * 0.26;
  };

  return outer;
}

// ----------------------------------------------------------------------------
// Vignette 5: 'bamboo_grove' (翠竹幽径与添水唐臼)
// ----------------------------------------------------------------------------
function buildBambooGroveVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.5, 2.35, 0.012, 0.44);

  // Mossy zen gravel terrace base (~4.9 x 4.5 local -> ~2.65 x 2.43 world)
  const baseShape = makeOrganicStoneShape(2.45, 2.25, 23.1 + seed, 13);
  const base = makeFlatDieCutMesh(baseShape, 0.085, mats.pineMoss, mats.cutEdgeRim, 0.008, 10);
  root.add(base);

  const gravelShape = makeOrganicStoneShape(1.55, 1.35, 28.4 + seed, 11);
  const gravel = makeFlatDieCutMesh(gravelShape, 0.025, mats.parchmentWarm, mats.cutEdgeRim, 0.005, 10);
  gravel.position.set(0.18, 0.082, 0.22);
  root.add(gravel);

  // Layered paper boulders
  const stoneMatA = mats.makeCard(0x6b7c85, { bumpScale: 0.017 });
  const stoneMatB = mats.makeCard(0x88999e, { bumpScale: 0.017 });
  [
    { x: -1.62, z: -0.95, rx: 0.56, rz: 0.36, h: 0.52, m: stoneMatA },
    { x: -1.18, z: -1.24, rx: 0.42, rz: 0.28, h: 0.36, m: stoneMatB },
    { x: 1.56, z: 0.85, rx: 0.46, rz: 0.32, h: 0.34, m: stoneMatA }
  ].forEach((b, i) => {
    const sh = makeOrganicStoneShape(b.rx, b.rz, 33 + i * 3.7, 9);
    const rock = makeFlatDieCutMesh(sh, b.h, b.m, mats.cutEdgeRim, 0.008, 8);
    rock.position.set(b.x, 0.08, b.z);
    root.add(rock);
  });

  // 10 slender segmented celadon-green paper bamboo stalks (0x5ca372 & 0x7ec28e) with die-cut leaf sprays
  const celadonDark = mats.makeCard(0x5ca372, { bumpScale: 0.016 });
  const celadonLight = mats.makeCard(0x7ec28e, { bumpScale: 0.016 });

  const stalkCoords = [
    [-1.58, -0.35, 4.35, 0.05, 0.03],
    [-1.25, -0.88, 3.85, -0.04, 0.02],
    [-0.78, -1.42, 4.65, 0.02, -0.04],
    [-0.18, -1.55, 4.10, -0.03, 0.03],
    [0.48, -1.48, 4.75, 0.04, 0.02],
    [1.12, -1.24, 3.95, -0.05, -0.03],
    [1.56, -0.68, 4.45, 0.03, -0.05],
    [1.68, 0.12, 3.55, 0.06, 0.02],
    [-1.48, 0.62, 3.45, -0.04, 0.05],
    [0.98, -0.62, 4.20, 0.02, 0.04]
  ];

  // Shared die-cut lanceolate bamboo leaf spray shape
  const leafSprayShape = new THREE.Shape();
  leafSprayShape.moveTo(0, 0);
  leafSprayShape.quadraticCurveTo(0.24, 0.14, 0.56, 0.04);
  leafSprayShape.quadraticCurveTo(0.28, -0.02, 0.04, -0.03);
  leafSprayShape.quadraticCurveTo(0.18, -0.14, 0.42, -0.22);
  leafSprayShape.quadraticCurveTo(0.14, -0.18, 0, -0.04);
  leafSprayShape.closePath();

  const leafSprayGeo = new THREE.ExtrudeGeometry(leafSprayShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    curveSegments: 6
  });

  const animatedLeafSprays = [];

  stalkCoords.forEach(([bx, bz, totalH, leanX, leanZ], sIdx) => {
    const stalk = new THREE.Group();
    stalk.position.set(bx, 0.085, bz);
    stalk.rotation.set(leanX, seeded(sIdx * 4.1) * Math.PI, leanZ);
    root.add(stalk);

    const bMat = sIdx % 2 === 0 ? celadonDark : celadonLight;
    const baseR = 0.078 - (sIdx % 3) * 0.008;
    let currY = 0;
    const segCount = Math.max(4, Math.min(6, Math.round(totalH / 0.74)));

    for (let k = 0; k < segCount; k++) {
      const h = (totalH / segCount) * (0.9 + (k % 2) * 0.14);
      const rTop = baseR * (1 - k * 0.07);
      const rBot = rTop * 1.06;
      const internode = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 7), bMat);
      internode.position.y = currY + h * 0.5;
      internode.castShadow = true;
      stalk.add(internode);

      const nodeRing = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop * 1.24, rTop * 1.24, 0.034, 7),
        mats.parchmentWarm
      );
      nodeRing.position.y = currY + h;
      stalk.add(nodeRing);

      // Add crisp die-cut leaf sprays on upper nodes
      if (k >= segCount - 2) {
        const sprayCount = k === segCount - 1 ? 3 : 2;
        for (let l = 0; l < sprayCount; l++) {
          const spray = new THREE.Mesh(leafSprayGeo, [bMat, mats.cutEdgeRim]);
          const ay = (l * Math.PI * 2) / sprayCount + k * 1.1;
          spray.position.y = currY + h;
          spray.rotation.set(0.22, ay, 0.15);
          spray.castShadow = true;
          stalk.add(spray);
          animatedLeafSprays.push({
            mesh: spray,
            baseRotZ: 0.15,
            baseRotX: 0.22,
            phase: sIdx * 1.1 + l * 1.7 + k
          });
        }
      }
      currY += h;
    }
  });

  // Animated Tipping Bamboo Shishi-Odoshi Water Rocker (添水唐臼)
  const rockerSite = new THREE.Group();
  rockerSite.position.set(0.18, 0.09, 0.68);
  rockerSite.rotation.y = 0.22;
  root.add(rockerSite);

  // Miniature water catchment basin
  const troughRim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 8), stoneMatA);
  troughRim.position.set(0.18, 0.07, 0);
  troughRim.castShadow = true;
  const troughWater = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 8), mats.riverStrata[0]);
  troughWater.position.set(0.18, 0.142, 0);
  rockerSite.add(troughRim, troughWater);

  // Feed spout upright & horizontal bamboo faucet
  const feedPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.96, 6), celadonDark);
  feedPost.position.set(0.62, 0.48, 0);
  feedPost.castShadow = true;
  const feedSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 6), celadonLight);
  feedSpout.position.set(0.44, 0.82, 0);
  feedSpout.rotation.z = Math.PI / 2 - 0.18;
  feedSpout.castShadow = true;
  const waterThread = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.34, 5), mats.riverStrata[0]);
  waterThread.position.set(0.24, 0.62, 0);
  rockerSite.add(feedPost, feedSpout, waterThread);

  // Twin support uprights holding the rocker axle
  [-0.14, 0.14].forEach((pz) => {
    const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.56, 6), mats.kraftDark);
    sup.position.set(-0.08, 0.28, pz);
    sup.castShadow = true;
    rockerSite.add(sup);
  });
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6), mats.kraftMid);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(-0.08, 0.46, 0);
  rockerSite.add(axle);

  // Knocking stone at tail
  const knockStone = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.28, 7), mats.ivoryCard);
  knockStone.position.set(-0.54, 0.14, 0);
  knockStone.castShadow = true;
  rockerSite.add(knockStone);

  // Articulated bamboo rocker pivot
  const rockerPivot = new THREE.Group();
  rockerPivot.position.set(-0.08, 0.46, 0);
  rockerSite.add(rockerPivot);

  const rockerTube = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.96, 7), celadonLight);
  rockerTube.rotation.z = Math.PI / 2;
  rockerTube.position.x = -0.02;
  rockerTube.castShadow = true;
  const rockerBand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 7), mats.parchmentWarm);
  rockerBand.rotation.z = Math.PI / 2;
  rockerBand.position.x = 0.05;
  rockerPivot.add(rockerTube, rockerBand);

  const splashDrop = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), mats.snowCap);
  splashDrop.position.set(0.32, 0.28, 0);
  splashDrop.visible = false;
  rockerSite.add(splashDrop);

  outer.userData.animate = (time) => {
    // Periodic fill -> tip -> clack cycle (period = 4.2s)
    const period = 4.2;
    const phase = ((time + seed * 0.7) % period) / period;
    let angle;
    if (phase < 0.70) {
      // Slowly filling with water: tilts gently from rest (+0.32 -> +0.06)
      const u = phase / 0.70;
      angle = 0.32 - Math.pow(u, 1.6) * 0.26;
      splashDrop.visible = false;
    } else if (phase < 0.80) {
      // Tipping briskly forward to spill water (-0.48)
      const u = (phase - 0.70) / 0.10;
      angle = 0.06 - Math.sin(u * Math.PI * 0.5) * 0.54;
      splashDrop.visible = u > 0.35;
      splashDrop.position.y = 0.32 - u * 0.18;
      splashDrop.scale.setScalar(0.8 + u * 0.5);
    } else if (phase < 0.91) {
      // Returning smartly to clack against the knock stone
      const u = (phase - 0.80) / 0.11;
      angle = -0.48 + u * 0.80;
      splashDrop.visible = false;
    } else {
      // Tiny crisp rebound bounce after clack
      const u = (phase - 0.91) / 0.09;
      angle = 0.32 - Math.sin(u * Math.PI) * 0.07;
      splashDrop.visible = false;
    }
    rockerPivot.rotation.z = angle;

    // Gentle bamboo leaf rustle
    for (let i = 0; i < animatedLeafSprays.length; i++) {
      const ls = animatedLeafSprays[i];
      ls.mesh.rotation.z = ls.baseRotZ + Math.sin(time * 2.1 + ls.phase) * 0.07;
      ls.mesh.rotation.x = ls.baseRotX + Math.cos(time * 1.7 + ls.phase) * 0.05;
    }
  };

  return outer;
}

// ----------------------------------------------------------------------------
// Vignette 6: 'glider_belvedere' (云崖观景台与鲤鱼旗)
// ----------------------------------------------------------------------------
function buildGliderBelvedereVignette(mats, seed) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  outer.add(root);

  addContactShadow(root, mats, 2.5, 2.4, 0.012, 0.46);

  // Layered slate-blue & sage cliff-edge foundation (~4.8 x 4.5 local -> ~2.6 x 2.43 world)
  const cliffLowerMat = mats.makeCard(0x5e7d91, { bumpScale: 0.017 });
  const cliffUpperMat = mats.makeCard(0x6da671, { bumpScale: 0.017 });

  const c1 = makeFlatDieCutMesh(makeOrganicStoneShape(2.42, 2.15, 31 + seed, 12), 0.34, cliffLowerMat, mats.cutEdgeRim, 0.01, 10);
  const c2 = makeFlatDieCutMesh(makeOrganicStoneShape(1.98, 1.72, 37 + seed, 12), 0.32, cliffUpperMat, mats.cutEdgeRim, 0.01, 10);
  c2.position.set(0, 0.34, -0.18);
  root.add(c1, c2);

  // Stepped timber-and-ivory outlook deck cantilevered cleanly over the front cliff edge
  const deckGroup = new THREE.Group();
  deckGroup.position.set(0, 0.66, 0.14);
  root.add(deckGroup);

  const ivoryStep = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.12, 2.35), mats.ivoryCard);
  ivoryStep.position.y = 0.06;
  ivoryStep.castShadow = true;
  ivoryStep.receiveShadow = true;
  deckGroup.add(ivoryStep);

  // Slatted birch deck planks
  for (let p = 0; p < 9; p++) {
    const pz = -0.96 + p * 0.24;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(2.96, 0.05, 0.19),
      p % 2 === 0 ? mats.kraftLight : mats.parchmentWarm
    );
    plank.position.set(0, 0.145, pz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    deckGroup.add(plank);
  }

  // Diagonal timber cantilever support struts under front deck overhang
  [-1.08, 0, 1.08].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.11), mats.kraftDark);
    strut.position.set(sx, -0.18, 0.88);
    strut.rotation.x = 0.58;
    strut.castShadow = true;
    deckGroup.add(strut);
  });

  // Back entry timber steps leading up to the deck
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.26), mats.kraftMid);
    st.position.set(0, -0.46 + s * 0.20, -1.48 + s * 0.24);
    st.castShadow = true;
    st.receiveShadow = true;
    deckGroup.add(st);
  }

  // Balustrade along front & side deck edges (leaving center-back open for entry)
  const postGeo = new THREE.BoxGeometry(0.08, 0.46, 0.08);
  const postCoords = [
    [-1.44, 1.06], [-0.48, 1.06], [0.48, 1.06], [1.44, 1.06],
    [-1.44, 0.0], [1.44, 0.0],
    [-1.44, -1.06], [1.44, -1.06]
  ];
  postCoords.forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeo, mats.kraftDark);
    post.position.set(px, 0.39, pz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.036, 0.105), mats.snowCap);
    cap.position.set(px, 0.635, pz);
    deckGroup.add(post, cap);
  });

  // Balustrade horizontal rails & white paper balusters
  const addRailSpan = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.065), mats.kraftMid);
    topRail.position.set(mx, 0.58, mz);
    topRail.rotation.y = yaw;
    topRail.castShadow = true;

    const lowRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.045), mats.ivoryCard);
    lowRail.position.set(mx, 0.26, mz);
    lowRail.rotation.y = yaw;
    deckGroup.add(topRail, lowRail);

    const balCount = Math.max(3, Math.round(len / 0.24));
    for (let b = 1; b < balCount; b++) {
      const u = b / balCount;
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.30, 0.028), mats.snowCap);
      bal.position.set(x1 + dx * u, 0.42, z1 + dz * u);
      bal.rotation.y = yaw;
      bal.castShadow = true;
      deckGroup.add(bal);
    }
  };

  addRailSpan(-1.44, 1.06, 1.44, 1.06);
  addRailSpan(-1.44, -1.06, -1.44, 1.06);
  addRailSpan(1.44, -1.06, 1.44, 1.06);

  // Miniature Brass Telescope on Tripod near front overlook
  const scope = new THREE.Group();
  scope.position.set(-0.62, 0.17, 0.44);
  scope.rotation.y = 0.28;
  deckGroup.add(scope);

  for (let l = 0; l < 3; l++) {
    const a = (l * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.62, 5), mats.kraftDark);
    leg.position.set(Math.cos(a) * 0.13, 0.29, Math.sin(a) * 0.13);
    leg.rotation.z = Math.cos(a) * 0.38;
    leg.rotation.x = -Math.sin(a) * 0.38;
    leg.castShadow = true;
    scope.add(leg);
  }
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 8), mats.goldFoil);
  mount.position.y = 0.56;
  scope.add(mount);

  const tubePivot = new THREE.Group();
  tubePivot.position.set(0, 0.63, 0);
  tubePivot.rotation.x = -0.22;
  scope.add(tubePivot);

  const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.34, 8), mats.goldFoil);
  barrel1.rotation.x = Math.PI / 2;
  barrel1.position.z = 0.08;
  barrel1.castShadow = true;
  const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.24, 8), mats.goldFoil);
  barrel2.rotation.x = Math.PI / 2;
  barrel2.position.z = -0.14;
  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.045, 8), mats.roofSlate);
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.z = 0.24;
  tubePivot.add(barrel1, barrel2, lensRing);

  // Tall mast flying 2 animated fluttering pastel paper koinobori windsocks (coral & sky-blue)
  const mast = new THREE.Group();
  mast.position.set(1.06, 0.17, -0.34);
  deckGroup.add(mast);

  const mastH = 3.85;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.055, mastH, 7), mats.ivoryCard);
  pole.position.y = mastH * 0.5;
  pole.castShadow = true;
  mast.add(pole);

  const finialBall = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.goldFoil);
  finialBall.position.y = mastH + 0.06;
  mast.add(finialBall);

  // Spinning golden yaguruma pinwheel at mast top
  const pinwheel = new THREE.Group();
  pinwheel.position.set(0, mastH - 0.14, 0.06);
  for (let v = 0; v < 4; v++) {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.015), mats.goldFoil);
    vane.rotation.z = (v * Math.PI) / 4;
    pinwheel.add(vane);
  }
  mast.add(pinwheel);

  // Articulated 3-segment origami koi windsock builder
  const coralKoiMat = mats.makeCard(0xf07f6c, { bumpScale: 0.016 });
  const skyKoiMat = mats.makeCard(0x6db3dc, { bumpScale: 0.016 });

  const tailFinShape = new THREE.Shape();
  tailFinShape.moveTo(0, -0.04);
  tailFinShape.lineTo(0.36, 0.20);
  tailFinShape.quadraticCurveTo(0.22, 0.0, 0.36, -0.20);
  tailFinShape.lineTo(0, 0.04);
  tailFinShape.closePath();

  const buildKoinobori = (yAttach, scale, bodyMat) => {
    const rootPivot = new THREE.Group();
    rootPivot.position.set(0.04, yAttach, 0);
    rootPivot.scale.setScalar(scale);
    mast.add(rootPivot);

    // Tether ring + open ivory mouth hoop
    const tether = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.20, 4), mats.parchmentWarm);
    tether.rotation.z = Math.PI / 2;
    tether.position.x = 0.10;
    rootPivot.add(tether);

    const headPivot = new THREE.Group();
    headPivot.position.set(0.20, 0, 0);
    rootPivot.add(headPivot);

    const mouthHoop = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 5, 10), mats.snowCap);
    mouthHoop.rotation.y = Math.PI / 2;
    headPivot.add(mouthHoop);

    const headCone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.135, 0.42, 8), bodyMat);
    headCone.rotation.z = -Math.PI / 2;
    headCone.position.x = 0.21;
    headCone.scale.set(1.2, 1, 0.65);
    headCone.castShadow = true;
    headPivot.add(headCone);

    // Crisp origami koi eye disks on both sides
    [-0.105, 0.105].forEach((ez) => {
      const eyeW = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 8), mats.snowCap);
      eyeW.rotation.x = Math.PI / 2;
      eyeW.position.set(0.14, 0.04, ez);
      const eyeD = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 6), mats.roofSlate);
      eyeD.rotation.x = Math.PI / 2;
      eyeD.position.set(0.14, 0.04, ez * 1.04);
      headPivot.add(eyeW, eyeD);
    });

    // Mid-torso articulated segment with white paper scale band
    const midPivot = new THREE.Group();
    midPivot.position.set(0.42, 0, 0);
    headPivot.add(midPivot);

    const midBody = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.48, 8), bodyMat);
    midBody.rotation.z = -Math.PI / 2;
    midBody.position.x = 0.24;
    midBody.scale.set(1.18, 1, 0.62);
    midBody.castShadow = true;

    const scaleBand = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.148, 0.14, 8), mats.ivoryCard);
    scaleBand.rotation.z = -Math.PI / 2;
    scaleBand.position.x = 0.20;
    scaleBand.scale.set(1.2, 1, 0.65);

    const dorsalFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.022), mats.snowCap);
    dorsalFin.position.set(0.22, 0.17, 0);
    dorsalFin.rotation.z = -0.18;
    midPivot.add(midBody, scaleBand, dorsalFin);

    // Tail articulated V-fin
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0.48, 0, 0);
    midPivot.add(tailPivot);

    const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 0.26, 7), bodyMat);
    tailCone.rotation.z = -Math.PI / 2;
    tailCone.position.x = 0.13;
    tailCone.scale.set(1.1, 1, 0.58);
    tailCone.castShadow = true;

    const tailFin = makeDieCutMesh(tailFinShape, 0.022, mats.ivoryCard, mats.cutEdgeRim, 0.004);
    tailFin.position.set(0.22, 0, -0.011);
    tailPivot.add(tailCone, tailFin);

    return { rootPivot, headPivot, midPivot, tailPivot };
  };

  const koi1 = buildKoinobori(mastH - 0.55, 1.05, coralKoiMat);
  const koi2 = buildKoinobori(mastH - 1.32, 0.85, skyKoiMat);

  outer.userData.animate = (time) => {
    pinwheel.rotation.z = time * 2.8;
    const kois = [
      { k: koi1, phase: seed, speed: 3.1 },
      { k: koi2, phase: seed + 1.4, speed: 3.6 }
    ];
    for (let i = 0; i < kois.length; i++) {
      const { k, phase, speed } = kois[i];
      k.rootPivot.rotation.z = Math.sin(time * 1.4 + phase) * 0.08 - 0.06;
      k.headPivot.rotation.y = Math.sin(time * speed + phase) * 0.14;
      k.midPivot.rotation.y = Math.sin(time * speed - 0.9 + phase) * 0.24;
      k.tailPivot.rotation.y = Math.sin(time * speed - 1.8 + phase) * 0.34;
      k.midPivot.rotation.z = Math.cos(time * (speed * 0.7) + phase) * 0.06;
    }
    // Slow contemplative telescope pan
    scope.rotation.y = 0.28 + Math.sin(time * 0.45 + seed) * 0.18;
  };

  return outer;
}
