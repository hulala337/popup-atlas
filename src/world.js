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
    mountainPalette: [0x78b07e, 0xf0ba5c, 0xe58264, 0x68a389, 0x8cbd78, 0x99c9bf],
    snowCapped: false,
    trees: ['pine', 'moss', 'sakura', 'ginkgo', 'pine']
  },
  {
    id: 1,
    titleEn: 'Chapter II · Sunlit Windmill Meadow',
    titleZh: '第二章 · 暖阳风车花野',
    lightingPreset: 1,
    mountainPalette: [0xf4c762, 0x8cc276, 0xeb926b, 0x82b4cf, 0x72ab78, 0xf2b06d],
    snowCapped: false,
    trees: ['ginkgo', 'moss', 'sakura', 'ginkgo', 'pine']
  },
  {
    id: 2,
    titleEn: 'Chapter III · Rosy Viaduct Waterway',
    titleZh: '第三章 · 桃霞虹桥水乡',
    lightingPreset: 2,
    mountainPalette: [0xf09872, 0xd48b94, 0x88a2c7, 0xf4bc6a, 0x6e90b5, 0xe6846e],
    snowCapped: false,
    trees: ['maple', 'sakura', 'ginkgo', 'pine', 'maple']
  },
  {
    id: 3,
    titleEn: 'Chapter IV · Clear Alpine Citadel',
    titleZh: '第四章 · 晴雪云冠圣城',
    lightingPreset: 3,
    mountainPalette: [0x8ec0d8, 0xb0d6e6, 0x74ada6, 0x9ab8d4, 0x7da89f, 0xc6e0eb],
    snowCapped: true,
    trees: ['frost', 'pine', 'frost', 'sakura', 'ginkgo']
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
export const ATLAS_SEED_STR = RAW_SEED || '';
const SEED_PHASE = ATLAS_SEED_STR
  ? [...ATLAS_SEED_STR].reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 17), 0) * 0.137
  : 0;

function seeded(n) {
  const x = Math.sin((n + SEED_PHASE) * 91.3458 + 17.23) * 47453.5453;
  return x - Math.floor(x);
}

// Graceful miniature meandering river centerline inside BOOK_WIDTH = 38
export function getRiverCenterX(z) {
  return Math.sin(z * 0.085 + SEED_PHASE * 0.4) * 3.1 + Math.cos(z * 0.042 + 0.7 + SEED_PHASE * 0.25) * 1.6 + 1.9;
}

export function getRiverHalfWidth(z) {
  return 1.52 + Math.sin(z * 0.12 + 1.2) * 0.24;
}

// Delicate miniature cobblestone path hugging the left bank
export function getRoadCenterX(z) {
  return getRiverCenterX(z) - getRiverHalfWidth(z) - 1.38 + Math.sin(z * 0.18) * 0.20;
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

    // Soft Layered Watercolor Meadow Turf Pads on Left & Right Folio Wings (cuts white glare & adds lush depth!)
    for (let p = 0; p < 4; p++) {
      const pz = zMax - (p + 0.5) * (CHUNK_LEN / 4);
      const isLeft = p % 2 === 0;
      const rCx = getRiverCenterX(pz);
      const rHw = getRiverHalfWidth(pz);
      const roadX = getRoadCenterX(pz);
      const px = isLeft
        ? Math.max(-halfW + 4.2, roadX - 3.6 - seeded(chunkIdx * 11 + p) * 3.8)
        : Math.min(halfW - 4.2, rCx + rHw + 3.2 + seeded(chunkIdx * 17 + p) * 3.6);
      const turf = new THREE.Mesh(this.sharedTurfGeo, this.clippedTurfMats[(Math.abs(chunkIdx) + p) % 3]);
      const sx = 3.2 + seeded(chunkIdx * 7 + p) * 2.1;
      const sz = 2.6 + seeded(chunkIdx * 5 + p * 3) * 1.6;
      turf.scale.set(sx, 1, sz);
      turf.position.set(px, 0.061, pz);
      turf.rotation.y = seeded(chunkIdx + p * 2.3) * Math.PI;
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

    // Delicate Paper Water Ripples & Tiny Drifting Origami Boats / Lotus Boats
    for (let r = 0; r < 5; r++) {
      const rz = zMax - (r + 0.5) * (CHUNK_LEN / 5);
      const rx = getRiverCenterX(rz) + (seeded(chunkIdx * 13 + r) - 0.5) * 0.75;
      const ripple = new THREE.Mesh(
        this.sharedRippleGeo,
        this.clippedCutRim
      );
      ripple.position.set(rx, -0.36, rz);
      ripple.rotation.y = (getRiverCenterX(rz - 1) - getRiverCenterX(rz + 1)) * 0.4;
      chunkGroup.add(ripple);

      if (r === 2) {
        const rl = new THREE.Group();
        rl.position.set(rx + 0.3, -0.34, rz);
        const hull = new THREE.Mesh(this.sharedSkiffHullGeo, this.mats.snowCap);
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(0.8, 1, 0.45);
        const sail = new THREE.Mesh(this.sharedSkiffSailGeo, this.mats.crimsonTab);
        sail.position.y = 0.09;
        rl.add(hull, sail);
        chunkGroup.add(rl);
        floatingBoats.push({ group: rl, baseX: rx + 0.3, phase: r * 1.7 + chunkIdx });
      }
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
    const SUB_VIGNETTES_BY_LOCAL = [
      { side: -1, type: 'tea_pavilion', style: 'stepping', zh: '子分支 · 樱花曲水茶亭', en: 'Sakura Brook Tea Pavilion' },
      { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 山涧三叠飞瀑', en: 'Three-Tier Paper Waterfall' },
      { side: -1, type: 'woodland_booknook', style: 'boardwalk', zh: '子分支 · 古树秋千书屋', en: 'Woodland Swing & Book Nook' },
      { side:  1, type: 'flower_terraces', style: 'stepping', zh: '子分支 · 叠层梯田蜂箱', en: 'Terraced Flower Apiary' },
      { side: -1, type: 'glider_belvedere', style: 'boardwalk', zh: '子分支 · 云崖鲤鱼旗台', en: 'Koinobori Cliff Belvedere' },
      { side:  1, type: 'waterfall',    style: 'stepping', zh: '子分支 · 晴岚叠纸溪瀑', en: 'Sunlit Cascade Brook' },
      { side: -1, type: 'bamboo_grove', style: 'stepping', zh: '子分支 · 翠竹添水唐臼', en: 'Bamboo Shishi-Odoshi Grove' },
      { side:  1, type: 'mountain_shrine', style: 'stepping', zh: '子分支 · 隐世鸟居石祠', en: 'Mountain Torii Stone Shrine' },
      { side: -1, type: 'tea_pavilion', style: 'boardwalk', zh: '子分支 · 桃霞临水茶寮', en: 'Rosy Dusk Tea Arbor' },
      { side:  1, type: 'waterfall',    style: 'boardwalk', zh: '子分支 · 霜林三叠冰瀑', en: 'Alpine Three-Tier Cascade' },
      { side:  1, type: 'glider_belvedere', style: 'stepping', zh: '子分支 · 晴雪观星露台', en: 'Alpine Starlight Belvedere' },
      { side: -1, type: 'mountain_shrine', style: 'boardwalk', zh: '子分支 · 云松绘马石祠', en: 'Cloud-Pine Ema Shrine' }
    ];
    const subSpec = SUB_VIGNETTES_BY_LOCAL[localIdx % SUB_VIGNETTES_BY_LOCAL.length];
    const hasLeftAlcove = chunkIdx <= 0 && subSpec.side < 0;
    const hasRightAlcove = chunkIdx <= 0 && subSpec.side > 0;

    // ------------------------------------------------------------------------
    // C. MULTI-CLUSTER LAYERED MOUNTAIN RANGES ON LEFT & RIGHT FOLIO WINGS
    //    (Placed behind sub-branch alcoves in camera Z so alcoves & paths are NEVER occluded!)
    // ------------------------------------------------------------------------
    const leftMtnX = hasLeftAlcove
      ? -halfW + 3.0 + seeded(chunkIdx * 3.1) * 0.8
      : -halfW + 3.8 + seeded(chunkIdx * 3.1) * 1.4;
    const leftMtnZ = hasLeftAlcove ? zMid - 4.35 : zMid - 1.0;
    const leftMtn = createLayeredMountainRange(this.mats, {
      layers: 6,
      width: hasLeftAlcove ? 9.2 : 10.2,
      height: 5.4 + seeded(chunkIdx * 7.3) * 2.0,
      palette: chapter.mountainPalette,
      snowCapped: chapter.snowCapped
    });
    addPopup(leftMtn, leftMtnX, leftMtnZ, { rotY: 0.14, occluderRadius: 3.1 });
    obstacles.push({ x: leftMtnX, z: leftMtnZ, r: 1.85 });

    // Secondary smaller foothill cluster only on chunks without a left-wing alcove path!
    if (!hasLeftAlcove && Math.abs(chunkIdx) % 2 === 0) {
      const fhX = leftMtnX + 3.8;
      const fhZ = zMid + 2.8;
      const foothill = createLayeredMountainRange(this.mats, {
        layers: 4,
        width: 6.4,
        height: 3.4 + seeded(chunkIdx * 4.1) * 1.2,
        palette: chapter.mountainPalette,
        snowCapped: false
      });
      addPopup(foothill, fhX, fhZ, { rotY: 0.08, occluderRadius: 2.3 });
      obstacles.push({ x: fhX, z: fhZ, r: 1.45 });
    }

    const rightRiverClear = getRiverCenterX(zMid) + getRiverHalfWidth(zMid) + 4.2;
    if (rightRiverClear < halfW - 2.2) {
      const rightMtnX = hasRightAlcove
        ? Math.min(halfW - 3.0, rightRiverClear + 3.1)
        : Math.min(halfW - 3.6, rightRiverClear + 2.4);
      const rightMtnZ = hasRightAlcove ? zMid - 4.35 : zMid + 0.8;
      const rightMtn = createLayeredMountainRange(this.mats, {
        layers: 6,
        width: hasRightAlcove ? 8.8 : 9.4,
        height: 5.0 + seeded(chunkIdx * 5.9) * 1.8,
        palette: chapter.mountainPalette,
        snowCapped: chapter.snowCapped
      });
      addPopup(rightMtn, rightMtnX, rightMtnZ, { rotY: -0.16, occluderRadius: 3.0 });
      obstacles.push({ x: rightMtnX, z: rightMtnZ, r: 1.8 });
    }

    // ------------------------------------------------------------------------
    // D. CHAPTER MONUMENTS, HAMLETS, PIERS, BRIDGES & PULL-TAB PUZZLES
    // ------------------------------------------------------------------------
    const riverMidX = getRiverCenterX(zMid);
    const riverHalfW = getRiverHalfWidth(zMid);

    if (chunkIdx === 1) {
      const brSpan = (riverHalfW + 0.85) * 2;
      const br = createArchedBridge(this.maps, this.mats, brSpan, 1.32);
      addPopup(br, riverMidX, zMid, { rotY: Math.PI / 2 });
      bridges.push({ x: riverMidX, z: zMid, spanX: brSpan * 0.5, halfZ: 0.75, archH: 0.78 });
    } else if (chunkIdx === 0 || localIdx === 0) {
      // OPENING MINIATURE HAMLET: Watermill Workshop + Annex Cottage + Pier + Fence + Arch Bridge!
      const millX = riverMidX - riverHalfW - 1.55;
      const mill = createWatermillCottage(this.maps, this.mats, { wheelSide: 1 });
      addPopup(mill, millX, zMid + 1.6, {
        rotY: 0.10,
        nameEn: 'Watermill Paper Workshop',
        nameZh: '雕花水车木坊',
        occluderRadius: 2.1
      });
      wonders.push({ id: 'watermill', x: millX, z: zMid + 1.6, radius: 4.2 });
      obstacles.push({ x: millX, z: zMid + 1.6, r: 1.24 });

      // Cozy riverside garden fence & flowers beside watermill
      const fence = createFenceAndFlowers(this.mats, chunkIdx + 1);
      addPopup(fence, millX - 1.6, zMid + 2.8, { rotY: 0.18 });

      // Wooden pier on opposite celadon riverbank
      const pier = createWoodenPier(this.mats);
      addPopup(pier, riverMidX + riverHalfW + 0.55, zMid + 1.8, { rotY: -Math.PI / 2 });

      // Second small slate-roofed cottage across the bridge!
      const annex = createWatermillCottage(this.maps, this.mats, {
        hasWheel: false,
        roofMat: this.mats.roofSlate
      });
      annex.scale.setScalar(0.82);
      const annexX = riverMidX + riverHalfW + 2.3;
      addPopup(annex, annexX, zMid - 1.2, { rotY: -0.22, occluderRadius: 1.8 });
      obstacles.push({ x: annexX, z: zMid - 1.2, r: 1.05 });

      const brZ = zMid - 2.6;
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
    } else if (localIdx === 1 || localIdx === 2) {
      const shrineZ = zMid;
      const shrineX = getRiverCenterX(shrineZ);
      const bridgeSpan = (getRiverHalfWidth(shrineZ) + 0.85) * 2;
      const secretBridge = createArchedBridge(this.maps, this.mats, bridgeSpan, 1.32);
      const bridgePopup = addPopup(secretBridge, shrineX, shrineZ, {
        rotY: Math.PI / 2,
        lockedUntilPull: localIdx === 1,
        nameEn: 'Pull-Tab Folding Footbridge',
        nameZh: '抽拉机关折纸桥'
      });

      if (localIdx === 1) {
        const tabX = shrineX - bridgeSpan * 0.5 - 1.35;
        const tab = createPullTabMechanism(this.maps, this.mats);
        addPopup(tab, tabX, shrineZ + 1.0, { rotY: 0 });
        pullTabs.push({
          group: tab,
          x: tabX,
          z: shrineZ + 1.0,
          promptEn: 'Press [E] or Click Pull-Tab · Unfold River Bridge',
          promptZh: '按 [E] 或点击红金拉环 · 展开跨河折纸拱桥',
          onActivate: () => {
            bridgePopup.unlocked = true;
            bridges.push({ x: shrineX, z: shrineZ, spanX: bridgeSpan * 0.5, halfZ: 0.75, archH: 0.78 });
          }
        });
      } else {
        bridges.push({ x: shrineX, z: shrineZ, spanX: bridgeSpan * 0.5, halfZ: 0.75, archH: 0.78 });
        const rightCottage = createWatermillCottage(this.maps, this.mats, {
          wheelSide: -1,
          roofMat: this.mats.roofSlate
        });
        const rcX = shrineX + getRiverHalfWidth(shrineZ) + 1.65;
        addPopup(rightCottage, rcX, zMid - 1.0, { rotY: -0.15, occluderRadius: 2.0 });
        obstacles.push({ x: rcX, z: zMid - 1.0, r: 1.2 });
      }
    } else if (localIdx === 3 || localIdx === 5) {
      // CHAPTER II: Miniature Highland Windmill + Garden Fence + Updraft!
      const wmX = riverMidX - riverHalfW - 2.65;
      const windmill = createHighlandWindmill(this.maps, this.mats);
      windmill.userData.spinSpeed = localIdx === 3 ? 0.25 : 1.35;
      addPopup(windmill, wmX, zMid, {
        rotY: 0.26,
        nameEn: 'Highland Lattice Windmill',
        nameZh: '高塔四翼大风车',
        occluderRadius: 2.4
      });
      wonders.push({ id: 'windmill', x: wmX, z: zMid, radius: 4.5 });
      obstacles.push({ x: wmX, z: zMid, r: 1.42 });

      const fence = createFenceAndFlowers(this.mats, chunkIdx + 3);
      addPopup(fence, wmX - 1.4, zMid + 1.9, { rotY: 0.15 });

      const updraftX = wmX + 1.95;
      const updraftZ = zMid + 1.6;
      const spiral = createUpdraftSpiral(this.mats);
      const spiralGroup = new THREE.Group();
      spiralGroup.position.set(updraftX, 0.08, updraftZ);
      spiralGroup.add(spiral);
      chunkGroup.add(spiralGroup);

      const updraftObj = {
        x: updraftX,
        z: updraftZ,
        radius: 1.75,
        active: localIdx !== 3,
        spiral
      };
      updrafts.push(updraftObj);

      if (localIdx === 3) {
        const tab = createPullTabMechanism(this.maps, this.mats);
        addPopup(tab, wmX + 1.6, zMid + 2.9, { rotY: 0.15 });
        pullTabs.push({
          group: tab,
          x: wmX + 1.6,
          z: zMid + 2.9,
          promptEn: 'Press [E] · Pull Windmill Tab to Unleash Sky Updraft!',
          promptZh: '按 [E] 抽拉风车机关 · 唤醒上升纸风流（可展开滑翔翼）',
          onActivate: () => {
            windmill.userData.spinSpeed = 1.65;
            updraftObj.active = true;
          }
        });
      }
    } else if (localIdx === 4) {
      const brSpan = (riverHalfW + 0.85) * 2;
      const br = createArchedBridge(this.maps, this.mats, brSpan, 1.36);
      addPopup(br, riverMidX, zMid + 1.4, { rotY: Math.PI / 2 });
      bridges.push({ x: riverMidX, z: zMid + 1.4, spanX: brSpan * 0.5, halfZ: 0.75, archH: 0.78 });

      const spiral = createUpdraftSpiral(this.mats);
      const sg = new THREE.Group();
      sg.position.set(riverMidX - riverHalfW - 1.7, 0.08, zMid - 1.0);
      sg.add(spiral);
      chunkGroup.add(sg);
      updrafts.push({ x: riverMidX - riverHalfW - 1.7, z: zMid - 1.0, radius: 1.85, active: true, spiral });
      wonders.push({ id: 'skyglider', x: riverMidX - riverHalfW - 1.7, z: zMid - 1.0, radius: 4.5 });

      for (let s = 0; s < 3; s++) {
        const skyRelic = createOrigamiStarRelic(this.maps, this.mats);
        const sy = 3.1 + s * 0.65;
        const sz = zMid - s * 2.6;
        skyRelic.position.set(riverMidX - 1.2 + s * 0.75, sy, sz);
        chunkGroup.add(skyRelic);
        relics.push({ group: skyRelic, x: riverMidX - 1.2 + s * 0.75, y: sy, z: sz, collected: false, seed: s * 1.9 });
      }
    } else if (localIdx === 6 || localIdx === 8) {
      // CHAPTER III: Miniature Three-Arch Canyon Viaduct centered cleanly over river!
      const viaduct = createGrandViaduct(this.maps, this.mats);
      addPopup(viaduct, riverMidX, zMid, {
        rotY: 0,
        nameEn: 'Three-Arch Canyon Viaduct',
        nameZh: '桃霞三孔高架桥'
      });
      wonders.push({ id: 'viaduct', x: riverMidX, z: zMid, radius: 5.5 });
      // Solid piers collide while the 3 grand arches stay open for walking/boating!
      const vScale = MINI_SCALE * 1.04;
      [-9.6, -3.2, 3.2, 9.6].forEach((px) => {
        obstacles.push({ x: riverMidX + px * vScale, z: zMid, r: 0.68 });
      });
    } else if (localIdx === 7) {
      // CHAPTER III: Miniature Five-Tier Pagoda + Courtyard Lantern Ring!
      const pagX = riverMidX - riverHalfW - 3.1;
      const pagoda = createLanternPagoda(this.maps, this.mats);
      addPopup(pagoda, pagX, zMid, {
        rotY: 0.2,
        nameEn: 'Five-Tier Eave Pagoda',
        nameZh: '五重飞檐晴霞塔',
        occluderRadius: 2.5
      });
      wonders.push({ id: 'pagoda', x: pagX, z: zMid, radius: 4.8 });
      obstacles.push({ x: pagX, z: zMid, r: 1.36 });

      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const lx = pagX + Math.cos(a) * 2.25;
        const lz = zMid + Math.sin(a) * 2.25;
        const lamp = createStreetLantern(this.maps, this.mats, false);
        addPopup(lamp, lx, lz, { rotY: -a });
        lanterns.push({ group: lamp, x: lx, z: lz });
      }
    } else if (localIdx === 9) {
      // CHAPTER IV: Miniature Celestial Armillary Observatory + Updraft!
      const obsX = riverMidX - riverHalfW - 2.9;
      const obs = createAstrolabeObservatory(this.maps, this.mats);
      addPopup(obs, obsX, zMid, {
        rotY: 0.15,
        nameEn: 'Celestial Armillary Observatory',
        nameZh: '浑天星象观星台',
        occluderRadius: 2.3
      });
      wonders.push({ id: 'astrolabe', x: obsX, z: zMid, radius: 4.6 });
      obstacles.push({ x: obsX, z: zMid, r: 1.5 });

      const spiral = createUpdraftSpiral(this.mats);
      const sg = new THREE.Group();
      sg.position.set(obsX + 2.2, 0.08, zMid + 1.5);
      sg.add(spiral);
      chunkGroup.add(sg);
      updrafts.push({ x: obsX + 2.2, z: zMid + 1.5, radius: 1.8, active: true, spiral });
    } else if (localIdx === 10 || localIdx === 11) {
      // CHAPTER IV: Miniature Cloud-Crown Grand Paper Citadel (Full spires fit inside view!)
      const citX = riverMidX - riverHalfW - 3.85;
      const citadel = createCloudCrownCitadel(this.maps, this.mats);
      addPopup(citadel, citX, zMid, {
        rotY: 0.12,
        nameEn: 'Cloud-Crown Paper Citadel',
        nameZh: '云冠立体中心圣殿',
        occluderRadius: 3.1
      });
      wonders.push({ id: 'citadel', x: citX, z: zMid, radius: 5.8 });
      obstacles.push({ x: citX, z: zMid, r: 2.15 });

      const brSpan = (riverHalfW + 0.9) * 2;
      const royalBridge = createArchedBridge(this.maps, this.mats, brSpan, 1.42);
      const rbPopup = addPopup(royalBridge, riverMidX, zMid + 1.8, {
        rotY: Math.PI / 2,
        lockedUntilPull: localIdx === 10
      });
      if (localIdx === 10) {
        const tab = createPullTabMechanism(this.maps, this.mats);
        addPopup(tab, riverMidX - brSpan * 0.5 - 1.35, zMid + 2.8, { rotY: 0 });
        pullTabs.push({
          group: tab,
          x: riverMidX - brSpan * 0.5 - 1.35,
          z: zMid + 2.8,
          promptEn: 'Press [E] · Unfold Royal Citadel Bridge',
          promptZh: '按 [E] 抽拉圣殿机关 · 展开皇家护城折纸桥',
          onActivate: () => {
            rbPopup.unlocked = true;
            bridges.push({ x: riverMidX, z: zMid + 1.8, spanX: brSpan * 0.5, halfZ: 0.78, archH: 0.78 });
          }
        });
      } else {
        bridges.push({ x: riverMidX, z: zMid + 1.8, spanX: brSpan * 0.5, halfZ: 0.78, archH: 0.78 });
      }
    }

    // ------------------------------------------------------------------------
    // E. MAIN ARTERY MICRO-ARCHITECTURE & SUB-BRANCH SECRET VIGNETTES!
    // ------------------------------------------------------------------------
    // 1. Main River Micro-Life: Lotus & Swimming Origami Koi + Mid-Stream Bonsai/Heron Islets
    const lotusZ = zMax - 2.2;
    const lotusRx = getRiverCenterX(lotusZ);
    if (!bridges.some((b) => Math.abs(b.z - lotusZ) < 1.5)) {
      const lotusKoi = createLotusAndKoiCluster(this.mats, chunkIdx * 5.3 + 1.1);
      lotusKoi.position.set(lotusRx - 0.28, -0.35, lotusZ);
      chunkGroup.add(lotusKoi);
      if (lotusKoi.userData?.animate) animatedNodes.push(lotusKoi);
    }

    if (Math.abs(chunkIdx) % 2 === 1) {
      const isletZ = zMin + 2.4;
      if (!bridges.some((b) => Math.abs(b.z - isletZ) < 1.8) && localIdx !== 6 && localIdx !== 8) {
        const islet = createRiverIslet(this.mats, chunkIdx * 7.7);
        addPopup(islet, getRiverCenterX(isletZ), isletZ, {
          y: -0.36,
          rotY: seeded(chunkIdx * 2.9) * 0.5 - 0.25,
          nameEn: 'Bonsai & Origami Heron Islet',
          nameZh: '河心盆景白鹭洲'
        });
      }
    }

    // 2. Main Artery Waterfront & Post-Road Craft Details (Stone Quays, Parasol Benches, Willows, Reeds)
    const reedZ1 = zMax - 4.2;
    const reed1 = createRiversideReedsAndRocks(this.mats, chunkIdx * 3.1);
    addPopup(reed1, getRiverCenterX(reedZ1) + getRiverHalfWidth(reedZ1) + 0.42, reedZ1, {
      rotY: seeded(chunkIdx * 4.4) * Math.PI
    });

    const reedZ2 = zMin + 3.1;
    const reed2 = createRiversideReedsAndRocks(this.mats, chunkIdx * 6.7 + 2);
    addPopup(reed2, getRiverCenterX(reedZ2) - getRiverHalfWidth(reedZ2) - 0.44, reedZ2, {
      rotY: seeded(chunkIdx * 8.1) * Math.PI
    });

    // Graceful Weeping Paper Willow leaning beside the river
    const willowZ = zMax - 7.8;
    const willowSide = chunkIdx % 2 === 0 ? 1 : -1;
    const willowX = willowSide > 0
      ? getRiverCenterX(willowZ) + getRiverHalfWidth(willowZ) + 0.95
      : getRiverCenterX(willowZ) - getRiverHalfWidth(willowZ) - 0.85;
    if (Math.abs(willowX - getRoadCenterX(willowZ)) > 1.1) {
      const willow = createWeepingWillow(this.mats, 0.92 + seeded(chunkIdx * 9.3) * 0.22);
      addPopup(willow, willowX, willowZ, { rotY: willowSide > 0 ? -0.4 : 0.4 });
    }

    // Stone Quay Courtyard or Roadside Milestone & Parasol Bench along Main Branch
    if (localIdx === 2 || localIdx === 8) {
      const quayZ = zMid + 2.8;
      const quayX = getRiverCenterX(quayZ) + getRiverHalfWidth(quayZ) + 1.55;
      if (quayX < halfW - 2.8) {
        const quay = createStoneQuayPlaza(this.mats, Math.abs(chunkIdx) % 3);
        addPopup(quay, quayX, quayZ, {
          rotY: -Math.PI / 2,
          nameEn: 'Stone Quay & Windlass Well',
          nameZh: '青石河埠古井坊'
        });
      }
    } else {
      const benchZ = zMin + 2.6;
      const benchX = getRoadCenterX(benchZ) - 1.05;
      const bench = createMilestoneAndBench(this.mats, Math.abs(chunkIdx) + 1);
      addPopup(bench, benchX, benchZ, { rotY: 0.32 });
    }

    // 2b. SEASONAL REALMS (Winter Frost-Lotus Sanctuary & Summer Cloud Archipelago)
    //     + CROSS-CHAPTER WISH-BOAT COURIER DOCK (Chapter III Riverfront!)
    if (Math.abs(chunkIdx) % 2 === 0 && chunkIdx < 0) {
      const frostZ = zMin + 3.0;
      if (!bridges.some((b) => Math.abs(b.z - frostZ) < 2.2) && localIdx !== 6 && localIdx !== 8) {
        const frostX = getRiverCenterX(frostZ);
        const sanct = createWinterFrostSanctuary(this.mats);
        sanct.position.set(frostX, -0.285, frostZ);
        sanct.userData.update(0, this.winterBlend);
        chunkGroup.add(sanct);
        chunkData.winterSanctuary = { group: sanct, x: frostX, z: frostZ };
      }
    }
    if (Math.abs(chunkIdx) % 2 === 1 && chunkIdx <= 0) {
      const skyZ = zMid - 1.2;
      const skyX = getRiverCenterX(skyZ) - 0.5;
      const skyY = 4.45;
      const island = createSummerCloudIsland(this.mats);
      island.position.set(skyX, skyY, skyZ);
      island.userData.update(0, this.summerBlend, chunkIdx * 1.9);
      chunkGroup.add(island);
      chunkData.summerIsland = { group: island, x: skyX, y: skyY + 0.52, z: skyZ, seed: chunkIdx * 1.9 };
    }
    if (chunkIdx < 0 && (localIdx === 6 || localIdx === 8)) {
      const cZ = zMid + 3.6;
      const cX = getRiverCenterX(cZ) - getRiverHalfWidth(cZ) - 0.62;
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

    // 3. SUB-BRANCHES (子分支：十字分岔汀步/木栈支路、三叠折纸飞瀑与六大侧翼秘境!)
    if (chunkIdx <= 0) {
      const forkZ = zMid + 3.4;
      const destZ = zMid - 1.8;
      const roadForkX = getRoadCenterX(forkZ);

      if (subSpec.side < 0) {
        // LEFT-WING SUB-BRANCH forking directly off the Main Cobblestone Post-Road!
        const destX = Math.max(-halfW + 4.4, -9.2 - seeded(chunkIdx * 5.1) * 1.2);
        if (Math.abs(destX - roadForkX) > 2.6) {
          // Crossroads signpost right at the Main-to-Sub-Branch junction!
          const signpost = createCrossroadsSignpost(this.mats, Math.abs(chunkIdx) % 3);
          addPopup(signpost, roadForkX - 0.68, forkZ + 0.52, { rotY: 0.45 });

          // Curved Stepping-Stone or Slatted Boardwalk Sub-Branch Path
          const midX = (roadForkX + destX) * 0.5;
          const midZ = (forkZ + destZ) * 0.5 + 0.7;
          const branchPath = createSubBranchPath(
            this.mats,
            [
              new THREE.Vector3(roadForkX - 0.42, 0.064, forkZ),
              new THREE.Vector3(midX, 0.064, midZ),
              new THREE.Vector3(destX + 1.05, 0.064, destZ + 0.4)
            ],
            subSpec.style,
            this.clipPlanes
          );
          chunkGroup.add(branchPath);

          const vig = createSubBranchVignette(this.mats, subSpec.type, Math.abs(chunkIdx) * 3.7 + 1);
          const vigItem = addPopup(vig, destX, destZ, {
            rotY: 0.28,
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
            rotY: 0.28,
            pivot: vigItem.pivot,
            popup: vigItem,
            animatedNodes,
            nameZh: subSpec.zh,
            nameEn: subSpec.en
          });

          if (subSpec.type === 'tea_pavilion' || subSpec.type === 'flower_terraces') {
            const bflies = createFlutteringButterflies(this.mats, chunkIdx * 2.3);
            bflies.position.set(destX + 0.3, 0.55, destZ + 0.4);
            chunkGroup.add(bflies);
            if (bflies.userData?.animate) animatedNodes.push(bflies);
          }

          // Reward exploration of Sub-Branches with a crisp Folded Gold Origami Star!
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
        // RIGHT-WING SUB-BRANCH across the river (Tributary Waterfall or Scenic Alcove!)
        const rightBankX = getRiverCenterX(forkZ) + getRiverHalfWidth(forkZ) + 0.9;
        const destX = Math.min(halfW - 4.2, rightBankX + 4.4 + seeded(chunkIdx * 6.3) * 1.1);
        if (destX - rightBankX > 2.2) {
          const branchPath = createSubBranchPath(
            this.mats,
            [
              new THREE.Vector3(rightBankX, 0.064, forkZ - 0.6),
              new THREE.Vector3((rightBankX + destX) * 0.5, 0.064, (forkZ + destZ) * 0.5),
              new THREE.Vector3(destX - 1.0, 0.064, destZ + 0.35)
            ],
            subSpec.style,
            this.clipPlanes
          );
          chunkGroup.add(branchPath);

          const rightNode = subSpec.type === 'waterfall'
            ? createTributaryWaterfall(this.mats, 1)
            : createSubBranchVignette(this.mats, subSpec.type, Math.abs(chunkIdx) * 4.3 + 2);

          const rightRotY = -0.35;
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
            // Wish-boat route down the three tiers (vignette-local, world units)
            const cascadeLocal = [
              [0, 1.95, -0.74], [0, 1.47, -0.46], [0, 1.47, -0.31],
              [0, 0.86, -0.11], [0, 0.85, 0.0], [0.04, 0.14, 0.26],
              [0.02, 0.12, 0.6], [0, 0.11, 0.92]
            ];
            rec.cascadePoints = cascadeLocal.map(([lx, ly, lz]) => vignetteToWorld(destX, destZ, rightRotY, lx, ly, lz));

            // Paper rill: splash lagoon -> main river (kept on the near side of the branch path)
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
            const bflies = createFlutteringButterflies(this.mats, chunkIdx * 4.1);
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
    // F. DENSE MINIATURE BOTANICAL GROVES (Collision-free spacing!)
    // ------------------------------------------------------------------------
    const occupiedSpots = popups.map((p) => ({ x: p.worldX, z: p.worldZ, r: 2.05 }));
    rillSpots.forEach((p) => occupiedSpots.push({ x: p.x, z: p.z, r: 1.0 }));

    for (let t = 0; t < 18; t++) {
      const tz = zMax - (t + 0.5) * (CHUNK_LEN / 18);
      const rCx = getRiverCenterX(tz);
      const rHw = getRiverHalfWidth(tz) + 0.95;
      const roadX = getRoadCenterX(tz);

      const side = t % 2 === 0 ? -1 : 1;
      let tx = side < 0
        ? -halfW + 1.8 + seeded(chunkIdx * 31 + t * 7) * 11.2
        : rCx + rHw + 0.85 + seeded(chunkIdx * 29 + t * 11) * 9.5;

      if (tx > halfW - 1.6) tx = halfW - 1.8 - seeded(t * 19) * 3.8;
      if (Math.abs(tx - rCx) < rHw + 0.55) continue;
      if (Math.abs(tx - roadX) < 1.08) continue;

      const tooClose = occupiedSpots.some((o) => Math.hypot(o.x - tx, o.z - tz) < o.r);
      if (tooClose) continue;
      occupiedSpots.push({ x: tx, z: tz, r: 1.35 });

      const sp = chapter.trees[t % chapter.trees.length];
      const sc = 0.72 + seeded(chunkIdx * 17 + t * 5) * 0.52;
      const tree = createSlottedTree(this.mats, sp, sc);
      addPopup(tree, tx, tz, { rotY: seeded(t * 23) * Math.PI });
    }

    // Dainty Path Lanterns (kept clear of pull-tabs & buildings!)
    for (let l = 0; l < 2; l++) {
      const lz = zMax - (l === 0 ? 3.2 : 9.4);
      const rCx = getRiverCenterX(lz);
      const rHw = getRiverHalfWidth(lz) + 0.85;
      let lx = getRoadCenterX(lz) + (l % 2 === 0 ? -0.78 : 0.78);
      if (Math.abs(lx - rCx) < rHw) lx = rCx - rHw - 0.75;
      if (pullTabs.some((pt) => Math.hypot(pt.x - lx, pt.z - lz) < 1.8)) continue;

      const initiallyLit = chunkIdx === 0 && l === 0;
      const lamp = createStreetLantern(this.maps, this.mats, initiallyLit);
      addPopup(lamp, lx, lz, { rotY: l % 2 === 0 ? 0 : Math.PI });
      lanterns.push({ group: lamp, x: lx, z: lz });
    }

    // Crisp Folded Gold Origami Star Relics (no glow orbs!)
    for (let r = 0; r < 2; r++) {
      const rz = zMax - (r === 0 ? 4.6 : 10.2);
      const onRiver = r === 1;
      const rx = onRiver ? getRiverCenterX(rz) : getRoadCenterX(rz);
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
