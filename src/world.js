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
import {
  CHUNK_LEN,
  ATLAS_SEED_STR,
  SEED_PHASE,
  LANDFORMS,
  seeded,
  fbm,
  getRiverCenterX,
  getRiverHalfWidth,
  getRoadCenterX,
  getTerrainHeight,
  getGroundY,
  getTerrainSlope,
  getFootprintGroundY,
  getAlcoveLayout
} from './terrain.js';
import { buildTerrainChunk } from './terrainMesh.js';
import { bakeStaticObject } from './staticBatch.js';
import { InstancedPopupBatch, getTreeProto, buildGroundCover } from './instancedProps.js';
import { STORY_ACTS, createStoryNpc } from './storySystem.js';
import {
  createAccordionStairsMechanism,
  createVolvelleTurntableMechanism,
  createFlipPageGlacierBridge,
  createRestorationPlinth,
  createOrigamiChest,
  createRingCourse
} from './popupMechanisms.js';
import {
  createJiangnanDyeRack,
  createGiantPandaCluster,
  createChengduTeahouseStand,
  createSichuanOperaBanner,
  createSilkRoadCamelCaravan,
  createSilkRoadYurtCamp,
  createTibetanStupaAndFlags,
  createPlateauYakFlock
} from './regionalFolk.js';

export {
  CHUNK_LEN,
  ATLAS_SEED_STR,
  getRiverCenterX,
  getRiverHalfWidth,
  getRoadCenterX,
  getGroundY,
  getTerrainHeight
};

const GROUND_Y_LOCAL = 0.06;
function smooth01(e0, e1, v) {
  const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Local (vignette frame, rotated by rotY) -> world helper for pop-up pivots
function vignetteToWorld(px, pz, rotY, lx, ly, lz, baseY = 0.06) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return new THREE.Vector3(px + lx * c + lz * s, baseY + ly, pz - lx * s + lz * c);
}

// Four chapters = four genuinely different LANDFORMS (see terrain.js)
export const CHAPTERS = [
  {
    id: 0,
    titleEn: 'Chapter I · Jiangnan Water-Town',
    titleZh: '第一章 · 烟雨江南水乡',
    landform: 'valley',
    lightingPreset: 0,
    mountainStyle: 'terraced_hills',
    mountainPalette: [0x3d7d6e, 0x52937c, 0x6ca88a, 0x2e6863, 0x82b494, 0x99b885],
    snowCapped: false,
    trees: ['bamboo', 'sakura', 'moss', 'pine'],
    forest: ['pine', 'moss', 'sakura', 'bamboo']
  },
  {
    id: 1,
    titleEn: 'Chapter II · Southwest Chengdu Plain',
    titleZh: '第二章 · 西南成都平原',
    landform: 'plains',
    lightingPreset: 1,
    mountainStyle: 'pastoral_bluffs',
    mountainPalette: [0xd9ad52, 0x7eb072, 0xd49257, 0x9ab878, 0xcda76f, 0x61997d],
    snowCapped: false,
    trees: ['bamboo', 'ginkgo', 'cypress', 'poplar_gold'],
    forest: ['bamboo', 'ginkgo', 'cypress', 'poplar_gold']
  },
  {
    id: 2,
    titleEn: 'Chapter III · Northwest Danxia Landform',
    titleZh: '第三章 · 西北七彩丹霞',
    landform: 'canyon',
    lightingPreset: 2,
    mountainStyle: 'karst_peaks',
    mountainPalette: [0xc26e4b, 0xd49268, 0xa85842, 0xdcb080, 0x944d3c, 0xc9825c],
    snowCapped: false,
    trees: ['huyang', 'ginkgo', 'huyang', 'maple_cloud'],
    forest: ['ginkgo', 'huyang', 'huyang', 'maple_cloud']
  },
  {
    id: 3,
    titleEn: 'Chapter IV · Snow-Plateau High Mountains',
    titleZh: '第四章 · 雪域高原雪山',
    landform: 'alpine',
    lightingPreset: 3,
    mountainStyle: 'alpine_spires',
    mountainPalette: [0x588299, 0x86aec2, 0x456b80, 0x719bb0, 0x3b5c70, 0xb0ccd9],
    snowCapped: true,
    trees: ['crystal_cedar', 'frost', 'pine'],
    forest: ['crystal_cedar', 'frost', 'crystal_cedar', 'pine']
  }
];

export const WONDERS_CATALOG = [
  { id: 'watermill', chapter: 0, nameEn: 'Jiangnan Horse-Head Watermill', nameZh: '江南黛瓦水车坊', sealZh: '水车印', sealEn: 'Mill' },
  { id: 'archbridge', chapter: 0, nameEn: 'Jiangnan Timber Arch Bridge', nameZh: '水乡叠木古虹桥', sealZh: '叠桥印', sealEn: 'Bridge' },
  { id: 'windmill', chapter: 1, nameEn: 'Sichuan Bamboo Wind-Sail Tower', nameZh: '蜀韵八角风帆楼', sealZh: '风帆印', sealEn: 'Wind' },
  { id: 'skyglider', chapter: 1, nameEn: 'Chengdu Swallow-Kite Terrace', nameZh: '天府纸鸢御风台', sealZh: '纸鸢印', sealEn: 'Kite' },
  { id: 'viaduct', chapter: 2, nameEn: 'Danxia Three-Arch Rainbow Bridge', nameZh: '丹霞三孔石虹桥', sealZh: '长虹印', sealEn: 'Arch' },
  { id: 'pagoda', chapter: 2, nameEn: 'Silk-Road Five-Tier Eave Pagoda', nameZh: '丝路五重晴霞塔', sealZh: '飞檐印', sealEn: 'Pagoda' },
  { id: 'astrolabe', chapter: 3, nameEn: 'Plateau Armillary Observatory', nameZh: '雪域浑天观星台', sealZh: '观星印', sealEn: 'Star' },
  { id: 'citadel', chapter: 3, nameEn: 'Snow-Plateau Golden-Roof Palace', nameZh: '雪域云巅紫禁阁', sealZh: '琼阁印', sealEn: 'Palace' }
];

export function getChapterIndexForChunk(chunkIdx) {
  const forwardIdx = Math.max(0, -chunkIdx);
  return Math.floor(forwardIdx / 3) % CHAPTERS.length;
}

const SEASON_TINTS = {
  spring: { color: new THREE.Color(0xffffff), mix: 0.0 },
  summer: { color: new THREE.Color(0x8fb873), mix: 0.14 },
  autumn: { color: new THREE.Color(0xd9a66a), mix: 0.32 },
  winter: { color: new THREE.Color(0xe1e8eb), mix: 0.6 }
};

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

    // Vertex-coloured landform ground (valley sage / plains grass / canyon strata / alpine snow)
    this.terrainUniforms = {
      uSeasonTint: { value: new THREE.Color(1, 1, 1) },
      uSeasonMix: { value: 0 }
    };
    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      flatShading: true,
      map: maps.paperFiberMap,
      bumpMap: maps.paperBumpMap,
      bumpScale: 0.012,
      roughness: 0.95,
      metalness: 0.0,
      clippingPlanes: this.clipPlanes,
      clipShadows: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2
    });
    this.terrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeasonTint = this.terrainUniforms.uSeasonTint;
      shader.uniforms.uSeasonMix = this.terrainUniforms.uSeasonMix;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSeasonTint;\nuniform float uSeasonMix;')
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uSeasonTint * (0.82 + 0.18 * diffuseColor.g), uSeasonMix);'
        );
    };
    this.seasonId = null;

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
    this.clippedCobbleMat.polygonOffset = true;
    this.clippedCobbleMat.polygonOffsetFactor = -1;
    this.clippedCobbleMat.polygonOffsetUnits = -2;

    // Pooled chunk-level micro geometries (riverbed, ripples)
    const halfW = BOOK_WIDTH * 0.5 - 1.5;
    this.sharedBedGeo = poolGeo(new THREE.PlaneGeometry(halfW * 2, CHUNK_LEN + 0.06));
    this.sharedBedGeo.rotateX(-Math.PI / 2);
    this.sharedRippleGeo = poolGeo(new THREE.BoxGeometry(0.07, 0.018, 0.78));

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
    this.lanternRadiusSq = 6.5;
    this.storyState = null; // Injected by main.js (StoryManager)
  }

  isChapterRestored(chIdx) {
    return this.storyState ? this.storyState.isRestored(chIdx) : false;
  }

  syncStoryVisuals() {
    if (!this.storyState) return;
    for (const chunk of this.chunks.values()) {
      for (const npc of chunk.npcs || []) {
        npc.group.userData.setCompleted(this.storyState.isRestored(npc.chapterIdx));
      }
      for (const pl of chunk.plinths || []) {
        const done = this.storyState.isRestored(pl.chapterIdx);
        pl.group.userData.setRestored(done);
        if (pl.wonderPopup) pl.wonderPopup.draftRestored = done;
      }
    }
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
    const frozen = LANDFORMS[chapterIdx].frozen;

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
    const batches = [];
    const npcs = [];
    const mechanisms = [];
    const plinths = [];
    const chests = [];
    const ringCourses = [];

    const halfW = BOOK_WIDTH * 0.5 - 1.5;
    const samples = 18;

    // ------------------------------------------------------------------------
    // A. RECESSED 5-LAYER PAPER RIVER (strata scale with the landform's river width)
    // ------------------------------------------------------------------------
    const riverGroup = new THREE.Group();
    const bedMesh = new THREE.Mesh(this.sharedBedGeo, this.clippedRiverMats[4]);
    bedMesh.position.set(0, -0.38, zMid);
    bedMesh.receiveShadow = true;
    riverGroup.add(bedMesh);

    const buildSteppedBankPair = (yTop, thickness, widenOffset, faceMat) => {
      const leftShape = new THREE.Shape();
      const rightShape = new THREE.Shape();
      leftShape.moveTo(-halfW, -zMax);
      rightShape.moveTo(halfW, -zMax);
      for (let i = 0; i <= samples; i++) {
        const wz = zMax - (i / samples) * CHUNK_LEN;
        const rc = getRiverCenterX(wz);
        const hw = getRiverHalfWidth(wz);
        const k = THREE.MathUtils.clamp(hw / 1.46, 0.55, 1.15);
        const off = Math.max(0.035, hw + widenOffset * k);
        leftShape.lineTo(Math.max(-halfW + 0.35, rc - off), -wz);
      }
      for (let i = 0; i <= samples; i++) {
        const wz = zMax - (i / samples) * CHUNK_LEN;
        const rc = getRiverCenterX(wz);
        const hw = getRiverHalfWidth(wz);
        const k = THREE.MathUtils.clamp(hw / 1.46, 0.55, 1.15);
        const off = Math.max(0.035, hw + widenOffset * k);
        rightShape.lineTo(Math.min(halfW - 0.35, rc + off), -wz);
      }
      leftShape.lineTo(-halfW, -zMin);
      leftShape.closePath();
      rightShape.lineTo(halfW, -zMin);
      rightShape.closePath();

      [leftShape, rightShape].forEach((sh) => {
        const geo = new THREE.ExtrudeGeometry(sh, {
          depth: thickness,
          bevelEnabled: false,
          curveSegments: 8
        });
        const mesh = new THREE.Mesh(geo, [faceMat, this.clippedCutRim]);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.y = yTop - thickness;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        riverGroup.add(mesh);
      });
    };

    const strataSpecs = [
      { y: -0.285, h: 0.08, widen: -0.82, mat: this.clippedRiverMats[3] },
      { y: -0.195, h: 0.08, widen: -0.46, mat: this.clippedRiverMats[2] },
      { y: -0.105, h: 0.08, widen: -0.14, mat: this.clippedRiverMats[1] },
      { y: -0.016, h: 0.08, widen: 0.18, mat: this.clippedRiverMats[0] }
    ];
    strataSpecs.forEach((st) => buildSteppedBankPair(st.y, st.h, st.widen, st.mat));

    // Organic water ripples (merged into the river batch)
    const rippleCount = 3 + Math.floor(seeded(chunkIdx, 240) * 4);
    for (let r = 0; r < rippleCount; r++) {
      const rz = zMax - (0.10 + seeded(chunkIdx, 250 + r) * 0.82) * CHUNK_LEN;
      const rHw = getRiverHalfWidth(rz);
      const rx = getRiverCenterX(rz) + (seeded(chunkIdx, 260 + r) - 0.5) * (rHw * 1.05);
      const ripple = new THREE.Mesh(this.sharedRippleGeo, this.clippedCutRim);
      ripple.scale.set(0.8 + seeded(chunkIdx, 270 + r) * 0.5, 1, 0.65 + seeded(chunkIdx, 275 + r) * 0.65);
      ripple.position.set(rx, -0.36, rz);
      ripple.rotation.y = (getRiverCenterX(rz - 1) - getRiverCenterX(rz + 1)) * 0.4;
      riverGroup.add(ripple);
    }
    bakeStaticObject(riverGroup, { force: true });
    chunkGroup.add(riverGroup);

    // ------------------------------------------------------------------------
    // A2. LANDFORM HEIGHTFIELD GROUND is built as the first (time-sliced) step of
    //     populateChunkSteps so streaming a new chunk never spikes a frame.
    // ------------------------------------------------------------------------

    // Frost-ice sheet: permanent glacier in the Alpine chapter, seasonal elsewhere
    const iceSheet = buildChunkIceSheet(
      zMax,
      CHUNK_LEN,
      getRiverCenterX,
      getRiverHalfWidth,
      this.clipPlanes,
      this.mats
    );
    iceSheet.userData.setBlend(frozen ? 1 : this.winterBlend);
    chunkGroup.add(iceSheet);

    // Chapter-distinct river craft (none on the frozen glacier)
    const boatRoll = seeded(chunkIdx, 280);
    const boatCount = frozen ? 0 : chapterIdx === 2 ? (boatRoll > 0.25 ? 2 : 1) : (boatRoll > 0.38 ? 1 : 0);
    for (let b = 0; b < boatCount; b++) {
      const bz = zMax - (0.22 + b * 0.44 + seeded(chunkIdx, 290 + b) * 0.22) * CHUNK_LEN;
      const bx = getRiverCenterX(bz) + (seeded(chunkIdx, 295 + b) - 0.5) * Math.min(0.7, getRiverHalfWidth(bz) * 0.6);
      const craft = createChapterRiverCraft(this.mats, chapterIdx, chunkIdx * 7.3 + b * 3.1 + SEED_PHASE);
      bakeStaticObject(craft, { force: true });
      craft.position.set(bx, -0.345, bz);
      craft.rotation.y = Math.atan2(getRiverCenterX(bz - 0.8) - getRiverCenterX(bz + 0.8), -1.6) + Math.PI;
      chunkGroup.add(craft);
      floatingBoats.push({ group: craft, baseX: bx, phase: b * 2.3 + chunkIdx * 1.3 });
    }

    // ------------------------------------------------------------------------
    // B. DELICATE MINIATURE COBBLESTONE EXPEDITION RIBBON (on the flat valley floor)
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
      posArr.push(px - roadHalfW, getGroundY(px - roadHalfW, wz) + 0.008, wz);
      posArr.push(px + roadHalfW, getGroundY(px + roadHalfW, wz) + 0.008, wz);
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
      const baseY = opts.y ?? getFootprintGroundY(x, z, opts.footprint ?? 0.35);
      pivot.position.set(x, baseY, z);
      if (opts.rotY) meshGroup.rotation.y = opts.rotY;
      if (!opts.noBake) bakeStaticObject(meshGroup);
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
        occluderRadius: opts.occluderRadius ?? 0,
        restorableChapter: opts.restorableChapter ?? null,
        draftRestored: opts.restorableChapter != null ? this.isChapterRestored(opts.restorableChapter) : true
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
      frozen,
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
      batches,
      npcs,
      mechanisms,
      plinths,
      chests,
      ringCourses,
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
    const gen = chunkData.gen || this.populateChunkSteps(chunkData);
    chunkData.gen = null;
    let guard = 0;
    while (!gen.next().done && guard++ < 512) { /* run to completion */ }
    return chunkData;
  }

  // Generator: yields between sections so streaming never spikes a frame (stable 60 FPS)
  *populateChunkSteps(chunkData) {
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
      obstacles,
      batches,
      npcs,
      mechanisms,
      plinths,
      chests,
      ringCourses
    } = chunkData;

    const localIdx = ((Math.max(0, -chunkIdx)) % 12);
    const chapterIdx = chunkData.chapterIdx;
    const layout = getAlcoveLayout(chunkIdx);

    // Step 0: landform heightfield ground (left ribbon, then right ribbon)
    if (!chunkData.terrainBuilt) {
      const terrainL = buildTerrainChunk(zMax, this.terrainMat, this.clippedCutRim, -1);
      chunkGroup.add(terrainL);
      yield;
      const terrainR = buildTerrainChunk(zMax, this.terrainMat, this.clippedCutRim, 1);
      chunkGroup.add(terrainR);
      chunkData.terrainBuilt = true;
      yield;
    }
    const subSpec = layout ? layout.spec : { side: 0 };
    const hasLeftAlcove = chunkIdx <= 0 && subSpec.side < 0;
    const hasRightAlcove = chunkIdx <= 0 && subSpec.side > 0;

    // ------------------------------------------------------------------------
    // C. LANDFORM-SCALED MOUNTAIN BACKDROPS (always >= 2x the tallest building,
    //    standing on the raised hills / mesas / massifs — never on the plains)
    // ------------------------------------------------------------------------
    const mountainPlan = [];
    if (chapterIdx === 0) {
      const leftFirst = seeded(chunkIdx, 310) > 0.45;
      mountainPlan.push(leftFirst ? -1 : 1);
      if (seeded(chunkIdx, 311) > 0.6) mountainPlan.push(leftFirst ? 1 : -1);
    } else if (chapterIdx === 2) {
      const first = seeded(chunkIdx, 312) > 0.5 ? -1 : 1;
      mountainPlan.push(first);
      if (seeded(chunkIdx, 313) > 0.45) mountainPlan.push(-first);
    } else if (chapterIdx === 3) {
      mountainPlan.push(-1, 1);
    }
    const heightRange = [[6.8, 8.6], [0, 0], [7.4, 9.4], [8.8, 11.0]][chapterIdx];
    for (const side of mountainPlan) {
      const hasAlcove = side < 0 ? hasLeftAlcove : hasRightAlcove;
      const salt = side < 0 ? 0 : 20;
      let mx;
      if (side < 0) {
        mx = -halfW + 3.1 + seeded(chunkIdx, 320) * 1.6;
      } else {
        const clear = getRiverCenterX(zMid) + getRiverHalfWidth(zMid) + 6.2;
        if (clear > halfW - 3.0) continue;
        mx = Math.min(halfW - 3.1, Math.max(clear, halfW - 4.7 + seeded(chunkIdx, 340) * 1.5));
      }
      const mz = hasAlcove ? zMid - 4.35 : zMid + (seeded(chunkIdx, 322 + salt) - 0.5) * 4.6;
      const h = heightRange[0] + seeded(chunkIdx, 324 + salt) * (heightRange[1] - heightRange[0]);
      const mtn = createLayeredMountainRange(this.mats, {
        style: chapter.mountainStyle,
        seed: chunkIdx * 11.3 + salt * 0.37 + 1.7 + SEED_PHASE,
        flipX: seeded(chunkIdx, 326 + salt) > 0.5,
        layers: 5 + Math.floor(seeded(chunkIdx, 327 + salt) * 2),
        width: 8.4 + seeded(chunkIdx, 325 + salt) * 2.2,
        height: h,
        palette: chapter.mountainPalette,
        snowCapped: chapter.snowCapped
      });
      addPopup(mtn, mx, mz, {
        rotY: side < 0 ? 0.06 + seeded(chunkIdx, 328 + salt) * 0.24 : -0.06 - seeded(chunkIdx, 328 + salt) * 0.24,
        occluderRadius: 3.8,
        footprint: 2.2
      });
      obstacles.push({ x: mx, z: mz, r: 1.8 });
      yield;
    }
    yield;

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
      const millPopup = addPopup(mill, millX, millZ, {
        rotY: 0.12,
        nameEn: 'Watermill Paper Workshop',
        nameZh: '雕花水车木坊',
        occluderRadius: 2.1,
        restorableChapter: 0
      });
      wonders.push({ id: 'watermill', x: millX, z: millZ, radius: 4.2 });
      obstacles.push({ x: millX, z: millZ, r: 1.24 });

      // ACT I STORY: Elder Mo NPC + Watermill Restoration Plinth + Fold-Out Cliff Stairs + Summit Star Chest!
      const npc1Z = zMid + 3.45;
      const npc1X = getRoadCenterX(npc1Z) - 1.05;
      const npc1 = createStoryNpc(this.mats, 0);
      npc1.userData.setCompleted(this.isChapterRestored(0));
      addPopup(npc1, npc1X, npc1Z, { rotY: 0.55, noBake: true });
      npcs.push({ group: npc1, chapterIdx: 0, x: npc1X, z: npc1Z });

      const pl1X = millX + 0.92;
      const pl1Z = millZ + 1.38;
      const pl1 = createRestorationPlinth(this.mats, STORY_ACTS[0].cost, this.isChapterRestored(0));
      addPopup(pl1, pl1X, pl1Z, { noBake: true });
      plinths.push({ group: pl1, chapterIdx: 0, x: pl1X, z: pl1Z, cost: STORY_ACTS[0].cost, wonderPopup: millPopup });

      // 3D Spatial Puzzle #1: Fold-Out Valley Cliff Stairs leading up to an elevated Star Chest (+4 Stars!)
      const st1Z = zMid - 1.9;
      const st1X = getRoadCenterX(st1Z) - 0.85;
      const st1Y = getGroundY(st1X, st1Z);
      const st1Key = `${chunkIdx}:stairs0`;
      const st1Init = !!this.storyState?.state?.mechanisms?.[st1Key];
      const stairs1 = createAccordionStairsMechanism(this.mats, {
        dir: -1, topH: 1.55, runLen: 3.6, width: 1.9, wallHex: 0x8eb07c, initialActive: st1Init
      });
      stairs1.position.set(st1X, st1Y, st1Z);
      chunkGroup.add(stairs1);
      const st1Handle = stairs1.userData.handleOffset;
      mechanisms.push({
        key: st1Key, kind: 'accordion_stairs', chapterIdx: 0, group: stairs1,
        originX: st1X, originY: st1Y, originZ: st1Z,
        x: st1X + st1Handle.x, z: st1Z + st1Handle.z,
        promptZh: '按 [E] 或点击红金机关 · 展开【折扇山梯】攀上高台寻宝',
        promptEn: 'Press [E] or Click · Unfold Accordion Cliff Stairs'
      });
      const chest1Key = `${chunkIdx}:chest0`;
      const chest1Pos = stairs1.userData.summitOffset;
      const chest1 = createOrigamiChest(this.mats, !!this.storyState?.state?.chests?.[chest1Key]);
      chest1.position.set(st1X + chest1Pos.x, st1Y + chest1Pos.y, st1Z + chest1Pos.z);
      chunkGroup.add(chest1);
      chests.push({
        key: chest1Key, group: chest1, stairs: stairs1, baseY: st1Y,
        x: st1X + chest1Pos.x, y: st1Y + chest1Pos.y, z: st1Z + chest1Pos.z, reward: 4
      });
      // Clear full stair run AND summit deck so no trees or rocks ever clip onto the overlook!
      for (let s = 0; s <= 6; s++) {
        rillSpots.push(new THREE.Vector3(st1X - s * 1.0, st1Y, st1Z));
        rillSpots.push(new THREE.Vector3(st1X - s * 1.0, st1Y, st1Z - 1.1));
        rillSpots.push(new THREE.Vector3(st1X - s * 1.0, st1Y, st1Z + 1.1));
      }

      const teaRack = createTeaDryingRack(this.mats, chunkIdx + 2);
      addPopup(teaRack, millX - 1.75, millZ + 1.35, { rotY: 0.38 });

      // CH I SIGNATURE FOLK: Jiangnan Indigo Batik Cloth Drying Rack across the canal!
      const dyeX = getRiverCenterX(millZ) + getRiverHalfWidth(millZ) + 2.35;
      const dyeRack = createJiangnanDyeRack(this.mats, chunkIdx + 1);
      addPopup(dyeRack, dyeX, millZ - 0.6, { rotY: -0.25, noBake: true });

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

      // ACT I RING CHALLENGE: 5 River Boat Slalom Rings down the Spring Valley Stream!
      const boatPts = [];
      for (let i = 0; i < 5; i++) {
        const rz = zMax - 1.2 - i * 2.35;
        const rx = getRiverCenterX(rz) + (i % 2 === 0 ? -0.32 : 0.32);
        const yaw = Math.atan2(getRiverCenterX(rz - 0.8) - getRiverCenterX(rz + 0.8), -1.6);
        boatPts.push({ x: rx, y: 0.44, z: rz, rotY: yaw });
      }
      const boatCourse = createRingCourse(this.mats, {
        mode: 'boat', points: boatPts, initialCompleted: !!this.storyState?.state?.courses?.[0]
      });
      chunkGroup.add(boatCourse);
      ringCourses.push({
        chapterIdx: 0, mode: 'boat', group: boatCourse,
        titleZh: '翠谷行舟穿环', titleEn: 'Valley River Slalom'
      });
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
      windmill.userData.spinSpeed = this.isChapterRestored(1) ? 1.55 : 0.28;
      const wmPopup = addPopup(windmill, wmX, zMid, {
        rotY: 0.24,
        nameEn: 'Highland Lattice Windmill',
        nameZh: '高塔四翼大风车',
        occluderRadius: 2.4,
        restorableChapter: 1
      });
      wonders.push({ id: 'windmill', x: wmX, z: zMid, radius: 4.5 });
      obstacles.push({ x: wmX, z: zMid, r: 1.42 });

      // ACT II STORY: Wind-Shepherdess Chime NPC + Windmill Plinth + Meadow Volvelle Rotary Disc!
      const npc2Z = zMid + 3.55;
      const npc2X = getRoadCenterX(npc2Z) + 0.92;
      const npc2 = createStoryNpc(this.mats, 1);
      npc2.userData.setCompleted(this.isChapterRestored(1));
      addPopup(npc2, npc2X, npc2Z, { rotY: -0.45, noBake: true });
      npcs.push({ group: npc2, chapterIdx: 1, x: npc2X, z: npc2Z });

      const pl2X = wmX + 1.05;
      const pl2Z = zMid + 1.85;
      const pl2 = createRestorationPlinth(this.mats, STORY_ACTS[1].cost, this.isChapterRestored(1));
      addPopup(pl2, pl2X, pl2Z, { noBake: true });
      plinths.push({ group: pl2, chapterIdx: 1, x: pl2X, z: pl2Z, cost: STORY_ACTS[1].cost, wonderPopup: wmPopup });

      // 3D Spatial Puzzle #2: Giant Book-Page Volvelle Rotary Disc in the open left meadow!
      const volX = Math.max(-halfW + 4.4, wmX - 4.35);
      const volZ = zMid - 0.45;
      const volY = getGroundY(volX, volZ);
      const volKey = `${chunkIdx}:volvelle1`;
      const volInit = !!this.storyState?.state?.mechanisms?.[volKey];
      const volvelle = createVolvelleTurntableMechanism(this.mats, { initialActive: volInit });
      volvelle.position.set(volX, volY, volZ);
      chunkGroup.add(volvelle);
      mechanisms.push({
        key: volKey, kind: 'volvelle_turntable', chapterIdx: 1, group: volvelle,
        originX: volX, originY: volY, originZ: volZ,
        x: volX, z: volZ,
        promptZh: '按 [E] 或点击转动【书页风向圆盘】对准红标（唤醒风道）',
        promptEn: 'Press [E] or Click · Spin Volvelle Disc to Align Wind Arrows',
        onSolved: () => {
          windmill.userData.spinSpeed = 1.65;
          updraftObj.active = true;
        }
      });
      rillSpots.push(new THREE.Vector3(volX, volY, volZ));

      const bales = createHayBaleCluster(this.mats, chunkIdx + 5);
      addPopup(bales, wmX - 1.7, zMid + 1.8, { rotY: 0.42 });

      // CH II CHENGDU PLAIN SIGNATURE FOLK: Giant Panda Bamboo Grove + Chengdu Gaiwan Teahouse + Sichuan Opera Banner!
      const pandaX = getRiverCenterX(zMid + 1.4) + getRiverHalfWidth(zMid + 1.4) + 2.35;
      const pandas = createGiantPandaCluster(this.mats, chunkIdx + 3);
      addPopup(pandas, pandaX, zMid + 1.4, { rotY: -0.22, noBake: true });
      const cdTeaX = getRiverCenterX(zMid - 2.3) + getRiverHalfWidth(zMid - 2.3) + 2.65;
      const cdTea = createChengduTeahouseStand(this.mats, chunkIdx + 4);
      addPopup(cdTea, cdTeaX, zMid - 2.3, { rotY: -0.35, noBake: true });
      const operaBanner = createSichuanOperaBanner(this.mats, chunkIdx + 5);
      addPopup(operaBanner, wmX + 1.9, zMid - 2.4, { rotY: 0.12, noBake: true });

      const updraftX = wmX + 1.95;
      const updraftZ = zMid + 1.6;
      const spiral = createUpdraftSpiral(this.mats);
      const spiralGroup = new THREE.Group();
      spiralGroup.position.set(updraftX, 0.08, updraftZ);
      spiralGroup.add(spiral);
      chunkGroup.add(spiralGroup);

      const updraftObj = { x: updraftX, z: updraftZ, radius: 1.75, active: volInit || this.isChapterRestored(1), spiral };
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

      // ACT II RING CHALLENGE: 5 Aerial Glider Rings soaring over the Windmill Plains!
      const glide2Pts = [];
      for (let i = 0; i < 5; i++) {
        const rz = zMid - 1.2 - i * 2.4;
        const rx = getRiverCenterX(rz) - 1.4 + Math.sin(i * 0.9) * 1.45;
        glide2Pts.push({ x: rx, y: 2.45 + Math.sin(i * 0.7) * 0.55, z: rz, rotY: 0 });
      }
      const glide2Course = createRingCourse(this.mats, {
        mode: 'glide', points: glide2Pts, initialCompleted: !!this.storyState?.state?.courses?.[1]
      });
      chunkGroup.add(glide2Course);
      ringCourses.push({
        chapterIdx: 1, mode: 'glide', group: glide2Course,
        titleZh: '平原乘风穿环', titleEn: 'Plains Thermal Glide'
      });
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
        nameZh: '赤岩三孔高架桥',
        occluderRadius: 4.6
      });
      wonders.push({ id: 'viaduct', x: riverMidX, z: zMid, radius: 5.5 });
      const vScale = MINI_SCALE * 1.04;
      [-9.6, -3.2, 3.2, 9.6].forEach((px) => {
        obstacles.push({ x: riverMidX + px * vScale, z: zMid, r: 0.68 });
      });

      const houseZ = zMid - 3.2;
      const houseX = getRiverCenterX(houseZ) - getRiverHalfWidth(houseZ) - 2.95;
      const silkRelay = createSilkRoadYurtCamp(this.mats, chunkIdx + 6);
      addPopup(silkRelay, houseX, houseZ, {
        rotY: 0.25,
        nameEn: 'Silk-Road Yurt Relay Camp',
        nameZh: '丝路丹霞毡房驿站',
        occluderRadius: 1.8,
        noBake: true
      });
      obstacles.push({ x: houseX, z: houseZ, r: 1.15 });

      // CH III NORTHWEST DANXIA SIGNATURE FOLK: Silk-Road Bactrian Camel Caravan & Crimson-Gold Yurt Camp!
      const camZ = zMid + 2.65;
      const camX = getRiverCenterX(camZ) + getRiverHalfWidth(camZ) + 2.45;
      const camels = createSilkRoadCamelCaravan(this.mats, chunkIdx + 6);
      addPopup(camels, camX, camZ, { rotY: -0.18, noBake: true });
      const yurtZ = zMid - 2.45;
      const yurtX = getRiverCenterX(yurtZ) + getRiverHalfWidth(yurtZ) + 2.85;
      const yurt = createSilkRoadYurtCamp(this.mats, chunkIdx + 7);
      addPopup(yurt, yurtX, yurtZ, { rotY: -0.32, noBake: true });

      // ACT III STORY: Canyon Courier Azure-Plume NPC + Red-Rock Accordion Escalator onto the Mesa!
      const npc3Z = zMid + 3.25;
      const npc3X = getRoadCenterX(npc3Z) - 0.95;
      const npc3 = createStoryNpc(this.mats, 2);
      npc3.userData.setCompleted(this.isChapterRestored(2));
      addPopup(npc3, npc3X, npc3Z, { rotY: 0.48, noBake: true });
      npcs.push({ group: npc3, chapterIdx: 2, x: npc3X, z: npc3Z });

      // 3D Spatial Puzzle #3: Red-Rock Canyon Accordion Escalator climbing onto the high mesa!
      const st3Z = zMid + 1.85;
      const st3X = getRoadCenterX(st3Z) - 1.05;
      const st3Y = getGroundY(st3X, st3Z);
      const st3Key = `${chunkIdx}:stairs2`;
      const st3Init = !!this.storyState?.state?.mechanisms?.[st3Key];
      const stairs3 = createAccordionStairsMechanism(this.mats, {
        dir: -1, topH: 2.05, runLen: 4.1, width: 1.95, wallHex: 0xc98b63, initialActive: st3Init
      });
      stairs3.position.set(st3X, st3Y, st3Z);
      chunkGroup.add(stairs3);
      const st3Handle = stairs3.userData.handleOffset;
      const st3Summit = stairs3.userData.summitOffset;
      const summitUpdraftSpiral = createUpdraftSpiral(this.mats);
      const sumUpGrp = new THREE.Group();
      sumUpGrp.position.set(st3X + st3Summit.x + 0.4, st3Y + st3Summit.y, st3Z - 0.65);
      sumUpGrp.add(summitUpdraftSpiral);
      chunkGroup.add(sumUpGrp);
      const summitUpdraft = {
        x: st3X + st3Summit.x + 0.4, z: st3Z - 0.65, radius: 1.8, active: st3Init, spiral: summitUpdraftSpiral
      };
      updrafts.push(summitUpdraft);
      mechanisms.push({
        key: st3Key, kind: 'accordion_stairs', chapterIdx: 2, group: stairs3,
        originX: st3X, originY: st3Y, originZ: st3Z,
        x: st3X + st3Handle.x, z: st3Z + st3Handle.z,
        promptZh: '按 [E] 或点击展开【赤岩折页天梯】登上峡谷高台并唤醒起跳风流',
        promptEn: 'Press [E] or Click · Unfold Red-Rock Cliff Escalator',
        onSolved: () => { summitUpdraft.active = true; }
      });
      const chest3Key = `${chunkIdx}:chest2`;
      const chest3 = createOrigamiChest(this.mats, !!this.storyState?.state?.chests?.[chest3Key]);
      chest3.position.set(st3X + st3Summit.x - 0.35, st3Y + st3Summit.y, st3Z + 0.45);
      chunkGroup.add(chest3);
      chests.push({
        key: chest3Key, group: chest3, stairs: stairs3, baseY: st3Y,
        x: st3X + st3Summit.x - 0.35, y: st3Y + st3Summit.y, z: st3Z + 0.45, reward: 5
      });
      for (let s = 0; s <= 7; s++) {
        rillSpots.push(new THREE.Vector3(st3X - s * 1.0, st3Y, st3Z));
        rillSpots.push(new THREE.Vector3(st3X - s * 1.0, st3Y, st3Z - 1.25));
        rillSpots.push(new THREE.Vector3(st3X - s * 1.0, st3Y, st3Z + 1.25));
      }

      // ACT III RING CHALLENGE: 5 Aerial Canyon-Arch Glide Rings sweeping through the Viaduct!
      const glide3Pts = [
        { x: st3X - 2.4, y: 3.1, z: zMid + 0.6, rotY: 0.35 },
        { x: riverMidX - 1.2, y: 2.3, z: zMid - 0.8, rotY: 0.15 },
        { x: riverMidX + 0.1, y: 2.4, z: zMid - 3.2, rotY: 0 },
        { x: getRiverCenterX(zMin - 0.2), y: 2.6, z: zMin - 0.2, rotY: 0 },
        { x: getRiverCenterX(zMin - 2.8), y: 2.7, z: zMin - 2.8, rotY: 0 }
      ];
      const glide3Course = createRingCourse(this.mats, {
        mode: 'glide', points: glide3Pts, initialCompleted: !!this.storyState?.state?.courses?.[2]
      });
      chunkGroup.add(glide3Course);
      ringCourses.push({
        chapterIdx: 2, mode: 'glide', group: glide3Course,
        titleZh: '赤岩穿桥滑翔', titleEn: 'Canyon Viaduct Glide'
      });
    } else if (localIdx === 7) {
      // CH III-B: Five-Tier Eave Pagoda + Jiangnan Canal Courtyard Twin Houses!
      const pagX = riverMidX - riverHalfW - 3.25;
      const pagoda = createLanternPagoda(this.maps, this.mats);
      const pagPopup = addPopup(pagoda, pagX, zMid + 0.4, {
        rotY: 0.22,
        nameEn: 'Five-Tier Eave Pagoda',
        nameZh: '五重飞檐晴霞塔',
        occluderRadius: 2.5,
        restorableChapter: 2
      });
      wonders.push({ id: 'pagoda', x: pagX, z: zMid + 0.4, radius: 4.8 });
      obstacles.push({ x: pagX, z: zMid + 0.4, r: 1.36 });

      // ACT III RESTORATION PLINTH: Restore the 5-Tier Pagoda & awaken the Sky-Lantern Night Festival!
      const pl3X = pagX + 1.65;
      const pl3Z = zMid + 1.75;
      const pl3 = createRestorationPlinth(this.mats, STORY_ACTS[2].cost, this.isChapterRestored(2));
      addPopup(pl3, pl3X, pl3Z, { noBake: true });
      plinths.push({ group: pl3, chapterIdx: 2, x: pl3X, z: pl3Z, cost: STORY_ACTS[2].cost, wonderPopup: pagPopup });

      // Winding lantern approach instead of a rigid geometric pentagon
      for (let k = 0; k < 3; k++) {
        const lx = pagX + 1.45 + k * 0.62;
        const lz = zMid + 1.55 - k * 1.15;
        const lamp = createStreetLantern(this.maps, this.mats, false);
        addPopup(lamp, lx, lz, { rotY: -0.6 + k * 0.5 });
        lanterns.push({ group: lamp, x: lx, z: lz });
      }

      // Silk-Road Camel Caravan & Yurt Camp across the Danxia oasis stream!
      const rhZ = zMid - 1.1;
      const rhX = getRiverCenterX(rhZ) + getRiverHalfWidth(rhZ) + 2.35;
      const rightCaravan = createSilkRoadCamelCaravan(this.mats, chunkIdx * 3 + 1);
      addPopup(rightCaravan, rhX, rhZ, { rotY: -0.22, noBake: true });
      const rhYurt = createSilkRoadYurtCamp(this.mats, chunkIdx * 3 + 5);
      addPopup(rhYurt, rhX + 2.1, rhZ - 1.8, { rotY: -0.18, noBake: true });
      obstacles.push({ x: rhX, z: rhZ, r: 1.05 });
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
      const leftCamp = createSilkRoadYurtCamp(this.mats, chunkIdx * 5 + 2);
      addPopup(leftCamp, lhX, lhZ, { rotY: 0.24, noBake: true });
      obstacles.push({ x: lhX, z: lhZ, r: 1.1 });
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

      // ACT IV STORY: Star-Archivist Lumina NPC + Hinged Flip-Page Glacier Bridge!
      const npc4Z = zMid + 2.55;
      const npc4X = getRoadCenterX(npc4Z) - 1.25;
      const npc4 = createStoryNpc(this.mats, 3);
      npc4.userData.setCompleted(this.isChapterRestored(3));
      addPopup(npc4, npc4X, npc4Z, { rotY: 0.52, noBake: true });
      npcs.push({ group: npc4, chapterIdx: 3, x: npc4X, z: npc4Z });

      // 3D Spatial Puzzle #4: Hinged Flip-Page Glacier Bridge spanning the frozen chasm!
      const fbZ = zMid - 2.65;
      const fbX = getRiverCenterX(fbZ);
      const fbSpan = (getRiverHalfWidth(fbZ) + 1.05) * 2;
      const fbKey = `${chunkIdx}:flipbridge3`;
      const fbInit = !!this.storyState?.state?.mechanisms?.[fbKey];
      const flipBridge = createFlipPageGlacierBridge(this.mats, { span: fbSpan, width: 1.65, initialActive: fbInit });
      flipBridge.position.set(fbX, 0.06, fbZ);
      chunkGroup.add(flipBridge);
      const fbHandle = flipBridge.userData.handleOffset;
      mechanisms.push({
        key: fbKey, kind: 'flip_glacier_bridge', chapterIdx: 3, group: flipBridge,
        originX: fbX, originY: 0.06, originZ: fbZ,
        x: fbX + fbHandle.x, z: fbZ + fbHandle.z,
        promptZh: '按 [E] 或点击翻转【星轨翻页冰桥】架通冰河两岸',
        promptEn: 'Press [E] or Click · Flip Glacier Page-Bridge Across Chasm'
      });

      const spiral = createUpdraftSpiral(this.mats);
      const sg = new THREE.Group();
      sg.position.set(obsX + 2.25, 0.08, zMid + 1.2);
      sg.add(spiral);
      chunkGroup.add(sg);
      updrafts.push({ x: obsX + 2.25, z: zMid + 1.2, radius: 1.8, active: true, spiral });

      // CH IV SNOW-PLATEAU SIGNATURE FOLK: Tibetan White Stupa + 5-Color Prayer Flags + Plateau Yak Flock!
      const stpZ = zMid + 1.65;
      const stpX = getRiverCenterX(stpZ) + getRiverHalfWidth(stpZ) + 2.55;
      const stupa = createTibetanStupaAndFlags(this.mats, chunkIdx + 9);
      addPopup(stupa, stpX, stpZ, { rotY: -0.18, noBake: true });
      const yakZ = zMid - 2.15;
      const yakX = getRiverCenterX(yakZ) + getRiverHalfWidth(yakZ) + 2.45;
      const yaks = createPlateauYakFlock(this.mats, chunkIdx + 10);
      addPopup(yaks, yakX, yakZ, { rotY: -0.22, noBake: true });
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

      // ACT IV RING CHALLENGE: 5 Frozen Glacier Ice-Skating Slalom Gates!
      const skatePts = [];
      for (let i = 0; i < 5; i++) {
        const rz = zMax - 1.1 - i * 2.35;
        const rx = getRiverCenterX(rz) + (i % 2 === 0 ? -0.42 : 0.42);
        const yaw = Math.atan2(getRiverCenterX(rz - 0.8) - getRiverCenterX(rz + 0.8), -1.6);
        skatePts.push({ x: rx, y: 0.48, z: rz, rotY: yaw });
      }
      const skateCourse = createRingCourse(this.mats, {
        mode: 'skate', points: skatePts, initialCompleted: !!this.storyState?.state?.courses?.[3]
      });
      chunkGroup.add(skateCourse);
      ringCourses.push({
        chapterIdx: 3, mode: 'skate', group: skateCourse,
        titleZh: '冰川踏冰穿门', titleEn: 'Glacier Ice Slalom'
      });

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
      const citPopup = addPopup(citadel, citX, zMid - 0.4, {
        rotY: 0.12,
        nameEn: 'Cloud-Crown Paper Citadel',
        nameZh: '云冠立体中心圣殿',
        occluderRadius: 3.1,
        restorableChapter: 3
      });
      wonders.push({ id: 'citadel', x: citX, z: zMid - 0.4, radius: 5.8 });
      obstacles.push({ x: citX, z: zMid - 0.4, r: 2.15 });

      // ACT IV FINALE PLINTH: Restore Cloud-Crown Citadel to complete all 4 Spine-Seals!
      const pl4X = citX + 2.35;
      const pl4Z = zMid + 1.35;
      const pl4 = createRestorationPlinth(this.mats, STORY_ACTS[3].cost, this.isChapterRestored(3));
      addPopup(pl4, pl4X, pl4Z, { noBake: true });
      plinths.push({ group: pl4, chapterIdx: 3, x: pl4X, z: pl4Z, cost: STORY_ACTS[3].cost, wonderPopup: citPopup });

      const brZ = zMid + 2.2;
      const brX = getRiverCenterX(brZ);
      const brSpan = (getRiverHalfWidth(brZ) + 0.9) * 2;
      const royalBridge = createArchedBridge(this.maps, this.mats, brSpan, 1.42);
      addPopup(royalBridge, brX, brZ, { rotY: Math.PI / 2 });
      bridges.push({ x: brX, z: brZ, spanX: brSpan * 0.5, halfZ: 0.78, archH: 0.78 });

      const cairn = createTibetanStupaAndFlags(this.mats, chunkIdx + 11);
      addPopup(cairn, brX + brSpan * 0.5 + 2.35, brZ - 1.35, { rotY: -0.28, noBake: true });
      const palaceYaks = createPlateauYakFlock(this.mats, chunkIdx + 12);
      addPopup(palaceYaks, brX + brSpan * 0.5 + 2.25, brZ + 2.15, { rotY: -0.35, noBake: true });
    }
    yield;

    // ------------------------------------------------------------------------
    // E. STOCHASTIC CHAPTER-AUTHENTIC MICRO-LIFE & SUB-BRANCH SECRET VIGNETTES!
    // ------------------------------------------------------------------------
    // 1. River Micro-Life: Lotus/Koi in the warm valley & plains brooks (rare in the canyon, none on the glacier)
    const lotusProb = chapterIdx === 3 ? 0.0 : (chapterIdx === 2 ? 0.3 : (chapterIdx === 0 ? 0.62 : 0.5));
    if (seeded(chunkIdx, 401) < lotusProb) {
      const lotusZ = zMax - (2.0 + seeded(chunkIdx, 402) * 7.8);
      const lotusRx = getRiverCenterX(lotusZ) + (seeded(chunkIdx, 403) - 0.5) * 0.65;
      if (!bridges.some((b) => Math.abs(b.z - lotusZ) < 1.6)) {
        const lotusKoi = createLotusAndKoiCluster(this.mats, chunkIdx * 5.3 + 1.1 + SEED_PHASE);
        bakeStaticObject(lotusKoi);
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

    // Weeping Willows lean over the valley stream & the plains brook
    const willowProb = chapterIdx === 0 ? 0.68 : (chapterIdx === 1 ? 0.5 : 0.0);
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
    yield;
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
    // F. LANDFORM-AWARE FILL: crop-field patchworks, flagstones & snowdrifts,
    //    chapter vignettes, DENSE INSTANCED FORESTS and ground cover so every
    //    corner of the folio is used (few draw calls, stable 60 FPS)
    // ------------------------------------------------------------------------
    let rngState = (Math.imul(chunkIdx | 0, 2654435761) ^ Math.floor(SEED_PHASE * 1000)) >>> 0;
    const rng = () => {
      rngState = (rngState + 0x6D2B79F5) >>> 0;
      let t = rngState;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const occupiedSpots = popups.map((p) => ({
      x: p.worldX,
      z: p.worldZ,
      r: p.occluderRadius > 0 ? Math.max(1.7, p.occluderRadius * 0.75) : 1.05
    }));
    rillSpots.forEach((p) => occupiedSpots.push({ x: p.x, z: p.z, r: 1.15 }));

    const isSpotClear = (x, z, clearance = 1.2, maxSlope = 0.45) => {
      if (x < -halfW + 1.2 || x > halfW - 1.2) return false;
      const rCx = getRiverCenterX(z);
      const rHw = getRiverHalfWidth(z);
      if (Math.abs(x - rCx) < rHw + 1.05) return false;
      if (Math.abs(x - getRoadCenterX(z)) < 1.05) return false;
      for (let i = 0; i < occupiedSpots.length; i++) {
        const o = occupiedSpots[i];
        const dx = o.x - x;
        const dz = o.z - z;
        const rr = Math.max(o.r, clearance);
        if (dx * dx + dz * dz < rr * rr) return false;
      }
      if (maxSlope < 5 && getTerrainSlope(x, z) > maxSlope) return false;
      return true;
    };

    const decor = new THREE.Group();
    const plotW = 3.3;
    const plotD = 3.9;
    const plotX0 = -halfW + 2.4;

    // 0. Ground carpets: Plains = aligned patchwork of furrowed crop fields; others = flagstones / snowdrifts
    if (chapterIdx === 1) {
      const fieldAngle = (seeded(chunkIdx, 700) - 0.5) * 0.22;
      for (let pz = zMax - 2.0; pz > zMin + 1.4; pz -= plotD) {
        for (let px = plotX0; px < halfW - 2.0; px += plotW) {
          const jx = px + (rng() - 0.5) * 0.4;
          const jz = pz + (rng() - 0.5) * 0.4;
          if (rng() > 0.8) continue;
          if (!isSpotClear(jx, jz, 1.9, 0.12)) continue;
          const feat = createChapterGroundFeature(this.mats, 1, chunkIdx * 13.7 + px * 1.3 + pz * 0.7 + SEED_PHASE, this.clipPlanes);
          feat.position.set(jx, getFootprintGroundY(jx, jz, 1.2) + 0.002, jz);
          feat.rotation.y = fieldAngle + (rng() < 0.28 ? Math.PI / 2 : 0);
          decor.add(feat);
          occupiedSpots.push({ x: jx, z: jz, r: 1.65 });
        }
        yield;
      }
    } else {
      const featCount = chapterIdx === 2 ? 3 : 2 + (rng() > 0.5 ? 1 : 0);
      for (let gf = 0; gf < featCount; gf++) {
        for (let tries = 0; tries < 6; tries++) {
          const gz = zMax - 1.4 - rng() * (CHUNK_LEN - 2.8);
          const gx = -halfW + 2.5 + rng() * (halfW * 2 - 5.0);
          // Strict flat-floor guard in Ch.III canyon so sandstone slabs never clip canyon slopes!
          if (!isSpotClear(gx, gz, 1.9, chapterIdx === 2 ? 0.04 : 0.2)) continue;
          if (chapterIdx === 2 && getTerrainHeight(gx, gz) > 0.04) continue;
          const feat = createChapterGroundFeature(this.mats, chapterIdx, chunkIdx * 13.7 + gf * 5.1 + SEED_PHASE, this.clipPlanes);
          feat.position.set(gx, getFootprintGroundY(gx, gz, 1.0) + 0.004, gz);
          feat.rotation.y = rng() * Math.PI * 2;
          decor.add(feat);
          occupiedSpots.push({ x: gx, z: gz, r: 1.5 });
          break;
        }
      }
    }
    if (decor.children.length) {
      bakeStaticObject(decor, { force: true });
      chunkGroup.add(decor);
    }
    yield;

    // 1. Chapter-authentic ambient vignettes clustered into little hamlets (packed sharp band!)
    const accentCount = chapterIdx === 1 || chapterIdx === 2 ? 4 : 3;
    for (let ac = 0; ac < accentCount; ac++) {
      for (let tries = 0; tries < 6; tries++) {
        const az = zMax - 1.4 - rng() * (CHUNK_LEN - 2.8);
        const ax = -halfW + 2.4 + rng() * (halfW * 2 - 4.8);
        if (!isSpotClear(ax, az, 1.75, 0.38)) continue;
        let accentProp = null;
        let isFolkCard = false;
        const roll = rng();
        if (chapterIdx === 0) {
          if (roll < 0.34) {
            accentProp = createJiangnanDyeRack(this.mats, chunkIdx * 4.7 + ac + SEED_PHASE);
            isFolkCard = true;
          } else {
            accentProp = roll > 0.66
              ? createMossyBoulderCluster(this.mats, chunkIdx * 6.1 + ac + SEED_PHASE)
              : createTeaDryingRack(this.mats, chunkIdx * 4.7 + ac + SEED_PHASE);
          }
        } else if (chapterIdx === 1) {
          if (roll < 0.36) {
            accentProp = createGiantPandaCluster(this.mats, chunkIdx * 7.3 + ac + SEED_PHASE);
            isFolkCard = true;
          } else if (roll < 0.68) {
            accentProp = createChengduTeahouseStand(this.mats, chunkIdx * 5.9 + ac + SEED_PHASE);
            isFolkCard = true;
          } else {
            accentProp = createSichuanOperaBanner(this.mats, chunkIdx * 8.1 + ac + SEED_PHASE);
            isFolkCard = true;
          }
        } else if (chapterIdx === 2) {
          if (roll < 0.45) {
            accentProp = createSilkRoadCamelCaravan(this.mats, chunkIdx * 8.1 + ac + SEED_PHASE);
            isFolkCard = true;
          } else if (roll < 0.78) {
            accentProp = createSilkRoadYurtCamp(this.mats, chunkIdx * 3.7 + ac + SEED_PHASE);
            isFolkCard = true;
          } else {
            accentProp = createMossyBoulderCluster(this.mats, chunkIdx * 6.3 + ac + SEED_PHASE);
          }
        } else {
          if (roll < 0.48) {
            accentProp = createTibetanStupaAndFlags(this.mats, chunkIdx * 5.2 + ac + SEED_PHASE);
            isFolkCard = true;
          } else if (roll < 0.82) {
            accentProp = createPlateauYakFlock(this.mats, chunkIdx * 6.9 + ac + SEED_PHASE);
            isFolkCard = true;
          } else {
            accentProp = createAlpineCairnAndFlags(this.mats, chunkIdx * 5.2 + ac + SEED_PHASE);
          }
        }
        // Keep printed cutout folk cards gently facing the camera within ±25° (papercraft law 5: never edge-on!)
        const rotY = isFolkCard ? (rng() - 0.5) * 0.72 : rng() * Math.PI * 2;
        addPopup(accentProp, ax, az, { rotY, footprint: 0.6, noBake: isFolkCard });
        occupiedSpots.push({ x: ax, z: az, r: 1.6 });
        yield;
        break;
      }
    }
    yield;

    // 2. DENSE INSTANCED POP-UP FORESTS (clumped by noise, with open clearings)
    const speciesBatches = new Map();
    const getBatch = (sp) => {
      if (!speciesBatches.has(sp)) {
        const proto = getTreeProto(this.mats, sp);
        speciesBatches.set(sp, proto ? new InstancedPopupBatch(proto, 96, this.mats, 0.46) : null);
      }
      return speciesBatches.get(sp);
    };
    const forestSpecies = chapter.forest;
    const cell = 1.0;
    for (let gz = zMax - 0.45; gz > zMin + 0.3; gz -= cell) {
      for (let gx = -halfW + 1.5; gx < halfW - 1.3; gx += cell) {
        const jx = gx + (rng() - 0.5) * 0.8;
        const jz = gz + (rng() - 0.5) * 0.8;
        const patch = fbm(jx * 0.17 + 3.3, jz * 0.17 + 8.1);
        const h = getTerrainHeight(jx, jz);
        let prob;
        if (chapterIdx === 0) {
          prob = smooth01(0.38, 0.6, patch) * (0.35 + Math.min(1, h) * 0.6);
        } else if (chapterIdx === 1) {
          const u = (((jx - plotX0 - plotW * 0.5) % plotW) + plotW) % plotW;
          const hedge = u < 0.45 || u > plotW - 0.45 ? 0.5 : 0;
          prob = Math.max(hedge * smooth01(0.3, 0.5, patch), smooth01(0.66, 0.8, patch) * 0.55);
        } else if (chapterIdx === 2) {
          prob = h > 1.0 ? smooth01(0.38, 0.58, patch) * 0.62 : (h < 0.02 ? smooth01(0.45, 0.65, patch) * 0.42 : 0);
        } else {
          prob = smooth01(0.34, 0.56, patch) * (h < 0.05 ? 0.3 : 0.75);
        }
        if (rng() > prob) continue;
        if (!isSpotClear(jx, jz, 0.9, chapterIdx === 2 ? 0.5 : 0.85)) continue;
        const pick = forestSpecies[Math.floor(fbm(jx * 0.31 + 1.7, jz * 0.31 + 6.2) * forestSpecies.length * 0.999)];
        const batch = getBatch(pick);
        if (!batch) continue;
        const s = (chapterIdx === 3 ? 0.85 : 0.72) + rng() * 0.5;
        batch.add(
          jx,
          GROUND_Y_LOCAL + h - 0.01,
          jz,
          rng() * Math.PI * 2,
          s * (0.9 + rng() * 0.2),
          s * (0.85 + rng() * 0.35),
          s * (0.9 + rng() * 0.2)
        );
        occupiedSpots.push({ x: jx, z: jz, r: 0.5 });
      }
      yield;
    }
    speciesBatches.forEach((b) => {
      if (!b || !b.n) return;
      b.finalize();
      chunkGroup.add(b.mesh, b.shadow);
      batches.push(b);
    });
    yield;

    // 3. Ground cover: grass tufts, wildflowers, pebbles, desert sage, snow mounds & rocks
    const cover = [];
    const cc = 0.6;
    let coverRows = 0;
    for (let gz = zMax - 0.3; gz > zMin + 0.2; gz -= cc) {
      const rCx = getRiverCenterX(gz);
      const rHw = getRiverHalfWidth(gz);
      const roadX = getRoadCenterX(gz);
      for (let gx = -halfW + 0.9; gx < halfW - 0.9; gx += cc) {
        const jx = gx + (rng() - 0.5) * 0.55;
        const jz = gz + (rng() - 0.5) * 0.55;
        if (Math.abs(jx - rCx) < rHw + 0.62) continue;
        if (Math.abs(jx - roadX) < 0.62) continue;
        const r = rng();
        if (r > 0.62) continue;
        let blocked = false;
        for (let i = 0; i < occupiedSpots.length; i++) {
          const o = occupiedSpots[i];
          if (o.r < 0.6) continue;
          const dx = o.x - jx;
          const dz = o.z - jz;
          const rr = o.r * 0.7;
          if (dx * dx + dz * dz < rr * rr) { blocked = true; break; }
        }
        if (blocked) continue;
        const h = getTerrainHeight(jx, jz);
        const y = GROUND_Y_LOCAL + h;
        const yaw = rng() * Math.PI * 2;
        const k2 = rng();
        if (chapterIdx === 0) {
          if (r < 0.38) cover.push({ kind: 'tuft', x: jx, y, z: jz, s: 0.85 + k2 * 0.75, yaw, tint: 0.85 + k2 * 0.25 });
          else if (r < 0.54) cover.push({ kind: 'flower', x: jx, y, z: jz, s: 0.85 + k2 * 0.55, yaw, color: Math.floor(k2 * 5) });
          else if (r < 0.59) cover.push({ kind: 'pebble', x: jx, y, z: jz, s: 0.85 + k2, yaw, tint: 0.9 + k2 * 0.15 });
        } else if (chapterIdx === 1) {
          if (r < 0.34) cover.push({ kind: 'meadow', x: jx, y, z: jz, s: 0.8 + k2 * 0.8, yaw, tint: 0.88 + k2 * 0.22 });
          else if (r < 0.58) cover.push({ kind: 'flower', x: jx, y, z: jz, s: 0.75 + k2 * 0.55, yaw, color: Math.floor(k2 * 5) });
        } else if (chapterIdx === 2) {
          const slope = getTerrainSlope(jx, jz, h);
          if (slope > 0.55) continue;
          if (h < 0.03) {
            if (r < 0.20) cover.push({ kind: 'sandrock', x: jx, y, z: jz, s: 0.8 + k2 * 1.15, yaw, tint: 0.92 + k2 * 0.16 });
            else if (r < 0.36) cover.push({ kind: 'sage', x: jx, y, z: jz, s: 0.85 + k2 * 0.7, yaw, tint: 0.9 + k2 * 0.2 });
            else if (r < 0.48) cover.push({ kind: 'shrub', x: jx, y, z: jz, s: 0.85 + k2 * 0.65, yaw, tint: 0.9 + k2 * 0.2 });
            else if (r < 0.56) cover.push({ kind: 'pebble', x: jx, y, z: jz, s: 0.85 + k2 * 1.1, yaw, tint: 0.94 + k2 * 0.12 });
          } else {
            if (r < 0.24) cover.push({ kind: 'sage', x: jx, y, z: jz, s: 0.85 + k2 * 0.75, yaw, tint: 0.88 + k2 * 0.2 });
            else if (r < 0.38) cover.push({ kind: 'sandrock', x: jx, y, z: jz, s: 0.8 + k2 * 1.15, yaw, tint: 0.9 + k2 * 0.15 });
            else if (r < 0.48) cover.push({ kind: 'shrub', x: jx, y, z: jz, s: 0.85 + k2 * 0.65, yaw, tint: 0.9 + k2 * 0.2 });
          }
        } else {
          // Ch.IV Snow-Plateau: strictly snow-drifts & glacial alpine stones (ZERO green grass tufts in snow!)
          if (h < 0.35) {
            if (r < 0.24) cover.push({ kind: 'mound', x: jx, y, z: jz, s: 0.85 + k2 * 1.0, yaw });
            else if (r < 0.40) cover.push({ kind: 'rock', x: jx, y, z: jz, s: 0.75 + k2 * 1.0, yaw, tint: 0.88 + k2 * 0.16 });
          } else {
            if (r < 0.22) cover.push({ kind: 'mound', x: jx, y, z: jz, s: 0.9 + k2 * 1.15, yaw });
            else if (r < 0.34) cover.push({ kind: 'rock', x: jx, y, z: jz, s: 0.85 + k2 * 1.2, yaw, tint: 0.85 + k2 * 0.2 });
          }
        }
      }
      if ((++coverRows & 3) === 0) yield;
    }
    if (cover.length) chunkGroup.add(buildGroundCover(cover, this.clipPlanes));
    yield;

    // 4. Irregular Wayside Street Lanterns (1 or 2 per chunk, jittered Z & side)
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

    // 5. Organic Collectible Origami Star Relics (road or river)
    const relicCount = 1 + (seeded(chunkIdx, 630) > 0.32 ? 1 : 0);
    for (let r = 0; r < relicCount; r++) {
      const rz = zMax - (2.4 + r * 5.0 + seeded(chunkIdx, 635 + r) * 3.2);
      const onRiver = seeded(chunkIdx, 640 + r) > 0.52;
      const rx = onRiver
        ? getRiverCenterX(rz) + (seeded(chunkIdx, 645 + r) - 0.5) * 0.6
        : getRoadCenterX(rz);
      const ry = onRiver ? (chunkData.frozen ? 0.12 : 0.05) : getGroundY(rx, rz) + 0.46;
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

    chunkData.stage = 1;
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
    chunk.gen = null;
    chunk.group.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry && !obj.geometry.userData?.pooled) {
        obj.geometry.dispose();
      }
    });
  }

  sampleSurface(x, z) {
    for (const chunk of this.chunks.values()) {
      if (chunk.mechanisms) {
        for (const m of chunk.mechanisms) {
          if (m.group.userData?.sampleSurfaceLocal) {
            const localY = m.group.userData.sampleSurfaceLocal(x - m.originX, z - m.originZ);
            if (localY != null) {
              return { y: m.originY + localY, inRiver: false, onBridge: true, onMechanism: true };
            }
          }
        }
      }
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
      const frozenHere = getChapterIndexForChunk(Math.round(z / CHUNK_LEN)) === 3;
      if (this.winterBlend > 0.62 || frozenHere) {
        return { y: -0.292, inRiver: false, onBridge: false, onIce: true };
      }
      return { y: -0.34, inRiver: true, onBridge: false, onIce: false };
    }
    return { y: getGroundY(x, z) + 0.005, inRiver: false, onBridge: false, onIce: false };
  }

  // Rise of ground per unit distance between two points (used to stop walking up cliff faces,
  // while permitting smooth ascent up unfolded 3D accordion staircases & flip bridges!)
  groundRise(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d < 1e-4) return 0;
    const s1 = this.sampleSurface(x1, z1);
    if (s1.onMechanism) return 0;
    const s0 = this.sampleSurface(x0, z0);
    if (s0.onMechanism) return 0;
    return (getTerrainHeight(x1, z1) - getTerrainHeight(x0, z0)) / d;
  }

  // Ray-march against true 3D terrain, bridges & unfolded mechanisms so clicking high ground is exact!
  intersectSurfaceByRay(ray, out = new THREE.Vector3()) {
    const dirY = ray.direction.y;
    if (dirY > -0.02) return false;
    // Start above highest possible mesa/stair (y=4.5) and march down to riverbed (y=-0.5)
    const tMin = Math.max(0.5, (4.5 - ray.origin.y) / dirY);
    const tMax = Math.max(tMin + 1, (-0.5 - ray.origin.y) / dirY);
    const steps = 28;
    let prevT = tMin;
    let prevDiff = 1;
    for (let i = 0; i <= steps; i++) {
      const t = tMin + (i / steps) * (tMax - tMin);
      const px = ray.origin.x + ray.direction.x * t;
      const py = ray.origin.y + ray.direction.y * t;
      const pz = ray.origin.z + ray.direction.z * t;
      const sy = this.sampleSurface(px, pz).y;
      const diff = py - sy;
      if (diff <= 0) {
        // Binary refine for sub-centimeter accuracy on stairs & hills
        let lo = prevT;
        let hi = t;
        for (let b = 0; b < 6; b++) {
          const mid = (lo + hi) * 0.5;
          const mx = ray.origin.x + ray.direction.x * mid;
          const my = ray.origin.y + ray.direction.y * mid;
          const mz = ray.origin.z + ray.direction.z * mid;
          if (my - this.sampleSurface(mx, mz).y <= 0) hi = mid;
          else lo = mid;
        }
        const ft = (lo + hi) * 0.5;
        out.set(
          ray.origin.x + ray.direction.x * ft,
          this.sampleSurface(ray.origin.x + ray.direction.x * ft, ray.origin.z + ray.direction.z * ft).y,
          ray.origin.z + ray.direction.z * ft
        );
        return true;
      }
      prevT = t;
      prevDiff = diff;
    }
    return false;
  }

  findNearestStoryInteract(x, z, maxDist = 3.25) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const chunk of this.chunks.values()) {
      for (const ch of chunk.chests || []) {
        if (ch.group.userData.isOpened()) continue;
        // Require summit chest's accordion stairs to be unfolded first!
        if (ch.stairs && !ch.stairs.userData.isActivated()) continue;
        const d2 = (ch.x - x) ** 2 + (ch.z - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; best = { kind: 'chest', target: ch }; }
      }
      for (const m of chunk.mechanisms || []) {
        if (m.group.userData.isActivated()) continue;
        const mRad = m.kind === 'volvelle_turntable' ? Math.max(maxDist, 3.6) : maxDist;
        const d2 = (m.x - x) ** 2 + (m.z - z) ** 2;
        if (d2 < Math.min(bestD2, mRad * mRad)) { bestD2 = d2; best = { kind: 'mechanism', target: m }; }
      }
      for (const pl of chunk.plinths || []) {
        if (this.isChapterRestored(pl.chapterIdx)) continue;
        const d2 = (pl.x - x) ** 2 + (pl.z - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; best = { kind: 'plinth', target: pl }; }
      }
      for (const npc of chunk.npcs || []) {
        const d2 = (npc.x - x) ** 2 + (npc.z - z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; best = { kind: 'npc', target: npc }; }
      }
    }
    return best;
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
      for (const npc of chunk.npcs || []) {
        sph.set(new THREE.Vector3(npc.x, getGroundY(npc.x, npc.z) + 0.75, npc.z), 1.35);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'npc', target: npc, walkX: npc.x + 0.6, walkZ: npc.z + 0.9 };
          }
        }
      }
      for (const pl of chunk.plinths || []) {
        if (this.isChapterRestored(pl.chapterIdx)) continue;
        sph.set(new THREE.Vector3(pl.x, getGroundY(pl.x, pl.z) + 0.6, pl.z), 1.35);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'plinth', target: pl, walkX: pl.x + 0.35, walkZ: pl.z + 0.9 };
          }
        }
      }
      for (const m of chunk.mechanisms || []) {
        if (m.group.userData.isActivated()) continue;
        const r = m.kind === 'volvelle_turntable' ? 2.4 : 1.55;
        sph.set(new THREE.Vector3(m.x, m.originY + 0.5, m.z), r);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'mechanism', target: m, walkX: m.x, walkZ: m.z + 0.85 };
          }
        }
      }
      for (const ch of chunk.chests || []) {
        if (ch.group.userData.isOpened()) continue;
        if (ch.stairs && !ch.stairs.userData.isActivated()) continue;
        sph.set(new THREE.Vector3(ch.x, ch.y + 0.55, ch.z), 1.65);
        if (ray.intersectSphere(sph, hitPt)) {
          const d = ray.origin.distanceTo(hitPt);
          if (d < bestDist) {
            bestDist = d;
            best = { kind: 'chest', target: ch, walkX: ch.x + 0.65, walkZ: ch.z };
          }
        }
      }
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
          // Resume the chunk's population generator in small slices (no frame spikes)
          if (!ch.gen) ch.gen = this.populateChunkSteps(ch);
          let r;
          do {
            r = ch.gen.next();
          } while (!r.done && performance.now() - tStart < 3.0);
          if (r.done) ch.gen = null;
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

    // Season tint glides over the landform ground (snow dusting, autumn amber, summer lush)
    const tint = SEASON_TINTS[this.seasonId] || SEASON_TINTS.spring;
    const tk = Math.min(1, dt * 2.2);
    this.terrainUniforms.uSeasonTint.value.lerp(tint.color, tk);
    this.terrainUniforms.uSeasonMix.value += (tint.mix - this.terrainUniforms.uSeasonMix.value) * tk;

    if (this.waveTime >= 0) {
      this.waveTime += dt;
      if (this.waveTime > 3.2) this.waveTime = -999;
    }

    let unfoldedCount = 0;
    let totalPopups = 0;
    let nearestLandmark = null;
    let nearestLandmarkD2 = 95;

    for (const chunk of this.chunks.values()) {
      // Skip whole chunks outside the visible folio window (big draw-call saver)
      const inWindow = chunk.zMin < anchorZ + 25.5 && chunk.zMax > anchorZ - 25.5;
      chunk.group.visible = inWindow;
      if (!inWindow) continue;

      for (const b of chunk.batches) {
        b.update(dt, anchorZ, this.pageTurnFold, this.waveTime, this.waveOriginZ);
      }

      for (const p of chunk.popups) {
        totalPopups++;
        const relZ = p.worldZ - anchorZ;

        let target = 1.0;
        const rearFoldStart = p.occluderRadius >= 2.0 ? 11.4 : 14.6;
        const rearFoldSpan = p.occluderRadius >= 2.0 ? 3.8 : 4.2;
        if (!p.unlocked) {
          target = 0.0;
        } else if (relZ < -18.5) {
          target = Math.max(0, 1 - (-18.5 - relZ) / 4.8);
        } else if (relZ > rearFoldStart) {
          target = Math.max(0, 1 - (relZ - rearFoldStart) / rearFoldSpan);
        }

        if (this.waveTime >= 0 && p.unlocked) {
          const waveFront = Math.abs(p.worldZ - this.waveOriginZ) - this.waveTime * 18;
          if (Math.abs(waveFront) < 3.5) {
            const dip = Math.cos((waveFront / 3.5) * Math.PI * 0.5);
            target *= Math.max(0.12, 1 - dip * 0.85);
          }
        }

        // Smart Camera-to-Traveler Occlusion Ducking: covers the FULL foreground cone right up to the lens!
        if (p.occluderRadius > 0 && opts.cameraPos) {
          const camPos = opts.cameraPos;
          const dzTotal = camPos.z - playerPos.z;
          const dzPopup = p.worldZ - playerPos.z;
          if (dzTotal > 2.0 && dzPopup > 0.35 && dzPopup < dzTotal + 1.2) {
            const u = Math.min(1, dzPopup / dzTotal);
            const rayX = playerPos.x + (camPos.x - playerPos.x) * u;
            const latDist = Math.abs(p.worldX - rayX);
            // Widen ducking slightly when very close to the camera lens to stop edge blur smears
            const lensBonus = u > 0.65 ? (u - 0.65) * 4.5 : 0;
            const effRad = p.occluderRadius * 1.45 + lensBonus;
            if (latDist < effRad) {
              const t = Math.min(1, latDist / effRad);
              const minFactor = u > 0.72 ? 0.06 : 0.22;
              const clearFactor = minFactor + (1 - minFactor) * t * t * (3 - 2 * t);
              target = Math.min(target, clearFactor);
            }
          }
        }

        target *= this.pageTurnFold;
        // Unrestored chapter centerpieces sit charmingly half-folded until player restores them with Origami Stars!
        if (p.restorableChapter != null && !p.draftRestored) {
          target = Math.min(target, 0.44);
        }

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
        chunk.iceSheet.userData.setBlend(chunk.frozen ? 1 : this.winterBlend);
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

      for (const m of chunk.mechanisms || []) {
        m.group.userData.update(dt, time);
      }

      for (const pl of chunk.plinths || []) {
        pl.group.userData.update(time);
      }

      for (const ch of chunk.chests || []) {
        if (ch.stairs && ch.stairs.userData.getDeckTopY) {
          const curY = ch.baseY + ch.stairs.userData.getDeckTopY();
          ch.group.position.y = curY;
          ch.y = curY;
        }
        ch.group.userData.update(dt, time);
      }

      for (const rc of chunk.ringCourses || []) {
        const ev = rc.group.userData.update(time, playerPos);
        if (ev && this.callbacks.onRingEvent) {
          this.callbacks.onRingEvent(rc, ev);
        }
      }

      for (const up of chunk.updrafts) {
        up.spiral.userData.animate(time, up.active);
      }

      for (const l of chunk.lanterns) {
        if (!l.group.userData.isLit) {
          const d2 = (l.x - playerPos.x) ** 2 + (l.z - playerPos.z) ** 2;
          if (d2 < this.lanternRadiusSq) {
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
