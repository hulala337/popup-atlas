// ============================================================================
// mgOmikuji.js — 「鸟居石祠 · 御神签」 / "Shrine Fortune Slip"
// Layered paper torii & stone shrine ritual, omikuji box & fortune scroll.
// ============================================================================

import {
  MG_W, MG_H, PALETTE,
  clamp, lerp, easeOutCubic, easeInOutSine, easeOutBack, seededRandom,
  rgba, drawPaperBackground, roundRect, drawCard, drawText,
  drawButton, hitRect, watercolorBlob, drawSakura, drawSeal, drawBar,
  createFloaters, createParticles, drawHillBand
} from './mgKit.js';

const RANKS = [
  { rank: '大吉', rankEn: 'Great Blessing',  subZh: '诸事顺遂 · 吉星高照', tier: 0 },
  { rank: '中吉', rankEn: 'Middle Blessing', subZh: '和风清畅 · 渐入佳境', tier: 1 },
  { rank: '吉',   rankEn: 'Blessing',        subZh: '守正安然 · 福气自来', tier: 2 },
  { rank: '小吉', rankEn: 'Small Blessing',  subZh: '微光含芳 · 循序而进', tier: 3 },
  { rank: '末吉', rankEn: 'Future Blessing', subZh: '静待春信 · 终必生花', tier: 4 }
];

// 12 original classical-style four-line poetic verses with English gloss & shrine advice
const FORTUNE_VERSES = [
  {
    tiers: [0, 1],
    zh: ['春水初生处，', '扁舟逐梦行。', '山高终有路，', '云开见月明。'],
    en: ['Where spring waters gently rise,', 'A small boat follows distant dreams.', 'Though mountains tower, a path awaits;', 'Clouds part to show the clear moonshine.'],
    wishZh: '顺遂可期，诚心则成',
    wishEn: 'Gradual joy awaits sincerity',
    travelZh: '宜往东南，一路晴风',
    travelEn: 'Auspicious under clear skies',
    studyZh: '笃行不怠，渐入佳境',
    studyEn: 'Steady effort brings clarity'
  },
  {
    tiers: [0, 1],
    zh: ['晨钟惊宿露，', '风动玉阶花。', '莫叹青云远，', '芳枝正吐芽。'],
    en: ['Dawn bells wake the lingering dew,', 'Petals stir on stone-carved steps.', 'Sigh not that lofty clouds seem far;', 'New buds already grace the bough.'],
    wishZh: '所愿渐明，喜音将至',
    wishEn: 'Bright tidings draw near',
    travelZh: '虽远无妨，平安归来',
    travelEn: 'Safe passage near or far',
    studyZh: '灵感如泉，宜勤思索',
    studyEn: 'Fresh insight rewards curiosity'
  },
  {
    tiers: [0, 2],
    zh: ['松风清暑气，', '鹤影渡寒塘。', '静守心头月，', '无尘自生香。'],
    en: ['Pine breezes cool the afternoon,', 'A crane glides over quiet ponds.', 'Guard still the moonlight in your heart,', 'And calm itself becomes perfume.'],
    wishZh: '静中得吉，勿急勿躁',
    wishEn: 'Patience bears sweet fruit',
    travelZh: '山水清幽，顺心畅意',
    travelEn: 'Peaceful journey among hills',
    studyZh: '沉心静读，必有所获',
    studyEn: 'Quiet study deepens mastery'
  },
  {
    tiers: [1, 2],
    zh: ['竹影摇窗静，', '茶烟袅篆微。', '故人千里信，', '随雁向南飞。'],
    en: ['Bamboo shadows brush the sill,', 'Warm tea mist curls in slender threads.', 'Kind news from friends a thousand miles', 'Rides south beside returning birds.'],
    wishZh: '贵人相助，水到渠成',
    wishEn: 'Kind allies ease the way',
    travelZh: '途中逢友，欢喜相逢',
    travelEn: 'Warm company along the road',
    studyZh: '切磋共进，受益良多',
    studyEn: 'Shared wisdom sparks growth'
  },
  {
    tiers: [0, 1],
    zh: ['朱栏映碧水，', '锦鲤戏莲舟。', '好风借力去，', '万里正清秋。'],
    en: ['Vermilion rails mirror jade streams,', 'Bright koi weave past lotus boats.', 'Fair winds lend wings to every sail', 'Across an endless golden sky.'],
    wishZh: '大有可为，放手前行',
    wishEn: 'Bold steps meet fair wind',
    travelZh: '畅行万里，吉庆满途',
    travelEn: 'Swift, joyful voyage ahead',
    studyZh: '才思敏捷，功名可望',
    studyEn: 'Sharp focus crowns your work'
  },
  {
    tiers: [2, 3],
    zh: ['细雨润青苔，', '幽兰独自开。', '不争春色早，', '自有蝶飞来。'],
    en: ['Soft rain nourishes the moss,', 'A lone orchid blooms unseen.', 'It never races early spring,', 'Yet butterflies still find its scent.'],
    wishZh: '守拙存诚，时机将熟',
    wishEn: 'Quiet grace finds its hour',
    travelZh: '小缓为佳，宜择晴日',
    travelEn: 'Best delayed for brighter sun',
    studyZh: '厚积薄发，勿慕虚名',
    studyEn: 'Deep roots outlast haste'
  },
  {
    tiers: [3, 4],
    zh: ['雪压青竹低，', '风过枝头轻。', '莫道寒时久，', '东君已在行。'],
    en: ['Snow bends the slender bamboo low,', 'Till passing winds shake off the weight.', 'Think not the winter lingers long;', 'Spring already walks the road.'],
    wishZh: '先难后易，守正待时',
    wishEn: 'Wait calmly for the turn',
    travelZh: '慎行备暖，后程安泰',
    travelEn: 'Pack well; ease follows soon',
    studyZh: '温故知新，功不唐捐',
    studyEn: 'Reviewing old pages unlocks new'
  },
  {
    tiers: [1, 2],
    zh: ['灯火照归途，', '星垂野渡平。', '一步一安稳，', '终达百花城。'],
    en: ['Warm lanterns light the evening lane,', 'Low stars watch the ferry dock.', 'Step after steady, measured step,', 'Leads homeward to the blooming town.'],
    wishZh: '踏实前行，终能圆满',
    wishEn: 'Steady footing reaches home',
    travelZh: '虽慢必达，沿途安宁',
    travelEn: 'Calm road without mishap',
    studyZh: '日积月累，水滴石穿',
    studyEn: 'Daily pages build mastery'
  },
  {
    tiers: [0, 2],
    zh: ['日出千峰暖，', '岚烟散作霞。', '忽闻溪畔笛，', '吹落一枝花。'],
    en: ['Sunrise warms a thousand peaks,', 'Mist dissolves in rose-gold clouds.', 'A sudden flute beside the creek', 'Sets one pale blossom drifting down.'],
    wishZh: '吉星高照，喜出望外',
    wishEn: 'Unexpected delight arrives',
    travelZh: '赏景甚佳，逢凶化吉',
    travelEn: 'Scenic roads and bright luck',
    studyZh: '触类旁通，豁然开朗',
    studyEn: 'Sudden clarity lights the mind'
  },
  {
    tiers: [2, 3],
    zh: ['小院梧桐晚，', '微风送桂香。', '收帆听夜雨，', '明日更晴朗。'],
    en: ['Dusk settles on the paulownia tree,', 'Sweet osmanthus rides the breeze.', 'Furl sails tonight to hear the rain;', 'Tomorrow breaks in clearest gold.'],
    wishZh: '休整蓄力，明朝更佳',
    wishEn: 'Rest well before tomorrow shines',
    travelZh: '近游无碍，远行宜待',
    travelEn: 'Short errands fare best now',
    studyZh: '劳逸相济，神清气爽',
    studyEn: 'Rest restores sharp thought'
  },
  {
    tiers: [3, 4],
    zh: ['古井汲清泉，', '长绳莫嫌深。', '但教勤汲引，', '终见碧波心。'],
    en: ['Drawing cool water from an ancient well,', 'Grudge not the length of hemp-bound rope.', 'Keep drawing with a patient hand,', 'And crystal ripples meet your gaze.'],
    wishZh: '持之以恒，终得回响',
    wishEn: 'Perseverance answers prayer',
    travelZh: '事前周详，自可成行',
    travelEn: 'Careful plans ensure smooth travel',
    studyZh: '深耕细作，自有大成',
    studyEn: 'Patient depth yields true craft'
  },
  {
    tiers: [0, 1],
    zh: ['晴川垂柳绿，', '纸鸢上青天。', '风正绳犹稳，', '逍遥胜神仙。'],
    en: ['Green willows trace the sunlit stream,', 'A paper kite climbs azure skies.', 'While winds blow true and cord holds fast,', 'Light hearts outsoar the drifting clouds.'],
    wishZh: '心想事成，顺风高飞',
    wishEn: 'Hearts soar on steady wings',
    travelZh: '方向明确，顺遂吉祥',
    travelEn: 'Clear bearings bring good fortune',
    studyZh: '志向远大，前程锦绣',
    studyEn: 'High aims find worthy wings'
  }
];

const KANJI_DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
function toKanjiNumber(n) {
  if (n <= 10) return n === 10 ? '十' : KANJI_DIGITS[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${tens === 1 ? '' : KANJI_DIGITS[tens]}十${KANJI_DIGITS[ones]}`;
}

const RITUAL_STEPS = ['bow', 'bow', 'clap', 'clap', 'bow'];
const BEAT_PERIOD = 1.45;
const RING_X = 644;
const RING_Y = 148;

// Build cached static shrine architecture backdrop once
function createShrineBackdrop() {
  const cnv = document.createElement('canvas');
  cnv.width = MG_W;
  cnv.height = MG_H;
  const g = cnv.getContext('2d');

  // Soft watercolor morning sky wash
  const skyGrad = g.createLinearGradient(0, 0, 0, 340);
  skyGrad.addColorStop(0, 'rgba(207, 230, 242, 0.58)');
  skyGrad.addColorStop(0.65, 'rgba(246, 239, 224, 0.35)');
  skyGrad.addColorStop(1, 'rgba(251, 247, 238, 0)');
  g.fillStyle = skyGrad;
  g.fillRect(0, 0, MG_W, 340);

  // Pale cream sun behind distant mountain mist
  g.save();
  g.fillStyle = 'rgba(255, 247, 220, 0.85)';
  g.beginPath();
  g.arc(540, 118, 42, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Layered misty hills
  drawHillBand(g, 248, 22, '#dce7df', 11.2, MG_W, MG_H, 0.009, true);
  drawHillBand(g, 276, 18, '#c5d7ca', 23.7, MG_W, MG_H, 0.012, true);
  drawHillBand(g, 306, 14, '#b1c7b6', 37.4, MG_W, MG_H, 0.014, true);

  // Raked gravel courtyard floor
  g.save();
  g.beginPath();
  g.moveTo(0, 336);
  g.lineTo(MG_W, 336);
  g.lineTo(MG_W, MG_H);
  g.lineTo(0, MG_H);
  g.closePath();
  g.shadowColor = 'rgba(40, 52, 47, 0.14)';
  g.shadowBlur = 10;
  g.shadowOffsetY = -2;
  g.fillStyle = '#eee6d6';
  g.fill();
  g.restore();

  // Crisp paper-cut courtyard border line
  g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(0, 336);
  g.lineTo(MG_W, 336);
  g.stroke();

  // Raked gravel sand lines
  g.save();
  g.strokeStyle = 'rgba(170, 158, 138, 0.25)';
  g.lineWidth = 1.2;
  for (let y = 352; y < MG_H; y += 14) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(MG_W, y);
    g.stroke();
  }
  // Stepping flagstones down the center
  const flagWidths = [86, 98, 114, 130];
  const flagYs = [338, 362, 390, 422];
  for (let i = 0; i < flagYs.length; i++) {
    drawCard(g, MG_W / 2 - flagWidths[i] / 2, flagYs[i], flagWidths[i], 20 + i * 2, {
      fill: '#d9d3c6',
      stroke: 'rgba(130, 125, 114, 0.25)',
      radius: 6,
      shadow: 0.08,
      lift: 1,
      edge: 1.5
    });
  }
  g.restore();

  // Stone Shrine (Hokora) with slate roof and gold ridge
  const sx = 380;
  const sy = 256;
  // Stepped stone foundation
  drawCard(g, sx - 96, sy + 64, 192, 18, { fill: '#c8c3b7', radius: 4, shadow: 0.14, lift: 2, edge: 1.5 });
  drawCard(g, sx - 80, sy + 48, 160, 18, { fill: '#d6d1c5', radius: 4, shadow: 0.12, lift: 2, edge: 1.5 });

  // Stone sanctuary chamber walls
  drawCard(g, sx - 64, sy - 22, 128, 72, {
    fill: '#dfd9cc',
    stroke: 'rgba(125, 120, 110, 0.35)',
    radius: 4,
    shadow: 0.16,
    lift: 3,
    edge: 2
  });
  // Dark wooden lattice sanctuary doors
  drawCard(g, sx - 32, sy - 6, 64, 54, {
    fill: '#6f5038',
    stroke: 'rgba(43, 53, 48, 0.4)',
    radius: 3,
    shadow: 0.08,
    lift: 1,
    edge: 1
  });
  g.save();
  g.strokeStyle = '#9c7858';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(sx, sy - 4);
  g.lineTo(sx, sy + 46);
  for (let ly = sy + 6; ly <= sy + 38; ly += 10) {
    g.moveTo(sx - 28, ly);
    g.lineTo(sx + 28, ly);
  }
  g.stroke();
  g.restore();

  // Slate roof with upturned eaves & gold ridge beam
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.2)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  g.beginPath();
  g.moveTo(sx - 102, sy - 12);
  g.quadraticCurveTo(sx - 66, sy - 38, sx - 42, sy - 62);
  g.lineTo(sx + 42, sy - 62);
  g.quadraticCurveTo(sx + 66, sy - 38, sx + 102, sy - 12);
  g.quadraticCurveTo(sx, sy - 20, sx - 102, sy - 12);
  g.closePath();
  g.fillStyle = PALETTE.slate;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Slate tile ribbing
  g.save();
  g.strokeStyle = 'rgba(45, 65, 78, 0.25)';
  g.lineWidth = 1.2;
  for (let i = -4; i <= 4; i++) {
    g.beginPath();
    g.moveTo(sx + i * 9, sy - 60);
    g.quadraticCurveTo(sx + i * 16, sy - 34, sx + i * 21, sy - 16);
    g.stroke();
  }
  // Gold ridge beam & finials
  g.fillStyle = PALETTE.gold;
  roundRect(g, sx - 48, sy - 68, 96, 9, 3);
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.2;
  g.stroke();
  for (const side of [-1, 1]) {
    g.fillStyle = PALETTE.goldDeep;
    g.beginPath();
    g.arc(sx + side * 48, sy - 65, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.1;
    g.stroke();
  }
  g.restore();

  // Twin Stone Lanterns (Tōrō) flanking the torii
  const lanterns = [152, 608];
  for (const lx of lanterns) {
    // Base & column
    drawCard(g, lx - 16, 320, 32, 16, { fill: '#c8c3b7', radius: 4, shadow: 0.12, lift: 2, edge: 1.5 });
    drawCard(g, lx - 8, 276, 16, 46, { fill: '#d6d1c5', radius: 3, shadow: 0.1, lift: 2, edge: 1 });
    // Firebox
    drawCard(g, lx - 14, 248, 28, 30, { fill: '#cbc6ba', radius: 4, shadow: 0.12, lift: 2, edge: 1.5 });
    // Warm paper lantern glow inside firebox (no additive glow)
    roundRect(g, lx - 7, 255, 14, 16, 2);
    g.fillStyle = '#fae19c';
    g.fill();
    g.strokeStyle = '#c49d46';
    g.lineWidth = 1;
    g.stroke();
    // Curved lantern roof
    g.save();
    g.beginPath();
    g.moveTo(lx - 24, 250);
    g.quadraticCurveTo(lx, 228, lx, 228);
    g.quadraticCurveTo(lx, 228, lx + 24, 250);
    g.closePath();
    g.fillStyle = '#8b9fa9';
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = PALETTE.gold;
    g.beginPath();
    g.arc(lx, 226, 4, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Vermilion Paper Torii framing the stone shrine
  const tx = 380;
  const pillarOffset = 112;
  // Two vermilion pillars + stone base collars
  for (const side of [-1, 1]) {
    const px = tx + side * pillarOffset;
    drawCard(g, px - 10, 108, 20, 224, {
      fill: PALETTE.vermilion,
      stroke: 'rgba(130, 40, 32, 0.35)',
      radius: 4,
      shadow: 0.18,
      lift: 3,
      edge: 1.5
    });
    // Subtle cylindrical highlight
    g.fillStyle = 'rgba(255, 225, 210, 0.22)';
    g.fillRect(px - 6, 114, 5, 206);
    // Stone base collar (kamebara)
    drawCard(g, px - 14, 314, 28, 24, {
      fill: '#3c4540',
      stroke: 'rgba(255,255,255,0.65)',
      radius: 4,
      shadow: 0.14,
      lift: 2,
      edge: 1
    });
  }

  // Lower tie beam (nuki)
  drawCard(g, tx - 140, 148, 280, 14, {
    fill: PALETTE.vermilion,
    stroke: 'rgba(130, 40, 32, 0.35)',
    radius: 3,
    shadow: 0.14,
    lift: 2,
    edge: 1.5
  });

  // Central wooden tablet (gakuzuka) between beams
  drawCard(g, tx - 15, 112, 30, 38, {
    fill: '#3c4540',
    stroke: PALETTE.gold,
    radius: 3,
    shadow: 0.12,
    lift: 2,
    edge: 1
  });
  drawSeal(g, tx, 131, 18, '祈', PALETTE.vermilion, 0, 0.95);

  // Upper curved lintel (kasagi) with ink-charcoal cap
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.22)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  // Vermilion lower lintel beam
  g.beginPath();
  g.moveTo(tx - 166, 98);
  g.quadraticCurveTo(tx, 110, tx + 166, 98);
  g.lineTo(tx + 158, 116);
  g.quadraticCurveTo(tx, 125, tx - 158, 116);
  g.closePath();
  g.fillStyle = PALETTE.vermilion;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.6;
  g.stroke();

  // Dark charcoal top cap
  g.beginPath();
  g.moveTo(tx - 172, 90);
  g.quadraticCurveTo(tx, 102, tx + 172, 90);
  g.lineTo(tx + 166, 102);
  g.quadraticCurveTo(tx, 113, tx - 166, 102);
  g.closePath();
  g.fillStyle = '#333b37';
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 1.5;
  g.stroke();
  g.restore();

  // Wooden Omikuji-Tying Rack on right side of courtyard
  const rx = 642;
  drawCard(g, rx - 48, 286, 8, 72, { fill: PALETTE.bark, radius: 3, shadow: 0.12, lift: 2, edge: 1 });
  drawCard(g, rx + 48, 286, 8, 72, { fill: PALETTE.bark, radius: 3, shadow: 0.12, lift: 2, edge: 1 });
  drawCard(g, rx - 56, 280, 120, 10, { fill: PALETTE.barkLight, radius: 4, shadow: 0.12, lift: 2, edge: 1 });
  // Two horizontal hemp cords
  g.strokeStyle = '#c9b38c';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(rx - 44, 306);
  g.lineTo(rx + 52, 306);
  g.moveTo(rx - 44, 330);
  g.lineTo(rx + 52, 330);
  g.stroke();

  // Framing sakura & cedar watercolor corner accents
  watercolorBlob(g, 48, 42, 66, PALETTE.sakura, 0.25, 3.1);
  watercolorBlob(g, 92, 64, 48, PALETTE.sageLight, 0.2, 6.2);
  watercolorBlob(g, 710, 48, 62, PALETTE.sakura, 0.22, 9.4);
  const rnd = seededRandom(88.2);
  for (let i = 0; i < 8; i++) {
    drawSakura(g, 24 + rnd() * 98, 22 + rnd() * 68, 7 + rnd() * 5, PALETTE.sakura, rnd() * 3, 0.85);
    drawSakura(g, 648 + rnd() * 94, 20 + rnd() * 62, 6 + rnd() * 5, PALETTE.sakura, rnd() * 3, 0.8);
  }

  return cnv;
}

export function createOmikujiGame(ctx) {
  const t = ctx.t || ((zh) => zh);
  const floaters = createFloaters();
  const particles = createParticles();
  const backdrop = createShrineBackdrop();

  // Overall game state: step 0 = 参拜, step 1 = 摇签, step 2 = 展签
  let step = 0;
  let elapsed = 0;
  let finished = false;

  // Step 0: Pay Respects (二礼 · 二拍手 · 一礼)
  let promptIdx = 0;
  let targetTime = BEAT_PERIOD;
  let nextPulseAt = 0.04;
  let missedOnCurrent = 0;
  const promptScores = [];
  let bowAnim = 0;
  let clapAnim = 0;
  let wrongShake = 0;
  let bellSwing = 0;
  let bellRipple = 0;
  let step0Outro = false;
  let outroTimer = 0;

  const btnBow = { x: 214, y: 398, w: 156, h: 44, label: '' };
  const btnClap = { x: 390, y: 398, w: 156, h: 44, label: '' };
  let hoverBtn = null;
  let pressedBtn = null;

  // Step 1: Shake the Box
  let shakeMeter = 0;
  let boxAngle = 0;
  let boxVel = 0;
  let boxHop = 0;
  let isPointerDown = false;
  let lastDragX = 0;
  let dragTickAccum = 0;
  let lastKeySide = 0;
  let stickOut = false;
  let stickAnim = 0;
  let stickHoldTimer = 0;
  let boxBounceTimer = 0;

  // Chosen Fortune data
  let chosenNumber = 17;
  let chosenRank = RANKS[0];
  let chosenVerse = FORTUNE_VERSES[0];

  // Step 2: Unfold the Fortune & Tie to Rope
  let unrollT = 0;
  let tying = false;
  let tieAnim = 0;
  let tiedToRope = false;
  const btnTie = { x: 280, y: 386, w: 200, h: 44, label: '' };

  // Existing paper knots fluttering gently on the side rope
  const ropeKnots = [
    { x: 614, y: 306, phase: 0.4 },
    { x: 636, y: 306, phase: 1.7 },
    { x: 658, y: 306, phase: 3.1 },
    { x: 625, y: 330, phase: 2.3 }
  ];

  function updateStepUI() {
    if (step === 0) {
      ctx.setStep(0, 3, '参拜 · 二礼二拍一礼', 'Pay Respects');
      ctx.setHint(
        '随鼓点节拍点击按钮或按 ↓ (礼) / Space (拍)，行二礼二拍一礼',
        'Follow the drum ring: press ↓ (Bow) or Space (Clap) — 2 bows, 2 claps, 1 bow.'
      );
    } else if (step === 1) {
      ctx.setStep(1, 3, '摇签 · 虔心求签', 'Shake the Box');
      ctx.setHint(
        '按住鼠标左右晃动签筒，或交替按 A / D 键摇出灵签',
        'Hold & shake pointer left/right, or alternate A / D keys to draw a stick.'
      );
    } else {
      ctx.setStep(2, 3, '展签 · 解读签文', 'Unfold the Fortune');
      ctx.setHint(
        '展开签文细读诗意，点击「系于签绳」或按 Space 纳福归愿',
        'Read your fortune slip, then click "Tie to the Rope" or press Space.'
      );
    }
  }

  updateStepUI();

  function getRhythmAccuracy() {
    if (promptScores.length === 0) return 0.75;
    let sum = 0;
    for (const s of promptScores) sum += s;
    return clamp(sum / promptScores.length, 0, 1);
  }

  function rollFortune() {
    const acc = getRhythmAccuracy();
    const rnd = seededRandom(Math.floor(elapsed * 1000) + promptScores.length * 97 + 13);

    // Weight ranks by rhythm accuracy while keeping delightful shrine randomness
    let weights;
    if (acc >= 0.85) weights = [50, 30, 12, 6, 2];
    else if (acc >= 0.65) weights = [22, 34, 25, 13, 6];
    else weights = [8, 20, 32, 24, 16];

    const totalW = weights.reduce((a, b) => a + b, 0);
    let pick = rnd() * totalW;
    let rankIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      pick -= weights[i];
      if (pick <= 0) {
        rankIdx = i;
        break;
      }
    }
    chosenRank = RANKS[rankIdx];
    chosenNumber = 1 + Math.floor(rnd() * 36);

    // Prefer verses whose tone harmonizes with the rank tier
    const matchingVerses = FORTUNE_VERSES.filter((v) => v.tiers.includes(chosenRank.tier));
    const pool = matchingVerses.length ? matchingVerses : FORTUNE_VERSES;
    chosenVerse = pool[Math.floor(rnd() * pool.length)];
  }

  function triggerRitualAction(kind) {
    if (step !== 0 || step0Outro || finished) return;
    const expected = RITUAL_STEPS[promptIdx];

    if (kind !== expected) {
      wrongShake = 0.45;
      ctx.sfx.miss();
      floaters.spawn(
        expected === 'bow' ? t('此刻行礼 ↓', 'Bow now ↓') : t('此刻击掌 Space', 'Clap now Space'),
        RING_X,
        RING_Y - 46,
        PALETTE.coral,
        15
      );
      return;
    }

    // Judge timing accuracy against shrinking ring target
    const absDelta = Math.abs(elapsed - targetTime);
    let rawScore = 0.48;
    let labelZh = '慢';
    let labelEn = 'Gentle';
    let col = PALETTE.goldDeep;

    if (absDelta <= 0.22) {
      rawScore = 1.0;
      labelZh = '妙';
      labelEn = 'Sublime!';
      col = PALETTE.vermilion;
    } else if (absDelta <= 0.45) {
      rawScore = 0.76;
      labelZh = '好';
      labelEn = 'Good';
      col = PALETTE.sage;
    }

    const finalPromptScore = Math.max(0.42, rawScore - missedOnCurrent * 0.14);
    promptScores.push(finalPromptScore);

    if (kind === 'bow') {
      bowAnim = 1.0;
      ctx.sfx.fold(0.7, 0.55);
      if (rawScore >= 0.76) ctx.sfx.note(promptIdx === 4 ? 9 : 4, 0.18, 0.24);
    } else {
      clapAnim = 1.0;
      ctx.sfx.clap(0.85);
      particles.spawn(380, 355, {
        count: 8,
        colors: [PALETTE.snow, PALETTE.sakura, PALETTE.gold],
        speed: 85,
        size: 4.5,
        life: 0.7,
        gravity: 30,
        shape: 'sakura'
      });
    }

    floaters.spawn(t(labelZh, labelEn), RING_X, RING_Y - 46, col, rawScore === 1 ? 22 : 18);

    promptIdx += 1;
    missedOnCurrent = 0;

    if (promptIdx >= RITUAL_STEPS.length) {
      // Complete Pay Respects: ring shrine bell!
      step0Outro = true;
      outroTimer = 0;
      bellSwing = 1.0;
      bellRipple = 1.0;
      ctx.sfx.bell(784, 0.78);
      particles.spawn(380, 148, {
        count: 14,
        colors: [PALETTE.gold, PALETTE.sakura, PALETTE.snow],
        speed: 110,
        size: 5.5,
        life: 1.3,
        gravity: 55,
        shape: 'sakura'
      });
    } else {
      // Align next target onto the slow drum pulse grid at least 0.95s ahead
      const minNext = elapsed + 0.95;
      targetTime = Math.ceil(minNext / BEAT_PERIOD) * BEAT_PERIOD;
    }
  }

  function addBoxShake(amount, dir, playSound = true) {
    if (step !== 1 || stickOut || finished) return;
    shakeMeter = clamp(shakeMeter + amount, 0, 1);
    boxVel += dir * 0.55;
    boxHop = Math.min(1, boxHop + 0.45);
    if (playSound) {
      ctx.sfx.tick(0.55);
      if (Math.random() < 0.45) ctx.sfx.clack(1.15 + Math.random() * 0.25, 0.25);
    }
    if (Math.random() < 0.35) {
      particles.spawn(380 + dir * 24, 210, {
        count: 2,
        colors: [PALETTE.gold, PALETTE.paper, PALETTE.sakura],
        speed: 75,
        size: 4,
        life: 0.65,
        gravity: 60,
        shape: 'diamond'
      });
    }

    if (shakeMeter >= 1 && !stickOut) {
      stickOut = true;
      stickAnim = 0;
      stickHoldTimer = 0;
      rollFortune();
      ctx.sfx.clack(1.3, 0.5);
      ctx.sfx.chime(660, 0.3, 0.45);
      particles.spawn(380, 178, {
        count: 12,
        colors: [PALETTE.gold, PALETTE.vermilion, PALETTE.snow],
        speed: 105,
        size: 5,
        life: 1.0,
        gravity: 50,
        shape: 'sakura'
      });
    }
  }

  function beginTieFortune() {
    if (step !== 2 || unrollT < 0.85 || tying || finished) return;
    tying = true;
    tieAnim = 0;
    ctx.sfx.fold(1.0, 0.65);
    ctx.sfx.chime(880, 0.28, 0.4);
  }

  function finishGame() {
    if (finished) return;
    finished = true;
    const acc = getRhythmAccuracy();
    const stars = acc >= 0.82 ? 3 : acc >= 0.58 ? 2 : 1;
    const kanjiNum = `第${toKanjiNumber(chosenNumber)}番`;

    ctx.finish({
      stars,
      titleZh: `${chosenRank.rank} · ${kanjiNum}`,
      titleEn: `${chosenRank.rankEn} · No. ${chosenNumber}`,
      summaryZh: '二礼二拍心意诚，灵签已系春风绳。愿此佳句长相伴，云开月明百事兴。',
      summaryEn: 'With reverent bows and a steady draw, your folded fortune sways gently on the shrine rope.',
      payload: {
        rank: chosenRank.rank,
        rankEn: chosenRank.rankEn,
        number: chosenNumber,
        verseZh: chosenVerse.zh.join(''),
        verseEn: chosenVerse.en.join(' ')
      }
    });
  }

  function drawShideAndBell(g, time) {
    const breezeSway = Math.sin(time * 2.1) * 0.08 + bellSwing * Math.sin(time * 14) * 0.14;

    // Braided straw Shimenawa rope under the lower torii beam
    g.save();
    g.strokeStyle = '#d7bf86';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(276, 162);
    g.quadraticCurveTo(380, 174, 484, 162);
    g.stroke();
    g.strokeStyle = 'rgba(130, 102, 52, 0.35)';
    g.lineWidth = 1.4;
    for (let sx = 286; sx <= 474; sx += 16) {
      const sy = 162 + Math.sin(((sx - 276) / 208) * Math.PI) * 7;
      g.beginPath();
      g.moveTo(sx, sy - 3);
      g.lineTo(sx + 6, sy + 3);
      g.stroke();
    }

    // 4 crisp folded white paper Shide zigzag streamers
    const shideXs = [302, 342, 418, 458];
    for (let i = 0; i < shideXs.length; i++) {
      const x = shideXs[i];
      const y = 164 + (i === 1 || i === 2 ? 4 : 1);
      g.save();
      g.translate(x, y);
      g.rotate(breezeSway + Math.sin(time * 2.7 + i * 1.4) * 0.06);
      g.shadowColor = 'rgba(40, 52, 47, 0.14)';
      g.shadowBlur = 4;
      g.shadowOffsetY = 2;
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(4, 0);
      g.lineTo(4, 9);
      g.lineTo(-2, 9);
      g.lineTo(-2, 18);
      g.lineTo(6, 18);
      g.lineTo(6, 27);
      g.lineTo(-4, 27);
      g.lineTo(-4, 18);
      g.lineTo(-9, 18);
      g.lineTo(-9, 9);
      g.lineTo(-4, 9);
      g.closePath();
      g.fillStyle = '#ffffff';
      g.fill();
      g.strokeStyle = 'rgba(130, 140, 134, 0.4)';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }

    // Hanging Bell Rope & Brass Shrine Bell (Suzu)
    const swingAng = bellSwing * Math.sin(time * 13) * 0.22 + Math.sin(time * 1.5) * 0.02;
    g.save();
    g.translate(380, 162);
    g.rotate(swingAng);

    // Thick red-and-white braided cotton bell rope
    g.lineCap = 'round';
    g.strokeStyle = '#fbf7ee';
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(0, 14);
    g.lineTo(0, 96);
    g.stroke();
    g.strokeStyle = PALETTE.vermilion;
    g.lineWidth = 3.2;
    for (let ry = 22; ry < 92; ry += 12) {
      g.beginPath();
      g.moveTo(-3.5, ry);
      g.lineTo(3.5, ry + 6);
      g.stroke();
    }
    // Red tassel at bottom of bell rope
    g.fillStyle = PALETTE.vermilion;
    g.beginPath();
    g.moveTo(-5, 95);
    g.lineTo(5, 95);
    g.lineTo(7, 108);
    g.lineTo(-7, 108);
    g.closePath();
    g.fill();

    // Brass Suzu Bell
    g.save();
    g.shadowColor = 'rgba(40, 52, 47, 0.2)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
    g.fillStyle = PALETTE.gold;
    g.beginPath();
    g.arc(0, 12, 13, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
    // Bell slit & shine
    g.strokeStyle = '#6c5015';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-6, 17);
    g.lineTo(6, 17);
    g.stroke();
    g.fillStyle = 'rgba(255, 250, 220, 0.7)';
    g.beginPath();
    g.arc(-4, 7, 3.2, 0, Math.PI * 2);
    g.fill();

    g.restore();

    // Concentric chime ripples when bell rings
    if (bellRipple > 0.01) {
      const p = 1 - bellRipple;
      for (let i = 0; i < 2; i++) {
        const rp = clamp(p - i * 0.18, 0, 1);
        if (rp > 0) {
          g.save();
          g.globalAlpha = (1 - rp) * 0.65;
          g.strokeStyle = PALETTE.goldDeep;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(380, 174, 16 + easeOutCubic(rp) * 68, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
      }
    }

    g.restore();
  }

  function drawRopeKnots(g, time) {
    for (const rk of ropeKnots) {
      drawSinglePaperKnot(g, rk.x, rk.y, 1, Math.sin(time * 2.5 + rk.phase) * 0.08);
    }
    if (tiedToRope) {
      drawSinglePaperKnot(g, 678, 306, 1.05, Math.sin(time * 2.8 + 4.1) * 0.1, true);
    }
  }

  function drawSinglePaperKnot(g, x, y, scale = 1, rot = 0, highlight = false) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(scale, scale);
    g.shadowColor = 'rgba(40, 52, 47, 0.14)';
    g.shadowBlur = 4;
    g.shadowOffsetY = 2;

    // Two crossed folded paper legs hanging down from a center knot
    g.fillStyle = highlight ? '#fffdf8' : '#f8f5ec';
    g.strokeStyle = highlight ? rgba(PALETTE.vermilion, 0.55) : 'rgba(130, 140, 134, 0.4)';
    g.lineWidth = 1;

    g.beginPath();
    g.moveTo(-4, -3);
    g.lineTo(-9, 20);
    g.lineTo(-2, 22);
    g.lineTo(1, 2);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(4, -3);
    g.lineTo(9, 20);
    g.lineTo(2, 22);
    g.lineTo(-1, 2);
    g.closePath();
    g.fill();
    g.stroke();

    // Center tie knot
    roundRect(g, -4.5, -4, 9, 7, 2.5);
    g.fillStyle = highlight ? PALETTE.coral : '#ffffff';
    g.fill();
    g.stroke();
    g.restore();
  }

  function drawPaperPilgrim(g, time) {
    const px = 380;
    const py = 368;
    const bowCurve = bowAnim > 0 ? Math.sin(clamp(bowAnim) * Math.PI) : 0;
    const clapCurve = clapAnim > 0 ? Math.sin(clamp(clapAnim) * Math.PI) : 0;
    const idleBreath = Math.sin(time * 2.6) * 0.02;

    g.save();
    g.translate(px, py);

    // Soft ground shadow
    g.fillStyle = 'rgba(40, 52, 47, 0.18)';
    g.beginPath();
    g.ellipse(0, 6, 22 * (1 - bowCurve * 0.12), 6, 0, 0, Math.PI * 2);
    g.fill();

    // Squash & stretch for bow/clap
    const scaleX = 1 + bowCurve * 0.18 - clapCurve * 0.12;
    const scaleY = 1 - bowCurve * 0.34 + clapCurve * 0.1 + idleBreath;
    g.scale(scaleX, scaleY);

    // Hakama skirt (sage paper)
    g.shadowColor = 'rgba(40, 52, 47, 0.16)';
    g.shadowBlur = 5;
    g.shadowOffsetY = 2;
    g.beginPath();
    g.moveTo(-13, -18);
    g.lineTo(13, -18);
    g.lineTo(19, 6);
    g.lineTo(-19, 6);
    g.closePath();
    g.fillStyle = PALETTE.sage;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 1.4;
    g.stroke();

    // Cream folded haori jacket
    g.beginPath();
    g.moveTo(-14, -44);
    g.lineTo(14, -44);
    g.lineTo(17, -16);
    g.lineTo(-17, -16);
    g.closePath();
    g.fillStyle = '#fcfaf2';
    g.fill();
    g.stroke();

    // Coral obi sash
    roundRect(g, -14, -22, 28, 6, 2);
    g.fillStyle = PALETTE.coral;
    g.fill();

    // Sleeves / Hands
    const handPull = clapCurve * 12;
    const bowDrop = bowCurve * 8;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 12, -42);
      g.lineTo(side * (20 - handPull), -28 + bowDrop);
      g.lineTo(side * (12 - handPull), -23 + bowDrop);
      g.lineTo(side * 10, -34);
      g.closePath();
      g.fillStyle = '#f3ece0';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 1.2;
      g.stroke();
    }

    // Crisp clap burst marks
    if (clapCurve > 0.2) {
      g.save();
      g.strokeStyle = PALETTE.vermilion;
      g.lineWidth = 1.6;
      g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * 0.75 + (i / 3) * Math.PI * 0.5;
        g.beginPath();
        g.moveTo(Math.cos(a) * 10, -36 + Math.sin(a) * 10);
        g.lineTo(Math.cos(a) * 18, -36 + Math.sin(a) * 18);
        g.stroke();
      }
      g.restore();
    }

    // Head (dips forward during bow)
    g.save();
    g.translate(0, -54 + bowCurve * 14);
    g.fillStyle = '#2d3530';
    g.beginPath();
    g.arc(0, 0, 11.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.92)';
    g.lineWidth = 1.5;
    g.stroke();
    // Hair ribbon
    g.fillStyle = PALETTE.coral;
    roundRect(g, -4, -12, 8, 4, 2);
    g.fill();
    g.restore();

    g.restore();
  }

  function drawStep0UI(g, time) {
    // Top-centre 5-step ritual tracker card
    const cardW = 340;
    const cardH = 56;
    const cardX = (MG_W - cardW) / 2;
    const cardY = 14;
    drawCard(g, cardX, cardY, cardW, cardH, {
      fill: '#fffdf7',
      stroke: 'rgba(130, 120, 106, 0.28)',
      radius: 14,
      shadow: 0.14,
      lift: 3,
      edge: 1.5
    });

    const startX = cardX + 46;
    const stepGap = 62;
    const cy = cardY + 28;
    g.strokeStyle = 'rgba(130, 120, 108, 0.28)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(startX, cy);
    g.lineTo(startX + stepGap * 4, cy);
    g.stroke();

    for (let i = 0; i < RITUAL_STEPS.length; i++) {
      const mx = startX + i * stepGap;
      const done = i < promptIdx;
      const active = i === promptIdx && !step0Outro;
      const lbl = RITUAL_STEPS[i] === 'bow' ? t('礼', 'Bow') : t('拍', 'Clap');

      g.save();
      if (active) {
        const pulse = 1 + 0.08 * Math.sin(time * 6);
        g.fillStyle = PALETTE.vermilion;
        g.beginPath();
        g.arc(mx, cy, 17 * pulse, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2;
        g.stroke();
      } else {
        g.fillStyle = done ? PALETTE.sage : '#efe8d8';
        g.beginPath();
        g.arc(mx, cy, 15, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = done ? '#ffffff' : 'rgba(130, 120, 108, 0.35)';
        g.lineWidth = 1.5;
        g.stroke();
      }
      drawText(g, lbl, mx, cy + 1, {
        size: lbl.length > 1 ? 11 : 14,
        weight: 700,
        color: active || done ? '#ffffff' : PALETTE.inkSoft,
        align: 'center',
        baseline: 'middle',
        serif: true
      });
      g.restore();
    }

    // Shrinking Timing Ring in open sky right of the torii
    if (!step0Outro && promptIdx < RITUAL_STEPS.length) {
      const rx = RING_X + (wrongShake > 0 ? Math.sin(time * 48) * wrongShake * 10 : 0);
      const ry = RING_Y;
      const expected = RITUAL_STEPS[promptIdx];
      const rem = clamp((targetTime - elapsed) / BEAT_PERIOD, 0, 1.1);
      const outerR = 26 + rem * 38;
      const inSweet = Math.abs(elapsed - targetTime) <= 0.22;

      // Soft paper disc backing
      g.save();
      g.fillStyle = 'rgba(255, 253, 247, 0.9)';
      g.shadowColor = 'rgba(40, 52, 47, 0.14)';
      g.shadowBlur = 8;
      g.beginPath();
      g.arc(rx, ry, 26, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Target crisp ring
      g.save();
      g.beginPath();
      g.arc(rx, ry, 26, 0, Math.PI * 2);
      g.strokeStyle = inSweet ? PALETTE.vermilion : PALETTE.inkSoft;
      g.lineWidth = inSweet ? 3.5 : 2.2;
      g.stroke();

      // Shrinking approach ring
      g.beginPath();
      g.arc(rx, ry, outerR, 0, Math.PI * 2);
      g.strokeStyle = inSweet ? PALETTE.coral : rgba(PALETTE.coral, 0.72);
      g.lineWidth = 3;
      g.stroke();
      g.restore();

      drawText(g, expected === 'bow' ? t('礼', 'BOW') : t('拍', 'CLAP'), rx, ry + 1, {
        size: expected === 'bow' ? 21 : 17,
        weight: 700,
        color: inSweet ? PALETTE.vermilion : PALETTE.ink,
        align: 'center',
        baseline: 'middle',
        serif: true
      });

      drawText(g, t('随环击节', 'On the ring'), rx, ry + 42, {
        size: 11,
        weight: 600,
        color: PALETTE.inkSoft,
        align: 'center',
        baseline: 'middle',
        serif: true
      });
    }

    // Bottom interactive Bow & Clap buttons
    const curExpected = !step0Outro && promptIdx < RITUAL_STEPS.length ? RITUAL_STEPS[promptIdx] : null;
    btnBow.label = t('礼 · 鞠躬 (↓)', 'Bow (↓)');
    btnClap.label = t('拍 · 击掌 (Space)', 'Clap (Space)');
    drawButton(g, { ...btnBow, primary: curExpected === 'bow', disabled: step0Outro }, hoverBtn === 'bow', pressedBtn === 'bow');
    drawButton(g, { ...btnClap, primary: curExpected === 'clap', disabled: step0Outro }, hoverBtn === 'clap', pressedBtn === 'clap');
  }

  function drawStep1Box(g, time) {
    // Cedar altar mat in foreground
    drawCard(g, 210, 318, 340, 126, {
      fill: '#ead9be',
      stroke: 'rgba(140, 101, 68, 0.35)',
      radius: 16,
      shadow: 0.16,
      lift: 3,
      edge: 2
    });

    const bx = 380;
    const by = 228 - boxHop * 12;

    // Box shadow on mat
    g.save();
    g.fillStyle = 'rgba(40, 52, 47, 0.2)';
    g.beginPath();
    g.ellipse(bx, 338, 56 - boxHop * 6, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Directional left/right shake hints before completion
    if (!stickOut && shakeMeter < 0.92) {
      const swayArrow = Math.sin(time * 5.5) * 6;
      drawText(g, '⇠', bx - 88 - swayArrow, by, {
        size: 26, weight: 700, color: rgba(PALETTE.coral, 0.72), align: 'center', baseline: 'middle'
      });
      drawText(g, '⇢', bx + 88 + swayArrow, by, {
        size: 26, weight: 700, color: rgba(PALETTE.coral, 0.72), align: 'center', baseline: 'middle'
      });
    }

    // Hexagonal Wooden Omikuji Box
    g.save();
    g.translate(bx, by);
    g.rotate(boxAngle);

    // Emerging numbered bamboo stick (behind top rim, sliding out with easeOutBack)
    if (stickOut) {
      const slide = easeOutBack(clamp(stickAnim, 0, 1));
      const stickRise = lerp(10, 126, slide);
      g.save();
      g.translate(0, -82 - stickRise);
      // Bamboo stick body
      roundRect(g, -6, 0, 12, 132, 3);
      g.fillStyle = '#e7cf98';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 1.4;
      g.stroke();
      // Vermilion tip
      roundRect(g, -6, 0, 12, 16, 3);
      g.fillStyle = PALETTE.vermilion;
      g.fill();

      // Numbered bamboo/paper callout plaque
      if (stickAnim > 0.35) {
        const plaqueAlpha = clamp((stickAnim - 0.35) / 0.35, 0, 1);
        g.globalAlpha *= plaqueAlpha;
        drawCard(g, 20, -4, 118, 44, {
          fill: '#fffdf7',
          stroke: rgba(PALETTE.vermilion, 0.55),
          radius: 10,
          shadow: 0.16,
          lift: 3,
          edge: 1.5
        });
        const kNum = `第${toKanjiNumber(chosenNumber)}番`;
        drawText(g, t(kNum, `No. ${chosenNumber}`), 79, 18, {
          size: 18,
          weight: 700,
          color: PALETTE.vermilion,
          align: 'center',
          baseline: 'middle',
          serif: true
        });
      }
      g.restore();
    }

    // Box drop shadow
    g.shadowColor = 'rgba(40, 52, 47, 0.22)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;

    // Three visible facets of the hexagonal cylinder (left, center, right)
    const hHalf = 92;
    // Left facet
    g.beginPath();
    g.moveTo(-48, -hHalf + 8);
    g.lineTo(-24, -hHalf);
    g.lineTo(-24, hHalf);
    g.lineTo(-48, hHalf - 8);
    g.closePath();
    g.fillStyle = '#c59c72';
    g.fill();

    // Right facet
    g.beginPath();
    g.moveTo(24, -hHalf);
    g.lineTo(48, -hHalf + 8);
    g.lineTo(48, hHalf - 8);
    g.lineTo(24, hHalf);
    g.closePath();
    g.fillStyle = '#8d6641';
    g.fill();

    // Center facet
    g.beginPath();
    g.moveTo(-24, -hHalf);
    g.lineTo(24, -hHalf);
    g.lineTo(24, hHalf);
    g.lineTo(-24, hHalf);
    g.closePath();
    g.fillStyle = '#ab8158';
    g.fill();

    g.shadowColor = 'transparent';

    // Crisp white paper-cut outer edge around hexagon box
    g.beginPath();
    g.moveTo(-48, -hHalf + 8);
    g.lineTo(-24, -hHalf);
    g.lineTo(24, -hHalf);
    g.lineTo(48, -hHalf + 8);
    g.lineTo(48, hHalf - 8);
    g.lineTo(24, hHalf);
    g.lineTo(-24, hHalf);
    g.lineTo(-48, hHalf - 8);
    g.closePath();
    g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    g.lineWidth = 2;
    g.stroke();

    // Brass binding rings near top & bottom
    g.strokeStyle = PALETTE.gold;
    g.lineWidth = 3.2;
    for (const ry of [-hHalf + 18, hHalf - 18]) {
      g.beginPath();
      g.moveTo(-47, ry + 3);
      g.lineTo(-24, ry);
      g.lineTo(24, ry);
      g.lineTo(47, ry + 3);
      g.stroke();
    }

    // Top hexagonal cap & dispensing hole
    g.beginPath();
    g.moveTo(-48, -hHalf + 8);
    g.lineTo(-24, -hHalf - 8);
    g.lineTo(24, -hHalf - 8);
    g.lineTo(48, -hHalf + 8);
    g.lineTo(24, -hHalf + 16);
    g.lineTo(-24, -hHalf + 16);
    g.closePath();
    g.fillStyle = '#d3ad84';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.4;
    g.stroke();

    // Dark hole in center of top cap
    g.fillStyle = '#2d2621';
    g.beginPath();
    g.ellipse(0, -hHalf + 4, 11, 5, 0, 0, Math.PI * 2);
    g.fill();

    // Cream paper label on center facet reading 「御神籤」
    roundRect(g, -15, -48, 30, 96, 3);
    g.fillStyle = '#fcf7ea';
    g.fill();
    g.strokeStyle = 'rgba(130, 100, 68, 0.35)';
    g.lineWidth = 1;
    g.stroke();

    const chars = ['御', '神', '籤'];
    for (let i = 0; i < chars.length; i++) {
      drawText(g, chars[i], 0, -28 + i * 28, {
        size: 19,
        weight: 700,
        color: PALETTE.ink,
        align: 'center',
        baseline: 'middle',
        serif: true
      });
    }

    g.restore();

    // Shake progress bar card on the cedar mat
    drawText(
      g,
      stickOut
        ? t(`抽出第 ${chosenNumber} 番竹签`, `Stick No. ${chosenNumber} Drawn!`)
        : t('左右摇晃签筒', 'Shake the Omikuji Box'),
      380,
      362,
      { size: 13, weight: 600, color: PALETTE.ink, align: 'center', serif: true }
    );
    drawBar(g, 260, 378, 240, 14, shakeMeter, stickOut ? PALETTE.vermilion : PALETTE.coral, 'rgba(110, 90, 68, 0.18)');
  }

  function drawStep2Scroll(g, time) {
    // Soft translucent scrim so the fortune paper reads effortlessly
    const scrimAlpha = tying ? (1 - clamp(tieAnim * 1.4, 0, 1)) * 0.34 : 0.34;
    if (scrimAlpha > 0.01) {
      g.save();
      g.fillStyle = `rgba(251, 247, 238, ${scrimAlpha})`;
      g.fillRect(0, 0, MG_W, MG_H);
      g.restore();
    }

    if (tying) {
      // Phase 1 (0..0.42): fold tall slip into an origami paper knot; Phase 2 (0.42..1.0): fly up to rope
      if (tieAnim < 0.42) {
        const ft = easeInOutSine(tieAnim / 0.42);
        const w = lerp(336, 36, ft);
        const h = lerp(332, 42, ft);
        const x = 380 - w / 2;
        const y = lerp(24, 180, ft);
        drawCard(g, x, y, w, h, {
          fill: '#fffdf7',
          stroke: rgba(PALETTE.vermilion, 0.4),
          radius: lerp(8, 12, ft),
          shadow: 0.16,
          lift: 3,
          edge: 1.5
        });
      } else {
        const flyT = clamp((tieAnim - 0.42) / 0.58, 0, 1);
        const et = easeOutCubic(flyT);
        const kx = lerp(380, 678, et);
        const ky = lerp(200, 306, et) - Math.sin(flyT * Math.PI) * 78;
        drawSinglePaperKnot(g, kx, ky, lerp(1.5, 1.05, et), lerp(-0.3, 0, et), true);
      }
      return;
    }

    // Vertical Unrolling Paper Fortune Scroll
    const sw = 336;
    const fullH = 336;
    const sx = (MG_W - sw) / 2;
    const sy = 26;
    const curH = Math.max(18, fullH * easeOutCubic(unrollT));

    // Top wooden scroll dowel
    drawCard(g, sx - 14, sy - 6, sw + 28, 12, {
      fill: PALETTE.barkLight,
      stroke: 'rgba(92, 66, 42, 0.35)',
      radius: 5,
      shadow: 0.14,
      lift: 2,
      edge: 1
    });

    // Unrolled washi paper slip
    drawCard(g, sx, sy + 2, sw, curH, {
      fill: '#fffdf7',
      stroke: 'rgba(130, 114, 92, 0.32)',
      radius: 6,
      shadow: 0.2,
      lift: 4,
      edge: 2
    });

    // Clip contents smoothly inside the unrolling scroll height
    g.save();
    roundRect(g, sx + 2, sy + 4, sw - 4, Math.max(4, curH - 4), 4);
    g.clip();

    // Inner double vermilion frame border
    g.strokeStyle = rgba(PALETTE.vermilion, 0.42);
    g.lineWidth = 1.2;
    g.strokeRect(sx + 12, sy + 14, sw - 24, fullH - 24);
    g.strokeStyle = rgba(PALETTE.vermilion, 0.2);
    g.lineWidth = 0.8;
    g.strokeRect(sx + 16, sy + 18, sw - 32, fullH - 32);

    // Header: Fortune number & vermilion seal
    const kanjiNum = `第${toKanjiNumber(chosenNumber)}番`;
    drawText(g, t(`御神签 · ${kanjiNum}`, `Omikuji · No. ${chosenNumber}`), sx + 28, sy + 36, {
      size: 12,
      weight: 600,
      color: PALETTE.inkSoft,
      serif: true
    });
    drawSeal(g, sx + sw - 40, sy + 44, 28, '吉', PALETTE.vermilion, -0.06, 0.9);

    // Large vermilion serif Rank
    drawText(g, chosenRank.rank, 380, sy + 72, {
      size: 36,
      weight: 700,
      color: PALETTE.vermilion,
      align: 'center',
      baseline: 'middle',
      serif: true
    });
    drawText(g, t(chosenRank.subZh, chosenRank.rankEn), 380, sy + 100, {
      size: 11.5,
      weight: 600,
      color: PALETTE.inkSoft,
      align: 'center',
      baseline: 'middle',
      serif: true
    });

    // Divider line
    g.strokeStyle = 'rgba(140, 120, 100, 0.25)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(sx + 34, sy + 115);
    g.lineTo(sx + sw - 34, sy + 115);
    g.stroke();

    // Four-line classical-style verse (via ctx.t)
    for (let i = 0; i < 4; i++) {
      const line = t(chosenVerse.zh[i], chosenVerse.en[i]);
      const isZh = line === chosenVerse.zh[i];
      drawText(g, line, 380, sy + 137 + i * (isZh ? 23 : 21), {
        size: isZh ? 15.5 : 12,
        weight: isZh ? 600 : 500,
        color: PALETTE.ink,
        align: 'center',
        serif: true,
        maxWidth: sw - 46
      });
    }

    // Divider line above advice
    g.strokeStyle = 'rgba(140, 120, 100, 0.25)';
    g.beginPath();
    g.moveTo(sx + 34, sy + 234);
    g.lineTo(sx + sw - 34, sy + 234);
    g.stroke();

    // Advice lines: 心愿 / 远行 / 学问 (Wish / Journey / Study)
    const adviceRows = [
      { lblZh: '心愿', lblEn: 'Wish',    valZh: chosenVerse.wishZh,   valEn: chosenVerse.wishEn },
      { lblZh: '远行', lblEn: 'Journey', valZh: chosenVerse.travelZh, valEn: chosenVerse.travelEn },
      { lblZh: '学问', lblEn: 'Study',   valZh: chosenVerse.studyZh,  valEn: chosenVerse.studyEn }
    ];
    for (let i = 0; i < adviceRows.length; i++) {
      const row = adviceRows[i];
      const ry = sy + 256 + i * 23;
      drawText(g, t(`${row.lblZh}：`, `${row.lblEn}:`), sx + 36, ry, {
        size: 12,
        weight: 700,
        color: PALETTE.vermilion,
        serif: true
      });
      drawText(g, t(row.valZh, row.valEn), sx + 104, ry, {
        size: 12,
        weight: 500,
        color: PALETTE.ink,
        maxWidth: sw - 130
      });
    }

    g.restore();

    // Curled bottom roll cylinder during unrolling
    if (unrollT < 0.99) {
      drawCard(g, sx - 3, sy + curH - 6, sw + 6, 14, {
        fill: '#f1e8d6',
        stroke: 'rgba(130, 114, 92, 0.35)',
        radius: 7,
        shadow: 0.16,
        lift: 2,
        edge: 1
      });
    }

    // Button 「系于签绳」 / "Tie to the Rope" once unrolled
    if (unrollT >= 0.85) {
      btnTie.label = t('系于签绳 (Space)', 'Tie to the Rope (Space)');
      drawButton(g, { ...btnTie, primary: true }, hoverBtn === 'tie', pressedBtn === 'tie');
    }
  }

  return {
    update(dt, time) {
      elapsed += dt;
      floaters.update(dt);
      particles.update(dt);

      // Shared bell & figure animations
      if (bellSwing > 0) bellSwing = Math.max(0, bellSwing - dt * 0.65);
      if (bellRipple > 0) bellRipple = Math.max(0, bellRipple - dt * 0.95);
      if (bowAnim > 0) bowAnim = Math.max(0, bowAnim - dt * 1.45);
      if (clapAnim > 0) clapAnim = Math.max(0, clapAnim - dt * 2.2);
      if (wrongShake > 0) wrongShake = Math.max(0, wrongShake - dt * 1.6);

      // Gentle ambient falling sakura petals
      if (Math.random() < dt * 1.4) {
        particles.spawn(80 + Math.random() * 600, 12, {
          count: 1,
          colors: [PALETTE.sakura, PALETTE.snow],
          speed: 25,
          angle: Math.PI / 2 + 0.2,
          spread: 0.4,
          gravity: 12,
          size: 5,
          life: 3.2,
          shape: 'sakura'
        });
      }

      if (finished) return;

      if (step === 0) {
        // Soft metronome drum pulse every BEAT_PERIOD
        if (!step0Outro && elapsed >= nextPulseAt) {
          ctx.sfx.fold(0.32, 0.32);
          nextPulseAt += BEAT_PERIOD;
        }

        // If player didn't press within the late window, loop ring smoothly to next drum beat (no soft-lock!)
        if (!step0Outro && promptIdx < RITUAL_STEPS.length && elapsed > targetTime + 0.56) {
          missedOnCurrent = Math.min(3, missedOnCurrent + 1);
          targetTime += BEAT_PERIOD;
          floaters.spawn(t('慢', 'Slow'), RING_X, RING_Y - 46, PALETTE.inkSoft, 15);
        }

        if (step0Outro) {
          outroTimer += dt;
          if (outroTimer >= 1.25) {
            step = 1;
            updateStepUI();
          }
        }
      } else if (step === 1) {
        // Spring rattle physics on wooden box
        const springK = 140;
        const damp = 11;
        boxVel += (-springK * boxAngle - damp * boxVel) * dt;
        boxAngle = clamp(boxAngle + boxVel * dt, -0.35, 0.35);
        boxHop = Math.max(0, boxHop - dt * 3.5);
        if (boxBounceTimer > 0) boxBounceTimer = Math.max(0, boxBounceTimer - dt);

        if (stickOut) {
          stickAnim = clamp(stickAnim + dt * 0.95, 0, 1);
          if (stickAnim >= 1) {
            stickHoldTimer += dt;
            if (stickHoldTimer >= 1.15) {
              step = 2;
              unrollT = 0;
              ctx.sfx.fold(0.85, 0.45);
              updateStepUI();
            }
          }
        }
      } else if (step === 2) {
        if (!tying && unrollT < 1) {
          unrollT = clamp(unrollT + dt * 1.05, 0, 1);
        }
        if (tying) {
          tieAnim = clamp(tieAnim + dt * 0.85, 0, 1);
          if (tieAnim >= 1) {
            tiedToRope = true;
            ctx.sfx.success();
            particles.spawn(678, 306, {
              count: 18,
              colors: [PALETTE.sakura, PALETTE.gold, PALETTE.snow, PALETTE.coral],
              speed: 115,
              size: 5.5,
              life: 1.5,
              gravity: 55,
              shape: 'sakura'
            });
            finishGame();
          }
        }
      }
    },

    draw(g) {
      drawPaperBackground(g, MG_W, MG_H);
      g.drawImage(backdrop, 0, 0);

      drawShideAndBell(g, elapsed);
      drawRopeKnots(g, elapsed);

      if (step === 0) {
        drawPaperPilgrim(g, elapsed);
        drawStep0UI(g, elapsed);
      } else if (step === 1) {
        drawStep1Box(g, elapsed);
      } else {
        drawStep2Scroll(g, elapsed);
      }

      particles.draw(g);
      floaters.draw(g);
    },

    pointerDown(x, y) {
      if (finished) return;
      if (step === 0 && !step0Outro) {
        if (hitRect(btnBow, x, y)) {
          pressedBtn = 'bow';
          triggerRitualAction('bow');
        } else if (hitRect(btnClap, x, y)) {
          pressedBtn = 'clap';
          triggerRitualAction('clap');
        }
      } else if (step === 1) {
        isPointerDown = true;
        lastDragX = x;
        dragTickAccum = 0;
        if (!stickOut && x >= 270 && x <= 490 && y >= 110 && y <= 350 && boxBounceTimer <= 0) {
          boxBounceTimer = 0.16;
          addBoxShake(0.06, x < 380 ? -1 : 1, true);
        } else if (stickOut && stickAnim > 0.55) {
          step = 2;
          unrollT = 0;
          ctx.sfx.fold(0.85, 0.45);
          updateStepUI();
        }
      } else if (step === 2) {
        if (unrollT >= 0.85 && !tying && hitRect(btnTie, x, y)) {
          pressedBtn = 'tie';
          beginTieFortune();
        }
      }
    },

    pointerMove(x, y) {
      if (finished) return;
      if (step === 0) {
        hoverBtn = hitRect(btnBow, x, y) ? 'bow' : hitRect(btnClap, x, y) ? 'clap' : null;
      } else if (step === 1 && isPointerDown && !stickOut) {
        const dx = x - lastDragX;
        lastDragX = x;
        if (Math.abs(dx) > 1.5) {
          dragTickAccum += Math.abs(dx);
          const playTick = dragTickAccum >= 26;
          if (playTick) dragTickAccum = 0;
          addBoxShake(Math.min(0.038, Math.abs(dx) * 0.00085), Math.sign(dx), playTick);
        }
      } else if (step === 2) {
        hoverBtn = unrollT >= 0.85 && !tying && hitRect(btnTie, x, y) ? 'tie' : null;
      }
    },

    pointerUp() {
      isPointerDown = false;
      pressedBtn = null;
    },

    keyDown(code) {
      if (finished) return;
      if (step === 0 && !step0Outro) {
        if (code === 'ArrowDown' || code === 'KeyS') {
          pressedBtn = 'bow';
          triggerRitualAction('bow');
        } else if (code === 'Space' || code === 'Enter') {
          pressedBtn = 'clap';
          triggerRitualAction('clap');
        }
      } else if (step === 1) {
        if (!stickOut) {
          if (code === 'KeyA' || code === 'ArrowLeft') {
            const boost = lastKeySide === 1 ? 0.105 : 0.045;
            lastKeySide = -1;
            addBoxShake(boost, -1, true);
          } else if (code === 'KeyD' || code === 'ArrowRight') {
            const boost = lastKeySide === -1 ? 0.105 : 0.045;
            lastKeySide = 1;
            addBoxShake(boost, 1, true);
          }
        } else if (stickAnim > 0.55 && (code === 'Space' || code === 'Enter')) {
          step = 2;
          unrollT = 0;
          ctx.sfx.fold(0.85, 0.45);
          updateStepUI();
        }
      } else if (step === 2) {
        if (unrollT >= 0.85 && !tying && (code === 'Space' || code === 'Enter')) {
          pressedBtn = 'tie';
          beginTieFortune();
        }
      }
    },

    keyUp() {
      pressedBtn = null;
    },

    destroy() {}
  };
}
