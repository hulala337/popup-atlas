import * as THREE from 'three';
import { MINI_SCALE, makeDieCutMesh, addContactShadow, poolGeo } from './models.js';

// ============================================================================
// seasonalQuest.js — Stage 2: Seasonal Terrain Physics, Hidden Seasonal Realms
// & Cross-Chapter Wish-Boat Courier Quest + Traveler Origami Wardrobe
// ============================================================================

const QUEST_STORE_KEY = 'popupAtlas.quest.v1';

export const TRAVELER_OUTFITS = [
  {
    id: 'coral',
    nameZh: '晴风珊瑚氅',
    nameEn: 'Sunlit Coral Cloak',
    unlockZh: '初始旅装',
    unlockEn: 'Default Attire',
    coatHex: 0xc83e32,
    capeHex: 0x283e52,
    scarfHex: 0xe24938,
    wingHex: 0xfae6de,
    trimHex: 0xc83e32,
    lanternHex: 0xffb85c
  },
  {
    id: 'celadon',
    nameZh: '春涧青瓷氅',
    nameEn: 'Celadon Brook Cloak',
    unlockZh: '茶亭点茶唤起任意时令解锁',
    unlockEn: 'Unlocked by whisking seasonal tea',
    coatHex: 0x1e6b5e,
    capeHex: 0xd98a2b,
    scarfHex: 0xe6952e,
    wingHex: 0xe2f4ed,
    trimHex: 0xd98a2b,
    lanternHex: 0xffe29a
  },
  {
    id: 'brocade',
    nameZh: '桃霞织锦氅',
    nameEn: 'Rosy Brocade Cloak',
    unlockZh: '跨章委托：第三章河埠收信解锁',
    unlockEn: 'Unlocked via Ch.III Wish-Boat Reply',
    coatHex: 0x9e2847,
    capeHex: 0x24314a,
    scarfHex: 0xd94452,
    wingHex: 0xf9e2e8,
    trimHex: 0xe5ab3c,
    lanternHex: 0xff9e6d
  },
  {
    id: 'astral',
    nameZh: '云冠星辉氅',
    nameEn: 'Astral Frost Cloak',
    unlockZh: '冬日踏冰寻访河心冰莲晶亭解锁',
    unlockEn: 'Unlocked at Winter Frost-Lotus Isle',
    coatHex: 0x224178,
    capeHex: 0xc84335,
    scarfHex: 0xe5b342,
    wingHex: 0xe2eefc,
    trimHex: 0xe5b342,
    lanternHex: 0x9ed8ff
  }
];

function seeded(n) {
  const x = Math.sin(n * 73.13 + 19.7) * 43758.5453;
  return x - Math.floor(x);
}

let SEASON_PROTOS = null;
function getSeasonProtos(mats) {
  if (SEASON_PROTOS) return SEASON_PROTOS;

  // Frost lotus petal
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.16, 0.18, 0, 0.52);
  petalShape.quadraticCurveTo(-0.16, 0.18, 0, 0);
  petalShape.closePath();
  const lotusPetalGeo = poolGeo(new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    curveSegments: 8
  }));
  lotusPetalGeo.rotateX(-Math.PI / 2);

  // Cloud deck scalloped slab
  const cloudShape = new THREE.Shape();
  const lobes = 10;
  for (let i = 0; i < lobes; i++) {
    const a1 = (i / lobes) * Math.PI * 2;
    const a2 = ((i + 1) / lobes) * Math.PI * 2;
    const amid = (a1 + a2) * 0.5;
    const r = 1.05 + (i % 2) * 0.14;
    if (i === 0) cloudShape.moveTo(Math.cos(a1) * 0.92, Math.sin(a1) * 0.72);
    cloudShape.quadraticCurveTo(
      Math.cos(amid) * r * 1.18,
      Math.sin(amid) * r * 0.92,
      Math.cos(a2) * 0.92,
      Math.sin(a2) * 0.72
    );
  }
  cloudShape.closePath();
  const cloudDeckGeo = poolGeo(new THREE.ExtrudeGeometry(cloudShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelSize: 0.016,
    bevelThickness: 0.016,
    curveSegments: 8
  }));
  cloudDeckGeo.rotateX(-Math.PI / 2);

  const iceCrystalGeo = poolGeo(new THREE.OctahedronGeometry(0.19, 0));
  const icePillarGeo = poolGeo(new THREE.CylinderGeometry(0.045, 0.06, 0.78, 6));
  const iceRoofGeo = poolGeo(new THREE.ConeGeometry(0.76, 0.34, 6));
  const skyRingGeo = poolGeo(new THREE.TorusGeometry(0.68, 0.036, 8, 28));
  const skyStarGeo = poolGeo(new THREE.OctahedronGeometry(0.16, 0));
  const flakeHexGeo = poolGeo(new THREE.CircleGeometry(0.16, 6));
  flakeHexGeo.rotateX(-Math.PI / 2);

  const iceCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xdcf3ff,
    emissive: new THREE.Color(0x5fa8d3),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.12
  });
  const frostWhiteMat = mats.makeCard(0xf6fbff, { noSeason: true });
  const frostBlueMat = mats.makeCard(0xaad6ec, { noSeason: true });
  const summerCloudMat = mats.makeCard(0xfffdf7, { noSeason: true });
  const summerMintMat = mats.makeCard(0xc9ece0, { noSeason: true });

  SEASON_PROTOS = {
    lotusPetalGeo,
    cloudDeckGeo,
    iceCrystalGeo,
    icePillarGeo,
    iceRoofGeo,
    skyRingGeo,
    skyStarGeo,
    flakeHexGeo,
    iceCrystalMat,
    frostWhiteMat,
    frostBlueMat,
    summerCloudMat,
    summerMintMat
  };
  return SEASON_PROTOS;
}

// Build a curved translucent frost-paper river ice ribbon for one chunk
export function buildChunkIceSheet(zMax, chunkLen, getRiverCenterX, getRiverHalfWidth, clipPlanes, mats) {
  const group = new THREE.Group();
  const segs = 20;
  const pos = [];
  const uv = [];
  const idx = [];

  for (let i = 0; i <= segs; i++) {
    const v = i / segs;
    const wz = zMax - v * chunkLen;
    const cx = getRiverCenterX(wz);
    const hw = getRiverHalfWidth(wz) * 0.94;
    pos.push(cx - hw, -0.298, wz);
    pos.push(cx + hw, -0.298, wz);
    uv.push(0, v * 4, 1, v * 4);
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe3f4fc,
    roughness: 0.30,
    metalness: 0.08,
    transparent: true,
    opacity: 0.0,
    clippingPlanes: clipPlanes,
    clipShadows: true
  });

  const iceMesh = new THREE.Mesh(geo, iceMat);
  iceMesh.receiveShadow = true;
  group.add(iceMesh);

  // Delicate paper-cut hexagonal frost crystals inlaid along the frozen river
  const P = getSeasonProtos(mats);
  const flakeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.0,
    clippingPlanes: clipPlanes
  });
  for (let k = 0; k < 6; k++) {
    const fz = zMax - (k + 0.5) * (chunkLen / 6);
    const fx = getRiverCenterX(fz) + (seeded(zMax + k * 5.1) - 0.5) * 1.4;
    const fl = new THREE.Mesh(P.flakeHexGeo, flakeMat);
    fl.position.set(fx, -0.292, fz);
    fl.scale.setScalar(0.65 + seeded(k * 9.3) * 0.65);
    group.add(fl);
  }

  group.visible = false;
  group.userData.setBlend = (blend) => {
    group.visible = blend > 0.02;
    iceMat.opacity = blend * 0.84;
    flakeMat.opacity = blend * 0.62;
  };
  return group;
}

// Hidden Winter Frost-Lotus Sanctuary rising in the middle of the frozen river
export function createWinterFrostSanctuary(mats) {
  const P = getSeasonProtos(mats);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(MINI_SCALE * 1.08);
  group.add(inner);

  // 10-petal Origami Snow-Lotus base resting on the ice
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pet = new THREE.Mesh(
      P.lotusPetalGeo,
      [i % 2 === 0 ? P.frostWhiteMat : P.frostBlueMat, mats.cutEdgeRim]
    );
    pet.rotation.y = a;
    pet.rotation.x = 0.08;
    pet.scale.set(1.6, 1, 1.85);
    pet.castShadow = true;
    pet.receiveShadow = true;
    inner.add(pet);
  }

  // 6-sided ice-prism gazebo pillars + crisp snow-white hexagonal crown
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pil = new THREE.Mesh(P.icePillarGeo, P.frostBlueMat);
    pil.position.set(Math.cos(a) * 0.56, 0.42, Math.sin(a) * 0.56);
    pil.castShadow = true;
    inner.add(pil);
  }
  const roof = new THREE.Mesh(P.iceRoofGeo, [P.frostWhiteMat, mats.cutEdgeRim]);
  roof.position.y = 0.96;
  roof.castShadow = true;
  inner.add(roof);

  // Floating Ice-Star Crystal Core
  const crystal = new THREE.Mesh(P.iceCrystalGeo, P.iceCrystalMat);
  crystal.scale.set(0.9, 1.45, 0.9);
  crystal.position.y = 0.46;
  crystal.castShadow = true;
  const haloRing = new THREE.Mesh(P.skyRingGeo, mats.goldFoil);
  haloRing.scale.setScalar(0.42);
  haloRing.position.y = 0.46;
  inner.add(crystal, haloRing);

  group.visible = false;
  group.userData.collected = false;
  group.userData.update = (time, winterBlend) => {
    group.visible = winterBlend > 0.03;
    if (!group.visible) return;
    const eased = 1 - Math.pow(1 - winterBlend, 3);
    group.scale.setScalar(Math.max(0.001, eased));
    crystal.visible = !group.userData.collected;
    haloRing.visible = !group.userData.collected;
    if (!group.userData.collected) {
      crystal.position.y = 0.46 + Math.sin(time * 2.6) * 0.07;
      crystal.rotation.y = time * 1.4;
      haloRing.rotation.x = Math.PI * 0.35 + Math.sin(time * 1.8) * 0.25;
      haloRing.rotation.y = -time * 1.1;
    }
  };
  return group;
}

// Summer High-Altitude Floating Cloud Island + Glider Boost Ring
export function createSummerCloudIsland(mats) {
  const P = getSeasonProtos(mats);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(MINI_SCALE * 1.15);
  group.add(inner);

  const tier1 = new THREE.Mesh(P.cloudDeckGeo, [P.summerCloudMat, mats.cutEdgeRim]);
  tier1.scale.set(1.25, 1, 1.1);
  tier1.castShadow = true;
  const tier2 = new THREE.Mesh(P.cloudDeckGeo, [P.summerMintMat, mats.cutEdgeRim]);
  tier2.position.y = 0.09;
  tier2.scale.set(0.88, 0.85, 0.82);
  inner.add(tier1, tier2);

  // Dainty Wind-Chime Gate & Spinning Sky-Boost Ring above cloud deck
  [-0.48, 0.48].forEach((px) => {
    const post = new THREE.Mesh(P.icePillarGeo, mats.crimsonTab);
    post.scale.set(0.75, 0.85, 0.75);
    post.position.set(px, 0.40, -0.25);
    inner.add(post);
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.08), mats.goldFoil);
  beam.position.set(0, 0.74, -0.25);
  inner.add(beam);

  const ringGroup = new THREE.Group();
  ringGroup.position.set(0, 0.95, 0.15);
  const boostRing = new THREE.Mesh(P.skyRingGeo, mats.goldFoil);
  const centerStar = new THREE.Mesh(P.skyStarGeo, mats.crimsonTab);
  ringGroup.add(boostRing, centerStar);
  inner.add(ringGroup);

  group.visible = false;
  group.userData.collected = false;
  group.userData.update = (time, summerBlend, seed = 0) => {
    group.visible = summerBlend > 0.03;
    if (!group.visible) return;
    const eased = 1 - Math.pow(1 - summerBlend, 3);
    group.scale.setScalar(Math.max(0.001, eased));
    inner.position.y = Math.sin(time * 1.5 + seed) * 0.12;
    boostRing.rotation.y = time * 1.4 + seed;
    centerStar.visible = !group.userData.collected;
    centerStar.rotation.y = -time * 2.2;
  };
  return group;
}

// Cross-Chapter Bridge-Keeper Puppet & Crimson Wish-Letter Postbox
export function createWishCourierPost(mats) {
  const group = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE);
  group.add(root);

  addContactShadow(root, mats, 1.05, 0.95, 0.014, 0.42);

  // Small timber dock platform
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.10, 1.25), mats.kraftLight);
  plinth.position.y = 0.05;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // Crimson Origami Postbox (朱漆书信筒)
  const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 6), mats.kraftDark);
  postPole.position.set(-0.42, 0.39, -0.15);
  const postBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.30), mats.crimsonTab);
  postBox.position.set(-0.42, 0.82, -0.15);
  postBox.castShadow = true;
  const postRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), [mats.roofSlate, mats.cutEdgeRim]);
  postRoof.position.set(-0.42, 1.14, -0.15);
  postRoof.rotation.y = Math.PI / 4;
  const mailSlot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.03), mats.goldFoil);
  mailSlot.position.set(-0.42, 0.92, 0.01);
  root.add(postPole, postBox, postRoof, mailSlot);

  // Miniature Origami Bridge-Keeper Puppet (守埠木偶)
  const keeper = new THREE.Group();
  keeper.position.set(0.28, 0.10, -0.10);
  const robe = new THREE.Mesh(
    new THREE.ConeGeometry(0.30, 0.78, 6),
    mats.makeCard(0x4b8f82, { noSeason: true })
  );
  robe.position.y = 0.39;
  robe.castShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.08), mats.ivoryCard);
  apron.position.set(0, 0.34, 0.18);
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), mats.ivoryCard);
  head.position.y = 0.90;
  head.castShadow = true;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 4), mats.goldFoil);
  cap.position.y = 1.05;
  cap.rotation.y = Math.PI / 4;
  keeper.add(robe, apron, head, cap);
  root.add(keeper);

  // Moored Player Wish-Boat + Floating Golden Envelope (visible once player has released a wish boat!)
  const arrivedGroup = new THREE.Group();
  arrivedGroup.position.set(0.0, 0.14, 0.48);
  const boatHullMat = mats.makeCard(0xf4b2bd, { noSeason: true });
  const boatHull = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 4), boatHullMat);
  boatHull.rotation.x = Math.PI / 2;
  boatHull.scale.set(0.85, 1, 0.48);
  boatHull.castShadow = true;
  const boatSail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 3), mats.snowCap);
  boatSail.position.y = 0.16;
  arrivedGroup.add(boatHull, boatSail);

  // Floating Folded Letter Envelope with Red Wax Seal
  const letterGroup = new THREE.Group();
  letterGroup.position.set(-0.08, 1.48, 0.08);
  const env = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.03), mats.ivoryCard);
  env.castShadow = true;
  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8), mats.crimsonTab);
  waxSeal.rotation.x = Math.PI / 2;
  waxSeal.position.z = 0.015;
  letterGroup.add(env, waxSeal);

  root.add(arrivedGroup, letterGroup);
  arrivedGroup.visible = false;
  letterGroup.visible = false;

  group.userData.setQuestState = ({ hasWish, claimed, paperColor }) => {
    arrivedGroup.visible = hasWish;
    letterGroup.visible = hasWish && !claimed;
    if (paperColor) {
      boatHullMat.color.set(paperColor);
    }
  };

  group.userData.animate = (time) => {
    keeper.rotation.y = Math.sin(time * 1.4) * 0.14;
    if (arrivedGroup.visible) {
      arrivedGroup.position.y = 0.14 + Math.sin(time * 2.5) * 0.025;
      arrivedGroup.rotation.z = Math.sin(time * 1.8) * 0.06;
    }
    if (letterGroup.visible) {
      letterGroup.position.y = 1.48 + Math.sin(time * 3.2) * 0.10;
      letterGroup.rotation.y = Math.sin(time * 1.6) * 0.35;
    }
  };

  return group;
}

// Persistent Wardrobe & Cross-Chapter Quest Controller
export class SeasonalQuestManager {
  constructor({ traveler, getLang, audio, cranes, onToast, onStateChange }) {
    this.traveler = traveler;
    this.getLang = getLang;
    this.audio = audio;
    this.cranes = cranes;
    this.onToast = onToast;
    this.onStateChange = onStateChange;

    this.winterBlend = 0;
    this.summerBlend = 0;
    this.state = this._load();
    this._applyTravelerOutfit();
  }

  _load() {
    try {
      const params = new URLSearchParams(location.search);
      if (params.get('reset') === '1') {
        localStorage.removeItem(QUEST_STORE_KEY);
      }
      const raw = localStorage.getItem(QUEST_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedOutfits: Array.isArray(parsed.unlockedOutfits) ? parsed.unlockedOutfits : ['coral'],
          activeOutfit: parsed.activeOutfit || 'coral',
          letterClaimed: !!parsed.letterClaimed,
          claimedWishChar: parsed.claimedWishChar || null
        };
      }
    } catch (e) {
      /* ignore */
    }
    return {
      unlockedOutfits: ['coral'],
      activeOutfit: 'coral',
      letterClaimed: false,
      claimedWishChar: null
    };
  }

  save() {
    try {
      localStorage.setItem(QUEST_STORE_KEY, JSON.stringify(this.state));
    } catch (e) {
      /* ignore */
    }
  }

  get activeOutfitInfo() {
    return TRAVELER_OUTFITS.find((o) => o.id === this.state.activeOutfit) || TRAVELER_OUTFITS[0];
  }

  unlockOutfit(id, autoEquip = true) {
    const info = TRAVELER_OUTFITS.find((o) => o.id === id);
    if (!info) return false;
    const isNew = !this.state.unlockedOutfits.includes(id);
    if (isNew) {
      this.state.unlockedOutfits.push(id);
    }
    if (autoEquip) {
      this.state.activeOutfit = id;
      this._applyTravelerOutfit();
    }
    this.save();
    if (this.onStateChange) this.onStateChange();
    if (isNew && this.onToast) {
      const zh = this.getLang() === 'zh';
      this.onToast(zh ? `已解锁旅人新折纸披风 ·「${info.nameZh}」` : `New Origami Cloak Unlocked · ${info.nameEn}`);
    }
    return isNew;
  }

  cycleOutfit() {
    const list = TRAVELER_OUTFITS.filter((o) => this.state.unlockedOutfits.includes(o.id));
    if (list.length <= 1) {
      const zh = this.getLang() === 'zh';
      if (this.onToast) {
        this.onToast(zh
          ? '尚有 3 袭折纸羽衣待解锁（茶亭变季 / 冬日踏冰晶亭 / 第三章河埠收信）'
          : '3 Cloaks await discovery (Tea Season / Winter Ice Lotus / Ch.III Wish Reply)');
      }
      return this.activeOutfitInfo;
    }
    const idx = list.findIndex((o) => o.id === this.state.activeOutfit);
    const next = list[(idx + 1) % list.length];
    this.state.activeOutfit = next.id;
    this._applyTravelerOutfit();
    this.save();
    if (this.audio) this.audio.playPaperFold(1.22, 0.09);
    if (this.onStateChange) this.onStateChange();
    return next;
  }

  _applyTravelerOutfit() {
    if (this.traveler?.setOutfit) {
      this.traveler.setOutfit(this.activeOutfitInfo);
    }
  }

  updateBlends(dt, seasonId) {
    const targetWinter = seasonId === 'winter' ? 1 : 0;
    const targetSummer = seasonId === 'summer' ? 1 : 0;
    this.winterBlend += (targetWinter - this.winterBlend) * Math.min(1, dt * 1.8);
    this.summerBlend += (targetSummer - this.summerBlend) * Math.min(1, dt * 1.8);
  }
}
