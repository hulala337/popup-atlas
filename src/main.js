import * as THREE from 'three';
import { createPaperTextures, createPaperMaterialLibrary } from './textures.js';
import { PaperSoundEngine } from './audio.js';
import { PaperSymphonyEngine } from './soundtrack.js';
import { createLightingAndPostFX } from './lighting.js';
import { createGrandAtlasBook, BOOK_WIDTH } from './bookBase.js';
import { createPapercraftTraveler } from './models.js';
import { PaperBreezeParticleSystem } from './atmosphere.js';
import { SeasonSystem, SEASONS } from './seasons.js';
import { AlcoveDirector, ALCOVE_GAMES } from './alcoveDirector.js';
import { WishBoatFleet, CraneFlock } from './alcoveRewards.js';
import { SeasonalQuestManager } from './seasonalQuest.js';
import { DioramaWorkshop, PostcardStudio, WORKSHOP_PROPS } from './workshop.js';
import { TouchControls } from './touchControls.js';
import { StoryManager, SkyLanternFestival, STORY_ACTS } from './storySystem.js';
import {
  PopupWorldManager,
  CHAPTERS,
  WONDERS_CATALOG,
  CHUNK_LEN,
  ATLAS_SEED_STR,
  getRoadCenterX,
  getRiverCenterX,
  getRiverHalfWidth,
  getTerrainHeight
} from './world.js';

const I18N = {
  zh: {
    title: '山河折卷 · 国风立体书奇境',
    subtitle: '多层纸艺套印立体画卷 · 江南水乡 · 成都平原 · 西北丹霞 · 雪域高原',
    wanderOff: '自动漫游 · 关',
    wanderOn: '自动漫游 · 开',
    audioOn: '纸音 · 开',
    audioOff: '纸音 · 关',
    musicOn: '古乐 · 开 [M]',
    musicOff: '古乐 · 关 [M]',
    ledgerBtn: '朱砂印谱 [J]',
    lightBtn: '天时 [L]',
    festivalBtn: '上元夜 [N]',
    waveBtn: '翻折波 [G]',
    workshopBtn: '造景 [B]',
    photoBtn: '明信片 [R]',
    langBtn: 'EN',
    hint: 'WASD 移动 · Shift 疾行 · 点击地面/物件交互 · [Space] 纸鸢/凌波 · [E] 交互 · [Q/Z]或右键转视角 · [V] 重置',
    modeWalk: '提灯行游',
    modeSkate: '踏雪凌波',
    modeBoat: '乌篷轻舟',
    modeGlide: '纸鸢御风',
    stampsLabel: '藏书印',
    relicsLabel: '折纸星',
    lanternsLabel: '宫灯',
    ledgerTitle: '山河折卷 · 四方风物藏书印谱',
    ledgerSub: '漫步江南水乡、西南成都平原、西北七彩丹霞与雪域高原雪山，寻访古建与风土人情即可加盖朱砂印',
    undiscovered: '尚未寻访 · 展卷前行翻开新章',
    stampToastPrefix: '已加盖奇观朱砂印 · ',
    postcardTitle: '宣纸微距明信片 · 点击画幅任意处加盖朱砂印',
    postcardHint: '点选上方朱砂印点击画幅盖印 · 按 [R] 或点击空白处返回漫游',
    downloadSnap: '保存明信片 PNG',
    clearStampsBtn: '重盖印章',
    shareSeedBtn: '复制画卷种子链接',
    lightShort: ['晨岚', '午晴', '丹霞', '朗雪', '上元夜'],
    chapterTabs: ['I · 江南水乡', 'II · 成都平原', 'III · 西北丹霞', 'IV · 雪域高原'],
    closeEsc: '关闭 · Esc',
    unsealed: '未印',
    seasonTip: '点击恢复随章自然时令',
    outfitTip: '点击或按 [C] 切换江湖折纸大氅',
    touchGlide: '御风',
    touchAct: '雅事',
    alcovesLabel: '雅趣',
    seasonNatural: '时令 · 随章',
    seasonPrefix: '时令 · ',
    outfitPrefix: '衣袂 · ',
    seasonToast: '四季流转 · 画卷已入',
    menuBtn: '书签菜单 ▾',
    drawerPlay: '行游与造景',
    drawerSys: '雅乐与画质',
    drawerSave: '画卷存档',
    reopenCover: '返回扉页',
    resetSave: '重开新卷',
    resetConfirm: '再点确认清空',
    qualityLabels: { high: '画质 · 精致', balanced: '画质 · 流畅', lite: '画质 · 省电' },
    langSwitchBtn: '语言 · EN',
    coverTitle: '山河折卷',
    coverSub: '多层纸艺套印立体画卷 · 前方层峦翻起，身后折归书页。游历江南蓝印水乡、成都竹林熊猫盖碗茶、张掖七彩丹霞丝路驼队与雪域白塔经幡雪山。',
    coverStart: '展卷入境 · 启程漫游',
    coverContinue: '展卷入境 · 继续行游',
    coverLangToggle: 'Switch to English',
    coverChips: ['江南水乡 · 蓝印乌篷', '成都平原 · 熊猫盖碗茶', '西北丹霞 · 丝路驼队', '雪域高原 · 白塔经幡'],
    finaleTitle: '四印合璧 · 山河归卷',
    finaleBody: '四方书脊印悉数归位，江南水车坊、蜀韵风帆楼、丹霞晴霞塔与雪域金顶圣殿齐明，满城上元孔明灯为君凌空升起。',
    finalePostcard: '拍摄通关纪念明信片',
    finaleContinue: '继续自由行游',
    finaleLabels: ['书脊印修复', '奇观藏书印', '秘境雅趣', '点亮宫灯']
  },
  en: {
    title: 'POP-UP ATLAS · MINIATURE EDITION',
    subtitle: 'Sunlit Miniature Papercraft Diorama · Unfolding Ahead, Folding Flat Behind',
    wanderOff: 'Auto-Wander · OFF',
    wanderOn: 'Auto-Wander · ON',
    audioOn: 'Paper Sound · ON',
    audioOff: 'Paper Sound · OFF',
    musicOn: 'Music · ON [M]',
    musicOff: 'Music · OFF [M]',
    ledgerBtn: 'Wonders [J]',
    lightBtn: 'Light [L]',
    festivalBtn: 'Lanterns [N]',
    waveBtn: 'Wave [G]',
    workshopBtn: 'Craft [B]',
    photoBtn: 'Postcard [R]',
    langBtn: '中文',
    hint: 'WASD Move · Shift Sprint · Click to Move/Interact · [Space] Glide/Dash · [E] Act · [Q/Z] or Right-Drag Orbit · [V] Reset',
    modeWalk: 'Miniature Walk',
    modeSkate: 'Ice Skating',
    modeBoat: 'Origami Boat',
    modeGlide: 'Origami Glider',
    stampsLabel: 'Seals',
    relicsLabel: 'Stars',
    lanternsLabel: 'Lamps',
    ledgerTitle: 'Atlas Ledger of Eight Miniature Wonders',
    ledgerSub: 'Explore four sunlit chapters, slide crimson pull-tabs, and ride wind updrafts to collect seals',
    undiscovered: 'Uncharted · Journey deeper across the folio',
    stampToastPrefix: 'Wonder Seal Stamped · ',
    postcardTitle: 'Macro Washi Postcard · Click Anywhere to Stamp Seal',
    postcardHint: 'Pick a cinnabar seal above and click the postcard · Press [R] to resume',
    downloadSnap: 'Save Postcard PNG',
    clearStampsBtn: 'Clear Stamps',
    shareSeedBtn: 'Copy Share URL',
    lightShort: ['Morning', 'Noon', 'Afterglow', 'Alpine', 'Festival'],
    chapterTabs: ['I · Jiangnan Water', 'II · Chengdu Plain', 'III · Rainbow Danxia', 'IV · Snowpeak Plateau'],
    closeEsc: 'Close · Esc',
    unsealed: 'Unsealed',
    seasonTip: 'Click to restore chapter natural season',
    outfitTip: 'Click or press [C] to cycle Origami Cloaks',
    touchGlide: 'Glide',
    touchAct: 'Act',
    alcovesLabel: 'Pastimes',
    seasonNatural: 'Season · Natural',
    seasonPrefix: 'Season · ',
    outfitPrefix: 'Cloak · ',
    seasonToast: 'The seasons turn · Now',
    menuBtn: 'Menu ▾',
    drawerPlay: 'Explore & Craft',
    drawerSys: 'Audio & Quality',
    drawerSave: 'Atlas Progress',
    reopenCover: 'Title Cover',
    resetSave: 'New Journey',
    resetConfirm: 'Click Again to Reset',
    qualityLabels: { high: 'Quality · High', balanced: 'Quality · Balanced', lite: 'Quality · Lite' },
    langSwitchBtn: 'Language · 中文',
    coverTitle: 'POP-UP ATLAS',
    coverSub: 'A layered-papercraft 3D Chinese pop-up book across Jiangnan Water-Town, Chengdu Panda Plain, Rainbow Danxia Silk Road, and Tibetan Snowpeak Plateau.',
    coverStart: 'Open the Atlas · Begin',
    coverContinue: 'Open the Atlas · Continue',
    coverLangToggle: '切换至中文',
    coverChips: ['Jiangnan Water-Town', 'Chengdu Pandas & Tea', 'Danxia Silk Road', 'Snowpeak Stupa & Yaks'],
    finaleTitle: 'All Four Spine-Seals Reunited',
    finaleBody: 'Every wonder across Valley, Plains, Canyon, and Glacier breathes anew beneath a sky of rising paper lanterns. This miniature world is forever yours to roam and reshape.',
    finalePostcard: 'Capture Finale Postcard',
    finaleContinue: 'Keep Roaming Freely',
    finaleLabels: ['Spine-Seals', 'Wonder Seals', 'Pastimes', 'Lanterns Lit']
  }
};

const wrap = document.getElementById('canvas-wrap');
function showWebGLFallback(detail) {
  const fb = document.getElementById('webgl-fallback');
  const msg = document.getElementById('webgl-fallback-msg');
  if (msg && detail) msg.textContent = detail;
  if (fb) fb.classList.add('show');
  const cov = document.getElementById('cover-overlay');
  if (cov) cov.classList.add('hidden');
}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false
  });
} catch (err) {
  showWebGLFallback('WebGL 初始化失败：请开启浏览器硬件加速，或使用最新版 Chrome / Edge / Safari 重试。');
  throw err;
}
// Quality presets (persisted) + adaptive resolution keep a steady 60 FPS across GPUs
const QUALITY_STORE_KEY = 'popupAtlas.quality.v1';
const QUALITY_ORDER = ['high', 'balanced', 'lite'];
let qualityPreset = 'high';
try {
  const savedQ = localStorage.getItem(QUALITY_STORE_KEY);
  if (QUALITY_ORDER.includes(savedQ)) qualityPreset = savedQ;
  else if (window.matchMedia?.('(pointer: coarse)').matches) qualityPreset = 'balanced';
} catch (_) { /* ignore */ }
function getMaxPixelRatioForQuality(mode) {
  const dpr = window.devicePixelRatio || 1;
  if (mode === 'lite') return Math.min(dpr, 0.95);
  if (mode === 'balanced') return Math.min(dpr, 1.15);
  return Math.min(dpr, 1.5);
}
let currentPixelRatio = getMaxPixelRatioForQuality(qualityPreset);
renderer.setPixelRatio(currentPixelRatio);
renderer.info.autoReset = false;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.localClippingEnabled = true;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xe3ecef, 0.0026);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.4, 180);

const maps = createPaperTextures();
const mats = createPaperMaterialLibrary(maps);
const audio = new PaperSoundEngine();
const symphony = new PaperSymphonyEngine(audio);
const lighting = createLightingAndPostFX(renderer, scene, camera);
lighting.setQuality(qualityPreset);

// Shadow-proxy layer routing: baked pop-ups cast shadows through ONE merged proxy mesh on
// layer 1. The main pass only sees layer 0; the sun's shadow pass additionally sees layer 1.
let shadowLayerPass = false;
Object.defineProperty(camera.layers, 'mask', {
  get: () => (shadowLayerPass ? 3 : 1),
  set: () => {}
});
scene.onBeforeRender = () => {
  shadowLayerPass = false;
};
{
  const sunShadow = lighting.sunLight.shadow;
  const origUpdate = sunShadow.updateMatrices.bind(sunShadow);
  sunShadow.updateMatrices = (light, vp) => {
    shadowLayerPass = true;
    origUpdate(light, vp);
  };
}
const atlasBook = createGrandAtlasBook(maps, mats);
scene.add(atlasBook.root);

const traveler = createPapercraftTraveler(maps, mats);
const startX = getRoadCenterX(2.4);
traveler.root.position.set(startX, 0.065, 2.4);
scene.add(traveler.root);

// Chapter-reactive drifting origami petals, ginkgo fans, maple leaves & snowflakes!
const breezeParticles = new PaperBreezeParticleSystem(scene, mats);

// Four-season system, crane flights & wish-boat flotilla (secret alcove rewards)
const seasons = new SeasonSystem({ lighting, audio });
const cranes = new CraneFlock(scene, mats);
const fleet = new WishBoatFleet(scene, mats, audio, { getRiverCenterX, getRiverHalfWidth }, cranes);

// Crisp coral-vermilion ink target ring on ivory paper
const targetRingGeo = new THREE.RingGeometry(0.18, 0.25, 24);
targetRingGeo.rotateX(-Math.PI / 2);
const targetRingMat = new THREE.MeshBasicMaterial({
  color: 0xd95348,
  transparent: true,
  opacity: 0.0,
  side: THREE.DoubleSide
});
const targetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
scene.add(targetRing);

let lang = 'zh';
let autoWander = false;
let ledgerOpen = false;
let postcardOpen = false;

const keys = new Set();
let walkTarget = null;
let pendingAutoAction = null;
let playerVel = new THREE.Vector3();
let playerHeading = Math.PI;
let verticalVel = 0;
let traversalMode = 'walk';
let cameraOrbitYaw = -0.23;
let cameraPitchScale = 1.0;
let cameraZoom = 1.0;
let isRightDragging = false;
let dragPrevX = 0;
let dragPrevY = 0;
let currentPromptAction = null;
let walkStuckTime = 0;
let lastWalkCheckPos = new THREE.Vector3();
let lastHoverCheckMs = 0;

// Secret alcove mini-game director (created before the world so chunks can register alcoves)
if (new URLSearchParams(location.search).get('reset') === '1') {
  try {
    localStorage.removeItem('popupAtlas.alcoves.v1');
    localStorage.removeItem('popupAtlas.story.v1');
  } catch (e) { /* ignore */ }
}
const director = new AlcoveDirector({
  mats,
  audio,
  getLang: () => lang,
  onOpenChange: (open) => {
    keys.clear();
    walkTarget = null;
    pendingAutoAction = null;
    playerVel.set(0, 0, 0);
    document.body.classList.toggle('mg-open', open);
    if (open) document.getElementById('ui-prompt').classList.remove('visible');
  },
  onReward: (type, result, record) => applyAlcoveReward(type, result, record)
});

// Restore a previously chosen season or shared ?season= URL param instantly
{
  const urlSeason = new URLSearchParams(location.search).get('season');
  const initialSeason = urlSeason || director.state.season;
  if (initialSeason) {
    seasons.setSeason(initialSeason, { instant: true });
  }
}

const quest = new SeasonalQuestManager({
  traveler,
  getLang: () => lang,
  audio,
  cranes,
  onToast: (msg) => showCustomToast(msg),
  onStateChange: () => updateCountersUI()
});
if (seasons.current) {
  quest.winterBlend = seasons.current === 'winter' ? 1 : 0;
  quest.summerBlend = seasons.current === 'summer' ? 1 : 0;
}

function getCourierQuestPayload() {
  const wishes = director.state.wishes || [];
  const lastWish = wishes.length ? wishes[wishes.length - 1] : null;
  return {
    hasWish: !!lastWish,
    claimed: quest.state.letterClaimed && quest.state.claimedWishChar === (lastWish?.char || null),
    wishChar: lastWish?.char || '愿',
    paperColor: lastWish?.color || '#f4b2bd'
  };
}

const story = new StoryManager({
  getLang: () => lang,
  onToast: (msg) => showCustomToast(msg),
  onChange: () => {
    world.lanternRadiusSq = story.hasUpgrade('lanternBloom') ? 15.5 : 6.5;
    skyFestival.setActive(story.state.festivalMode);
    if (story.state.festivalMode) {
      lighting.setPreset(4);
    }
    world.syncStoryVisuals();
    updateStoryBarUI();
    updateCountersUI();
  }
});
const skyFestival = new SkyLanternFestival(scene, mats);
skyFestival.setActive(story.state.festivalMode);

const world = new PopupWorldManager(scene, maps, mats, audio, {
  onWonderDiscovered: (info, totalCount) => {
    showStampToast(info);
    if (totalCount >= 3) quest.unlockOutfit('astral', false);
    renderLedgerGrid();
    updateCountersUI();
  },
  onRelicCollected: () => updateCountersUI(),
  onLanternLit: (totalLit) => {
    updateCountersUI();
    if (totalLit === 6 && !story.state.festivalMode) {
      story.toggleFestival();
      showCustomToast(lang === 'zh'
        ? '街灯连缀成星河 · 自动点亮【孔明灯夜市庆典】！按 [N] 可随时切换昼夜'
        : 'Six Lanterns Lit · Sky-Lantern Night Festival Awakened! Press [N] to toggle');
    }
  },
  onPullTabActivated: () => updateCountersUI(),
  onAlcoveBuilt: (rec) => director.onAlcoveBuilt(rec),
  onChunkDisposed: (idx) => director.onChunkDisposed(idx),
  onCourierBuilt: (cp) => cp.group.userData.setQuestState(getCourierQuestPayload()),
  onRingEvent: (rc, ev) => {
    const pent = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const freq = pent[Math.min(pent.length - 1, Math.max(0, ev.idx - 1))];
    audio.bell(freq, 0.09);
    const title = lang === 'zh' ? rc.titleZh : rc.titleEn;
    if (ev.kind === 'complete') {
      const first = story.markCourse(rc.chapterIdx);
      const bonus = first ? 5 : 2;
      world.collectedRelics += bonus;
      cranes.spawn(traveler.root.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 4, { lift: 1.3 });
      audio.playWonderStamp();
      showCustomToast(lang === 'zh'
        ? `穿环试炼圆满 · ${title} (${ev.total}/${ev.total})！折纸星 +${bonus}`
        : `Course Clear · ${title} (${ev.total}/${ev.total})! +${bonus} Stars`, 3800);
      updateCountersUI();
    } else {
      showCustomToast(lang === 'zh'
        ? `${title} · 已穿环 ${ev.idx}/${ev.total}`
        : `${title} · Gate ${ev.idx}/${ev.total}`, 1500);
    }
  },
  onWinterSanctuaryVisited: (ws) => {
    cranes.spawn(new THREE.Vector3(ws.x, 0.3, ws.z), 3, { lift: 1.25 });
    audio.bell(880, 0.08);
    const unlocked = quest.unlockOutfit('astral', true);
    if (!unlocked) {
      showCustomToast(lang === 'zh'
        ? '踏冰寻得「河心冰莲晶亭」· 折纸星 +3！'
        : 'Winter Frost-Lotus Sanctuary Discovered · +3 Stars!');
    }
    updateCountersUI();
  },
  onSummerRingPassed: (si, firstVisit) => {
    verticalVel = Math.max(verticalVel, 5.8);
    audio.chime(1046.5, 0.07, 0.8);
    if (firstVisit) {
      cranes.spawn(new THREE.Vector3(si.x, si.y, si.z), 2, { lift: 0.9 });
      showCustomToast(lang === 'zh'
        ? '穿过盛夏「云端风铃浮岛」· 热气流托举 & 折纸星 +3！'
        : 'Soared through Summer Cloud Arch · Thermal Boost & +3 Stars!');
      updateCountersUI();
    }
  }
});
world.storyState = story;
world.lanternRadiusSq = story.hasUpgrade('lanternBloom') ? 15.5 : 6.5;
world.winterBlend = quest.winterBlend;
world.summerBlend = quest.summerBlend;

function applyAlcoveReward(type, result, record) {
  const p = result.payload || {};
  world.collectedRelics += result.stars || 1;
  const origin = new THREE.Vector3(record.x, 0.9, record.z);
  switch (type) {
    case 'tea_pavilion':
      if (p.season) {
        seasons.setSeason(p.season);
        director.refreshSeasonSteles(p.season);
        world.triggerPageFoldWave(traveler.root.position.z);
        showSeasonToast(p.season);
        quest.unlockOutfit('celadon', false);
      }
      cranes.spawn(origin, 2, { lift: 1.1 });
      break;
    case 'waterfall':
      fleet.launchFromWaterfall(record, p.wish || { char: '愿' }, p.paperColor || '#ffffff');
      world.syncCourierPosts(getCourierQuestPayload());
      break;
    case 'flower_terraces':
      cranes.spawn(origin, 1, { lift: 0.9 });
      audio.success();
      break;
    case 'mountain_shrine':
      cranes.spawn(origin, 1, { lift: 1.4 });
      audio.bell(660, 0.08);
      break;
    case 'woodland_booknook':
      cranes.spawn(origin, Math.max(2, Math.min(5, p.pages || 2)), { lift: 1.2 });
      break;
    case 'bamboo_grove':
      fleet.launchLeafBoats(record.z + 0.6, 3 + Math.round((p.accuracy || 0) * 3));
      audio.clack(1.0, 0.18);
      break;
    case 'glider_belvedere':
      cranes.spawn(origin.clone().add(new THREE.Vector3(0, 1.2, 0)), 3, { lift: 1.3 });
      break;
    default:
      break;
  }
  updateCountersUI();
  renderLedgerGrid();
}

// UI Elements
const elTitle = document.getElementById('ui-title');
const elSub = document.getElementById('ui-subtitle');
const elHint = document.getElementById('ui-hint');
const elStats = document.getElementById('ui-stats');
const elChapterBadge = document.getElementById('ui-chapter');
const elModePill = document.getElementById('ui-mode-pill');
const elPromptBanner = document.getElementById('ui-prompt');
const elStampToast = document.getElementById('stamp-toast');
const elLedgerModal = document.getElementById('ledger-overlay');
const elLedgerGrid = document.getElementById('ledger-grid');
const elPostcardModal = document.getElementById('postcard-overlay');
const elPostcardCanvas = document.getElementById('postcard-canvas');
const elPostcardSeals = document.getElementById('postcard-seals');
const elPostcardNote = document.getElementById('postcard-note');
const elWorkshopDock = document.getElementById('workshop-dock');
const elWorkshopProps = document.getElementById('workshop-props');

const btnWander = document.getElementById('btn-wander');
const btnAudio = document.getElementById('btn-audio');
const btnMusic = document.getElementById('btn-music');
const btnLight = document.getElementById('btn-light');
const btnWave = document.getElementById('btn-wave');
const btnWorkshop = document.getElementById('btn-workshop');
const btnLedger = document.getElementById('btn-ledger');
const btnPhoto = document.getElementById('btn-photo');
const btnLang = document.getElementById('btn-lang');
const btnSavePostcard = document.getElementById('btn-save-postcard');
const btnClearStamps = document.getElementById('btn-clear-stamps');
const btnShareSeed = document.getElementById('btn-share-seed');

const postcardStudio = new PostcardStudio({
  canvas: elPostcardCanvas,
  getLang: () => lang,
  audio
});

const workshop = new DioramaWorkshop({
  scene,
  mats,
  audio,
  getLang: () => lang,
  sampleSurface: (x, z) => world.sampleSurface(x, z),
  onToast: (m) => showCustomToast(m),
  onChange: () => renderWorkshopDock()
});

function renderWorkshopDock() {
  if (!elWorkshopDock) return;
  const zh = lang === 'zh';
  elWorkshopDock.classList.toggle('open', workshop.active);
  if (btnWorkshop) btnWorkshop.classList.toggle('active', workshop.active);
  elWorkshopProps.innerHTML = WORKSHOP_PROPS.map((p) => `
    <button class="ws-prop-btn ${workshop.selectedType === p.id ? 'active' : ''}" data-prop="${p.id}" type="button">
      <i>${p.icon}</i><span>${zh ? p.zh : p.en}</span>
    </button>
  `).join('');
  elWorkshopProps.querySelectorAll('.ws-prop-btn').forEach((b) => {
    b.addEventListener('click', () => workshop.selectProp(b.dataset.prop));
  });
  document.getElementById('ws-rotate').textContent = zh
    ? `旋转 ${workshop.rotationStep * 45}°`
    : `Rot ${workshop.rotationStep * 45}°`;
  document.getElementById('ws-undo').textContent = zh
    ? `撤销 (${workshop.items.length})`
    : `Undo (${workshop.items.length})`;
  document.getElementById('ws-clear').textContent = zh ? '清空' : 'Clear';
  document.getElementById('ws-done').textContent = zh ? '收起 [B]' : 'Done [B]';
}
document.getElementById('ws-rotate').addEventListener('click', () => workshop.rotateNext());
document.getElementById('ws-undo').addEventListener('click', () => workshop.undoLast());
document.getElementById('ws-clear').addEventListener('click', () => workshop.clearAll());
document.getElementById('ws-done').addEventListener('click', () => workshop.toggle(false));

function refreshUIText() {
  const t = I18N[lang];
  elTitle.textContent = t.title;
  elSub.textContent = t.subtitle;
  elHint.textContent = t.hint;

  btnWander.textContent = autoWander ? t.wanderOn : t.wanderOff;
  btnWander.classList.toggle('active', autoWander);

  btnAudio.textContent = audio.enabled ? t.audioOn : t.audioOff;
  btnAudio.classList.toggle('active', audio.enabled);

  if (btnMusic) {
    btnMusic.textContent = symphony.enabled ? t.musicOn : t.musicOff;
    btnMusic.classList.toggle('active', symphony.enabled && audio.enabled);
  }

  const presetIdx = lighting.getPresetIndex();
  const preset = lighting.getCurrentPreset();
  const shortLight = t.lightShort[presetIdx] || (lang === 'zh' ? preset.nameZh : preset.nameEn);
  btnLight.textContent = `${t.lightBtn} · ${shortLight}`;
  btnLight.title = lang === 'zh' ? preset.nameZh : preset.nameEn;
  const btnFestival = document.getElementById('btn-festival');
  if (btnFestival) {
    btnFestival.textContent = t.festivalBtn;
    btnFestival.classList.toggle('active', !!story.state.festivalMode);
  }
  btnWave.textContent = t.waveBtn;
  if (btnWorkshop) btnWorkshop.textContent = t.workshopBtn;
  btnLedger.textContent = `${t.ledgerBtn} ${world.discoveredWonders.size}/${WONDERS_CATALOG.length}`;
  btnPhoto.textContent = t.photoBtn;
  btnLang.textContent = t.langSwitchBtn;

  const btnMenuEl = document.getElementById('btn-menu');
  if (btnMenuEl) btnMenuEl.textContent = t.menuBtn;
  const elDLPlay = document.getElementById('drawer-lbl-play');
  const elDLSys = document.getElementById('drawer-lbl-sys');
  const elDLSave = document.getElementById('drawer-lbl-save');
  if (elDLPlay) elDLPlay.textContent = t.drawerPlay;
  if (elDLSys) elDLSys.textContent = t.drawerSys;
  if (elDLSave) elDLSave.textContent = t.drawerSave;
  const btnQualityEl = document.getElementById('btn-quality');
  const btnCoverQEl = document.getElementById('btn-cover-quality');
  const qText = t.qualityLabels[qualityPreset] || t.qualityLabels.high;
  if (btnQualityEl) btnQualityEl.textContent = qText;
  if (btnCoverQEl) btnCoverQEl.textContent = qText;
  const btnReopenCover = document.getElementById('btn-reopen-cover');
  if (btnReopenCover) btnReopenCover.textContent = t.reopenCover;
  const btnResetSave = document.getElementById('btn-reset-save');
  if (btnResetSave && !btnResetSave.classList.contains('confirm')) btnResetSave.textContent = t.resetSave;
  const elSeedTag = document.getElementById('drawer-seed-tag');
  if (elSeedTag) elSeedTag.textContent = ATLAS_SEED_STR;

  // Cover & Finale localized text
  const elCovTitle = document.getElementById('cover-title');
  const elCovSub = document.getElementById('cover-sub');
  const elCovBtn = document.getElementById('btn-start-journey');
  const elCovLang = document.getElementById('btn-cover-lang');
  const elCovFeats = document.getElementById('cover-features');
  const hasSavedProgress = story.restoredCount() > 0 || director.completedCount > 0;
  if (elCovTitle) elCovTitle.textContent = t.coverTitle;
  if (elCovSub) elCovSub.textContent = t.coverSub;
  if (elCovBtn) elCovBtn.textContent = hasSavedProgress ? t.coverContinue : t.coverStart;
  if (elCovLang) elCovLang.textContent = t.coverLangToggle;
  if (elCovFeats) {
    elCovFeats.innerHTML = t.coverChips.map((c) => `<span class="cover-chip">${c}</span>`).join('');
  }
  const elFnTitle = document.getElementById('finale-title');
  const elFnBody = document.getElementById('finale-body');
  const elFnPost = document.getElementById('btn-finale-postcard');
  const elFnCont = document.getElementById('btn-finale-continue');
  if (elFnTitle) elFnTitle.textContent = t.finaleTitle;
  if (elFnBody) elFnBody.textContent = t.finaleBody;
  if (elFnPost) elFnPost.textContent = t.finalePostcard;
  if (elFnCont) elFnCont.textContent = t.finaleContinue;
  ['fn-lbl-seals', 'fn-lbl-wonders', 'fn-lbl-alcoves', 'fn-lbl-lanterns'].forEach((id, idx) => {
    const el = document.getElementById(id);
    if (el && t.finaleLabels[idx]) el.textContent = t.finaleLabels[idx];
  });

  document.querySelectorAll('.chapter-tab').forEach((tab, idx) => {
    if (t.chapterTabs[idx]) tab.textContent = t.chapterTabs[idx];
  });
  const btnCloseLedger = document.getElementById('btn-close-ledger');
  const btnClosePostcard = document.getElementById('btn-close-postcard');
  if (btnCloseLedger) btnCloseLedger.textContent = t.closeEsc;
  if (btnClosePostcard) btnClosePostcard.textContent = t.closeEsc;
  const elSeasonPill = document.getElementById('stat-season');
  const elOutfitPill = document.getElementById('stat-outfit');
  if (elSeasonPill) elSeasonPill.title = t.seasonTip;
  if (elOutfitPill) elOutfitPill.title = t.outfitTip;
  const tbGlide = document.getElementById('touch-btn-glide');
  const tbAct = document.getElementById('touch-btn-act');
  if (tbGlide) tbGlide.textContent = t.touchGlide;
  if (tbAct) tbAct.textContent = t.touchAct;

  document.getElementById('ledger-title').textContent = t.ledgerTitle;
  document.getElementById('ledger-sub').textContent = t.ledgerSub;
  document.getElementById('postcard-caption').textContent = t.postcardTitle;
  document.getElementById('postcard-hint').textContent = t.postcardHint;
  btnSavePostcard.textContent = t.downloadSnap;
  if (btnClearStamps) btnClearStamps.textContent = t.clearStampsBtn;
  if (btnShareSeed) btnShareSeed.textContent = t.shareSeedBtn;

  renderWorkshopDock();
  updateStoryBarUI();
  updateCountersUI();
  renderLedgerGrid();
}

const elStoryBar = document.getElementById('ui-story-bar');
const elStoryTag = document.getElementById('ui-story-tag');
const elStoryText = document.getElementById('ui-story-text');
const elStoryUpgrades = document.getElementById('ui-story-upgrades');
const elStoryDialog = document.getElementById('story-dialog');
let storyDialogOpen = false;
let storyDialogChapter = 0;

function updateStoryBarUI() {
  if (!elStoryText) return;
  const zh = lang === 'zh';
  if (elStoryTag) elStoryTag.textContent = zh ? '残卷' : 'Quest';
  elStoryText.textContent = story.getActiveObjectiveText(activeChapterIdx);
  if (elStoryUpgrades) {
    elStoryUpgrades.innerHTML = STORY_ACTS
      .filter((a) => story.hasUpgrade(a.upgradeId))
      .map((a) => `<span class="upg-chip">${zh ? a.badgeZh : a.badgeEn}</span>`)
      .join('');
  }
  const btnFestival = document.getElementById('btn-festival');
  if (btnFestival) btnFestival.classList.toggle('active', !!story.state.festivalMode);
}

function openStoryDialog(chIdx) {
  const act = STORY_ACTS[chIdx] || STORY_ACTS[0];
  storyDialogChapter = act.chapter;
  storyDialogOpen = true;
  story.markTalked(act.chapter);
  const zh = lang === 'zh';
  const done = story.isRestored(act.chapter);
  document.getElementById('sd-avatar').textContent = zh ? (act.sealZh || act.npcNameZh.slice(-1)) : act.npcNameEn[0];
  document.getElementById('sd-speaker').textContent = zh ? act.npcNameZh : act.npcNameEn;
  document.getElementById('sd-act').textContent = zh ? act.titleZh : act.titleEn;
  document.getElementById('sd-body').textContent = done
    ? (zh ? act.doneZh : act.doneEn)
    : (zh ? act.introZh : act.introEn);
  document.getElementById('sd-reward').textContent = done
    ? (zh ? `已习得旅艺 · ${act.upgradeNameZh}` : `Unlocked · ${act.upgradeNameEn}`)
    : (zh ? `修复报酬 · ${act.upgradeNameZh}` : `Reward · ${act.upgradeNameEn}`);
  document.getElementById('sd-close').textContent = zh ? '关闭 · Esc' : 'Close · Esc';
  document.getElementById('sd-ok').textContent = zh ? '继续探索 · E' : 'Continue · E';
  elStoryDialog.classList.add('open');
  audio.bell(660, 0.06);
}

function closeStoryDialog() {
  storyDialogOpen = false;
  elStoryDialog.classList.remove('open');
}

document.getElementById('sd-close')?.addEventListener('click', closeStoryDialog);
document.getElementById('sd-ok')?.addEventListener('click', closeStoryDialog);
elStoryBar?.addEventListener('click', () => {
  audio.ensureContext();
  if (story.restoredCount() >= 4) {
    openFinaleModal();
    return;
  }
  if (storyDialogOpen) closeStoryDialog();
  else openStoryDialog(activeChapterIdx);
});

function toggleNightFestival() {
  audio.ensureContext();
  const on = story.toggleFestival();
  if (on) {
    lighting.setPreset(4);
    showCustomToast(lang === 'zh'
      ? '孔明灯萤火夜市已点亮 · 44 盏纸灯凌空升起！'
      : 'Sky-Lantern Night Festival Lit · Paper Lanterns Rising!');
  } else {
    lighting.setPreset(CHAPTERS[activeChapterIdx]?.lightingPreset ?? 0);
    showCustomToast(lang === 'zh' ? '已切回章节晴昼日光' : 'Returned to Chapter Daylight');
  }
  refreshUIText();
}
document.getElementById('btn-festival')?.addEventListener('click', toggleNightFestival);

function updateCountersUI() {
  const t = I18N[lang];
  btnLedger.textContent = `${t.ledgerBtn} ${world.discoveredWonders.size}/${WONDERS_CATALOG.length}`;
  document.getElementById('stat-stamps').textContent = `${t.stampsLabel} ${world.discoveredWonders.size}/8`;
  document.getElementById('stat-relics').textContent = `✦ ${t.relicsLabel} ${world.collectedRelics}`;
  document.getElementById('stat-lanterns').textContent = `☀ ${t.lanternsLabel} ${world.litLanterns}`;
  document.getElementById('stat-alcoves').textContent = `❀ ${t.alcovesLabel} ${director.completedCount}/7`;
  const sInfo = seasons.getInfo();
  const elSeason = document.getElementById('stat-season');
  elSeason.textContent = sInfo ? `${t.seasonPrefix}${lang === 'zh' ? sInfo.zh : sInfo.en}` : t.seasonNatural;
  elSeason.classList.toggle('active', !!sInfo);

  const elOutfit = document.getElementById('stat-outfit');
  if (elOutfit) {
    const oInfo = quest.activeOutfitInfo;
    elOutfit.textContent = `${t.outfitPrefix}${lang === 'zh' ? oInfo.nameZh : oInfo.nameEn} (${quest.state.unlockedOutfits.length}/4)`;
  }

  const modeLabel =
    traversalMode === 'glide' ? t.modeGlide :
    traversalMode === 'skate' ? t.modeSkate :
    traversalMode === 'boat' ? t.modeBoat : t.modeWalk;
  elModePill.textContent = modeLabel;
}

let toastTimer = null;
function showCustomToast(text, duration = 3600) {
  elStampToast.textContent = text;
  elStampToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elStampToast.classList.remove('show'), duration);
}
function showSeasonToast(seasonId) {
  const t = I18N[lang];
  const info = SEASONS.find((s) => s.id === seasonId);
  if (!info) return;
  elStampToast.textContent = `${t.seasonToast}「${lang === 'zh' ? info.zh : info.en}」`;
  elStampToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elStampToast.classList.remove('show'), 3600);
}

function showStampToast(info) {
  const t = I18N[lang];
  const name = lang === 'zh' ? `${info.nameZh}「${info.sealZh}」` : info.nameEn;
  elStampToast.textContent = `${t.stampToastPrefix}${name}`;
  elStampToast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elStampToast.classList.remove('show'), 3400);
}

function renderLedgerGrid() {
  const t = I18N[lang];
  elLedgerGrid.innerHTML = '';
  WONDERS_CATALOG.forEach((w) => {
    const unlocked = world.discoveredWonders.has(w.id);
    const card = document.createElement('div');
    card.className = `wonder-card ${unlocked ? 'unlocked' : 'locked'}`;
    const ch = CHAPTERS[w.chapter];
    const chLabel = lang === 'zh' ? ch.titleZh.split('·')[0] : `Ch. ${w.chapter + 1}`;
    const title = lang === 'zh' ? w.nameZh : w.nameEn;
    const sealText = unlocked ? (lang === 'zh' ? w.sealZh : (w.sealEn || w.sealZh)) : t.unsealed;
    card.innerHTML = `
      <div class="wonder-top">
        <span class="wonder-ch">${chLabel}</span>
        <span class="wonder-seal">${sealText}</span>
      </div>
      <div class="wonder-name">${unlocked ? title : '？？？'}</div>
      <div class="wonder-desc">${unlocked ? (lang === 'zh' ? w.nameEn : w.nameZh) : t.undiscovered}</div>
    `;
    elLedgerGrid.appendChild(card);
  });
  director.renderLedger(document.getElementById('alcove-ledger'));
}

let activeChapterIdx = 0;

function applyChapterTeleport(chapterIdx) {
  const targetChunk = -(chapterIdx * 3);
  // Spawn slightly forward in camera Z (especially Chapter II Windmill!) so traveler stands in clear sunlit view
  const spawnOffsetZ = chapterIdx === 1 ? 2.6 : 1.6;
  const targetZ = targetChunk * CHUNK_LEN + spawnOffsetZ;
  const targetX = (chapterIdx === 1 || chapterIdx === 2) ? getRiverCenterX(targetZ) : getRoadCenterX(targetZ);
  const spawnSurf = world.sampleSurface(targetX, targetZ);
  traveler.root.position.set(targetX, spawnSurf.y, targetZ);
  world.resolveObstacles(traveler.root.position, 0.38);
  walkTarget = null;
  pendingAutoAction = null;
  traversalMode = 'walk';
  verticalVel = 0;
  playerVel.set(0, 0, 0);
  if (!seasons.current && !story.state.festivalMode) lighting.setPreset(CHAPTERS[chapterIdx].lightingPreset);
  world.update(0.016, 0, traveler.root.position, targetZ - 3.6, { immediate: true });
  camera.position.set(
    targetX * 0.38 + Math.sin(cameraOrbitYaw) * (21.8 * cameraZoom),
    15.4 * cameraZoom,
    (targetZ - 3.6) + Math.cos(cameraOrbitYaw) * (21.8 * cameraZoom)
  );
  activeChapterIdx = chapterIdx;
  perfGraceUntil = performance.now() + 3500;
  refreshUIText();
  document.querySelectorAll('.chapter-tab').forEach((b, idx) => {
    b.classList.toggle('active', idx === chapterIdx);
  });
}

function jumpToChapter(chapterIdx, { instant = false } = {}) {
  if (instant) {
    applyChapterTeleport(chapterIdx);
    world.triggerPageFoldWave(traveler.root.position.z);
    return;
  }
  const dir = chapterIdx >= activeChapterIdx ? 1 : -1;
  audio.playPageTurnSweep();
  document.querySelectorAll('.chapter-tab').forEach((b, idx) => {
    b.classList.toggle('active', idx === chapterIdx);
  });
  atlasBook.triggerPageTurn(dir, () => {
    applyChapterTeleport(chapterIdx);
  });
}

function collectUnlockedSeals() {
  const seals = ['漫游', '奇境'];
  const sInfo = seasons.getInfo();
  if (sInfo) seals.push(sInfo.seal);
  WONDERS_CATALOG.forEach((w) => {
    if (world.discoveredWonders.has(w.id)) seals.push(w.sealZh);
  });
  Object.entries(ALCOVE_GAMES).forEach(([type, def]) => {
    if ((director.state.best[type] || 0) > 0) seals.push(def.seal);
  });
  return [...new Set(seals)];
}

function renderPostcardSeals() {
  if (!elPostcardSeals) return;
  const seals = collectUnlockedSeals();
  if (!seals.includes(postcardStudio.selectedSeal)) {
    postcardStudio.selectedSeal = seals[0];
  }
  elPostcardSeals.innerHTML = seals.map((s) => `
    <button class="seal-chip ${postcardStudio.selectedSeal === s ? 'active' : ''}" data-seal="${s}" type="button">${s}</button>
  `).join('');
  elPostcardSeals.querySelectorAll('.seal-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      postcardStudio.selectedSeal = btn.dataset.seal;
      renderPostcardSeals();
    });
  });
}

function togglePostcard() {
  postcardOpen = !postcardOpen;
  if (postcardOpen) {
    if (workshop.active) workshop.toggle(false);
    lighting.composer.render();
    const ch = CHAPTERS[activeChapterIdx] || CHAPTERS[0];
    const sInfo = seasons.getInfo();
    renderPostcardSeals();
    postcardStudio.captureFromRenderer(renderer.domElement, {
      chapterTitle: lang === 'zh' ? ch.titleZh : ch.titleEn,
      seasonLabel: sInfo ? (lang === 'zh' ? sInfo.zh : sInfo.en) : ''
    });
    elPostcardNote.value = postcardStudio.inscription;
  }
  elPostcardModal.classList.toggle('open', postcardOpen);
}

function toggleLedger() {
  ledgerOpen = !ledgerOpen;
  if (ledgerOpen) renderLedgerGrid();
  elLedgerModal.classList.toggle('open', ledgerOpen);
}

btnWander.addEventListener('click', () => {
  audio.ensureContext();
  autoWander = !autoWander;
  walkTarget = null;
  refreshUIText();
});

btnAudio.addEventListener('click', () => {
  audio.toggle();
  refreshUIText();
});

btnMusic.addEventListener('click', () => {
  audio.ensureContext();
  symphony.toggle();
  refreshUIText();
});

btnLight.addEventListener('click', () => {
  audio.ensureContext();
  lighting.setPreset(lighting.getPresetIndex() + 1);
  audio.playPaperFold(1.15, 0.06);
  refreshUIText();
});

btnWave.addEventListener('click', () => {
  audio.ensureContext();
  world.triggerPageFoldWave(traveler.root.position.z);
});

btnWorkshop.addEventListener('click', () => {
  audio.ensureContext();
  workshop.toggle();
});

btnLedger.addEventListener('click', () => {
  audio.ensureContext();
  toggleLedger();
});

btnPhoto.addEventListener('click', () => {
  audio.ensureContext();
  togglePostcard();
});

btnLang.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  refreshUIText();
});

btnSavePostcard.addEventListener('click', (e) => {
  e.stopPropagation();
  const a = document.createElement('a');
  a.href = postcardStudio.toDataURL();
  a.download = `popup-atlas-postcard-${Date.now()}.png`;
  a.click();
});

btnClearStamps.addEventListener('click', (e) => {
  e.stopPropagation();
  postcardStudio.clearStamps();
});

elPostcardNote.addEventListener('input', () => {
  postcardStudio.setInscription(elPostcardNote.value);
});

btnShareSeed.addEventListener('click', async (e) => {
  e.stopPropagation();
  const seedVal = ATLAS_SEED_STR || `atlas-${Math.floor(1000 + Math.random() * 9000)}`;
  const url = new URL(location.href);
  url.searchParams.delete('play');
  url.searchParams.delete('qa');
  url.searchParams.delete('reset');
  url.searchParams.set('seed', seedVal);
  url.searchParams.set('ch', String(activeChapterIdx));
  if (seasons.current) url.searchParams.set('season', seasons.current);
  else url.searchParams.delete('season');
  const shareText = url.toString();
  try {
    await navigator.clipboard.writeText(shareText);
  } catch (_) {
    /* fallback if clipboard blocked */
  }
  history.replaceState(null, '', shareText);
  showCustomToast(lang === 'zh'
    ? `已生成并复制当前书页种子链接（seed=${seedVal}）`
    : `Copied Atlas Share URL (seed=${seedVal})`);
});

elLedgerModal.addEventListener('click', (e) => {
  if (e.target === elLedgerModal) toggleLedger();
});
elPostcardModal.addEventListener('click', (e) => {
  if (e.target === elPostcardModal) togglePostcard();
});
document.getElementById('btn-close-ledger')?.addEventListener('click', () => {
  if (ledgerOpen) toggleLedger();
});
document.getElementById('btn-close-postcard')?.addEventListener('click', () => {
  if (postcardOpen) togglePostcard();
});

document.querySelectorAll('.chapter-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.ensureContext();
    jumpToChapter(Number(btn.dataset.ch));
  });
});

// Season pill: click to return to the chapter's natural season
document.getElementById('stat-season').addEventListener('click', () => {
  if (!seasons.current) return;
  const chapter = CHAPTERS.find((c) => c.id === Number(document.querySelector('.chapter-tab.active')?.dataset.ch || 0)) || CHAPTERS[0];
  seasons.clear(chapter.lightingPreset);
  director.state.season = null;
  director.save();
  director.refreshSeasonSteles(null);
  audio.playPaperFold(0.9, 0.1);
  updateCountersUI();
});

document.getElementById('stat-outfit').addEventListener('click', () => {
  audio.ensureContext();
  quest.cycleOutfit();
});

const elLetterModal = document.getElementById('letter-overlay');
let letterOpen = false;
function openCourierLetter(cp) {
  const q = getCourierQuestPayload();
  if (!q.hasWish) {
    showCustomToast(lang === 'zh'
      ? '守埠木偶：「先去第一章三叠飞瀑放流一只折纸许愿船，顺水漂来必有回信！」'
      : 'Bridge-Keeper: "Release a Wish Boat at Ch.I Waterfall first, and return here for a reply!"', 4200);
    audio.clack(1.1, 0.14);
    return;
  }
  letterOpen = true;
  const zh = lang === 'zh';
  document.getElementById('letter-seal').textContent = q.wishChar;
  document.getElementById('letter-title').textContent = zh
    ? `桃霞河埠 ·「${q.wishChar}」字纸舟回信`
    : `Rosy Quay · Reply to Your “${q.wishChar}” Boat`;
  document.getElementById('letter-body').textContent = zh
    ? `展信佳：今晨桃霞初霁，守埠人于三孔虹桥下拾得君自翠谷飞瀑放流之「${q.wishChar}」字折纸轻舟。一纸波涛万里，船帆朱砂犹温。特裁桃霞云锦，折成羽氅一袭相赠，愿君此后踏雪乘风，皆如今朝所愿。`
    : `Greetings, traveler: At rosy dawn beneath the Three-Arch Viaduct, I caught the little “${q.wishChar}” origami skiff you set adrift down the Spring Valley falls. Its vermilion calligraphy survived the rapids untouched. Please accept this Rosy Brocade Cloak for the skies ahead.`;
  const firstClaim = !q.claimed;
  document.getElementById('letter-reward').textContent = firstClaim
    ? (zh ? '跨章漂流圆满 · 解锁并换上「桃霞织锦氅」 · 折纸星 +5' : 'Quest Complete · Unlocked “Rosy Brocade Cloak” · +5 Origami Stars')
    : (zh ? '已珍藏此封河埠回信 · 已为你换上「桃霞织锦氅」' : 'Treasured Quay Letter · Equipped “Rosy Brocade Cloak”');
  elLetterModal.classList.add('open');

  if (firstClaim) {
    quest.state.letterClaimed = true;
    quest.state.claimedWishChar = q.wishChar;
    world.collectedRelics += 5;
    cranes.spawn(new THREE.Vector3(cp.x, 0.8, cp.z), 4, { lift: 1.35 });
  }
  quest.unlockOutfit('brocade', true);
  world.syncCourierPosts(getCourierQuestPayload());
  audio.playWonderStamp();
  updateCountersUI();
}
function closeCourierLetter() {
  letterOpen = false;
  elLetterModal.classList.remove('open');
}
document.getElementById('btn-close-letter').addEventListener('click', closeCourierLetter);
elLetterModal.addEventListener('click', (e) => {
  if (e.target === elLetterModal) closeCourierLetter();
});

let airBoostUsed = false;

function startGliderJump() {
  audio.ensureContext();
  const pos = traveler.root.position;
  const surf = world.sampleSurface(pos.x, pos.z);
  const nearUpdraft = world.checkUpdraftAt(pos.x, pos.z);
  const summerBoost = seasons.current === 'summer' ? 1.28 : 1.0;

  if (traversalMode === 'skate' && story.hasUpgrade('iceDash') && !nearUpdraft) {
    // Frost-Edge Skates: crisp forward spin-dash across the glacier!
    playerVel.x += Math.sin(playerHeading) * 4.4;
    playerVel.z += Math.cos(playerHeading) * 4.4;
    audio.playPaperFold(1.55, 0.11);
    return;
  }

  if (traversalMode !== 'glide') {
    traversalMode = 'glide';
    airBoostUsed = false;
    verticalVel = (nearUpdraft ? 6.1 : 4.55) * summerBoost;
    if (pos.y <= surf.y + 0.1) {
      pos.y += 0.24;
    }
    audio.playPaperFold(1.35, 0.1);
    updateCountersUI();
  } else if (nearUpdraft) {
    airBoostUsed = false;
    verticalVel = 5.6 * summerBoost;
    audio.playPaperFold(1.4, 0.08);
  } else if (story.hasUpgrade('doubleGlide') && !airBoostUsed) {
    // Double-Updraft Wings: thrilling mid-air wing flap!
    airBoostUsed = true;
    verticalVel = 5.1 * summerBoost;
    playerVel.x += Math.sin(playerHeading) * 2.5;
    playerVel.z += Math.cos(playerHeading) * 2.5;
    audio.playPaperFold(1.62, 0.12);
    audio.bell(880, 0.05);
  }
}

function handleMechanismInteract(m) {
  const res = m.group.userData.activate();
  if (!res) return;
  const zh = lang === 'zh';
  if (m.kind === 'volvelle_turntable') {
    audio.playPullTab();
    if (res === 'solved') {
      story.markMechanism(m.key);
      if (m.onSolved) m.onSolved();
      world.collectedRelics += 3;
      cranes.spawn(new THREE.Vector3(m.x, m.originY + 0.8, m.z), 3, { lift: 1.2 });
      audio.playWonderStamp();
      showCustomToast(zh
        ? '风向圆盘机关咔哒锁合！大风车风道已唤醒 · 折纸星 +3'
        : 'Volvelle Disc Locked! Windmill Updraft Awakened · +3 Stars', 3600);
      updateCountersUI();
    } else {
      const step = m.group.userData.getStep();
      showCustomToast(zh
        ? `书页圆盘旋转至 ${step * 90}° · 继续点击对准红色箭标 (180°)`
        : `Volvelle turned to ${step * 90}° · Align red arrow to 180°`, 2000);
    }
    return;
  }
  if (m.kind === 'opera_stage') {
    audio.playPullTab();
    audio.bell(587 + (m.group.userData.getProgress() || 1) * 95, 0.08);
    const faceName = m.group.userData.getFaceName ? m.group.userData.getFaceName() : '川剧脸谱';
    const prog = m.group.userData.getProgress ? m.group.userData.getProgress() : 1;
    if (res === 'solved') {
      story.markMechanism(m.key);
      world.collectedRelics += 4;
      cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.6, m.originZ), 5, { lift: 1.4 });
      audio.playWonderStamp();
      showCustomToast(zh
        ? `川剧变脸圆满谢幕（${faceName} · 4/4）！折纸星 +4`
        : `Sichuan Opera Face-Change Finale (4/4)! +4 Origami Stars`, 4000);
      updateCountersUI();
    } else {
      showCustomToast(zh
        ? `咔哒变脸！【${faceName}】(${prog}/4) · 再拉朱红纸条继续变脸！`
        : `Face Changed! (${prog}/4) · Pull tab again for the next Opera mask!`, 2400);
    }
    return;
  }

  story.markMechanism(m.key);
  if (m.onSolved) m.onSolved();
  audio.playPullTab();

  if (m.kind === 'accordion_stairs') {
    showCustomToast(zh
      ? '立体书【折扇天梯】展开！沿着纸阶走上高台开启黄金星匣吧'
      : 'Accordion Stairs Unfolded! Climb up to the overlook for the Star Chest!', 3600);
  } else if (m.kind === 'flip_glacier_bridge') {
    world.collectedRelics += 3;
    cranes.spawn(new THREE.Vector3(m.originX, 0.8, m.originZ), 3, { lift: 1.2 });
    showCustomToast(zh
      ? '【星轨翻页冰桥】翻折架通冰河！折纸星 +3'
      : 'Glacier Flip-Page Bridge Spanned! +3 Origami Stars', 3600);
  } else if (m.kind === 'drawbridge') {
    world.collectedRelics += 3;
    cranes.spawn(new THREE.Vector3(m.originX, 0.9, m.originZ), 3, { lift: 1.2 });
    audio.playWonderStamp();
    showCustomToast(zh
      ? '【双开剪纸水闸廊桥】优雅合拢贯通江南运河！折纸星 +3'
      : 'Jiangnan Double-Leaf Pop-Up Drawbridge Lowered! +3 Origami Stars', 3800);
  } else if (m.kind === 'lift_flap') {
    world.collectedRelics += 3;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.2, m.originZ), 4, { lift: 1.3 });
    audio.playWonderStamp();
    showCustomToast(zh
      ? '掀开【江南染坊立体折扉】，发现苏绣蓝印星匣！折纸星 +3'
      : 'Lifted Jiangnan Secret Flap Door! Found Indigo Star Chest (+3 Stars)', 3800);
  } else if (m.kind === 'panda_feed') {
    world.collectedRelics += 2;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.1, m.originZ), 3, { lift: 1.15 });
    audio.bell(784, 0.08);
    showCustomToast(zh
      ? '大熊猫母子开心嚼起嫩竹笋，赠你折纸星 +2！'
      : 'Giant Pandas happily munched the bamboo shoots! +2 Origami Stars', 3600);
  } else if (m.kind === 'silk_beacon') {
    world.collectedRelics += 2;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 2.5, m.originZ), 4, { lift: 1.4 });
    audio.playWonderStamp();
    const litCount = Object.keys(story.state.mechanisms || {}).filter((k) => k.includes('beacon_')).length;
    showCustomToast(zh
      ? `玉门关丝路烽火台点燃（已燃 ${litCount} 座）！立体金焰冲天 · 折纸星 +2`
      : `Silk-Road Beacon Tower Ignited (${litCount} lit)! +2 Origami Stars`, 3800);
  } else if (m.kind === 'crescent_oasis') {
    world.collectedRelics += 3;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.1, m.originZ), 4, { lift: 1.3 });
    audio.playWonderStamp();
    showCustomToast(zh
      ? '在沙漠奇泉【敦煌月牙泉】祈愿成功！清泉映月 · 折纸星 +3'
      : 'Wished at Dunhuang Crescent Moon Oasis! +3 Origami Stars', 3800);
  } else if (m.kind === 'prayer_wheel') {
    world.collectedRelics += 4;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.6, m.originZ), 5, { lift: 1.4 });
    audio.playWonderStamp();
    showCustomToast(zh
      ? '五座【藏式金顶转经筒】齐鸣飞转！扎西德勒 · 折纸星 +4'
      : 'All 5 Tibetan Golden Prayer Wheels Spinning! Tashi Delek · +4 Stars', 4000);
  } else if (m.kind === 'vfold_potala') {
    world.collectedRelics += 4;
    world.triggerPageFoldWave(traveler.root.position.z);
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 2.4, m.originZ), 6, { lift: 1.6 });
    audio.playWonderStamp();
    showCustomToast(zh
      ? '【布达拉式雪巅圣殿 V-Fold 跨页大展阁】轰然立体展开！折纸星 +4'
      : 'V-Fold Snow-Peak Potala Palace Unfolded in 3D! +4 Origami Stars', 4400);
  } else if (m.kind === 'mani_shrine') {
    world.collectedRelics += 2;
    cranes.spawn(new THREE.Vector3(m.originX, m.originY + 1.2, m.originZ), 3, { lift: 1.2 });
    audio.bell(880, 0.08);
    showCustomToast(zh
      ? '亲手为【雪域玛尼石堆】添石祈福！折纸星 +2'
      : 'Stacked a Blessing Stone on the Tibetan Mani Cairn! +2 Stars', 3600);
  }
  updateCountersUI();
}

function handleChestInteract(ch) {
  if (!ch.group.userData.open()) return;
  story.markChest(ch.key);
  world.collectedRelics += ch.reward;
  cranes.spawn(new THREE.Vector3(ch.x, ch.y + 0.5, ch.z), 3, { lift: 1.15 });
  audio.playWonderStamp();
  showCustomToast(lang === 'zh'
    ? `开启高台折纸星匣！获得折纸星 +${ch.reward}`
    : `Opened Overlook Star Chest! +${ch.reward} Origami Stars`, 3400);
  updateCountersUI();
}

function handlePlinthInteract(pl) {
  const act = STORY_ACTS[pl.chapterIdx];
  if (!act || story.isRestored(pl.chapterIdx)) return;
  const zh = lang === 'zh';
  if (world.collectedRelics < pl.cost) {
    const need = pl.cost - world.collectedRelics;
    audio.clack(0.95, 0.14);
    showCustomToast(zh
      ? `修复还差 ${need} 颗折纸星！可先展开附近立体书机关开星匣，或穿越河道/空中金环`
      : `Need ${need} more Origami Stars! Unfold nearby pop-up mechanisms or fly through rings`, 3800);
    return;
  }
  world.collectedRelics -= pl.cost;
  story.completeRestoration(pl.chapterIdx);
  world.triggerPageFoldWave(traveler.root.position.z);
  cranes.spawn(new THREE.Vector3(pl.x, 0.9, pl.z), 5, { lift: 1.4 });
  audio.playWonderStamp();

  const totalRestored = story.restoredCount();
  if (totalRestored >= 4) {
    showCustomToast(zh
      ? `四方书脊印全部修复！习得「${act.upgradeNameZh}」· 孔明灯庆典永恒点亮！`
      : `All 4 Spine-Seals Restored! Unlocked ${act.upgradeNameEn} · Grand Festival Lit!`, 5000);
    setTimeout(() => openFinaleModal(), 1150);
  } else {
    showCustomToast(zh
      ? `残卷奇观重焕生机 (${totalRestored}/4)！习得旅艺「${act.upgradeNameZh}」`
      : `Wonder Restored (${totalRestored}/4)! Unlocked ${act.upgradeNameEn}`, 4400);
  }
  updateCountersUI();
  updateStoryBarUI();
}

function triggerContextInteract() {
  if (storyDialogOpen) {
    closeStoryDialog();
    return;
  }
  if (letterOpen) {
    closeCourierLetter();
    return;
  }
  // Exact 1:1 sync with what the prompt banner currently shows!
  if (currentPromptAction) {
    if (currentPromptAction.kind === 'updraft') {
      startGliderJump();
      return;
    }
    if (executeInteractiveAction(currentPromptAction)) return;
  }
  const nearStory = world.findNearestStoryInteract(traveler.root.position.x, traveler.root.position.z, 3.4);
  if (nearStory) {
    executeInteractiveAction(nearStory);
    return;
  }
  const nearTab = world.findNearestPullTab(traveler.root.position.x, traveler.root.position.z, 3.8);
  const nearCourier = !nearTab ? world.findNearestCourier(traveler.root.position.x, traveler.root.position.z, 3.0) : null;
  if (nearTab) {
    world.activatePullTab(nearTab);
  } else if (nearCourier) {
    openCourierLetter(nearCourier);
  } else {
    const rec = director.findNearby(traveler.root.position);
    if (rec) director.open(rec);
  }
}

elPromptBanner.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensureContext();
  triggerContextInteract();
});

const touchControls = new TouchControls({
  wrap,
  onGlider: () => startGliderJump(),
  onInteract: () => triggerContextInteract(),
  onZoomDelta: (dz) => {
    cameraZoom = Math.max(0.72, Math.min(1.38, cameraZoom + dz));
    lighting.tiltShiftPass.uniforms.uFocusBand.value = 0.28 + (cameraZoom - 0.72) * 0.14;
  },
  onOrbitDelta: (dyaw) => {
    cameraOrbitYaw = Math.max(-0.85, Math.min(0.85, cameraOrbitYaw - dyaw));
  }
});

window.addEventListener('keydown', (e) => {
  audio.ensureContext();
  if (coverOpen) {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      dismissCover();
    }
    return;
  }
  if (document.activeElement === elPostcardNote) {
    if (e.code === 'Escape') elPostcardNote.blur();
    return;
  }
  if (director.isOpen) {
    director.handleKeyDown(e);
    return;
  }
  const code = e.code;

  if (code === 'Escape') {
    if (finaleOpen) { closeFinaleModal(); return; }
    if (menuOpen) { setMenuOpen(false); return; }
    if (storyDialogOpen) { closeStoryDialog(); return; }
    if (ledgerOpen) { toggleLedger(); return; }
    if (postcardOpen) { togglePostcard(); return; }
    if (letterOpen) { closeCourierLetter(); return; }
    if (workshop.active) { workshop.toggle(false); return; }
    return;
  }

  if (code === 'Space') {
    e.preventDefault();
    startGliderJump();
    return;
  }
  if (code === 'KeyE') {
    triggerContextInteract();
    return;
  }
  if (code === 'KeyB') {
    workshop.toggle();
    return;
  }
  if (code === 'KeyC') {
    quest.cycleOutfit();
    return;
  }
  if (code === 'KeyM') {
    symphony.toggle();
    refreshUIText();
    return;
  }
  if (code === 'KeyL') {
    lighting.setPreset(lighting.getPresetIndex() + 1);
    refreshUIText();
    return;
  }
  if (code === 'KeyN') {
    toggleNightFestival();
    return;
  }
  if (code === 'KeyV') {
    cameraOrbitYaw = -0.23;
    cameraPitchScale = 1.0;
    cameraZoom = 1.0;
    lighting.tiltShiftPass.uniforms.uFocusBand.value = 0.28 + (cameraZoom - 0.72) * 0.14;
    return;
  }
  if (code === 'KeyG') {
    world.triggerPageFoldWave(traveler.root.position.z);
    return;
  }
  if (code === 'KeyJ') {
    toggleLedger();
    return;
  }
  if (code === 'KeyR') {
    togglePostcard();
    return;
  }
  if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
    jumpToChapter(Number(code.replace('Digit', '')) - 1);
    return;
  }

  keys.add(code);
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
    if (storyDialogOpen) closeStoryDialog();
    autoWander = false;
    walkTarget = null;
    pendingAutoAction = null;
    refreshUIText();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (director.isOpen) director.handleKeyUp(e);
});

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06);

wrap.addEventListener('contextmenu', (e) => e.preventDefault());

function executeInteractiveAction(picked) {
  if (!picked) return false;
  if (picked.kind === 'npc') {
    openStoryDialog(picked.target.chapterIdx);
    return true;
  }
  if (picked.kind === 'mechanism') {
    handleMechanismInteract(picked.target);
    return true;
  }
  if (picked.kind === 'chest') {
    handleChestInteract(picked.target);
    return true;
  }
  if (picked.kind === 'plinth') {
    handlePlinthInteract(picked.target);
    return true;
  }
  if (picked.kind === 'tab' && !picked.target.group.userData.pulled) {
    world.activatePullTab(picked.target);
    return true;
  }
  if (picked.kind === 'courier') {
    openCourierLetter(picked.target);
    return true;
  }
  if (picked.kind === 'alcove') {
    director.open(picked.target);
    return true;
  }
  return false;
}

wrap.addEventListener('pointerdown', (e) => {
  audio.ensureContext();
  if (e.button === 2 || e.button === 1) {
    isRightDragging = true;
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    return;
  }
  if (e.button !== 0 || coverOpen || finaleOpen || ledgerOpen || postcardOpen || letterOpen || director.isOpen) return;
  if (storyDialogOpen) {
    closeStoryDialog();
    return;
  }

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hit = new THREE.Vector3();
  const hasGroundHit = world.intersectSurfaceByRay(raycaster.ray, hit) || !!raycaster.ray.intersectPlane(groundPlane, hit);

  if (workshop.active && hasGroundHit) {
    const maxHalfX = BOOK_WIDTH * 0.5 - 2.2;
    hit.x = Math.max(-maxHalfX, Math.min(maxHalfX, hit.x));
    workshop.placeAt(hit.x, hit.z);
    return;
  }

  // 1. Check 3D bounding-sphere magnet first (catches tall waterfalls, pavilions, pull-tabs, courier!)
  let picked = world.pickInteractiveByRay(raycaster.ray);

  // 2. Fallback to ground-plane proximity around click point
  if (!picked && hasGroundHit) {
    const st = world.findNearestStoryInteract(hit.x, hit.z, 2.2);
    if (st) {
      picked = {
        kind: st.kind,
        target: st.target,
        walkX: st.target.x + 0.4,
        walkZ: st.target.z + 0.85
      };
    } else {
      const tab = world.findNearestPullTab(hit.x, hit.z, 2.0);
      if (tab) {
        picked = { kind: 'tab', target: tab, walkX: tab.x, walkZ: tab.z + 0.55 };
      } else {
        const cp = world.findNearestCourier(hit.x, hit.z, 2.0);
        if (cp) {
          picked = { kind: 'courier', target: cp, walkX: cp.x - 0.55, walkZ: cp.z + 0.85 };
        } else {
          const alc = director.findNearby(hit, 1.45);
          if (alc) {
            picked = {
              kind: 'alcove',
              target: alc,
              walkX: alc.doorX ?? alc.x,
              walkZ: alc.doorZ ?? (alc.z + 1.1)
            };
          }
        }
      }
    }
  }

  if (picked) {
    const pPos = traveler.root.position;
    const dToTarget = Math.hypot(
      (picked.target.x ?? picked.walkX) - pPos.x,
      (picked.target.z ?? picked.walkZ) - pPos.z
    );
    const immediateRadius = picked.kind === 'tab' ? 3.8 : picked.kind === 'mechanism' ? 3.5 : picked.kind === 'chest' ? 3.4 : picked.kind === 'plinth' ? 3.4 : picked.kind === 'npc' ? 3.4 : picked.kind === 'courier' ? 3.1 : 2.85;
    if (dToTarget <= immediateRadius) {
      pendingAutoAction = null;
      walkTarget = null;
      executeInteractiveAction(picked);
      return;
    }
    // Walk straight to its welcoming front doorstep & auto-interact upon arrival!
    const destSurfY = world.sampleSurface(picked.walkX, picked.walkZ).y;
    const dest = new THREE.Vector3(picked.walkX, destSurfY, picked.walkZ);
    world.resolveObstacles(dest, 0.38);
    walkTarget = dest;
    walkStuckTime = 0;
    lastWalkCheckPos.copy(traveler.root.position);
    pendingAutoAction = picked;
    autoWander = false;
    targetRing.position.set(dest.x, world.sampleSurface(dest.x, dest.z).y + 0.03, dest.z);
    targetRingMat.opacity = 0.88;
    refreshUIText();
    return;
  }

  if (hasGroundHit) {
    const maxHalfX = BOOK_WIDTH * 0.5 - 2.2;
    hit.x = Math.max(-maxHalfX, Math.min(maxHalfX, hit.x));
    world.resolveObstacles(hit, 0.40);
    const surfY = world.sampleSurface(hit.x, hit.z).y;
    hit.y = surfY;
    walkTarget = hit;
    walkStuckTime = 0;
    lastWalkCheckPos.copy(traveler.root.position);
    pendingAutoAction = null;
    autoWander = false;
    targetRing.position.set(hit.x, surfY + 0.03, hit.z);
    targetRingMat.opacity = 0.78;
    refreshUIText();
  }
});

window.addEventListener('pointermove', (e) => {
  if (isRightDragging) {
    const dx = e.clientX - dragPrevX;
    const dy = e.clientY - dragPrevY;
    dragPrevX = e.clientX;
    dragPrevY = e.clientY;
    cameraOrbitYaw = Math.max(-1.15, Math.min(1.15, cameraOrbitYaw - dx * 0.0048));
    cameraPitchScale = Math.max(0.76, Math.min(1.32, cameraPitchScale + dy * 0.0024));
    return;
  }
  if (workshop.active) {
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hit = new THREE.Vector3();
    if (world.intersectSurfaceByRay(raycaster.ray, hit) || raycaster.ray.intersectPlane(groundPlane, hit)) {
      const maxHalfX = BOOK_WIDTH * 0.5 - 2.2;
      hit.x = Math.max(-maxHalfX, Math.min(maxHalfX, hit.x));
      workshop.updatePreview(hit.x, hit.z);
    }
    return;
  }
  // Throttled hover cursor feedback so players instantly see what is clickable!
  const nowMs = performance.now();
  if (nowMs - lastHoverCheckMs > 70 && !director.isOpen && !ledgerOpen && !postcardOpen && !letterOpen) {
    lastHoverCheckMs = nowMs;
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hovered = world.pickInteractiveByRay(raycaster.ray);
    wrap.style.cursor = hovered ? 'pointer' : 'default';
  }
});

window.addEventListener('pointerup', () => {
  isRightDragging = false;
});

window.addEventListener('wheel', (e) => {
  cameraZoom = Math.max(0.72, Math.min(1.38, cameraZoom + e.deltaY * 0.0006));
  lighting.tiltShiftPass.uniforms.uFocusBand.value = 0.28 + (cameraZoom - 0.72) * 0.14;
}, { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  lighting.resize(window.innerWidth, window.innerHeight);
});

let lastTime = performance.now();
let fpsAccum = 0;
let fpsFrames = 0;
let displayedFps = 60;
let lowFpsTime = 0;
let perfGraceUntil = performance.now() + 4500;
const SHOW_PERF = new URLSearchParams(location.search).get('perf') === '1';

function applyPixelRatio(pr) {
  currentPixelRatio = pr;
  renderer.setPixelRatio(pr);
  if (lighting.composer.setPixelRatio) lighting.composer.setPixelRatio(pr);
  lighting.resize(window.innerWidth, window.innerHeight);
}

// Release 1.0: Cover Entry, Bookmark Drawer, Quality Switcher, Reset Save & Grand Finale Modal
const elCoverOverlay = document.getElementById('cover-overlay');
const elMenuDrawer = document.getElementById('menu-drawer');
const btnMenu = document.getElementById('btn-menu');
const elFinaleOverlay = document.getElementById('finale-overlay');

const _initParams = new URLSearchParams(location.search);
let coverOpen = !(_initParams.get('nocover') === '1' || _initParams.get('play') || _initParams.get('qa') || _initParams.get('finale') === '1');
if (!coverOpen && elCoverOverlay) elCoverOverlay.classList.add('hidden');
let menuOpen = false;
let finaleOpen = false;

function dismissCover() {
  if (!coverOpen) return;
  coverOpen = false;
  if (elCoverOverlay) elCoverOverlay.classList.add('hidden');
  audio.ensureContext();
  audio.playPageTurnSweep();
  world.triggerPageFoldWave(traveler.root.position.z);
}
function reopenCover() {
  setMenuOpen(false);
  coverOpen = true;
  refreshUIText();
  if (elCoverOverlay) elCoverOverlay.classList.remove('hidden');
}
function setMenuOpen(open) {
  menuOpen = !!open;
  if (elMenuDrawer) elMenuDrawer.classList.toggle('open', menuOpen);
  if (btnMenu) {
    btnMenu.classList.toggle('active', menuOpen);
    btnMenu.setAttribute('aria-expanded', String(menuOpen));
  }
}
function cycleQualityPreset() {
  const nextIdx = (QUALITY_ORDER.indexOf(qualityPreset) + 1) % QUALITY_ORDER.length;
  qualityPreset = QUALITY_ORDER[nextIdx];
  try { localStorage.setItem(QUALITY_STORE_KEY, qualityPreset); } catch (_) { /* ignore */ }
  lighting.setQuality(qualityPreset);
  applyPixelRatio(getMaxPixelRatioForQuality(qualityPreset));
  perfGraceUntil = performance.now() + 3500;
  refreshUIText();
  const label = I18N[lang].qualityLabels[qualityPreset];
  showCustomToast(lang === 'zh' ? `已切换 ${label}` : `Switched to ${label}`, 2400);
}
function openFinaleModal() {
  if (!elFinaleOverlay) return;
  finaleOpen = true;
  document.getElementById('fn-seals').textContent = `${story.restoredCount()}/4`;
  document.getElementById('fn-wonders').textContent = `${world.discoveredWonders.size}/8`;
  document.getElementById('fn-alcoves').textContent = `${director.completedCount}/7`;
  document.getElementById('fn-lanterns').textContent = String(world.litLanterns);
  refreshUIText();
  elFinaleOverlay.classList.add('open');
  audio.playWonderStamp();
}
function closeFinaleModal() {
  finaleOpen = false;
  if (elFinaleOverlay) elFinaleOverlay.classList.remove('open');
}

document.getElementById('btn-start-journey')?.addEventListener('click', dismissCover);
document.getElementById('btn-cover-lang')?.addEventListener('click', () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  refreshUIText();
});
document.getElementById('btn-cover-quality')?.addEventListener('click', cycleQualityPreset);
document.getElementById('btn-quality')?.addEventListener('click', () => {
  audio.ensureContext();
  cycleQualityPreset();
});
document.getElementById('btn-reopen-cover')?.addEventListener('click', reopenCover);
btnMenu?.addEventListener('click', (e) => {
  e.stopPropagation();
  audio.ensureContext();
  setMenuOpen(!menuOpen);
});
document.addEventListener('pointerdown', (e) => {
  if (menuOpen && elMenuDrawer && !elMenuDrawer.contains(e.target) && e.target !== btnMenu) {
    setMenuOpen(false);
  }
});
[btnWorkshop, btnWave].forEach((b) => b?.addEventListener('click', () => setMenuOpen(false)));

let resetConfirmTimer = null;
const btnResetSaveEl = document.getElementById('btn-reset-save');
btnResetSaveEl?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!btnResetSaveEl.classList.contains('confirm')) {
    btnResetSaveEl.classList.add('confirm');
    btnResetSaveEl.textContent = I18N[lang].resetConfirm;
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = setTimeout(() => {
      btnResetSaveEl.classList.remove('confirm');
      btnResetSaveEl.textContent = I18N[lang].resetSave;
    }, 3600);
    return;
  }
  try {
    ['popupAtlas.alcoves.v1', 'popupAtlas.story.v1', 'popupAtlas.quest.v1', 'popupAtlas.workshop.v1'].forEach((k) => {
      localStorage.removeItem(k);
    });
  } catch (_) { /* ignore */ }
  const cleanUrl = new URL(location.href);
  cleanUrl.searchParams.delete('reset');
  cleanUrl.searchParams.delete('ch');
  cleanUrl.searchParams.delete('finale');
  location.href = cleanUrl.toString();
});

document.getElementById('btn-finale-continue')?.addEventListener('click', closeFinaleModal);
elFinaleOverlay?.addEventListener('click', (e) => {
  if (e.target === elFinaleOverlay) closeFinaleModal();
});
document.getElementById('btn-finale-postcard')?.addEventListener('click', () => {
  closeFinaleModal();
  const inscription = lang === 'zh' ? '四印合璧 · 山河归卷' : 'All Four Spine-Seals Reunited';
  if (elPostcardNote) elPostcardNote.value = inscription;
  postcardStudio.setInscription(inscription);
  if (!postcardOpen) togglePostcard();
});

world.update(0.016, 0, traveler.root.position, traveler.root.position.z - 4, { immediate: true });
refreshUIText();
if (_initParams.get('finale') === '1') {
  setTimeout(() => openFinaleModal(), 450);
}

// QA / sharing helpers: ?play=<alcove_type> opens that pastime directly
// Restore ?ch= shared chapter on startup if present
{
  const urlCh = new URLSearchParams(location.search).get('ch');
  if (urlCh !== null && !new URLSearchParams(location.search).get('qa')) {
    const chNum = Math.max(0, Math.min(3, Number(urlCh) || 0));
    if (chNum > 0) jumpToChapter(chNum, { instant: true });
  }
}

window.__atlas = { director, world, traveler, seasons, quest, symphony, atlasBook, workshop, postcardStudio, fleet, cranes, jumpToChapter };
{
  const playType = new URLSearchParams(location.search).get('play');
  if (playType) {
    setTimeout(() => {
      let rec = [...director.records.values()].find((r) => r.type === playType);
      if (!rec) {
        const pivot = new THREE.Group();
        pivot.position.set(traveler.root.position.x - 2, 0.06, traveler.root.position.z - 1);
        scene.add(pivot);
        rec = { key: `debug:${playType}`, chunkIdx: 9999, type: playType, x: pivot.position.x, z: pivot.position.z, rotY: 0, pivot, animatedNodes: [] };
        director.onAlcoveBuilt(rec);
      }
      director.open(rec);
    }, 600);
  }

  // ?qa=<alcove_type> : teleport beside that alcove, complete it instantly with a sample
  // result and auto-accept — used to verify the 3D consequences (boats, seasons, kites...)
  const qaType = new URLSearchParams(location.search).get('qa');
  if (qaType) {
    const QA = {
      tea_pavilion: { ch: 0, payload: { season: 'autumn', temperature: 82, froth: 1 } },
      waterfall: { ch: 0, payload: { wish: { char: '安', lineZh: '愿行路皆平安', lineEn: 'Safe journeys always' }, paperColor: '#f4b2bd' } },
      flower_terraces: { ch: 0, payload: { jars: 3, time: 30 } },
      woodland_booknook: { ch: 0, payload: { pages: 5, storyZh: '林间书屋藏着一页会飞的地图。', storyEn: 'The book nook hides a map that can fly.' } },
      glider_belvedere: { ch: 1, payload: { found: 6, items: [] } },
      bamboo_grove: { ch: 2, payload: { accuracy: 0.9, perfect: 10, maxCombo: 12 } },
      mountain_shrine: { ch: 2, payload: { rank: '大吉', rankEn: 'Great Blessing', number: 17, verseZh: '春水初生处，扁舟逐梦行。', verseEn: 'Where spring waters rise, a skiff chases dreams.' } }
    };
    const spec = QA[qaType];
    if (spec) {
      setTimeout(() => {
        if (spec.ch > 0) jumpToChapter(spec.ch, { instant: true });
        setTimeout(() => {
          const rec = [...director.records.values()].find((r) => r.type === qaType);
          if (!rec) return;
          traveler.root.position.set(rec.x - (rec.rotY > 0 ? -2.4 : 2.6), 0.065, rec.z + 3.2);
          setTimeout(() => {
            director.debugComplete(qaType, { payload: spec.payload });
            setTimeout(() => director.close(true), 2400);
          }, 900);
        }, 700);
      }, 500);
    }
  }
}

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
  lastTime = Math.max(lastTime, now);
  const time = now * 0.001;

  fpsAccum += dt;
  fpsFrames++;
  if (fpsAccum >= 0.5) {
    displayedFps = Math.round(fpsFrames / fpsAccum);
    fpsAccum = 0;
    fpsFrames = 0;
    // Adaptive resolution: gently trade pixels for a locked 60 FPS on slower GPUs
    if (now > perfGraceUntil) {
      if (displayedFps < 55) {
        lowFpsTime += 0.5;
        if (lowFpsTime >= 1.5 && currentPixelRatio > 0.8) {
          applyPixelRatio(Math.max(0.8, currentPixelRatio - 0.15));
          lowFpsTime = 0;
          perfGraceUntil = now + 2500;
        }
      } else {
        lowFpsTime = Math.max(0, lowFpsTime - 0.5);
      }
    }
  }

  const pos = traveler.root.position;

  let moveX = touchControls.moveX;
  let moveZ = touchControls.moveZ;
  if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
  if (keys.has('KeyQ')) cameraOrbitYaw = Math.max(-1.15, cameraOrbitYaw - dt * 1.25);
  if (keys.has('KeyZ')) cameraOrbitYaw = Math.min(1.15, cameraOrbitYaw + dt * 1.25);

  const desiredDir = new THREE.Vector3();

  if (moveX !== 0 || moveZ !== 0) {
    const raw = new THREE.Vector3(moveX, 0, moveZ).normalize();
    raw.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraOrbitYaw);
    // Gentle River-Flow Lane Assist for keyboard boating & glacier skating!
    // When holding forward/back without lateral keys, smoothly hug river bends so you don't accidentally beach!
    if ((traversalMode === 'boat' || traversalMode === 'skate') && moveX === 0 && moveZ !== 0) {
      const aheadZ = pos.z + Math.sign(raw.z) * 2.2;
      const rCx = getRiverCenterX(aheadZ);
      const laneErr = rCx - pos.x;
      const steerX = Math.max(-0.58, Math.min(0.58, laneErr * 0.42));
      raw.x = raw.x * 0.32 + steerX;
      raw.normalize();
    }
    desiredDir.copy(raw);
  } else if (autoWander) {
    const aheadZ = pos.z - 3.8;
    const targetX = getRoadCenterX(aheadZ) + Math.sin(time * 0.5) * 0.75;
    desiredDir.set(targetX - pos.x, 0, aheadZ - pos.z).normalize();
  } else if (walkTarget) {
    const toTarget = new THREE.Vector3(walkTarget.x - pos.x, 0, walkTarget.z - pos.z);
    if (toTarget.length() < 0.26) {
      walkTarget = null;
    } else {
      desiredDir.copy(toTarget.normalize());
    }
  }

  if (targetRingMat.opacity > 0.01) {
    targetRingMat.opacity = walkTarget ? 0.5 + Math.sin(time * 5) * 0.2 : targetRingMat.opacity * 0.88;
  }

  quest.updateBlends(dt, seasons.current);
  world.winterBlend = quest.winterBlend;
  world.summerBlend = quest.summerBlend;
  world.seasonId = seasons.current;

  const activeUpdraft = world.checkUpdraftAt(pos.x, pos.z);
  const isSummer = seasons.current === 'summer';
  if (activeUpdraft && (traversalMode === 'glide' || pos.y > 0.28)) {
    traversalMode = 'glide';
    verticalVel = Math.min(isSummer ? 6.8 : 5.4, verticalVel + dt * (isSummer ? 16.0 : 12.5));
  }

  // Proportionally scaled movement speeds + Sprint (Shift) + earned Story Craft Upgrades!
  const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const walkSpeed = isSprinting ? 6.4 : 4.6;
  const boatSpeed = story.hasUpgrade('sail') ? 6.5 : 4.9;
  const skateSpeed = story.hasUpgrade('iceDash') ? 7.0 : 5.5;
  const maxSpeed =
    traversalMode === 'glide' ? (isSummer ? 7.4 : 6.6) :
    traversalMode === 'skate' ? skateSpeed :
    traversalMode === 'boat' ? boatSpeed : walkSpeed;

  const hasMoveInput = desiredDir.lengthSq() >= 0.01;
  if (traversalMode === 'glide' && !hasMoveInput) {
    // Gentle forward cruise when no direction key held so player can line up rings cleanly!
    desiredDir.set(Math.sin(playerHeading) * 0.52, 0, Math.cos(playerHeading) * 0.52);
  }

  const targetVel = desiredDir.multiplyScalar(maxSpeed);
  // Gentle Citadel Finale Cushion: soften glacier skate inertia near Ch.IV Citadel so you don't overshoot into Ch.I wrap!
  const nearCitadelFinale = activeChapterIdx === 3 && pos.z < -128 && pos.z > -139 && !hasMoveInput;
  const accelRate =
    traversalMode === 'glide' ? 5.6 :
    traversalMode === 'skate' ? (hasMoveInput ? 4.8 : (nearCitadelFinale ? 5.2 : 2.75)) : 15.5;
  playerVel.lerp(targetVel, Math.min(1, dt * accelRate));

  const prevX = pos.x;
  const prevZ = pos.z;
  pos.x += playerVel.x * dt;
  pos.z += playerVel.z * dt;

  // Canyon cliffs & steep massifs can't be walked up — slide along them instead
  if (traversalMode !== 'glide') {
    const maxRise = 1.3;
    if (world.groundRise(prevX, prevZ, pos.x, pos.z) > maxRise) {
      if (world.groundRise(prevX, prevZ, pos.x, prevZ) <= maxRise) {
        pos.z = prevZ;
      } else if (world.groundRise(prevX, prevZ, prevX, pos.z) <= maxRise) {
        pos.x = prevX;
      } else {
        pos.x = prevX;
        pos.z = prevZ;
        playerVel.multiplyScalar(0.4);
        if (walkTarget) {
          walkTarget = null;
          pendingAutoAction = null;
        }
      }
    }
  }

  if (traversalMode !== 'glide') {
    world.resolveObstacles(pos, 0.34);
  }

  const boundX = BOOK_WIDTH * 0.5 - 2.3;
  pos.x = Math.max(-boundX, Math.min(boundX, pos.x));

  // Detect stuck click-to-walk against buildings/cliffs and stop cleanly instead of grinding
  if (walkTarget) {
    const moved = Math.hypot(pos.x - lastWalkCheckPos.x, pos.z - lastWalkCheckPos.z);
    if (moved < 0.06) {
      walkStuckTime += dt;
      if (walkStuckTime > 0.5) {
        walkTarget = null;
        pendingAutoAction = null;
        walkStuckTime = 0;
      }
    } else {
      walkStuckTime = 0;
      lastWalkCheckPos.copy(pos);
    }
  }

  // Trigger pending click-to-interact action automatically once traveler arrives!
  if (pendingAutoAction && !director.isOpen && !letterOpen) {
    const tX = pendingAutoAction.target.x ?? pendingAutoAction.walkX;
    const tZ = pendingAutoAction.target.z ?? pendingAutoAction.walkZ;
    const dTarget = Math.hypot(tX - pos.x, tZ - pos.z);
    const dWalk = Math.hypot(pendingAutoAction.walkX - pos.x, pendingAutoAction.walkZ - pos.z);
    const trigR = pendingAutoAction.kind === 'tab' ? 3.8 : pendingAutoAction.kind === 'mechanism' ? 3.5 : pendingAutoAction.kind === 'chest' ? 3.4 : pendingAutoAction.kind === 'plinth' ? 3.4 : pendingAutoAction.kind === 'npc' ? 3.4 : pendingAutoAction.kind === 'courier' ? 3.1 : 2.8;
    if (dTarget <= trigR || dWalk <= 0.5) {
      const act = pendingAutoAction;
      pendingAutoAction = null;
      walkTarget = null;
      playerVel.set(0, 0, 0);
      executeInteractiveAction(act);
    }
  }

  const surf = world.sampleSurface(pos.x, pos.z);

  if (traversalMode === 'glide') {
    if (!activeUpdraft) {
      const minSink = isSummer ? -0.72 : -0.96;
      const grav = isSummer ? 2.15 : 2.65;
      verticalVel = Math.max(minSink, verticalVel - dt * grav);
    }
    pos.y += verticalVel * dt;
    if (pos.y <= surf.y + 0.04) {
      pos.y = surf.y;
      verticalVel = 0;
      airBoostUsed = false;
      traversalMode = surf.onIce ? 'skate' : surf.inRiver ? 'boat' : 'walk';
      audio.playPaperFold(0.95, 0.07);
      updateCountersUI();
    }
  } else {
    const prevMode = traversalMode;
    traversalMode = surf.onIce ? 'skate' : surf.inRiver ? 'boat' : 'walk';
    if (prevMode !== traversalMode) {
      audio.playPaperFold(traversalMode === 'skate' ? 1.32 : traversalMode === 'boat' ? 1.18 : 0.92, 0.08);
      updateCountersUI();
    }
    pos.y += (surf.y - pos.y) * Math.min(1, dt * 13);
  }

  const horizSpeed = Math.hypot(playerVel.x, playerVel.z);
  if (horizSpeed > 0.14) {
    const targetHeading = Math.atan2(playerVel.x, playerVel.z);
    let diff = targetHeading - playerHeading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    playerHeading += diff * Math.min(1, dt * 9.5);
    audio.playStep(traversalMode);
  }
  traveler.root.rotation.y = playerHeading;

  traveler.update(dt, time, horizSpeed, traversalMode, lighting.activeState.lanternPower, surf.y - pos.y);

  const bookAnchorZ = pos.z - 3.6;
  world.pageTurnFold = atlasBook.updatePageTurn(dt);
  const telemetry = world.update(dt, time, pos, bookAnchorZ, { cameraPos: camera.position });
  workshop.update(dt, time, bookAnchorZ, world.pageTurnFold);
  atlasBook.update(time, bookAnchorZ);

  const nearStory = !director.isOpen && !letterOpen && !storyDialogOpen
    ? world.findNearestStoryInteract(pos.x, pos.z, 3.4)
    : null;
  const nearTab = !nearStory ? world.findNearestPullTab(pos.x, pos.z, 3.8) : null;
  const nearCourier = !nearStory && !nearTab && !director.isOpen && !letterOpen
    ? world.findNearestCourier(pos.x, pos.z, 3.0)
    : null;
  const nearAlcove = !nearStory && !nearTab && !nearCourier && !director.isOpen ? director.findNearby(pos) : null;
  currentPromptAction = null;
  if (director.isOpen || letterOpen || storyDialogOpen) {
    elPromptBanner.classList.remove('visible');
  } else if (nearStory) {
    currentPromptAction = nearStory;
    const zh = lang === 'zh';
    if (nearStory.kind === 'npc') {
      const act = STORY_ACTS[nearStory.target.chapterIdx];
      elPromptBanner.textContent = zh
        ? `按 [E] 或点此与「${act.npcNameZh}」交谈`
        : `Press [E] or Click to speak with ${act.npcNameEn}`;
    } else if (nearStory.kind === 'mechanism') {
      elPromptBanner.textContent = zh ? nearStory.target.promptZh : nearStory.target.promptEn;
    } else if (nearStory.kind === 'chest') {
      elPromptBanner.textContent = zh
        ? `按 [E] 或点此开启高台折纸星匣（折纸星 +${nearStory.target.reward}）`
        : `Press [E] or Click · Open Star Chest (+${nearStory.target.reward} Stars)`;
    } else if (nearStory.kind === 'plinth') {
      const pl = nearStory.target;
      const enough = world.collectedRelics >= pl.cost;
      elPromptBanner.textContent = zh
        ? (enough
          ? `按 [E] 或点此消耗 ${pl.cost} 颗折纸星 · 修复本章奇观并习得新旅艺！`
          : `书脊修复印台 · 需 ${pl.cost} 颗折纸星（当前 ${world.collectedRelics} 颗）`)
        : (enough
          ? `Press [E] or Click · Spend ${pl.cost} Stars to Restore Wonder & Learn Upgrade!`
          : `Restoration Plinth · Needs ${pl.cost} Stars (Have ${world.collectedRelics})`);
    }
    elPromptBanner.classList.add('visible');
  } else if (nearTab) {
    currentPromptAction = { kind: 'tab', target: nearTab };
    elPromptBanner.textContent = lang === 'zh' ? nearTab.promptZh : nearTab.promptEn;
    elPromptBanner.classList.add('visible');
  } else if (nearCourier) {
    currentPromptAction = { kind: 'courier', target: nearCourier };
    const q = getCourierQuestPayload();
    elPromptBanner.textContent = q.hasWish
      ? (lang === 'zh'
        ? `按 [E] 展读河埠回信 · 守埠木偶拾到了你的「${q.wishChar}」字许愿船！`
        : `Press [E] · Read Quay Reply for your “${q.wishChar}” Wish Boat!`)
      : (lang === 'zh'
        ? '河埠书信驿 · 先在第一章三叠飞瀑放流许愿船，此处将收到远方回信'
        : 'Courier Quay · Release a Wish Boat at Ch.I Waterfall to receive a reply here');
    elPromptBanner.classList.add('visible');
  } else if (nearAlcove) {
    currentPromptAction = { kind: 'alcove', target: nearAlcove };
    elPromptBanner.textContent = director.promptFor(nearAlcove);
    elPromptBanner.classList.add('visible');
  } else if (activeUpdraft && traversalMode !== 'glide') {
    currentPromptAction = { kind: 'updraft' };
    elPromptBanner.textContent = lang === 'zh'
      ? '已踏入上升纸风流 · 按 [Space] 或点此展开折纸滑翔翼冲上晴空！'
      : 'Inside Paper Wind Updraft · Press [Space] or Click to Launch Origami Glider!';
    elPromptBanner.classList.add('visible');
  } else {
    elPromptBanner.classList.remove('visible');
  }

  // Crisp Macro Camera framing the miniature diorama + automatic canyon-cliff foreground clearance!
  const camDist = 21.8 * cameraZoom;
  const camXTarget = pos.x * 0.38 + Math.sin(cameraOrbitYaw) * camDist;
  const camZTarget = bookAnchorZ + Math.cos(cameraOrbitYaw) * camDist;
  const cliffUnderCam = Math.max(
    getTerrainHeight(camXTarget, camZTarget),
    getTerrainHeight(camXTarget, camZTarget - 4.0)
  );
  const camHeight = (15.4 * cameraPitchScale + Math.max(0, pos.y) * 0.55 + Math.max(0, cliffUnderCam - 0.5) * 1.15) * cameraZoom;
  const desiredCamPos = new THREE.Vector3(camXTarget, camHeight, camZTarget);
  camera.position.lerp(desiredCamPos, Math.min(1, dt * 5.5));

  const lookTarget = new THREE.Vector3(
    pos.x * 0.42,
    Math.max(0, pos.y * 0.4) + 0.58,
    pos.z - 2.8
  );
  camera.lookAt(lookTarget);

  lighting.update(dt, new THREE.Vector3(0, 0, bookAnchorZ), mats);

  const ch = telemetry.activeChapter;
  if (activeChapterIdx !== ch.id) {
    activeChapterIdx = ch.id;
    updateStoryBarUI();
  }
  breezeParticles.update(dt, time, new THREE.Vector3(0, 0, bookAnchorZ), seasons.particleIndex(ch.id));
  skyFestival.update(dt, time, bookAnchorZ);
  seasons.update(dt);
  cranes.update(dt, time);
  fleet.update(dt, time, bookAnchorZ);
  director.update(dt, time);
  symphony.update(dt, {
    mode: traversalMode,
    seasonId: seasons.current,
    chapterId: ch.id,
    ducked: director.isOpen || letterOpen,
    speed: horizSpeed
  });
  elChapterBadge.textContent = lang === 'zh' ? ch.titleZh : ch.titleEn;
  document.querySelectorAll('.chapter-tab').forEach((b, idx) => {
    b.classList.toggle('active', idx === ch.id);
  });

  const landmarkText = telemetry.nearestLandmark
    ? (lang === 'zh' ? telemetry.nearestLandmark.landmarkNameZh : telemetry.nearestLandmark.landmarkNameEn)
    : (lang === 'zh' ? ch.titleZh.split('·')[1].trim() : ch.titleEn.split('·')[1].trim());

  elStats.textContent = SHOW_PERF
    ? `${displayedFps} FPS · ${renderer.info.render.calls} DC · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tri · PR ${currentPixelRatio.toFixed(2)}`
    : `${displayedFps} FPS · ${telemetry.unfoldedCount}/${telemetry.totalPopups} POP-UPS · ${landmarkText}`;

  renderer.info.reset();
  lighting.composer.render();
}

requestAnimationFrame(animate);
