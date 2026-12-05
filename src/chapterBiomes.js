import * as THREE from 'three';
import { MINI_SCALE, poolGeo, addContactShadow } from './models.js';
import { registerSeasonalMaterial } from './seasons.js';

function hash(seed, k = 0) {
  const x = Math.sin(seed * 57.13 + k * 91.7 + 13.37) * 43758.5453;
  return x - Math.floor(x);
}

const BIOME_MAT_CACHE = new WeakMap();
function getBiomeMats(mats) {
  let pal = BIOME_MAT_CACHE.get(mats);
  if (pal) return pal;
  const mk = (hex, opts = {}) => mats.makeCard(hex, opts);
  pal = {
    bambooGreen: mk(0x6da862, { bumpScale: 0.016 }),
    bambooPale: mk(0xa8c98a, { bumpScale: 0.014 }),
    teaJade: mk(0x5d9458, { bumpScale: 0.016 }),
    teaOchre: mk(0xc99c52, { bumpScale: 0.016 }),
    mossCap: mk(0x7ab36c, { bumpScale: 0.016 }),
    boulderWarm: mk(0xb7b0a2, { bumpScale: 0.018 }),
    boulderSlate: mk(0x8e9da3, { bumpScale: 0.018 }),
    lavenderRow: mk(0x9b88cc, { bumpScale: 0.016, noSeason: true }),
    lavenderLight: mk(0xb6a5de, { bumpScale: 0.015, noSeason: true }),
    wheatGold: mk(0xe2b95b, { bumpScale: 0.016, noSeason: true }),
    wheatAmber: mk(0xd49d42, { bumpScale: 0.016, noSeason: true }),
    poppyCoral: mk(0xe06d58, { bumpScale: 0.015, noSeason: true }),
    cloverMeadow: mk(0x96bf7a, { bumpScale: 0.015 }),
    hayGold: mk(0xdcb464, { bumpScale: 0.020, noSeason: true }),
    hayCore: mk(0xb88c42, { bumpScale: 0.018, noSeason: true }),
    terracottaRoof: mk(0xc96b4b, { bumpScale: 0.018, noSeason: true }),
    sandstoneWall: mk(0xeadcc5, { bumpScale: 0.016, noSeason: true }),
    woolCream: mk(0xf5efe2, { bumpScale: 0.018, noSeason: true }),
    sheepDark: mk(0x3d2f28, { bumpScale: 0.016, noSeason: true }),
    whitewashWall: mk(0xf4efe4, { bumpScale: 0.014, noSeason: true }),
    jiangnanTile: mk(0x4b5f70, { bumpScale: 0.018, noSeason: true }),
    vermilionPillar: mk(0xb83b32, { bumpScale: 0.015, noSeason: true }),
    bluestoneSlab: mk(0x9aa8ae, { bumpScale: 0.018, noSeason: true }),
    awningDark: mk(0x3c3530, { bumpScale: 0.020, noSeason: true }),
    glacierIce: mk(0xc9e4f0, { roughness: 0.55, bumpScale: 0.010, noSeason: true }),
    glacierDeep: mk(0x7eb4cc, { roughness: 0.50, bumpScale: 0.012, noSeason: true }),
    alpineStone: mk(0x8899a6, { bumpScale: 0.018, noSeason: true }),
    snowBlanket: mk(0xf1f5f8, { roughness: 0.90, bumpScale: 0.014, noSeason: true }),
    flagBlue: mk(0x4f84b8, { doubleSide: true, noSeason: true }),
    flagRed: mk(0xc94a3e, { doubleSide: true, noSeason: true }),
    flagYellow: mk(0xe0b44c, { doubleSide: true, noSeason: true }),
    flagGreen: mk(0x5da06e, { doubleSide: true, noSeason: true })
  };
  BIOME_MAT_CACHE.set(mats, pal);
  return pal;
}

const CLIPPED_BIOME_CACHE = new WeakMap();
function getClippedMat(baseMat, clipPlanes) {
  if (!clipPlanes) return baseMat;
  let map = CLIPPED_BIOME_CACHE.get(clipPlanes);
  if (!map) {
    map = new Map();
    CLIPPED_BIOME_CACHE.set(clipPlanes, map);
  }
  if (map.has(baseMat)) return map.get(baseMat);
  const cm = baseMat.clone();
  cm.clippingPlanes = clipPlanes;
  cm.clipShadows = true;
  if (baseMat.userData?.seasonBase) {
    cm.color.copy(baseMat.userData.seasonBase);
    registerSeasonalMaterial(cm);
  }
  map.set(baseMat, cm);
  return cm;
}

let BIOME_PROTOS = null;
function getBiomeProtos() {
  if (BIOME_PROTOS) return BIOME_PROTOS;

  // Ground feature shapes
  const stripGeo = poolGeo(new THREE.BoxGeometry(1, 0.024, 1));
  const ridgeGeo = poolGeo(new THREE.CylinderGeometry(0.085, 0.115, 1, 5));
  ridgeGeo.rotateX(Math.PI / 2);

  const flagstoneGeo = poolGeo(new THREE.CylinderGeometry(0.52, 0.54, 0.024, 6));
  const petalDotGeo = poolGeo(new THREE.CircleGeometry(0.09, 5));
  petalDotGeo.rotateX(-Math.PI / 2);

  const snowDriftSh = new THREE.Shape();
  snowDriftSh.moveTo(-1.2, -0.7);
  snowDriftSh.lineTo(-0.3, -0.95);
  snowDriftSh.lineTo(0.85, -0.65);
  snowDriftSh.lineTo(1.25, 0.15);
  snowDriftSh.lineTo(0.45, 0.88);
  snowDriftSh.lineTo(-0.75, 0.72);
  snowDriftSh.closePath();
  const snowDriftGeo = poolGeo(new THREE.ExtrudeGeometry(snowDriftSh, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 3
  }));
  snowDriftGeo.rotateX(-Math.PI / 2);

  // Boulder & crystal geometries
  const boulderGeo = poolGeo(new THREE.DodecahedronGeometry(0.42, 0));
  const fernGeo = poolGeo(new THREE.ConeGeometry(0.12, 0.44, 4));
  const crystalGeo = poolGeo(new THREE.ConeGeometry(0.24, 1.35, 5));

  // Bamboo rack & wheel parts
  const poleGeo = poolGeo(new THREE.CylinderGeometry(0.032, 0.038, 1.0, 6));
  const trayGeo = poolGeo(new THREE.CylinderGeometry(0.36, 0.32, 0.05, 10));
  const wheelRimGeo = poolGeo(new THREE.TorusGeometry(0.88, 0.045, 6, 16));
  const bucketGeo = poolGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.26, 6));
  const troughGeo = poolGeo(new THREE.BoxGeometry(0.24, 0.14, 2.2));

  // Hay bale, sheep & fence parts
  const hayCylGeo = poolGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 10));
  const sheepBodyGeo = poolGeo(new THREE.DodecahedronGeometry(0.22, 0));
  const sheepHeadGeo = poolGeo(new THREE.BoxGeometry(0.13, 0.13, 0.18));
  const sheepLegGeo = poolGeo(new THREE.CylinderGeometry(0.025, 0.022, 0.18, 5));

  // Dovecote granary parts
  const octTowerGeo = poolGeo(new THREE.CylinderGeometry(0.92, 1.04, 2.65, 8));
  const octRoofGeo = poolGeo(new THREE.ConeGeometry(1.22, 1.18, 8));
  const dormerGeo = poolGeo(new THREE.BoxGeometry(0.32, 0.36, 0.30));
  const doveWingGeo = poolGeo(new THREE.ConeGeometry(0.11, 0.22, 3));

  // Jiangnan house & covered bridge parts
  const boxUnitGeo = poolGeo(new THREE.BoxGeometry(1, 1, 1));
  const moonWinGeo = poolGeo(new THREE.RingGeometry(0.16, 0.23, 16));
  const bargeAwningGeo = poolGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.72, 8, 1, false, 0, Math.PI));
  bargeAwningGeo.rotateZ(Math.PI / 2);
  bargeAwningGeo.rotateY(Math.PI / 2);

  // Alpine arch, bell sanctum & swan boat parts
  const archPillarGeo = poolGeo(new THREE.CylinderGeometry(0.16, 0.21, 2.35, 6));
  const archTorusGeo = poolGeo(new THREE.TorusGeometry(1.18, 0.14, 6, 14, Math.PI));
  const crescentGeo = poolGeo(new THREE.TorusGeometry(0.28, 0.04, 6, 12, Math.PI * 1.45));
  const bellGeo = poolGeo(new THREE.ConeGeometry(0.34, 0.56, 8, 1, true));
  const flagTriGeo = poolGeo(new THREE.ConeGeometry(0.08, 0.18, 3));

  BIOME_PROTOS = {
    stripGeo, ridgeGeo, flagstoneGeo, petalDotGeo, snowDriftGeo,
    boulderGeo, fernGeo, crystalGeo,
    poleGeo, trayGeo, wheelRimGeo, bucketGeo, troughGeo,
    hayCylGeo, sheepBodyGeo, sheepHeadGeo, sheepLegGeo,
    octTowerGeo, octRoofGeo, dormerGeo, doveWingGeo,
    boxUnitGeo, moonWinGeo, bargeAwningGeo,
    archPillarGeo, archTorusGeo, crescentGeo, bellGeo, flagTriGeo
  };
  return BIOME_PROTOS;
}

// ============================================================================
// 1. CHAPTER-DISTINCT GROUND CARPETS & FIELD PATCHES
// ============================================================================
export function createChapterGroundFeature(mats, chapterIdx, seed = 0, clipPlanes = null) {
  const group = new THREE.Group();
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();
  const rim = getClippedMat(mats.cutEdgeRim, clipPlanes);

  if (chapterIdx === 0) {
    // Chapter I: Clover-moss pebble terrace with wildflower dots
    const count = 3 + Math.floor(hash(seed, 1) * 3);
    const cloverMat = getClippedMat(pal.cloverMeadow, clipPlanes);
    const stoneMat = getClippedMat(pal.boulderWarm, clipPlanes);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + seed;
      const dist = 0.55 + hash(seed, i + 2) * 1.15;
      const pad = new THREE.Mesh(P.flagstoneGeo, i % 2 === 0 ? cloverMat : stoneMat);
      const sc = 0.75 + hash(seed, i + 9) * 0.95;
      pad.scale.set(sc * 1.25, 1, sc * 0.92);
      pad.position.set(Math.cos(a) * dist, 0.012 + (i % 2) * 0.005, Math.sin(a) * dist);
      pad.rotation.y = hash(seed, i + 20) * Math.PI;
      pad.receiveShadow = true;
      group.add(pad);
    }
    return group;
  }

  if (chapterIdx === 1) {
    // Chapter II: 西南成都平原 — 天府油菜花海与翠绿稻田茶畦 (Rapeseed Gold & Emerald Rice/Tea Rows)
    const scheme = Math.floor(hash(seed, 3) * 3);
    const baseMat = getClippedMat(mats.ivoryCard, clipPlanes);
    const rowPrimary = scheme === 0
      ? getClippedMat(pal.teaJade, clipPlanes)
      : scheme === 1
        ? getClippedMat(pal.wheatGold, clipPlanes)
        : getClippedMat(pal.bambooGreen, clipPlanes);
    const rowSecondary = scheme === 0
      ? getClippedMat(pal.bambooPale, clipPlanes)
      : scheme === 1
        ? getClippedMat(pal.wheatAmber, clipPlanes)
        : getClippedMat(pal.wheatGold, clipPlanes);
    const soilMat = getClippedMat(pal.cloverMeadow, clipPlanes);

    const rows = 6 + Math.floor(hash(seed, 4) * 3);
    const len = 2.5 + hash(seed, 5) * 0.8;
    const pitch = 0.28;
    const totalW = rows * pitch + 0.28;

    const border = new THREE.Mesh(P.stripGeo, baseMat);
    border.scale.set(totalW + 0.18, 0.45, len + 0.18);
    border.position.y = 0.006;
    border.receiveShadow = true;
    group.add(border);

    const bed = new THREE.Mesh(P.stripGeo, soilMat);
    bed.scale.set(totalW, 0.55, len);
    bed.position.y = 0.015;
    bed.receiveShadow = true;
    group.add(bed);

    for (let r = 0; r < rows; r++) {
      const rx = (r - (rows - 1) * 0.5) * pitch;
      const rowLen = len * (0.88 + (r % 2) * 0.06);
      const ridge = new THREE.Mesh(P.ridgeGeo, r % 2 === 0 ? rowPrimary : rowSecondary);
      // ridgeGeo cylinder axis is Z, so scale(widthX, heightY, lengthZ)!
      ridge.scale.set(0.95, 0.58, rowLen);
      ridge.position.set(rx, 0.032, 0);
      ridge.castShadow = true;
      ridge.receiveShadow = true;
      group.add(ridge);
    }
    return group;
  }

  if (chapterIdx === 2) {
    // Chapter III: 西北七彩丹霞 — 层状赤砂岩板与胡杨落叶石砾 (polygonOffset prevents any slope z-fighting!)
    const mkPoly = (mat) => {
      const m = getClippedMat(mat, clipPlanes);
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -4;
      return m;
    };
    const slabMat = mkPoly(pal.terracottaRoof);
    const sandMat = mkPoly(pal.sandstoneWall);
    const ochreMat = mkPoly(pal.teaOchre);
    const leafMat = mkPoly(pal.wheatGold);
    const count = 4 + Math.floor(hash(seed, 6) * 3);
    for (let i = 0; i < count; i++) {
      const ox = (hash(seed, i * 3 + 1) - 0.5) * 2.2;
      const oz = (hash(seed, i * 3 + 2) - 0.5) * 1.9;
      const matPick = i % 3 === 0 ? slabMat : (i % 3 === 1 ? sandMat : ochreMat);
      const slab = new THREE.Mesh(P.stripGeo, matPick);
      slab.scale.set(0.76 + hash(seed, i + 11) * 0.52, 1.15, 0.64 + hash(seed, i + 17) * 0.44);
      slab.position.set(ox, 0.022 + (i % 2) * 0.006, oz);
      slab.rotation.y = (hash(seed, i + 23) - 0.5) * 0.16;
      slab.receiveShadow = true;
      group.add(slab);
    }
    for (let p = 0; p < 7; p++) {
      const dot = new THREE.Mesh(P.petalDotGeo, leafMat);
      const sc = 0.65 + hash(seed, p + 30) * 0.9;
      dot.scale.setScalar(sc);
      dot.position.set(
        (hash(seed, p * 2 + 31) - 0.5) * 2.4,
        0.042,
        (hash(seed, p * 2 + 32) - 0.5) * 2.1
      );
      dot.rotation.z = hash(seed, p + 40) * Math.PI;
      group.add(dot);
    }
    return group;
  }

  // Chapter IV: Faceted Snow-Drift Paper Blanket & Pale Glacier Inlay!
  const snowMat = getClippedMat(pal.snowBlanket, clipPlanes);
  const iceMat = getClippedMat(pal.glacierIce, clipPlanes);
  const driftA = new THREE.Mesh(P.snowDriftGeo, [snowMat, rim]);
  const sA = 1.15 + hash(seed, 7) * 0.75;
  driftA.scale.set(sA, 1, sA * 0.86);
  driftA.position.y = 0.012;
  driftA.rotation.y = hash(seed, 8) * Math.PI * 2;
  driftA.receiveShadow = true;
  group.add(driftA);

  const driftB = new THREE.Mesh(P.snowDriftGeo, [iceMat, rim]);
  driftB.scale.set(sA * 0.62, 0.85, sA * 0.54);
  driftB.position.set(0.55, 0.026, -0.35);
  driftB.rotation.y = -driftA.rotation.y + 0.9;
  driftB.receiveShadow = true;
  group.add(driftB);

  return group;
}

// ============================================================================
// 2. CHAPTER I EXCLUSIVES: BAMBOO WATERWHEEL MILL, TEA RACKS & MOSS BOULDERS
// ============================================================================
export function createBambooWaterwheelMill(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.08);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.9, 1.5, 0.015, 0.45);

  const buildWheel = (radiusScale) => {
    const wg = new THREE.Group();
    const rimA = new THREE.Mesh(P.wheelRimGeo, pal.bambooGreen);
    rimA.position.z = -0.11;
    rimA.castShadow = true;
    const rimB = new THREE.Mesh(P.wheelRimGeo, pal.bambooGreen);
    rimB.position.z = 0.11;
    rimB.castShadow = true;
    wg.add(rimA, rimB);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(P.poleGeo, mats.kraftMid);
      spoke.scale.set(0.55, 1.76, 0.55);
      spoke.rotation.z = a;
      wg.add(spoke);

      const bucket = new THREE.Mesh(P.bucketGeo, pal.bambooPale);
      bucket.position.set(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0);
      bucket.rotation.x = Math.PI / 2;
      bucket.rotation.z = a + 0.35;
      bucket.castShadow = true;
      wg.add(bucket);
    }
    wg.scale.setScalar(radiusScale);
    return wg;
  };

  // A-frame bamboo supports
  [-0.28, 0.28].forEach((zOff) => {
    [-0.38, 0.38].forEach((lean, idx) => {
      const post = new THREE.Mesh(P.poleGeo, mats.kraftDark);
      post.scale.set(1.1, 1.55, 1.1);
      post.position.set(idx === 0 ? -0.26 : 0.26, 0.72, zOff);
      post.rotation.z = idx === 0 ? -0.28 : 0.28;
      post.castShadow = true;
      group.add(post);
    });
  });

  const bigWheel = buildWheel(1.05);
  bigWheel.position.set(0, 1.12, 0);
  const smallWheel = buildWheel(0.72);
  smallWheel.position.set(-1.12, 0.82, 0.28);
  group.add(bigWheel, smallWheel);

  // Elevated bamboo water sluice trough
  const trough = new THREE.Mesh(P.troughGeo, mats.kraftLight);
  trough.position.set(-0.68, 1.48, -0.35);
  trough.rotation.y = Math.PI * 0.42;
  trough.rotation.x = 0.08;
  trough.castShadow = true;
  group.add(trough);

  // Tea baskets beside the sluice
  for (let b = 0; b < 2; b++) {
    const basket = new THREE.Mesh(P.trayGeo, pal.teaJade);
    basket.scale.set(0.72, 2.2, 0.72);
    basket.position.set(0.85 + b * 0.45, 0.08, 0.55 - b * 0.32);
    basket.castShadow = true;
    group.add(basket);
  }

  outer.userData.animate = (time) => {
    bigWheel.rotation.z = -time * 0.95 + seed;
    smallWheel.rotation.z = time * 1.45 + seed;
  };
  return outer;
}

export function createTeaDryingRack(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.15, 0.85, 0.014, 0.42);

  [-0.68, 0.68].forEach((x) => {
    const legA = new THREE.Mesh(P.poleGeo, mats.kraftDark);
    legA.scale.set(0.9, 1.32, 0.9);
    legA.position.set(x, 0.58, -0.24);
    legA.rotation.x = 0.32;
    legA.castShadow = true;
    const legB = new THREE.Mesh(P.poleGeo, mats.kraftDark);
    legB.scale.set(0.9, 1.32, 0.9);
    legB.position.set(x, 0.58, 0.24);
    legB.rotation.x = -0.32;
    legB.castShadow = true;
    group.add(legA, legB);
  });

  const railUpper = new THREE.Mesh(P.poleGeo, pal.bambooGreen);
  railUpper.scale.set(0.85, 1.65, 0.85);
  railUpper.rotation.z = Math.PI / 2;
  railUpper.position.set(0, 0.92, -0.06);
  const railLower = new THREE.Mesh(P.poleGeo, pal.bambooGreen);
  railLower.scale.set(0.85, 1.65, 0.85);
  railLower.rotation.z = Math.PI / 2;
  railLower.position.set(0, 0.52, 0.14);
  group.add(railUpper, railLower);

  const trayPositions = [
    { x: -0.36, y: 0.96, z: -0.04, mat: pal.teaJade },
    { x: 0.36, y: 0.96, z: -0.04, mat: pal.teaOchre },
    { x: -0.34, y: 0.56, z: 0.16, mat: pal.teaOchre },
    { x: 0.36, y: 0.56, z: 0.16, mat: pal.teaJade }
  ];
  trayPositions.forEach((tp, idx) => {
    const rim = new THREE.Mesh(P.trayGeo, mats.kraftLight);
    rim.position.set(tp.x, tp.y, tp.z);
    rim.rotation.x = 0.36;
    rim.castShadow = true;
    const leaves = new THREE.Mesh(P.trayGeo, tp.mat);
    leaves.scale.set(0.84, 0.65, 0.84);
    leaves.position.set(tp.x, tp.y + 0.02, tp.z + 0.01);
    leaves.rotation.x = 0.36;
    group.add(rim, leaves);
    if (idx === 0 && hash(seed, 2) > 0.4) {
      leaves.material = pal.bambooPale;
    }
  });

  return outer;
}

export function createMossyBoulderCluster(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.0, 0.9, 0.012, 0.38);

  const count = 2 + Math.floor(hash(seed, 1) * 2);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + seed;
    const dist = i === 0 ? 0 : 0.44 + hash(seed, i + 3) * 0.25;
    const sc = i === 0 ? 1.12 : 0.62 + hash(seed, i + 7) * 0.36;
    const rock = new THREE.Mesh(P.boulderGeo, i % 2 === 0 ? pal.boulderWarm : pal.boulderSlate);
    rock.scale.set(sc * 1.18, sc * 0.72, sc);
    rock.position.set(Math.cos(a) * dist, 0.20 * sc, Math.sin(a) * dist);
    rock.rotation.set(hash(seed, i) * 0.4, a, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    const moss = new THREE.Mesh(P.boulderGeo, pal.mossCap);
    moss.scale.set(sc * 0.95, sc * 0.28, sc * 0.82);
    moss.position.set(rock.position.x, rock.position.y + 0.20 * sc, rock.position.z);
    group.add(moss);
  }

  for (let f = 0; f < 3; f++) {
    const fern = new THREE.Mesh(P.fernGeo, mats.pineMoss);
    const fa = f * 2.1 + seed;
    fern.position.set(Math.cos(fa) * 0.52, 0.22, Math.sin(fa) * 0.52);
    fern.rotation.z = Math.cos(fa) * -0.45;
    fern.rotation.x = Math.sin(fa) * 0.45;
    fern.castShadow = true;
    group.add(fern);
  }
  return outer;
}

// ============================================================================
// 3. CHAPTER II EXCLUSIVES: DOVECOTE GRANARY, HAY BALES & ORIGAMI SHEEP FLOCK
// ============================================================================
export function createDovecoteGranaryTower(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.04);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.75, 1.75, 0.016, 0.48);

  const plinth = new THREE.Mesh(P.octTowerGeo, mats.ivoryCard);
  plinth.scale.set(1.16, 0.10, 1.16);
  plinth.position.y = 0.13;
  plinth.receiveShadow = true;
  group.add(plinth);

  const tower = new THREE.Mesh(P.octTowerGeo, pal.sandstoneWall);
  tower.position.y = 1.56;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  const cornice = new THREE.Mesh(P.octTowerGeo, mats.ivoryCard);
  cornice.scale.set(1.06, 0.06, 1.06);
  cornice.position.y = 2.88;
  group.add(cornice);

  const roof = new THREE.Mesh(P.octRoofGeo, pal.terracottaRoof);
  roof.position.y = 3.48;
  roof.castShadow = true;
  group.add(roof);

  // 4 Dormer dovecote alcoves around upper rim
  for (let d = 0; d < 4; d++) {
    const a = (d / 4) * Math.PI * 2 + Math.PI * 0.25;
    const dormer = new THREE.Mesh(P.dormerGeo, mats.ivoryCard);
    dormer.position.set(Math.cos(a) * 0.90, 2.52, Math.sin(a) * 0.90);
    dormer.rotation.y = -a + Math.PI * 0.5;
    dormer.castShadow = true;
    group.add(dormer);
  }

  // Warm timber arched granary door + golden hay bales beside base
  const door = new THREE.Mesh(P.dormerGeo, mats.kraftDark);
  door.scale.set(1.35, 1.85, 0.45);
  door.position.set(0, 0.58, 1.0);
  group.add(door);

  const bale = new THREE.Mesh(P.hayCylGeo, pal.hayGold);
  bale.rotation.z = Math.PI / 2;
  bale.position.set(1.18, 0.32, 0.55);
  bale.castShadow = true;
  group.add(bale);

  // Circling folded white origami doves around the roof spire!
  const doveOrbit = new THREE.Group();
  doveOrbit.position.y = 3.72;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const dove = new THREE.Group();
    dove.position.set(Math.cos(a) * 1.38, (i % 2) * 0.22, Math.sin(a) * 1.38);
    dove.rotation.y = -a;
    const wL = new THREE.Mesh(P.doveWingGeo, mats.snowCap);
    wL.rotation.z = 0.65;
    wL.position.x = -0.08;
    const wR = new THREE.Mesh(P.doveWingGeo, mats.snowCap);
    wR.rotation.z = -0.65;
    wR.position.x = 0.08;
    dove.add(wL, wR);
    dove.userData = { wL, wR, phase: i * 2.1 };
    doveOrbit.add(dove);
  }
  group.add(doveOrbit);

  outer.userData.animate = (time) => {
    doveOrbit.rotation.y = time * 0.85 + seed;
    doveOrbit.children.forEach((dv) => {
      const flap = Math.sin(time * 7.5 + dv.userData.phase) * 0.42;
      dv.userData.wL.rotation.z = 0.55 + flap;
      dv.userData.wR.rotation.z = -0.55 - flap;
    });
  };
  return outer;
}

export function createHayBaleCluster(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.15, 0.95, 0.012, 0.40);

  // Lying hay roll
  const baleA = new THREE.Mesh(P.hayCylGeo, [pal.hayGold, pal.hayCore, pal.hayCore]);
  baleA.rotation.z = Math.PI / 2;
  baleA.rotation.y = 0.25;
  baleA.position.set(-0.28, 0.32, 0);
  baleA.castShadow = true;
  baleA.receiveShadow = true;
  group.add(baleA);

  // Upright hay roll
  const baleB = new THREE.Mesh(P.hayCylGeo, [pal.hayGold, pal.hayCore, pal.hayCore]);
  baleB.scale.setScalar(0.88);
  baleB.position.set(0.42, 0.24, 0.26);
  baleB.castShadow = true;
  group.add(baleB);

  // Split-rail rustic timber fence behind bales
  for (let p = -1; p <= 1; p += 2) {
    const post = new THREE.Mesh(P.poleGeo, mats.kraftDark);
    post.scale.set(1.1, 0.72, 1.1);
    post.position.set(p * 0.72, 0.36, -0.45);
    post.castShadow = true;
    group.add(post);
  }
  [0.24, 0.52].forEach((ry) => {
    const rail = new THREE.Mesh(P.poleGeo, mats.kraftMid);
    rail.scale.set(0.75, 1.68, 0.75);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, ry, -0.45);
    rail.castShadow = true;
    group.add(rail);
  });

  if (hash(seed, 5) > 0.35) {
    const baleC = new THREE.Mesh(P.hayCylGeo, [pal.hayGold, pal.hayCore, pal.hayCore]);
    baleC.scale.setScalar(0.76);
    baleC.rotation.z = Math.PI / 2;
    baleC.rotation.y = -0.5;
    baleC.position.set(0.08, 0.76, 0.08);
    baleC.castShadow = true;
    group.add(baleC);
  }

  return outer;
}

export function createOrigamiSheepFlock(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  const count = 3 + Math.floor(hash(seed, 1) * 2);
  const heads = [];

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + seed * 1.7;
    const dist = 0.42 + hash(seed, i + 4) * 0.78;
    const sc = i === count - 1 ? 0.72 : (0.92 + hash(seed, i + 8) * 0.22); // Cute lamb!
    const sheep = new THREE.Group();
    sheep.scale.setScalar(sc);
    sheep.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    sheep.rotation.y = hash(seed, i + 12) * Math.PI * 2;

    addContactShadow(sheep, mats, 0.34, 0.34, 0.012, 0.36);

    const wool = new THREE.Mesh(P.sheepBodyGeo, pal.woolCream);
    wool.scale.set(1.0, 0.88, 1.28);
    wool.position.y = 0.28;
    wool.castShadow = true;
    sheep.add(wool);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.32, 0.24);
    const head = new THREE.Mesh(P.sheepHeadGeo, pal.sheepDark);
    head.position.z = 0.06;
    head.castShadow = true;
    headPivot.add(head);
    sheep.add(headPivot);
    heads.push({ pivot: headPivot, phase: i * 1.9 + seed });

    [[-0.09, -0.11], [0.09, -0.11], [-0.09, 0.11], [0.09, 0.11]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(P.sheepLegGeo, pal.sheepDark);
      leg.position.set(lx, 0.09, lz);
      sheep.add(leg);
    });

    group.add(sheep);
  }

  outer.userData.animate = (time) => {
    heads.forEach((h) => {
      const graze = Math.sin(time * 1.8 + h.phase);
      h.pivot.rotation.x = graze > 0.15 ? 0.52 : 0.08 + graze * 0.12;
    });
  };
  return outer;
}

// ============================================================================
// 4. CHAPTER III EXCLUSIVES: JIANGNAN HORSE-HEAD HOUSE & COVERED GALLERY BRIDGE
// ============================================================================
export function createJiangnanWatersideHouse(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 0.96);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.95, 1.65, 0.016, 0.48);

  // Stone foundation plinth
  const base = new THREE.Mesh(P.boxUnitGeo, pal.bluestoneSlab);
  base.scale.set(2.9, 0.24, 2.2);
  base.position.y = 0.12;
  base.receiveShadow = true;
  group.add(base);

  // Main whitewashed hall
  const hall = new THREE.Mesh(P.boxUnitGeo, pal.whitewashWall);
  hall.scale.set(2.55, 1.72, 1.85);
  hall.position.y = 1.08;
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  // Warm glowing vellum lattice windows + moon window
  const winFront = new THREE.Mesh(P.boxUnitGeo, mats.glowingVellum);
  winFront.scale.set(0.76, 0.62, 0.06);
  winFront.position.set(-0.42, 1.08, 0.93);
  group.add(winFront);

  const moonFrame = new THREE.Mesh(P.moonWinGeo, pal.jiangnanTile);
  moonFrame.position.set(0.62, 1.14, 0.94);
  group.add(moonFrame);

  // Pitched dark-slate Jiangnan tiled roof
  [-1, 1].forEach((zSide) => {
    const slope = new THREE.Mesh(P.boxUnitGeo, pal.jiangnanTile);
    slope.scale.set(2.68, 0.09, 1.24);
    slope.position.set(0, 2.16, zSide * 0.52);
    slope.rotation.x = zSide * 0.44;
    slope.castShadow = true;
    group.add(slope);
  });

  // Iconic Stepped Horse-Head Gable Walls (马头墙) on both X ends!
  [-1.30, 1.30].forEach((gx) => {
    const steps = [
      { y: 1.95, zSpan: 1.95, h: 0.48 },
      { y: 2.28, zSpan: 1.28, h: 0.42 },
      { y: 2.56, zSpan: 0.64, h: 0.34 }
    ];
    steps.forEach((st) => {
      const wallStep = new THREE.Mesh(P.boxUnitGeo, pal.whitewashWall);
      wallStep.scale.set(0.11, st.h, st.zSpan);
      wallStep.position.set(gx, st.y, 0);
      wallStep.castShadow = true;
      const cap = new THREE.Mesh(P.boxUnitGeo, pal.jiangnanTile);
      cap.scale.set(0.16, 0.06, st.zSpan + 0.12);
      cap.position.set(gx, st.y + st.h * 0.5 + 0.03, 0);
      group.add(wallStep, cap);
    });
  });

  // Cantilevered waterfront timber tea deck & vermilion lanterns
  const deck = new THREE.Mesh(P.boxUnitGeo, mats.kraftMid);
  deck.scale.set(1.55, 0.08, 0.78);
  deck.position.set(0.35, 0.28, 1.28);
  deck.castShadow = true;
  group.add(deck);

  [-0.35, 1.05].forEach((lx, idx) => {
    const lantern = new THREE.Mesh(P.dormerGeo, pal.vermilionPillar);
    lantern.scale.set(0.45, 0.58, 0.45);
    lantern.position.set(lx, 1.62, 1.08);
    if (idx === 1 && hash(seed, 3) > 0.5) lantern.position.x -= 0.15;
    group.add(lantern);
  });

  return outer;
}

export function createCoveredCorridorBridge(mats, span = 4.8, width = 1.44) {
  const outer = new THREE.Group();
  const P = getBiomeProtos();
  const pal = getBiomeMats(mats);

  // Built in world-scale along local Z (rotated Math.PI/2 by addPopup just like createArchedBridge!)
  const segs = 14;
  for (let i = 0; i < segs; i++) {
    const u0 = (i / segs) * 2 - 1;
    const u1 = ((i + 1) / segs) * 2 - 1;
    const um = (u0 + u1) * 0.5;
    const z0 = u0 * span * 0.5;
    const z1 = u1 * span * 0.5;
    const y0 = (1 - u0 * u0) * 0.78;
    const y1 = (1 - u1 * u1) * 0.78;
    const dz = z1 - z0;
    const dy = y1 - y0;
    const segLen = Math.hypot(dz, dy);

    const plank = new THREE.Mesh(P.boxUnitGeo, pal.bluestoneSlab);
    plank.scale.set(width, 0.08, segLen + 0.03);
    plank.position.set(0, (y0 + y1) * 0.5 + 0.04, um * span * 0.5);
    plank.rotation.x = -Math.atan2(dy, dz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    outer.add(plank);
  }

  // Covered Timber Gallery Pavilion atop the bridge crown!
  const galLen = span * 0.56;
  const crownY = 0.82;
  const pillarZ = [-galLen * 0.46, 0, galLen * 0.46];
  pillarZ.forEach((pz) => {
    const archDrop = (pz / (span * 0.5)) ** 2 * 0.78;
    const baseY = crownY - archDrop;
    const colH = 1.08 + archDrop * 0.65;
    [-width * 0.42, width * 0.42].forEach((px) => {
      const col = new THREE.Mesh(P.poleGeo, pal.vermilionPillar);
      col.scale.set(1.5, colH, 1.5);
      col.position.set(px, baseY + colH * 0.5, pz);
      col.castShadow = true;
      outer.add(col);
    });
  });

  // Tiled gallery roof + ivory paper-core fascia + raised central kiosk gable
  [-1, 1].forEach((xSide) => {
    const eave = new THREE.Mesh(P.boxUnitGeo, [
      mats.ivoryCard, mats.ivoryCard, pal.jiangnanTile, mats.ivoryCard, mats.ivoryCard, mats.ivoryCard
    ]);
    eave.scale.set(width * 0.68, 0.065, galLen + 0.36);
    eave.position.set(xSide * width * 0.28, crownY + 1.18, 0);
    eave.rotation.z = -xSide * 0.36;
    eave.castShadow = true;
    outer.add(eave);

    const rail = new THREE.Mesh(P.boxUnitGeo, pal.vermilionPillar);
    rail.scale.set(0.05, 0.24, galLen);
    rail.position.set(xSide * width * 0.43, crownY + 0.14, 0);
    outer.add(rail);
  });

  const kioskCollar = new THREE.Mesh(P.boxUnitGeo, mats.ivoryCard);
  kioskCollar.scale.set(width * 0.88, 0.08, width * 0.88);
  kioskCollar.position.set(0, crownY + 1.32, 0);
  outer.add(kioskCollar);

  const kioskRoof = new THREE.Mesh(P.octRoofGeo, pal.jiangnanTile);
  kioskRoof.scale.set(width * 0.64, 0.46, width * 0.64);
  kioskRoof.rotation.y = Math.PI * 0.25;
  kioskRoof.position.set(0, crownY + 1.56, 0);
  kioskRoof.castShadow = true;
  outer.add(kioskRoof);

  const finial = new THREE.Mesh(P.boulderGeo, mats.goldFoil);
  finial.scale.setScalar(0.22);
  finial.position.set(0, crownY + 1.84, 0);
  outer.add(finial);

  return outer;
}

// ============================================================================
// 5. CHAPTER IV EXCLUSIVES: CELESTIAL BELL SANCTUM, STAR ARCH & ICE CAIRNS
// ============================================================================
export function createCelestialBellSanctum(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.06);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.9, 1.9, 0.016, 0.48);

  // Two-tier octagonal snow-and-slate podium
  const step1 = new THREE.Mesh(P.octTowerGeo, pal.alpineStone);
  step1.scale.set(1.48, 0.09, 1.48);
  step1.position.y = 0.12;
  step1.receiveShadow = true;
  const step2 = new THREE.Mesh(P.octTowerGeo, mats.ivoryCard);
  step2.scale.set(1.22, 0.08, 1.22);
  step2.position.y = 0.32;
  step2.receiveShadow = true;
  group.add(step1, step2);

  // 6 Slender Ivory Gothic-Celestial Pillars
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(P.archPillarGeo, mats.ivoryCard);
    col.scale.set(0.75, 0.92, 0.75);
    col.position.set(Math.cos(a) * 0.98, 1.48, Math.sin(a) * 0.98);
    col.castShadow = true;
    group.add(col);

    // Surrounding translucent glacier crystal buttress
    if (i % 2 === 0) {
      const crys = new THREE.Mesh(P.crystalGeo, pal.glacierIce);
      crys.scale.set(0.85, 0.78, 0.85);
      crys.position.set(Math.cos(a) * 1.38, 0.55, Math.sin(a) * 1.38);
      crys.rotation.z = Math.cos(a) * -0.18;
      crys.rotation.x = Math.sin(a) * 0.18;
      crys.castShadow = true;
      group.add(crys);
    }
  }

  // Snow-capped spire dome
  const dome = new THREE.Mesh(P.octRoofGeo, pal.glacierDeep);
  dome.scale.set(1.12, 1.25, 1.12);
  dome.position.y = 3.22;
  dome.castShadow = true;
  const snowCrown = new THREE.Mesh(P.octRoofGeo, mats.snowCap);
  snowCrown.scale.set(0.78, 0.92, 0.78);
  snowCrown.position.y = 3.55;
  group.add(dome, snowCrown);

  // Swaying Golden Origami Star-Bell & Orbiting Brass Ring
  const bellPivot = new THREE.Group();
  bellPivot.position.y = 2.45;
  const bell = new THREE.Mesh(P.bellGeo, mats.goldFoil);
  bell.position.y = -0.35;
  bell.castShadow = true;
  bellPivot.add(bell);
  group.add(bellPivot);

  const haloRing = new THREE.Mesh(P.wheelRimGeo, mats.goldFoil);
  haloRing.scale.setScalar(0.88);
  haloRing.position.y = 2.05;
  group.add(haloRing);

  outer.userData.animate = (time) => {
    bellPivot.rotation.z = Math.sin(time * 1.7 + seed) * 0.14;
    haloRing.rotation.y = time * 0.9;
    haloRing.rotation.x = Math.PI * 0.38 + Math.sin(time * 1.1) * 0.12;
  };
  return outer;
}

export function createStarlightArchGate(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.05);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  [-1.18, 1.18].forEach((px) => {
    addContactShadow(group, mats, 0.45, 0.45, 0.014, 0.42);
    const col = new THREE.Mesh(P.archPillarGeo, mats.ivoryCard);
    col.position.set(px, 1.18, 0);
    col.castShadow = true;
    const plinth = new THREE.Mesh(P.boxUnitGeo, pal.alpineStone);
    plinth.scale.set(0.55, 0.28, 0.55);
    plinth.position.set(px, 0.14, 0);
    plinth.castShadow = true;
    group.add(col, plinth);
  });

  const arch = new THREE.Mesh(P.archTorusGeo, pal.glacierDeep);
  arch.position.y = 2.28;
  arch.castShadow = true;
  group.add(arch);

  const snowArch = new THREE.Mesh(P.archTorusGeo, mats.snowCap);
  snowArch.scale.set(1.02, 1.02, 0.65);
  snowArch.position.set(0, 2.35, 0);
  group.add(snowArch);

  const crescent = new THREE.Mesh(P.crescentGeo, mats.goldFoil);
  crescent.position.y = 3.78;
  crescent.rotation.z = Math.PI * 0.25;
  group.add(crescent);

  outer.userData.animate = (time) => {
    crescent.rotation.y = time * 1.2 + seed;
  };
  return outer;
}

export function createAlpineCairnAndFlags(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  addContactShadow(group, mats, 1.1, 0.9, 0.012, 0.40);

  // Stacked Mani prayer stone cairn
  for (let s = 0; s < 4; s++) {
    const sc = 1.0 - s * 0.20;
    const stone = new THREE.Mesh(P.boulderGeo, s % 2 === 0 ? pal.alpineStone : mats.ivoryCard);
    stone.scale.set(sc * 0.95, sc * 0.42, sc * 0.85);
    stone.position.set(-0.42, 0.14 + s * 0.21, 0);
    stone.rotation.y = s * 0.8 + seed;
    stone.castShadow = true;
    group.add(stone);
  }

  // Faceted Glacier Ice Crystals
  for (let c = 0; c < 3; c++) {
    const crys = new THREE.Mesh(P.crystalGeo, c === 0 ? pal.glacierDeep : pal.glacierIce);
    const h = 0.65 + (2 - c) * 0.28;
    crys.scale.set(0.68, h, 0.68);
    crys.position.set(0.45 + (c - 1) * 0.24, h * 0.55, (c % 2) * 0.22);
    crys.rotation.z = (c - 1) * -0.22;
    crys.castShadow = true;
    group.add(crys);
  }

  // Timber pole & prayer flag cord between cairn & pole
  const mast = new THREE.Mesh(P.poleGeo, mats.kraftDark);
  mast.scale.set(0.85, 1.85, 0.85);
  mast.position.set(0.65, 0.92, -0.28);
  mast.castShadow = true;
  group.add(mast);

  const flagMats = [pal.flagBlue, mats.ivoryCard, pal.flagRed, pal.flagGreen, pal.flagYellow];
  for (let f = 0; f < 5; f++) {
    const u = (f + 0.5) / 5;
    const flag = new THREE.Mesh(P.flagTriGeo, flagMats[f]);
    flag.rotation.x = Math.PI;
    flag.position.set(
      THREE.MathUtils.lerp(-0.42, 0.65, u),
      THREE.MathUtils.lerp(0.95, 1.68, u) - Math.sin(u * Math.PI) * 0.16,
      THREE.MathUtils.lerp(0, -0.28, u)
    );
    group.add(flag);
  }

  return outer;
}

// ============================================================================
// 6. CHAPTER-DISTINCT RIVER VESSELS (Bamboo Raft / Flower Punt / Canal Barge / Ice Swan)
// ============================================================================
export function createChapterRiverCraft(mats, chapterIdx, seed = 0) {
  const craft = new THREE.Group();
  const pal = getBiomeMats(mats);
  const P = getBiomeProtos();

  if (chapterIdx === 0) {
    // Chapter I: Slender Green Bamboo Pole Raft + Woven Basket
    for (let b = -2; b <= 2; b++) {
      const pole = new THREE.Mesh(P.poleGeo, pal.bambooGreen);
      pole.scale.set(0.72, 0.52, 0.72);
      pole.rotation.x = Math.PI / 2;
      pole.position.set(b * 0.042, 0.015, 0);
      craft.add(pole);
    }
    const basket = new THREE.Mesh(P.trayGeo, mats.kraftLight);
    basket.scale.set(0.28, 1.2, 0.28);
    basket.position.set(0, 0.05, -0.05);
    craft.add(basket);
    return craft;
  }

  if (chapterIdx === 1) {
    // Chapter II: Pastoral Wooden Flower Punt
    const hull = new THREE.Mesh(P.boxUnitGeo, mats.kraftMid);
    hull.scale.set(0.22, 0.06, 0.48);
    hull.position.y = 0.02;
    craft.add(hull);
    [pal.lavenderRow, pal.wheatGold, pal.poppyCoral].forEach((m, idx) => {
      const bunch = new THREE.Mesh(P.boulderGeo, m);
      bunch.scale.setScalar(0.16);
      bunch.position.set((idx - 1) * 0.03, 0.08, (idx - 1) * 0.11);
      craft.add(bunch);
    });
    return craft;
  }

  if (chapterIdx === 2) {
    // Chapter III: Jiangnan Black-Awning Painted Barge (乌篷画舫)
    const hull = new THREE.Mesh(P.boxUnitGeo, mats.kraftDark);
    hull.scale.set(0.25, 0.065, 0.58);
    hull.position.y = 0.025;
    const awning = new THREE.Mesh(P.bargeAwningGeo, pal.awningDark);
    awning.scale.set(0.44, 0.36, 0.42);
    awning.position.set(0, 0.055, -0.02);
    const bowLantern = new THREE.Mesh(P.boulderGeo, pal.vermilionPillar);
    bowLantern.scale.setScalar(0.085);
    bowLantern.position.set(0, 0.09, 0.24);
    craft.add(hull, awning, bowLantern);
    return craft;
  }

  // Chapter IV: Folded Origami Ice-Swan Skiff with Golden Star Core
  const body = new THREE.Mesh(P.doveWingGeo, mats.snowCap);
  body.scale.set(1.3, 1.6, 1.3);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.03;
  const neck = new THREE.Mesh(P.doveWingGeo, pal.glacierIce);
  neck.scale.set(0.55, 1.15, 0.55);
  neck.position.set(0, 0.12, 0.14);
  neck.rotation.x = 0.25 + (hash(seed, 1) - 0.5) * 0.1;
  const gem = new THREE.Mesh(P.boulderGeo, mats.goldFoil);
  gem.scale.setScalar(0.10);
  gem.position.set(0, 0.08, -0.02);
  craft.add(body, neck, gem);
  return craft;
}
