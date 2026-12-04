import * as THREE from 'three';
import { MINI_SCALE, makeDieCutMesh, addContactShadow } from './models.js';

// Deterministic lightweight pseudo-random generator for organic papercraft variation
function seeded(n) {
  const x = Math.sin(n * 91.3458 + 17.23) * 47453.5453;
  return x - Math.floor(x);
}

// Per-material-library cache so botanical cardstock shaders are shared across chunks
// without ever sharing disposable per-chunk BufferGeometries.
const ATMO_MAT_CACHE = new WeakMap();
const FALLBACK_MAT_CACHE = new Map();

function getPaperCardMat(mats, key, hex, opts = {}) {
  if (mats && typeof mats === 'object') {
    let bucket = ATMO_MAT_CACHE.get(mats);
    if (!bucket) {
      bucket = new Map();
      ATMO_MAT_CACHE.set(mats, bucket);
    }
    if (!bucket.has(key)) {
      const mat = typeof mats.makeCard === 'function'
        ? mats.makeCard(hex, opts)
        : new THREE.MeshStandardMaterial({
            color: hex,
            roughness: opts.roughness ?? 0.88,
            metalness: opts.metalness ?? 0.01,
            side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
          });
      bucket.set(key, mat);
    }
    return bucket.get(key);
  }

  if (!FALLBACK_MAT_CACHE.has(key)) {
    FALLBACK_MAT_CACHE.set(
      key,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: opts.roughness ?? 0.88,
        metalness: opts.metalness ?? 0.01,
        side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
      })
    );
  }
  return FALLBACK_MAT_CACHE.get(key);
}

function getCutEdgeRim(mats) {
  if (mats?.cutEdgeRim) return mats.cutEdgeRim;
  return getPaperCardMat(mats, 'fallbackCutRim', 0xfffdf8, { roughness: 0.84, metalness: 0.0 });
}

function getAtmoMats(mats) {
  return {
    cutRim: getCutEdgeRim(mats),
    willowBark: getPaperCardMat(mats, 'willowBark', 0x9c724f, { bumpScale: 0.02 }),
    willowDark: getPaperCardMat(mats, 'willowDark', 0x7ec48e, { bumpScale: 0.016 }),
    willowLight: getPaperCardMat(mats, 'willowLight', 0x9bd6a4, { bumpScale: 0.016 }),
    stoneA: getPaperCardMat(mats, 'stoneA', 0xa4b8b3, { bumpScale: 0.018 }),
    stoneB: getPaperCardMat(mats, 'stoneB', 0xbac7c2, { bumpScale: 0.018 }),
    stoneC: getPaperCardMat(mats, 'stoneC', 0x90a4a0, { bumpScale: 0.018 }),
    reedDeep: mats?.pineMoss ?? getPaperCardMat(mats, 'reedDeep', 0x6da671, { bumpScale: 0.016 }),
    reedCeladon: getPaperCardMat(mats, 'reedCeladon', 0x86c084, { bumpScale: 0.016 }),
    cattailHead: mats?.kraftDark ?? getPaperCardMat(mats, 'cattailHead', 0x8c6544, { bumpScale: 0.022 }),
    cattailSpike: mats?.kraftMid ?? getPaperCardMat(mats, 'cattailSpike', 0xc89d70, { bumpScale: 0.016 }),
    irisPeriwinkle: getPaperCardMat(mats, 'irisPeriwinkle', 0x9ca9e8, { bumpScale: 0.014 }),
    irisIvory: mats?.ivoryCard ?? getPaperCardMat(mats, 'irisIvory', 0xfcf7ed, { bumpScale: 0.014 }),
    irisThroat: mats?.ginkgoGold ?? getPaperCardMat(mats, 'irisThroat', 0xf2be4e, { bumpScale: 0.012 }),
    butterflyGold: getPaperCardMat(mats, 'butterflyGold', 0xf7da6c, { bumpScale: 0.012 }),
    butterflySakura: mats?.sakuraPink ?? getPaperCardMat(mats, 'butterflySakura', 0xf4b2bd, { bumpScale: 0.012 }),
    butterflyCream: mats?.ivoryCard ?? getPaperCardMat(mats, 'butterflyCream', 0xfcf7ed, { bumpScale: 0.010 }),
    butterflyBody: mats?.kraftDark ?? getPaperCardMat(mats, 'butterflyBody', 0x8c6544, { bumpScale: 0.014 })
  };
}

// Helper: Tapered faceted trunk swept along a CatmullRomCurve3 (lean, watertight, outward normals)
function createTaperedCurvedTrunkGeometry(points, rBottom, rTop, radialSegs = 6, tubularSegs = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const p = curve.getPointAt(u);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = THREE.MathUtils.lerp(rBottom, rTop, Math.pow(u, 0.85));

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const vx = p.x + r * (cos * N.x + sin * B.x);
      const vy = p.y + r * (cos * N.y + sin * B.y);
      const vz = p.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(v, u);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = i * stride + (j + 1);
      const c = (i + 1) * stride + j;
      const d = (i + 1) * stride + (j + 1);
      // With B = T x N, (B x T) = +N points strictly outward
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Cap top end cleanly
  const topCenterIdx = positions.length / 3;
  const topPt = curve.getPointAt(1);
  positions.push(topPt.x, topPt.y, topPt.z);
  uvs.push(0.5, 1);
  const topRingStart = tubularSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    indices.push(topRingStart + j, topRingStart + j + 1, topCenterIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 1. PAPER WEEPING WILLOW (折纸垂柳)
// ============================================================================
export function createWeepingWillow(mats, scale = 1.0) {
  const group = new THREE.Group();
  const s = MINI_SCALE * scale;
  const m = getAtmoMats(mats);

  if (mats?.contactShadow) {
    addContactShadow(group, mats, 1.12 * s, 1.12 * s, 0.012, 0.44);
  }

  const rig = new THREE.Group();
  rig.scale.setScalar(s);
  group.add(rig);

  // Gently curved warm-bark trunk with subtle root buttress
  const rootFlare = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.185, 0.22, 6),
    m.willowBark
  );
  rootFlare.position.y = 0.11;
  rootFlare.castShadow = true;
  rootFlare.receiveShadow = true;
  rig.add(rootFlare);

  const trunkGeo = createTaperedCurvedTrunkGeometry(
    [
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0.06, 0.56, 0.025),
      new THREE.Vector3(0.135, 1.24, -0.02),
      new THREE.Vector3(0.07, 1.88, 0.03)
    ],
    0.125,
    0.056,
    6,
    8
  );
  const trunk = new THREE.Mesh(trunkGeo, m.willowBark);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  rig.add(trunk);

  // 3 delicate upper fork boughs supporting the weeping canopy dome
  const boughGeo = new THREE.CylinderGeometry(0.026, 0.044, 0.56, 5);
  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + 0.4;
    const bough = new THREE.Mesh(boughGeo, m.willowBark);
    bough.position.set(
      0.09 + Math.cos(ang) * 0.12,
      1.74,
      0.01 + Math.sin(ang) * 0.12
    );
    bough.rotation.order = 'YXZ';
    bough.rotation.y = ang;
    bough.rotation.z = -0.46;
    bough.castShadow = true;
    rig.add(bough);
  }

  // Crown hub where all 6 slotted frond curtains radiate
  const crownHub = new THREE.Group();
  crownHub.position.set(0.07, 1.88, 0.03);
  rig.add(crownHub);

  // Build 2 subtly varied arched, slotted weeping frond curtain profiles
  const buildCurtainShape = (reachScale, dropScale) => {
    const rx = reachScale;
    const dy = dropScale;
    const sh = new THREE.Shape();
    sh.moveTo(0.0, 0.14);
    sh.quadraticCurveTo(0.32 * rx, 0.36, 0.66 * rx, 0.14);
    sh.quadraticCurveTo(0.95 * rx, -0.06, 1.06 * rx, -0.58 * dy);
    // 4 crisp vertical slotted willow frond strands (strictly decreasing X for clean triangulation)
    sh.lineTo(1.09 * rx, -1.40 * dy);
    sh.lineTo(1.01 * rx, -1.52 * dy);
    sh.lineTo(0.93 * rx, -1.34 * dy);
    sh.lineTo(0.91 * rx, -0.52 * dy);
    sh.lineTo(0.84 * rx, -0.45 * dy);
    sh.lineTo(0.82 * rx, -1.30 * dy);
    sh.lineTo(0.74 * rx, -1.45 * dy);
    sh.lineTo(0.66 * rx, -1.27 * dy);
    sh.lineTo(0.64 * rx, -0.42 * dy);
    sh.lineTo(0.57 * rx, -0.35 * dy);
    sh.lineTo(0.55 * rx, -1.22 * dy);
    sh.lineTo(0.47 * rx, -1.36 * dy);
    sh.lineTo(0.40 * rx, -1.18 * dy);
    sh.lineTo(0.38 * rx, -0.38 * dy);
    sh.lineTo(0.31 * rx, -0.32 * dy);
    sh.lineTo(0.29 * rx, -1.12 * dy);
    sh.lineTo(0.22 * rx, -1.26 * dy);
    sh.lineTo(0.16 * rx, -1.06 * dy);
    sh.lineTo(0.14 * rx, -0.18 * dy);
    sh.quadraticCurveTo(0.06 * rx, -0.02, 0.0, 0.0);
    sh.closePath();
    return sh;
  };

  const shapeA = buildCurtainShape(1.0, 1.0);
  const shapeB = buildCurtainShape(0.92, 0.94);

  const swayPivots = [];
  const depth = 0.026;

  // 6 radially fanned mint-celadon frond curtains
  for (let i = 0; i < 6; i++) {
    const radialPivot = new THREE.Group();
    const ang = (i / 6) * Math.PI * 2 + (i % 2 === 0 ? 0.06 : -0.06);
    radialPivot.rotation.y = ang;
    // Slight vertical stagger at the hub prevents any coplanar Z-fighting
    radialPivot.position.y = (i % 3 - 1) * 0.016;
    crownHub.add(radialPivot);

    const swayPivot = new THREE.Group();
    radialPivot.add(swayPivot);

    const isLight = i % 2 === 1;
    const frondMat = isLight ? m.willowLight : m.willowDark;
    const curtainMesh = makeDieCutMesh(
      isLight ? shapeB : shapeA,
      depth,
      frondMat,
      m.cutRim,
      0.0065
    );
    curtainMesh.position.z = -depth * 0.5;
    swayPivot.add(curtainMesh);

    swayPivots.push({
      pivot: swayPivot,
      phase: i * 1.05,
      baseTiltZ: (i % 2 === 0 ? 0.02 : -0.02)
    });
  }

  // Crisp crossed crown crest leaf cap neatly locking the top hub
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.34, 0.0);
  crestShape.quadraticCurveTo(-0.22, 0.24, 0.0, 0.27);
  crestShape.quadraticCurveTo(0.22, 0.24, 0.34, 0.0);
  crestShape.closePath();

  const crestA = makeDieCutMesh(crestShape, 0.024, m.willowLight, m.cutRim, 0.006);
  crestA.position.set(0, 0.11, -0.012);
  const crestB = makeDieCutMesh(crestShape, 0.024, m.willowDark, m.cutRim, 0.006);
  crestB.rotation.y = Math.PI / 2;
  crestB.position.set(-0.012, 0.12, 0);
  crownHub.add(crestA, crestB);

  group.userData.animate = (time) => {
    for (let i = 0; i < swayPivots.length; i++) {
      const item = swayPivots[i];
      const wave1 = Math.sin(time * 1.45 + item.phase);
      const wave2 = Math.cos(time * 2.15 + item.phase * 1.6);
      item.pivot.rotation.z = item.baseTiltZ + wave1 * 0.045 + wave2 * 0.018;
      item.pivot.rotation.x = wave2 * 0.052;
    }
  };

  return group;
}

// ============================================================================
// 2. RIVERSIDE REEDS, STONES, CATTAILS & WATER-IRIS (叠石与香蒲芦苇丛)
// ============================================================================
export function createRiversideReedsAndRocks(mats, seed = 0) {
  const group = new THREE.Group();
  const s = MINI_SCALE;
  const m = getAtmoMats(mats);

  if (mats?.contactShadow) {
    addContactShadow(group, mats, 0.78 * s, 0.62 * s, 0.012, 0.38);
  }

  const rig = new THREE.Group();
  rig.scale.setScalar(s);
  group.add(rig);

  const r0 = (idx) => seeded(seed * 31.7 + idx * 13.3);

  // A. 3 Faceted Pastel Grey-Celadon Cardstock Stones
  const stoneSpecs = [
    {
      radius: 0.28,
      scale: [1.26, 0.68, 0.98],
      pos: [-0.20 + (r0(1) - 0.5) * 0.08, 0.11, 0.08 + (r0(2) - 0.5) * 0.06],
      mat: m.stoneA
    },
    {
      radius: 0.21,
      scale: [1.14, 0.64, 0.92],
      pos: [0.16 + (r0(3) - 0.5) * 0.07, 0.08, 0.16 + (r0(4) - 0.5) * 0.06],
      mat: m.stoneB
    },
    {
      radius: 0.145,
      scale: [1.12, 0.62, 0.88],
      pos: [-0.03 + (r0(5) - 0.5) * 0.06, 0.055, -0.18 + (r0(6) - 0.5) * 0.06],
      mat: m.stoneC
    }
  ];

  stoneSpecs.forEach((st, idx) => {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(st.radius, 0), st.mat);
    stone.scale.set(st.scale[0], st.scale[1], st.scale[2]);
    stone.position.set(st.pos[0], st.pos[1], st.pos[2]);
    stone.rotation.set(
      (r0(10 + idx) - 0.5) * 0.28,
      r0(20 + idx) * Math.PI * 2,
      (r0(30 + idx) - 0.5) * 0.25
    );
    stone.castShadow = true;
    stone.receiveShadow = true;
    rig.add(stone);
  });

  // Swaying botanical tuft anchored neatly amidst the stacked stones
  const floraTuft = new THREE.Group();
  rig.add(floraTuft);

  // B. 7 Slender Green Paper Reed Blades (die-cut with crisp milk-white edges)
  const makeBladeShape = (height, curveOut) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.026, 0);
    sh.quadraticCurveTo(curveOut * 0.35 - 0.022, height * 0.52, curveOut, height);
    sh.quadraticCurveTo(curveOut * 0.35 + 0.018, height * 0.48, 0.024, 0);
    sh.closePath();
    return sh;
  };

  const bladeShapes = [
    makeBladeShape(0.92, 0.16),
    makeBladeShape(1.18, 0.22),
    makeBladeShape(1.36, -0.18),
    makeBladeShape(1.04, 0.20)
  ];

  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2 + r0(40 + i) * 0.55;
    const rad = 0.05 + r0(50 + i) * 0.14;
    const bladeMat = i % 2 === 0 ? m.reedDeep : m.reedCeladon;
    const blade = makeDieCutMesh(
      bladeShapes[i % bladeShapes.length],
      0.014,
      bladeMat,
      m.cutRim,
      0.003
    );
    blade.position.set(Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad);
    blade.rotation.y = ang + (r0(60 + i) - 0.5) * 0.4;
    blade.rotation.z = (r0(70 + i) - 0.5) * 0.16;
    blade.scale.setScalar(0.86 + r0(80 + i) * 0.26);
    floraTuft.add(blade);
  }

  // C. 3 Tiny Kraft Cattail Heads (香蒲)
  for (let c = 0; c < 3; c++) {
    const stalkH = 1.02 + c * 0.16 + r0(90 + c) * 0.14;
    const ang = c * 2.15 + r0(100 + c) * 0.6;
    const rad = 0.04 + c * 0.045;

    const cattailPivot = new THREE.Group();
    cattailPivot.position.set(Math.cos(ang) * rad, 0.02, Math.sin(ang) * rad);
    cattailPivot.rotation.set(
      (r0(110 + c) - 0.5) * 0.18,
      ang,
      0.08 + r0(120 + c) * 0.12
    );

    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.017, stalkH, 5),
      m.reedDeep
    );
    stalk.position.y = stalkH * 0.5;
    stalk.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.22, 6),
      m.cattailHead
    );
    head.position.y = stalkH - 0.16;
    head.castShadow = true;

    const spike = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.011, 0.14, 4),
      m.cattailSpike
    );
    spike.position.y = stalkH + 0.02;

    cattailPivot.add(stalk, head, spike);
    floraTuft.add(cattailPivot);
  }

  // D. 2 Pastel Periwinkle / Ivory Water-Iris Blooms
  const irisPetalShape = new THREE.Shape();
  irisPetalShape.moveTo(0, 0);
  irisPetalShape.quadraticCurveTo(0.055, 0.055, 0, 0.135);
  irisPetalShape.quadraticCurveTo(-0.055, 0.055, 0, 0);
  irisPetalShape.closePath();

  const innerPetalShape = new THREE.Shape();
  innerPetalShape.moveTo(0, 0);
  innerPetalShape.quadraticCurveTo(0.036, 0.045, 0, 0.105);
  innerPetalShape.quadraticCurveTo(-0.036, 0.045, 0, 0);
  innerPetalShape.closePath();

  const irisSpecs = [
    {
      pos: [-0.14 + (r0(130) - 0.5) * 0.06, 0.02, 0.20 + (r0(131) - 0.5) * 0.05],
      stemH: 0.56 + r0(132) * 0.10,
      tilt: [0.14, r0(133) * Math.PI * 2, 0.12],
      petalMat: m.irisPeriwinkle,
      innerMat: m.irisIvory
    },
    {
      pos: [0.22 + (r0(140) - 0.5) * 0.06, 0.02, -0.05 + (r0(141) - 0.5) * 0.06],
      stemH: 0.46 + r0(142) * 0.10,
      tilt: [-0.10, r0(143) * Math.PI * 2, -0.14],
      petalMat: m.irisIvory,
      innerMat: m.irisPeriwinkle
    }
  ];

  irisSpecs.forEach((ir) => {
    const irisStemPivot = new THREE.Group();
    irisStemPivot.position.set(ir.pos[0], ir.pos[1], ir.pos[2]);
    irisStemPivot.rotation.set(ir.tilt[0], ir.tilt[1], ir.tilt[2]);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.014, ir.stemH, 5),
      m.reedCeladon
    );
    stem.position.y = ir.stemH * 0.5;
    stem.castShadow = true;
    irisStemPivot.add(stem);

    const bloom = new THREE.Group();
    bloom.position.y = ir.stemH;
    irisStemPivot.add(bloom);

    // 3 drooping outer falls
    for (let p = 0; p < 3; p++) {
      const pHolder = new THREE.Group();
      pHolder.rotation.y = (p / 3) * Math.PI * 2;
      const fall = makeDieCutMesh(irisPetalShape, 0.009, ir.petalMat, m.cutRim, 0.002);
      fall.rotation.x = 1.05;
      pHolder.add(fall);
      bloom.add(pHolder);
    }

    // 3 upright cupped inner standards
    for (let p = 0; p < 3; p++) {
      const pHolder = new THREE.Group();
      pHolder.rotation.y = ((p + 0.5) / 3) * Math.PI * 2;
      const stdPetal = makeDieCutMesh(innerPetalShape, 0.008, ir.innerMat, m.cutRim, 0.002);
      stdPetal.rotation.x = 0.28;
      pHolder.add(stdPetal);
      bloom.add(pHolder);
    }

    // Dainty golden pollen crest dot
    const throat = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), m.irisThroat);
    throat.position.y = 0.02;
    bloom.add(throat);

    floraTuft.add(irisStemPivot);
  });

  group.userData.animate = (time) => {
    const phase = seed * 1.73;
    floraTuft.rotation.z = Math.sin(time * 1.85 + phase) * 0.036;
    floraTuft.rotation.x = Math.cos(time * 1.45 + phase * 1.3) * 0.028;
  };

  return group;
}

// ============================================================================
// 3. DAINTY FOLDED-WING PAPER BUTTERFLIES (折纸彩蝶)
// ============================================================================
export function createFlutteringButterflies(mats, seed = 0) {
  const group = new THREE.Group();
  const flightRig = new THREE.Group();
  group.add(flightRig);

  const m = getAtmoMats(mats);

  // Create wing shape extending along +X (right) or -X (left), forewing toward +Y (becomes -Z nose)
  const makeWingShape = (side) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.016);
    sh.lineTo(side * 0.044, 0.052);
    sh.lineTo(side * 0.080, 0.028); // half-span = 0.080 -> full open span = 0.16 world units!
    sh.lineTo(side * 0.052, -0.002);
    sh.lineTo(side * 0.064, -0.026);
    sh.lineTo(side * 0.036, -0.052);
    sh.lineTo(side * 0.004, -0.030);
    sh.lineTo(0, -0.012);
    sh.closePath();
    return sh;
  };

  const makeAccentShape = (side) => {
    const sh = new THREE.Shape();
    sh.moveTo(side * 0.016, 0.016);
    sh.lineTo(side * 0.046, 0.036);
    sh.lineTo(side * 0.058, 0.020);
    sh.lineTo(side * 0.030, 0.005);
    sh.closePath();
    return sh;
  };

  const rightWingShape = makeWingShape(1);
  const leftWingShape = makeWingShape(-1);
  const rightAccentShape = makeAccentShape(1);
  const leftAccentShape = makeAccentShape(-1);

  const rSeed = (idx) => seeded(seed * 19.7 + idx * 7.9);

  const specs = [
    {
      wingMat: m.butterflyGold,
      accentMat: m.butterflyCream,
      wingScale: 0.98 + rSeed(1) * 0.08,
      centerX: (rSeed(2) - 0.5) * 0.35 - 0.18,
      centerZ: (rSeed(3) - 0.5) * 0.25,
      baseY: 0.78 + rSeed(4) * 0.22,
      ampX: 0.56 + rSeed(5) * 0.14,
      ampZ: 0.36 + rSeed(6) * 0.10,
      ampY: 0.13 + rSeed(7) * 0.05,
      speed: 0.78 + rSeed(8) * 0.14,
      flapSpeed: 10.2 + rSeed(9) * 1.4,
      phase: rSeed(10) * Math.PI * 2
    },
    {
      wingMat: m.butterflySakura,
      accentMat: m.butterflyCream,
      wingScale: 0.94 + rSeed(11) * 0.08,
      centerX: (rSeed(12) - 0.5) * 0.35 + 0.18,
      centerZ: (rSeed(13) - 0.5) * 0.25,
      baseY: 0.96 + rSeed(14) * 0.24,
      ampX: 0.62 + rSeed(15) * 0.14,
      ampZ: 0.40 + rSeed(16) * 0.10,
      ampY: 0.15 + rSeed(17) * 0.05,
      speed: 0.88 + rSeed(18) * 0.14,
      flapSpeed: 11.4 + rSeed(19) * 1.4,
      phase: rSeed(20) * Math.PI * 2 + Math.PI * 0.85
    }
  ];

  const butterflies = specs.map((sp) => {
    const bGroup = new THREE.Group();
    bGroup.scale.setScalar(sp.wingScale);
    flightRig.add(bGroup);

    // Slender folded origami body aligned along Z (nose toward -Z)
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.003, 0.072, 4),
      m.butterflyBody
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    bGroup.add(body);

    const rightPivot = new THREE.Group();
    rightPivot.position.x = 0.003;
    const rightWing = makeDieCutMesh(rightWingShape, 0.003, sp.wingMat, m.cutRim, 0.0012);
    rightWing.rotation.x = -Math.PI / 2;
    rightWing.position.y = -0.0015;
    const rightAccent = makeDieCutMesh(rightAccentShape, 0.0015, sp.accentMat, m.cutRim, 0.0005);
    rightAccent.rotation.x = -Math.PI / 2;
    rightAccent.position.y = 0.0018;
    rightPivot.add(rightWing, rightAccent);

    const leftPivot = new THREE.Group();
    leftPivot.position.x = -0.003;
    const leftWing = makeDieCutMesh(leftWingShape, 0.003, sp.wingMat, m.cutRim, 0.0012);
    leftWing.rotation.x = -Math.PI / 2;
    leftWing.position.y = -0.0015;
    const leftAccent = makeDieCutMesh(leftAccentShape, 0.0015, sp.accentMat, m.cutRim, 0.0005);
    leftAccent.rotation.x = -Math.PI / 2;
    leftAccent.position.y = 0.0018;
    leftPivot.add(leftWing, leftAccent);

    bGroup.add(rightPivot, leftPivot);

    return {
      group: bGroup,
      rightPivot,
      leftPivot,
      ...sp
    };
  });

  group.userData.animate = (time) => {
    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const t = time * b.speed + b.phase;

      // Smooth figure-8 (lemniscate) flight path
      const x = b.centerX + Math.sin(t) * b.ampX;
      const z = b.centerZ + Math.sin(t * 2.0) * b.ampZ;
      const flapPhase = time * b.flapSpeed + b.phase;
      const flap = 0.30 + Math.sin(flapPhase) * 0.62;
      const y = b.baseY + Math.sin(t * 1.7 + 0.4) * b.ampY - Math.sin(flapPhase) * 0.010;

      // Tangent direction along figure-8 curve (local nose points toward -Z)
      const dx = Math.cos(t) * b.ampX * b.speed;
      const dz = Math.cos(t * 2.0) * 2.0 * b.ampZ * b.speed;
      const yaw = Math.atan2(-dx, -dz);

      b.group.position.set(x, y, z);
      b.group.rotation.order = 'YXZ';
      b.group.rotation.y = yaw;
      b.group.rotation.x = 0.14 + Math.cos(t * 1.7 + 0.4) * 0.08;
      b.group.rotation.z = -Math.sin(t) * 0.18;

      b.rightPivot.rotation.z = flap;
      b.leftPivot.rotation.z = -flap;
    }
  };

  // Initialize starting poses cleanly at t = 0
  group.userData.animate(0);

  return group;
}

// ============================================================================
// 4. CHAPTER-REACTIVE PAPER BREEZE PARTICLE SYSTEM (InstancedMesh, Halo-Free)
// ============================================================================
const CHAPTER_PALETTES = [
  ['#f6b8c4', '#fff9f0', '#cde8d5'], // Ch 0: Sakura pink, milk-ivory & celadon leaf
  ['#f5ca5c', '#ffe394', '#ffffff'], // Ch 1: Golden ginkgo fan-flakes & cream seeds
  ['#f29472', '#f5b87a', '#e89ca8'], // Ch 2: Rosy sunset coral & apricot maple flakes
  ['#ffffff', '#dff0fa', '#f5fbff']  // Ch 3: Snow-white & ice-azure paper snowflakes
];

function createOrigamiFlakeGeometry() {
  // Crisp folded 4-triangle origami petal/diamond flake (~0.08 world units)
  const positions = new Float32Array([
    0.0,    0.0,   -0.044, // 0: forward tip
    0.0,    0.0,    0.038, // 1: trailing tip
    0.0,    0.0,   -0.003, // 2: center crease mid
   -0.038,  0.011, -0.003, // 3: left folded wing
    0.038,  0.011, -0.003  // 4: right folded wing
  ]);

  const uvs = new Float32Array([
    0.5, 1.0,
    0.5, 0.0,
    0.5, 0.5,
    0.0, 0.5,
    1.0, 0.5
  ]);

  const indices = [
    0, 3, 2,
    2, 3, 1,
    0, 2, 4,
    2, 1, 4
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class PaperBreezeParticleSystem {
  constructor(scene, mats) {
    this.count = 88;
    this.currentChapter = 0;

    // Reusable math scratch objects (zero per-frame allocations)
    this._pos = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._quat = new THREE.Quaternion();
    this._scale = new THREE.Vector3();
    this._mat4 = new THREE.Matrix4();

    // Pre-parsed Three.js Color instances per chapter
    this._chapterColors = CHAPTER_PALETTES.map((hexList) =>
      hexList.map((hex) => new THREE.Color(hex))
    );

    const geo = createOrigamiFlakeGeometry();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mats?.ivoryCard?.map ?? null,
      bumpMap: mats?.ivoryCard?.bumpMap ?? null,
      bumpScale: 0.008,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.particles = [];
    for (let i = 0; i < this.count; i++) {
      const r1 = seeded(i * 17.3 + 1.1);
      const r2 = seeded(i * 23.9 + 2.7);
      const r3 = seeded(i * 31.1 + 4.3);
      const r4 = seeded(i * 41.7 + 5.9);
      const r5 = seeded(i * 53.3 + 7.1);

      const p = {
        x: -17 + r1 * 34,
        y: 0.3 + r2 * 8.2,
        z: -22 + r3 * 44,
        vx: (r4 - 0.5) * 0.55 + 0.16,
        vy: -0.24 - r5 * 0.34,
        vz: (r1 - 0.5) * 0.45,
        rx: r2 * Math.PI * 2,
        ry: r3 * Math.PI * 2,
        rz: r4 * Math.PI * 2,
        spinX: (r5 - 0.5) * 1.4,
        spinY: (r1 - 0.5) * 1.8,
        tumbleSpeedX: 1.4 + r2 * 1.6,
        tumbleSpeedZ: 1.2 + r3 * 1.5,
        phase: r4 * Math.PI * 2,
        scale: 0.80 + r5 * 0.42,
        colorSlot: (i * 7 + Math.floor(r2 * 3)) % 3
      };
      this.particles.push(p);

      this._euler.set(p.rx, p.ry, p.rz);
      this._quat.setFromEuler(this._euler);
      this._pos.set(p.x, p.y, p.z);
      this._scale.setScalar(p.scale);
      this._mat4.compose(this._pos, this._quat, this._scale);
      this.mesh.setMatrixAt(i, this._mat4);
    }

    this._applyChapterColors(0);
    this.mesh.instanceMatrix.needsUpdate = true;

    if (scene) {
      scene.add(this.mesh);
    }
  }

  _applyChapterColors(chapterIdx) {
    const palette = this._chapterColors[chapterIdx] || this._chapterColors[0];
    for (let i = 0; i < this.count; i++) {
      this.mesh.setColorAt(i, palette[this.particles[i].colorSlot]);
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt, time, anchorPos, chapterIdx = 0) {
    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const t = time || 0;
    const az = anchorPos?.z ?? 0;

    const normChapter = ((Math.floor(chapterIdx ?? 0) % 4) + 4) % 4;
    if (normChapter !== this.currentChapter) {
      this.currentChapter = normChapter;
      this._applyChapterColors(normChapter);
    }

    const xMin = -17;
    const xSpan = 34;
    const yMin = 0.3;
    const ySpan = 8.2; // [0.3, 8.5]
    const zMin = az - 22;
    const zSpan = 44;  // [az - 22, az + 22]

    // Gentle chapter-tuned breeze bias (e.g., snow falls slightly steadier in Ch 3)
    const fallFactor = normChapter === 3 ? 1.32 : 1.0;

    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];

      p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * 0.30) * safeDt;
      p.y += (p.vy * fallFactor + Math.sin(t * 1.25 + p.phase * 1.7) * 0.09) * safeDt;
      p.z += (p.vz + Math.cos(t * 0.78 + p.phase * 1.3) * 0.26) * safeDt;

      // Wrap cleanly within open book spread bounds even across instant chapter jumps
      p.x = xMin + ((((p.x - xMin) % xSpan) + xSpan) % xSpan);
      p.y = yMin + ((((p.y - yMin) % ySpan) + ySpan) % ySpan);
      p.z = zMin + ((((p.z - zMin) % zSpan) + zSpan) % zSpan);

      this._euler.set(
        p.rx + Math.sin(t * p.tumbleSpeedX + p.phase) * 0.85 + t * p.spinX,
        p.ry + t * p.spinY,
        p.rz + Math.cos(t * p.tumbleSpeedZ + p.phase * 1.3) * 0.85
      );
      this._quat.setFromEuler(this._euler);
      this._pos.set(p.x, p.y, p.z);
      this._scale.setScalar(p.scale);
      this._mat4.compose(this._pos, this._quat, this._scale);
      this.mesh.setMatrixAt(i, this._mat4);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.removeFromParent();
  }
}
