import * as THREE from 'three';
import { BOOK_WIDTH } from './bookBase.js';
import {
  MINI_SCALE,
  poolGeo,
  getPooledGeometryCount,
  createLayeredMountainRange,
  createWatermillCottage,
  createWoodenPier,
  createFenceAndFlowers,
  createArchedBridge,
  createHighlandWindmill,
  createGrandViaduct,
  createLanternPagoda,
  createAstrolabeObservatory,
  createCloudCrownCitadel,
  createSlottedTree,
  createStreetLantern,
  createPullTabMechanism,
  createUpdraftSpiral,
  createOrigamiStarRelic
} from './models.js';
import {
  createCrossroadsSignpost,
  createRiverIslet,
  createLotusAndKoiCluster,
  createStoneQuayPlaza,
  createMilestoneAndBench
} from './mainArtery.js';
import {
  createSubBranchPath,
  createTributaryWaterfall,
  createSubBranchVignette
} from './subBranches.js';
import {
  createWeepingWillow,
  createRiversideReedsAndRocks,
  createFlutteringButterflies
} from './atmosphere.js';
import { createPaperRill } from './alcoveRewards.js';
import {
  buildChunkIceSheet,
  createWinterFrostSanctuary,
  createSummerCloudIsland,
  createWishCourierPost
} from './seasonalQuest.js';
import {
  createChapterGroundFeature,
  createBambooWaterwheelMill,
  createTeaDryingRack,
  createMossyBoulderCluster,
  createDovecoteGranaryTower,
  createHayBaleCluster,
  createOrigamiSheepFlock,
  createJiangnanWatersideHouse,
  createCoveredCorridorBridge,
  createCelestialBellSanctum,
  createStarlightArchGate,
  createAlpineCairnAndFlags,
  createChapterRiverCraft
} from './chapterBiomes.js';

// Local (vignette frame, rotated by rotY) -> world helper for pop-up pivots
function vignetteToWorld(px, pz, rotY, lx, ly, lz) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return new THREE.Vector3(px + lx * c + lz * s, 0.06 + ly, pz - lx * s + lz * c);
}

export const CHUNK_LEN = 12;

// Fresh, bright, airy watercolor-gouache palettes across all 4 chapters!
export const CHAPTERS = [
  {
    id: 0,
    titleEn: 'Chapter I · Spring Breeze Valley',
    titleZh: '第一章 · 晴风翠谷水坊',
    lightingPreset: 0,
    mountainStyle: 'terraced_hills',
    mountainPalette: [0x6fa876, 0x88bd78, 0xdcb464, 0x629b84, 0x99c4a2, 0xcf8a68],
    snowCapped: false,
    trees: ['bamboo', 'sakura', 'moss', 'bamboo', 'pine']
  },
  {
    id: 1,
    titleEn: 'Chapter II · Sunlit Windmill Meadow',
    titleZh: '第二章 · 暖阳风车花野',
    lightingPreset: 1,
    mountainStyle: 'pastoral_bluffs',
    mountainPalette: [0xe8bf64, 0x95c274, 0xdfa066, 0xa8c67e, 0xd8b47c, 0x7eb07c],
    snowCapped: false,
    trees: ['cypress', 'ginkgo', 'poplar_gold', 'cypress', 'ginkgo']
  },
  {
    id: 2,
    titleEn: 'Chapter III · Rosy Viaduct Waterway',
    titleZh: '第三章 · 桃霞虹桥水乡',
    lightingPreset: 2,
    mountainStyle: 'karst_peaks',
    mountainPalette: [0x7694b0, 0xd98c88, 0x8ea8bd, 0xe8a87c, 0x68849e, 0xc9828b],
    snowCapped: false,
    trees: ['peach_cloud', 'maple_cloud', 'maple', 'sakura', 'peach_cloud']
  },
  {
    id: 3,
    titleEn: 'Chapter IV · Clear Alpine Citadel',
    titleZh: '第四章 · 晴雪云冠圣城',
    lightingPreset: 3,
    mountainStyle: 'alpine_spires',
    mountainPalette: [0x7aa8c2, 0xa6cce0, 0x6794a8, 0x8eb8cf, 0x5c8399, 0xc2dfed],
    snowCapped: true,
    trees: ['crystal_cedar', 'frost', 'crystal_cedar', 'pine', 'frost']
  }
];

export const WONDERS_CATALOG = [
  { id: 'watermill', chapter: 0, nameEn: 'Watermill Paper Workshop', nameZh: '雕花水车木坊', sealZh: '水车印', sealEn: 'Mill' },
  { id: 'archbridge', chapter: 0, nameEn: 'Twin-Rib Timber Arch Bridge', nameZh: '双肋叠木折纸桥', sealZh: '叠桥印', sealEn: 'Bridge' },
  { id: 'windmill', chapter: 1, nameEn: 'Highland Lattice Windmill', nameZh: '高塔四翼大风车', sealZh: '风翼印', sealEn: 'Wind' },
  { id: 'skyglider', chapter: 1, nameEn: 'Updraft Glider Sanctuary', nameZh: '乘风折纸滑翔台', sealZh: '乘风印', sealEn: 'Glide' },
  { id: 'viaduct', chapter: 2, nameEn: 'Three-Arch Canyon Viaduct', nameZh: '桃霞三孔高架桥', sealZh: '长虹印', sealEn: 'Arch' },
  { id: 'pagoda', chapter: 2, nameEn: 'Five-Tier Eave Pagoda', nameZh: '五重飞檐晴霞塔', sealZh: '飞檐印', sealEn: 'Pagoda' },
  { id: 'astrolabe', chapter: 3, nameEn: 'Celestial Armillary Ziggurat', nameZh: '浑天星象观星台', sealZh: '观星印', sealEn: 'Star' },
  { id: 'citadel', chapter: 3, nameEn: 'Cloud-Crown Paper Citadel', nameZh: '云冠立体中心圣殿', sealZh: '圣殿印', sealEn: 'Crown' }
];

const RAW_SEED = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('seed') : null;
export const ATLAS_SEED_STR = RAW_SEED || `atlas-${Math.floor(1000 + Math.random() * 9000)}`;
const SEED_PHASE = [...ATLAS_SEED_STR].reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 17), 0) * 0.137;

function seeded(n, salt = 0) {
  const x = Math.sin(n * 127.1 + salt * 311.7 + SEED_PHASE * 53.7 + 19.19) * 47453.5453123;
  return x - Math.floor(x);
}

// Multi-harmonic organic meandering river centerline inside BOOK_WIDTH = 38 (never a repetitive sine wave!)
export function getRiverCenterX(z) {
  return (
    Math.sin(z * 0.068 + SEED_PHASE * 0.37) * 2.85 +
    Math.cos(z * 0.031 + 1.15 + SEED_PHASE * 0.21) * 1.95 +
    Math.sin(z * 0.143 + SEED_PHASE * 0.63) * 0.55 +
    1.75
  );
}

// Smooth C1 chapter-aware river half-width: brisk valley stream -> narrow meadow brook -> wide Jiangnan canal -> alpine gorge!
const CHAPTER_RIVER_WIDTHS = [1.46, 1.26, 2.02, 1.38];
export function getRiverHalfWidth(z) {
  const span = CHUNK_LEN * 3;
  const f = Math.max(0, -z + CHUNK_LEN * 0.5) / span;
  const idx0 = Math.floor(f) % 4;
  const idx1 = (idx0 + 1) % 4;
  const frac = f - Math.floor(f);
  // Smooth blend only across the final 22% of a 3-chunk chapter boundary
  const t = frac > 0.78 ? THREE.MathUtils.smoothstep((frac - 0.78) / 0.22, 0, 1) : 0;
  const baseW = THREE.MathUtils.lerp(CHAPTER_RIVER_WIDTHS[idx0], CHAPTER_RIVER_WIDTHS[idx1], t);
  const organicSwell =
    Math.sin(z * 0.097 + 0.9 + SEED_PHASE * 0.29) * 0.28 +
    Math.cos(z * 0.213 + SEED_PHASE * 0.51) * 0.14;
  return Math.max(1.06, baseW + organicSwell);
}

// Organic meandering expedition post-road that breathes away from and toward the riverbank
export function getRoadCenterX(z) {
  const swing =
    Math.sin(z * 0.079 + 0.6 + SEED_PHASE * 0.33) * 0.42 +
    Math.cos(z * 0.19 + SEED_PHASE * 0.17) * 0.18;
  return getRiverCenterX(z) - getRiverHalfWidth(z) - 1.58 + swing;
}

export function getChapterIndexForChunk(chunkIdx) {
  const forwardIdx = Math.max(0, -chunkIdx);
  return Math.floor(forwardIdx / 3) % CHAPTERS.length;
}

export class PopupWorldManager {
  constructor(scene, maps, mats, audio, callbacks = {}) {
    this.scene = scene;
    this.maps = maps;
    this.mats = mats;
    this.audio = audio;
    this.callbacks = callbacks;

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // 4 Dynamic Clipping Planes trimming scrollable page & river strata cleanly inside BOOK_WIDTH=38, BOOK_DEPTH=52!
    this.clipPlanes = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), BOOK_WIDTH * 0.5 - 1.55),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), BOOK_WIDTH * 0.5 - 1.55),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), 24.2),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 24.2)
    ];

    this.pageTopMat = new THREE.MeshStandardMaterial({
      color: 0xede4d0,
      map: maps.bookPageMap,
      bumpMap: maps.paperBumpMap,
      bumpScale: 0.016,
      roughness: 0.93,
      metalness: 0.0,
      clippingPlanes: this.clipPlanes,
      clipShadows: true
    });

    // Pooled organic die-cut watercolor meadow turf pads (soothing green/seasonal ground patches on the folio!)
    const turfShapeA = new THREE.Shape();
    for (let i = 0; i < 12; i++) {
      const a1 = (i / 12) * Math.PI * 2;
      const a2 = ((i + 1) / 12) * Math.PI * 2;
      const am = (a1 + a2) * 0.5;
      const r = 1.0 + (i % 3 === 0 ? 0.18 : -0.08);
      if (i === 0) turfShapeA.moveTo(Math.cos(a1), Math.sin(a1) * 0.72);
      turfShapeA.quadraticCurveTo(Math.cos(am) * r * 1.14, Math.sin(am) * r * 0.82, Math.cos(a2), Math.sin(a2) * 0.72);
    }
    turfShapeA.closePath();
    this.sharedTurfGeo = poolGeo(new THREE.ExtrudeGeometry(turfShapeA, {
      depth: 0.012,
      bevelEnabled: false,
      curveSegments: 6
    }));
    this.sharedTurfGeo.rotateX(-Math.PI / 2);

    this.clippedTurfMats = [0xb9cfa8, 0xc4d5ae, 0xaec6a2].map((hex) => {
      const m = mats.makeCard(hex, { roughness: 0.94, bumpScale: 0.014 });
      m.clippingPlanes = this.clipPlanes;
      m.clipShadows = true;
      return m;
    });

    this.clippedCutRim = mats.cutEdgeRim.clone();
    this.clippedCutRim.clippingPlanes = this.clipPlanes;

    this.clippedRiverMats = mats.riverStrata.map((m) => {
      const cm = m.clone();
      cm.clippingPlanes = this.clipPlanes;
      cm.clipShadows = true;
      return cm;
    });

    this.clippedCobbleMat = mats.cobblePath.clone();
    this.clippedCobbleMat.clippingPlanes = this.clipPlanes;

    // Pooled chunk-level micro geometries (riverbed, ripples, drifting skiffs)
    const halfW = BOOK_WIDTH * 0.5 - 1.5;
    this.sharedBedGeo = poolGeo(new THREE.PlaneGeometry(halfW * 2, CHUNK_LEN + 0.06));
    this.sharedBedGeo.rotateX(-Math.PI / 2);
    this.sharedRippleGeo = poolGeo(new THREE.BoxGeometry(0.07, 0.018, 0.78));
    this.sharedSkiffHullGeo = poolGeo(new THREE.ConeGeometry(0.13, 0.38, 4));
    this.sharedSkiffSailGeo = poolGeo(new THREE.ConeGeometry(0.08, 0.18, 3));

    this.chunks = new Map();
    this.discoveredWonders = new Set();
    this.collectedRelics = 0;
    this.litLanterns = 0;
    this.pulledTabs = 0;
    this.waveTime = -999;
    this.waveOriginZ = 0;
    this.winterBlend = 0;
    this.summerBlend = 0;
    this.pageTurnFold = 1.0;
  }

  triggerPageFoldWave(originZ) {
    this.waveTime = 0;
    this.waveOriginZ = originZ;
    this.audio.playPullTab();
  }

  updateClippingPlanes(anchorZ) {
    this.clipPlanes[2].constant = 24.2 - anchorZ;
    this.clipPlanes[3].constant = 24.2 + anchorZ;
  }

  buildChunk(chunkIdx) {
    const zMax = chunkIdx * CHUNK_LEN + CHUNK_LEN * 0.5;
    const zMin = zMax - CHUNK_LEN;
    const zMid = (zMax + zMin) * 0.5;
    const chapterIdx = getChapterIndexForChunk(chunkIdx);
    const chapter = CHAPTERS[chapterIdx];

    const chunkGroup = new THREE.Group();
    const popups = [];
    const lanterns = [];
    const pullTabs = [];
    const updrafts = [];
    const relics = [];
    const bridges = [];
    const wonders = [];
    const animatedNodes = [];
    const floatingBoats = [];
    const interactives = [];
    const rillSpots = [];
    const obstacles = [];

    const halfW = BOOK_WIDTH * 0.5 - 1.5;
    const samples = 18;

    // ------------------------------------------------------------------------
    // A. MINIATURE 5-LAYER RECESSED CRYSTAL-MINT TO TURQUOISE PAPER RIVER
    // ------------------------------------------------------------------------
    const bedMesh = new THREE.Mesh(this.sharedBedGeo, this.clippedRiverMats[4]);
    bedMesh.position.set(0, -0.38, zMid);
    bedMesh.receiveShadow = true;
    chunkGroup.add(bedMesh);

    const buildSteppedBankPair = (yTop, thickness, widenOffset, faceMat) => {
      const leftShape = new THREE.Shape();
      leftShape.moveTo(-halfW, -zMax);
      for (let i = 0; i <= samples; i++) {
        const wz = zMax - (i / samples) * CHUNK_LEN;
        const edgeX = Math.max(-halfW + 0.35, getRiverCenterX(wz) - getRiverHalfWidth(wz) - widenOffset);
        leftShape.lineTo(edgeX, -wz);
      }
      leftShape.lineTo(-halfW, -zMin);
      leftShape.closePath();

      const rightShape = new THREE.Shape();
      rightShape.moveTo(halfW, -zMax);
      for (let i = 0; i <= samples; i++) {
        const wz = zMax - (i / samples) * CHUNK_LEN;
        const edgeX = Math.min(halfW - 0.35, getRiverCenterX(wz) + getRiverHalfWidth(wz) + widenOffset);
        rightShape.lineTo(edgeX, -wz);
      }
      rightShape.lineTo(halfW, -zMin);
      rightShape.closePath();

      [leftShape, rightShape].forEach((sh) => {
        const geo = new THREE.ExtrudeGeometry(sh, {
          depth: thickness,
          bevelEnabled: true,
          bevelSize: 0.010,
          bevelThickness: 0.010,
          curveSegments: 8
        });
        const mesh = new THREE.Mesh(geo, [faceMat, this.clippedCutRim]);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = yTop - thickness;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        chunkGroup.add(mesh);
      });
    };

    const strataSpecs = [
      { y: -0.29, h: 0.08, widen: -0.82, mat: this.clippedRiverMats[3] },
      { y: -0.20, h: 0.08, widen: -0.46, mat: this.clippedRiverMats[2] },
      { y: -0.11, h: 0.08, widen: -0.14, mat: this.clippedRiverMats[1] },
      { y: -0.02, h: 0.075, widen: 0.18, mat: this.clippedRiverMats[0] }
    ];
    strataSpecs.forEach((st) => buildSteppedBankPair(st.y, st.h, st.widen, st.mat));

    // Topmost Warm Oatmeal Atlas Page Slabs (yTop = 0.06)
    buildSteppedBankPair(0.06, 0.075, 0.52, this.pageTopMat);

    // Organic Asymmetric Watercolor Turf Washes + Chapter-Distinct Ground Features (Patchwork Fields / Flagstones / Snow-Drifts!)
    const turfCount = 2 + Math.floor(seeded(chunkIdx, 101) * 2);
    for (let p = 0; p < turfCount; p++) {
      const pz = zMax - (0.16 + seeded(chunkIdx, 110 + p) * 0.72) * CHUNK_LEN;
      const isLeft = seeded(chunkIdx, 120 + p) > 0.46;
      const rCx = getRiverCenterX(pz);
      const rHw = getRiverHalfWidth(pz);
      const roadX = getRoadCenterX(pz);
      const px = isLeft
        ? Math.max(-halfW + 4.0, roadX - 3.0 - seeded(chunkIdx, 130 + p) * 5.2)
        : Math.min(halfW - 4.0, rCx + rHw + 2.8 + seeded(chunkIdx, 140 + p) * 5.0);
      const turf = new THREE.Mesh(this.sharedTurfGeo, this.clippedTurfMats[Math.floor(seeded(chunkIdx, 150 + p) * 3) % 3]);
      const sx = 2.4 + seeded(chunkIdx, 160 + p) * 2.8;
      const sz = 2.0 + seeded(chunkIdx, 170 + p) * 2.2;
      turf.scale.set(sx, 1, sz);
      turf.position.set(px, 0.061, pz);
      turf.rotation.y = seeded(chunkIdx, 180 + p) * Math.PI * 2;
      turf.receiveShadow = true;
      chunkGroup.add(turf);
    }

    // Winter River Frost-Ice Sheet (smoothly crystallizes when season === 'winter')
    const iceSheet = buildChunkIceSheet(
      zMax,
      CHUNK_LEN,
      getRiverCenterX,
      getRiverHalfWidth,
      this.clipPlanes,
      this.mats
    );
    iceSheet.userData.setBlend(this.winterBlend);
    chunkGroup.add(iceSheet);

    // Organic Water Ripples & Chapter-Distinct River Craft (Bamboo Raft / Flower Punt / Painted Barge / Ice Swan!)
    const rippleCount = 3 + Math.floor(seeded(chunkIdx, 240) * 4);
    for (let r = 0; r < rippleCount; r++) {
      const rz = zMax - (0.10 + seeded(chunkIdx, 250 + r) * 0.82) * CHUNK_LEN;
      const rHw = getRiverHalfWidth(rz);
      const rx = getRiverCenterX(rz) + (seeded(chunkIdx, 260 + r) - 0.5) * (rHw * 1.05);
      const ripple = new THREE.Mesh(this.sharedRippleGeo, this.clippedCutRim);
      ripple.scale.set(0.8 + seeded(chunkIdx, 270 + r) * 0.5, 1, 0.65 + seeded(chunkIdx, 275 + r) * 0.65);
      ripple.position.set(rx, -0.36, rz);
      ripple.rotation.y = (getRiverCenterX(rz - 1) - getRiverCenterX(rz + 1)) * 0.4;
      chunkGroup.add(ripple);
    }

    const boatRoll = seeded(chunkIdx, 280);
    const boatCount = chapterIdx === 2 ? (boatRoll > 0.25 ? 2 : 1) : (boatRoll > 0.38 ? 1 : 0);
    for (let b = 0; b < boatCount; b++) {
      const bz = zMax - (0.22 + b * 0.44 + seeded(chunkIdx, 290 + b) * 0.22) * CHUNK_LEN;
      const bx = getRiverCenterX(bz) + (seeded(chunkIdx, 295 + b) - 0.5) * 0.7;
      const craft = createChapterRiverCraft(this.mats, chapterIdx, chunkIdx * 7.3 + b * 3.1 + SEED_PHASE);
      craft.position.set(bx, -0.345, bz);
      craft.rotation.y = Math.atan2(getRiverCenterX(bz - 0.8) - getRiverCenterX(bz + 0.8), -1.6) + Math.PI;
      chunkGroup.add(craft);
      floatingBoats.push({ group: craft, baseX: bx, phase: b * 2.3 + chunkIdx * 1.3 });
    }

    // ------------------------------------------------------------------------
    // B. DELICATE MINIATURE COBBLESTONE EXPEDITION RIBBON
    // ------------------------------------------------------------------------
    const segs = 22;
    const roadHalfW = 0.48;
    const posArr = [];
    const uvArr = [];
    const idxArr = [];
    for (let i = 0; i <= segs; i++) {
      const v = i / segs;
      const wz = zMax - v * CHUNK_LEN;
      const px = getRoadCenterX(wz);
      posArr.push(px - roadHalfW, 0.068, wz);
      posArr.push(px + roadHalfW, 0.068, wz);
      uvArr.push(0, v * 8.5);
      uvArr.push(1, v * 8.5);
      if (i < segs) {
        const b = i * 2;
        idxArr.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    roadGeo.setIndex(idxArr);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(roadGeo, this.clippedCobbleMat);
    roadMesh.receiveShadow = true;
    chunkGroup.add(roadMesh);

    const addPopup = (meshGroup, x, z, opts = {}) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, opts.y ?? 0.06, z);
      if (opts.rotY) meshGroup.rotation.y = opts.rotY;
      pivot.add(meshGroup);
      chunkGroup.add(pivot);

      const pItem = {
        pivot,
        mesh: meshGroup,
        worldX: x,
        worldZ: z,
        foldDir: opts.foldDir ?? (x < 0 ? 1 : -1),
        progress: 0,
        lockedUntilPull: opts.lockedUntilPull ?? false,
        unlocked: !opts.lockedUntilPull,
        landmarkNameEn: opts.nameEn ?? null,
        landmarkNameZh: opts.nameZh ?? null,
        occluderRadius: opts.occluderRadius ?? 0
      };
      popups.push(pItem);
      if (meshGroup.userData?.animate) {
        animatedNodes.push(meshGroup);
      }
      return pItem;
    };

    this.worldGroup.add(chunkGroup);

    const chunkData = {
      idx: chunkIdx,
      stage: 0,
      zMin,
      zMax,
      zMid,
      chapterIdx,
      chapter,
      halfW,
      chunkGroup,
      group: chunkGroup,
      addPopup,
      popups,
      lanterns,
      pullTabs,
      updrafts,
      relics,
      bridges,
      wonders,
      animatedNodes,
      floatingBoats,
      interactives,
      rillSpots,
      obstacles,
      iceSheet,
      winterSanctuary: null,
      summerIsland: null,
      courierPost: null
    };
    this.chunks.set(chunkIdx, chunkData);
    return chunkData;
  }

  populateChunkDetails(chunkData) {
    if (!chunkData || chunkData.stage >= 1) return chunkData;
    chunkData.stage = 1;

    const {
      idx: chunkIdx,
      zMin,
      zMax,
      zMid,
      chapter,
      halfW,
      chunkGroup,
      addPopup,
      popups,
      lanterns,
      pullTabs,
      updrafts,
      relics,
      bridges,
      wonders,
      animatedNodes,
      interactives,
      rillSpots,
      obstacles
    } = chunkData;

    const localIdx = ((Math.max(0, -chunkIdx)) % 12);
    const chapterIdx = chunkData.chapterIdx;
    // Non-alternating, organically varied sub-branch schedule across all 12 chunks
    const SUB_VIGNETTES_BY_LOCAL = [
      { side: -1, type: 'tea_pavilion', style: 'stepping', zh: '子分支 · 樱花曲水茶亭', en: 'Sakura Brook Tea Pavilion' },
      { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 山涧三叠飞瀑', en: 'Three-Tier Paper Waterfall' },
      { side: -1, type: 'bamboo_grove', style: 'stepping', zh: '子分支 · 翠竹添水唐臼', en: 'Bamboo Shishi-Odoshi Grove' },
      { side:  1, type: 'flower_terraces', style: 'stepping', zh: '子分支 · 叠层梯田蜂箱', en: 'Terraced Flower Apiary' },
      { side: -1, type: 'woodland_booknook', style: 'boardwalk', zh: '子分支 · 古树秋千书屋', en: 'Woodland Swing & Book Nook' },
      { side: -1, type: 'glider_belvedere', style: 'stepping', zh: '子分支 · 旷野鲤鱼旗台', en: 'Pastoral Koinobori Belvedere' },
      { side:  1, type: 'mountain_shrine', style: 'stepping', zh: '子分支 · 隐世鸟居石祠', en: 'Waterside Torii Stone Shrine' },
      { side: -1, type: 'tea_pavilion', style: 'boardwalk', zh: '子分支 · 桃霞临水茶寮', en: 'Rosy Dusk Tea Arbor' },
      { side:  1, type: 'woodland_booknook', style: 'stepping', zh: '子分支 · 枫桥古木书斋', en: 'Maple Canal Book Nook' },
      { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 霜林三叠冰瀑', en: 'Alpine Three-Tier Cascade' },
      { side: -1, type: 'glider_belvedere', style: 'boardwalk', zh: '子分支 · 晴雪观星露台', en: 'Alpine Starlight Belvedere' },
      { side:  1, type: 'mountain_shrine', style: 'stepping', zh: '子分支 · 云松绘马石祠', en: 'Cloud-Pine Ema Shrine' }
    ];
    const baseSubSpec = SUB_VIGNETTES_BY_LOCAL[localIdx % SUB_VIGNETTES_BY_LOCAL.length];
    // Beyond the first 12 canonical chunks, permute alcove side & style stochastically!
    const subSide = chunkIdx < -11 ? (seeded(chunkIdx, 301) > 0.5 ? 1 : -1) : baseSubSpec.side;
    const subSpec = { ...baseSubSpec, side: subSide };
    const hasLeftAlcove = chunkIdx <= 0 && subSpec.side < 0;
    const hasRightAlcove = chunkIdx <= 0 && subSpec.side > 0;

    // ------------------------------------------------------------------------
    // C. ASYMMETRIC CHAPTER-DISTINCT LANDFORM FRAMING (Breaks the Twin-Wall Tunnel!)
    //    5 organic modes: left-only vista, right-only vista, staggered diagonal,
    //    low pastoral bluffs, or dramatic asymmetric karst/alpine gorge!
    // ------------------------------------------------------------------------
    let framingMode;
    if (chapterIdx === 1) {
      // Chapter II Pastoral Meadow favors wide open skies & single-side low bluffs!
      const r = seeded(chunkIdx, 310);
      framingMode = r < 0.42 ? 'open_meadow' : (r < 0.72 ? 'left_only' : 'right_only');
    } else if (chapterIdx === 2 || chapterIdx === 3) {
      const r = seeded(chunkIdx, 311);
      framingMode = r < 0.34 ? 'staggered_gorge' : (r < 0.68 ? 'left_only' : 'right_only');
    } else {
      const r = seeded(chunkIdx, 312);
      framingMode = r < 0.36 ? 'left_only' : (r < 0.70 ? 'right_only' : 'staggered_diagonal');
    }

    const spawnLeftRidge = framingMode === 'left_only' || framingMode === 'staggered_diagonal' || framingMode === 'staggered_gorge';
    const spawnRightRidge = framingMode === 'right_only' || framingMode === 'staggered_diagonal' || framingMode === 'staggered_gorge';

    if (spawnLeftRidge) {
      const leftMtnX = hasLeftAlcove
        ? -halfW + 2.9 + seeded(chunkIdx, 320) * 0.9
        : -halfW + 3.4 + seeded(chunkIdx, 321) * 2.2;
      const leftMtnZ = hasLeftAlcove
        ? zMid - 4.35
        : zMid + (seeded(chunkIdx, 322) - 0.5) * 4.6;
      const isSecondary = framingMode === 'staggered_diagonal' && seeded(chunkIdx, 323) > 0.5;
      const leftH = chapterIdx === 1
        ? 3.0 + seeded(chunkIdx, 324) * 1.3
        : (isSecondary ? 3.8 : 5.2) + seeded(chunkIdx, 324) * 2.4;
      const leftW = (hasLeftAlcove ? 8.4 : 9.6) + (seeded(chunkIdx, 325) - 0.5) * 2.2;
      const leftMtn = createLayeredMountainRange(this.mats, {
        style: chapter.mountainStyle,
        seed: chunkIdx * 11.3 + 1.7 + SEED_PHASE,
        flipX: seeded(chunkIdx, 326) > 0.5,
        layers: chapterIdx === 1 ? 3 : (isSecondary ? 4 : 5 + Math.floor(seeded(chunkIdx, 327) * 2)),
        width: leftW,
        height: leftH,
        palette: chapter.mountainPalette,
        snowCapped: chapter.snowCapped
      });
      addPopup(leftMtn, leftMtnX, leftMtnZ, {
        rotY: 0.06 + seeded(chunkIdx, 328) * 0.24,
        occluderRadius: 2.9
      });
      obstacles.push({ x: leftMtnX, z: leftMtnZ, r: 1.75 });
    } else if (!hasLeftAlcove && seeded(chunkIdx, 329) > 0.45) {
      // Gentle distant low foothill so open wing still has subtle horizon depth
      const fhX = -halfW + 3.6 + seeded(chunkIdx, 330) * 2.4;
      const fhZ = zMid + (seeded(chunkIdx, 331) - 0.5) * 5.0;
      const foothill = createLayeredMountainRange(this.mats, {
        style: chapter.mountainStyle,
        seed: chunkIdx * 7.9 + 4.2 + SEED_PHASE,
        layers: 3,
        width: 5.8 + seeded(chunkIdx, 332) * 1.8,
        height: 2.5 + seeded(chunkIdx, 333) * 1.1,
        palette: chapter.mountainPalette,
        snowCapped: false
      });
      addPopup(foothill, fhX, fhZ, { rotY: (seeded(chunkIdx, 334) - 0.5) * 0.3, occluderRadius: 2.0 });
      obstacles.push({ x: fhX, z: fhZ, r: 1.28 });
    }

    const rightRiverClear = getRiverCenterX(zMid) + getRiverHalfWidth(zMid) + 4.0;
    if (spawnRightRidge && rightRiverClear < halfW - 2.0) {
      const rightMtnX = hasRightAlcove
        ? Math.min(halfW - 2.9, rightRiverClear + 3.1)
        : Math.min(halfW - 3.3, rightRiverClear + 1.8 + seeded(chunkIdx, 340) * 2.2);
      const rightMtnZ = hasRightAlcove
        ? zMid - 4.35
        : zMid + (seeded(chunkIdx, 341) - 0.5) * 4.8;
      const rightH = chapterIdx === 1
        ? 2.9 + seeded(chunkIdx, 342) * 1.3
        : 4.4 + seeded(chunkIdx, 342) * 2.5;
      const rightMtn = createLayeredMountainRange(this.mats, {
        style: chapter.mountainStyle,
        seed: chunkIdx * 15.1 + 8.3 + SEED_PHASE,
        flipX: seeded(chunkIdx, 343) > 0.5,
        layers: chapterIdx === 1 ? 3 : 4 + Math.floor(seeded(chunkIdx, 344) * 3),
        width: (hasRightAlcove ? 8.2 : 9.0) + (seeded(chunkIdx, 345) - 0.5) * 2.0,
        height: rightH,
        palette: chapter.mountainPalette,
        snowCapped: chapter.snowCapped
      });
      addPopup(rightMtn, rightMtnX, rightMtnZ, {
        rotY: -0.06 - seeded(chunkIdx, 346) * 0.24,
        occluderRadius: 2.8
      });
      obstacles.push({ x: rightMtnX, z: rightMtnZ, r: 1.72 });
    }

    // ------------------------------------------------------------------------
    // D. DE-DUPLICATED CHAPTER CENTERPIECES (Every single chunk 0..11 is unique!)
    // ------------------------------------------------------------------------
    const riverMidX = getRiverCenterX(zMid);
    const riverHalfW = getRiverHalfWidth(zMid);

    if (chunkIdx > 0) {
      // Starting south approach: simple rustic footbridge
      if (chunkIdx === 1) {
        const brSpan = (riverHalfW + 0.85) * 2;
        const br = createArchedBridge(this.maps, this.mats, brSpan, 1.32);
        addPopup(br, riverMidX, zMid, { rotY: Math.PI / 2 });
        bridges.push({ x: riverMidX, z: zMid, spanX: brSpan * 0.5, halfZ: 0.75, archH: 0.78 });
      }
    } else if (localIdx === 0) {
      // CH I-A: Watermill Paper Workshop + Tea Drying Yard + Twin-Rib Arch Bridge!
      const millZ = zMid + 1.5;
      const millX = getRiverCenterX(millZ) - getRiverHalfWidth(millZ) - 1.6;
      const mill = createWatermillCottage(this.maps, this.mats, { wheelSide: 1 });
      addPopup(mill, millX, millZ, {
        rotY: 0.12,
        nameEn: 'Watermill Paper Workshop',
        nameZh: '雕花水车木坊',
        occluderRadius: 2.1
      });
      wonders.push({ id: 'watermill', x: millX, z: millZ, radius: 4.2 });
      obstacles.push({ x: millX, z: millZ, r: 1.24 });

      const teaRack = createTeaDryingRack(this.mats, chunkIdx + 2);
      addPopup(teaRack, millX - 1.75, millZ + 1.35, { rotY: 0.38 });

      const brZ = zMid - 2.5;
      const brX = getRiverCenterX(brZ);
      const brSpan = (getRiverHalfWidth(brZ) + 0.85) * 2;
      const bridge = createArchedBridge(this.maps, this.mats, brSpan, 1.36);
      addPopup(bridge, brX, brZ, {
        rotY: Math.PI / 2,
        nameEn: 'Twin-Rib Timber Arch Bridge',
        nameZh: '双肋叠木折纸桥'
      });
      bridges.push({ x: brX, z: brZ, spanX: brSpan * 0.5, halfZ: 0.75, archH: 0.78 });
      wonders.push({ id: 'archbridge', x: brX, z: brZ, radius: 3.8 });
    } else if (localIdx === 1) {
      // CH I-B: Pull-Tab Folding Footbridge + Riverside Pier & Mossy Boulder Terrace!
      const shrineZ = zMid + 0.4;
      const shrineX = getRiverCenterX(shrineZ);
      const bridgeSpan = (getRiverHalfWidth(shrineZ) + 0.85) * 2;
      const secretBridge = createArchedBridge(this.maps, this.mats, bridgeSpan, 1.32);
      const bridgePopup = addPopup(secretBridge, shrineX, shrineZ, {
        rotY: Math.PI / 2,
        lockedUntilPull: true,
        nameEn: 'Pull-Tab Folding Footbridge',
        nameZh: '抽拉机关折纸桥'
      });

      const tabX = shrineX - bridgeSpan * 0.5 - 1.35;
      const tab = createPullTabMechanism(this.maps, this.mats);
      addPopup(tab, tabX, shrineZ + 1.05, { rotY: 0 });
      pullTabs.push({
        group: tab,
        x: tabX,
        z: shrineZ + 1.05,
        promptEn: 'Press [E] or Click Pull-Tab · Unfold River Bridge',
        promptZh: '按 [E] 或点击红金拉环 · 展开跨河折纸拱桥',
        onActivate: () => {
          bridgePopup.unlocked = true;
          bridges.push({ x: shrineX, z: shrineZ, spanX: bridgeSpan * 0.5, halfZ: 0.75, archH: 0.78 });
        }
      });

      const pierZ = zMid - 2.4;
      const pier = createWoodenPier(this.mats);
      addPopup(pier, getRiverCenterX(pierZ) - getRiverHalfWidth(pierZ) - 0.5, pierZ, { rotY: Math.PI / 2 });
    } else if (localIdx === 2) {
      // CH I-C: Twin Bamboo Irrigation Waterwheels + Sluice Trough + Stone Well Quay! (Unique!)
      const bwZ = zMid - 0.4;
      const bwX = getRiverCenterX(bwZ) + getRiverHalfWidth(bwZ) + 0.95;
      const bambooMill = createBambooWaterwheelMill(this.mats, chunkIdx * 3.1 + SEED_PHASE);
      addPopup(bambooMill, bwX, bwZ, {
        rotY: -Math.PI * 0.46,
        nameEn: 'Twin Bamboo Sluice Wheels',
        nameZh: '溪畔双轮竹筒水车',
        occluderRadius: 1.8
      });
      obstacles.push({ x: bwX, z: bwZ, r: 1.05 });

      const quayZ = zMid + 2.6;
      const quayX = getRiverCenterX(quayZ) + getRiverHalfWidth(quayZ) + 1.75;
      if (quayX < halfW - 2.8) {
        const quay = createStoneQuayPlaza(this.mats, 1);
        addPopup(quay, quayX, quayZ, {
          rotY: -Math.PI / 2,
          nameEn: 'Stone Quay & Windlass Well',
          nameZh: '青石河埠古井坊'
        });
      }
    } else if (localIdx === 3) {
      // CH II-A: Highland Four-Sail Windmill + Pull-Tab Updraft + Hay Bales!
      const wmX = riverMidX - riverHalfW - 2.75;
      const windmill = createHighlandWindmill(this.maps, this.mats);
      windmill.userData.spinSpeed = 0.28;
      addPopup(windmill, wmX, zMid, {
        rotY: 0.24,
        nameEn: 'Highland Lattice Windmill',
        nameZh: '高塔四翼大风车',
        occluderRadius: 2.4
      });
      wonders.push({ id: 'windmill', x: wmX, z: zMid, radius: 4.5 });
      obstacles.push({ x: wmX, z: zMid, r: 1.42 });

      const bales = createHayBaleCluster(this.mats, chunkIdx + 5);
      addPopup(bales, wmX - 1.7, zMid + 1.8, { rotY: 0.42 });

      const updraftX = wmX + 1.95;
      const updraftZ = zMid + 1.6;
      const spiral = createUpdraftSpiral(this.mats);
      const spiralGroup = new THREE.Group();
      spiralGroup.position.set(updraftX, 0.08, updraftZ);
      spiralGroup.add(spiral);
      chunkGroup.add(spiralGroup);

      const updraftObj = { x: updraftX, z: updraftZ, radius: 1.75, active: false, spiral };
      updrafts.push(updraftObj);

      const tab = createPullTabMechanism(this.maps, this.mats);
      addPopup(tab, wmX + 1.55, zMid + 2.9, { rotY: 0.15 });
      pullTabs.push({
        group: tab,
        x: wmX + 1.55,
        z: zMid + 2.9,
        promptEn: 'Press [E] · Pull Windmill Tab to Unleash Sky Updraft!',
        promptZh: '按 [E] 抽拉风车机关 · 唤醒上升纸风流（可展开滑翔翼）',
        onActivate: () => {
          windmill.userData.spinSpeed = 1.65;
          updraftObj.active = true;
        }
      });
    } else if (localIdx === 4) {
      // CH II-B: Sky-Glider Thermal Sanctuary + Grazing Origami Sheep Flock + Meadow Bridge!
      const brZ = zMid + 1.8;
      const brX = getRiverCenterX(brZ);
      const brSpan = (getRiverHalfWidth(brZ) + 0.85) * 2;
      const br = createArchedBridge(this.maps, this.mats, brSpan, 1.34);
      addPopup(br, brX, brZ, { rotY: Math.PI / 2 });
      bridges.push({ x: brX, z: brZ, spanX: brSpan * 0.5, halfZ: 0.75, archH: 0.78 });

      const upX = getRiverCenterX(zMid - 1.0) - getRiverHalfWidth(zMid - 1.0) - 1.75;
      const spiral = createUpdraftSpiral(this.mats);
      const sg = new THREE.Group();
      sg.position.set(upX, 0.08, zMid - 1.0);
      sg.add(spiral);
      chunkGroup.add(sg);
      updrafts.push({ x: upX, z: zMid - 1.0, radius: 1.85, active: true, spiral });
      wonders.push({ id: 'skyglider', x: upX, z: zMid - 1.0, radius: 4.5 });

      const flock = createOrigamiSheepFlock(this.mats, chunkIdx * 4.7 + SEED_PHASE);
      addPopup(flock, brX + brSpan * 0.5 + 2.2, zMid - 0.6, { rotY: 0.35 });

      for (let s = 0; s < 3; s++) {
        const skyRelic = createOrigamiStarRelic(this.maps, this.mats);
        const sy = 3.1 + s * 0.65;
        const sz = zMid - s * 2.6;
        skyRelic.position.set(riverMidX - 1.1 + s * 0.75, sy, sz);
        chunkGroup.add(skyRelic);
        relics.push({ group: skyRelic, x: riverMidX - 1.1 + s * 0.75, y: sy, z: sz, collected: false, seed: s * 1.9 });
      }
    } else if (localIdx === 5) {
      // CH II-C: Octagonal Dovecote Granary Tower + Circling Origami Doves + Hay Harvest! (Replaces duplicate windmill!)
      const granZ = zMid + 0.5;
      const granX = getRiverCenterX(granZ) + getRiverHalfWidth(granZ) + 2.35;
      const granary = createDovecoteGranaryTower(this.mats, chunkIdx * 5.3 + SEED_PHASE);
      addPopup(granary, granX, granZ, {
        rotY: -0.42,
        nameEn: 'Octagonal Dovecote Granary',
        nameZh: '田园八角谷仓白鸽塔',
        occluderRadius: 2.1
      });
      obstacles.push({ x: granX, z: granZ, r: 1.25 });

      const bales = createHayBaleCluster(this.mats, chunkIdx * 2.1 + 9);
      addPopup(bales, granX + 1.85, granZ - 1.5, { rotY: -0.28 });

      const flock = createOrigamiSheepFlock(this.mats, chunkIdx * 8.1 + 3);
      addPopup(flock, granX - 0.4, granZ + 2.5, { rotY: 1.1 });
    } else if (localIdx === 6) {
      // CH III-A: Three-Arch Canyon Viaduct + Wish-Boat Courier Post + Waterside Horse-Head House!
      const viaduct = createGrandViaduct(this.maps, this.mats);
      addPopup(viaduct, riverMidX, zMid, {
        rotY: 0,
        nameEn: 'Three-Arch Canyon Viaduct',
        nameZh: '桃霞三孔高架桥'
      });
      wonders.push({ id: 'viaduct', x: riverMidX, z: zMid, radius: 5.5 });
      const vScale = MINI_SCALE * 1.04;
      [-9.6, -3.2, 3.2, 9.6].forEach((px) => {
        obstacles.push({ x: riverMidX + px * vScale, z: zMid, r: 0.68 });
      });

      const houseZ = zMid - 3.2;
      const houseX = getRiverCenterX(houseZ) - getRiverHalfWidth(houseZ) - 2.95;
      const jHouse = createJiangnanWatersideHouse(this.mats, chunkIdx + 6);
      addPopup(jHouse, houseX, houseZ, {
        rotY: 0.45,
        nameEn: 'Horse-Head Gable Waterside Hall',
        nameZh: '粉墙黛瓦临水水榭',
        occluderRadius: 2.0
      });
      obstacles.push({ x: houseX, z: houseZ, r: 1.28 });
    } else if (localIdx === 7) {
      // CH III-B: Five-Tier Eave Pagoda + Jiangnan Canal Courtyard Twin Houses!
      const pagX = riverMidX - riverHalfW - 3.25;
      const pagoda = createLanternPagoda(this.maps, this.mats);
      addPopup(pagoda, pagX, zMid + 0.4, {
        rotY: 0.22,
        nameEn: 'Five-Tier Eave Pagoda',
        nameZh: '五重飞檐晴霞塔',
        occluderRadius: 2.5
      });
      wonders.push({ id: 'pagoda', x: pagX, z: zMid + 0.4, radius: 4.8 });
      obstacles.push({ x: pagX, z: zMid + 0.4, r: 1.36 });

      // Winding lantern approach instead of a rigid geometric pentagon
      for (let k = 0; k < 3; k++) {
        const lx = pagX + 1.45 + k * 0.62;
        const lz = zMid + 1.55 - k * 1.15;
        const lamp = createStreetLantern(this.maps, this.mats, false);
        addPopup(lamp, lx, lz, { rotY: -0.6 + k * 0.5 });
        lanterns.push({ group: lamp, x: lx, z: lz });
      }

      // Waterside Horse-Head Pavilion across the wide lotus canal!
      const rhZ = zMid - 1.1;
      const rhX = getRiverCenterX(rhZ) + getRiverHalfWidth(rhZ) + 2.15;
      const rightHouse = createJiangnanWatersideHouse(this.mats, chunkIdx * 3 + 1);
      addPopup(rightHouse, rhX, rhZ, { rotY: -Math.PI * 0.52, occluderRadius: 2.0 });
      obstacles.push({ x: rhX, z: rhZ, r: 1.28 });
    } else if (localIdx === 8) {
      // CH III-C: Walkable Covered Timber Corridor Bridge (风雨廊桥) + Bluestone Quay! (Replaces duplicate viaduct!)
      const cbZ = zMid + 0.8;
      const cbX = getRiverCenterX(cbZ);
      const cbSpan = (getRiverHalfWidth(cbZ) + 0.92) * 2;
      const covBridge = createCoveredCorridorBridge(this.mats, cbSpan, 1.46);
      addPopup(covBridge, cbX, cbZ, {
        rotY: Math.PI / 2,
        nameEn: 'Jiangnan Covered Gallery Bridge',
        nameZh: '雕花飞檐风雨廊桥',
        occluderRadius: 2.1
      });
      bridges.push({ x: cbX, z: cbZ, spanX: cbSpan * 0.5, halfZ: 0.80, archH: 0.78 });

      const lhZ = zMid - 2.6;
      const lhX = getRiverCenterX(lhZ) - getRiverHalfWidth(lhZ) - 3.05;
      const leftHouse = createJiangnanWatersideHouse(this.mats, chunkIdx * 5 + 2);
      addPopup(leftHouse, lhX, lhZ, { rotY: 0.32, occluderRadius: 2.0 });
      obstacles.push({ x: lhX, z: lhZ, r: 1.28 });
    } else if (localIdx === 9) {
      // CH IV-A: Celestial Armillary Observatory + Road-Spanning Starlight Arch Gate + Ice Cairns!
      const obsX = riverMidX - riverHalfW - 3.05;
      const obs = createAstrolabeObservatory(this.maps, this.mats);
      addPopup(obs, obsX, zMid - 0.6, {
        rotY: 0.16,
        nameEn: 'Celestial Armillary Observatory',
        nameZh: '浑天星象观星台',
        occluderRadius: 2.3
      });
      wonders.push({ id: 'astrolabe', x: obsX, z: zMid - 0.6, radius: 4.6 });
      obstacles.push({ x: obsX, z: zMid - 0.6, r: 1.5 });

      // Walk-through Starlight Arch Gate spanning the cobblestone expedition road!
      const gateZ = zMid + 3.4;
      const gateX = getRoadCenterX(gateZ);
      const gateYaw = Math.atan2(getRoadCenterX(gateZ - 0.8) - getRoadCenterX(gateZ + 0.8), -1.6);
      const archGate = createStarlightArchGate(this.mats, chunkIdx + 9);
      addPopup(archGate, gateX, gateZ, {
        rotY: gateYaw,
        nameEn: 'Starlight Astral Arch',
        nameZh: '晴雪星轨石拱门'
      });

      const spiral = createUpdraftSpiral(this.mats);
      const sg = new THREE.Group();
      sg.position.set(obsX + 2.25, 0.08, zMid + 1.2);
      sg.add(spiral);
      chunkGroup.add(sg);
      updrafts.push({ x: obsX + 2.25, z: zMid + 1.2, radius: 1.8, active: true, spiral });
    } else if (localIdx === 10) {
      // CH IV-B: Celestial Star-Bell Sanctum + Pull-Tab Royal Bridge + Prayer Cairns! (Replaces duplicate citadel!)
      const bellZ = zMid - 0.8;
      const bellX = getRiverCenterX(bellZ) + getRiverHalfWidth(bellZ) + 2.45;
      const sanctum = createCelestialBellSanctum(this.mats, chunkIdx * 3.7 + SEED_PHASE);
      addPopup(sanctum, bellX, bellZ, {
        rotY: -0.28,
        nameEn: 'Celestial Star-Bell Sanctum',
        nameZh: '浑天星钟回廊阁',
        occluderRadius: 2.2
      });
      obstacles.push({ x: bellX, z: bellZ, r: 1.32 });

      const brZ = zMid + 1.9;
      const brX = getRiverCenterX(brZ);
      const brSpan = (getRiverHalfWidth(brZ) + 0.9) * 2;
      const royalBridge = createArchedBridge(this.maps, this.mats, brSpan, 1.42);
      const rbPopup = addPopup(royalBridge, brX, brZ, {
        rotY: Math.PI / 2,
        lockedUntilPull: true
      });
      const tabX = brX - brSpan * 0.5 - 1.35;
      const tab = createPullTabMechanism(this.maps, this.mats);
      addPopup(tab, tabX, brZ + 1.0, { rotY: 0 });
      pullTabs.push({
        group: tab,
        x: tabX,
        z: brZ + 1.0,
        promptEn: 'Press [E] · Unfold Star-Bell Sanctuary Bridge',
        promptZh: '按 [E] 抽拉冰晶机关 · 展开星钟护城折纸桥',
        onActivate: () => {
          rbPopup.unlocked = true;
          bridges.push({ x: brX, z: brZ, spanX: brSpan * 0.5, halfZ: 0.78, archH: 0.78 });
        }
      });
    } else if (localIdx === 11) {
      // CH IV-C: SOLE GRAND CLIMAX — Cloud-Crown Paper Citadel + Triumphal Arch & Royal Bridge!
      const citX = riverMidX - riverHalfW - 3.85;
      const citadel = createCloudCrownCitadel(this.maps, this.mats);
      addPopup(citadel, citX, zMid - 0.4, {
        rotY: 0.12,
        nameEn: 'Cloud-Crown Paper Citadel',
        nameZh: '云冠立体中心圣殿',
        occluderRadius: 3.1
      });
      wonders.push({ id: 'citadel', x: citX, z: zMid - 0.4, radius: 5.8 });
      obstacles.push({ x: citX, z: zMid - 0.4, r: 2.15 });

      const brZ = zMid + 2.2;
      const brX = getRiverCenterX(brZ);
      const brSpan = (getRiverHalfWidth(brZ) + 0.9) * 2;
      const royalBridge = createArchedBridge(this.maps, this.mats, brSpan, 1.42);
      addPopup(royalBridge, brX, brZ, { rotY: Math.PI / 2 });
      bridges.push({ x: brX, z: brZ, spanX: brSpan * 0.5, halfZ: 0.78, archH: 0.78 });

      const cairn = createAlpineCairnAndFlags(this.mats, chunkIdx + 11);
      addPopup(cairn, brX + brSpan * 0.5 + 1.9, brZ - 1.6, { rotY: -0.45 });
    }

    // ------------------------------------------------------------------------
    // E. STOCHASTIC CHAPTER-AUTHENTIC MICRO-LIFE & SUB-BRANCH SECRET VIGNETTES!
    // ------------------------------------------------------------------------
    // 1. River Micro-Life: Lotus/Koi only in warm waterways (Ch I-III, richest in Ch III!), Heron Islets at irregular intervals
    const lotusProb = chapterIdx === 3 ? 0.0 : (chapterIdx === 2 ? 0.88 : (chapterIdx === 0 ? 0.58 : 0.35));
    if (seeded(chunkIdx, 401) < lotusProb) {
      const lotusZ = zMax - (2.0 + seeded(chunkIdx, 402) * 7.8);
      const lotusRx = getRiverCenterX(lotusZ) + (seeded(chunkIdx, 403) - 0.5) * 0.65;
      if (!bridges.some((b) => Math.abs(b.z - lotusZ) < 1.6)) {
        const lotusKoi = createLotusAndKoiCluster(this.mats, chunkIdx * 5.3 + 1.1 + SEED_PHASE);
        lotusKoi.position.set(lotusRx, -0.35, lotusZ);
        chunkGroup.add(lotusKoi);
        if (lotusKoi.userData?.animate) animatedNodes.push(lotusKoi);
      }
    }

    if (chapterIdx !== 3 && seeded(chunkIdx, 410) > 0.56 && localIdx !== 6) {
      const isletZ = zMin + 2.2 + seeded(chunkIdx, 411) * 6.5;
      if (!bridges.some((b) => Math.abs(b.z - isletZ) < 2.0)) {
        const islet = createRiverIslet(this.mats, chunkIdx * 7.7 + SEED_PHASE);
        addPopup(islet, getRiverCenterX(isletZ), isletZ, {
          y: -0.36,
          rotY: (seeded(chunkIdx, 412) - 0.5) * 1.4,
          nameEn: 'Bonsai & Origami Heron Islet',
          nameZh: '河心盆景白鹭洲'
        });
      }
    }

    // 2. Stochastic Waterfront Reeds, Weeping Willows & Wayside Rest Stops (Never fixed offsets!)
    if (chapterIdx !== 3) {
      const reedCount = Math.floor(seeded(chunkIdx, 420) * 2.6); // 0, 1, or 2
      for (let rc = 0; rc < reedCount; rc++) {
        const rz = zMax - (1.8 + seeded(chunkIdx, 421 + rc * 3) * 8.4);
        const rSide = seeded(chunkIdx, 422 + rc * 3) > 0.5 ? 1 : -1;
        const rx = getRiverCenterX(rz) + rSide * (getRiverHalfWidth(rz) + 0.42);
        const reed = createRiversideReedsAndRocks(this.mats, chunkIdx * 4.3 + rc * 2.7 + SEED_PHASE);
        addPopup(reed, rx, rz, { rotY: seeded(chunkIdx, 423 + rc * 3) * Math.PI * 2 });
      }
    }

    // Weeping Willows belong gracefully to Chapter I (Spring Brook) & Chapter III (Jiangnan Canal)!
    const willowProb = (chapterIdx === 0 || chapterIdx === 2) ? 0.68 : 0.0;
    if (seeded(chunkIdx, 430) < willowProb) {
      const willowZ = zMax - (2.4 + seeded(chunkIdx, 431) * 7.2);
      const willowSide = seeded(chunkIdx, 432) > 0.45 ? 1 : -1;
      const willowX = getRiverCenterX(willowZ) + willowSide * (getRiverHalfWidth(willowZ) + 0.92);
      if (Math.abs(willowX - getRoadCenterX(willowZ)) > 1.15 && !bridges.some((b) => Math.abs(b.z - willowZ) < 1.8)) {
        const willow = createWeepingWillow(this.mats, 0.85 + seeded(chunkIdx, 433) * 0.34);
        addPopup(willow, willowX, willowZ, { rotY: willowSide > 0 ? -0.35 : 0.35 });
      }
    }

    // Wayside Parasol Bench only in ~42% of chunks, at randomized Z along road!
    if (seeded(chunkIdx, 440) < 0.42 && localIdx !== 9) {
      const benchZ = zMin + 2.2 + seeded(chunkIdx, 441) * 7.2;
      const benchX = getRoadCenterX(benchZ) - (1.05 + seeded(chunkIdx, 442) * 0.35);
      if (!pullTabs.some((pt) => Math.hypot(pt.x - benchX, pt.z - benchZ) < 2.2)) {
        const bench = createMilestoneAndBench(this.mats, Math.abs(chunkIdx) + 1);
        addPopup(bench, benchX, benchZ, { rotY: 0.15 + seeded(chunkIdx, 443) * 0.45 });
      }
    }

    // 2b. SEASONAL REALMS & CROSS-CHAPTER WISH-BOAT COURIER QUAY (Chapter III Viaduct!)
    if (Math.abs(chunkIdx) % 3 === 1 && chunkIdx < 0) {
      const frostZ = zMin + 3.0;
      if (!bridges.some((b) => Math.abs(b.z - frostZ) < 2.2) && localIdx !== 6) {
        const frostX = getRiverCenterX(frostZ);
        const sanct = createWinterFrostSanctuary(this.mats);
        sanct.position.set(frostX, -0.285, frostZ);
        sanct.userData.update(0, this.winterBlend);
        chunkGroup.add(sanct);
        chunkData.winterSanctuary = { group: sanct, x: frostX, z: frostZ };
      }
    }
    if (Math.abs(chunkIdx) % 3 === 2 && chunkIdx <= 0) {
      const skyZ = zMid - 1.0 + (seeded(chunkIdx, 448) - 0.5) * 2.4;
      const skyX = getRiverCenterX(skyZ) - 0.4;
      const skyY = 4.45;
      const island = createSummerCloudIsland(this.mats);
      island.position.set(skyX, skyY, skyZ);
      island.userData.update(0, this.summerBlend, chunkIdx * 1.9);
      chunkGroup.add(island);
      chunkData.summerIsland = { group: island, x: skyX, y: skyY + 0.52, z: skyZ, seed: chunkIdx * 1.9 };
    }
    if (chunkIdx < 0 && localIdx === 6) {
      const cZ = zMid + 3.5;
      const cX = getRiverCenterX(cZ) - getRiverHalfWidth(cZ) - 0.65;
      const courier = createWishCourierPost(this.mats);
      addPopup(courier, cX, cZ, {
        rotY: 0.42,
        nameEn: 'Wish-Boat Courier Quay',
        nameZh: '桃霞河埠书信驿'
      });
      chunkData.courierPost = { group: courier, x: cX, z: cZ };
      if (this.callbacks.onCourierBuilt) {
        this.callbacks.onCourierBuilt(chunkData.courierPost);
      }
    }

    // 3. ORGANICALLY VARIED SUB-BRANCHES (Jittered fork Z, S-curve paths & alcove yaw!)
    if (chunkIdx <= 0) {
      const forkZ = zMid + 2.3 + seeded(chunkIdx, 450) * 2.0;
      const destZ = zMid - 0.9 - seeded(chunkIdx, 451) * 1.85;
      const roadForkX = getRoadCenterX(forkZ);

      if (subSpec.side < 0) {
        const destX = Math.max(-halfW + 4.3, -8.4 - seeded(chunkIdx, 452) * 3.1);
        if (Math.abs(destX - roadForkX) > 2.5) {
          const signpost = createCrossroadsSignpost(this.mats, Math.floor(seeded(chunkIdx, 453) * 3));
          addPopup(signpost, roadForkX - 0.68, forkZ + 0.52, { rotY: 0.35 + seeded(chunkIdx, 454) * 0.35 });

          const midX = THREE.MathUtils.lerp(roadForkX, destX, 0.46 + seeded(chunkIdx, 455) * 0.14);
          const midZ = (forkZ + destZ) * 0.5 + (seeded(chunkIdx, 456) - 0.3) * 1.5;
          const branchPts = [
            new THREE.Vector3(roadForkX - 0.42, 0.064, forkZ),
            new THREE.Vector3(midX, 0.064, midZ),
            new THREE.Vector3(destX + 1.05, 0.064, destZ + 0.4)
          ];
          const branchCurve = new THREE.CatmullRomCurve3(branchPts);
          for (let s = 0; s <= 8; s++) rillSpots.push(branchCurve.getPoint(s / 8));
          const branchPath = createSubBranchPath(
            this.mats,
            branchPts,
            subSpec.style,
            this.clipPlanes
          );
          chunkGroup.add(branchPath);

          const leftRotY = 0.16 + seeded(chunkIdx, 457) * 0.32;
          const vig = createSubBranchVignette(this.mats, subSpec.type, Math.abs(chunkIdx) * 3.7 + 1 + SEED_PHASE);
          const vigItem = addPopup(vig, destX, destZ, {
            rotY: leftRotY,
            nameEn: subSpec.en,
            nameZh: subSpec.zh
          });
          interactives.push({
            key: `${chunkIdx}:${subSpec.type}`,
            chunkIdx,
            type: subSpec.type,
            x: destX,
            z: destZ,
            doorX: destX + 1.15,
            doorZ: destZ + 0.65,
            rotY: leftRotY,
            pivot: vigItem.pivot,
            popup: vigItem,
            animatedNodes,
            nameZh: subSpec.zh,
            nameEn: subSpec.en
          });

          if (subSpec.type === 'tea_pavilion' || subSpec.type === 'flower_terraces') {
            const bflies = createFlutteringButterflies(this.mats, chunkIdx * 2.3 + SEED_PHASE);
            bflies.position.set(destX + 0.3, 0.55, destZ + 0.4);
            chunkGroup.add(bflies);
            if (bflies.userData?.animate) animatedNodes.push(bflies);
          }

          const subRelic = createOrigamiStarRelic(this.maps, this.mats);
          subRelic.position.set(destX + 0.85, 0.48, destZ + 0.55);
          chunkGroup.add(subRelic);
          relics.push({
            group: subRelic,
            x: destX + 0.85,
            y: 0.48,
            z: destZ + 0.55,
            collected: false,
            seed: chunkIdx * 9.1 + 4.4
          });
        }
      } else {
        const rightBankX = getRiverCenterX(forkZ) + getRiverHalfWidth(forkZ) + 0.9;
        const destX = Math.min(halfW - 4.2, rightBankX + 3.8 + seeded(chunkIdx, 460) * 2.6);
        if (destX - rightBankX > 2.2) {
          const midZ = (forkZ + destZ) * 0.5 + (seeded(chunkIdx, 461) - 0.5) * 1.3;
          const branchPts = [
            new THREE.Vector3(rightBankX, 0.064, forkZ - 0.55),
            new THREE.Vector3((rightBankX + destX) * 0.5, 0.064, midZ),
            new THREE.Vector3(destX - 1.0, 0.064, destZ + 0.35)
          ];
          const branchCurve = new THREE.CatmullRomCurve3(branchPts);
          for (let s = 0; s <= 8; s++) rillSpots.push(branchCurve.getPoint(s / 8));
          const branchPath = createSubBranchPath(
            this.mats,
            branchPts,
            subSpec.style,
            this.clipPlanes
          );
          chunkGroup.add(branchPath);

          const rightNode = subSpec.type === 'waterfall'
            ? createTributaryWaterfall(this.mats, 1)
            : createSubBranchVignette(this.mats, subSpec.type, Math.abs(chunkIdx) * 4.3 + 2 + SEED_PHASE);

          const rightRotY = subSpec.type === 'waterfall'
            ? -0.35
            : (-0.22 - seeded(chunkIdx, 462) * 0.32);
          const rightItem = addPopup(rightNode, destX, destZ, {
            rotY: rightRotY,
            nameEn: subSpec.en,
            nameZh: subSpec.zh
          });

          const rec = {
            key: `${chunkIdx}:${subSpec.type}`,
            chunkIdx,
            type: subSpec.type,
            x: destX,
            z: destZ,
            doorX: destX - 1.15,
            doorZ: destZ + 0.65,
            rotY: rightRotY,
            pivot: rightItem.pivot,
            popup: rightItem,
            animatedNodes,
            nameZh: subSpec.zh,
            nameEn: subSpec.en
          };

          if (subSpec.type === 'waterfall') {
            const cascadeLocal = [
              [0, 1.95, -0.74], [0, 1.47, -0.46], [0, 1.47, -0.31],
              [0, 0.86, -0.11], [0, 0.85, 0.0], [0.04, 0.14, 0.26],
              [0.02, 0.12, 0.6], [0, 0.11, 0.92]
            ];
            rec.cascadePoints = cascadeLocal.map(([lx, ly, lz]) => vignetteToWorld(destX, destZ, rightRotY, lx, ly, lz));

            const exitP = rec.cascadePoints[rec.cascadePoints.length - 1];
            const zR = forkZ + 0.55;
            const riverEdge = getRiverCenterX(zR) + getRiverHalfWidth(zR);
            const endP = new THREE.Vector3(riverEdge + 0.12, 0.078, zR);
            const aP = new THREE.Vector3(
              THREE.MathUtils.lerp(exitP.x, endP.x, 0.3),
              0.078,
              THREE.MathUtils.lerp(exitP.z, endP.z, 0.3) + 0.55
            );
            const bP = new THREE.Vector3(
              THREE.MathUtils.lerp(exitP.x, endP.x, 0.68),
              0.078,
              THREE.MathUtils.lerp(exitP.z, endP.z, 0.68) + 0.4
            );
            const startP = new THREE.Vector3(exitP.x, 0.078, exitP.z + 0.05);
            rec.rillPoints = [startP, aP, bP, endP];
            const rill = createPaperRill(rec.rillPoints.map((p) => p.clone()), this.mats, {
              rim: this.clippedCutRim,
              bank: this.clippedRiverMats[1],
              water: this.clippedRiverMats[3]
            });
            chunkGroup.add(rill);
            rillSpots.push(startP, aP, bP, endP);
          }
          interactives.push(rec);

          if (subSpec.type === 'flower_terraces') {
            const bflies = createFlutteringButterflies(this.mats, chunkIdx * 4.1 + SEED_PHASE);
            bflies.position.set(destX - 0.25, 0.55, destZ + 0.3);
            chunkGroup.add(bflies);
            if (bflies.userData?.animate) animatedNodes.push(bflies);
          }

          const subRelic = createOrigamiStarRelic(this.maps, this.mats);
          subRelic.position.set(destX - 0.85, 0.48, destZ + 0.45);
          chunkGroup.add(subRelic);
          relics.push({
            group: subRelic,
            x: destX - 0.85,
            y: 0.48,
            z: destZ + 0.45,
            collected: false,
            seed: chunkIdx * 8.3 + 2.7
          });
        }
      }
    }

    // ------------------------------------------------------------------------
    // F. ORGANIC CHAPTER BIOME ACCENTS & "MOTHER-AND-CHILD" BOTANICAL GROVES!
    //    (Replaces uniform 18-tree grid with clustered groves + open vistas!)
    // ------------------------------------------------------------------------
    const occupiedSpots = popups.map((p) => ({ x: p.worldX, z: p.worldZ, r: 2.1 }));
    rillSpots.forEach((p) => occupiedSpots.push({ x: p.x, z: p.z, r: 1.55 }));

    const isSpotClear = (x, z, clearance = 1.2) => {
      if (x < -halfW + 1.7 || x > halfW - 1.7) return false;
      const rCx = getRiverCenterX(z);
      const rHw = getRiverHalfWidth(z) + 0.92;
      if (Math.abs(x - rCx) < rHw + 0.45) return false;
      if (Math.abs(x - getRoadCenterX(z)) < 1.15) return false;
      return !occupiedSpots.some((o) => Math.hypot(o.x - x, o.z - z) < Math.max(o.r, clearance));
    };

    // 0. Place Collision-Free Chapter Ground Carpets (Patchwork Crop Fields / Flagstones / Snow-Drifts) above turf (y=0.074)!
    const groundFeatCount = chapterIdx === 1 ? 3 : 2;
    for (let gf = 0; gf < groundFeatCount; gf++) {
      const gz = zMax - (0.16 + ((gf + seeded(chunkIdx, 190 + gf) * 0.65) / groundFeatCount) * 0.74) * CHUNK_LEN;
      const onLeft = (gf + Math.floor(seeded(chunkIdx, 200) * 2)) % 2 === 0;
      const rCx = getRiverCenterX(gz);
      const rHw = getRiverHalfWidth(gz);
      const roadX = getRoadCenterX(gz);
      const gx = onLeft
        ? THREE.MathUtils.clamp(roadX - 2.9 - seeded(chunkIdx, 210 + gf) * 4.4, -halfW + 4.2, roadX - 2.3)
        : THREE.MathUtils.clamp(rCx + rHw + 2.7 + seeded(chunkIdx, 220 + gf) * 4.6, rCx + rHw + 2.2, halfW - 4.2);
      if (isSpotClear(gx, gz, 2.35)) {
        const feat = createChapterGroundFeature(this.mats, chapterIdx, chunkIdx * 13.7 + gf * 5.1 + SEED_PHASE, this.clipPlanes);
        feat.position.set(gx, 0.074, gz);
        feat.rotation.y = (seeded(chunkIdx, 230 + gf) - 0.5) * (chapterIdx === 1 ? 0.65 : 1.8);
        chunkGroup.add(feat);
        if (chapterIdx === 1) occupiedSpots.push({ x: gx, z: gz, r: 1.9 });
      }
    }

    // 1. Scatter 1–2 Chapter-Authentic Ambient Micro-Vignettes in open folio clearings
    const accentCount = 1 + (seeded(chunkIdx, 501) > 0.42 ? 1 : 0);
    for (let ac = 0; ac < accentCount; ac++) {
      const az = zMax - (1.8 + seeded(chunkIdx, 510 + ac * 5) * 8.4);
      const aSide = seeded(chunkIdx, 511 + ac * 5) > 0.48 ? 1 : -1;
      const rCx = getRiverCenterX(az);
      const rHw = getRiverHalfWidth(az);
      const roadX = getRoadCenterX(az);
      const ax = aSide < 0
        ? roadX - 2.2 - seeded(chunkIdx, 512 + ac * 5) * 5.6
        : rCx + rHw + 2.0 + seeded(chunkIdx, 513 + ac * 5) * 5.8;
      if (!isSpotClear(ax, az, 1.85)) continue;

      let accentProp = null;
      const roll = seeded(chunkIdx, 514 + ac * 5);
      if (chapterIdx === 0) {
        accentProp = roll > 0.45
          ? createMossyBoulderCluster(this.mats, chunkIdx * 6.1 + ac + SEED_PHASE)
          : createTeaDryingRack(this.mats, chunkIdx * 4.7 + ac + SEED_PHASE);
      } else if (chapterIdx === 1) {
        accentProp = roll > 0.48
          ? createHayBaleCluster(this.mats, chunkIdx * 5.9 + ac + SEED_PHASE)
          : createOrigamiSheepFlock(this.mats, chunkIdx * 7.3 + ac + SEED_PHASE);
      } else if (chapterIdx === 2) {
        accentProp = roll > 0.55
          ? createFenceAndFlowers(this.mats, chunkIdx * 3 + ac)
          : createMossyBoulderCluster(this.mats, chunkIdx * 8.1 + ac + SEED_PHASE);
      } else {
        accentProp = createAlpineCairnAndFlags(this.mats, chunkIdx * 5.2 + ac + SEED_PHASE);
      }
      if (accentProp) {
        addPopup(accentProp, ax, az, { rotY: seeded(chunkIdx, 515 + ac * 5) * Math.PI * 2 });
        occupiedSpots.push({ x: ax, z: az, r: 1.75 });
      }
    }

    // 2. Clustered "Mother-and-Child" Botanical Groves (2–4 natural clusters + intentional open clearings!)
    const groveCount = chapterIdx === 1
      ? 2 + Math.floor(seeded(chunkIdx, 530) * 2) // Open sunlit meadows in Ch II!
      : 3 + Math.floor(seeded(chunkIdx, 530) * 2);

    for (let g = 0; g < groveCount; g++) {
      const gz = zMax - (1.2 + seeded(chunkIdx, 540 + g * 7) * (CHUNK_LEN - 2.4));
      const gSide = seeded(chunkIdx, 541 + g * 7) > 0.48 ? 1 : -1;
      const rCx = getRiverCenterX(gz);
      const rHw = getRiverHalfWidth(gz);
      const roadX = getRoadCenterX(gz);
      const gx = gSide < 0
        ? -halfW + 2.2 + seeded(chunkIdx, 542 + g * 7) * Math.max(2.0, (roadX - 1.5) - (-halfW + 2.2))
        : rCx + rHw + 1.5 + seeded(chunkIdx, 543 + g * 7) * Math.max(2.0, (halfW - 2.2) - (rCx + rHw + 1.5));

      const primarySp = chapter.trees[Math.floor(seeded(chunkIdx, 544 + g * 7) * chapter.trees.length)];
      const secondarySp = chapter.trees[Math.floor(seeded(chunkIdx, 545 + g * 7) * chapter.trees.length)];
      const members = 2 + Math.floor(seeded(chunkIdx, 546 + g * 7) * 3); // 2 to 4 trees in cluster

      for (let m = 0; m < members; m++) {
        const ang = seeded(chunkIdx, 560 + g * 13 + m * 3) * Math.PI * 2;
        const dist = m === 0 ? 0 : (0.95 + seeded(chunkIdx, 561 + g * 13 + m * 3) * 1.35);
        const tx = gx + Math.cos(ang) * dist;
        const tz = gz + Math.sin(ang) * dist;
        if (tz > zMax - 0.5 || tz < zMin + 0.5) continue;
        if (!isSpotClear(tx, tz, 1.15)) continue;

        occupiedSpots.push({ x: tx, z: tz, r: m === 0 ? 1.32 : 1.05 });
        const sp = m === 0 ? primarySp : (m % 2 === 1 ? secondarySp : primarySp);
        // Mother tree tall (1.06..1.34), sapling companions dainty (0.58..0.92)!
        const sc = m === 0
          ? (1.06 + seeded(chunkIdx, 562 + g * 13) * 0.28)
          : (0.58 + seeded(chunkIdx, 562 + g * 13 + m * 3) * 0.34);
        const treeSeed = chunkIdx * 23.1 + g * 7.7 + m * 3.3 + SEED_PHASE;
        const tree = createSlottedTree(this.mats, sp, sc, treeSeed);
        addPopup(tree, tx, tz, { rotY: seeded(chunkIdx, 563 + g * 13 + m * 3) * Math.PI * 2 });
      }
    }

    // 3. Irregular Wayside Street Lanterns (1 or 2 per chunk, jittered Z & side)
    const lampCount = seeded(chunkIdx, 601) > 0.35 ? 2 : 1;
    for (let l = 0; l < lampCount; l++) {
      const lz = zMax - (1.8 + l * 5.2 + seeded(chunkIdx, 610 + l) * 3.4);
      const rCx = getRiverCenterX(lz);
      const rHw = getRiverHalfWidth(lz) + 0.85;
      const sideSign = seeded(chunkIdx, 615 + l) > 0.5 ? 1 : -1;
      let lx = getRoadCenterX(lz) + sideSign * (0.76 + seeded(chunkIdx, 620 + l) * 0.16);
      if (Math.abs(lx - rCx) < rHw) lx = rCx - rHw - 0.78;
      if (pullTabs.some((pt) => Math.hypot(pt.x - lx, pt.z - lz) < 1.9)) continue;

      const initiallyLit = chunkIdx === 0 && l === 0;
      const lamp = createStreetLantern(this.maps, this.mats, initiallyLit);
      addPopup(lamp, lx, lz, { rotY: sideSign < 0 ? 0.15 : Math.PI - 0.15 });
      lanterns.push({ group: lamp, x: lx, z: lz });
    }

    // 4. Organic Collectible Origami Star Relics (varied road, river, or bridge-arch placement!)
    const relicCount = 1 + (seeded(chunkIdx, 630) > 0.32 ? 1 : 0);
    for (let r = 0; r < relicCount; r++) {
      const rz = zMax - (2.4 + r * 5.0 + seeded(chunkIdx, 635 + r) * 3.2);
      const onRiver = seeded(chunkIdx, 640 + r) > 0.52;
      const rx = onRiver
        ? getRiverCenterX(rz) + (seeded(chunkIdx, 645 + r) - 0.5) * 0.6
        : getRoadCenterX(rz);
      const ry = onRiver ? 0.05 : 0.52;
      const relic = createOrigamiStarRelic(this.maps, this.mats);
      relic.position.set(rx, ry, rz);
      chunkGroup.add(relic);
      relics.push({
        group: relic,
        x: rx,
        y: ry,
        z: rz,
        collected: false,
        seed: chunkIdx * 3.7 + r * 2.1
      });
    }

    if (this.callbacks.onAlcoveBuilt) {
      interactives.forEach((rec) => this.callbacks.onAlcoveBuilt(rec));
    }
    return chunkData;
  }

  buildFullChunk(chunkIdx) {
    let ch = this.chunks.get(chunkIdx);
    if (!ch) ch = this.buildChunk(chunkIdx);
    if (ch.stage < 1) this.populateChunkDetails(ch);
    return ch;
  }

  flushPendingChunks(centerChunk) {
    const minC = centerChunk - 3;
    const maxC = centerChunk + 3;
    for (let c = minC; c <= maxC; c++) {
      this.buildFullChunk(c);
    }
  }

  disposeChunk(chunk) {
    if (this.callbacks.onChunkDisposed) this.callbacks.onChunkDisposed(chunk.idx);
    this.worldGroup.remove(chunk.group);
    chunk.group.traverse((obj) => {
      if (obj.geometry && !obj.geometry.userData?.pooled) {
        obj.geometry.dispose();
      }
    });
  }

  sampleSurface(x, z) {
    for (const chunk of this.chunks.values()) {
      for (const br of chunk.bridges) {
        const dx = x - br.x;
        const dz = z - br.z;
        if (Math.abs(dx) <= br.spanX && Math.abs(dz) <= br.halfZ) {
          const u = dx / br.spanX;
          const archY = 0.06 + (1 - u * u) * br.archH + 0.07;
          return { y: archY, inRiver: false, onBridge: true };
        }
      }
    }

    const rCx = getRiverCenterX(z);
    const rHw = getRiverHalfWidth(z);
    if (Math.abs(x - rCx) < rHw + 0.08) {
      if (this.winterBlend > 0.62) {
        return { y: -0.292, inRiver: false, onBridge: false, onIce: true };
      }
      return { y: -0.34, inRiver: true, onBridge: false, onIce: false };
    }
    return { y: 0.065, inRiver: false, onBridge: false, onIce: false };
  }

  findNearestCourier(x, z, maxDist = 2.8) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const chunk of this.chunks.values()) {
      const cp = chunk.courierPost;
      if (!cp) continue;
      const d2 = (cp.x - x) ** 2 + (cp.z - z) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = cp;
      }
    }
    return best;
  }

  syncCourierPosts(questState) {
    for (const chunk of this.chunks.values()) {
      if (chunk.courierPost) {
        chunk.courierPost.group.userData.setQuestState(questState);
      }
    }
  }

  // Soft 2D radial collision resolution so traveler glides smoothly around solid walls & mountains
  resolveObstacles(pos, playerRadius = 0.34) {
    for (let pass = 0; pass < 2; pass++) {
      for (const chunk of this.chunks.values()) {
        if (!chunk.obstacles) continue;
        for (const ob of chunk.obstacles) {
          const dx = pos.x - ob.x;
          const dz = pos.z - ob.z;
          const minD = ob.r + playerRadius;
          const d2 = dx * dx + dz * dz;
          if (d2 > 0.00001 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const push = minD - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          }
        }
      }
    }
    return pos;
  }

  // 3D ray-sphere magnet picker for tall landmarks (alcoves, pull-tabs, courier postboxes)
  pickInteractiveByRay(ray) {
    const sph = new THREE.Sphere();
    const hitPt = new THREE.Vector3();
    let best = null;
    let bestDist = Infinity;

    for (const chunk of this.chunks.values()) {
      for (const pt of chunk.pullTabs) {
        if (pt.group.userData.pulled) continue;
        sph.set(new THREE.Vector3(pt.x, 0.35, pt.z), 1.35);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'tab', target: pt, walkX: pt.x, walkZ: pt.z + 0.55 };
          }
        }
      }
      if (chunk.courierPost) {
        const cp = chunk.courierPost;
        sph.set(new THREE.Vector3(cp.x, 0.55, cp.z), 1.45);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'courier', target: cp, walkX: cp.x - 0.55, walkZ: cp.z + 0.85 };
          }
        }
      }
      for (const rec of chunk.interactives) {
        if (rec.popup && rec.popup.progress < 0.7) continue;
        const radius = rec.type === 'waterfall' ? 2.25 : 1.85;
        const centerY = rec.type === 'waterfall' ? 1.05 : 0.85;
        sph.set(new THREE.Vector3(rec.x, centerY, rec.z), radius);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = {
              kind: 'alcove',
              target: rec,
              walkX: rec.doorX ?? rec.x,
              walkZ: rec.doorZ ?? (rec.z + 1.1)
            };
          }
        }
      }
    }
    return best;
  }

  findNearestPullTab(x, z, maxDist = 3.6) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const chunk of this.chunks.values()) {
      for (const pt of chunk.pullTabs) {
        if (pt.group.userData.pulled) continue;
        const d2 = (pt.x - x) ** 2 + (pt.z - z) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = pt;
        }
      }
    }
    return best;
  }

  activatePullTab(pt) {
    if (!pt || pt.group.userData.pulled) return false;
    pt.group.userData.pulled = true;
    this.pulledTabs++;
    this.audio.playPullTab();
    if (pt.onActivate) pt.onActivate();
    if (this.callbacks.onPullTabActivated) {
      this.callbacks.onPullTabActivated(pt);
    }
    return true;
  }

  checkUpdraftAt(x, z) {
    for (const chunk of this.chunks.values()) {
      for (const up of chunk.updrafts) {
        if (!up.active) continue;
        const d2 = (up.x - x) ** 2 + (up.z - z) ** 2;
        if (d2 <= up.radius * up.radius) return up;
      }
    }
    return null;
  }

  update(dt, time, playerPos, anchorZ, opts = {}) {
    this.updateClippingPlanes(anchorZ);

    const centerChunk = Math.round(anchorZ / CHUNK_LEN);
    const minC = centerChunk - 3;
    const maxC = centerChunk + 3;

    if (opts.immediate) {
      this.flushPendingChunks(centerChunk);
    } else {
      // Guarantee immediate core chunks around player have terrain + details ready
      for (let c = centerChunk - 1; c <= centerChunk + 1; c++) {
        if (!this.chunks.has(c)) this.buildChunk(c);
      }
      const playerChunk = this.chunks.get(centerChunk);
      if (playerChunk && playerChunk.stage < 1) {
        this.populateChunkDetails(playerChunk);
      }

      // Time-sliced progressive streaming for outer horizon chunks (ordered nearest-first, 3.2ms budget)
      const order = [];
      for (let c = minC; c <= maxC; c++) order.push(c);
      order.sort((a, b) => Math.abs(a - centerChunk) - Math.abs(b - centerChunk));

      const tStart = performance.now();
      let jobsDone = 0;
      for (const c of order) {
        let ch = this.chunks.get(c);
        if (!ch) {
          ch = this.buildChunk(c);
          jobsDone++;
        } else if (ch.stage < 1) {
          this.populateChunkDetails(ch);
          jobsDone++;
        }
        if (jobsDone > 0 && performance.now() - tStart > 3.2) break;
      }
    }

    for (const [idx, ch] of this.chunks.entries()) {
      if (idx < minC - 1 || idx > maxC + 1) {
        this.disposeChunk(ch);
        this.chunks.delete(idx);
      }
    }

    if (this.waveTime >= 0) {
      this.waveTime += dt;
      if (this.waveTime > 3.2) this.waveTime = -999;
    }

    let unfoldedCount = 0;
    let totalPopups = 0;
    let nearestLandmark = null;
    let nearestLandmarkD2 = 95;

    for (const chunk of this.chunks.values()) {
      for (const p of chunk.popups) {
        totalPopups++;
        const relZ = p.worldZ - anchorZ;

        let target = 1.0;
        if (!p.unlocked) {
          target = 0.0;
        } else if (relZ < -18.5) {
          target = Math.max(0, 1 - (-18.5 - relZ) / 4.8);
        } else if (relZ > 17.5) {
          target = Math.max(0, 1 - (relZ - 17.5) / 4.8);
        }

        if (this.waveTime >= 0 && p.unlocked) {
          const waveFront = Math.abs(p.worldZ - this.waveOriginZ) - this.waveTime * 18;
          if (Math.abs(waveFront) < 3.5) {
            const dip = Math.cos((waveFront / 3.5) * Math.PI * 0.5);
            target *= Math.max(0.12, 1 - dip * 0.85);
          }
        }

        // Smart Camera-to-Traveler Occlusion Ducking: if a tall mountain or tower stands directly
        // between the macro camera and the miniature traveler, gently bow it down so traveler stays visible!
        if (p.occluderRadius > 0 && opts.cameraPos) {
          const camPos = opts.cameraPos;
          const dzTotal = camPos.z - playerPos.z;
          const dzPopup = p.worldZ - playerPos.z;
          if (dzTotal > 2.0 && dzPopup > 0.35 && dzPopup < 9.5) {
            const u = dzPopup / dzTotal;
            const rayX = playerPos.x + (camPos.x - playerPos.x) * u;
            const latDist = Math.abs(p.worldX - rayX);
            if (latDist < p.occluderRadius) {
              const clearFactor = Math.max(0.22, (latDist / p.occluderRadius) * 0.65);
              target = Math.min(target, clearFactor);
            }
          }
        }

        target *= this.pageTurnFold;

        const prev = p.progress;
        const foldSpeed = this.pageTurnFold < 0.99 ? 14.5 : 6.8;
        p.progress += (target - p.progress) * Math.min(1, dt * foldSpeed);

        if (prev < 0.35 && p.progress >= 0.35 && Math.abs(relZ) < 23) {
          this.audio.playPaperFold(1.0 + (Math.abs(p.worldX) % 5) * 0.08, 0.04);
        }

        const eased = p.progress < 1
          ? 1 - Math.pow(1 - p.progress, 2.4)
          : 1;
        p.pivot.visible = eased > 0.015;
        p.pivot.rotation.x = (1 - eased) * (Math.PI * 0.48) * (relZ < 0 ? -1 : 1);
        p.pivot.scale.set(1, Math.max(0.02, eased), Math.max(0.18, eased));

        if (p.progress > 0.65) unfoldedCount++;

        if (p.landmarkNameEn) {
          const d2 = (p.worldX - playerPos.x) ** 2 + (p.worldZ - playerPos.z) ** 2;
          if (d2 < nearestLandmarkD2) {
            nearestLandmarkD2 = d2;
            nearestLandmark = p;
          }
        }
      }

      for (const node of chunk.animatedNodes) {
        node.userData.animate(time);
      }

      if (chunk.iceSheet) {
        chunk.iceSheet.userData.setBlend(this.winterBlend);
      }

      if (chunk.winterSanctuary) {
        const ws = chunk.winterSanctuary;
        ws.group.userData.update(time, this.winterBlend);
        if (this.winterBlend > 0.65 && !ws.group.userData.collected) {
          const d2 = (ws.x - playerPos.x) ** 2 + (ws.z - playerPos.z) ** 2;
          if (d2 < 3.4) {
            ws.group.userData.collected = true;
            this.collectedRelics += 3;
            if (this.callbacks.onWinterSanctuaryVisited) {
              this.callbacks.onWinterSanctuaryVisited(ws);
            }
          }
        }
      }

      if (chunk.summerIsland) {
        const si = chunk.summerIsland;
        si.group.userData.update(time, this.summerBlend, si.seed);
        if (this.summerBlend > 0.65) {
          const d2 = (si.x - playerPos.x) ** 2 + (si.y - playerPos.y) ** 2 + (si.z - playerPos.z) ** 2;
          if (d2 < 3.8) {
            const firstVisit = !si.group.userData.collected;
            if (firstVisit) {
              si.group.userData.collected = true;
              this.collectedRelics += 3;
            }
            if (this.callbacks.onSummerRingPassed) {
              this.callbacks.onSummerRingPassed(si, firstVisit);
            }
          }
        }
      }

      for (const fb of chunk.floatingBoats) {
        fb.group.position.x = fb.baseX + Math.sin(time * 1.5 + fb.phase) * 0.16;
        fb.group.position.y = (-0.34 + this.winterBlend * 0.045) + Math.cos(time * 2.3 + fb.phase) * 0.015 * (1 - this.winterBlend);
      }

      for (const pt of chunk.pullTabs) {
        pt.group.userData.update(dt, time);
      }

      for (const up of chunk.updrafts) {
        up.spiral.userData.animate(time, up.active);
      }

      for (const l of chunk.lanterns) {
        if (!l.group.userData.isLit) {
          const d2 = (l.x - playerPos.x) ** 2 + (l.z - playerPos.z) ** 2;
          if (d2 < 6.5) {
            if (l.group.userData.ignite()) {
              this.litLanterns++;
              this.audio.playLanternIgnite(this.litLanterns);
              if (this.callbacks.onLanternLit) this.callbacks.onLanternLit(this.litLanterns);
            }
          }
        }
      }

      for (const rel of chunk.relics) {
        if (rel.collected) continue;
        const relZ = Math.abs(rel.z - anchorZ);
        rel.group.visible = relZ < 23.5;
        if (!rel.group.visible) continue;
        rel.group.userData.animate(time, rel.seed);

        const d2 =
          (rel.x - playerPos.x) ** 2 +
          (rel.y - (playerPos.y + 0.5)) ** 2 +
          (rel.z - playerPos.z) ** 2;
        if (d2 < 1.6) {
          rel.collected = true;
          rel.group.visible = false;
          this.collectedRelics++;
          this.audio.playLanternIgnite(this.collectedRelics + 2);
          if (this.callbacks.onRelicCollected) this.callbacks.onRelicCollected(this.collectedRelics);
        }
      }

      for (const w of chunk.wonders) {
        if (this.discoveredWonders.has(w.id)) continue;
        const d2 = (w.x - playerPos.x) ** 2 + (w.z - playerPos.z) ** 2;
        if (d2 < w.radius * w.radius) {
          this.discoveredWonders.add(w.id);
          this.audio.playWonderStamp();
          const info = WONDERS_CATALOG.find((item) => item.id === w.id);
          if (info && this.callbacks.onWonderDiscovered) {
            this.callbacks.onWonderDiscovered(info, this.discoveredWonders.size);
          }
        }
      }
    }

    const activeChapter = CHAPTERS[getChapterIndexForChunk(Math.round(playerPos.z / CHUNK_LEN))];

    return {
      unfoldedCount,
      totalPopups,
      activeChapter,
      nearestLandmark,
      pooledGeometries: getPooledGeometryCount()
    };
  }
}
