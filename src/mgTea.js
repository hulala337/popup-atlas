// ============================================================================
// mgTea.js — 「春山点茶 · 四季更迭」 / "Tea of Seasons"
// Flagship mini-game for the 「樱花曲水茶亭」(Sakura Brook Tea Pavilion) alcove.
// Aesthetic: watercolor washi paper, crisp paper-cut edges, soft drop shadows.
// ============================================================================

import {
  MG_W,
  MG_H,
  PALETTE,
  clamp,
  lerp,
  invLerp,
  easeOutCubic,
  easeOutBack,
  dist,
  seededRandom,
  rgba,
  mixColor,
  drawPaperBackground,
  roundRect,
  drawCard,
  drawText,
  wrapText,
  drawButton,
  hitRect,
  watercolorBlob,
  drawSakura,
  drawMapleLeaf,
  drawGinkgoLeaf,
  drawSnowflake,
  drawLotusPad,
  drawSeal,
  drawRing,
  drawBar,
  drawPill,
  createFloaters,
  createParticles,
  drawHillBand
} from './mgKit.js';

const TEMP_MIN = 45;
const TEMP_MAX = 100;
const SWEET_MIN = 80;
const SWEET_MAX = 85;
const SWEET_MID = 82.5;
const MAX_ATTEMPTS = 3;
const WHISK_TIME_LIMIT = 12;

const CARD_W = 144;
const CARD_H = 222;

const SEASONS = [
  {
    id: 'spring',
    badge: '1',
    labelZh: '春·樱',
    labelEn: 'Spring',
    titleZh: '春樱映水',
    titleEn: 'Spring · Sakura',
    poemZh: '「一盏春风，满山樱雪」',
    poemEn: 'A cup of spring breeze, hills of falling sakura.',
    accent: PALETTE.sakuraDeep,
    tint: PALETTE.sakura,
    wash: '#f9dde2',
    particleShape: 'sakura',
    particleColors: [PALETTE.sakura, PALETTE.sakuraDeep, PALETTE.snow, PALETTE.gold],
    bellFreq: 784
  },
  {
    id: 'summer',
    badge: '2',
    labelZh: '夏·荷',
    labelEn: 'Summer',
    titleZh: '翠荷承露',
    titleEn: 'Summer · Lotus',
    poemZh: '「碧叶承露，夏意清凉」',
    poemEn: 'Jade lotus pads cradle cool summer mist.',
    accent: PALETTE.teal,
    tint: PALETTE.mint,
    wash: '#d9f0ea',
    particleShape: 'petal',
    particleColors: [PALETTE.mint, PALETTE.aqua, PALETTE.sakura, PALETTE.snow],
    bellFreq: 659
  },
  {
    id: 'autumn',
    badge: '3',
    labelZh: '秋·枫',
    labelEn: 'Autumn',
    titleZh: '丹枫似火',
    titleEn: 'Autumn · Maple',
    poemZh: '「霜林染醉，秋枫似火」',
    poemEn: 'Frost-kissed ridges ablaze with autumn maple.',
    accent: PALETTE.coral,
    tint: PALETTE.apricot,
    wash: '#fae2d2',
    particleShape: 'maple',
    particleColors: [PALETTE.coral, PALETTE.apricot, PALETTE.gold, PALETTE.butter],
    bellFreq: 587
  },
  {
    id: 'winter',
    badge: '4',
    labelZh: '冬·雪',
    labelEn: 'Winter',
    titleZh: '晴雪点茶',
    titleEn: 'Winter · Snow',
    poemZh: '「晴雪点茶，万籁俱寂」',
    poemEn: 'Quiet snow settles softly upon warm porcelain.',
    accent: PALETTE.slate,
    tint: PALETTE.sky,
    wash: '#dfedf5',
    particleShape: 'snow',
    particleColors: [PALETTE.skyDeep, PALETTE.sky, PALETTE.snow, PALETTE.slate],
    bellFreq: 880
  }
];

function tempErrorOf(t) {
  if (t < SWEET_MIN) return SWEET_MIN - t;
  if (t > SWEET_MAX) return t - SWEET_MAX;
  return 0;
}

function isBetterTemp(candidate, currentBest) {
  if (currentBest === null) return true;
  const errA = tempErrorOf(candidate);
  const errB = tempErrorOf(currentBest);
  if (Math.abs(errA - errB) > 0.05) return errA < errB;
  return Math.abs(candidate - SWEET_MID) < Math.abs(currentBest - SWEET_MID);
}

// ---------------------------------------------------------------------------
// Offscreen Canvas Builders (cached once per game instance)
// ---------------------------------------------------------------------------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function buildBambooMatCanvas(w, h) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  const rnd = seededRandom(14.7);

  // Outer cloth ribbon border
  roundRect(g, 0, 0, w, h, 14);
  g.fillStyle = '#5c756b';
  g.fill();
  roundRect(g, 2, 2, w - 4, h - 4, 12);
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = 1.6;
  g.stroke();

  // Inner mat surface
  const pad = 12;
  const iw = w - pad * 2;
  const ih = h - pad * 2;
  g.save();
  roundRect(g, pad, pad, iw, ih, 8);
  g.clip();

  g.fillStyle = '#e5d4b0';
  g.fillRect(pad, pad, iw, ih);

  // Horizontal bamboo slats
  const slatH = 11;
  for (let y = pad; y < pad + ih; y += slatH) {
    const tone = rnd();
    g.fillStyle = tone < 0.33 ? '#eadbb9' : tone < 0.66 ? '#e1ceaa' : '#d8c29a';
    g.fillRect(pad, y, iw, slatH - 1);

    // Subtle sunlit top edge and dark seam between slats
    g.fillStyle = 'rgba(255, 252, 244, 0.48)';
    g.fillRect(pad, y, iw, 1.3);
    g.fillStyle = 'rgba(122, 95, 62, 0.22)';
    g.fillRect(pad, y + slatH - 1.2, iw, 1.2);

    // Fine bamboo grain scratches
    for (let k = 0; k < 4; k++) {
      const gx = pad + rnd() * iw;
      const gl = 18 + rnd() * 54;
      g.fillStyle = 'rgba(130, 100, 62, 0.14)';
      g.fillRect(gx, y + 2 + rnd() * (slatH - 5), gl, 0.8);
    }
  }

  // Woven silk warp threads (5 columns)
  const cols = [0.14, 0.32, 0.5, 0.68, 0.86];
  for (const frac of cols) {
    const wx = pad + iw * frac;
    g.strokeStyle = 'rgba(72, 102, 90, 0.36)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(wx, pad);
    g.lineTo(wx, pad + ih);
    g.stroke();

    // Cross-stitch notches per slat
    g.fillStyle = 'rgba(255, 248, 232, 0.52)';
    for (let y = pad + 3; y < pad + ih; y += slatH) {
      g.fillRect(wx - 2.2, y, 4.4, 2);
    }
  }

  // Soft corner watercolor patina
  watercolorBlob(g, pad + iw * 0.2, pad + ih * 0.25, 95, '#d1b588', 0.12, 3.1);
  watercolorBlob(g, pad + iw * 0.82, pad + ih * 0.78, 105, '#c7b899', 0.14, 5.9);
  g.restore();

  // Inner trim line
  roundRect(g, pad, pad, iw, ih, 8);
  g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  g.lineWidth = 1.2;
  g.stroke();

  return c;
}

function buildBowlCanvas(size = 260) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 108;
  const innerR = 86;
  const rnd = seededRandom(88.4);

  // Outer porcelain body with soft celadon glaze gradient
  const outerGrad = g.createRadialGradient(cx - 24, cy - 26, 18, cx, cy, outerR);
  outerGrad.addColorStop(0, '#eef4ec');
  outerGrad.addColorStop(0.55, '#c7dbca');
  outerGrad.addColorStop(0.88, '#9ebaa4');
  outerGrad.addColorStop(1, '#7f9b87');

  g.beginPath();
  g.arc(cx, cy, outerR, 0, Math.PI * 2);
  g.fillStyle = outerGrad;
  g.fill();

  // Subtle hand-thrown stoneware rim wave (outer lip)
  g.beginPath();
  g.arc(cx, cy, outerR - 1.5, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  g.lineWidth = 3;
  g.stroke();

  // Rim glaze ring
  g.beginPath();
  g.arc(cx, cy, (outerR + innerR) * 0.5, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(104, 128, 110, 0.24)';
  g.lineWidth = 1.5;
  g.stroke();

  // Inner well celadon wash
  g.save();
  g.beginPath();
  g.arc(cx, cy, innerR, 0, Math.PI * 2);
  g.clip();

  const wellGrad = g.createRadialGradient(cx - 12, cy - 14, 10, cx, cy, innerR);
  wellGrad.addColorStop(0, '#f3f7ef');
  wellGrad.addColorStop(0.45, '#d9e6d6');
  wellGrad.addColorStop(0.85, '#b6cdb8');
  wellGrad.addColorStop(1, '#92af98');
  g.fillStyle = wellGrad;
  g.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Concentric potter's wheel glaze rings
  const ringRadii = [76, 62, 46, 28];
  for (let i = 0; i < ringRadii.length; i++) {
    g.beginPath();
    g.arc(cx, cy, ringRadii[i], 0, Math.PI * 2);
    g.strokeStyle = i % 2 === 0 ? 'rgba(92, 120, 99, 0.16)' : 'rgba(255, 255, 255, 0.35)';
    g.lineWidth = 1.2;
    g.stroke();
  }

  // Delicate celadon ice-crackle lines (冰裂纹)
  g.strokeStyle = 'rgba(84, 108, 92, 0.22)';
  g.lineWidth = 0.85;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rnd() * 0.3;
    const r0 = 14 + rnd() * 24;
    const r1 = r0 + 20 + rnd() * 38;
    const midA = a + (rnd() - 0.5) * 0.35;
    const midR = (r0 + r1) * 0.52;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(midA) * midR, cy + Math.sin(midA) * midR);
    g.lineTo(cx + Math.cos(a + (rnd() - 0.5) * 0.4) * r1, cy + Math.sin(a + (rnd() - 0.5) * 0.4) * r1);
    g.stroke();

    // Fine cross-crack
    if (rnd() > 0.35) {
      const ba = midA + (rnd() > 0.5 ? 0.7 : -0.7);
      const br = 12 + rnd() * 20;
      g.beginPath();
      g.moveTo(cx + Math.cos(midA) * midR, cy + Math.sin(midA) * midR);
      g.lineTo(cx + Math.cos(midA) * midR + Math.cos(ba) * br, cy + Math.sin(midA) * midR + Math.sin(ba) * br);
      g.stroke();
    }
  }

  // Tiny iron-mineral glaze speckles
  for (let i = 0; i < 42; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = rnd() * (innerR - 4);
    g.fillStyle = 'rgba(72, 86, 76, 0.16)';
    g.beginPath();
    g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.6 + rnd() * 0.9, 0, Math.PI * 2);
    g.fill();
  }

  // Inner lip shadow (top-left)
  g.beginPath();
  g.arc(cx + 3, cy + 4, innerR, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(56, 74, 62, 0.22)';
  g.lineWidth = 4;
  g.stroke();

  g.restore();

  // Crisp inner white highlight rim
  g.beginPath();
  g.arc(cx, cy, innerR + 1, -Math.PI * 0.9, -Math.PI * 0.1);
  g.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  g.lineWidth = 2.2;
  g.stroke();

  // Outer rim highlight arc
  g.beginPath();
  g.arc(cx, cy, outerR - 4, -Math.PI * 0.85, -Math.PI * 0.15);
  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 2.6;
  g.stroke();

  return c;
}

function buildFoamCanvas(size, count, seed, creamy) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.45;
  const rnd = seededRandom(seed);

  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const distFrac = Math.sqrt(rnd());
    const rr = distFrac * maxR;
    const bx = cx + Math.cos(a) * rr;
    const by = cy + Math.sin(a) * rr;
    const r = creamy ? 0.9 + rnd() * 1.7 : 1.5 + rnd() * 3.4;

    g.beginPath();
    g.arc(bx, by, r, 0, Math.PI * 2);
    if (creamy) {
      g.fillStyle = rnd() > 0.4 ? 'rgba(235, 244, 206, 0.82)' : 'rgba(255, 255, 250, 0.8)';
    } else {
      const tone = rnd();
      g.fillStyle =
        tone < 0.35
          ? 'rgba(195, 224, 148, 0.7)'
          : tone < 0.75
            ? 'rgba(222, 238, 184, 0.75)'
            : 'rgba(242, 248, 220, 0.82)';
    }
    g.fill();

    // Specular white highlight arc on each tiny bubble
    if (r > 1.4) {
      g.beginPath();
      g.arc(bx, by, r * 0.72, -Math.PI * 0.95, -Math.PI * 0.25);
      g.strokeStyle = 'rgba(255, 255, 255, 0.86)';
      g.lineWidth = 0.75;
      g.stroke();
    }
  }
  return c;
}

function buildKettleCanvas() {
  const c = makeCanvas(200, 170);
  const g = c.getContext('2d');
  const cx = 84;
  const cy = 92;

  // Spout pointing right-downward
  g.save();
  g.beginPath();
  g.moveTo(cx + 32, cy - 2);
  g.quadraticCurveTo(cx + 68, cy - 12, cx + 82, cy - 28);
  g.lineTo(cx + 87, cy - 20);
  g.quadraticCurveTo(cx + 70, cy + 4, cx + 34, cy + 16);
  g.closePath();
  g.fillStyle = '#3a423f';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.6;
  g.stroke();

  // Kettle iron body
  const bodyGrad = g.createRadialGradient(cx - 14, cy - 16, 8, cx, cy, 52);
  bodyGrad.addColorStop(0, '#5a6460');
  bodyGrad.addColorStop(0.55, '#3b4340');
  bodyGrad.addColorStop(1, '#262d2b');

  g.beginPath();
  g.ellipse(cx, cy + 4, 46, 38, 0, 0, Math.PI * 2);
  g.fillStyle = bodyGrad;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 2;
  g.stroke();

  // Hobnail iron dots (霰纹)
  for (let row = -1; row <= 1; row++) {
    for (let col = -4; col <= 4; col++) {
      const dx = col * 8.5 + (row % 2 ? 4 : 0);
      const dy = row * 8.5 + 8;
      if (dx * dx + dy * dy < 36 * 36) {
        g.fillStyle = 'rgba(255, 255, 255, 0.16)';
        g.beginPath();
        g.arc(cx + dx, cy + dy, 1.8, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // Lid
  g.beginPath();
  g.ellipse(cx, cy - 20, 26, 11, 0, 0, Math.PI * 2);
  g.fillStyle = '#48504d';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  g.lineWidth = 1.4;
  g.stroke();

  // Bronze lid knob
  g.beginPath();
  g.arc(cx, cy - 23, 6.5, 0, Math.PI * 2);
  g.fillStyle = PALETTE.goldDeep;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.2;
  g.stroke();

  // Arched handle behind/above
  g.beginPath();
  g.arc(cx - 2, cy - 12, 46, Math.PI * 1.06, Math.PI * 1.94);
  g.strokeStyle = '#2c3330';
  g.lineWidth = 7.5;
  g.lineCap = 'round';
  g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 1.4;
  g.stroke();
  g.restore();

  return c;
}

function buildSeasonCardVignette(season) {
  const w = CARD_W - 22;
  const h = 114;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');

  roundRect(g, 0, 0, w, h, 8);
  g.clip();

  // Soft watercolor wash base
  g.fillStyle = season.wash;
  g.fillRect(0, 0, w, h);

  if (season.id === 'spring') {
    watercolorBlob(g, w * 0.3, h * 0.28, 52, PALETTE.sakura, 0.42, 1.2);
    watercolorBlob(g, w * 0.75, h * 0.65, 44, '#f7e7cc', 0.5, 3.8);
    drawHillBand(g, h * 0.74, 11, '#c6dec7', 2.1, w, h, 0.032, true);
    drawHillBand(g, h * 0.88, 7, '#a8cba9', 4.4, w, h, 0.04, true);
    // Blossom branch accent
    g.strokeStyle = PALETTE.bark;
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-4, 34);
    g.quadraticCurveTo(w * 0.35, 22, w * 0.68, 42);
    g.stroke();
    drawSakura(g, w * 0.25, 28, 12, PALETTE.sakura, 0.2);
    drawSakura(g, w * 0.46, 32, 14, '#f8cad2', -0.3);
    drawSakura(g, w * 0.64, 42, 10, PALETTE.sakuraDeep, 0.6);
    drawSakura(g, w * 0.78, 66, 7, PALETTE.snow, 0.4, 0.9);
  } else if (season.id === 'summer') {
    watercolorBlob(g, w * 0.5, h * 0.35, 58, PALETTE.aqua, 0.38, 2.5);
    drawHillBand(g, h * 0.55, 8, '#bce5dc', 7.1, w, h, 0.035, true);
    drawHillBand(g, h * 0.76, 6, '#9cd4cb', 9.2, w, h, 0.042, true);
    drawLotusPad(g, w * 0.34, h * 0.74, 24, PALETTE.matcha, 0.4);
    drawLotusPad(g, w * 0.72, h * 0.68, 19, '#73a95a', -1.2);
    // Delicate paper-cut lotus blossom
    g.save();
    g.translate(w * 0.55, h * 0.54);
    for (let k = -1; k <= 1; k++) {
      g.save();
      g.rotate(k * 0.38);
      g.beginPath();
      g.moveTo(0, 8);
      g.quadraticCurveTo(9, -6, 0, -18);
      g.quadraticCurveTo(-9, -6, 0, 8);
      g.fillStyle = k === 0 ? '#f8c3cc' : '#fde2e6';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 0.9;
      g.stroke();
      g.restore();
    }
    g.restore();
  } else if (season.id === 'autumn') {
    watercolorBlob(g, w * 0.68, h * 0.3, 46, PALETTE.butter, 0.42, 4.7);
    watercolorBlob(g, w * 0.25, h * 0.5, 48, PALETTE.apricot, 0.35, 6.1);
    drawHillBand(g, h * 0.72, 12, '#e6b187', 3.5, w, h, 0.03, true);
    drawHillBand(g, h * 0.87, 8, '#d48d68', 5.2, w, h, 0.04, true);
    drawMapleLeaf(g, w * 0.34, 42, 16, PALETTE.coral, -0.25);
    drawMapleLeaf(g, w * 0.66, 36, 13, PALETTE.vermilion, 0.35);
    drawGinkgoLeaf(g, w * 0.56, 68, 12, PALETTE.butter, 0.2);
    drawGinkgoLeaf(g, w * 0.22, 74, 10, PALETTE.gold, -0.4);
  } else {
    watercolorBlob(g, w * 0.5, h * 0.28, 56, PALETTE.skyDeep, 0.3, 8.8);
    drawHillBand(g, h * 0.68, 11, '#e7f1f6', 1.4, w, h, 0.028, true);
    drawHillBand(g, h * 0.83, 8, '#ffffff', 4.9, w, h, 0.038, true);
    drawSnowflake(g, w * 0.32, 36, 14, PALETTE.slate, 0.2, 0.9);
    drawSnowflake(g, w * 0.68, 48, 11, PALETTE.skyDeep, 0.5, 0.95);
    drawSnowflake(g, w * 0.48, 72, 8, PALETTE.snow, 0.1, 0.95);
    // Tiny winter plum blossom accents
    drawSakura(g, w * 0.2, 78, 6.5, PALETTE.coral, 0.15, 0.85);
    drawSakura(g, w * 0.8, 28, 5.5, PALETTE.vermilion, 0.4, 0.8);
  }

  // Crisp inner white frame
  roundRect(g, 1, 1, w - 2, h - 2, 7);
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = 2;
  g.stroke();

  return c;
}

// ---------------------------------------------------------------------------
// Chasen (bamboo whisk) & Thermometer Scroll helpers
// ---------------------------------------------------------------------------
function drawChasen(g, x, y, tiltX, tiltY, press) {
  g.save();
  g.translate(x, y);

  // Soft shadow underneath whisk
  const shadowLift = lerp(9, 3, press);
  g.save();
  g.translate(tiltX * 4, shadowLift);
  g.fillStyle = 'rgba(43, 53, 48, 0.18)';
  g.beginPath();
  g.ellipse(0, 0, 26, 22, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Whisk head tines fanning in tea
  const squash = 1 + press * 0.06;
  g.save();
  g.scale(squash, squash);
  g.rotate(tiltX * 0.22);

  // Outer curled bamboo tines (16)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r0 = 10;
    const r1 = 27 + (i % 2) * 2.5;
    const px = Math.cos(a) * r1;
    const py = Math.sin(a) * r1 * 0.88;
    const cx1 = Math.cos(a + 0.18) * (r0 + 11);
    const cy1 = Math.sin(a + 0.18) * (r0 + 11) * 0.88;

    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.85);
    g.quadraticCurveTo(cx1, cy1, px, py);
    g.strokeStyle = i % 2 === 0 ? '#e7d5a8' : '#d5be87';
    g.lineWidth = 1.65;
    g.lineCap = 'round';
    g.stroke();

    // Fine curled tip
    g.beginPath();
    g.arc(px - Math.cos(a) * 2.2, py - Math.sin(a) * 2.2, 1.5, 0, Math.PI * 2);
    g.fillStyle = '#f6ecd2';
    g.fill();
  }

  // Inner fine bamboo curls
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    g.beginPath();
    g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
    g.quadraticCurveTo(Math.cos(a + 0.3) * 11, Math.sin(a + 0.3) * 10, Math.cos(a) * 15, Math.sin(a) * 14);
    g.strokeStyle = '#efe1bd';
    g.lineWidth = 1.1;
    g.stroke();
  }

  // Angled bamboo handle rising toward upper-right
  const hx = 14 + tiltX * 14;
  const hy = -28 + tiltY * 10;

  // Black silk collar binding (kuro-ito)
  g.beginPath();
  g.ellipse(hx * 0.22, hy * 0.22, 11.5, 9.5, -0.45, 0, Math.PI * 2);
  g.fillStyle = '#e2cfa1';
  g.fill();
  g.strokeStyle = '#2b3530';
  g.lineWidth = 2.4;
  g.stroke();

  // Bamboo shaft
  g.beginPath();
  g.moveTo(hx * 0.22 - 8, hy * 0.22 - 4);
  g.lineTo(hx - 10, hy - 5);
  g.lineTo(hx + 10, hy + 5);
  g.lineTo(hx * 0.22 + 8, hy * 0.22 + 4);
  g.closePath();
  g.fillStyle = '#e5d4aa';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.4;
  g.stroke();

  // Bamboo joint cap at top of handle
  g.beginPath();
  g.ellipse(hx, hy, 11, 7.5, 0.45, 0, Math.PI * 2);
  g.fillStyle = '#f2e6c8';
  g.fill();
  g.strokeStyle = '#9e845c';
  g.lineWidth = 1.4;
  g.stroke();
  g.beginPath();
  g.ellipse(hx, hy, 6.5, 4.2, 0.45, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(130, 102, 65, 0.45)';
  g.lineWidth = 1;
  g.stroke();

  g.restore();
  g.restore();
}

// ---------------------------------------------------------------------------
// Main Mini-Game Factory
// ---------------------------------------------------------------------------
export function createTeaGame(ctx) {
  const t = ctx.t;

  // Pre-bake cached canvases once
  const matCanvas = buildBambooMatCanvas(504, 322);
  const bowlCanvas = buildBowlCanvas(260);
  const foamLayerCanvas = buildFoamCanvas(220, 290, 42.1, false);
  const foamFineCanvas = buildFoamCanvas(220, 190, 77.9, true);
  const kettleCanvas = buildKettleCanvas();
  const cardVignettes = SEASONS.map((s) => buildSeasonCardVignette(s));

  // Shared systems
  const floaters = createFloaters();
  const particles = createParticles();

  // Pre-allocated pools (zero per-frame allocations)
  const ambientPetals = Array.from({ length: 14 }, (_, i) => {
    const rnd = seededRandom(i * 7.13 + 3.1);
    return {
      x: rnd() * MG_W,
      y: rnd() * MG_H,
      vx: 14 + rnd() * 14,
      vy: 16 + rnd() * 16,
      rot: rnd() * Math.PI * 2,
      vr: (rnd() - 0.5) * 1.4,
      size: 4 + rnd() * 3.5,
      swayPhase: rnd() * Math.PI * 2,
      alpha: 0.32 + rnd() * 0.25
    };
  });

  const steamWisps = Array.from({ length: 18 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 10,
    phase: 0,
    life: 0,
    max: 1.5,
    active: false
  }));

  const ripples = Array.from({ length: 10 }, () => ({
    x: 0,
    y: 0,
    r: 4,
    maxR: 48,
    life: 0,
    max: 0.8,
    active: false
  }));

  const swirlTrail = Array.from({ length: 20 }, () => ({
    x: 0,
    y: 0,
    life: 0,
    max: 0.45,
    active: false
  }));
  let swirlHead = 0;

  // Deterministic surface bubbles that bob with froth
  const dynBubbles = Array.from({ length: 28 }, (_, i) => {
    const rnd = seededRandom(i * 11.3 + 5.7);
    const a = rnd() * Math.PI * 2;
    const rad = Math.sqrt(rnd()) * 78;
    return {
      a,
      rad,
      r: 2.0 + rnd() * 3.0,
      phase: rnd() * Math.PI * 2
    };
  });

  // Game State
  let step = 0; // 0: Warm Bowl, 1: Whisk Froth, 2: Choose Season
  let finished = false;
  let finishCalled = false;
  let globalTime = 0;
  let steamTimer = 0;
  let rippleTimer = 0;

  // Bowl interpolated placement
  let bowlX = 358;
  let bowlY = 252;
  let bowlScale = 1.0;

  // Step 0 state (Warm the Bowl)
  let step0Phase = 'ready'; // 'ready' | 'pouring' | 'locked' | 'advancing'
  let step0Timer = 0;
  let pourHoldTime = 0;
  let currentTemp = TEMP_MIN;
  let displayTemp = TEMP_MIN;
  let waterFill = 0;
  let kettleTilt = 0;
  let pourStreamPhase = 0;
  let pourSplashCooldown = 0;
  let lastChimeBand = 0;
  let attempts = [];
  let bestTemp = null;
  let pointerHeld = false;
  let spaceHeld = false;
  let useBestHover = false;
  const useBestBtn = { x: 568, y: 382, w: 122, h: 32, label: '' };

  // Step 1 state (Whisk the Froth)
  let whiskTimeLeft = WHISK_TIME_LIMIT;
  let froth = 0;
  let bestFroth = 0;
  let step1Done = false;
  let step1Outro = 0;
  let whiskX = 308;
  let whiskY = 242;
  let whiskTargetX = 308;
  let whiskTargetY = 242;
  let whiskVelX = 0;
  let whiskVelY = 0;
  let whiskPress = 0;
  let pointerDragging = false;
  let prevMoveX = null;
  let prevMoveY = null;
  let lastMoveTime = 0;
  let strokeTravel = 0;
  let strokeDuration = 0;
  let lastStrokeDirX = 0;
  let lastStrokeDirY = 0;
  let idleSinceWhisk = 0;
  let swirlAngle = 0;
  let swirlSpeed = 0;
  let keyStrokeCount = 0;
  let lastKeySide = 0; // -1 left, +1 right
  let milestoneShown = 0;
  const keysDown = new Set();

  // Step 2 state (Choose a Season)
  let step3Clock = 0;
  let hoveredCard = -1;
  let focusedCard = -1;
  let chosenIndex = -1;
  let chosenTimer = 0;
  const cardStates = SEASONS.map((_, i) => ({
    x: 140 + i * 160,
    y: 312 + (i === 0 || i === 3 ? 8 : 0),
    rot: -0.065 + i * 0.0433,
    scale: 1,
    alpha: 1,
    lift: 0
  }));

  // -------------------------------------------------------------------------
  // Pool spawners
  // -------------------------------------------------------------------------
  function spawnSteam(x, y, vx = 0, vy = -28, size = 11, max = 1.4) {
    for (let i = 0; i < steamWisps.length; i++) {
      const w = steamWisps[i];
      if (!w.active) {
        w.active = true;
        w.x = x + (Math.random() - 0.5) * 10;
        w.y = y + (Math.random() - 0.5) * 6;
        w.vx = vx + (Math.random() - 0.5) * 10;
        w.vy = vy - Math.random() * 14;
        w.size = size * (0.75 + Math.random() * 0.5);
        w.phase = Math.random() * Math.PI * 2;
        w.life = 0;
        w.max = max * (0.8 + Math.random() * 0.4);
        return;
      }
    }
  }

  function spawnRipple(x, y, maxR = 54) {
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      if (!rp.active) {
        rp.active = true;
        rp.x = x;
        rp.y = y;
        rp.r = 4;
        rp.maxR = maxR;
        rp.life = 0;
        rp.max = 0.75;
        return;
      }
    }
  }

  function pushSwirl(x, y) {
    const s = swirlTrail[swirlHead];
    s.x = x;
    s.y = y;
    s.life = 0;
    s.max = 0.42;
    s.active = true;
    swirlHead = (swirlHead + 1) % swirlTrail.length;
  }

  // -------------------------------------------------------------------------
  // Step Transitions
  // -------------------------------------------------------------------------
  function enterStep0() {
    step = 0;
    ctx.setStep(0, 3, '温盏 · 候汤', 'Warm the Bowl');
    ctx.setHint(
      '按住鼠标或空格键注水加温，松手锁定（最佳 80–85°C · 最多三次）',
      'Hold mouse or Space to pour & heat, release to lock (sweet spot 80–85°C · 3 tries)'
    );
  }

  function enterStep1() {
    step = 1;
    pointerHeld = false;
    spaceHeld = false;
    keysDown.clear();
    whiskTimeLeft = WHISK_TIME_LIMIT;
    froth = 0;
    bestFroth = 0;
    step1Done = false;
    step1Outro = 0;
    whiskX = 308;
    whiskY = 242;
    whiskTargetX = 308;
    whiskTargetY = 242;
    prevMoveX = null;
    prevMoveY = null;
    strokeTravel = 0;
    strokeDuration = 0;
    lastStrokeDirX = 0;
    lastStrokeDirY = 0;
    idleSinceWhisk = 0;
    milestoneShown = 0;

    ctx.setStep(1, 3, '击拂 · 雪沫', 'Whisk the Froth');
    ctx.setHint(
      '在碗中快速“W”字往返拖动点茶，或交替按 A / D 击拂（限时 12 秒）',
      'Zigzag briskly across the bowl (or alternate A / D) to whisk froth (12s)'
    );

    // Matcha powder sifts into the bowl!
    ctx.sfx.fold(1.25, 0.08);
    particles.spawn(308, 224, {
      count: 34,
      colors: [PALETTE.matchaDeep, PALETTE.matcha, '#94c06d', '#a9cf7c'],
      speed: 44,
      spread: Math.PI * 1.4,
      angle: Math.PI / 2,
      size: 4.5,
      life: 0.95,
      gravity: 65,
      drag: 0.85,
      shape: 'dot'
    });
    floaters.spawn(t('茶末入盏', 'Matcha Sifted'), 308, 106, PALETTE.matchaDeep, 17);
  }

  function enterStep2() {
    step = 2;
    pointerDragging = false;
    keysDown.clear();
    step3Clock = 0;
    hoveredCard = -1;
    focusedCard = -1;
    chosenIndex = -1;
    chosenTimer = 0;

    ctx.setStep(2, 3, '奉茶 · 选季', 'Choose a Season');
    ctx.setHint(
      '点击四季茶帖（或按 1–4 / 左右键 + 空格），以一盏茶唤醒书页季节',
      'Click a season card (or 1–4 / Arrows + Space) to awaken the atlas season'
    );
    ctx.sfx.chime(660, 0.06, 0.55);
  }

  // -------------------------------------------------------------------------
  // Step 0 Logic
  // -------------------------------------------------------------------------
  function startPour() {
    if (step !== 0 || step0Phase !== 'ready') return;
    step0Phase = 'pouring';
    pourHoldTime = 0;
    currentTemp = TEMP_MIN;
    displayTemp = TEMP_MIN;
    pourSplashCooldown = 0;
    lastChimeBand = 0;
    ctx.sfx.splash(0.11, 0.45);
  }

  function lockAttempt(tempVal) {
    const locked = clamp(Math.round(tempVal * 10) / 10, TEMP_MIN, TEMP_MAX);
    attempts.push(locked);
    if (isBetterTemp(locked, bestTemp)) {
      bestTemp = locked;
    }

    const err = tempErrorOf(locked);
    if (err === 0) {
      step0Phase = 'advancing';
      step0Timer = 0;
      ctx.sfx.bell(784, 0.08);
      ctx.sfx.pop(0.06);
      floaters.spawn(
        t(`松风佳温 · ${locked.toFixed(1)}°C`, `Sweet Spot · ${locked.toFixed(1)}°C`),
        bowlX,
        bowlY - 76,
        PALETTE.sage,
        19
      );
      particles.spawn(bowlX, bowlY - 12, {
        count: 16,
        colors: [PALETTE.mint, PALETTE.snow, PALETTE.sakura],
        speed: 85,
        size: 5,
        life: 1.0,
        gravity: 30,
        shape: 'petal'
      });
    } else if (attempts.length >= MAX_ATTEMPTS) {
      step0Phase = 'advancing';
      step0Timer = 0;
      if (locked >= TEMP_MAX - 0.5) ctx.sfx.miss();
      else ctx.sfx.chime(587, 0.07, 0.45);
      floaters.spawn(
        t(`最佳水温 · ${bestTemp.toFixed(1)}°C`, `Best · ${bestTemp.toFixed(1)}°C`),
        bowlX,
        bowlY - 76,
        PALETTE.coral,
        18
      );
    } else {
      step0Phase = 'locked';
      step0Timer = 0;
      ctx.setHint(
        `已记下最佳水温 ${bestTemp.toFixed(1)}°C · 可点右下按钮继续，或长按重注冲刺 80–85°C`,
        `Best temp ${bestTemp.toFixed(1)}°C saved · Click Continue bottom-right, or hold to pour again (80–85°C)`
      );
      if (locked >= TEMP_MAX - 0.5) {
        ctx.sfx.miss();
        floaters.spawn(t('水沸过炽 · 再试', 'Boiled Over · Retry'), bowlX, bowlY - 74, PALETTE.vermilion, 17);
      } else if (locked < SWEET_MIN) {
        ctx.sfx.clack(0.95, 0.12);
        floaters.spawn(
          t(`${locked.toFixed(1)}°C · 略温，可再试`, `${locked.toFixed(1)}°C · Too Cool`),
          bowlX,
          bowlY - 74,
          PALETTE.apricot,
          17
        );
      } else {
        ctx.sfx.clack(1.15, 0.12);
        floaters.spawn(
          t(`${locked.toFixed(1)}°C · 略烫，可再试`, `${locked.toFixed(1)}°C · Slightly Hot`),
          bowlX,
          bowlY - 74,
          PALETTE.coral,
          17
        );
      }
    }
  }

  function endPour() {
    if (step !== 0 || step0Phase !== 'pouring') return;
    // Prevent accidental tiny tap from consuming an attempt
    if (pourHoldTime < 0.14 || currentTemp < TEMP_MIN + 3) {
      step0Phase = 'ready';
      currentTemp = TEMP_MIN;
      displayTemp = TEMP_MIN;
      floaters.spawn(t('长按注水加温', 'Hold to Pour!'), bowlX, bowlY - 74, PALETTE.inkSoft, 15);
      return;
    }
    lockAttempt(displayTemp);
  }

  // -------------------------------------------------------------------------
  // Step 1 Logic (Whisking)
  // -------------------------------------------------------------------------
  function registerWhiskMotion(dx, dy, dtChunk) {
    if (step !== 1 || step1Done) return;
    const stepLen = Math.hypot(dx, dy);
    if (stepLen < 0.5) return;

    strokeTravel += stepLen;
    strokeDuration += Math.max(dtChunk, 0.008);
    idleSinceWhisk = 0;

    // Gentle wake trail
    if (stepLen > 3) pushSwirl(whiskX, whiskY);

    const dirX = dx / stepLen;
    const dirY = dy / stepLen;

    if (lastStrokeDirX === 0 && lastStrokeDirY === 0) {
      lastStrokeDirX = dirX;
      lastStrokeDirY = dirY;
      return;
    }

    const dot = dirX * lastStrokeDirX + dirY * lastStrokeDirY;
    if (strokeTravel >= 16 && dot < -0.22) {
      const avgSpeed = strokeTravel / Math.max(0.02, strokeDuration);
      const speedFactor = clamp((avgSpeed - 120) / 520, 0.16, 1.0);
      const dragBonus = pointerDragging ? 1.08 : 0.92;
      const gain = lerp(0.015, 0.088, speedFactor) * dragBonus;

      applyFrothGain(gain, speedFactor);

      lastStrokeDirX = dirX;
      lastStrokeDirY = dirY;
      strokeTravel = 0;
      strokeDuration = 0;
    }
  }

  function applyFrothGain(gain, intensity) {
    froth = clamp(froth + gain, 0, 1);
    bestFroth = Math.max(bestFroth, froth);
    swirlSpeed = Math.min(3.4, swirlSpeed + 0.65 * intensity);
    ctx.sfx.whisk(lerp(0.032, 0.075, intensity));

    if (intensity > 0.35) {
      particles.spawn(whiskX, whiskY, {
        count: intensity > 0.65 ? 5 : 3,
        colors: ['#e5efc4', '#b9da8e', '#ffffff'],
        speed: 55 + intensity * 45,
        size: 3.4,
        life: 0.6,
        gravity: 25,
        shape: 'bubble'
      });
    }

    if (froth >= 0.35 && milestoneShown < 1) {
      milestoneShown = 1;
      floaters.spawn(t('初起微沫', 'Fine Bubbles'), bowlX, bowlY - 96, PALETTE.matchaDeep, 16);
    } else if (froth >= 0.72 && milestoneShown < 2) {
      milestoneShown = 2;
      floaters.spawn(t('乳花聚翠', 'Jade Foam'), bowlX, bowlY - 96, PALETTE.sage, 17);
    }

    if (froth >= 1 && !step1Done) {
      completeStep1(true);
    }
  }

  function completeStep1(perfected) {
    step1Done = true;
    step1Outro = 0;
    bestFroth = perfected ? 1 : clamp(froth, 0, 1);
    pointerDragging = false;

    if (perfected) {
      ctx.sfx.bell(880, 0.08);
      ctx.sfx.pop(0.07);
      floaters.spawn(t('雪沫乳花 · 100%', 'Velvet Froth · 100%'), bowlX, bowlY - 102, PALETTE.sage, 20);
      particles.spawn(bowlX, bowlY, {
        count: 28,
        colors: ['#e5efc4', '#b5db88', '#ffffff', PALETTE.mint],
        speed: 115,
        size: 4.5,
        life: 1.05,
        gravity: 35,
        shape: 'bubble'
      });
    } else {
      ctx.sfx.chime(660, 0.07, 0.5);
      const pct = Math.round(bestFroth * 100);
      floaters.spawn(
        t(`击拂成汤 · ${pct}%`, `Froth Ready · ${pct}%`),
        bowlX,
        bowlY - 102,
        PALETTE.coral,
        18
      );
    }
  }

  // -------------------------------------------------------------------------
  // Step 2 Logic (Season Selection & Finish)
  // -------------------------------------------------------------------------
  function chooseSeason(idx) {
    if (step !== 2 || chosenIndex !== -1 || finished) return;
    chosenIndex = clamp(Math.floor(idx), 0, SEASONS.length - 1);
    chosenTimer = 0;
    const s = SEASONS[chosenIndex];

    ctx.sfx.success();
    ctx.sfx.bell(s.bellFreq, 0.07);

    particles.spawn(MG_W / 2, 238, {
      count: 34,
      colors: s.particleColors,
      speed: 165,
      spread: Math.PI * 2,
      size: s.particleShape === 'petal' ? 6.5 : 8.5,
      life: 1.7,
      gravity: s.id === 'winter' ? 28 : 55,
      drag: 0.91,
      shape: s.particleShape
    });

    floaters.spawn(t(s.titleZh, s.titleEn), MG_W / 2, 128, s.accent, 21);
  }

  function buildResult() {
    const s = SEASONS[chosenIndex >= 0 ? chosenIndex : 0];
    const finalTemp = bestTemp !== null ? bestTemp : 78;
    const finalFroth = clamp(bestFroth, 0, 1);
    const tErr = tempErrorOf(finalTemp);
    const tempScore = clamp(1 - tErr / 15, 0, 1);
    const combined = tempScore * 0.45 + finalFroth * 0.55;

    const stars =
      tErr <= 2 && finalFroth >= 0.95
        ? 3
        : combined >= 0.55 || (tErr <= 6 && finalFroth >= 0.65)
          ? 2
          : 1;

    const titlesByStar = {
      3: {
        spring: ['上品 · 春山雪沫', 'Superb · Spring Snow Froth'],
        summer: ['上品 · 清荷玉露', 'Superb · Summer Jade Dew'],
        autumn: ['上品 · 丹枫雪乳', 'Superb · Autumn Crimson Froth'],
        winter: ['上品 · 晴雪松风', 'Superb · Winter Snow Foam']
      },
      2: {
        spring: ['雅品 · 樱风微澜', 'Fine · Blossom Breeze Tea'],
        summer: ['雅品 · 碧荷浮翠', 'Fine · Emerald Lotus Tea'],
        autumn: ['雅品 · 霜叶晴岚', 'Fine · Maple Mist Tea'],
        winter: ['雅品 · 寒梅初沸', 'Fine · First-Snow Tea']
      },
      1: {
        spring: ['清欢 · 春泉一盏', 'Serene · Spring Brook Cup'],
        summer: ['清欢 · 夏露一盏', 'Serene · Summer Mist Cup'],
        autumn: ['清欢 · 秋枫一盏', 'Serene · Autumn Leaf Cup'],
        winter: ['清欢 · 寒雪一盏', 'Serene · Winter Snow Cup']
      }
    };

    const summaries = {
      spring: [
        '茶烟袅袅，书页间已是春风十里、樱雪纷飞。',
        'Fragrant steam curls upward—across the atlas pages, spring breezes awaken drifting sakura snow.'
      ],
      summer: [
        '茶烟袅袅，书页间已是碧荷田田、夏意清凉。',
        'Fragrant steam curls upward—across the atlas pages, emerald lotus pads unfurl over cool summer waters.'
      ],
      autumn: [
        '茶烟袅袅，书页间已是秋枫似火、金风裁叶。',
        'Fragrant steam curls upward—across the atlas pages, autumn maples blaze like warm paper lanterns.'
      ],
      winter: [
        '茶烟袅袅，书页间已是晴雪落梅、天地澄明。',
        'Fragrant steam curls upward—across the atlas pages, hushed winter snow blankets every folded hill.'
      ]
    };

    const [titleZh, titleEn] = titlesByStar[stars][s.id];
    const [summaryZh, summaryEn] = summaries[s.id];

    return {
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        season: s.id,
        temperature: Number(finalTemp.toFixed(1)),
        froth: Number(finalFroth.toFixed(3))
      }
    };
  }

  function triggerFinish() {
    if (finishCalled) return;
    finishCalled = true;
    finished = true;
    ctx.finish(buildResult());
  }

  // -------------------------------------------------------------------------
  // Update Loop
  // -------------------------------------------------------------------------
  function update(dt, time) {
    globalTime = time;
    floaters.update(dt);
    particles.update(dt);

    // Update ambient drifting petals
    const activeSeason = chosenIndex >= 0 ? SEASONS[chosenIndex] : hoveredCard >= 0 ? SEASONS[hoveredCard] : null;
    for (let i = 0; i < ambientPetals.length; i++) {
      const p = ambientPetals[i];
      p.swayPhase += dt * 1.8;
      p.x += (p.vx + Math.sin(p.swayPhase) * 10) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.x > MG_W + 20) p.x = -16;
      if (p.y > MG_H + 20) {
        p.y = -16;
        p.x = (p.x + 120) % MG_W;
      }
    }

    // Gentle celebratory seasonal drift after finish
    if (finished && activeSeason && Math.random() < dt * 4.5) {
      particles.spawn(80 + Math.random() * 600, -10, {
        count: 1,
        colors: activeSeason.particleColors,
        speed: 28,
        angle: Math.PI * 0.45,
        spread: 0.4,
        size: activeSeason.particleShape === 'petal' ? 6 : 7.5,
        life: 3.5,
        gravity: activeSeason.id === 'winter' ? 14 : 22,
        drag: 0.97,
        shape: activeSeason.particleShape
      });
    }

    // Update steam & ripple pools
    for (let i = 0; i < steamWisps.length; i++) {
      const w = steamWisps[i];
      if (!w.active) continue;
      w.life += dt;
      if (w.life >= w.max) {
        w.active = false;
        continue;
      }
      w.phase += dt * 3.2;
      w.x += (w.vx + Math.sin(w.phase) * 9) * dt;
      w.y += w.vy * dt;
    }

    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      if (!rp.active) continue;
      rp.life += dt;
      if (rp.life >= rp.max) {
        rp.active = false;
        continue;
      }
      rp.r = lerp(5, rp.maxR, easeOutCubic(rp.life / rp.max));
    }

    for (let i = 0; i < swirlTrail.length; i++) {
      const s = swirlTrail[i];
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.max) s.active = false;
    }

    // Smoothly interpolate bowl position per step
    const targetBowlX = step === 0 ? 358 : step === 1 ? 308 : 380;
    const targetBowlY = step === 0 ? 252 : step === 1 ? 242 : 108;
    const targetScale = step === 0 ? 1.0 : step === 1 ? 1.07 : 0.65;
    bowlX = lerp(bowlX, targetBowlX, clamp(dt * 7, 0, 1));
    bowlY = lerp(bowlY, targetBowlY, clamp(dt * 7, 0, 1));
    bowlScale = lerp(bowlScale, targetScale, clamp(dt * 7, 0, 1));

    // Ambient kettle/bowl steam
    steamTimer += dt;
    if (steamTimer > (step === 0 && step0Phase === 'pouring' ? 0.14 : 0.34)) {
      steamTimer = 0;
      if (step === 0) {
        // Kettle spout steam aligned with rotated spout tip
        const kx = 128 + kettleTilt * 32;
        const ky = 128 + kettleTilt * 10;
        const theta = kettleTilt * 0.44;
        const spX = kx + 85 * Math.cos(theta) - (-22) * Math.sin(theta);
        const spY = ky + 85 * Math.sin(theta) + (-22) * Math.cos(theta);
        spawnSteam(spX, spY - 4, 6, -24, 9, 1.3);
        if (waterFill > 0.25) {
          spawnSteam(bowlX + (Math.random() - 0.5) * 38, bowlY - 12, 3, -26, 13, 1.6);
        }
      } else if (step === 1 || step === 2) {
        spawnSteam(bowlX + (Math.random() - 0.5) * 30 * bowlScale, bowlY - 14 * bowlScale, 2, -22, 11 * bowlScale, 1.5);
      }
    }

    // Step-specific updates
    if (step === 0) {
      updateStep0(dt, time);
    } else if (step === 1) {
      updateStep1(dt, time);
    } else if (step === 2) {
      updateStep2(dt);
    }
  }

  function updateStep0(dt, time) {
    if (step0Phase === 'pouring') {
      pourHoldTime += dt;
      pourStreamPhase += dt * 12;
      kettleTilt = lerp(kettleTilt, 1, clamp(dt * 8, 0, 1));

      // Eased temperature rise: steady climb, gently slowing near sweet spot so player can aim
      const norm = invLerp(TEMP_MIN, TEMP_MAX, currentTemp);
      const speedCurve = 18.2 - 4.2 * Math.sin(norm * Math.PI * 0.78);
      currentTemp = Math.min(TEMP_MAX, currentTemp + speedCurve * dt);

      // Gentle organic thermal wobble
      const wobbleRamp = clamp((pourHoldTime - 0.25) / 0.5, 0, 1);
      const wobble = (Math.sin(time * 9.5) * 0.55 + Math.sin(time * 15.1) * 0.22) * wobbleRamp;
      displayTemp = clamp(currentTemp + wobble, TEMP_MIN, TEMP_MAX);

      waterFill = clamp(Math.max(waterFill, invLerp(TEMP_MIN, 86, currentTemp)), 0, 1.04);

      // Gentle splash loop & water ripple
      pourSplashCooldown -= dt;
      if (pourSplashCooldown <= 0) {
        pourSplashCooldown = 0.44;
        ctx.sfx.splash(0.055, 0.34);
      }
      rippleTimer += dt;
      if (rippleTimer > 0.22) {
        rippleTimer = 0;
        spawnRipple(bowlX - 8, bowlY - 2, 54);
      }

      // Soft ascending chime clues near sweet spot
      const band = currentTemp >= 80 ? 3 : currentTemp >= 72 ? 2 : currentTemp >= 60 ? 1 : 0;
      if (band > lastChimeBand) {
        lastChimeBand = band;
        if (band === 1) ctx.sfx.note(5, 0.04, 0.35);
        if (band === 2) ctx.sfx.note(7, 0.045, 0.38);
        if (band === 3) ctx.sfx.note(9, 0.06, 0.45);
      }

      if (currentTemp >= TEMP_MAX) {
        lockAttempt(TEMP_MAX);
      }
    } else if (step0Phase === 'locked') {
      kettleTilt = lerp(kettleTilt, 0, clamp(dt * 7, 0, 1));
      step0Timer += dt;
      if (step0Timer >= 0.52) {
        step0Phase = 'ready';
        // Keep displayTemp at locked/best reading until next pour starts so thermometer doesn't jarring-reset!
      }
    } else if (step0Phase === 'advancing') {
      kettleTilt = lerp(kettleTilt, 0, clamp(dt * 7, 0, 1));
      const targetFill = bestTemp !== null ? invLerp(TEMP_MIN, 86, bestTemp) : 0.85;
      waterFill = lerp(waterFill, clamp(targetFill, 0.45, 1.0), clamp(dt * 8, 0, 1));
      if (bestTemp !== null) {
        displayTemp = lerp(displayTemp, bestTemp, clamp(dt * 8, 0, 1));
      }
      step0Timer += dt;
      if (step0Timer >= 0.65) {
        enterStep1();
      }
    } else {
      // 'ready'
      kettleTilt = lerp(kettleTilt, 0, clamp(dt * 8, 0, 1));
    }
  }

  function updateStep1(dt, time) {
    swirlAngle += swirlSpeed * dt;
    swirlSpeed = lerp(swirlSpeed, 0.22, clamp(dt * 2.2, 0, 1));

    if (step1Done) {
      step1Outro += dt;
      whiskPress = lerp(whiskPress, 0, clamp(dt * 6, 0, 1));
      whiskX = lerp(whiskX, bowlX + 24, clamp(dt * 5, 0, 1));
      whiskY = lerp(whiskY, bowlY - 20, clamp(dt * 5, 0, 1));
      whiskVelX = lerp(whiskVelX, 0, clamp(dt * 8, 0, 1));
      whiskVelY = lerp(whiskVelY, 0, clamp(dt * 8, 0, 1));
      if (step1Outro >= 1.15) {
        enterStep2();
      }
      return;
    }

    whiskTimeLeft = Math.max(0, whiskTimeLeft - dt);
    if (whiskTimeLeft <= 0) {
      completeStep1(froth >= 0.995);
      return;
    }

    // Idle decay if player pauses whisking
    idleSinceWhisk += dt;
    if (idleSinceWhisk > 0.48 && froth > 0 && froth < 1) {
      froth = Math.max(0, froth - dt * 0.032);
    }

    // Smooth whisk follow + tilt
    const prevX = whiskX;
    const prevY = whiskY;
    whiskX = lerp(whiskX, whiskTargetX, clamp(dt * 24, 0, 1));
    whiskY = lerp(whiskY, whiskTargetY, clamp(dt * 24, 0, 1));
    const instVx = (whiskX - prevX) / Math.max(dt, 0.001);
    const instVy = (whiskY - prevY) / Math.max(dt, 0.001);
    whiskVelX = lerp(whiskVelX, clamp(instVx / 480, -1, 1), clamp(dt * 14, 0, 1));
    whiskVelY = lerp(whiskVelY, clamp(instVy / 480, -1, 1), clamp(dt * 14, 0, 1));
    const targetPress = pointerDragging || idleSinceWhisk < 0.25 ? 1 : 0.2;
    whiskPress = lerp(whiskPress, targetPress, clamp(dt * 10, 0, 1));

    // Gentle foam surface ripples while whisking
    if (idleSinceWhisk < 0.2 && Math.sin(time * 22) > 0.85) {
      spawnRipple(whiskX, whiskY, 34);
    }
  }

  function updateStep2(dt) {
    step3Clock += dt;

    if (chosenIndex >= 0) {
      chosenTimer += dt;
      for (let i = 0; i < SEASONS.length; i++) {
        const cs = cardStates[i];
        if (i === chosenIndex) {
          cs.x = lerp(cs.x, MG_W / 2, clamp(dt * 7, 0, 1));
          cs.y = lerp(cs.y, 248, clamp(dt * 7, 0, 1));
          cs.rot = lerp(cs.rot, 0, clamp(dt * 8, 0, 1));
          cs.scale = lerp(cs.scale, 1.15, clamp(dt * 7, 0, 1));
          cs.alpha = 1;
        } else {
          cs.y = lerp(cs.y, 410, clamp(dt * 5, 0, 1));
          cs.alpha = lerp(cs.alpha, 0, clamp(dt * 7, 0, 1));
        }
      }
      if (chosenTimer >= 0.65 && !finishCalled) {
        triggerFinish();
      }
      return;
    }

    // Fan-out animation with easeOutBack
    for (let i = 0; i < SEASONS.length; i++) {
      const cs = cardStates[i];
      const enter = easeOutBack(clamp((step3Clock - i * 0.08) / 0.55));
      const isActive = i === hoveredCard || i === focusedCard;
      const baseX = 140 + i * 160;
      const baseY = 314 + (i === 0 || i === 3 ? 8 : 0);
      const baseRot = -0.065 + i * 0.0433;

      cs.x = baseX;
      const targetLift = isActive ? -16 : 0;
      cs.lift = lerp(cs.lift, targetLift, clamp(dt * 12, 0, 1));
      cs.y = lerp(baseY + 75, baseY, enter) + cs.lift;
      cs.rot = lerp(0, isActive ? baseRot * 0.25 : baseRot, enter);
      cs.scale = lerp(0.84, isActive ? 1.06 : 1.0, enter);
      cs.alpha = clamp((step3Clock - i * 0.08) / 0.25, 0, 1);
    }
  }

  // -------------------------------------------------------------------------
  // Drawing Helpers
  // -------------------------------------------------------------------------
  function drawCornerBranches(g) {
    // Subtle top-left and bottom-right sakura watercolor wash framing the mat
    watercolorBlob(g, 42, 46, 70, PALETTE.sakura, 0.14, 1.9);
    watercolorBlob(g, MG_W - 44, MG_H - 46, 78, PALETTE.mint, 0.13, 6.4);
  }

  function drawTeaMat(g, alpha = 1) {
    if (alpha <= 0.01) return;
    g.save();
    g.globalAlpha *= alpha;
    g.shadowColor = 'rgba(40, 52, 47, 0.17)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 6;
    g.drawImage(matCanvas, 56, 80);
    g.restore();
  }

  function drawBowlAndTea(g, time) {
    g.save();
    g.translate(bowlX, bowlY);
    g.scale(bowlScale, bowlScale);

    // Warm paper light halo in Step 2 (no neon, purely soft warm parchment light)
    if (step === 2) {
      const hoverSeason = chosenIndex >= 0 ? SEASONS[chosenIndex] : hoveredCard >= 0 ? SEASONS[hoveredCard] : null;
      const pulse = Math.sin(time * 2.2) * 4;
      const haloTint = hoverSeason ? mixColor('#fff8e6', hoverSeason.wash, 0.45) : '#fff8e6';

      g.save();
      g.shadowColor = 'rgba(180, 148, 92, 0.22)';
      g.shadowBlur = 16;
      g.beginPath();
      g.arc(0, 0, 128 + pulse, 0, Math.PI * 2);
      g.fillStyle = rgba('#fffaf0', 0.42);
      g.fill();
      g.restore();

      g.beginPath();
      g.arc(0, 0, 114 + pulse * 0.6, 0, Math.PI * 2);
      g.fillStyle = haloTint;
      g.globalAlpha = 0.72;
      g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      g.lineWidth = 1.6;
      g.stroke();
    }

    // Bowl drop shadow
    g.save();
    g.shadowColor = 'rgba(38, 48, 42, 0.22)';
    g.shadowBlur = 15;
    g.shadowOffsetY = 7;
    g.beginPath();
    g.arc(0, 0, 106, 0, Math.PI * 2);
    g.fillStyle = '#c2d3c4';
    g.fill();
    g.restore();

    // Cached hand-painted celadon bowl
    g.drawImage(bowlCanvas, -130, -130);

    // Liquid contents inside the bowl (clipped to inner basin)
    const innerR = 84;
    if (step === 0 && waterFill > 0.01) {
      g.save();
      const wr = lerp(42, innerR, clamp(waterFill));
      g.beginPath();
      g.arc(0, 0, wr, 0, Math.PI * 2);
      g.clip();

      const waterGrad = g.createRadialGradient(-14, -16, 8, 0, 0, wr);
      waterGrad.addColorStop(0, 'rgba(244, 251, 246, 0.56)');
      waterGrad.addColorStop(0.7, 'rgba(196, 224, 212, 0.48)');
      waterGrad.addColorStop(1, 'rgba(155, 196, 178, 0.56)');
      g.fillStyle = waterGrad;
      g.fillRect(-wr, -wr, wr * 2, wr * 2);

      // Crescent surface sheen
      g.beginPath();
      g.arc(-8, -10, wr * 0.78, -Math.PI * 0.85, -Math.PI * 0.2);
      g.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      g.lineWidth = 2.4;
      g.lineCap = 'round';
      g.stroke();
      g.restore();
    } else if (step >= 1) {
      const f = step === 1 ? froth : bestFroth;
      g.save();
      g.beginPath();
      g.arc(0, 0, innerR, 0, Math.PI * 2);
      g.clip();

      // Tea base color: #4f7d3a -> #a9cf7c -> #cfe2a0
      const baseColor =
        f < 0.5
          ? mixColor('#4f7d3a', '#7fae5a', f * 2)
          : mixColor('#7fae5a', '#b6d88a', (f - 0.5) * 2);
      g.fillStyle = baseColor;
      g.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);

      // Luminous inner jade foam sheen
      if (f > 0.05) {
        const sheen = g.createRadialGradient(-16, -18, 8, 0, 0, innerR);
        sheen.addColorStop(0, rgba('#e5efc4', clamp(f * 0.92)));
        sheen.addColorStop(0.65, rgba('#a9cf7c', clamp(f * 0.55)));
        sheen.addColorStop(1, rgba('#6d9c4b', 0.25));
        g.fillStyle = sheen;
        g.fillRect(-innerR, -innerR, innerR * 2, innerR * 2);
      }

      // Pre-rendered hundreds of foam bubbles rotating softly
      if (f > 0.08) {
        g.save();
        g.rotate(swirlAngle);
        g.globalAlpha = clamp((f - 0.06) * 1.15, 0, 0.92);
        g.drawImage(foamLayerCanvas, -110, -110);
        g.restore();
      }
      if (f > 0.45) {
        g.save();
        g.rotate(-swirlAngle * 0.6);
        g.globalAlpha = clamp((f - 0.42) * 1.6, 0, 0.96);
        g.drawImage(foamFineCanvas, -110, -110);
        g.restore();
      }

      // Dynamic bobbing larger foam highlights
      if (f > 0.18) {
        const visCount = Math.floor(f * dynBubbles.length);
        for (let i = 0; i < visCount; i++) {
          const b = dynBubbles[i];
          const ang = b.a + swirlAngle * 0.85;
          const bx = Math.cos(ang) * b.rad;
          const by = Math.sin(ang) * b.rad;
          const bob = 1 + Math.sin(time * 4 + b.phase) * 0.08;
          g.beginPath();
          g.arc(bx, by, b.r * bob, 0, Math.PI * 2);
          g.fillStyle = 'rgba(245, 250, 224, 0.72)';
          g.fill();
          g.beginPath();
          g.arc(bx, by, b.r * bob * 0.72, -Math.PI * 0.9, -Math.PI * 0.2);
          g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
          g.lineWidth = 0.85;
          g.stroke();
        }
      }

      // Creamy rim meniscus highlight
      if (f > 0.25) {
        g.beginPath();
        g.arc(0, 0, innerR - 3, 0, Math.PI * 2);
        g.strokeStyle = rgba('#e5efc4', clamp((f - 0.2) * 0.75, 0, 0.65));
        g.lineWidth = 4;
        g.stroke();
      }

      g.restore();
    }

    g.restore();
  }

  function drawRipples(g) {
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      if (!rp.active) continue;
      const a = (1 - rp.life / rp.max) * 0.55;
      g.beginPath();
      g.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      g.strokeStyle = `rgba(255, 255, 255, ${a})`;
      g.lineWidth = 1.4;
      g.stroke();
    }
  }

  function drawSteam(g) {
    for (let i = 0; i < steamWisps.length; i++) {
      const w = steamWisps[i];
      if (!w.active) continue;
      const tProg = w.life / w.max;
      const a = Math.sin(tProg * Math.PI) * 0.42;
      g.save();
      g.translate(w.x, w.y);
      g.globalAlpha = a;
      g.strokeStyle = '#fffdf8';
      g.lineWidth = 2.4 - tProg * 1.1;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, w.size * 0.6);
      g.quadraticCurveTo(Math.sin(w.phase) * 7, 0, -Math.sin(w.phase * 0.8) * 5, -w.size * 0.7);
      g.stroke();
      g.restore();
    }
  }

  function drawStep0(g, time) {
    // Charcoal brazier coaster under kettle
    g.save();
    g.translate(128, 134);
    g.shadowColor = 'rgba(38, 48, 42, 0.18)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.beginPath();
    g.arc(0, 0, 56, 0, Math.PI * 2);
    g.fillStyle = '#47423e';
    g.fill();
    g.restore();
    g.beginPath();
    g.arc(128, 134, 56, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    g.lineWidth = 1.6;
    g.stroke();

    // Subtle warm charcoal embers (when pouring)
    if (kettleTilt > 0.05) {
      g.save();
      g.globalAlpha = kettleTilt * 0.65;
      g.fillStyle = PALETTE.coral;
      g.beginPath();
      g.arc(114, 152, 4, 0, Math.PI * 2);
      g.arc(144, 146, 3.2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Water pour stream from rotated kettle spout into bowl
    if (kettleTilt > 0.25 && step0Phase === 'pouring') {
      const kx = 128 + kettleTilt * 32;
      const ky = 128 + kettleTilt * 10;
      const theta = kettleTilt * 0.44;
      const sx = kx + 85 * Math.cos(theta) - (-22) * Math.sin(theta);
      const sy = ky + 85 * Math.sin(theta) + (-22) * Math.cos(theta);
      const tx = bowlX - 10;
      const ty = bowlY - 4;
      g.save();
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo(lerp(sx, tx, 0.55) + 18, lerp(sy, ty, 0.25), tx, ty);
      g.strokeStyle = 'rgba(220, 240, 234, 0.85)';
      g.lineWidth = 5.5 + Math.sin(pourStreamPhase) * 0.9;
      g.stroke();

      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo(lerp(sx, tx, 0.55) + 18, lerp(sy, ty, 0.25), tx, ty);
      g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      g.lineWidth = 2.1;
      g.setLineDash([12, 8]);
      g.lineDashOffset = -pourStreamPhase * 8;
      g.stroke();
      g.restore();
    }

    // Kettle sprite with smooth tilt toward bowl
    g.save();
    g.translate(128 + kettleTilt * 32, 128 + kettleTilt * 10);
    g.rotate(kettleTilt * 0.44);
    g.shadowColor = 'rgba(35, 42, 38, 0.22)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;
    g.drawImage(kettleCanvas, -84, -92);
    g.restore();

    // Pulsing affordance cue before first pour
    if (step0Phase === 'ready' && attempts.length === 0) {
      const pulse = (Math.sin(time * 3.2) + 1) * 0.5;
      g.save();
      g.beginPath();
      g.arc(bowlX, bowlY, 54 + pulse * 10, 0, Math.PI * 2);
      g.strokeStyle = rgba(PALETTE.sage, 0.35 - pulse * 0.18);
      g.lineWidth = 2;
      g.stroke();
      drawPill(g, bowlX, bowlY - 12, t('按住注水', 'Hold to Pour'), {
        size: 12,
        color: PALETTE.sage,
        fill: 'rgba(251, 247, 238, 0.92)',
        align: 'center'
      });
      g.restore();
    }

    // Vertical Paper Scroll Thermometer on the right
    drawThermometerScroll(g, time);
  }

  function drawThermometerScroll(g, time) {
    const sx = 588;
    const sy = 76;
    const sw = 80;
    const sh = 286;
    const trackTop = sy + 28;
    const trackBot = sy + sh - 28;

    const tempToY = (tempVal) => lerp(trackBot, trackTop, invLerp(TEMP_MIN, TEMP_MAX, tempVal));

    // Scroll body card
    drawCard(g, sx, sy, sw, sh, {
      fill: '#fcf8ef',
      stroke: 'rgba(130, 114, 90, 0.36)',
      radius: 6,
      shadow: 0.16,
      lift: 4,
      edge: 1.5
    });

    // Top & bottom wooden scroll rods
    for (const rodY of [sy - 6, sy + sh - 4]) {
      drawCard(g, sx - 10, rodY, sw + 20, 11, {
        fill: PALETTE.bark,
        stroke: 'rgba(72, 46, 26, 0.45)',
        radius: 5,
        shadow: 0.15,
        lift: 2
      });
      // Gold rod end caps
      g.fillStyle = PALETTE.goldDeep;
      roundRect(g, sx - 13, rodY + 1, 6, 9, 2);
      g.fill();
      roundRect(g, sx + sw + 7, rodY + 1, 6, 9, 2);
      g.fill();
    }

    // Hanging red silk tassel off left knob of bottom scroll rod
    g.strokeStyle = PALETTE.vermilion;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(sx - 6, sy + sh + 6);
    g.lineTo(sx - 6 + Math.sin(time * 2) * 2.5, sy + sh + 16);
    g.stroke();

    // Scale column background
    const colX = sx + 28;
    const colW = 14;
    roundRect(g, colX, trackTop, colW, trackBot - trackTop, 7);
    g.fillStyle = '#ede4d2';
    g.fill();

    // Jade sweet spot band (80–85°C)
    const y85 = tempToY(SWEET_MAX);
    const y80 = tempToY(SWEET_MIN);
    roundRect(g, colX - 4, y85, colW + 8, y80 - y85, 4);
    g.fillStyle = rgba(PALETTE.sageLight, 0.72);
    g.fill();
    g.strokeStyle = PALETTE.sage;
    g.lineWidth = 1.2;
    g.stroke();

    // "佳温" label next to sweet spot (clear of needle tip)
    drawText(g, t('佳温', '80–85'), sx + sw - 3, (y80 + y85) * 0.5, {
      size: 8.5,
      weight: 700,
      color: PALETTE.sage,
      align: 'right',
      baseline: 'middle',
      serif: true
    });

    // Rising liquid column
    const curY = tempToY(displayTemp);
    const inSweet = tempErrorOf(displayTemp) === 0;
    const fillCol = displayTemp > 92 ? PALETTE.vermilion : inSweet ? PALETTE.sage : PALETTE.coral;
    if (trackBot - curY > 2) {
      roundRect(g, colX + 2, curY, colW - 4, trackBot - curY, 5);
      g.fillStyle = fillCol;
      g.fill();
    }

    // Degree tick marks
    for (let deg = 50; deg <= 100; deg += 10) {
      const ty = tempToY(deg);
      g.strokeStyle = 'rgba(43, 53, 48, 0.35)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(colX - 4, ty);
      g.lineTo(colX, ty);
      g.stroke();
      drawText(g, `${deg}°`, colX - 6, ty, {
        size: 9,
        weight: 600,
        color: PALETTE.inkSoft,
        align: 'right',
        baseline: 'middle'
      });
    }

    // Prior locked attempt pin marks on the right margin
    for (let i = 0; i < attempts.length; i++) {
      const aTemp = attempts[i];
      const ay = tempToY(aTemp);
      const isBest = bestTemp !== null && Math.abs(aTemp - bestTemp) < 0.05;
      g.beginPath();
      g.arc(sx + sw - 7, ay, isBest ? 4 : 3, 0, Math.PI * 2);
      g.fillStyle = isBest ? PALETTE.sage : PALETTE.apricot;
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 1;
      g.stroke();
    }

    // Needle pointer arrow
    g.save();
    g.translate(colX + colW + 2, curY);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(10, -5);
    g.lineTo(10, 5);
    g.closePath();
    g.fillStyle = inSweet ? PALETTE.sage : PALETTE.vermilion;
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1;
    g.stroke();
    g.restore();

    // Live temperature pill above scroll
    const tempStr = `${displayTemp.toFixed(1)}°C`;
    drawText(g, tempStr, sx + sw / 2, sy + 16, {
      size: 13.5,
      weight: 700,
      color: inSweet ? PALETTE.sage : PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      serif: true
    });

    // Attempt pips at bottom of scroll
    const tryText = t(`第 ${Math.min(MAX_ATTEMPTS, attempts.length + (step0Phase === 'ready' || step0Phase === 'pouring' ? 1 : 0))}/${MAX_ATTEMPTS} 盏`, `Try ${Math.min(MAX_ATTEMPTS, attempts.length + (step0Phase === 'ready' || step0Phase === 'pouring' ? 1 : 0))}/${MAX_ATTEMPTS}`);
    drawText(g, tryText, sx + sw / 2, sy + sh - 13, {
      size: 10.5,
      weight: 600,
      color: PALETTE.inkSoft,
      align: 'center',
      baseline: 'middle'
    });

    // Optional early proceed button once at least 1 attempt is recorded
    if (attempts.length >= 1 && step0Phase === 'ready') {
      useBestBtn.label = t(`用 ${bestTemp.toFixed(0)}°C 继续 →`, `Use ${bestTemp.toFixed(0)}°C →`);
      drawButton(g, useBestBtn, useBestHover, false);
    }
  }

  function drawStep1(g, time) {
    // Subtle 'W' zigzag guide inside bowl while froth is still low
    if (froth < 0.25 && !step1Done) {
      g.save();
      g.translate(bowlX, bowlY);
      g.globalAlpha = (1 - froth * 4) * (0.35 + Math.sin(time * 4) * 0.14);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.4;
      g.setLineDash([5, 5]);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(-48, -28);
      g.lineTo(-22, 32);
      g.lineTo(0, -24);
      g.lineTo(22, 32);
      g.lineTo(48, -28);
      g.stroke();
      g.restore();
    }

    // Swirl trail lines inside the bowl
    g.save();
    g.beginPath();
    g.arc(bowlX, bowlY, 88, 0, Math.PI * 2);
    g.clip();
    for (let i = 0; i < swirlTrail.length; i++) {
      const s = swirlTrail[i];
      if (!s.active) continue;
      const tNorm = s.life / s.max;
      g.beginPath();
      g.arc(s.x, s.y, 4.5 * (1 - tNorm * 0.5), 0, Math.PI * 2);
      g.fillStyle = rgba('#f3f8dc', (1 - tNorm) * 0.45);
      g.fill();
    }
    g.restore();

    // Chasen (bamboo whisk) following pointer / keyboard
    drawChasen(g, whiskX, whiskY, whiskVelX, whiskVelY, whiskPress);

    // Right HUD Cards: Timer Ring + Froth Meter
    const hudX = 576;
    drawCard(g, hudX, 88, 134, 132, {
      fill: '#fcf9f1',
      radius: 12,
      shadow: 0.15,
      lift: 4,
      edge: 1.5
    });
    const timerFrac = whiskTimeLeft / WHISK_TIME_LIMIT;
    const ringCol = whiskTimeLeft <= 3.5 ? PALETTE.coral : PALETTE.sage;
    drawRing(g, hudX + 67, 142, 33, timerFrac, ringCol, 5.5);
    drawText(g, `${Math.ceil(whiskTimeLeft)}s`, hudX + 67, 143, {
      size: 19,
      weight: 700,
      color: ringCol,
      align: 'center',
      baseline: 'middle',
      serif: true
    });
    drawText(g, t('击拂余时', 'Time Left'), hudX + 67, 198, {
      size: 11.5,
      weight: 600,
      color: PALETTE.inkSoft,
      align: 'center',
      baseline: 'middle'
    });

    // Froth Meter card
    drawCard(g, hudX, 236, 134, 142, {
      fill: '#fcf9f1',
      radius: 12,
      shadow: 0.15,
      lift: 4,
      edge: 1.5
    });
    drawText(g, t('茶沫雪乳', 'Froth'), hudX + 67, 260, {
      size: 12.5,
      weight: 700,
      color: PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      serif: true
    });

    const pct = Math.round(froth * 100);
    drawText(g, `${pct}%`, hudX + 67, 296, {
      size: 26,
      weight: 700,
      color: froth >= 0.95 ? PALETTE.sage : PALETTE.matchaDeep,
      align: 'center',
      baseline: 'middle',
      serif: true
    });

    const barCol = froth >= 0.95 ? PALETTE.sage : froth >= 0.6 ? PALETTE.matcha : PALETTE.apricot;
    drawBar(g, hudX + 16, 324, 102, 12, froth, barCol);

    const rankText =
      froth >= 0.95
        ? t('雪沫凝香', 'Velvet Snow')
        : froth >= 0.65
          ? t('乳花渐盛', 'Rich Jade')
          : froth >= 0.3
            ? t('微沫初生', 'Light Foam')
            : t('快手击拂', 'Whisk Fast!');
    drawText(g, rankText, hudX + 67, 356, {
      size: 11.5,
      weight: 600,
      color: froth >= 0.95 ? PALETTE.sage : PALETTE.inkSoft,
      align: 'center',
      baseline: 'middle'
    });
  }

  function drawSeasonCard(g, index) {
    const s = SEASONS[index];
    const cs = cardStates[index];
    if (cs.alpha <= 0.01) return;

    const isHover = index === hoveredCard || index === focusedCard || index === chosenIndex;
    g.save();
    g.translate(cs.x, cs.y);
    g.rotate(cs.rot);
    g.scale(cs.scale, cs.scale);
    g.globalAlpha *= cs.alpha;

    const x = -CARD_W / 2;
    const y = -CARD_H / 2;

    drawCard(g, x, y, CARD_W, CARD_H, {
      fill: '#fffcf5',
      stroke: isHover ? s.accent : 'rgba(110, 132, 122, 0.32)',
      radius: 12,
      shadow: isHover ? 0.24 : 0.16,
      lift: isHover ? 4 : 2.5,
      edge: 2.5
    });

    // Cached watercolor vignette art window
    g.drawImage(cardVignettes[index], x + 11, y + 11);

    // Key number badge top-left of art window
    drawCard(g, x + 16, y + 16, 20, 20, {
      fill: 'rgba(255, 252, 245, 0.88)',
      stroke: rgba(s.accent, 0.4),
      radius: 6,
      shadow: 0.06,
      lift: 1
    });
    drawText(g, s.badge, x + 26, y + 26.5, {
      size: 10.5,
      weight: 700,
      color: s.accent,
      align: 'center',
      baseline: 'middle'
    });

    // Vertical serif season label strip top-right of art window
    const lblX = x + CARD_W - 28;
    const lblY = y + 16;
    drawCard(g, lblX - 10, lblY, 20, 62, {
      fill: 'rgba(255, 252, 245, 0.92)',
      stroke: rgba(s.accent, 0.45),
      radius: 5,
      shadow: 0.08,
      lift: 1
    });
    const chars = s.labelZh.split('');
    for (let k = 0; k < chars.length; k++) {
      drawText(g, chars[k], lblX, lblY + 14 + k * 17, {
        size: 12.5,
        weight: 700,
        color: s.accent,
        align: 'center',
        baseline: 'middle',
        serif: true
      });
    }

    // Title & poetic line below artwork
    drawText(g, t(s.titleZh, s.titleEn), 0, y + 145, {
      size: 14.5,
      weight: 700,
      color: PALETTE.ink,
      align: 'center',
      baseline: 'middle',
      serif: true
    });

    // Delicate divider rule
    g.strokeStyle = rgba(s.accent, 0.32);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-36, y + 159);
    g.lineTo(36, y + 159);
    g.stroke();

    const poem = t(s.poemZh, s.poemEn);
    const lines = wrapText(g, poem, CARD_W - 22, 11, true, 500);
    for (let li = 0; li < Math.min(3, lines.length); li++) {
      drawText(g, lines[li], 0, y + 175 + li * 15, {
        size: 11,
        weight: 500,
        color: PALETTE.inkSoft,
        align: 'center',
        baseline: 'middle',
        serif: true
      });
    }

    g.restore();
  }

  function drawStep2(g) {
    // Draw non-selected cards first, then hovered/chosen card on top
    for (let i = 0; i < SEASONS.length; i++) {
      if (i !== hoveredCard && i !== focusedCard && i !== chosenIndex) {
        drawSeasonCard(g, i);
      }
    }
    const topIdx = chosenIndex >= 0 ? chosenIndex : hoveredCard >= 0 ? hoveredCard : focusedCard;
    if (topIdx >= 0) {
      drawSeasonCard(g, topIdx);
    }
  }

  function drawAmbientPetals(g) {
    const hoverOrChosen = chosenIndex >= 0 ? SEASONS[chosenIndex] : hoveredCard >= 0 ? SEASONS[hoveredCard] : null;
    for (let i = 0; i < ambientPetals.length; i++) {
      const p = ambientPetals[i];
      if (hoverOrChosen && hoverOrChosen.id === 'winter') {
        drawSnowflake(g, p.x, p.y, p.size * 0.9, PALETTE.skyDeep, p.rot, p.alpha);
      } else if (hoverOrChosen && hoverOrChosen.id === 'autumn') {
        drawMapleLeaf(g, p.x, p.y, p.size * 0.9, i % 2 === 0 ? PALETTE.coral : PALETTE.gold, p.rot, p.alpha);
      } else if (hoverOrChosen && hoverOrChosen.id === 'summer') {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = p.alpha;
        g.beginPath();
        g.ellipse(0, 0, p.size * 0.55, p.size * 0.95, 0, 0, Math.PI * 2);
        g.fillStyle = i % 2 === 0 ? PALETTE.mint : PALETTE.sakura;
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.7)';
        g.lineWidth = 0.7;
        g.stroke();
        g.restore();
      } else {
        // Subtle sakura petals drifting across the mat
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = p.alpha;
        g.beginPath();
        g.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
        g.fillStyle = i % 3 === 0 ? '#fce9ec' : PALETTE.sakura;
        g.fill();
        g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        g.lineWidth = 0.7;
        g.stroke();
        g.restore();
      }
    }
  }

  // -------------------------------------------------------------------------
  // Main Draw
  // -------------------------------------------------------------------------
  function draw(g) {
    drawPaperBackground(g, MG_W, MG_H, PALETTE.paper);
    drawCornerBranches(g);

    // Subtle background petals behind tea mat
    drawAmbientPetals(g);

    // Bamboo tea mat (prominent in Steps 0 & 1, gently fades in Step 2)
    const matAlpha = step === 2 ? clamp(1 - step3Clock * 2.4, 0, 1) : 1;
    drawTeaMat(g, matAlpha);

    // Shared bowl & tea contents
    drawBowlAndTea(g, globalTime);
    drawRipples(g);

    if (step === 0) {
      drawStep0(g, globalTime);
    } else if (step === 1) {
      drawStep1(g, globalTime);
    } else if (step === 2) {
      drawStep2(g);
    }

    // Steam curls, paper confetti/particles, floating judgment text
    drawSteam(g);
    particles.draw(g);
    floaters.draw(g);

    // Tiny vermilion seal 「茶」 in the bottom-right corner
    drawSeal(g, 720, 392, 28, '茶', PALETTE.vermilion, -0.07, 0.92);
  }

  // -------------------------------------------------------------------------
  // Input Handlers
  // -------------------------------------------------------------------------
  function hitRotatedCard(index, px, py) {
    const cs = cardStates[index];
    if (cs.alpha < 0.2) return false;
    const dx = px - cs.x;
    const dy = py - cs.y;
    const cos = Math.cos(-cs.rot);
    const sin = Math.sin(-cs.rot);
    const lx = (dx * cos - dy * sin) / cs.scale;
    const ly = (dx * sin + dy * cos) / cs.scale;
    return Math.abs(lx) <= CARD_W * 0.5 && Math.abs(ly) <= CARD_H * 0.5;
  }

  function pointerDown(x, y) {
    if (finished) return;

    if (step === 0) {
      if (attempts.length >= 1 && step0Phase === 'ready' && hitRect(useBestBtn, x, y)) {
        ctx.sfx.clack(1.15, 0.14);
        step0Phase = 'advancing';
        step0Timer = 0.65;
        return;
      }
      if (step0Phase === 'ready' || (step0Phase === 'locked' && step0Timer > 0.35)) {
        step0Phase = 'ready';
        waterFill = 0;
        pointerHeld = true;
        startPour();
      }
    } else if (step === 1 && !step1Done) {
      pointerDragging = true;
      prevMoveX = x;
      prevMoveY = y;
      lastMoveTime = globalTime;
      const d = dist(x, y, bowlX, bowlY);
      const maxR = 72;
      if (d > maxR) {
        const sc = maxR / d;
        whiskTargetX = bowlX + (x - bowlX) * sc;
        whiskTargetY = bowlY + (y - bowlY) * sc;
      } else {
        whiskTargetX = x;
        whiskTargetY = y;
      }
    } else if (step === 2 && step3Clock > 0.3 && chosenIndex === -1) {
      // Check top-most hovered card first, then right-to-left
      if (hoveredCard >= 0 && hitRotatedCard(hoveredCard, x, y)) {
        chooseSeason(hoveredCard);
        return;
      }
      for (let i = SEASONS.length - 1; i >= 0; i--) {
        if (hitRotatedCard(i, x, y)) {
          chooseSeason(i);
          return;
        }
      }
    }
  }

  function pointerMove(x, y) {
    if (finished) return;

    if (step === 0) {
      useBestHover = attempts.length >= 1 && step0Phase === 'ready' && hitRect(useBestBtn, x, y);
    } else if (step === 1 && !step1Done) {
      const d = dist(x, y, bowlX, bowlY);
      const insideBowl = d <= 135;
      if (pointerDragging || insideBowl) {
        const maxR = 72;
        if (d > maxR) {
          const sc = maxR / d;
          whiskTargetX = bowlX + (x - bowlX) * sc;
          whiskTargetY = bowlY + (y - bowlY) * sc;
        } else {
          whiskTargetX = x;
          whiskTargetY = y;
        }
        if (prevMoveX !== null) {
          const dtChunk = clamp(globalTime - lastMoveTime, 0.006, 0.05);
          registerWhiskMotion(x - prevMoveX, y - prevMoveY, dtChunk);
        }
        prevMoveX = x;
        prevMoveY = y;
        lastMoveTime = globalTime;
      } else {
        prevMoveX = null;
        prevMoveY = null;
      }
    } else if (step === 2 && chosenIndex === -1) {
      let nextHover = -1;
      if (hoveredCard >= 0 && hitRotatedCard(hoveredCard, x, y)) {
        nextHover = hoveredCard;
      } else {
        for (let i = SEASONS.length - 1; i >= 0; i--) {
          if (hitRotatedCard(i, x, y)) {
            nextHover = i;
            break;
          }
        }
      }
      if (nextHover !== hoveredCard) {
        hoveredCard = nextHover;
        if (nextHover >= 0) {
          focusedCard = nextHover;
          ctx.sfx.tick(0.025);
        }
      }
    }
  }

  function pointerUp() {
    if (finished) return;
    pointerDragging = false;
    prevMoveX = null;
    prevMoveY = null;
    if (pointerHeld) {
      pointerHeld = false;
      if (step === 0 && step0Phase === 'pouring') {
        endPour();
      }
    }
  }

  function keyDown(code) {
    if (finished) return;

    if (step === 0) {
      if (code === 'Space' || code === 'Enter') {
        if (!spaceHeld && (step0Phase === 'ready' || (step0Phase === 'locked' && step0Timer > 0.35))) {
          step0Phase = 'ready';
          waterFill = 0;
          spaceHeld = true;
          startPour();
        }
      }
    } else if (step === 1 && !step1Done) {
      if (keysDown.has(code)) return;
      keysDown.add(code);
      const isLeft = code === 'KeyA' || code === 'ArrowLeft';
      const isRight = code === 'KeyD' || code === 'ArrowRight';
      if (isLeft || isRight) {
        const side = isLeft ? -1 : 1;
        keyStrokeCount++;
        // Oscillate target in a brisk 'W' zigzag across the bowl
        whiskTargetX = bowlX + side * 56;
        whiskTargetY = bowlY + Math.sin(keyStrokeCount * 1.15) * 34;

        if (lastKeySide !== 0 && lastKeySide !== side) {
          applyFrothGain(0.074, 0.85);
          pushSwirl(whiskTargetX, whiskTargetY);
        } else if (lastKeySide === 0) {
          applyFrothGain(0.035, 0.5);
        } else {
          // Pressing same key twice gives tiny stir feedback
          applyFrothGain(0.012, 0.22);
        }
        lastKeySide = side;
      }
    } else if (step === 2 && chosenIndex === -1 && step3Clock > 0.35) {
      if (code === 'Digit1' || code === 'Numpad1') chooseSeason(0);
      else if (code === 'Digit2' || code === 'Numpad2') chooseSeason(1);
      else if (code === 'Digit3' || code === 'Numpad3') chooseSeason(2);
      else if (code === 'Digit4' || code === 'Numpad4') chooseSeason(3);
      else if (code === 'ArrowLeft' || code === 'KeyA') {
        focusedCard = focusedCard < 0 ? 0 : (focusedCard + 3) % 4;
        hoveredCard = focusedCard;
        ctx.sfx.tick(0.025);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        focusedCard = focusedCard < 0 ? 0 : (focusedCard + 1) % 4;
        hoveredCard = focusedCard;
        ctx.sfx.tick(0.025);
      } else if (code === 'Space' || code === 'Enter') {
        if (focusedCard >= 0) {
          chooseSeason(focusedCard);
        } else {
          focusedCard = 0;
          hoveredCard = 0;
          ctx.sfx.tick(0.025);
        }
      }
    }
  }

  function keyUp(code) {
    keysDown.delete(code);
    if (step === 0 && (code === 'Space' || code === 'Enter')) {
      if (spaceHeld) {
        spaceHeld = false;
        if (step0Phase === 'pouring') {
          endPour();
        }
      }
    }
  }

  function destroy() {
    particles.clear();
    keysDown.clear();
  }

  // Initialize Step 0
  enterStep0();

  return {
    update,
    draw,
    pointerDown,
    pointerMove,
    pointerUp,
    keyDown,
    keyUp,
    destroy
  };
}
