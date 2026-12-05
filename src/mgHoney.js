// ============================================================================
// mgHoney.js — 「梯田引蜂 · 百花酿蜜」 / "Terrace Bee Garden"
// Top-down illustrated watercolor paper terrace flower garden mini-game.
// ============================================================================

import {
  MG_W, MG_H, PALETTE,
  clamp, lerp, dist, seededRandom,
  rgba, mixColor, drawPaperBackground, roundRect, drawCard, drawText,
  drawRing, createFloaters, createParticles
} from './mgKit.js';

const FLOWER_TYPES = [
  {
    id: 'lavender',
    color: '#9b8ad4',
    shade: '#7765b8',
    center: '#f6e7a8',
    zh: '紫花',
    shortZh: '紫',
    en: 'Lavender',
    shortEn: 'Lav'
  },
  {
    id: 'buttercup',
    color: '#f4c44e',
    shade: '#d49a24',
    center: '#a86518',
    zh: '金花',
    shortZh: '金',
    en: 'Buttercup',
    shortEn: 'Gold'
  },
  {
    id: 'coral',
    color: '#f08c7d',
    shade: '#cf6454',
    center: '#fae29c',
    zh: '樱瑚',
    shortZh: '瑚',
    en: 'Coral',
    shortEn: 'Coral'
  }
];

const TOTAL_TIME = 60;
const TOTAL_JARS = 3;
const HIVE_POS = { x: 92, y: 380, r: 58 };
const JAR_POS = { x: 194, y: 382 };
const NOTE_RISING = [4, 7, 9];

// Smooth contour curves separating the 5 terraced garden bands
function terraceEdgeY(bandIdx, x) {
  const nx = x / MG_W;
  switch (bandIdx) {
    case 0:
      return 140 - Math.sin(nx * 2.4 + 0.3) * 14 - nx * 28;
    case 1:
      return 218 - Math.sin(nx * 2.1 + 0.65) * 16 - nx * 34;
    case 2:
      return 298 - Math.sin(nx * 2.0 + 1.0) * 18 - nx * 38;
    case 3:
      return 380 - Math.sin(nx * 1.9 + 1.35) * 18 - nx * 36;
    default:
      return MG_H;
  }
}

// Create crisp 2x offscreen folded-paper blossom sprites once
function createBlossomSprite(typeIdx) {
  const size = 84;
  const cnv = document.createElement('canvas');
  cnv.width = size;
  cnv.height = size;
  const g = cnv.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  g.translate(cx, cy);

  if (typeIdx === 3) {
    // Decorative white paper daisy
    const petals = 8;
    g.shadowColor = 'rgba(40, 52, 47, 0.14)';
    g.shadowBlur = 4;
    g.shadowOffsetY = 2;
    for (let i = 0; i < petals; i++) {
      g.save();
      g.rotate((i / petals) * Math.PI * 2);
      g.beginPath();
      g.ellipse(0, -15, 5.2, 11, 0, 0, Math.PI * 2);
      g.fillStyle = i % 2 === 0 ? '#ffffff' : '#f5f1e6';
      g.fill();
      g.strokeStyle = 'rgba(130, 145, 136, 0.3)';
      g.lineWidth = 0.8;
      g.stroke();
      g.restore();
    }
    g.shadowColor = 'transparent';
    g.fillStyle = '#f4c44e';
    g.beginPath();
    g.arc(0, 0, 6.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 1.2;
    g.stroke();
    return cnv;
  }

  const info = FLOWER_TYPES[typeIdx];
  // Leaf base
  for (let i = 0; i < 2; i++) {
    g.save();
    g.rotate(i === 0 ? -0.6 : 2.3);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(18, -10, 28, 0);
    g.quadraticCurveTo(18, 10, 0, 0);
    g.fillStyle = i === 0 ? PALETTE.matcha : PALETTE.sageLight;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }

  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.18)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2.5;

  if (typeIdx === 0) {
    // Lavender: 6-pointed folded star-rosette
    const petals = 6;
    for (let i = 0; i < petals; i++) {
      g.save();
      g.rotate((i / petals) * Math.PI * 2);
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(8, -12, 4, -24);
      g.lineTo(0, -27);
      g.lineTo(-4, -24);
      g.quadraticCurveTo(-8, -12, 0, 0);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? info.color : mixColor(info.color, '#ffffff', 0.16);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 1.4;
      g.stroke();
      // Fold crease
      g.strokeStyle = rgba(info.shade, 0.45);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(0, -24);
      g.stroke();
      g.restore();
    }
  } else if (typeIdx === 1) {
    // Buttercup: 5 lush rounded overlapping origami cup petals
    const petals = 5;
    for (let i = 0; i < petals; i++) {
      g.save();
      g.rotate((i / petals) * Math.PI * 2);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(14, -6, 17, -23, 0, -25);
      g.bezierCurveTo(-17, -23, -14, -6, 0, 0);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? info.color : mixColor(info.color, '#fff5d1', 0.22);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 1.5;
      g.stroke();
      // Inner fold highlight
      g.strokeStyle = rgba(info.shade, 0.35);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, -5);
      g.lineTo(0, -20);
      g.stroke();
      g.restore();
    }
  } else {
    // Coral: 5 notched origami sakura-coral petals
    const petals = 5;
    for (let i = 0; i < petals; i++) {
      g.save();
      g.rotate((i / petals) * Math.PI * 2);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(13, -7, 15, -24, 3, -26);
      g.lineTo(0, -21);
      g.lineTo(-3, -26);
      g.bezierCurveTo(-15, -24, -13, -7, 0, 0);
      g.closePath();
      g.fillStyle = i % 2 === 0 ? info.color : mixColor(info.color, '#ffe4df', 0.2);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 1.5;
      g.stroke();
      g.strokeStyle = rgba(info.shade, 0.35);
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(0, -19);
      g.stroke();
      g.restore();
    }
  }
  g.restore();

  // Blossom center
  g.fillStyle = info.shade;
  g.beginPath();
  g.arc(0, 0, 7.2, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = info.center;
  g.beginPath();
  g.arc(0, 0, 4.6, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(Math.cos(a) * 5.8, Math.sin(a) * 5.8, 1.1, 0, Math.PI * 2);
    g.fill();
  }

  return cnv;
}

// Build static layered terrace field + wooden hive platform once
function createTerraceBackdrop() {
  const cnv = document.createElement('canvas');
  cnv.width = MG_W;
  cnv.height = MG_H;
  const g = cnv.getContext('2d');
  const rnd = seededRandom(42.19);

  const bandColors = [
    '#eef2dc', // Band 0: sunlit ridge
    '#e1ebd0', // Band 1: spring meadow
    '#d2e3c6', // Band 2: celadon terrace
    '#c4d9bd', // Band 3: tea sage
    '#b5cfb2'  // Band 4: lowest lawn
  ];

  // Draw bands from lowest (4) up to highest (0) so upper terraces cast crisp drop shadows onto lower ones
  for (let b = 4; b >= 0; b--) {
    g.save();
    g.beginPath();
    if (b === 4) {
      g.moveTo(0, 0);
      g.lineTo(MG_W, 0);
      g.lineTo(MG_W, MG_H);
      g.lineTo(0, MG_H);
    } else {
      g.moveTo(0, 0);
      g.lineTo(MG_W, 0);
      for (let x = MG_W; x >= 0; x -= 8) {
        g.lineTo(x, terraceEdgeY(b, x));
      }
    }
    g.closePath();

    if (b < 4) {
      g.shadowColor = 'rgba(40, 56, 46, 0.16)';
      g.shadowBlur = 12;
      g.shadowOffsetY = 5;
    }
    g.fillStyle = bandColors[b];
    g.fill();
    g.restore();

    // Soft watercolor wash mottled patches inside each terrace
    g.save();
    if (b < 4) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(MG_W, 0);
      for (let x = MG_W; x >= 0; x -= 8) {
        g.lineTo(x, terraceEdgeY(b, x));
      }
      g.closePath();
      g.clip();
    }
    for (let i = 0; i < 6; i++) {
      const px = rnd() * MG_W;
      const py = (b === 0 ? 45 : terraceEdgeY(b - 1, px) + 35);
      const rad = 55 + rnd() * 65;
      const grad = g.createRadialGradient(px, py, 0, px, py, rad);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 252, 232, 0.25)' : 'rgba(127, 179, 162, 0.14)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = grad;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    g.restore();

    // Crisp white paper-cut contour rim along southern edge of bands 0..3
    if (b < 4) {
      g.save();
      g.beginPath();
      for (let x = 0; x <= MG_W; x += 8) {
        const y = terraceEdgeY(b, x);
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      g.lineWidth = 2.6;
      g.stroke();

      g.strokeStyle = 'rgba(92, 118, 98, 0.2)';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
  }

  // Subtle decorative grass tufts & garden stepping stones
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 55; i++) {
    const gx = 30 + rnd() * (MG_W - 60);
    const gy = 85 + rnd() * (MG_H - 110);
    if (gx < 260 && gy > 290) continue;
    g.strokeStyle = 'rgba(96, 134, 98, 0.32)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(gx, gy);
    g.lineTo(gx - 3, gy - 6);
    g.moveTo(gx + 2, gy);
    g.lineTo(gx + 4, gy - 5);
    g.stroke();
  }

  // Flagstone path stones leading to hives
  const stones = [
    { x: 256, y: 392, rx: 16, ry: 10, rot: -0.2 },
    { x: 294, y: 382, rx: 13, ry: 9, rot: 0.15 },
    { x: 228, y: 422, rx: 14, ry: 8, rot: 0.1 }
  ];
  for (const st of stones) {
    g.save();
    g.translate(st.x, st.y);
    g.rotate(st.rot);
    g.fillStyle = '#e7dfd0';
    g.beginPath();
    g.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();
  }
  g.restore();

  // Warm cedar wooden garden deck for beehives & honey jar at bottom-left
  drawCard(g, 20, 298, 222, 144, {
    fill: '#efe3cd',
    stroke: 'rgba(140, 101, 68, 0.3)',
    radius: 18,
    shadow: 0.16,
    lift: 3,
    edge: 2.5
  });
  // Subtle wood plank seams
  g.save();
  g.strokeStyle = 'rgba(140, 101, 68, 0.15)';
  g.lineWidth = 1;
  for (let py = 322; py <= 426; py += 24) {
    g.beginPath();
    g.moveTo(28, py);
    g.lineTo(234, py);
    g.stroke();
  }
  g.restore();

  return cnv;
}

// Generate cleanly spaced flowers along the 5 curved terrace bands
function generateGardenLayout() {
  const rnd = seededRandom(108.7);
  const flowers = [];
  const daisies = [];

  // Pre-defined balanced contour coordinates ensuring every terrace has accessible blooms
  // and avoiding top-centre order card (x: 235..525, y < 96), top-right timer (x > 650, y < 96),
  // and bottom-left beehive deck (x < 252, y > 296).
  const candidateSpots = [
    // Band 0 (top ridge flanks)
    { band: 0, x: 76,  offset: -24 },
    { band: 0, x: 158, offset: -26 },
    { band: 0, x: 580, offset: -22 },
    // Band 1
    { band: 1, x: 64,  offset: -38 },
    { band: 1, x: 160, offset: -40 },
    { band: 1, x: 258, offset: -36 },
    { band: 1, x: 356, offset: -38 },
    { band: 1, x: 454, offset: -36 },
    { band: 1, x: 552, offset: -38 },
    { band: 1, x: 656, offset: -35 },
    // Band 2
    { band: 2, x: 90,  offset: -42 },
    { band: 2, x: 196, offset: -42 },
    { band: 2, x: 302, offset: -40 },
    { band: 2, x: 406, offset: -42 },
    { band: 2, x: 512, offset: -42 },
    { band: 2, x: 616, offset: -40 },
    { band: 2, x: 702, offset: -38 },
    // Band 3 (skip hive zone on left)
    { band: 3, x: 296, offset: -40 },
    { band: 3, x: 394, offset: -42 },
    { band: 3, x: 492, offset: -40 },
    { band: 3, x: 590, offset: -42 },
    { band: 3, x: 688, offset: -40 },
    // Band 4 (lower-right meadow)
    { band: 4, x: 318, offset: -30 },
    { band: 4, x: 416, offset: -32 },
    { band: 4, x: 518, offset: -30 },
    { band: 4, x: 618, offset: -32 },
    { band: 4, x: 704, offset: -30 }
  ];

  // Assign balanced 3-colour pattern across all 27 blossoms (9 of each colour!)
  const colorPool = [];
  for (let i = 0; i < candidateSpots.length; i++) {
    colorPool.push(i % 3);
  }
  // Deterministic shuffle with nice spatial spread
  for (let i = colorPool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = colorPool[i];
    colorPool[i] = colorPool[j];
    colorPool[j] = tmp;
  }

  for (let i = 0; i < candidateSpots.length; i++) {
    const spot = candidateSpots[i];
    const baseY = spot.band === 4
      ? 434
      : terraceEdgeY(spot.band, spot.x);
    const x = spot.x + (rnd() - 0.5) * 14;
    const y = clamp(baseY + spot.offset + (rnd() - 0.5) * 8, 76, 424);
    flowers.push({
      x,
      y,
      colorIdx: colorPool[i],
      band: spot.band,
      rot: (rnd() - 0.5) * 0.6,
      swayPhase: rnd() * Math.PI * 2,
      bob: 0,
      cooldown: 0,
      wrongCooldown: 0
    });
  }

  // Decorative white daisies tucked along the terrace rims
  for (let i = 0; i < 24; i++) {
    const band = Math.floor(rnd() * 4);
    const x = 40 + rnd() * 680;
    const y = terraceEdgeY(band, x) - 10 - rnd() * 14;
    if (x > 225 && x < 535 && y < 102) continue;
    if (x > 640 && y < 102) continue;
    if (x < 252 && y > 296) continue;
    let tooClose = false;
    for (const f of flowers) {
      if (dist(x, y, f.x, f.y) < 30) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      daisies.push({
        x,
        y,
        scale: 0.44 + rnd() * 0.18,
        rot: rnd() * Math.PI * 2,
        phase: rnd() * Math.PI * 2
      });
    }
  }

  return { flowers, daisies };
}

function buildOrders() {
  const rnd = seededRandom(Date.now() % 100000 + 7);
  const perms = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [1, 0, 2],
    [2, 1, 0]
  ];
  // Pick 3 distinct permutations so each order feels fresh and covers all 3 colours cleanly
  const idxA = Math.floor(rnd() * perms.length);
  const idxB = (idxA + 1 + Math.floor(rnd() * 2)) % perms.length;
  const idxC = (idxB + 2 + Math.floor(rnd() * 2)) % perms.length;
  return [
    perms[idxA].slice(),
    perms[idxB].slice(),
    perms[idxC].slice()
  ];
}

export function createHoneyGame(ctx) {
  const t = ctx.t || ((zh) => zh);
  const floaters = createFloaters();
  const particles = createParticles();

  // Cached offscreen artwork (created once)
  const terraceCanvas = createTerraceBackdrop();
  const sprites = [0, 1, 2, 3].map((i) => createBlossomSprite(i));

  const { flowers, daisies } = generateGardenLayout();
  const orders = buildOrders();

  // Game state
  let currentOrder = 0;
  let collected = [];
  let jars = 0;
  let elapsed = 0;
  let timeLeft = TOTAL_TIME;
  let finished = false;
  let completing = false;
  let completeTimer = 0;
  let finalTime = 0;

  // Pour & card animations
  let pourAnim = 0;
  let displayJarFill = 0;
  let cardFlip = 0;

  // Bee physics (critically damped chase + optional keyboard)
  const bee = {
    x: 235,
    y: 332,
    vx: 0,
    vy: 0,
    heading: -0.45,
    tilt: 0,
    wobble: 0,
    targetX: 235,
    targetY: 332,
    mode: 'pointer' // 'pointer' | 'keys'
  };

  // Trailing pollen beads attached softly behind the bee
  const trail = [
    { x: 235, y: 332 },
    { x: 235, y: 332 },
    { x: 235, y: 332 }
  ];

  // Keyboard & pointer state
  const keys = { up: false, down: false, left: false, right: false };
  let lastPointer = { x: 235, y: 332 };

  // Gentle breeze gusts
  const breeze = {
    active: false,
    timer: 6.5,
    duration: 3.0,
    age: 0,
    vx: 0,
    vy: 0,
    ribbons: Array.from({ length: 6 }, (_, i) => ({
      x: 0,
      y: 90 + i * 58,
      len: 75 + (i % 3) * 25,
      phase: i * 1.1
    }))
  };

  // Decorative paper butterflies
  const butterflies = [
    { cx: 210, cy: 175, rx: 48, ry: 26, speed: 0.72, phase: 0.2, color: PALETTE.sakura, x: 210, y: 175, heading: 0 },
    { cx: 540, cy: 165, rx: 56, ry: 30, speed: 0.64, phase: 2.1, color: PALETTE.sky, x: 540, y: 165, heading: 0 },
    { cx: 460, cy: 315, rx: 52, ry: 28, speed: 0.78, phase: 4.0, color: PALETTE.apricot, x: 460, y: 315, heading: 0 },
    { cx: 640, cy: 260, rx: 44, ry: 24, speed: 0.68, phase: 5.2, color: PALETTE.snow, x: 640, y: 260, heading: 0 }
  ];

  function updateStepHeader() {
    const stepLabelsZh = ['第一份花蜜', '第二份花蜜', '第三份花蜜'];
    const stepLabelsEn = ['First Nectar', 'Second Nectar', 'Third Nectar'];
    const idx = clamp(currentOrder, 0, TOTAL_JARS - 1);
    ctx.setStep(idx, TOTAL_JARS, stepLabelsZh[idx], stepLabelsEn[idx]);
  }

  function updateHintText() {
    if (collected.length >= 3) {
      ctx.setHint(
        '花粉已齐，飞回左下角白色蜂箱酿成花蜜！',
        'Pollen complete! Fly back to the white beehives bottom-left.'
      );
    } else {
      const nextIdx = orders[currentOrder][collected.length];
      const nextFlower = FLOWER_TYPES[nextIdx];
      ctx.setHint(
        `移动鼠标或方向键引蜂采撷【${nextFlower.zh}】花蕊（${collected.length + 1}/3）`,
        `Steer with pointer or WASD/Arrows to collect ${nextFlower.en} (${collected.length + 1}/3).`
      );
    }
  }

  updateStepHeader();
  updateHintText();

  function finishGame() {
    if (finished) return;
    finished = true;
    const tUsed = clamp(finalTime || elapsed, 0, TOTAL_TIME);
    const stars = jars >= 3 ? (tUsed < 35 ? 3 : 2) : 1;

    let titleZh = '初酿花露';
    let titleEn = 'First Drop of Honey';
    let summaryZh = '采得数缕芳华入巢，山坡花影依旧静好。';
    let summaryEn = 'A gentle drop of blossom nectar tucked warmly inside the white hives.';

    if (jars >= 3) {
      titleZh = '蜜满三罐';
      titleEn = 'Three Jars of Honey';
      if (stars === 3) {
        summaryZh = '身姿轻灵穿梭梯田，转瞬便酿得三罐流金花蜜。';
        summaryEn = 'Graceful wings darted across every terrace, filling three golden jars in record time.';
      } else {
        summaryZh = '循着花信逐色采撷，三罐醇香百花蜜圆满入仓。';
        summaryEn = 'Following every blossom scent in turn, three brimming jars of honey are sealed.';
      }
    } else if (jars === 2) {
      titleZh = '双罐琼浆';
      titleEn = 'Two Jars of Honey';
      summaryZh = '两罐清甜新蜜已酿成，余香犹在春风花垄间流连。';
      summaryEn = 'Two sunlit jars of honey gathered before twilight softened the garden.';
    }

    ctx.finish({
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        jars,
        time: Math.round(tUsed * 10) / 10
      }
    });
  }

  function triggerBreeze(time) {
    breeze.active = true;
    breeze.age = 0;
    breeze.duration = 2.8;
    const dir = Math.sin(time * 1.7) > 0 ? 1 : -1;
    breeze.vx = dir * 38;
    breeze.vy = 11 * Math.cos(time * 0.9);
    for (let i = 0; i < breeze.ribbons.length; i++) {
      breeze.ribbons[i].x = dir > 0 ? -90 - i * 45 : MG_W + 90 + i * 45;
      breeze.ribbons[i].y = 85 + i * 56;
    }
    ctx.sfx.whisk(0.28);
  }

  function drawBeehivesAndJar(g, time) {
    // Ground homing indicator ring when bee has 3 pollen dots
    if (collected.length >= 3 && !completing && !finished) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 5.2);
      g.save();
      g.beginPath();
      g.arc(HIVE_POS.x, HIVE_POS.y, 50 + pulse * 6, 0, Math.PI * 2);
      g.strokeStyle = rgba(PALETTE.coral, 0.35 + pulse * 0.35);
      g.lineWidth = 2.2;
      g.setLineDash([6, 5]);
      g.lineDashOffset = -time * 18;
      g.stroke();
      g.restore();
    }

    // Draw two white wooden beehives
    const hives = [
      { x: 64, y: 378, scale: 1.0 },
      { x: 118, y: 394, scale: 0.86 }
    ];
    for (let i = 0; i < hives.length; i++) {
      const h = hives[i];
      const hw = 42 * h.scale;
      const hh = 46 * h.scale;
      const hx = h.x - hw / 2;
      const hy = h.y - hh / 2;

      // Shadow
      g.save();
      g.fillStyle = 'rgba(40, 52, 47, 0.15)';
      g.beginPath();
      g.ellipse(h.x, h.y + hh * 0.52, hw * 0.55, 7 * h.scale, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // White slatted hive body
      drawCard(g, hx, hy + 8 * h.scale, hw, hh - 6 * h.scale, {
        fill: '#fdfaf2',
        stroke: 'rgba(130, 125, 114, 0.35)',
        radius: 5,
        shadow: 0.12,
        lift: 2,
        edge: 1.5
      });

      // Horizontal wooden box slats & entrance
      g.save();
      g.strokeStyle = 'rgba(165, 155, 140, 0.36)';
      g.lineWidth = 1;
      for (let s = 1; s <= 2; s++) {
        const sy = hy + (8 + s * 11.5) * h.scale;
        g.beginPath();
        g.moveTo(hx + 3, sy);
        g.lineTo(hx + hw - 3, sy);
        g.stroke();
      }
      // Dark arched hive entrance
      g.fillStyle = '#3b332d';
      roundRect(g, h.x - 8 * h.scale, hy + hh - 10 * h.scale, 16 * h.scale, 9 * h.scale, 4 * h.scale);
      g.fill();
      // Landing board
      g.fillStyle = '#d7c3a1';
      roundRect(g, h.x - 12 * h.scale, hy + hh - 2 * h.scale, 24 * h.scale, 4 * h.scale, 2);
      g.fill();
      g.restore();

      // Pitched paper-cut roof
      g.save();
      g.shadowColor = 'rgba(40, 52, 47, 0.16)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 2;
      g.beginPath();
      g.moveTo(hx - 6 * h.scale, hy + 11 * h.scale);
      g.lineTo(h.x, hy - 5 * h.scale);
      g.lineTo(hx + hw + 6 * h.scale, hy + 11 * h.scale);
      g.closePath();
      g.fillStyle = i === 0 ? PALETTE.sageLight : '#92bfb0';
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }

    // Honey Jar Meter next to the hives
    const jx = JAR_POS.x;
    const jy = JAR_POS.y;
    const jw = 50;
    const jh = 68;
    const left = jx - jw / 2;
    const top = jy - jh / 2 + 4;

    // Jar shadow
    g.save();
    g.fillStyle = 'rgba(40, 52, 47, 0.14)';
    g.beginPath();
    g.ellipse(jx, jy + 39, 25, 6, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Outer glass jar shape
    g.save();
    roundRect(g, left, top, jw, jh, 14);
    g.fillStyle = 'rgba(255, 255, 255, 0.74)';
    g.fill();
    g.strokeStyle = 'rgba(130, 146, 138, 0.42)';
    g.lineWidth = 1.6;
    g.stroke();

    // Clip interior for gooey amber honey fill
    g.save();
    roundRect(g, left + 3, top + 4, jw - 6, jh - 7, 11);
    g.clip();

    if (displayJarFill > 0.004) {
      const fillH = (jh - 10) * clamp(displayJarFill, 0, 1);
      const surfaceY = top + jh - 3 - fillH;
      const slosh = pourAnim > 0 ? Math.sin(time * 16) * 3.5 * pourAnim : Math.sin(time * 2.5) * 0.8;

      g.beginPath();
      g.moveTo(left, top + jh);
      g.lineTo(left, surfaceY + slosh);
      g.quadraticCurveTo(jx, surfaceY - slosh * 1.4, left + jw, surfaceY + slosh * 0.7);
      g.lineTo(left + jw, top + jh);
      g.closePath();

      const grad = g.createLinearGradient(jx, surfaceY, jx, top + jh);
      grad.addColorStop(0, '#ffd463');
      grad.addColorStop(0.35, '#f2a832');
      grad.addColorStop(1, '#d37e19');
      g.fillStyle = grad;
      g.fill();

      // Glossy honey top meniscus
      g.strokeStyle = 'rgba(255, 248, 210, 0.88)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(left + 5, surfaceY + slosh * 0.8);
      g.quadraticCurveTo(jx, surfaceY - slosh * 1.2, left + jw - 5, surfaceY + slosh * 0.6);
      g.stroke();
    }
    g.restore();

    // Etched 1/3 and 2/3 jar gauge lines
    g.strokeStyle = 'rgba(110, 92, 66, 0.35)';
    g.lineWidth = 1;
    for (let k = 1; k <= 2; k++) {
      const ly = top + jh - 3 - ((jh - 10) * k) / 3;
      g.beginPath();
      g.moveTo(left + 7, ly);
      g.lineTo(left + 15, ly);
      g.moveTo(left + jw - 15, ly);
      g.lineTo(left + jw - 7, ly);
      g.stroke();
    }

    // Frosted glass highlight stripe
    g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(left + 8, top + 14);
    g.lineTo(left + 8, top + jh - 14);
    g.stroke();

    // Jar neck & wooden/cork rim
    roundRect(g, jx - 17, top - 6, 34, 9, 4);
    g.fillStyle = '#fcfaf4';
    g.fill();
    g.strokeStyle = 'rgba(130, 146, 138, 0.42)';
    g.lineWidth = 1.2;
    g.stroke();

    // Cork lid pops open slightly during gooey pour
    const lidLift = pourAnim > 0 ? Math.sin(clamp(pourAnim) * Math.PI) * 9 : 0;
    const lidTilt = pourAnim > 0 ? Math.sin(clamp(pourAnim) * Math.PI) * 0.22 : 0;
    g.save();
    g.translate(jx, top - 10 - lidLift);
    g.rotate(lidTilt);
    roundRect(g, -13, -5, 26, 10, 3);
    g.fillStyle = '#cfa06a';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();

    // Gooey amber pour stream from hives into the jar
    if (pourAnim > 0.01) {
      const p = 1 - pourAnim; // 0 -> 1
      const streamAlpha = Math.sin(clamp(p) * Math.PI);
      const startX = 128;
      const startY = 362;
      const endX = jx;
      const endY = top + jh - 3 - (jh - 10) * clamp(displayJarFill, 0, 1);

      g.save();
      g.globalAlpha = clamp(streamAlpha * 1.35, 0, 1);
      g.lineCap = 'round';
      g.strokeStyle = '#e79221';
      g.lineWidth = 8.5 - p * 2.5;
      g.beginPath();
      g.moveTo(startX, startY);
      g.quadraticCurveTo(jx - 16, top - 28, endX, endY);
      g.stroke();

      g.strokeStyle = '#ffd96e';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(startX + 1, startY - 1);
      g.quadraticCurveTo(jx - 16, top - 28, endX, endY - 4);
      g.stroke();
      g.restore();
    }

    // 3 tiny honey-jar pips underneath
    for (let i = 0; i < TOTAL_JARS; i++) {
      const px = jx - 20 + i * 20;
      const py = jy + 48;
      g.beginPath();
      g.arc(px, py, 6, 0, Math.PI * 2);
      g.fillStyle = i < jars ? '#f4b43a' : '#e6dfd0';
      g.fill();
      g.strokeStyle = i < jars ? '#ffffff' : 'rgba(130, 120, 104, 0.35)';
      g.lineWidth = 1.5;
      g.stroke();
    }

    drawText(g, t(`${jars}/3 罐`, `${jars}/3 Jars`), jx, 314, {
      size: 11.5,
      weight: 600,
      color: PALETTE.inkSoft,
      align: 'center'
    });
    g.restore();
  }

  function drawOrderCard(g, time) {
    const cardW = 294;
    const cardH = 80;
    const cardX = (MG_W - cardW) / 2;
    const cardY = 10;

    const flipSquash = cardFlip > 0 ? 1 - Math.sin(cardFlip * Math.PI) * 0.25 : 1;
    g.save();
    g.translate(MG_W / 2, cardY + cardH / 2);
    g.scale(1, flipSquash);
    g.translate(-MG_W / 2, -(cardY + cardH / 2));

    drawCard(g, cardX, cardY, cardW, cardH, {
      fill: '#fffdf7',
      stroke: 'rgba(128, 114, 92, 0.28)',
      radius: 14,
      shadow: 0.16,
      lift: 3,
      edge: 2
    });

    // Small coral tape tab at top center
    roundRect(g, MG_W / 2 - 22, cardY - 4, 44, 8, 3);
    g.fillStyle = rgba(PALETTE.coral, 0.85);
    g.fill();

    drawText(
      g,
      t(`蜜单 · 第 ${currentOrder + 1} / 3 罐`, `Order ${currentOrder + 1} of 3`),
      cardX + 16,
      cardY + 16,
      { size: 11, weight: 600, color: PALETTE.inkSoft, serif: true }
    );

    const seq = orders[currentOrder];
    const allDone = collected.length >= 3;

    if (allDone) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      drawText(
        g,
        t('采齐三色 · 速归蜂箱 ↙', 'Pollen Full · Return to Hive ↙'),
        MG_W / 2,
        cardY + 48,
        {
          size: 15,
          weight: 700,
          color: mixColor(PALETTE.coral, PALETTE.vermilion, pulse),
          align: 'center',
          baseline: 'middle',
          serif: true
        }
      );
    } else {
      const startX = cardX + 63;
      const gap = 84;
      const cy = cardY + 39;

      for (let i = 0; i < 3; i++) {
        const sx = startX + i * gap;
        const type = FLOWER_TYPES[seq[i]];
        const isDone = i < collected.length;
        const isNext = i === collected.length;

        if (i < 2) {
          g.strokeStyle = 'rgba(130, 120, 108, 0.4)';
          g.lineWidth = 1.4;
          g.beginPath();
          g.moveTo(sx + 22, cy);
          g.lineTo(sx + gap - 22, cy);
          g.lineTo(sx + gap - 27, cy - 3);
          g.moveTo(sx + gap - 22, cy);
          g.lineTo(sx + gap - 27, cy + 3);
          g.stroke();
        }

        if (isNext) {
          const pulse = 1 + 0.08 * Math.sin(time * 5.5);
          g.save();
          g.beginPath();
          g.arc(sx, cy, 16.5 * pulse, 0, Math.PI * 2);
          g.strokeStyle = PALETTE.coral;
          g.lineWidth = 2;
          g.stroke();
          g.restore();
        }

        const spSize = isNext ? 28 : 24;
        g.save();
        if (isDone) g.globalAlpha = 0.45;
        g.drawImage(sprites[seq[i]], sx - spSize / 2, cy - spSize / 2, spSize, spSize);
        g.restore();

        if (isDone) {
          g.save();
          g.fillStyle = PALETTE.sage;
          g.beginPath();
          g.arc(sx + 9, cy + 8, 6.5, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(sx + 6, cy + 8);
          g.lineTo(sx + 8.5, cy + 10.5);
          g.lineTo(sx + 12.5, cy + 5.5);
          g.stroke();
          g.restore();
        } else {
          drawText(g, t(type.shortZh, type.shortEn), sx, cy + 26, {
            size: 10.5,
            weight: isNext ? 700 : 500,
            color: isNext ? PALETTE.ink : PALETTE.inkSoft,
            align: 'center',
            baseline: 'middle'
          });
        }
      }
    }
    g.restore();
  }

  function drawTimerRing(g) {
    const cx = 710;
    const cy = 48;
    g.save();
    g.shadowColor = 'rgba(40, 52, 47, 0.14)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.fillStyle = '#fffdf7';
    g.beginPath();
    g.arc(cx, cy, 31, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const ratio = clamp(timeLeft / TOTAL_TIME, 0, 1);
    const ringCol = timeLeft <= 12 ? PALETTE.vermilion : timeLeft <= 25 ? PALETTE.goldDeep : PALETTE.sage;
    drawRing(g, cx, cy, 24, ratio, ringCol, 4.5, 'rgba(110, 132, 122, 0.15)');

    drawText(g, `${Math.ceil(timeLeft)}`, cx, cy + 1, {
      size: 16,
      weight: 700,
      color: timeLeft <= 12 ? PALETTE.vermilion : PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      serif: true
    });
  }

  function drawOrigamiBee(g, time) {
    const flap = Math.sin(time * 34);
    const hoverY = Math.sin(time * 5.2) * 2.2;
    const wobbleAng = bee.wobble > 0 ? Math.sin(time * 42) * bee.wobble * 0.45 : 0;

    // Ground drop shadow under bee
    g.save();
    g.fillStyle = 'rgba(40, 52, 47, 0.17)';
    g.beginPath();
    g.ellipse(bee.x + 2, bee.y + 15, 13, 6.5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Trailing pollen dots collected so far
    for (let i = 0; i < collected.length; i++) {
      const tp = trail[i];
      const col = FLOWER_TYPES[collected[i]].color;
      g.save();
      g.fillStyle = col;
      g.beginPath();
      g.arc(tp.x, tp.y, 5.2, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      g.lineWidth = 1.4;
      g.stroke();
      g.restore();
    }

    // Bee body (facing bee.heading)
    g.save();
    g.translate(bee.x, bee.y + hoverY);
    g.rotate(bee.heading + wobbleAng);
    const bankScaleY = 1 - Math.min(0.22, Math.abs(bee.tilt) * 0.25);
    g.scale(1, bankScaleY);

    // Tiny stinger tail
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-20, 0);
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.stroke();

    // Origami faceted abdomen & thorax (striped gold & ink)
    g.beginPath();
    g.moveTo(-15, 0);
    g.lineTo(-8, -7.5);
    g.lineTo(4, -7);
    g.lineTo(12, 0);
    g.lineTo(4, 7);
    g.lineTo(-8, 7.5);
    g.closePath();
    g.fillStyle = '#f4c44e';
    g.fill();

    // Ink stripes clipped inside body
    g.save();
    g.clip();
    g.fillStyle = '#2d2926';
    g.fillRect(-10, -9, 4.2, 18);
    g.fillRect(-2, -9, 4.2, 18);
    // Crisp top paper fold facet highlight
    g.fillStyle = 'rgba(255, 252, 232, 0.35)';
    g.beginPath();
    g.moveTo(-15, 0);
    g.lineTo(-8, -7.5);
    g.lineTo(12, 0);
    g.closePath();
    g.fill();
    g.restore();

    // Crisp white paper-cut edge on body
    g.beginPath();
    g.moveTo(-15, 0);
    g.lineTo(-8, -7.5);
    g.lineTo(4, -7);
    g.lineTo(12, 0);
    g.lineTo(4, 7);
    g.lineTo(-8, 7.5);
    g.closePath();
    g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    g.lineWidth = 1.3;
    g.stroke();

    // Origami head
    g.beginPath();
    g.arc(11.5, 0, 5.2, 0, Math.PI * 2);
    g.fillStyle = '#2d2926';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1;
    g.stroke();

    // Tiny folded antennae
    g.strokeStyle = '#2d2926';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(15, -2);
    g.lineTo(20, -6);
    g.moveTo(15, 2);
    g.lineTo(20, 6);
    g.stroke();

    // Translucent folded washi paper wings (upper & lower)
    const wingSpread = 12 + flap * 4.5;
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side);
      g.beginPath();
      g.moveTo(2, -3);
      g.lineTo(-4, -wingSpread - 4);
      g.lineTo(-13, -wingSpread + 1);
      g.lineTo(-4, -3);
      g.closePath();
      g.fillStyle = 'rgba(255, 255, 255, 0.8)';
      g.fill();
      g.strokeStyle = 'rgba(130, 148, 140, 0.45)';
      g.lineWidth = 0.9;
      g.stroke();
      // Wing vein fold
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.beginPath();
      g.moveTo(0, -3.5);
      g.lineTo(-7, -wingSpread + 1);
      g.stroke();
      g.restore();
    }

    g.restore();
  }

  function drawButterflies(g, time) {
    for (const bf of butterflies) {
      const flap = 0.35 + 0.65 * Math.abs(Math.sin(time * 9.5 + bf.phase));
      g.save();
      g.translate(bf.x, bf.y);
      g.rotate(bf.heading);
      g.fillStyle = 'rgba(40, 52, 47, 0.1)';
      g.beginPath();
      g.ellipse(0, 10, 5 * flap, 3, 0, 0, Math.PI * 2);
      g.fill();

      for (const side of [-1, 1]) {
        g.save();
        g.scale(1, side * flap);
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(6, -9, 10, -11, 2, -13);
        g.bezierCurveTo(-5, -13, -8, -6, 0, 0);
        g.fillStyle = bf.color;
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.lineWidth = 1;
        g.stroke();
        g.restore();
      }
      g.strokeStyle = PALETTE.inkSoft;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(5, 0);
      g.stroke();
      g.restore();
    }
  }

  function drawBreezeRibbons(g) {
    if (!breeze.active) return;
    const progress = breeze.age / breeze.duration;
    const alpha = Math.sin(clamp(progress) * Math.PI) * 0.55;
    if (alpha <= 0.01) return;

    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.lineCap = 'round';
    for (const r of breeze.ribbons) {
      const yOff = Math.sin(r.phase + breeze.age * 4) * 8;
      g.beginPath();
      g.moveTo(r.x, r.y + yOff);
      g.bezierCurveTo(
        r.x + r.len * 0.35, r.y + yOff - 10,
        r.x + r.len * 0.65, r.y + yOff + 10,
        r.x + r.len, r.y + yOff
      );
      g.stroke();
    }
    g.restore();
  }

  return {
    update(dt, time) {
      floaters.update(dt);
      particles.update(dt);

      // Update butterflies even after finish for a lively backdrop
      for (const bf of butterflies) {
        const ang = time * bf.speed + bf.phase;
        const nx = bf.cx + Math.cos(ang) * bf.rx;
        const ny = bf.cy + Math.sin(ang * 2) * bf.ry * 0.5;
        bf.heading = Math.atan2(ny - bf.y, nx - bf.x);
        bf.x = nx;
        bf.y = ny;
      }

      // Smoothly animate honey jar pour & level
      if (pourAnim > 0) {
        pourAnim = Math.max(0, pourAnim - dt / 0.95);
      }
      displayJarFill = lerp(displayJarFill, jars / TOTAL_JARS, clamp(dt * 5.2, 0, 1));
      if (cardFlip > 0) {
        cardFlip = Math.max(0, cardFlip - dt * 2.8);
      }

      if (finished) return;

      if (completing) {
        completeTimer += dt;
        // Gentle celebratory hover near the hives
        bee.x = lerp(bee.x, 128, clamp(dt * 3, 0, 1));
        bee.y = lerp(bee.y, 336, clamp(dt * 3, 0, 1));
        if (completeTimer >= 1.05) {
          finishGame();
        }
        return;
      }

      // Countdown clock
      elapsed += dt;
      timeLeft = Math.max(0, TOTAL_TIME - elapsed);
      if (timeLeft <= 0) {
        finalTime = TOTAL_TIME;
        finishGame();
        return;
      }

      // Occasional gentle breeze gusts
      if (!breeze.active) {
        breeze.timer -= dt;
        if (breeze.timer <= 0) {
          triggerBreeze(time);
          breeze.timer = 9.0 + (elapsed % 3.5);
        }
      } else {
        breeze.age += dt;
        const p = breeze.age / breeze.duration;
        for (const r of breeze.ribbons) {
          r.x += breeze.vx * 6.8 * dt;
          r.y += breeze.vy * 3.0 * dt;
        }
        if (Math.random() < dt * 4) {
          particles.spawn(
            breeze.vx > 0 ? 15 : MG_W - 15,
            90 + Math.random() * 280,
            { count: 1, colors: [PALETTE.snow, PALETTE.sakura], speed: 85, angle: breeze.vx > 0 ? 0.1 : Math.PI - 0.1, spread: 0.4, gravity: 18, size: 4.5, life: 1.6, shape: 'petal' }
          );
        }
        if (p >= 1) breeze.active = false;
      }

      // Bee steering (WASD/Arrows or smooth critically damped pointer chase)
      const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        bee.mode = 'keys';
        const mag = Math.hypot(kx, ky);
        const targetVx = (kx / mag) * 315;
        const targetVy = (ky / mag) * 315;
        bee.vx = lerp(bee.vx, targetVx, clamp(dt * 9.5, 0, 1));
        bee.vy = lerp(bee.vy, targetVy, clamp(dt * 9.5, 0, 1));
        bee.targetX = bee.x;
        bee.targetY = bee.y;
      } else if (bee.mode === 'keys') {
        bee.vx = lerp(bee.vx, 0, clamp(dt * 10, 0, 1));
        bee.vy = lerp(bee.vy, 0, clamp(dt * 10, 0, 1));
      } else {
        // Critically damped spring chase toward pointer target
        const omega = 8.2;
        const dx = bee.targetX - bee.x;
        const dy = bee.targetY - bee.y;
        const ax = omega * omega * dx - 2 * omega * bee.vx;
        const ay = omega * omega * dy - 2 * omega * bee.vy;
        bee.vx += ax * dt;
        bee.vy += ay * dt;
        const spd = Math.hypot(bee.vx, bee.vy);
        if (spd > 360) {
          bee.vx = (bee.vx / spd) * 360;
          bee.vy = (bee.vy / spd) * 360;
        }
      }

      // Gentle breeze drift
      if (breeze.active) {
        const gustStrength = Math.sin(clamp(breeze.age / breeze.duration) * Math.PI);
        bee.x += breeze.vx * gustStrength * dt;
        bee.y += breeze.vy * gustStrength * dt;
      }

      bee.x = clamp(bee.x + bee.vx * dt, 28, MG_W - 28);
      bee.y = clamp(bee.y + bee.vy * dt, 68, MG_H - 24);

      // Heading & banking tilt
      const speed = Math.hypot(bee.vx, bee.vy);
      if (speed > 18) {
        const targetHeading = Math.atan2(bee.vy, bee.vx);
        let diff = targetHeading - bee.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        bee.heading += diff * clamp(dt * 12, 0, 1);
        bee.tilt = lerp(bee.tilt, clamp(diff * 1.4, -0.8, 0.8), clamp(dt * 10, 0, 1));
      } else {
        bee.tilt = lerp(bee.tilt, 0, clamp(dt * 8, 0, 1));
      }

      if (bee.wobble > 0) bee.wobble = Math.max(0, bee.wobble - dt * 1.6);

      // Update spring-linked pollen trail
      let prevX = bee.x - Math.cos(bee.heading) * 16;
      let prevY = bee.y - Math.sin(bee.heading) * 16;
      for (let i = 0; i < trail.length; i++) {
        const tp = trail[i];
        tp.x = lerp(tp.x, prevX, clamp(dt * 15, 0, 1));
        tp.y = lerp(tp.y, prevY, clamp(dt * 15, 0, 1));
        const d = dist(tp.x, tp.y, prevX, prevY);
        if (d > 11) {
          const r = 11 / d;
          tp.x = prevX + (tp.x - prevX) * r;
          tp.y = prevY + (tp.y - prevY) * r;
        }
        prevX = tp.x;
        prevY = tp.y;
      }

      // Check blossom interactions
      const needIdx = collected.length < 3 ? orders[currentOrder][collected.length] : -1;
      for (const fl of flowers) {
        if (fl.cooldown > 0) fl.cooldown = Math.max(0, fl.cooldown - dt);
        if (fl.wrongCooldown > 0) fl.wrongCooldown = Math.max(0, fl.wrongCooldown - dt);
        if (fl.bob > 0) fl.bob = Math.max(0, fl.bob - dt * 2.4);
        else if (fl.bob < 0) fl.bob = Math.min(0, fl.bob + dt * 2.4);

        if (dist(bee.x, bee.y, fl.x, fl.y) < 30) {
          if (needIdx >= 0 && fl.cooldown <= 0) {
            if (fl.colorIdx === needIdx) {
              // Correct next colour collected!
              fl.cooldown = 1.65;
              fl.bob = 1.0;
              collected.push(fl.colorIdx);
              const fType = FLOWER_TYPES[fl.colorIdx];
              ctx.sfx.note(NOTE_RISING[collected.length - 1], 0.42, 0.28);
              particles.spawn(fl.x, fl.y, {
                count: 10,
                colors: [fType.color, PALETTE.snow, PALETTE.gold],
                speed: 90,
                size: 5,
                life: 0.9,
                gravity: 40,
                shape: 'dot'
              });
              floaters.spawn(t(fType.zh, fType.en), fl.x, fl.y - 16, fType.shade, 16);
              updateHintText();
            } else if (fl.wrongCooldown <= 0) {
              // Wrong colour: gentle wobble + soft cue, no harsh penalty
              fl.wrongCooldown = 0.95;
              fl.bob = -0.65;
              bee.wobble = 0.55;
              ctx.sfx.miss();
              const reqType = FLOWER_TYPES[needIdx];
              floaters.spawn(
                t(`先采${reqType.shortZh}`, `Seek ${reqType.shortEn}`),
                fl.x,
                fl.y - 16,
                PALETTE.inkSoft,
                14
              );
            }
          } else if (needIdx < 0 && fl.wrongCooldown <= 0) {
            fl.wrongCooldown = 0.7;
            fl.bob = 0.3;
          }
        }
      }

      // Check hive deposit
      if (collected.length >= 3 && dist(bee.x, bee.y, HIVE_POS.x, HIVE_POS.y) < HIVE_POS.r) {
        jars += 1;
        pourAnim = 1.0;
        collected.length = 0;
        ctx.sfx.success();

        particles.spawn(JAR_POS.x, JAR_POS.y - 18, {
          count: 18,
          colors: ['#f4c44e', '#f2a97c', '#fff7d6', PALETTE.coral],
          speed: 130,
          size: 6,
          life: 1.25,
          gravity: 85,
          shape: 'petal'
        });
        floaters.spawn(
          t(`蜜满第 ${jars} 罐`, `Jar ${jars} Filled!`),
          JAR_POS.x,
          JAR_POS.y - 54,
          PALETTE.vermilion,
          18
        );

        if (jars >= TOTAL_JARS) {
          completing = true;
          completeTimer = 0;
          finalTime = elapsed;
          ctx.setHint('三罐花蜜已满！静待芳醇落定……', 'Three honey jars complete!');
        } else {
          currentOrder = jars;
          cardFlip = 1.0;
          updateStepHeader();
          updateHintText();
        }
      }
    },

    draw(g) {
      const time = elapsed + completeTimer;
      drawPaperBackground(g, MG_W, MG_H);
      g.drawImage(terraceCanvas, 0, 0);

      // Decorative white daisies swaying softly
      for (const d of daisies) {
        const sway = Math.sin(time * 2.2 + d.phase + (breeze.active ? time * 3 : 0)) * 0.08;
        const s = 42 * d.scale;
        g.save();
        g.translate(d.x, d.y);
        g.rotate(d.rot + sway);
        g.drawImage(sprites[3], -s / 2, -s / 2, s, s);
        g.restore();
      }

      // Interactive folded paper blossoms
      const needIdx = (!completing && !finished && collected.length < 3)
        ? orders[currentOrder][collected.length]
        : -1;

      for (const fl of flowers) {
        const sway = Math.sin(time * 2.0 + fl.swayPhase) * (breeze.active ? 0.14 : 0.05);
        const bobScale = 1 + fl.bob * 0.18;
        const isTarget = fl.colorIdx === needIdx && fl.cooldown <= 0;
        const pulse = isTarget ? 1 + 0.08 * Math.sin(time * 5.5 + fl.swayPhase) : 1;
        const drawSize = 40 * bobScale * pulse;

        // Subtle inviting dotted ring around next-needed colour blossoms
        if (isTarget) {
          g.save();
          g.beginPath();
          g.arc(fl.x, fl.y, 21 + Math.sin(time * 5 + fl.swayPhase) * 2, 0, Math.PI * 2);
          g.strokeStyle = rgba(FLOWER_TYPES[fl.colorIdx].color, 0.45);
          g.lineWidth = 1.6;
          g.setLineDash([4, 4]);
          g.stroke();
          g.restore();
        }

        g.save();
        g.translate(fl.x, fl.y);
        g.rotate(fl.rot + sway + (fl.bob < 0 ? Math.sin(time * 35) * 0.2 : 0));
        if (fl.cooldown > 0) g.globalAlpha = 0.42;
        g.drawImage(sprites[fl.colorIdx], -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        g.restore();
      }

      drawBeehivesAndJar(g, time);
      drawButterflies(g, time);
      drawOrigamiBee(g, time);
      drawBreezeRibbons(g);

      particles.draw(g);
      floaters.draw(g);

      drawOrderCard(g, time);
      drawTimerRing(g);
    },

    pointerDown(x, y) {
      if (finished || completing) return;
      bee.mode = 'pointer';
      bee.targetX = x;
      bee.targetY = y;
      lastPointer = { x, y };
    },

    pointerMove(x, y) {
      if (finished || completing) return;
      if (dist(x, y, lastPointer.x, lastPointer.y) > 4) {
        bee.mode = 'pointer';
        bee.targetX = x;
        bee.targetY = y;
        lastPointer = { x, y };
      }
    },

    pointerUp() {},

    keyDown(code) {
      if (finished || completing) return;
      if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
      else if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
      else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
      else if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    },

    keyUp(code) {
      if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
      else if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
      else if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
      else if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    },

    destroy() {}
  };
}
