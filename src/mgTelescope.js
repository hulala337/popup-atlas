// ============================================================================
// mgTelescope.js — 「云崖远眺 · 千里镜寻踪」 / "Spyglass of the Cliffs"
// Secret alcove mini-game for 云崖鲤鱼旗台 (Koinobori Cliff Belvedere)
// ============================================================================

import {
  MG_W,
  MG_H,
  PALETTE,
  clamp,
  lerp,
  easeOutCubic,
  easeOutBack,
  dist,
  seededRandom,
  rgba,
  drawPaperBackground,
  roundRect,
  drawCard,
  drawText,
  drawButton,
  hitRect,
  watercolorBlob,
  drawSakura,
  drawGinkgoLeaf,
  drawLotusPad,
  drawCrane,
  drawSeal,
  drawRing,
  drawPill,
  createFloaters,
  createParticles,
  drawHillBand
} from './mgKit.js';

const PANO_W = 2200;
const PANO_H = 900;

const VIEW_X = 12;
const VIEW_Y = 38;
const VIEW_W = 736;
const VIEW_H = Math.round((VIEW_W / PANO_W) * PANO_H); // 301
const VIEW_SCALE = VIEW_W / PANO_W;

const LENS_R = 146;
const LENS_ZOOM = 2.2;
const LENS_SCALE = VIEW_SCALE * LENS_ZOOM;

const GAME_DURATION = 70;
const HINT_DELAY = 12;
const CATCH_RADIUS_PANO = 32;

const CARD_W = 112;
const CARD_H = 86;
const CARD_GAP = 11;
const CARD_STRIP_Y = 358;
const CARD_STRIP_X = (MG_W - (CARD_W * 6 + CARD_GAP * 5)) / 2;

const TARGET_DEFS = [
  {
    id: 'crane',
    zh: '白鹤',
    en: 'White Crane',
    px: 460,
    py: 234,
    scale: 1.05
  },
  {
    id: 'whale',
    zh: '纸鲸',
    en: 'Paper Whale',
    px: 1282,
    py: 118,
    scale: 1.12
  },
  {
    id: 'fox',
    zh: '红狐',
    en: 'Red Fox',
    px: 346,
    py: 668,
    scale: 0.92
  },
  {
    id: 'koinobori',
    zh: '鲤鱼旗',
    en: 'Koinobori',
    px: 1146,
    py: 584,
    scale: 1.04
  },
  {
    id: 'traveler',
    zh: '迷途旅人',
    en: 'Lantern Traveler',
    px: 816,
    py: 454,
    scale: 0.96
  },
  {
    id: 'kite',
    zh: '纸鸢',
    en: 'Diamond Kite',
    px: 1835,
    py: 454,
    scale: 1.02
  }
];

// ---------------------------------------------------------------------------
// Deterministic ridge elevation helper
// ---------------------------------------------------------------------------
function evalRidge(x, baseY, amp, freq, p1, p2, dipFn = null) {
  let y =
    baseY -
    Math.sin(x * freq + p1) * amp -
    Math.sin(x * freq * 2.13 + p2) * amp * 0.4 -
    Math.cos(x * freq * 0.54 + p1 * 0.6) * amp * 0.32;
  if (dipFn) y += dipFn(x);
  return y;
}

function gaussian(x, center, width) {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

// ---------------------------------------------------------------------------
// Shared Target Drawers (used in panorama AND silhouette/colored cards)
// ---------------------------------------------------------------------------
function drawTargetArtwork(g, id, x, y, s, silhouette = false) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  const silFill = 'rgba(62, 76, 70, 0.52)';
  const silFillSoft = 'rgba(62, 76, 70, 0.34)';
  const silEdge = 'rgba(255, 255, 255, 0.6)';

  if (id === 'crane') {
    if (silhouette) {
      drawCrane(g, 0, 2, 16, silFill, 0.2, 0.9);
    } else {
      drawCrane(g, 0, 2, 16, '#fffdf9', 0.25, 1);
      // Red crown accent (tancho) and subtle beak tip
      g.fillStyle = PALETTE.vermilion;
      g.beginPath();
      g.arc(14.6, -5.6, 1.8, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = PALETTE.ink;
      g.beginPath();
      g.arc(16.8, -6.2, 0.9, 0, Math.PI * 2);
      g.fill();
    }
  } else if (id === 'whale') {
    g.save();
    g.rotate(-0.08);
    // Tail fluke
    g.beginPath();
    g.moveTo(13, 0);
    g.lineTo(22, -7);
    g.lineTo(19, 0);
    g.lineTo(22, 6);
    g.closePath();
    g.fillStyle = silhouette ? silFillSoft : '#6f9cb6';
    g.fill();
    g.strokeStyle = silhouette ? silEdge : 'rgba(255,255,255,0.88)';
    g.lineWidth = 1;
    g.stroke();

    // Whale origami body (back)
    g.beginPath();
    g.moveTo(-18, 2);
    g.quadraticCurveTo(-15, -10, 0, -10);
    g.quadraticCurveTo(10, -10, 15, 0);
    g.lineTo(2, 4);
    g.closePath();
    g.fillStyle = silhouette ? silFill : '#7ba6bf';
    g.fill();
    g.stroke();

    // Cream pleated belly
    g.beginPath();
    g.moveTo(-18, 2);
    g.lineTo(2, 4);
    g.lineTo(15, 0);
    g.quadraticCurveTo(5, 8, -10, 7);
    g.closePath();
    g.fillStyle = silhouette ? silFillSoft : '#f7f1e6';
    g.fill();
    g.stroke();

    if (!silhouette) {
      // Origami crease lines
      g.strokeStyle = 'rgba(72, 102, 122, 0.35)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(-8, -8);
      g.lineTo(-4, 4);
      g.moveTo(2, -9);
      g.lineTo(4, 3);
      g.stroke();
      // Eye
      g.fillStyle = PALETTE.ink;
      g.beginPath();
      g.arc(-11, -1.5, 1.2, 0, Math.PI * 2);
      g.fill();
      // Tiny paper blow droplets
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath();
      g.arc(-10, -13, 1.4, 0, Math.PI * 2);
      g.arc(-6, -15, 1.1, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  } else if (id === 'fox') {
    // Fluffy tail
    g.beginPath();
    g.moveTo(4, 9);
    g.quadraticCurveTo(17, 7, 17, -4);
    g.quadraticCurveTo(13, -8, 9, -2);
    g.quadraticCurveTo(9, 4, 3, 6);
    g.closePath();
    g.fillStyle = silhouette ? silFillSoft : PALETTE.coral;
    g.fill();
    g.strokeStyle = silhouette ? silEdge : 'rgba(255,255,255,0.9)';
    g.lineWidth = 1;
    g.stroke();

    if (!silhouette) {
      // White tail tip
      g.beginPath();
      g.moveTo(13, -4.5);
      g.quadraticCurveTo(17, -6.5, 16.8, -1.5);
      g.lineTo(11.5, -1);
      g.closePath();
      g.fillStyle = '#fff9f0';
      g.fill();
    }

    // Sitting folded body
    g.beginPath();
    g.moveTo(-7, 10);
    g.lineTo(-4, -1);
    g.lineTo(4, -1);
    g.lineTo(8, 10);
    g.closePath();
    g.fillStyle = silhouette ? silFill : '#d9583e';
    g.fill();
    g.stroke();

    if (!silhouette) {
      // Cream chest triangle
      g.beginPath();
      g.moveTo(-3, 0);
      g.lineTo(3, 0);
      g.lineTo(0, 9);
      g.closePath();
      g.fillStyle = '#fbf4e7';
      g.fill();
    }

    // Ears
    g.fillStyle = silhouette ? silFill : '#cb4b33';
    g.beginPath();
    g.moveTo(-7, -6);
    g.lineTo(-9, -15);
    g.lineTo(-2, -9);
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(2, -9);
    g.lineTo(7, -15);
    g.lineTo(7, -6);
    g.closePath();
    g.fill();
    g.stroke();

    // Origami diamond head
    g.beginPath();
    g.moveTo(-8, -7);
    g.lineTo(0, -10);
    g.lineTo(8, -7);
    g.lineTo(0, 2);
    g.closePath();
    g.fillStyle = silhouette ? silFill : '#e4674c';
    g.fill();
    g.stroke();

    if (!silhouette) {
      // Cream cheeks & eyes/nose
      g.fillStyle = '#fbf4e7';
      g.beginPath();
      g.moveTo(-7.2, -6.5);
      g.lineTo(-2, -3);
      g.lineTo(0, 1.5);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(7.2, -6.5);
      g.lineTo(2, -3);
      g.lineTo(0, 1.5);
      g.closePath();
      g.fill();
      g.fillStyle = PALETTE.ink;
      g.beginPath();
      g.arc(0, 1.3, 1.2, 0, Math.PI * 2);
      g.arc(-3.2, -5.2, 0.9, 0, Math.PI * 2);
      g.arc(3.2, -5.2, 0.9, 0, Math.PI * 2);
      g.fill();
    }
  } else if (id === 'koinobori') {
    // Slender bamboo pole
    g.strokeStyle = silhouette ? silFill : PALETTE.bark;
    g.lineWidth = 2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-10, 18);
    g.lineTo(-10, -18);
    g.stroke();

    // Top pinwheel
    g.fillStyle = silhouette ? silFill : PALETTE.gold;
    g.beginPath();
    g.arc(-10, -19.5, 2.3, 0, Math.PI * 2);
    g.fill();

    // Two fluttering carp windsocks
    const drawCarp = (cy, len, h, bodyCol, stripeCol) => {
      g.save();
      g.translate(-10, cy);
      // String
      g.strokeStyle = silhouette ? silFillSoft : 'rgba(90, 75, 58, 0.7)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(4, -1);
      g.stroke();

      // Carp body + forked tail
      g.beginPath();
      g.moveTo(4, -h * 0.55);
      g.quadraticCurveTo(4 + len * 0.5, -h, 4 + len * 0.85, -h * 0.35);
      g.lineTo(4 + len, -h * 0.7);
      g.lineTo(4 + len * 0.88, 0);
      g.lineTo(4 + len, h * 0.65);
      g.lineTo(4 + len * 0.85, h * 0.35);
      g.quadraticCurveTo(4 + len * 0.45, h * 0.8, 4, h * 0.55);
      g.closePath();
      g.fillStyle = silhouette ? silFill : bodyCol;
      g.fill();
      g.strokeStyle = silhouette ? silEdge : 'rgba(255,255,255,0.9)';
      g.lineWidth = 0.9;
      g.stroke();

      if (!silhouette) {
        // Scale stripe + eye
        g.strokeStyle = stripeCol;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(9, 0, h * 0.42, -0.9, 0.9);
        g.arc(13, 0, h * 0.38, -0.8, 0.8);
        g.stroke();
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(6.8, -h * 0.12, 1.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = PALETTE.ink;
        g.beginPath();
        g.arc(7, -h * 0.12, 0.8, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    };

    drawCarp(-11, 24, 5.6, PALETTE.vermilion, '#fde8db');
    drawCarp(1, 20, 4.6, PALETTE.teal, '#e6f7f5');
  } else if (id === 'traveler') {
    // Walking staff
    g.strokeStyle = silhouette ? silFill : PALETTE.bark;
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-7, -3);
    g.lineTo(-10, 14);
    g.stroke();

    // Cloak body
    g.beginPath();
    g.moveTo(-4, -5);
    g.lineTo(4, -5);
    g.lineTo(7, 13);
    g.lineTo(-6, 13);
    g.closePath();
    g.fillStyle = silhouette ? silFill : '#496b6d';
    g.fill();
    g.strokeStyle = silhouette ? silEdge : 'rgba(255,255,255,0.85)';
    g.lineWidth = 0.9;
    g.stroke();

    // Conical bamboo hat (kasa)
    g.beginPath();
    g.moveTo(-10, -5);
    g.lineTo(0, -13);
    g.lineTo(10, -5);
    g.closePath();
    g.fillStyle = silhouette ? silFill : '#e6c583';
    g.fill();
    g.stroke();

    // Extended lantern pole + glowing paper lantern
    g.strokeStyle = silhouette ? silFill : PALETTE.bark;
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(4, 0);
    g.lineTo(11, -3);
    g.lineTo(11, 1);
    g.stroke();

    if (!silhouette) {
      g.fillStyle = 'rgba(242, 169, 124, 0.35)';
      g.beginPath();
      g.arc(11, 5, 6.2, 0, Math.PI * 2);
      g.fill();
    }
    roundRect(g, 8.2, 1, 5.6, 7.6, 2.5);
    g.fillStyle = silhouette ? silFillSoft : '#f5b358';
    g.fill();
    g.strokeStyle = silhouette ? silEdge : '#d45145';
    g.lineWidth = 0.8;
    g.stroke();
    if (!silhouette) {
      g.fillStyle = PALETTE.ink;
      g.fillRect(9.2, 0.6, 3.6, 1.2);
      g.fillRect(9.2, 8.2, 3.6, 1.2);
    }
  } else if (id === 'kite') {
    // Fluttering tail ribbon
    g.strokeStyle = silhouette ? silFillSoft : PALETTE.coral;
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-2, 10);
    g.bezierCurveTo(-10, 14, -4, 21, -13, 24);
    g.stroke();
    // Little tail bows
    if (!silhouette) {
      g.fillStyle = PALETTE.gold;
      g.beginPath();
      g.arc(-7, 15.5, 1.8, 0, Math.PI * 2);
      g.arc(-10, 22, 1.6, 0, Math.PI * 2);
      g.fill();
    }

    g.save();
    g.translate(1, -2);
    g.rotate(0.28);
    // Diamond body
    const drawQuad = (pts, col) => {
      g.beginPath();
      pts.forEach(([px, py], idx) => (idx === 0 ? g.moveTo(px, py) : g.lineTo(px, py)));
      g.closePath();
      g.fillStyle = silhouette ? silFill : col;
      g.fill();
    };
    drawQuad([[0, -14], [10, -2], [0, -2]], PALETTE.coral);
    drawQuad([[0, -14], [-10, -2], [0, -2]], PALETTE.butter);
    drawQuad([[0, -2], [10, -2], [0, 14]], PALETTE.apricot);
    drawQuad([[0, -2], [-10, -2], [0, 14]], PALETTE.coral);

    // Crisp cut outline
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(10, -2);
    g.lineTo(0, 14);
    g.lineTo(-10, -2);
    g.closePath();
    g.strokeStyle = silhouette ? silEdge : 'rgba(255,255,255,0.92)';
    g.lineWidth = 1.2;
    g.stroke();

    if (!silhouette) {
      // Bamboo cross spars
      g.strokeStyle = 'rgba(110, 74, 42, 0.65)';
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(0, -13.5);
      g.lineTo(0, 13.5);
      g.moveTo(-9.5, -2);
      g.lineTo(9.5, -2);
      g.stroke();
    }
    g.restore();
  }

  g.restore();
}

// ---------------------------------------------------------------------------
// Panorama Painting Helpers (executed ONCE at creation)
// ---------------------------------------------------------------------------
function drawPaperCloud(g, x, y, scale, seed) {
  const rnd = seededRandom(seed);
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  const lobes = 5 + Math.floor(rnd() * 3);
  const w = 130 + rnd() * 60;
  g.beginPath();
  g.moveTo(-w * 0.52, 12);
  g.quadraticCurveTo(-w * 0.58, -4, -w * 0.34, -10);
  for (let i = 0; i < lobes; i++) {
    const t = i / (lobes - 1);
    const lx = lerp(-w * 0.34, w * 0.36, t);
    const r = 18 + Math.sin(t * Math.PI) * 16 + rnd() * 8;
    const ly = -12 - Math.sin(t * Math.PI) * 18;
    g.quadraticCurveTo(lx - r * 0.35, ly - r * 0.75, lx + r * 0.45, ly);
  }
  g.quadraticCurveTo(w * 0.6, -2, w * 0.52, 12);
  g.closePath();

  g.save();
  g.shadowColor = 'rgba(72, 98, 114, 0.14)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  const grad = g.createLinearGradient(0, -34, 0, 14);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.7, '#faf5ea');
  grad.addColorStop(1, '#ece7dc');
  g.fillStyle = grad;
  g.fill();
  g.restore();

  g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  g.lineWidth = 1.8;
  g.stroke();
  g.restore();
}

function drawRidgeLayer(g, ridgeFn, colorTop, colorBot, seed, opts = {}) {
  const { creaseColor = 'rgba(255,255,255,0.16)', shadowAlpha = 0.16, edgeWidth = 2.2 } = opts;
  const rnd = seededRandom(seed);

  g.save();
  g.beginPath();
  g.moveTo(0, PANO_H);
  for (let x = 0; x <= PANO_W; x += 10) {
    g.lineTo(x, ridgeFn(x));
  }
  g.lineTo(PANO_W, PANO_H);
  g.closePath();

  const grad = g.createLinearGradient(0, 160, 0, PANO_H);
  grad.addColorStop(0, colorTop);
  grad.addColorStop(1, colorBot);

  g.save();
  g.fillStyle = grad;
  g.shadowColor = `rgba(38, 56, 52, ${shadowAlpha})`;
  g.shadowBlur = 12;
  g.shadowOffsetY = -3;
  g.fill();
  g.restore();

  // Subtle folded-paper mountain slope shading inside clipped ridge
  g.save();
  g.clip();
  for (let x = 60; x < PANO_W - 60; x += 140 + rnd() * 110) {
    const ry = ridgeFn(x);
    g.beginPath();
    g.moveTo(x, ry);
    g.lineTo(x + 90 + rnd() * 80, ry + 180);
    g.lineTo(x - 10, ry + 180);
    g.closePath();
    g.fillStyle = creaseColor;
    g.fill();
  }
  g.restore();

  // Crisp white paper-cut top edge
  g.beginPath();
  for (let x = 0; x <= PANO_W; x += 10) {
    const yy = ridgeFn(x);
    if (x === 0) g.moveTo(x, yy);
    else g.lineTo(x, yy);
  }
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = edgeWidth;
  g.stroke();
  g.restore();
}

function drawPineTree(g, x, y, s, colDark, colLight) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = PALETTE.bark;
  g.fillRect(-2.5, -6, 5, 10);

  for (let tier = 0; tier < 3; tier++) {
    const ty = -6 - tier * 10;
    const tw = 16 - tier * 3.5;
    const th = 16 - tier * 2;
    g.beginPath();
    g.moveTo(0, ty - th);
    g.lineTo(tw, ty);
    g.quadraticCurveTo(0, ty + 3, -tw, ty);
    g.closePath();
    g.fillStyle = tier === 2 ? colLight : colDark;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 1;
    g.stroke();
  }
  g.restore();
}

function drawSakuraTree(g, x, y, s, seed) {
  const rnd = seededRandom(seed);
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  g.strokeStyle = '#755346';
  g.lineWidth = 4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 6);
  g.quadraticCurveTo(-2, -10, 0, -22);
  g.moveTo(0, -10);
  g.lineTo(-10, -20);
  g.moveTo(0, -13);
  g.lineTo(11, -21);
  g.stroke();

  const puffs = [
    [-11, -22, 12, PALETTE.sakura],
    [11, -23, 13, PALETTE.sakura],
    [0, -29, 15, '#fad0d8'],
    [-3, -18, 10, PALETTE.sakuraDeep]
  ];
  for (const [px, py, pr, col] of puffs) {
    g.beginPath();
    g.arc(px, py, pr, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.82)';
    g.lineWidth = 1.1;
    g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    drawSakura(g, (rnd() - 0.5) * 26, -24 + (rnd() - 0.5) * 14, 3.2, '#fff7f8', rnd() * 6, 0.9);
  }
  g.restore();
}

function drawGinkgoTree(g, x, y, s, seed) {
  const rnd = seededRandom(seed);
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  g.strokeStyle = PALETTE.bark;
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, 6);
  g.lineTo(0, -20);
  g.stroke();

  const puffs = [
    [-9, -20, 11, PALETTE.gold],
    [9, -19, 11, PALETTE.butter],
    [0, -28, 14, '#f8dc82']
  ];
  for (const [px, py, pr, col] of puffs) {
    g.beginPath();
    g.arc(px, py, pr, 0, Math.PI * 2);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 1.1;
    g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    drawGinkgoLeaf(g, (rnd() - 0.5) * 22, -24 + (rnd() - 0.5) * 12, 4.2, '#fff3bf', (rnd() - 0.5) * 1.4, 0.85);
  }
  g.restore();
}

function drawPagoda(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  // Stone base
  g.fillStyle = '#d8d0c0';
  g.fillRect(-20, -6, 40, 8);
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 1;
  g.strokeRect(-20, -6, 40, 8);

  // 5 tiers
  for (let i = 0; i < 5; i++) {
    const ty = -6 - i * 11;
    const wallW = 24 - i * 3.2;
    const roofW = 36 - i * 4.2;

    g.fillStyle = '#fbf5e9';
    g.fillRect(-wallW / 2, ty - 7, wallW, 7);
    g.fillStyle = 'rgba(65, 52, 44, 0.35)';
    g.fillRect(-2, ty - 5, 4, 5);

    g.beginPath();
    g.moveTo(-roofW / 2, ty - 7);
    g.quadraticCurveTo(-roofW * 0.25, ty - 9, 0, ty - 13);
    g.quadraticCurveTo(roofW * 0.25, ty - 9, roofW / 2, ty - 7);
    g.lineTo(roofW * 0.44, ty - 5.5);
    g.lineTo(-roofW * 0.44, ty - 5.5);
    g.closePath();
    g.fillStyle = i % 2 === 0 ? PALETTE.coral : '#cc5440';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 0.9;
    g.stroke();
  }

  // Spire (sorin)
  g.strokeStyle = PALETTE.goldDeep;
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(0, -63);
  g.lineTo(0, -78);
  g.stroke();
  g.fillStyle = PALETTE.gold;
  g.beginPath();
  g.arc(0, -78, 2, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawWindmill(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);

  // Cream tower
  g.beginPath();
  g.moveTo(-14, 0);
  g.lineTo(-10, -40);
  g.lineTo(10, -40);
  g.lineTo(14, 0);
  g.closePath();
  g.fillStyle = '#faf3e5';
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.2;
  g.stroke();

  // Door & window
  roundRect(g, -4, -13, 8, 13, 4);
  g.fillStyle = PALETTE.bark;
  g.fill();
  g.fillStyle = '#5f7b7a';
  g.beginPath();
  g.arc(0, -25, 3, 0, Math.PI * 2);
  g.fill();

  // Coral domed cap
  g.beginPath();
  g.moveTo(-12, -40);
  g.quadraticCurveTo(0, -56, 12, -40);
  g.closePath();
  g.fillStyle = PALETTE.coral;
  g.fill();
  g.stroke();

  // 4 lattice sails
  g.save();
  g.translate(0, -38);
  g.rotate(0.45);
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 2);
    g.strokeStyle = PALETTE.bark;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -34);
    g.stroke();
    g.fillStyle = 'rgba(255, 252, 245, 0.88)';
    g.strokeStyle = 'rgba(140, 101, 68, 0.6)';
    g.lineWidth = 0.8;
    g.fillRect(1.5, -33, 8, 23);
    g.strokeRect(1.5, -33, 8, 23);
    g.restore();
  }
  g.fillStyle = PALETTE.gold;
  g.beginPath();
  g.arc(0, 0, 2.8, 0, Math.PI * 2);
  g.fill();
  g.restore();

  g.restore();
}

function drawHouse(g, x, y, w, h, roofCol, seed) {
  const rnd = seededRandom(seed);
  g.save();
  g.translate(x, y);

  // Soft shadow
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.16)';
  g.shadowBlur = 6;
  g.shadowOffsetY = 3;
  g.fillStyle = '#faf4e6';
  g.fillRect(-w / 2, -h, w, h);
  g.restore();

  // Timber frame & windows
  g.strokeStyle = 'rgba(130, 96, 66, 0.45)';
  g.lineWidth = 1;
  g.strokeRect(-w / 2, -h, w, h);
  const winCount = w > 28 ? 2 : 1;
  for (let i = 0; i < winCount; i++) {
    const wx = winCount === 1 ? -3 : (i === 0 ? -w * 0.28 : w * 0.12);
    g.fillStyle = rnd() > 0.3 ? '#596d6c' : '#e8b667';
    g.fillRect(wx, -h * 0.65, 6, 6);
  }

  // Pitched coral roof
  g.beginPath();
  g.moveTo(-w * 0.64, -h + 2);
  g.lineTo(-w * 0.3, -h - h * 0.56);
  g.lineTo(w * 0.3, -h - h * 0.56);
  g.lineTo(w * 0.64, -h + 2);
  g.closePath();
  g.fillStyle = roofCol;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.2;
  g.stroke();

  // White roof ridge line
  g.beginPath();
  g.moveTo(-w * 0.3, -h - h * 0.56);
  g.lineTo(w * 0.3, -h - h * 0.56);
  g.stroke();

  g.restore();
}

function drawTerracedFields(g, seed) {
  const rnd = seededRandom(seed);
  const bands = [
    { y0: 578, x0: 85, x1: 660, col: '#b7ce8b', wall: '#efe6d2' },
    { y0: 612, x0: 60, x1: 690, col: '#e8cd82', wall: '#efe6d2' },
    { y0: 646, x0: 45, x1: 650, col: '#95cbc4', wall: '#f4ede0' },
    { y0: 682, x0: 40, x1: 620, col: '#d8bf76', wall: '#efe6d2' },
    { y0: 718, x0: 55, x1: 560, col: '#a9c77f', wall: '#efe6d2' },
    { y0: 754, x0: 90, x1: 495, col: '#8ac5be', wall: '#f4ede0' }
  ];

  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    const phase = rnd() * 4;
    g.save();
    g.beginPath();
    g.moveTo(b.x0, b.y0 + 44);
    for (let x = b.x0; x <= b.x1; x += 18) {
      const yy = b.y0 + Math.sin(x * 0.014 + phase) * 9 + (x - b.x0) * 0.04;
      g.lineTo(x, yy);
    }
    g.lineTo(b.x1, b.y0 + 55);
    g.closePath();

    // Retaining wall base shadow
    g.shadowColor = 'rgba(42, 56, 48, 0.14)';
    g.shadowBlur = 7;
    g.shadowOffsetY = -2;
    g.fillStyle = b.col;
    g.fill();
    g.restore();

    // Crisp cream terrace lip
    g.save();
    g.beginPath();
    for (let x = b.x0; x <= b.x1; x += 18) {
      const yy = b.y0 + Math.sin(x * 0.014 + phase) * 9 + (x - b.x0) * 0.04;
      if (x === b.x0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.strokeStyle = b.wall;
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();

    // Tiny crop tufts on alternating bands
    if (i % 2 === 0 || i === 1) {
      g.strokeStyle = 'rgba(78, 108, 62, 0.35)';
      g.lineWidth = 1;
      for (let tx = b.x0 + 36; tx < b.x1 - 36; tx += 26 + Math.floor(rnd() * 14)) {
        const ty = b.y0 + 14 + Math.sin(tx * 0.014 + phase) * 9 + (tx - b.x0) * 0.04;
        g.beginPath();
        g.moveTo(tx, ty);
        g.lineTo(tx - 2, ty - 5);
        g.moveTo(tx, ty);
        g.lineTo(tx + 2, ty - 5);
        g.stroke();
      }
    }
  }
}

function drawLakeAndShore(g, cx, cy, rx, ry, seed) {
  const rnd = seededRandom(seed);
  g.save();

  // Stepped cream-sand shore shelf
  g.beginPath();
  g.ellipse(cx, cy + 4, rx + 20, ry + 11, 0, 0, Math.PI * 2);
  g.fillStyle = '#efe5cf';
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 2;
  g.stroke();

  // Water gradient
  g.beginPath();
  g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  const wGrad = g.createLinearGradient(cx, cy - ry, cx, cy + ry);
  wGrad.addColorStop(0, '#52a7aa');
  wGrad.addColorStop(0.55, '#72c5c2');
  wGrad.addColorStop(1, '#9cdad3');
  g.fillStyle = wGrad;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 2.2;
  g.stroke();

  // Gentle water ripple strokes inside lake
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const lx = cx + (rnd() - 0.5) * rx * 1.4;
    const ly = cy + (rnd() - 0.5) * ry * 1.3;
    const lw = 16 + rnd() * 28;
    g.beginPath();
    g.moveTo(lx - lw / 2, ly);
    g.lineTo(lx + lw / 2, ly);
    g.stroke();
  }
  g.restore();

  // Lotus pads
  const pads = [
    [cx - 110, cy + 16, 10],
    [cx - 92, cy + 25, 8],
    [cx - 75, cy + 14, 9],
    [cx + 115, cy - 10, 9],
    [cx + 132, cy - 2, 7.5]
  ];
  for (const [px, py, pr] of pads) {
    drawLotusPad(g, px, py, pr, PALETTE.matcha, rnd() * Math.PI * 2, 0.92);
  }

  // Tiny wooden pier & paper skiff
  g.fillStyle = PALETTE.barkLight;
  g.fillRect(cx - 178, cy - 6, 32, 6);
  g.strokeStyle = PALETTE.bark;
  g.lineWidth = 1;
  g.strokeRect(cx - 178, cy - 6, 32, 6);

  // Paper boat
  g.save();
  g.translate(cx + 38, cy + 14);
  g.beginPath();
  g.moveTo(-14, 0);
  g.lineTo(14, 0);
  g.lineTo(9, 6);
  g.lineTo(-9, 6);
  g.closePath();
  g.fillStyle = '#fff9f0';
  g.fill();
  g.strokeStyle = PALETTE.bark;
  g.lineWidth = 1;
  g.stroke();
  g.beginPath();
  g.moveTo(-6, 0);
  g.lineTo(0, -10);
  g.lineTo(7, 0);
  g.closePath();
  g.fillStyle = PALETTE.coral;
  g.fill();
  g.restore();

  g.restore();
}

function drawWindingRiver(g) {
  const pathPoints = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(1645, 650);
    ctx.bezierCurveTo(1530, 710, 1410, 690, 1270, 738);
    ctx.bezierCurveTo(1110, 792, 1005, 730, 865, 772);
    ctx.bezierCurveTo(705, 822, 520, 795, 360, 855);
    ctx.bezierCurveTo(255, 892, 165, 882, 70, 910);
  };

  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Outer stepped sand bank
  pathPoints(g);
  g.strokeStyle = '#efe5cf';
  g.lineWidth = 86;
  g.stroke();

  // Crisp paper-cut outer rim
  pathPoints(g);
  g.strokeStyle = 'rgba(255,255,255,0.88)';
  g.lineWidth = 82;
  g.stroke();

  // Inner deeper earth bank
  pathPoints(g);
  g.strokeStyle = '#dfd0b4';
  g.lineWidth = 66;
  g.stroke();

  // Turquoise shallow edge
  pathPoints(g);
  g.strokeStyle = '#8ad6cf';
  g.lineWidth = 54;
  g.stroke();

  // Deep turquoise core
  pathPoints(g);
  g.strokeStyle = '#4ea6a8';
  g.lineWidth = 38;
  g.stroke();

  // Sparkling current ribbon
  pathPoints(g);
  g.strokeStyle = 'rgba(255,255,255,0.45)';
  g.lineWidth = 3;
  g.setLineDash([18, 22]);
  g.stroke();
  g.setLineDash([]);

  // Arched wooden bridge across bend
  g.save();
  g.translate(936, 756);
  g.rotate(-0.18);
  g.beginPath();
  g.moveTo(-34, 10);
  g.quadraticCurveTo(0, -14, 34, 10);
  g.lineTo(34, 17);
  g.quadraticCurveTo(0, -6, -34, 17);
  g.closePath();
  g.fillStyle = PALETTE.barkLight;
  g.fill();
  g.strokeStyle = '#fff9f0';
  g.lineWidth = 1.2;
  g.stroke();
  // Coral bridge railing
  g.strokeStyle = PALETTE.coral;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-32, 6);
  g.quadraticCurveTo(0, -18, 32, 6);
  g.stroke();
  g.restore();

  g.restore();
}

function buildPanoramaCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = PANO_W;
  canvas.height = PANO_H;
  const g = canvas.getContext('2d');
  const rnd = seededRandom(42.19);

  // 1. Soft watercolor sky gradient
  const skyGrad = g.createLinearGradient(0, 0, 0, 520);
  skyGrad.addColorStop(0, '#cce3ef');
  skyGrad.addColorStop(0.5, '#e2efe9');
  skyGrad.addColorStop(1, '#faf2e0');
  g.fillStyle = skyGrad;
  g.fillRect(0, 0, PANO_W, PANO_H);

  // Subtle watercolor sky washes
  for (let i = 0; i < 16; i++) {
    watercolorBlob(
      g,
      rnd() * PANO_W,
      40 + rnd() * 260,
      90 + rnd() * 140,
      i % 2 === 0 ? PALETTE.sky : '#f8e6d2',
      0.16,
      10 + i * 3.1
    );
  }

  // Layered paper-cut sun disc (left-center)
  const sunX = 610;
  const sunY = 128;
  for (let r = 82; r >= 34; r -= 24) {
    g.beginPath();
    g.arc(sunX, sunY, r, 0, Math.PI * 2);
    g.fillStyle = r === 34 ? '#fff6dc' : 'rgba(255, 244, 214, 0.35)';
    g.fill();
  }

  // 2. Back paper-cut clouds
  const cloudSpots = [
    [220, 96, 1.05],
    [480, 74, 0.85],
    [880, 118, 1.15],
    [1250, 128, 1.25],
    [1560, 84, 0.92],
    [1940, 110, 1.18],
    [1060, 178, 0.78],
    [1740, 170, 0.88]
  ];
  cloudSpots.forEach(([cx, cy, cs], idx) => {
    drawPaperCloud(g, cx, cy, cs, 100 + idx * 7.3);
  });

  // Target #2: 纸鲸 (Paper Whale) nestled among upper clouds
  const whaleT = TARGET_DEFS[1];
  drawTargetArtwork(g, whaleT.id, whaleT.px, whaleT.py, whaleT.scale, false);
  // Small foreground cloud wisp beneath whale so it integrates naturally
  drawPaperCloud(g, 1335, 160, 0.58, 207);

  // 3. Five layered pastel mountain ridges
  const ridge1 = (x) => evalRidge(x, 245, 42, 0.0046, 0.7, 2.3);
  const ridge2 = (x) =>
    evalRidge(x, 336, 36, 0.0052, 2.1, 0.9, (xx) => -gaussian(xx, 1690, 110) * 32);
  const ridge3 = (x) =>
    evalRidge(x, 424, 30, 0.0048, 3.8, 1.4, (xx) => gaussian(xx, 820, 180) * 18);
  const ridge4 = (x) =>
    evalRidge(
      x,
      540,
      26,
      0.0044,
      1.2,
      4.5,
      (xx) => -gaussian(xx, 1445, 95) * 24 + gaussian(xx, 1780, 260) * 36
    );

  drawRidgeLayer(g, ridge1, '#c3d7e4', '#d9e7ee', 31, { shadowAlpha: 0.12 });

  // Target #1: 白鹤 (White Crane) gliding in the misty air between Ridge 1 & 2
  const craneT = TARGET_DEFS[0];
  drawTargetArtwork(g, craneT.id, craneT.px, craneT.py, craneT.scale, false);

  drawRidgeLayer(g, ridge2, '#9ec4ba', '#b7d7ce', 47, { shadowAlpha: 0.14 });

  // Distant 5-tier pagoda perched on Ridge 2 summit at x = 1690
  drawPagoda(g, 1690, ridge2(1690) + 6, 0.95);
  // Pine silhouettes near pagoda ridge
  drawPineTree(g, 1632, ridge2(1632) + 8, 0.75, '#689388', '#83ae9f');
  drawPineTree(g, 1744, ridge2(1744) + 8, 0.7, '#689388', '#83ae9f');

  drawRidgeLayer(g, ridge3, '#7ca99a', '#96bfb0', 63, { shadowAlpha: 0.16 });

  // Winding mountain path on Ridge 3 slope (x = 640..955)
  g.save();
  g.beginPath();
  g.moveTo(645, ridge3(645) + 28);
  g.bezierCurveTo(715, 432, 770, 472, 816, 466);
  g.bezierCurveTo(868, 458, 905, 492, 958, 512);
  g.strokeStyle = '#efe2c7';
  g.lineWidth = 14;
  g.lineCap = 'round';
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Pine grove along left shoulder of Ridge 3
  for (let i = 0; i < 10; i++) {
    const px = 470 + i * 24 + (rnd() - 0.5) * 10;
    const py = ridge3(px) + 18 + (i % 3) * 10;
    drawPineTree(g, px, py, 0.78 + rnd() * 0.28, '#4f7c6e', '#6d9b8b');
  }
  drawPineTree(g, 766, 468, 0.75, '#4f7c6e', '#6d9b8b');

  // Target #5: 迷途旅人 (Lantern Traveler) on the mountain path
  const travT = TARGET_DEFS[4];
  drawTargetArtwork(g, travT.id, travT.px, travT.py, travT.scale, false);

  // Ridge 4 (sunlit matcha-meadow)
  drawRidgeLayer(g, ridge4, '#9dbb7f', '#b8d097', 89, { shadowAlpha: 0.16 });

  // Target #6: 纸鸢 (Diamond Kite) soaring above the lake with faint tether
  const kiteT = TARGET_DEFS[5];
  g.save();
  g.strokeStyle = 'rgba(110, 96, 78, 0.28)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(kiteT.px + 2, kiteT.py + 8);
  g.quadraticCurveTo(1805, 515, 1768, 560);
  g.stroke();
  g.restore();
  drawTargetArtwork(g, kiteT.id, kiteT.px, kiteT.py, kiteT.scale, false);

  // Hillside Windmill on Ridge 4 knoll (x = 1445)
  drawWindmill(g, 1445, ridge4(1445) + 10, 1.0);

  // Sakura grove (between village & windmill)
  const sakuraCoords = [
    [1318, 536, 0.85],
    [1352, 548, 0.96],
    [1385, 534, 0.82],
    [1404, 560, 0.78]
  ];
  sakuraCoords.forEach(([sx, sy, ss], i) => drawSakuraTree(g, sx, sy, ss, 300 + i * 5));

  // Ginkgo grove east of the lake
  const ginkgoCoords = [
    [2018, 548, 0.92],
    [2054, 562, 1.04],
    [2088, 545, 0.88],
    [2124, 568, 0.96]
  ];
  ginkgoCoords.forEach(([gx, gy, gs], i) => drawGinkgoTree(g, gx, gy, gs, 500 + i * 9));

  // 4. Foreground Ridge 5 using drawHillBand from mgKit + warm meadow layer
  drawHillBand(g, 668, 22, '#bfd098', 77, PANO_W, PANO_H, 0.0045, true);

  // Mountain Lake (right-center basin nestled into valley floor)
  drawLakeAndShore(g, 1785, 608, 248, 66, 405);

  // Terraced fields on left hillside
  drawTerracedFields(g, 611);

  // Target #3: 红狐 (Red Fox) in the golden terraced fields
  const foxT = TARGET_DEFS[2];
  drawTargetArtwork(g, foxT.id, foxT.px, foxT.py, foxT.scale, false);

  // Winding turquoise river with stepped banks & bridge
  drawWindingRiver(g);

  // Tiny village with coral roofs (x = 995 .. 1295, y = 605 .. 705)
  const houses = [
    [1018, 636, 30, 22, PALETTE.coral],
    [1058, 650, 34, 24, '#d85c46'],
    [1102, 632, 28, 20, '#e57c64'],
    [1182, 636, 36, 26, PALETTE.coral],
    [1230, 654, 30, 22, '#cc523e'],
    [1270, 638, 28, 20, '#e57c64'],
    [1086, 682, 32, 22, PALETTE.coral],
    [1202, 686, 30, 21, '#d85c46']
  ];
  // Warm stone plaza behind village
  g.save();
  roundRect(g, 988, 616, 310, 78, 26);
  g.fillStyle = 'rgba(241, 231, 210, 0.65)';
  g.fill();
  g.restore();

  houses.forEach(([hx, hy, hw, hh, hcol], idx) => {
    drawHouse(g, hx, hy, hw, hh, hcol, 700 + idx * 13);
  });
  drawSakuraTree(g, 1138, 662, 0.72, 790);
  drawSakuraTree(g, 1254, 678, 0.68, 795);

  // Target #4: 鲤鱼旗 (Koinobori) on tall village pole
  const koiT = TARGET_DEFS[3];
  // Pole base planted into courtyard
  g.strokeStyle = PALETTE.bark;
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(koiT.px - 10 * koiT.scale, koiT.py + 18 * koiT.scale);
  g.lineTo(koiT.px - 10 * koiT.scale, 646);
  g.stroke();
  drawTargetArtwork(g, koiT.id, koiT.px, koiT.py, koiT.scale, false);

  // Foreground framing trees & botanical silhouettes at bottom corners
  drawPineTree(g, 74, 838, 1.35, '#3f6a5c', '#5e8e7e');
  drawPineTree(g, 114, 856, 1.08, '#4f7c6e', '#6d9b8b');
  drawGinkgoTree(g, 2075, 845, 1.25, 810);
  drawPineTree(g, 2138, 860, 1.32, '#3f6a5c', '#5e8e7e');

  // 5. Subtle washi paper fibers & specks across full panorama for crisp 2.2x texture
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 650; i++) {
    const fx = rnd() * PANO_W;
    const fy = rnd() * PANO_H;
    const fa = rnd() * Math.PI * 2;
    const fl = 4 + rnd() * 14;
    g.strokeStyle = rnd() > 0.5 ? 'rgba(182, 166, 138, 0.10)' : 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(fx, fy);
    g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
    g.stroke();
  }
  g.restore();

  return canvas;
}

// ---------------------------------------------------------------------------
// Pre-rendered misty blurred overview canvas (built ONCE at init)
// ---------------------------------------------------------------------------
function buildMistOverviewCanvas(panoCanvas) {
  const down = document.createElement('canvas');
  down.width = Math.round(VIEW_W * 0.65);
  down.height = Math.round(VIEW_H * 0.65);
  const dc = down.getContext('2d');
  if ('filter' in dc) dc.filter = 'blur(1.4px)';
  dc.drawImage(panoCanvas, 0, 0, down.width, down.height);

  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const g = canvas.getContext('2d');
  g.drawImage(down, 0, 0, VIEW_W, VIEW_H);

  // Translucent soft paper mist veil
  g.fillStyle = 'rgba(251, 247, 238, 0.52)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);

  // Soft misty strata bands
  const mist1 = g.createLinearGradient(0, VIEW_H * 0.18, 0, VIEW_H * 0.65);
  mist1.addColorStop(0, 'rgba(251, 247, 238, 0)');
  mist1.addColorStop(0.5, 'rgba(251, 247, 238, 0.24)');
  mist1.addColorStop(1, 'rgba(251, 247, 238, 0)');
  g.fillStyle = mist1;
  g.fillRect(0, 0, VIEW_W, VIEW_H);

  return canvas;
}

// ---------------------------------------------------------------------------
// Pre-rendered brass spyglass bezel + compass housing (built ONCE at init)
// ---------------------------------------------------------------------------
function buildBezelCanvas() {
  const pad = 26;
  const size = (LENS_R + pad) * 2;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');

  // Subtle glass reflection arc inside lens
  g.save();
  g.beginPath();
  g.arc(c, c, LENS_R - 4, -Math.PI * 0.88, -Math.PI * 0.36);
  g.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.stroke();
  g.restore();

  // Outer brass ring
  const brassGrad = g.createLinearGradient(c - LENS_R, c - LENS_R, c + LENS_R, c + LENS_R);
  brassGrad.addColorStop(0, '#edd492');
  brassGrad.addColorStop(0.32, '#c89b44');
  brassGrad.addColorStop(0.68, '#926925');
  brassGrad.addColorStop(1, '#dcba6a');

  g.beginPath();
  g.arc(c, c, LENS_R + 13, 0, Math.PI * 2);
  g.arc(c, c, LENS_R, 0, Math.PI * 2, true);
  g.fillStyle = brassGrad;
  g.fill();

  // Outer bevel highlight & dark edge
  g.beginPath();
  g.arc(c, c, LENS_R + 13, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(84, 58, 18, 0.55)';
  g.lineWidth = 1.4;
  g.stroke();

  g.beginPath();
  g.arc(c, c, LENS_R + 11.2, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255, 246, 214, 0.65)';
  g.lineWidth = 1;
  g.stroke();

  // Inner dark brass lip
  g.beginPath();
  g.arc(c, c, LENS_R + 1.5, 0, Math.PI * 2);
  g.strokeStyle = '#604519';
  g.lineWidth = 3;
  g.stroke();

  // Engraved degree tick marks along brass rim
  g.save();
  g.translate(c, c);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = LENS_R + 3.2;
    const r1 = major ? LENS_R + 9.4 : LENS_R + 6.4;
    g.strokeStyle = major ? 'rgba(65, 44, 14, 0.78)' : 'rgba(65, 44, 14, 0.42)';
    g.lineWidth = major ? 1.4 : 0.8;
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.stroke();
  }

  // 4 brass rivets
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.25 + (i * Math.PI) / 2;
    if (i === 3) continue; // reserve top-right for compass
    const rx = Math.cos(a) * (LENS_R + 7);
    const ry = Math.sin(a) * (LENS_R + 7);
    g.fillStyle = '#f2dc9b';
    g.beginPath();
    g.arc(rx, ry, 2.2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(84, 58, 18, 0.7)';
    g.lineWidth = 0.7;
    g.stroke();
  }
  g.restore();

  // Tiny brass compass housing at top-right (-PI * 0.25)
  const compA = -Math.PI * 0.25;
  const cx = c + Math.cos(compA) * (LENS_R + 8);
  const cy = c + Math.sin(compA) * (LENS_R + 8);
  g.save();
  g.translate(cx, cy);
  g.beginPath();
  g.arc(0, 0, 16, 0, Math.PI * 2);
  g.fillStyle = brassGrad;
  g.fill();
  g.strokeStyle = '#604519';
  g.lineWidth = 1.2;
  g.stroke();

  g.beginPath();
  g.arc(0, 0, 12.2, 0, Math.PI * 2);
  g.fillStyle = '#fbf6ea';
  g.fill();
  g.strokeStyle = 'rgba(92, 68, 28, 0.45)';
  g.lineWidth = 0.8;
  g.stroke();

  // Cardinal dial marks
  drawText(g, 'N', 0, -7.8, { size: 6.5, weight: 700, color: PALETTE.vermilion, align: 'center', baseline: 'middle', serif: true });
  drawText(g, 'S', 0, 8.6, { size: 6, weight: 600, color: PALETTE.inkSoft, align: 'center', baseline: 'middle', serif: true });
  g.restore();

  return { canvas, center: c };
}

// ---------------------------------------------------------------------------
// Main Game Factory
// ---------------------------------------------------------------------------
export function createTelescopeGame(ctx) {
  const t = ctx.t || ((zh) => zh);
  const sfx = ctx.sfx || {};

  // Build offscreen canvases ONCE
  const panoCanvas = buildPanoramaCanvas();
  const mistCanvas = buildMistOverviewCanvas(panoCanvas);
  const bezel = buildBezelCanvas();

  const particles = createParticles();
  const floaters = createFloaters();

  const targets = TARGET_DEFS.map((def, index) => ({
    ...def,
    index,
    found: false,
    flipT: 0,
    cardPulse: 0
  }));

  const foundOrder = [];
  const pulses = []; // expanding rings inside lens (panorama coords)
  const keysDown = new Set();

  let lensPanoX = PANO_W * 0.5;
  let lensPanoY = PANO_H * 0.48;
  let targetPanoX = lensPanoX;
  let targetPanoY = lensPanoY;
  let compassAngle = 0;
  let compassVel = 0;

  let timeLeft = GAME_DURATION;
  let sinceLastFind = 0;
  let hintActive = false;
  let hintBellPlayed = false;

  let finishHover = false;
  let finishPressed = false;

  let pendingFinish = false;
  let pendingFinishTimer = 0;
  let finished = false;
  let elapsed = 0;

  const finishBtn = {
    x: 536,
    y: 7,
    w: 146,
    h: 24,
    label: '',
    primary: true
  };

  function syncHUD() {
    const n = foundOrder.length;
    ctx.setStep(
      Math.min(n, 5),
      6,
      `寻踪远眺 (${n}/6)`,
      `Sightings (${n}/6)`
    );
    if (finished || pendingFinish) {
      ctx.setHint('千里画卷已入囊中', 'The distant vista is recorded');
    } else if (n >= 5) {
      ctx.setHint(
        '已寻得五处秘景！寻齐六处获三星，或点击上方「收镜完卷」',
        '5 spotted! Find the last for 3★, or click Finish above'
      );
    } else if (hintActive) {
      ctx.setHint(
        '罗盘微动，随镜框细箭寻访最近的那一处隐迹',
        'Follow the rim arrow toward the nearest hidden sight'
      );
    } else {
      ctx.setHint(
        '移动鼠标或方向键推移千里镜，点击或按空格标记目标',
        'Move spyglass with mouse or WASD/Arrows; click or Space to mark'
      );
    }
  }

  syncHUD();

  function panoToView(px, py) {
    return {
      x: VIEW_X + px * VIEW_SCALE,
      y: VIEW_Y + py * VIEW_SCALE
    };
  }

  function viewToPano(vx, vy) {
    return {
      px: clamp((vx - VIEW_X) / VIEW_SCALE, 0, PANO_W),
      py: clamp((vy - VIEW_Y) / VIEW_SCALE, 0, PANO_H)
    };
  }

  function getNearestUnfound() {
    let best = null;
    let bestD = Infinity;
    for (const tg of targets) {
      if (tg.found) continue;
      const d = dist(lensPanoX, lensPanoY, tg.px, tg.py);
      if (d < bestD) {
        bestD = d;
        best = tg;
      }
    }
    return best;
  }

  function cardRect(idx) {
    return {
      x: CARD_STRIP_X + idx * (CARD_W + CARD_GAP),
      y: CARD_STRIP_Y,
      w: CARD_W,
      h: CARD_H
    };
  }

  function completeGame() {
    if (finished) return;
    finished = true;
    keysDown.clear();

    const n = foundOrder.length;
    const stars = n >= 6 ? 3 : n === 5 ? 2 : 1;

    let titleZh, titleEn, summaryZh, summaryEn;
    if (n >= 6) {
      titleZh = '千里在目';
      titleEn = 'A Thousand Li in View';
      summaryZh = '镜中白鹤掠过云海，你看见了整本书最远的那一页。';
      summaryEn = 'Through the brass glass, a paper crane skims the clouds—you beheld the farthest page of the atlas.';
    } else if (n === 5) {
      titleZh = '云崖明眸';
      titleEn = 'Keen Eyes of the Cliff';
      summaryZh = '群峰烟波间五景皆入画囊，余下一痕留待春风再访。';
      summaryEn = 'Five wonders captured across misty ridges; one faint trace lingers for another spring breeze.';
    } else {
      titleZh = '山海初窥';
      titleEn = 'First Glimpse Beyond';
      summaryZh = '云雾尚浓，风铃轻摇处仍有纸鸢与白鹤在远方等待。';
      summaryEn = 'Soft mist still drapes the valley, where kites and paper cranes await your next gaze.';
    }

    ctx.finish({
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        found: n,
        items: foundOrder.slice()
      }
    });
  }

  function markFound(tg) {
    tg.found = true;
    tg.flipT = 0.001;
    foundOrder.push(tg.id);
    sinceLastFind = 0;
    hintActive = false;
    hintBellPlayed = false;

    const n = foundOrder.length;

    // Audio feedback
    if (sfx.note) sfx.note(Math.min(14, 3 + n * 2), 0.25, 0.45);
    if (sfx.chime) sfx.chime(523.25 * Math.pow(1.1, n), 0.16, 0.5);
    if (sfx.fold) sfx.fold(0.95 + n * 0.06, 0.18);

    // Expanding pulse inside lens
    pulses.push({ px: tg.px, py: tg.py, life: 0, max: 0.9, color: PALETTE.coral });

    // Screen particles at lens center & target card
    const scr = panoToView(lensPanoX, lensPanoY);
    const tScrX = scr.x + (tg.px - lensPanoX) * LENS_SCALE;
    const tScrY = scr.y + (tg.py - lensPanoY) * LENS_SCALE;
    particles.spawn(tScrX, tScrY, {
      count: 14,
      colors: [PALETTE.coral, PALETTE.gold, PALETTE.sakura, PALETTE.snow],
      speed: 95,
      size: 5.5,
      life: 1.1,
      gravity: 40,
      shape: 'petal'
    });

    const cr = cardRect(tg.index);
    particles.spawn(cr.x + cr.w / 2, cr.y + cr.h / 2, {
      count: 9,
      colors: [PALETTE.vermilion, PALETTE.gold, PALETTE.snow],
      speed: 75,
      size: 4.5,
      life: 0.9,
      gravity: 55,
      shape: 'diamond'
    });

    floaters.spawn(t(`寻得 · ${tg.zh}`, `Found · ${tg.en}`), tScrX, tScrY - 20, PALETTE.vermilion, 16);

    syncHUD();

    if (n >= 6) {
      pendingFinish = true;
      pendingFinishTimer = 1.15;
      if (sfx.success) sfx.success();
      particles.spawn(MG_W / 2, VIEW_Y + VIEW_H / 2, {
        count: 26,
        colors: [PALETTE.sakura, PALETTE.gold, PALETTE.aqua, PALETTE.coral],
        speed: 145,
        size: 6,
        life: 1.4,
        gravity: 60,
        shape: 'sakura'
      });
    }
  }

  function tryInspect(clickX = null, clickY = null) {
    if (finished || pendingFinish) return;

    let best = null;
    let bestD = Infinity;
    let clickPano = null;
    if (clickX !== null && clickY !== null) {
      clickPano = viewToPano(clickX, clickY);
    }

    for (const tg of targets) {
      if (tg.found) continue;
      const dLens = dist(lensPanoX, lensPanoY, tg.px, tg.py);
      const dClick = clickPano ? dist(clickPano.px, clickPano.py, tg.px, tg.py) : Infinity;
      // Primary: lens center within ~28-32 pano px; small grace if fast-clicking directly over target
      if (dLens <= CATCH_RADIUS_PANO || (dClick <= 26 && dLens <= 54)) {
        const score = Math.min(dLens, dClick);
        if (score < bestD) {
          bestD = score;
          best = tg;
        }
      }
    }

    if (best) {
      markFound(best);
    } else {
      // Gentle dry shutter click & empty ripple inside lens
      if (sfx.tick) sfx.tick(0.24);
      pulses.push({ px: lensPanoX, py: lensPanoY, life: 0, max: 0.45, color: PALETTE.inkSoft });
    }
  }

  // -------------------------------------------------------------------------
  // Lifecycle & Input Handlers
  // -------------------------------------------------------------------------
  function update(dt, time) {
    elapsed = time;

    // Keyboard movement
    if (!finished && !pendingFinish) {
      let kx = 0;
      let ky = 0;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) kx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) kx += 1;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) ky -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        const speed = 540;
        targetPanoX = clamp(targetPanoX + (kx / len) * speed * dt, 0, PANO_W);
        targetPanoY = clamp(targetPanoY + (ky / len) * speed * dt, 0, PANO_H);
      }
    }

    // Smooth spyglass inertia
    const prevX = lensPanoX;
    const follow = 1 - Math.exp(-13 * dt);
    lensPanoX = lerp(lensPanoX, targetPanoX, follow);
    lensPanoY = lerp(lensPanoY, targetPanoY, follow);

    // Compass needle spring wobble reacting to horizontal pan
    const panVelX = (lensPanoX - prevX) / Math.max(dt, 0.001);
    const targetNeedle = clamp(-panVelX * 0.00055, -0.45, 0.45) + Math.sin(time * 2.1) * 0.04;
    compassVel = lerp(compassVel, (targetNeedle - compassAngle) * 14, 1 - Math.exp(-10 * dt));
    compassAngle += compassVel * dt * 8;

    // Card flips & pulses
    for (const tg of targets) {
      if (tg.found && tg.flipT < 1) {
        tg.flipT = Math.min(1, tg.flipT + dt / 0.55);
      }
      if (tg.cardPulse > 0) {
        tg.cardPulse = Math.max(0, tg.cardPulse - dt * 2.2);
      }
    }

    // Lens ring pulses
    for (let i = pulses.length - 1; i >= 0; i--) {
      pulses[i].life += dt;
      if (pulses[i].life >= pulses[i].max) pulses.splice(i, 1);
    }

    particles.update(dt);
    floaters.update(dt);

    if (finished) return;

    if (pendingFinish) {
      pendingFinishTimer -= dt;
      if (pendingFinishTimer <= 0) {
        completeGame();
      }
      return;
    }

    // Timers
    timeLeft = Math.max(0, timeLeft - dt);
    sinceLastFind += dt;
    if (sinceLastFind >= HINT_DELAY && !hintActive) {
      hintActive = true;
      if (!hintBellPlayed && sfx.bell) {
        sfx.bell(784, 0.11);
        hintBellPlayed = true;
      }
      syncHUD();
    }

    if (timeLeft <= 0) {
      if (sfx.success) sfx.success();
      completeGame();
    }
  }

  function drawLens(g) {
    const scr = panoToView(lensPanoX, lensPanoY);
    const lx = scr.x;
    const ly = scr.y;

    // Soft cast shadow under brass spyglass
    g.save();
    g.shadowColor = 'rgba(35, 48, 43, 0.28)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    g.beginPath();
    g.arc(lx, ly, LENS_R + 10, 0, Math.PI * 2);
    g.fillStyle = PALETTE.paper;
    g.fill();
    g.restore();

    // Clip to circular lens interior
    g.save();
    g.beginPath();
    g.arc(lx, ly, LENS_R, 0, Math.PI * 2);
    g.clip();

    // Base warm paper fill behind magnified panorama bounds
    g.fillStyle = PALETTE.paperDeep;
    g.fillRect(lx - LENS_R, ly - LENS_R, LENS_R * 2, LENS_R * 2);

    // Draw 2.2x magnified panorama using clamped source rect (cross-browser safe)
    const halfSrcR = LENS_R / LENS_SCALE;
    const vx0 = lensPanoX - halfSrcR;
    const vy0 = lensPanoY - halfSrcR;
    const vx1 = lensPanoX + halfSrcR;
    const vy1 = lensPanoY + halfSrcR;

    const sx0 = Math.max(0, vx0);
    const sy0 = Math.max(0, vy0);
    const sx1 = Math.min(PANO_W, vx1);
    const sy1 = Math.min(PANO_H, vy1);

    if (sx1 > sx0 && sy1 > sy0) {
      const dx = lx + (sx0 - lensPanoX) * LENS_SCALE;
      const dy = ly + (sy0 - lensPanoY) * LENS_SCALE;
      const dw = (sx1 - sx0) * LENS_SCALE;
      const dh = (sy1 - sy0) * LENS_SCALE;
      g.drawImage(panoCanvas, sx0, sy0, sx1 - sx0, sy1 - sy0, dx, dy, dw, dh);
    }

    // Draw subtle seal marker rings over already-found targets inside lens
    for (const tg of targets) {
      if (!tg.found) continue;
      const tx = lx + (tg.px - lensPanoX) * LENS_SCALE;
      const ty = ly + (tg.py - lensPanoY) * LENS_SCALE;
      if (dist(tx, ty, lx, ly) <= LENS_R + 24) {
        g.save();
        g.strokeStyle = 'rgba(212, 81, 69, 0.55)';
        g.lineWidth = 1.6;
        g.setLineDash([4, 3]);
        g.beginPath();
        g.arc(tx, ty, 22, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        drawSeal(g, tx + 16, ty - 16, 15, '见', PALETTE.vermilion, -0.12, 0.88);
        g.restore();
      }
    }

    // Active expanding pulses inside lens
    for (const p of pulses) {
      const tP = p.life / p.max;
      const px = lx + (p.px - lensPanoX) * LENS_SCALE;
      const py = ly + (p.py - lensPanoY) * LENS_SCALE;
      const pr = 10 + easeOutCubic(tP) * 52;
      g.save();
      g.strokeStyle = p.color;
      g.globalAlpha = 1 - tP;
      g.lineWidth = 2.6 * (1 - tP * 0.5);
      g.beginPath();
      g.arc(px, py, pr, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Subtle lens vignette ring
    const vig = g.createRadialGradient(lx, ly, LENS_R * 0.68, lx, ly, LENS_R);
    vig.addColorStop(0, 'rgba(38, 48, 44, 0)');
    vig.addColorStop(0.85, 'rgba(38, 48, 44, 0.08)');
    vig.addColorStop(1, 'rgba(32, 42, 38, 0.34)');
    g.fillStyle = vig;
    g.fillRect(lx - LENS_R, ly - LENS_R, LENS_R * 2, LENS_R * 2);

    g.restore();

    // Engraved brass rim + compass housing
    g.drawImage(bezel.canvas, lx - bezel.center, ly - bezel.center);

    // Compass needle (animated)
    const compA = -Math.PI * 0.25;
    const compX = lx + Math.cos(compA) * (LENS_R + 8);
    const compY = ly + Math.sin(compA) * (LENS_R + 8);
    g.save();
    g.translate(compX, compY);
    g.rotate(compassAngle);
    g.beginPath();
    g.moveTo(0, -8.5);
    g.lineTo(2.4, 0);
    g.lineTo(-2.4, 0);
    g.closePath();
    g.fillStyle = PALETTE.vermilion;
    g.fill();
    g.beginPath();
    g.moveTo(0, 8.5);
    g.lineTo(2.2, 0);
    g.lineTo(-2.2, 0);
    g.closePath();
    g.fillStyle = PALETTE.inkSoft;
    g.fill();
    g.fillStyle = PALETTE.gold;
    g.beginPath();
    g.arc(0, 0, 1.8, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // Reticle crosshair at lens center
    const nearTarget = getNearestUnfound();
    const locked = nearTarget && dist(lensPanoX, lensPanoY, nearTarget.px, nearTarget.py) <= CATCH_RADIUS_PANO;
    const crossCol = locked ? rgba(PALETTE.coral, 0.72) : 'rgba(43, 53, 48, 0.42)';
    const retR = locked ? 11 + Math.sin(elapsed * 8) * 1.2 : 13;

    g.save();
    g.strokeStyle = crossCol;
    g.lineWidth = locked ? 1.4 : 1.0;
    g.beginPath();
    g.arc(lx, ly, retR, 0, Math.PI * 2);
    g.stroke();

    const tickIn = retR + 3;
    const tickOut = retR + 12;
    g.beginPath();
    g.moveTo(lx - tickOut, ly);
    g.lineTo(lx - tickIn, ly);
    g.moveTo(lx + tickIn, ly);
    g.lineTo(lx + tickOut, ly);
    g.moveTo(lx, ly - tickOut);
    g.lineTo(lx, ly - tickIn);
    g.moveTo(lx, ly + tickIn);
    g.lineTo(lx, ly + tickOut);
    g.stroke();
    g.restore();

    // Gentle hint directional arrow on lens rim
    if (hintActive && nearTarget && !finished && !pendingFinish) {
      const dx = nearTarget.px - lensPanoX;
      const dy = nearTarget.py - lensPanoY;
      const d = Math.hypot(dx, dy);
      if (d > CATCH_RADIUS_PANO * 0.9) {
        const ang = Math.atan2(dy, dx);
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
        const ar = LENS_R + 19 + pulse * 3;
        g.save();
        g.translate(lx + Math.cos(ang) * ar, ly + Math.sin(ang) * ar);
        g.rotate(ang);
        g.globalAlpha = 0.6 + pulse * 0.35;
        g.beginPath();
        g.moveTo(8, 0);
        g.lineTo(-5, -6.5);
        g.lineTo(-2, 0);
        g.lineTo(-5, 6.5);
        g.closePath();
        g.fillStyle = PALETTE.coral;
        g.fill();
        g.strokeStyle = '#fffaf2';
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
    }
  }

  function drawChecklistCards(g) {
    const hintTarget = hintActive ? getNearestUnfound() : null;

    for (let i = 0; i < targets.length; i++) {
      const tg = targets[i];
      const r = cardRect(i);
      const isHint = hintTarget && hintTarget.id === tg.id && !finished;
      const hintWave = isHint ? 0.5 + 0.5 * Math.sin(elapsed * 4.2) : 0;

      const flipT = tg.found ? tg.flipT : 0;
      const showFront = tg.found && flipT >= 0.5;
      const scaleX = tg.found ? Math.max(0.06, Math.abs(Math.cos(flipT * Math.PI))) : 1;
      const flipLift = tg.found ? -Math.sin(flipT * Math.PI) * 7 : 0;
      const hoverLift = isHint ? -hintWave * 2.5 : -tg.cardPulse * 3;

      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2 + flipLift + hoverLift;

      g.save();
      g.translate(cx, cy);
      g.scale(scaleX, 1);

      const hw = r.w / 2;
      const hh = r.h / 2;

      drawCard(g, -hw, -hh, r.w, r.h, {
        fill: showFront ? '#fffdf8' : isHint ? '#fdf5ec' : '#f5efe2',
        stroke: showFront
          ? rgba(PALETTE.sage, 0.38)
          : isHint
            ? rgba(PALETTE.coral, 0.45 + hintWave * 0.45)
            : 'rgba(110, 132, 122, 0.28)',
        radius: 10,
        shadow: showFront ? 0.18 : 0.11,
        lift: showFront ? 4 : 2,
        edge: 1.5
      });

      // Faint inner frame on revealed cards
      if (showFront) {
        roundRect(g, -hw + 5, -hh + 5, r.w - 10, r.h - 10, 6);
        g.strokeStyle = rgba(PALETTE.gold, 0.32);
        g.lineWidth = 1;
        g.stroke();
      }

      // Target icon (silhouette if unfound, crisp color if flipped)
      drawTargetArtwork(g, tg.id, 0, -9, 1.08, !showFront);

      // Label
      drawText(g, t(tg.zh, tg.en), 0, 25, {
        size: 11.5,
        weight: showFront ? 700 : 600,
        color: showFront ? PALETTE.ink : isHint ? PALETTE.coral : PALETTE.inkSoft,
        align: 'center',
        baseline: 'middle',
        serif: true,
        maxWidth: r.w - 10
      });

      g.restore();

      // Vermilion seal stamp slamming down after card flips
      if (showFront && flipT >= 0.55) {
        const sealT = clamp((flipT - 0.55) / 0.45);
        const sScale = lerp(1.75, 1.0, easeOutBack(sealT));
        const sAlpha = clamp(sealT * 2.5);
        drawSeal(g, r.x + r.w - 18, r.y + 18, 20 * sScale, '见', PALETTE.vermilion, -0.15, sAlpha);
      }
    }
  }

  function drawTopBar(g) {
    const n = foundOrder.length;
    const pill = drawPill(g, 16, 8, t(`已寻秘景 · ${n} / 6`, `Spotted · ${n} / 6`), {
      size: 11,
      color: PALETTE.sage,
      fill: 'rgba(63, 117, 104, 0.1)'
    });

    // Small progress dots placed dynamically after pill
    const dotStartX = pill.x + pill.w + 14;
    for (let i = 0; i < 6; i++) {
      const dx = dotStartX + i * 14;
      const dy = 19;
      g.beginPath();
      g.arc(dx, dy, 4, 0, Math.PI * 2);
      g.fillStyle = i < n ? PALETTE.coral : 'rgba(110, 132, 122, 0.22)';
      g.fill();
      if (i < n) {
        g.strokeStyle = 'rgba(255,255,255,0.85)';
        g.lineWidth = 1;
        g.stroke();
      }
    }

    // Optional early finish button when 5 of 6 are spotted (lets player finish with 2★ or hunt 6th for 3★)
    if (n === 5 && !finished && !pendingFinish) {
      finishBtn.label = t('收镜完卷 (2★)', 'Finish Now (2★)');
      drawButton(g, finishBtn, finishHover, finishPressed);
    }

    // Countdown timer ring on top-right
    const urgent = timeLeft <= 15;
    const tFrac = clamp(timeLeft / GAME_DURATION);
    const ringCol = urgent ? PALETTE.vermilion : PALETTE.sage;
    drawRing(g, 730, 19, 12, tFrac, ringCol, 3.2);
    drawText(g, `${Math.ceil(timeLeft)}`, 730, 19.8, {
      size: 10,
      weight: 700,
      color: urgent ? PALETTE.vermilion : PALETTE.ink,
      align: 'center',
      baseline: 'middle'
    });
  }

  function draw(g) {
    // 1. Washi paper background
    drawPaperBackground(g, MG_W, MG_H, PALETTE.paper);

    // 2. Top status strip
    drawTopBar(g);

    // 3. Panorama frame + misty blurred overview
    drawCard(g, VIEW_X - 3, VIEW_Y - 3, VIEW_W + 6, VIEW_H + 6, {
      fill: PALETTE.snow,
      stroke: 'rgba(110, 132, 122, 0.34)',
      radius: 8,
      shadow: 0.16,
      lift: 3,
      edge: 2
    });

    g.save();
    roundRect(g, VIEW_X, VIEW_Y, VIEW_W, VIEW_H, 5);
    g.clip();
    g.drawImage(mistCanvas, VIEW_X, VIEW_Y);

    // Gentle slow-drifting cloud veil ribbons over overview
    const drift1 = ((elapsed * 12) % (VIEW_W + 220)) - 110;
    const drift2 = VIEW_W - ((elapsed * 8 + 180) % (VIEW_W + 240)) + 110;
    g.fillStyle = 'rgba(251, 247, 238, 0.22)';
    g.beginPath();
    g.ellipse(VIEW_X + drift1, VIEW_Y + 86, 110, 14, 0, 0, Math.PI * 2);
    g.ellipse(VIEW_X + drift2, VIEW_Y + 178, 125, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    // 4. Bottom 6-card checklist strip
    drawChecklistCards(g);

    // 5. Circular 2.2x brass spyglass lens (sits smoothly above map & card edges)
    drawLens(g);

    // 6. Paper confetti & floating calligraphic notices
    particles.draw(g);
    floaters.draw(g);
  }

  function pointerMove(x, y) {
    if (finished || pendingFinish) return;

    finishHover = foundOrder.length === 5 && hitRect(finishBtn, x, y);

    if (!finishHover && y >= VIEW_Y - 12 && y <= VIEW_Y + VIEW_H + 14) {
      const p = viewToPano(x, y);
      targetPanoX = p.px;
      targetPanoY = p.py;
    }
  }

  function pointerDown(x, y) {
    if (finished || pendingFinish) return;

    if (foundOrder.length === 5 && hitRect(finishBtn, x, y)) {
      finishPressed = true;
      return;
    }

    // Clicking a checklist card gently nudges/pulses that card
    if (y >= CARD_STRIP_Y - 4) {
      for (let i = 0; i < targets.length; i++) {
        if (hitRect(cardRect(i), x, y)) {
          targets[i].cardPulse = 1;
          if (sfx.tick) sfx.tick(0.2);
          break;
        }
      }
      return;
    }

    if (y >= VIEW_Y - 12 && y <= VIEW_Y + VIEW_H + 14) {
      const p = viewToPano(x, y);
      targetPanoX = p.px;
      targetPanoY = p.py;
      tryInspect(x, y);
    }
  }

  function pointerUp(x, y) {
    if (finishPressed) {
      const wasInside = hitRect(finishBtn, x, y);
      finishPressed = false;
      if (wasInside && foundOrder.length === 5 && !finished && !pendingFinish) {
        if (sfx.clap) sfx.clap(0.24);
        if (sfx.success) sfx.success();
        completeGame();
      }
    }
  }

  function keyDown(code) {
    if (finished || pendingFinish) return;
    keysDown.add(code);
    if (code === 'Space' || code === 'Enter') {
      tryInspect(null, null);
    }
  }

  function keyUp(code) {
    keysDown.delete(code);
  }

  function destroy() {
    keysDown.clear();
  }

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
