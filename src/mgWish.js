// ============================================================================
// mgWish.js — 「三叠飞瀑 · 折纸许愿船」 / "Wish Boats of the Falls"
// Flagship mini-game for the Three-Tier Paper Waterfall secret alcove.
// ============================================================================

import {
  MG_W,
  MG_H,
  PALETTE,
  FONT_SERIF,
  clamp,
  lerp,
  invLerp,
  easeOutCubic,
  easeInOutSine,
  easeOutBack,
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
  hitCircle,
  watercolorBlob,
  drawSakura,
  drawSeal,
  drawRing,
  drawPill,
  createFloaters,
  createParticles,
  drawHillBand,
  makeT
} from './mgKit.js';

// ----------------------------------------------------------------------------
// Data definitions
// ----------------------------------------------------------------------------

const PAPER_COLORS = [
  { id: 'sakura', hex: '#f4b2bd', underside: '#dc8d9c', nameZh: '樱粉', nameEn: 'Sakura' },
  { id: 'mint',   hex: '#b8e3d4', underside: '#8bc3b0', nameZh: '薄荷', nameEn: 'Mint' },
  { id: 'yellow', hex: '#f6dc8a', underside: '#d8b75a', nameZh: '鹅黄', nameEn: 'Butter' },
  { id: 'snow',   hex: '#ffffff', underside: '#e4ded2', nameZh: '雪白', nameEn: 'Snow' }
];

const WISHES = [
  { char: '安', labelEn: 'Peace',      lineZh: '愿行路皆平安', lineEn: 'Safe journeys always' },
  { char: '福', labelEn: 'Fortune',    lineZh: '愿岁岁有福',   lineEn: 'Blessings year by year' },
  { char: '学', labelEn: 'Learning',   lineZh: '愿学业如春笋', lineEn: 'Grow keen as spring bamboo' },
  { char: '愿', labelEn: 'Dreams',     lineZh: '愿所想皆如愿', lineEn: 'May every hope come true' },
  { char: '归', labelEn: 'Homecoming', lineZh: '愿远人早归',   lineEn: 'Swift return for loved ones' },
  { char: '爱', labelEn: 'Love',       lineZh: '愿所爱长相伴', lineEn: 'Ever close to those you love' },
  { char: '健', labelEn: 'Health',     lineZh: '愿身心常康健', lineEn: 'Sound in body and quiet mind' },
  { char: '晴', labelEn: 'Sunshine',   lineZh: '愿明日皆晴',   lineEn: 'Clear skies for tomorrow' }
];

const FOLD_STEPS = [
  {
    labelZh: '对折成矩形',
    labelEn: 'Fold in half',
    grab: { x: 0, y: -104 },
    altGrab: null,
    dir: { x: 0, y: 1 },
    altDir: null,
    travel: 112,
    arrowStart: { x: 0, y: -96 },
    arrowCtrl: { x: 26, y: 0 },
    arrowEnd: { x: 0, y: 92 },
    creases: [[[-114, 0], [114, 0]]]
  },
  {
    labelZh: '折入两角成屋檐',
    labelEn: 'Fold top corners in',
    grab: { x: 104, y: -52 },
    altGrab: { x: -104, y: -52 },
    dir: { x: -0.538, y: 0.843 },
    altDir: { x: 0.538, y: 0.843 },
    travel: 96,
    arrowStart: { x: 96, y: -48 },
    arrowCtrl: { x: 86, y: 14 },
    arrowEnd: { x: 46, y: 34 },
    creases: [[[0, -52], [-104, 14]], [[0, -52], [104, 14]]]
  },
  {
    labelZh: '折起帽檐',
    labelEn: 'Fold brim up',
    grab: { x: 0, y: 52 },
    altGrab: null,
    dir: { x: 0, y: -1 },
    altDir: null,
    travel: 72,
    arrowStart: { x: 0, y: 48 },
    arrowCtrl: { x: 24, y: 14 },
    arrowEnd: { x: 0, y: -22 },
    creases: [[[-112, 14], [112, 14]]]
  },
  {
    labelZh: '拉展成菱',
    labelEn: 'Open into diamond',
    grab: { x: 0, y: 32 },
    altGrab: null,
    dir: { x: 0, y: 1 },
    altDir: null,
    travel: 76,
    arrowStart: { x: 0, y: 32 },
    arrowCtrl: { x: 22, y: 56 },
    arrowEnd: { x: 0, y: 80 },
    creases: [[[0, -34], [0, 32]]]
  },
  {
    labelZh: '撑开船舷',
    labelEn: 'Pull sides into boat',
    grab: { x: 78, y: 0 },
    altGrab: { x: -78, y: 0 },
    dir: { x: 1, y: 0 },
    altDir: { x: -1, y: 0 },
    travel: 72,
    arrowStart: { x: 76, y: 0 },
    arrowCtrl: { x: 98, y: -16 },
    arrowEnd: { x: 116, y: -10 },
    creases: [[[-78, 0], [78, 0]], [[-39, 0], [0, -78]], [[39, 0], [0, -78]]]
  }
];

const SWATCH_RECTS = PAPER_COLORS.map((_, i) => ({
  x: 136 + i * 126,
  y: 162,
  w: 106,
  h: 106
}));

const WISH_CARD_RECTS = WISHES.map((_, i) => {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    x: 43 + col * 172,
    y: 224 + row * 100,
    w: 158,
    h: 88
  };
});

const REPICK_BTN = { x: 126, y: 368, w: 94, h: 30 };
const RELEASE_BTN = { x: 562, y: 392, w: 158, h: 44 };
const BOAT_POOL_POS = { x: 278, y: 368 };
const CALM_THRESHOLD = 0.46;

// ----------------------------------------------------------------------------
// Geometry & color helpers
// ----------------------------------------------------------------------------

function lerpPt(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function reflectAcross(p, a, b) {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const len2 = vx * vx + vy * vy || 1;
  const t = ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len2;
  const hx = a[0] + vx * t;
  const hy = a[1] + vy * t;
  return [2 * hx - p[0], 2 * hy - p[1]];
}

function makeDeckledPoly(x, y, w, h, seed, amp = 2.0) {
  const rnd = seededRandom(seed);
  const pts = [];
  const segs = 11;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const j = i === 0 ? 0 : (rnd() - 0.5) * amp;
    pts.push([x + w * t, y + j]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const j = i === 0 ? 0 : (rnd() - 0.5) * amp;
    pts.push([x + w + j, y + h * t]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const j = i === 0 ? 0 : (rnd() - 0.5) * amp;
    pts.push([x + w * (1 - t), y + h + j]);
  }
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const j = i === 0 ? 0 : (rnd() - 0.5) * amp;
    pts.push([x + j, y + h * (1 - t)]);
  }
  return pts;
}

function tracePoly(g, pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0) g.moveTo(p[0], p[1]);
    else g.lineTo(p[0], p[1]);
  }
  g.closePath();
}

// ----------------------------------------------------------------------------
// Game factory
// ----------------------------------------------------------------------------

export function createWishGame(ctx) {
  const t = ctx.t || makeT(ctx.lang);
  const floaters = createFloaters();
  const particles = createParticles();

  // Safe audio wrapper
  const sfx = (name, ...args) => {
    const fn = ctx.sfx && ctx.sfx[name];
    if (typeof fn === 'function') fn(...args);
  };

  // Cached offscreen buffers (created once, never per frame)
  let washiGrain = null;
  let waterfallBackdrop = null;
  let wishInkCanvas = null;
  let cachedWishChar = '';

  function ensureWashiGrain() {
    if (washiGrain) return washiGrain;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const rnd = seededRandom(42.7);
    for (let i = 0; i < 16; i++) {
      const px = rnd() * 256;
      const py = rnd() * 256;
      const r = 24 + rnd() * 64;
      const grad = g.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, 'rgba(170, 150, 120, 0.08)');
      grad.addColorStop(1, 'rgba(170, 150, 120, 0)');
      g.fillStyle = grad;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 220; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      const a = rnd() * Math.PI * 2;
      const len = 4 + rnd() * 12;
      g.strokeStyle = rnd() > 0.45 ? 'rgba(255, 255, 255, 0.34)' : 'rgba(130, 116, 95, 0.09)';
      g.lineWidth = 0.6 + rnd() * 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + Math.cos(a + 0.5) * len * 0.5,
        y + Math.sin(a + 0.5) * len * 0.5,
        x + Math.cos(a) * len,
        y + Math.sin(a) * len
      );
      g.stroke();
    }
    washiGrain = c;
    return c;
  }

  function ensureWishInkStamp(char) {
    if (!wishInkCanvas) {
      wishInkCanvas = document.createElement('canvas');
      wishInkCanvas.width = 110;
      wishInkCanvas.height = 110;
    }
    if (cachedWishChar === char) return wishInkCanvas;
    cachedWishChar = char;
    const g = wishInkCanvas.getContext('2d');
    g.clearRect(0, 0, 110, 110);

    // Soft vermilion ink halo (subtle watercolor bleed, zero glow)
    g.save();
    g.font = `700 44px ${FONT_SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = rgba(PALETTE.vermilion, 0.16);
    g.fillText(char, 56, 57);
    g.fillStyle = PALETTE.vermilion;
    g.fillText(char, 55, 55);
    g.restore();
    return wishInkCanvas;
  }

  function ensureWaterfallBackdrop() {
    if (waterfallBackdrop) return waterfallBackdrop;
    const c = document.createElement('canvas');
    c.width = MG_W;
    c.height = MG_H;
    const g = c.getContext('2d');

    drawPaperBackground(g, MG_W, MG_H, '#f7f2e7');

    // Soft sky & valley watercolor washes
    watercolorBlob(g, 580, 95, 190, '#d7eaf0', 0.45, 3.1);
    watercolorBlob(g, 240, 120, 170, '#dcebe5', 0.38, 5.4);
    watercolorBlob(g, 610, 260, 160, '#cfe5dc', 0.35, 8.2);

    // Distant sunlit mist mountains
    drawHillBand(g, 268, 28, '#cfe0de', 11.2, MG_W, MG_H, 0.009, true);
    drawHillBand(g, 294, 20, '#b9d1cf', 19.7, MG_W, MG_H, 0.013, true);

    // Distant gorge valley right horizon
    g.save();
    g.beginPath();
    g.moveTo(410, 280);
    g.quadraticCurveTo(560, 248, 760, 258);
    g.lineTo(760, 326);
    g.lineTo(410, 350);
    g.closePath();
    g.fillStyle = '#ddebe7';
    g.fill();
    g.restore();

    // Helper for layered cut-paper cliff silhouettes
    function drawCliffCutout(pts, fill, shadePts) {
      g.save();
      g.shadowColor = 'rgba(38, 56, 55, 0.2)';
      g.shadowBlur = 12;
      g.shadowOffsetX = 3;
      g.shadowOffsetY = 4;
      tracePoly(g, pts);
      g.fillStyle = fill;
      g.fill();
      g.restore();

      g.save();
      tracePoly(g, pts);
      g.clip();
      g.drawImage(ensureWashiGrain(), 0, 0);
      g.drawImage(ensureWashiGrain(), 256, 0);
      g.drawImage(ensureWashiGrain(), 0, 200);
      g.drawImage(ensureWashiGrain(), 256, 200);
      if (shadePts) {
        tracePoly(g, shadePts);
        g.fillStyle = 'rgba(36, 56, 58, 0.14)';
        g.fill();
      }
      g.restore();

      g.save();
      tracePoly(g, pts);
      g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      g.lineWidth = 2.0;
      g.stroke();
      g.restore();
    }

    // Tier 1 cliff (upper-left)
    drawCliffCutout(
      [[-10, 0], [188, 0], [178, 48], [164, 58], [186, 138], [-10, 146]],
      '#7d9ead',
      [[105, 0], [188, 0], [186, 138], [116, 140]]
    );

    // Right shoulder ledge framing Tier 1
    drawCliffCutout(
      [[175, 56], [268, 72], [298, 128], [248, 148], [174, 142]],
      '#8eadb6',
      [[235, 70], [298, 128], [248, 148], [220, 138]]
    );

    // Tier 2 cliff (middle terrace)
    drawCliffCutout(
      [[-10, 132], [202, 136], [232, 162], [242, 240], [-10, 248]],
      '#648794',
      [[148, 136], [232, 162], [242, 240], [140, 244]]
    );

    // Right rock spur beside Tier 2
    drawCliffCutout(
      [[236, 166], [332, 192], [358, 240], [284, 252], [234, 240]],
      '#769a9f',
      null
    );

    // Tier 3 cliff (lower cascade)
    drawCliffCutout(
      [[-10, 232], [234, 238], [278, 256], [292, 344], [-10, 358]],
      '#4d7378',
      [[168, 238], [278, 256], [292, 344], [156, 350]]
    );

    // Right rocky bank behind pool
    drawCliffCutout(
      [[288, 254], [412, 274], [452, 316], [362, 348], [286, 342]],
      '#5f8889',
      null
    );

    // Paper foliage / mossy cliff bushes
    function drawMossCluster(cx, cy, r, color, seed) {
      const rnd = seededRandom(seed);
      g.save();
      g.shadowColor = 'rgba(35, 54, 48, 0.16)';
      g.shadowBlur = 7;
      g.shadowOffsetY = 2;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const ox = (rnd() - 0.5) * r * 1.4;
        const oy = (rnd() - 0.5) * r * 0.7;
        const rr = r * (0.48 + rnd() * 0.35);
        g.moveTo(cx + ox + rr, cy + oy);
        g.arc(cx + ox, cy + oy, rr, 0, Math.PI * 2);
      }
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();
    }

    drawMossCluster(56, 38, 28, '#6f9d7d', 2.1);
    drawMossCluster(112, 46, 22, '#5a8769', 3.4);
    drawMossCluster(248, 88, 24, '#7aa885', 4.7);
    drawMossCluster(72, 146, 26, '#58856b', 6.2);
    drawMossCluster(306, 198, 24, '#6a9677', 7.9);
    drawMossCluster(48, 250, 28, '#4a755e', 9.1);
    drawMossCluster(378, 280, 22, '#6f9a7c', 10.6);

    // Delicate overhanging sakura branch top-right
    g.save();
    g.strokeStyle = PALETTE.bark;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(772, 24);
    g.quadraticCurveTo(680, 52, 608, 84);
    g.moveTo(688, 48);
    g.quadraticCurveTo(662, 82, 646, 102);
    g.stroke();
    const blossoms = [
      [612, 82, 11], [634, 68, 9], [656, 56, 12], [684, 48, 10],
      [648, 98, 9], [670, 84, 11], [712, 40, 12], [738, 34, 10]
    ];
    for (let i = 0; i < blossoms.length; i++) {
      const [bx, by, br] = blossoms[i];
      drawSakura(g, bx, by, br, i % 2 === 0 ? PALETTE.sakura : '#f9d5dc', i * 0.6, 0.94);
    }
    g.restore();

    waterfallBackdrop = c;
    return c;
  }

  // --------------------------------------------------------------------------
  // Paper polygon rendering
  // --------------------------------------------------------------------------

  function drawPaperPoly(g, pts, fill, opts = {}) {
    const {
      shadow = 0.14,
      shadowBlur = 10,
      shadowY = 4,
      edgeColor = 'rgba(255, 255, 255, 0.85)',
      edgeWidth = 1.6,
      inkStroke = 'rgba(65, 80, 74, 0.25)',
      grain = true,
      alpha = 1
    } = opts;

    g.save();
    g.globalAlpha *= alpha;
    if (shadow > 0) {
      g.shadowColor = `rgba(38, 52, 47, ${shadow})`;
      g.shadowBlur = shadowBlur;
      g.shadowOffsetY = shadowY;
    }
    tracePoly(g, pts);
    g.fillStyle = fill;
    g.fill();
    g.restore();

    if (grain || edgeWidth > 0) {
      g.save();
      g.globalAlpha *= alpha;
      tracePoly(g, pts);
      g.clip();
      if (edgeWidth > 0) {
        tracePoly(g, pts);
        g.strokeStyle = edgeColor;
        g.lineWidth = edgeWidth * 1.4;
        g.stroke();
      }
      if (grain) {
        let minX = pts[0][0];
        let minY = pts[0][1];
        for (let i = 1; i < pts.length; i++) {
          if (pts[i][0] < minX) minX = pts[i][0];
          if (pts[i][1] < minY) minY = pts[i][1];
        }
        g.globalAlpha *= 0.85;
        g.drawImage(ensureWashiGrain(), minX - 2, minY - 2);
      }
      g.restore();
    }

    if (inkStroke) {
      g.save();
      g.globalAlpha *= alpha;
      tracePoly(g, pts);
      g.strokeStyle = inkStroke;
      g.lineWidth = 0.9;
      g.stroke();
      g.restore();
    }
  }

  // --------------------------------------------------------------------------
  // Unified Origami Boat Renderer (used at end of Step 0, Step 1, Step 2)
  // --------------------------------------------------------------------------

  function drawOrigamiBoat(g, x, y, scale, rot, paper, wish, wishRevealT, sealT, alpha = 1) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(scale, scale);
    g.globalAlpha *= alpha;

    const innerColor = paper.underside;
    const outerColor = paper.hex;
    const shadeOuter = mixColor(paper.hex, paper.underside, 0.16);
    const brightOuter = mixColor(paper.hex, '#ffffff', 0.18);

    // Inner hollow decks (darker underside)
    drawPaperPoly(
      g,
      [[-108, -10], [0, -22], [108, -10], [34, 4], [-34, 4]],
      innerColor,
      { shadow: 0.16, shadowBlur: 12, shadowY: 5, edgeWidth: 1.2 }
    );

    // Central sail (left highlight, right soft shade)
    drawPaperPoly(
      g,
      [[0, -74], [-34, 4], [0, 4]],
      brightOuter,
      { shadow: 0.12, shadowBlur: 8, shadowY: 3, edgeWidth: 1.4, inkStroke: 'rgba(65,80,74,0.2)' }
    );
    drawPaperPoly(
      g,
      [[0, -74], [0, 4], [34, 4]],
      shadeOuter,
      { shadow: 0.08, shadowBlur: 6, shadowY: 2, edgeWidth: 1.4, inkStroke: 'rgba(65,80,74,0.2)' }
    );

    // Center ridge crisp crease line
    g.save();
    g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, -73);
    g.lineTo(0, 4);
    g.stroke();
    g.restore();

    // Wish inscription + seal clipped inside sail triangle
    if (wish && wishRevealT > 0.01) {
      const stamp = ensureWishInkStamp(wish.char);
      const rev = easeInOutSine(clamp(wishRevealT));
      g.save();
      tracePoly(g, [[0, -73], [-33, 3], [33, 3]]);
      g.clip();

      // Calligraphic sweep mask from top-left to bottom-right
      g.beginPath();
      const sweep = lerp(-46, 54, rev);
      g.moveTo(-40, -80);
      g.lineTo(sweep, -80);
      g.lineTo(sweep - 24, 14);
      g.lineTo(-40, 14);
      g.closePath();
      g.clip();

      g.drawImage(stamp, -29, -54, 58, 58);
      g.restore();

      // Tiny vermilion seal on lower-right corner of sail
      if (sealT > 0.01) {
        const sEase = easeOutBack(clamp(sealT));
        const sAlpha = clamp(sealT * 2.2);
        drawSeal(g, 15, -7, 11 * lerp(1.35, 1, sEase), '愿', PALETTE.vermilion, -0.1, sAlpha);
      }
    }

    // Front hull skirt (outer paper color with gentle facet shading)
    drawPaperPoly(
      g,
      [[-108, -10], [-34, 4], [34, 4], [108, -10], [64, 44], [0, 44], [-64, 44]],
      outerColor,
      { shadow: 0.18, shadowBlur: 12, shadowY: 6, edgeWidth: 1.8 }
    );

    // Subtle crisp paper crease lines across hull
    g.save();
    g.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-34, 4);
    g.lineTo(-64, 44);
    g.moveTo(34, 4);
    g.lineTo(64, 44);
    g.moveTo(0, 4);
    g.lineTo(0, 44);
    g.stroke();

    g.strokeStyle = 'rgba(65, 80, 74, 0.14)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-34, 5);
    g.lineTo(34, 5);
    g.stroke();
    g.restore();

    g.restore();
  }

  // --------------------------------------------------------------------------
  // Animated calligraphy brush (Step 1)
  // --------------------------------------------------------------------------

  function drawCalligraphyBrush(g, x, y, angle, alpha = 1) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.globalAlpha *= alpha;

    // Soft drop shadow
    g.shadowColor = 'rgba(38, 48, 44, 0.22)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 4;

    // Bamboo shaft
    g.beginPath();
    g.moveTo(-3, -18);
    g.lineTo(3, -18);
    g.lineTo(2.4, -92);
    g.lineTo(-2.4, -92);
    g.closePath();
    g.fillStyle = '#cfa972';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.65)';
    g.lineWidth = 1;
    g.stroke();

    // Bamboo joint ring
    g.shadowColor = 'transparent';
    g.strokeStyle = '#9c7544';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-2.8, -54);
    g.lineTo(2.8, -54);
    g.stroke();

    // Ferrule collar
    roundRect(g, -3.6, -20, 7.2, 8, 2);
    g.fillStyle = '#3b423f';
    g.fill();

    // Bristles
    g.beginPath();
    g.moveTo(-3.2, -12);
    g.quadraticCurveTo(-4.4, -4, 0, 2);
    g.quadraticCurveTo(4.4, -4, 3.2, -12);
    g.closePath();
    g.fillStyle = '#fbf7ee';
    g.fill();

    // Vermilion ink tip
    g.beginPath();
    g.moveTo(-2.1, -5);
    g.quadraticCurveTo(-2.2, -1, 0, 2);
    g.quadraticCurveTo(2.2, -1, 2.1, -5);
    g.closePath();
    g.fillStyle = PALETTE.vermilion;
    g.fill();

    g.restore();
  }

  // --------------------------------------------------------------------------
  // State machine
  // --------------------------------------------------------------------------

  let step = 0;              // 0: fold, 1: wish, 2: release
  let subPhase = 'pickColor'; // 'pickColor' | 'colorZoom' | 'folding' | 'foldDone'
  let chosenColorIdx = 0;
  let paper = PAPER_COLORS[0];

  // Step 0 folding state
  let foldIdx = 0;           // 0..4
  let foldT = 0;             // current fold animation progress 0..1
  let foldMode = 'idle';     // 'idle' | 'dragging' | 'animating' | 'settling' | 'returning'
  let foldAccuracies = [];
  let colorZoomT = 0;
  let foldDoneTimer = 0;
  let hoverSwatch = -1;
  let focusSwatch = 0;
  let hoverRepick = false;

  const drag = {
    active: false,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
    useAlt: false
  };

  // Step 1 wish state
  let hoverWish = -1;
  let focusWish = 0;
  let chosenWish = null;
  let wishAnimActive = false;
  let wishAnimT = 0;
  let wishSecondWhisk = false;
  let wishHoldT = 0;

  // Step 2 waterfall & release state
  let waterfallTime = 0;
  let surge = 0.6;
  let isCalm = false;
  let calmStreakPrompt = 0;
  let hoverRelease = false;
  let pressedRelease = false;
  let releaseState = 'waiting'; // 'waiting' | 'floating' | 'done'
  let releaseT = 0;
  let releasedCalm = true;
  let finished = false;
  let step2WaitTimer = 0;

  // Drifting sakura petals (pre-allocated)
  const driftPetals = Array.from({ length: 12 }, (_, i) => ({
    x: (i / 12) * MG_W,
    y: 40 + ((i * 67) % 340),
    vx: 14 + (i % 4) * 5,
    vy: 8 + (i % 3) * 4,
    rot: i * 0.8,
    vr: (i % 2 === 0 ? 1 : -1) * (0.5 + (i % 3) * 0.25),
    size: 4.5 + (i % 3) * 1.4,
    phase: i * 1.1,
    color: i % 3 === 0 ? '#fce3e8' : PALETTE.sakura
  }));

  // Expanding water ripples on splash / float
  const ripples = [];
  function spawnRipple(x, y, maxR = 44, color = 'rgba(255,255,255,0.85)') {
    if (ripples.length > 14) ripples.shift();
    ripples.push({ x, y, life: 0, max: 1.15, maxR, color });
  }

  // Initialize Step 0
  ctx.setStep(0, 3, '择纸折船', 'Fold the Boat');
  ctx.setHint('点击或按 1–4 择一方和纸', 'Click or press 1–4 to choose a washi sheet');

  // --------------------------------------------------------------------------
  // Step transitions & helpers
  // --------------------------------------------------------------------------

  function selectPaperColor(idx) {
    if (step !== 0 || subPhase !== 'pickColor') return;
    chosenColorIdx = clamp(idx, 0, PAPER_COLORS.length - 1);
    paper = PAPER_COLORS[chosenColorIdx];
    subPhase = 'colorZoom';
    colorZoomT = 0;
    foldIdx = 0;
    foldT = 0;
    foldMode = 'idle';
    foldAccuracies = [];
    sfx('pop', 0.65);
    sfx('note', 5 + chosenColorIdx, 0.28, 0.35);
    const r = SWATCH_RECTS[chosenColorIdx];
    particles.spawn(r.x + r.w / 2, r.y + r.h / 2, {
      count: 8,
      colors: [paper.hex, PALETTE.snow, PALETTE.gold],
      speed: 75,
      size: 5,
      life: 0.85,
      gravity: 40,
      shape: 'petal'
    });
  }

  function repickPaperColor() {
    if (step !== 0 || subPhase !== 'folding') return;
    subPhase = 'pickColor';
    foldIdx = 0;
    foldT = 0;
    foldMode = 'idle';
    foldAccuracies = [];
    drag.active = false;
    hoverRepick = false;
    sfx('pop', 0.5);
    ctx.setHint('点击或按 1–4 择一方和纸', 'Click or press 1–4 to choose a washi sheet');
  }

  function getFoldAnchor(idx) {
    // Visual center of paper for each fold stage
    if (idx === 0) return { x: 380, y: 224 };
    if (idx === 1) return { x: 380, y: 224 };
    if (idx === 2) return { x: 380, y: 224 };
    if (idx === 3) return { x: 380, y: 224 };
    return { x: 380, y: 224 };
  }

  function completeFold(accuracy, labelType) {
    foldAccuracies.push(accuracy);
    const spec = FOLD_STEPS[foldIdx];
    const anchor = getFoldAnchor(foldIdx);
    const gx = anchor.x + (drag.useAlt && spec.altGrab ? spec.altGrab.x : spec.grab.x) * 0.35;
    const gy = anchor.y + (drag.useAlt && spec.altGrab ? spec.altGrab.y : spec.grab.y) * 0.35 - 18;

    sfx('fold', 0.95 + foldIdx * 0.08, 0.8);
    sfx('note', 4 + foldIdx * 2, 0.22, 0.32);

    if (labelType === 'great') {
      floaters.spawn(t('妙', 'Crisp!'), gx, gy, PALETTE.vermilion, 22);
    } else if (labelType === 'good') {
      floaters.spawn(t('佳', 'Neat'), gx, gy, PALETTE.sage, 20);
    } else {
      floaters.spawn(t('稳', 'Folded'), gx, gy, PALETTE.inkSoft, 18);
    }

    particles.spawn(anchor.x, anchor.y, {
      count: 6,
      colors: [paper.hex, PALETTE.snow],
      speed: 65,
      size: 4.5,
      life: 0.75,
      gravity: 45,
      shape: 'diamond'
    });

    if (foldIdx === 0 || foldIdx === 2) {
      foldMode = 'settling';
      foldT = 0;
    } else {
      advanceFoldStep();
    }
  }

  function advanceFoldStep() {
    foldIdx++;
    foldT = 0;
    foldMode = 'idle';
    if (foldIdx >= FOLD_STEPS.length) {
      subPhase = 'foldDone';
      foldDoneTimer = 0;
      sfx('fold', 1.25, 0.9);
      sfx('note', 7, 0.32, 0.45);
      sfx('note', 10, 0.32, 0.55);
      particles.spawn(380, 212, {
        count: 22,
        colors: [paper.hex, PALETTE.sakura, PALETTE.mint, PALETTE.gold, PALETTE.snow],
        speed: 135,
        size: 6,
        life: 1.4,
        gravity: 75,
        shape: 'diamond'
      });
      floaters.spawn(t('成舟！', 'Boat Folded!'), 380, 140, PALETTE.coral, 22);
    }
  }

  function triggerAutoFold() {
    if (step !== 0 || subPhase !== 'folding') return;
    if (foldMode !== 'idle' && foldMode !== 'returning') return;
    foldMode = 'animating';
    drag.useAlt = false;
  }

  function enterStep1() {
    step = 1;
    hoverWish = -1;
    focusWish = 0;
    chosenWish = null;
    wishAnimActive = false;
    wishAnimT = 0;
    wishSecondWhisk = false;
    wishHoldT = 0;
    ctx.setStep(1, 3, '题愿', 'Inscribe a Wish');
    ctx.setHint('点选或方向键+空格，为纸船题上心愿', 'Click or use Arrows + Space to inscribe a wish');
  }

  function selectWish(idx) {
    if (step !== 1 || wishAnimActive) return;
    focusWish = clamp(idx, 0, WISHES.length - 1);
    chosenWish = WISHES[focusWish];
    ensureWishInkStamp(chosenWish.char);
    wishAnimActive = true;
    wishAnimT = 0;
    wishSecondWhisk = false;
    wishHoldT = 0;
    sfx('clack', 1.15, 0.7);
    sfx('note', 8, 0.25, 0.4);
    sfx('whisk', 0.45);
    const r = WISH_CARD_RECTS[focusWish];
    particles.spawn(r.x + r.w / 2, r.y + r.h / 2, {
      count: 10,
      colors: [PALETTE.vermilion, PALETTE.sakura, PALETTE.snow],
      speed: 85,
      size: 5,
      life: 0.9,
      gravity: 40,
      shape: 'petal'
    });
  }

  function enterStep2() {
    step = 2;
    ensureWaterfallBackdrop();
    waterfallTime = 0;
    surge = 0.64;
    isCalm = false;
    releaseState = 'waiting';
    releaseT = 0;
    step2WaitTimer = 0;
    hoverRelease = false;
    pressedRelease = false;
    ctx.setStep(2, 3, '放流', 'Release on the Current');
    ctx.setHint('待水环转为青碧平缓时，按空格或点「放流」', 'Wait for the calm sage ring, then press Space or Release');
  }

  function computeSurge(timeSec) {
    // Start slightly turbulent (~0.66) so player observes the calm window arriving
    const raw =
      0.5 +
      0.27 * Math.sin(timeSec * 1.48 + 0.55) +
      0.16 * Math.sin(timeSec * 2.38 - 0.85) +
      0.09 * Math.sin(timeSec * 0.78 + 1.9);
    return clamp(raw, 0.04, 0.96);
  }

  function triggerRelease(autoFallback = false) {
    if (step !== 2 || releaseState !== 'waiting') return;
    releaseState = 'floating';
    releaseT = 0;
    releasedCalm = autoFallback ? true : isCalm;

    if (releasedCalm) {
      sfx('splash', 0.65, 0.55);
      sfx('success');
      floaters.spawn(t('顺流而去', 'Smooth Release'), BOAT_POOL_POS.x + 12, BOAT_POOL_POS.y - 68, PALETTE.sage, 20);
      spawnRipple(BOAT_POOL_POS.x + 10, BOAT_POOL_POS.y + 8, 56, 'rgba(255, 255, 255, 0.9)');
      particles.spawn(BOAT_POOL_POS.x, BOAT_POOL_POS.y + 6, {
        count: 14,
        colors: [PALETTE.snow, PALETTE.mint, PALETTE.aqua],
        speed: 95,
        angle: -Math.PI / 2,
        spread: Math.PI * 0.9,
        size: 4,
        life: 0.9,
        gravity: 130,
        shape: 'bubble'
      });
    } else {
      sfx('splash', 0.9, 0.65);
      sfx('note', 2, 0.25, 0.35);
      sfx('note', 5, 0.25, 0.45);
      floaters.spawn(t('微晃 · 仍前行', 'Wobbled · Still Afloat'), BOAT_POOL_POS.x + 16, BOAT_POOL_POS.y - 68, PALETTE.coral, 19);
      spawnRipple(BOAT_POOL_POS.x + 8, BOAT_POOL_POS.y + 8, 66, rgba(PALETTE.coral, 0.55));
      particles.spawn(BOAT_POOL_POS.x, BOAT_POOL_POS.y + 4, {
        count: 20,
        colors: [PALETTE.snow, PALETTE.aqua],
        speed: 130,
        angle: -Math.PI / 2,
        spread: Math.PI * 1.1,
        size: 4.5,
        life: 1.0,
        gravity: 165,
        shape: 'bubble'
      });
    }
  }

  function finishGameOnce() {
    if (finished) return;
    finished = true;

    const foldAvg = foldAccuracies.length
      ? foldAccuracies.reduce((a, b) => a + b, 0) / foldAccuracies.length
      : 0.85;
    const timingComponent = releasedCalm ? 0.55 : 0.15;
    const totalScore = foldAvg * 0.45 + timingComponent;

    let stars = 1;
    if (releasedCalm && totalScore >= 0.86) stars = 3;
    else if (totalScore >= 0.54) stars = 2;

    const w = chosenWish || WISHES[0];

    let titleZh, titleEn, summaryZh, summaryEn;
    if (stars === 3) {
      titleZh = '顺流 · 心愿已远行';
      titleEn = 'Carried by the Current';
      summaryZh = `${paper.nameZh}纸船载着“${w.char}”字顺三叠飞瀑而下，平稳穿过水花，将沿主河一路远行。`;
      summaryEn = `Your ${paper.nameEn.toLowerCase()} boat bearing “${w.char}” (${w.labelEn}) glides smoothly past the three-tier falls toward distant waters.`;
    } else if (stars === 2) {
      titleZh = '乘波 · 轻舟入涧';
      titleEn = 'Adrift on the Cascade';
      summaryZh = `${paper.nameZh}纸船载着“${w.char}”字掠过飞瀑波纹，虽微有轻晃，依然坚定地顺流远去。`;
      summaryEn = `Your ${paper.nameEn.toLowerCase()} boat carrying “${w.char}” (${w.labelEn}) rides the cascade ripples and sails onward downstream.`;
    } else {
      titleZh = '涉浪 · 愿随水去';
      titleEn = 'Through the Splash Pool';
      summaryZh = `${paper.nameZh}纸船载着“${w.char}”字在激流中摇曳扶正，终究乘着三叠水声缓缓远行。`;
      summaryEn = `Tossed briefly in the waterfall spray, your ${paper.nameEn.toLowerCase()} boat bearing “${w.char}” (${w.labelEn}) rights itself and drifts away.`;
    }

    ctx.finish({
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        wish: {
          char: w.char,
          lineZh: w.lineZh,
          lineEn: w.lineEn
        },
        paperColor: paper.hex
      }
    });
  }

  // --------------------------------------------------------------------------
  // Update loop
  // --------------------------------------------------------------------------

  function update(dt) {
    floaters.update(dt);
    particles.update(dt);

    // Gentle sakura petals drifting in Step 1 & Step 2
    if (step >= 1) {
      for (const p of driftPetals) {
        p.phase += dt * 1.4;
        p.x += (p.vx + Math.sin(p.phase) * 9) * dt;
        p.y += (p.vy + Math.cos(p.phase * 0.8) * 4) * dt;
        p.rot += p.vr * dt;
        if (p.x > MG_W + 24 || p.y > MG_H + 24) {
          p.x = 40 + Math.random() * 520;
          p.y = -18;
        }
      }
    }

    if (step === 0) {
      if (subPhase === 'colorZoom') {
        colorZoomT += dt / 0.42;
        if (colorZoomT >= 1) {
          colorZoomT = 1;
          subPhase = 'folding';
          ctx.setHint('沿虚线箭头拖拽折纸，或按空格自动折叠', 'Drag along the arrow to fold, or press Space');
        }
      } else if (subPhase === 'folding') {
        if (foldMode === 'animating') {
          foldT += dt / 0.46;
          if (foldT >= 1) {
            foldT = 1;
            completeFold(0.92, 'great');
          }
        } else if (foldMode === 'settling') {
          foldT += dt / 0.24;
          if (foldT >= 1) {
            advanceFoldStep();
          }
        } else if (foldMode === 'returning') {
          foldT = Math.max(0, foldT - dt * 3.8);
          if (foldT <= 0.001) {
            foldT = 0;
            foldMode = 'idle';
          }
        }
      } else if (subPhase === 'foldDone') {
        foldDoneTimer += dt;
        if (foldDoneTimer >= 1.25) {
          enterStep1();
        }
      }
    } else if (step === 1) {
      if (wishAnimActive) {
        wishAnimT += dt;
        if (wishAnimT >= 0.42 && !wishSecondWhisk) {
          wishSecondWhisk = true;
          sfx('whisk', 0.35);
        }
        // Brush strokes 0..1.05s, seal stamps 0.92..1.35s, hold until 2.15s
        if (wishAnimT >= 0.92 && wishHoldT === 0) {
          wishHoldT = 1;
          sfx('clap', 0.42);
          sfx('note', 10, 0.28, 0.45);
          floaters.spawn(t('印成', 'Inscribed'), 380, 74, PALETTE.vermilion, 18);
        }
        if (wishAnimT >= 2.15) {
          enterStep2();
        }
      }
    } else if (step === 2) {
      waterfallTime += dt;
      surge = computeSurge(waterfallTime);
      const nextCalm = surge <= CALM_THRESHOLD;
      if (nextCalm && !isCalm && releaseState === 'waiting') {
        calmStreakPrompt = 1;
        sfx('note', 7, 0.14, 0.25);
      } else {
        calmStreakPrompt = Math.max(0, calmStreakPrompt - dt * 1.5);
      }
      isCalm = nextCalm;

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].life += dt;
        if (ripples[i].life >= ripples[i].max) ripples.splice(i, 1);
      }

      if (releaseState === 'waiting') {
        step2WaitTimer += dt;
        // Generous anti-soft-lock safety net if idle > 55s during a calm window
        if (step2WaitTimer > 55 && isCalm) {
          triggerRelease(true);
        }
      } else if (releaseState === 'floating') {
        releaseT += dt / 3.1;
        // Spawn gentle wake ripples along the path
        if (Math.random() < dt * 4.5 && releaseT < 0.82) {
          const pos = getFloatingBoatPos(releaseT);
          spawnRipple(pos.x, pos.y + 12 * pos.scale, 28 * pos.scale, 'rgba(255,255,255,0.65)');
        }
        if (releaseT >= 1) {
          releaseT = 1;
          releaseState = 'done';
          finishGameOnce();
        }
      }
    }
  }

  function getFloatingBoatPos(u) {
    const p = clamp(u);
    const travel = Math.pow(p, 0.92);
    const x = lerp(BOAT_POOL_POS.x, 712, travel);
    const baseArc =
      travel < 0.35
        ? lerp(BOAT_POOL_POS.y, 364, travel / 0.35)
        : lerp(364, 282, (travel - 0.35) / 0.65);
    const rippleBob = Math.sin(p * 14) * (releasedCalm ? 3.5 : 8 * Math.exp(-p * 2));
    const scale = lerp(0.84, 0.21, Math.pow(p, 0.85));
    const wobble = releasedCalm
      ? Math.sin(p * 12) * 0.05
      : Math.sin(p * 26) * 0.28 * Math.exp(-p * 3.2);
    const alpha = p > 0.84 ? lerp(1, 0.32, (p - 0.84) / 0.16) : 1;
    return { x, y: baseArc + rippleBob, scale, rot: wobble, alpha };
  }

  // --------------------------------------------------------------------------
  // Drawing: Step 0 (Pick Paper & Fold Boat)
  // --------------------------------------------------------------------------

  function drawFoldingMat(g) {
    // Soft pastel watercolor accents around desk
    watercolorBlob(g, 130, 95, 110, PALETTE.sakura, 0.22, 1.5);
    watercolorBlob(g, 640, 355, 120, PALETTE.mint, 0.24, 2.7);

    // Folding mat card
    drawCard(g, 108, 38, 544, 376, {
      fill: '#fcf9f0',
      stroke: 'rgba(110, 132, 122, 0.28)',
      radius: 16,
      shadow: 0.15,
      lift: 5,
      edge: 2
    });

    // Subtle decorative bamboo bone folder resting on right margin of mat
    g.save();
    g.translate(612, 240);
    g.rotate(0.14);
    g.shadowColor = 'rgba(40,52,47,0.12)';
    g.shadowBlur = 6;
    g.shadowOffsetY = 3;
    roundRect(g, -6, -68, 12, 136, 6);
    g.fillStyle = '#efe5cf';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }

  function drawSwatchPickPhase(g, time) {
    drawText(g, t('择一方素笺，折一叶轻舟', 'Choose a sheet of washi paper'), 380, 96, {
      size: 20,
      weight: 600,
      color: PALETTE.ink,
      align: 'center',
      serif: true
    });
    drawText(g, t('四色越前和纸 · 轻触或按键 1–4 选取', 'Four Echizen washi tints · Click or press 1–4'), 380, 124, {
      size: 12.5,
      weight: 400,
      color: PALETTE.inkSoft,
      align: 'center'
    });

    const activeIdx = hoverSwatch >= 0 ? hoverSwatch : focusSwatch;
    for (let i = 0; i < PAPER_COLORS.length; i++) {
      const col = PAPER_COLORS[i];
      const r = SWATCH_RECTS[i];
      const active = activeIdx === i;
      const dy = active ? -7 : Math.sin(time * 2 + i * 0.9) * 1.5;
      const sx = r.x;
      const sy = r.y + dy;

      // Deckled paper square
      const poly = makeDeckledPoly(sx, sy, r.w, r.h, 11.3 + i * 7.1, 2.6);
      drawPaperPoly(g, poly, col.hex, {
        shadow: active ? 0.22 : 0.13,
        shadowBlur: active ? 14 : 9,
        shadowY: active ? 8 : 4,
        edgeWidth: 1.5,
        inkStroke: active ? PALETTE.coral : 'rgba(90, 108, 100, 0.28)'
      });

      // Small curled bottom-right corner showing darker underside color
      g.save();
      const foldPts = [
        [sx + r.w - 22, sy + r.h],
        [sx + r.w, sy + r.h - 22],
        [sx + r.w - 20, sy + r.h - 20]
      ];
      drawPaperPoly(g, foldPts, col.underside, {
        shadow: 0.1,
        shadowBlur: 4,
        shadowY: 1,
        edgeWidth: 0.8,
        inkStroke: 'rgba(65,80,74,0.22)'
      });
      g.restore();

      // Label & key pill below
      drawText(g, t(col.nameZh, col.nameEn), sx + r.w / 2, sy + r.h + 26, {
        size: 15,
        weight: 600,
        color: active ? PALETTE.coral : PALETTE.ink,
        align: 'center',
        serif: true
      });
      drawPill(g, sx + r.w / 2, sy + r.h + 38, `[${i + 1}]`, {
        size: 10.5,
        align: 'center',
        color: active ? PALETTE.coral : PALETTE.inkSoft,
        fill: active ? rgba(PALETTE.coral, 0.12) : 'rgba(110, 132, 122, 0.1)'
      });
    }
  }

  function drawFoldStageGeometry(g, idx, progress, settleProgress) {
    const outer = paper.hex;
    const under = paper.underside;

    g.save();

    if (idx === 0) {
      // Square -> Half-folded rectangle
      const slideY = settleProgress > 0 ? lerp(0, -52, easeInOutSine(settleProgress)) : 0;
      g.translate(380, 224 + slideY);

      // Stationary bottom half
      drawPaperPoly(g, [[-104, 0], [104, 0], [104, 104], [-104, 104]], outer, {
        shadow: 0.14,
        shadowBlur: 11,
        shadowY: 5
      });

      const a = clamp(progress) * Math.PI;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const topY = -104 * cosA;
      const flare = sinA * 9;

      // Cast shadow on bottom half as flap turns over
      if (progress > 0.04 && progress < 0.99) {
        g.save();
        tracePoly(g, [[-104, 0], [104, 0], [104, 104 * clamp(progress)], [-104, 104 * clamp(progress)]]);
        g.fillStyle = `rgba(38, 52, 48, ${0.18 * sinA})`;
        g.fill();
        g.restore();
      }

      const flapColor = cosA >= 0 ? outer : under;
      drawPaperPoly(
        g,
        [[-104, 0], [104, 0], [104 + flare, topY], [-104 - flare, topY]],
        flapColor,
        {
          shadow: 0.12 + 0.08 * sinA,
          shadowBlur: 8 + 6 * sinA,
          shadowY: 3 + 3 * sinA
        }
      );
    } else if (idx === 1) {
      // Rectangle (underside facing up) -> Triangle-house (two corners folded in)
      g.translate(380, 224);

      const pentagon = [[0, -52], [104, 14], [104, 52], [-104, 52], [-104, 14]];
      drawPaperPoly(g, pentagon, under, {
        shadow: 0.14,
        shadowBlur: 11,
        shadowY: 5
      });

      const a = clamp(progress) * Math.PI;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const apex = [0, -52];
      const bL = [-104, 14];
      const bR = [104, 14];
      const pL = [-104, -52];
      const pR = [104, -52];
      const refL = reflectAcross(pL, apex, bL);
      const refR = reflectAcross(pR, apex, bR);

      const curL = lerpPt(pL, refL, (1 - cosA) * 0.5);
      const curR = lerpPt(pR, refR, (1 - cosA) * 0.5);
      curL[1] -= sinA * 9;
      curR[1] -= sinA * 9;

      const flapColor = cosA >= 0 ? under : outer;

      if (progress > 0.05 && progress < 0.98) {
        g.save();
        g.fillStyle = `rgba(38, 52, 48, ${0.14 * sinA})`;
        tracePoly(g, [apex, bL, lerpPt(bL, refL, 0.7)]);
        g.fill();
        tracePoly(g, [apex, bR, lerpPt(bR, refR, 0.7)]);
        g.fill();
        g.restore();
      }

      drawPaperPoly(g, [apex, bL, curL], flapColor, {
        shadow: 0.1 + 0.08 * sinA,
        shadowBlur: 8,
        shadowY: 3
      });
      drawPaperPoly(g, [apex, bR, curR], flapColor, {
        shadow: 0.1 + 0.08 * sinA,
        shadowBlur: 8,
        shadowY: 3
      });
    } else if (idx === 2) {
      // Triangle-house -> Upturned brim hat
      const slideY = settleProgress > 0 ? lerp(0, 18, easeInOutSine(settleProgress)) : 0;
      g.translate(380, 224 + slideY);

      // Base roof (bright front color flaps + underside lower core)
      drawPaperPoly(g, [[0, -52], [104, 14], [104, 52], [-104, 52], [-104, 14]], under, {
        shadow: 0.14,
        shadowBlur: 11,
        shadowY: 5
      });

      const apex = [0, -52];
      const bL = [-104, 14];
      const bR = [104, 14];
      const refL = reflectAcross([-104, -52], apex, bL);
      const refR = reflectAcross([104, -52], apex, bR);
      drawPaperPoly(g, [apex, bL, refL], outer, { shadow: 0.06, shadowBlur: 4, shadowY: 2 });
      drawPaperPoly(g, [apex, bR, refR], outer, { shadow: 0.06, shadowBlur: 4, shadowY: 2 });

      // Moving bottom brim flipping upward across y = 14
      const a = clamp(progress) * Math.PI;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const brimEdgeY = 14 + 38 * cosA;
      const tuck = easeInOutSine(invLerp(0.55, 1.0, progress));
      const topHalfW = lerp(104 + sinA * 8, 44, tuck);
      const brimColor = cosA >= 0 ? under : outer;

      drawPaperPoly(
        g,
        [[-104, 14], [104, 14], [topHalfW, brimEdgeY], [-topHalfW, brimEdgeY]],
        brimColor,
        { shadow: 0.12 + 0.06 * sinA, shadowBlur: 9, shadowY: 3 }
      );
    } else if (idx === 3) {
      // Hat -> Diamond
      g.translate(380, 224);
      const tE = easeInOutSine(clamp(progress));

      const apex = lerpPt([0, -34], [0, -78], tE);
      const tipL = lerpPt([-104, 32], [-78, 0], tE);
      const tipR = lerpPt([104, 32], [78, 0], tE);
      const brimL = lerpPt([-44, -6], [-39, 0], tE);
      const brimR = lerpPt([44, -6], [39, 0], tE);
      const botC = lerpPt([0, 32], [0, 78], tE);

      // Upper triangle body
      drawPaperPoly(g, [apex, tipR, tipL], outer, {
        shadow: 0.14,
        shadowBlur: 11,
        shadowY: 5
      });

      // Subtle inner pocket diamond seam as it opens
      if (tE > 0.05) {
        const innerC = lerpPt([0, 22], [0, 34], tE);
        drawPaperPoly(g, [[-39 * tE, 0], [39 * tE, 0], innerC], under, {
          shadow: 0,
          edgeWidth: 0.8,
          inkStroke: 'rgba(65,80,74,0.2)',
          alpha: clamp(tE * 1.4)
        });
      }

      // Lower unfolding brim / diamond lower facet
      drawPaperPoly(g, [tipL, brimL, brimR, tipR, botC], mixColor(outer, '#ffffff', 0.08 * tE), {
        shadow: 0.12,
        shadowBlur: 9,
        shadowY: 4
      });

      // Subtle center crease
      if (tE > 0.1) {
        g.save();
        g.strokeStyle = `rgba(65, 80, 74, ${0.18 * tE})`;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(tipL[0], tipL[1]);
        g.lineTo(tipR[0], tipR[1]);
        g.moveTo(apex[0], apex[1]);
        g.lineTo(botC[0], botC[1]);
        g.stroke();
        g.restore();
      }
    } else if (idx === 4) {
      // Diamond -> Origami boat silhouette
      g.translate(380, 224);
      const tE = easeInOutSine(clamp(progress));

      const stern = lerpPt([-78, 0], [-108, -10], tE);
      const bow = lerpPt([78, 0], [108, -10], tE);
      const rimL = lerpPt([-39, 0], [-34, 4], tE);
      const rimR = lerpPt([39, 0], [34, 4], tE);
      const keelL = lerpPt([-39, 39], [-64, 44], tE);
      const keelC = lerpPt([0, 78], [0, 44], tE);
      const keelR = lerpPt([39, 39], [64, 44], tE);
      const sailTop = lerpPt([0, -78], [0, -74], tE);
      const innerBack = lerpPt([0, -78], [0, -22], tE);
      const sailMidBot = lerpPt([0, 0], [0, 4], tE);

      const wingColor = mixColor(outer, under, tE);

      // Left & right wing flanks pulling open into inner decks
      drawPaperPoly(g, [stern, innerBack, rimL], wingColor, {
        shadow: 0.12,
        shadowBlur: 9,
        shadowY: 4
      });
      drawPaperPoly(g, [bow, innerBack, rimR], wingColor, {
        shadow: 0.12,
        shadowBlur: 9,
        shadowY: 4
      });

      // Central sail (left/right facets)
      drawPaperPoly(g, [sailTop, rimL, sailMidBot], mixColor(outer, '#ffffff', 0.18 * tE), {
        shadow: 0.1,
        shadowBlur: 8,
        shadowY: 3
      });
      drawPaperPoly(g, [sailTop, sailMidBot, rimR], mixColor(outer, under, 0.15 * tE), {
        shadow: 0.08,
        shadowBlur: 6,
        shadowY: 2
      });

      // Front hull skirt
      drawPaperPoly(g, [stern, rimL, rimR, bow, keelR, keelC, keelL], outer, {
        shadow: 0.16,
        shadowBlur: 12,
        shadowY: 5
      });

      // Crisp hull fold lines
      g.save();
      g.strokeStyle = `rgba(255, 255, 255, ${0.55 * tE})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(rimL[0], rimL[1]);
      g.lineTo(keelL[0], keelL[1]);
      g.moveTo(rimR[0], rimR[1]);
      g.lineTo(keelR[0], keelR[1]);
      g.stroke();
      g.restore();
    }

    g.restore();
  }

  function drawFoldAffordance(g, idx, time) {
    const spec = FOLD_STEPS[idx];
    const anchor = getFoldAnchor(idx);
    g.save();
    g.translate(anchor.x, anchor.y);

    // Dashed crease lines
    g.save();
    g.setLineDash([6, 5]);
    g.lineDashOffset = -time * 14;
    g.strokeStyle = rgba(PALETTE.coral, 0.72);
    g.lineWidth = 1.6;
    for (const [p1, p2] of spec.creases) {
      g.beginPath();
      g.moveTo(p1[0], p1[1]);
      g.lineTo(p2[0], p2[1]);
      g.stroke();
    }
    g.restore();

    // Curved guide arrow
    const a0 = spec.arrowStart;
    const ac = spec.arrowCtrl;
    const a1 = spec.arrowEnd;
    g.save();
    g.strokeStyle = rgba(PALETTE.sage, 0.85);
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(a0.x, a0.y);
    g.quadraticCurveTo(ac.x, ac.y, a1.x, a1.y);
    g.stroke();

    // Arrowhead tangent at end of quadratic bezier
    const tx = a1.x - ac.x;
    const ty = a1.y - ac.y;
    const ang = Math.atan2(ty, tx);
    g.fillStyle = rgba(PALETTE.sage, 0.9);
    g.beginPath();
    g.moveTo(a1.x, a1.y);
    g.lineTo(a1.x - Math.cos(ang - 0.5) * 10, a1.y - Math.sin(ang - 0.5) * 10);
    g.lineTo(a1.x - Math.cos(ang + 0.5) * 10, a1.y - Math.sin(ang + 0.5) * 10);
    g.closePath();
    g.fill();
    g.restore();

    // Pulsing grab dot(s)
    const drawsDots = spec.altGrab ? [spec.grab, spec.altGrab] : [spec.grab];
    for (let i = 0; i < drawsDots.length; i++) {
      const d = drawsDots[i];
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5 + i);
      g.save();
      g.strokeStyle = rgba(PALETTE.coral, 0.45 * (1 - pulse * 0.5));
      g.lineWidth = 2;
      g.beginPath();
      g.arc(d.x, d.y, 11 + pulse * 7, 0, Math.PI * 2);
      g.stroke();

      g.fillStyle = PALETTE.coral;
      g.beginPath();
      g.arc(d.x, d.y, 7.5, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }

    g.restore();
  }

  function drawStep0(g, time) {
    drawFoldingMat(g);

    if (subPhase === 'pickColor') {
      drawSwatchPickPhase(g, time);
      return;
    }

    if (subPhase === 'colorZoom') {
      const r = SWATCH_RECTS[chosenColorIdx];
      const ez = easeOutCubic(colorZoomT);
      const cx = lerp(r.x + r.w / 2, 380, ez);
      const cy = lerp(r.y + r.h / 2, 224, ez);
      const half = lerp(r.w / 2, 104, ez);
      drawPaperPoly(
        g,
        [[cx - half, cy - half], [cx + half, cy - half], [cx + half, cy + half], [cx - half, cy + half]],
        paper.hex,
        { shadow: 0.16, shadowBlur: 12, shadowY: 5 }
      );
      return;
    }

    // Header sub-step badge & 5 fold progress dots inside the folding mat
    if (subPhase === 'folding') {
      const spec = FOLD_STEPS[foldIdx];
      drawPill(g, 380, 56, t(`第 ${foldIdx + 1} / 5 折 · ${spec.labelZh}`, `Fold ${foldIdx + 1} / 5 · ${spec.labelEn}`), {
        size: 11.5,
        align: 'center',
        color: PALETTE.sage,
        fill: 'rgba(63, 117, 104, 0.1)'
      });

      // Tiny diamond progress dots
      for (let i = 0; i < 5; i++) {
        const dx = 348 + i * 16;
        const dy = 91;
        g.save();
        g.translate(dx, dy);
        g.rotate(Math.PI / 4);
        g.fillStyle = i < foldIdx ? PALETTE.sage : i === foldIdx ? PALETTE.coral : '#ddd6c7';
        g.fillRect(-3.5, -3.5, 7, 7);
        g.restore();
      }

      const activeT = foldMode === 'settling' ? 1 : foldT;
      const settleT = foldMode === 'settling' ? foldT : 0;
      drawFoldStageGeometry(g, foldIdx, activeT, settleT);

      if (foldMode === 'idle' || foldMode === 'returning') {
        drawFoldAffordance(g, foldIdx, time);
      } else if (foldMode === 'dragging') {
        // Subtle live crease line reference while actively dragging
        const anchor = getFoldAnchor(foldIdx);
        g.save();
        g.translate(anchor.x, anchor.y);
        g.setLineDash([5, 5]);
        g.strokeStyle = rgba(PALETTE.coral, 0.4);
        g.lineWidth = 1.3;
        for (const [p1, p2] of spec.creases) {
          g.beginPath();
          g.moveTo(p1[0], p1[1]);
          g.lineTo(p2[0], p2[1]);
          g.stroke();
        }
        g.restore();
      }

      // Repick paper button
      drawButton(g, { ...REPICK_BTN, label: t('换纸色', 'Repick') }, hoverRepick, false);
    } else if (subPhase === 'foldDone') {
      const bobT = easeOutBack(clamp(foldDoneTimer / 0.45));
      const rock = Math.sin(foldDoneTimer * 6.5) * 0.06 * Math.exp(-foldDoneTimer * 1.4);
      const bobY = 228 - Math.sin(clamp(foldDoneTimer / 0.65) * Math.PI) * 14;
      drawOrigamiBoat(g, 380, bobY, lerp(0.92, 1.08, bobT), rock, paper, null, 0, 0);
      drawText(g, t('素舟初成 · 即将题愿', 'Boat folded · Ready for your wish'), 380, 344, {
        size: 16,
        weight: 600,
        color: PALETTE.sage,
        align: 'center',
        serif: true
      });
    }
  }

  // --------------------------------------------------------------------------
  // Drawing: Step 1 (Inscribe a Wish)
  // --------------------------------------------------------------------------

  function drawStep1(g, time) {
    watercolorBlob(g, 380, 128, 175, PALETTE.mint, 0.28, 4.4);
    watercolorBlob(g, 230, 115, 110, PALETTE.sakura, 0.16, 7.1);

    // Subtle paper water ribbon beneath boat
    g.save();
    g.beginPath();
    g.moveTo(150, 172);
    g.quadraticCurveTo(380, 188, 610, 170);
    g.lineTo(590, 186);
    g.quadraticCurveTo(380, 200, 170, 186);
    g.closePath();
    g.fillStyle = rgba(PALETTE.aqua, 0.34);
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();

    // Gentle boat preview at top center
    const rock = Math.sin(time * 1.8) * 0.025;
    const bob = Math.sin(time * 2.2) * 3;
    const revealT = wishAnimActive ? clamp(wishAnimT / 0.95) : 0;
    const sealT = wishAnimActive ? clamp((wishAnimT - 0.92) / 0.38) : 0;

    drawOrigamiBoat(g, 380, 134 + bob, 1.18, rock, paper, chosenWish, revealT, sealT);

    // Animated calligraphy brush gliding across the sail while inscribing
    if (wishAnimActive && wishAnimT < 1.12) {
      const bT = clamp(wishAnimT / 0.95);
      const lift = wishAnimT > 0.9 ? invLerp(1.12, 0.9, wishAnimT) : 1;
      const bx = 380 + Math.sin(bT * Math.PI * 3.5) * 14;
      const by = 92 + bT * 26 - (1 - lift) * 28;
      drawCalligraphyBrush(g, bx, by, 0.32 + Math.sin(bT * 10) * 0.12, lift);
    }

    // Poetic caption flanking top stage
    drawText(g, t('以朱砂落笔，寄一纸心愿', 'Inscribe a wish upon the sail'), 380, 206, {
      size: 13.5,
      weight: 600,
      color: PALETTE.inkSoft,
      align: 'center',
      serif: true
    });

    // 4 x 2 Grid of Wish Cards
    const activeWishIdx = hoverWish >= 0 ? hoverWish : focusWish;
    for (let i = 0; i < WISHES.length; i++) {
      const w = WISHES[i];
      const r = WISH_CARD_RECTS[i];
      const isChosen = chosenWish && chosenWish.char === w.char;
      const active = !wishAnimActive && activeWishIdx === i;
      const liftY = isChosen ? -4 : active ? -3 : 0;

      drawCard(g, r.x, r.y + liftY, r.w, r.h, {
        fill: isChosen ? '#fff8f4' : '#ffffff',
        stroke: isChosen
          ? PALETTE.vermilion
          : active
            ? PALETTE.coral
            : 'rgba(110, 132, 122, 0.28)',
        radius: 12,
        shadow: isChosen || active ? 0.22 : 0.13,
        lift: isChosen || active ? 6 : 3,
        edge: 1.5
      });

      // Tiny corner red seal mark on active/chosen
      if (isChosen || active) {
        g.save();
        g.fillStyle = rgba(PALETTE.vermilion, isChosen ? 0.85 : 0.45);
        roundRect(g, r.x + r.w - 18, r.y + liftY + 8, 9, 9, 2);
        g.fill();
        g.restore();
      }

      // Large brush-serif Hanzi character
      drawText(g, w.char, r.x + r.w / 2, r.y + liftY + 33, {
        size: 32,
        weight: 700,
        color: isChosen ? PALETTE.vermilion : active ? PALETTE.coral : PALETTE.ink,
        align: 'center',
        baseline: 'middle',
        serif: true
      });

      if (ctx.lang === 'en') {
        drawText(g, w.labelEn, r.x + r.w / 2, r.y + liftY + 58, {
          size: 11,
          weight: 600,
          color: PALETTE.sage,
          align: 'center'
        });
        const lines = wrapText(g, w.lineEn, r.w - 18, 9.8, false, 400);
        drawText(g, lines[0] || w.lineEn, r.x + r.w / 2, r.y + liftY + 74, {
          size: 9.8,
          weight: 400,
          color: PALETTE.inkSoft,
          align: 'center',
          maxWidth: r.w - 14
        });
      } else {
        drawText(g, w.lineZh, r.x + r.w / 2, r.y + liftY + 69, {
          size: 12.5,
          weight: 500,
          color: PALETTE.inkSoft,
          align: 'center',
          serif: true,
          maxWidth: r.w - 16
        });
      }
    }

    // Drifting sakura petals
    for (const p of driftPetals) {
      if (p.y < 210) {
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = 0.72;
        g.beginPath();
        g.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
        g.fillStyle = p.color;
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.75)';
        g.lineWidth = 0.7;
        g.stroke();
        g.restore();
      }
    }
  }

  // --------------------------------------------------------------------------
  // Drawing: Step 2 (Three-Tier Paper Waterfall & Release)
  // --------------------------------------------------------------------------

  function drawPleatedWaterfall(g, x, yTop, yBot, width, pleats, speed, time) {
    const h = yBot - yTop;
    const pw = width / pleats;
    const scroll = (time * speed) % 28;

    g.save();
    // Soft white cut-paper backing
    roundRect(g, x - 2, yTop - 2, width + 4, h + 4, 4);
    g.fillStyle = 'rgba(255, 255, 255, 0.7)';
    g.fill();

    // Pleated alternating facets
    for (let i = 0; i < pleats; i++) {
      const px = x + i * pw;
      const isLit = i % 2 === 0;
      g.fillStyle = isLit ? '#ffffff' : '#dceff1';
      g.fillRect(px, yTop, pw + 0.5, h);

      // Animated pleated chevron folds sliding down
      g.strokeStyle = isLit ? 'rgba(130, 185, 195, 0.42)' : 'rgba(255, 255, 255, 0.82)';
      g.lineWidth = 1.2;
      for (let yy = yTop - 28 + scroll; yy < yBot; yy += 28) {
        if (yy < yTop || yy > yBot - 4) continue;
        g.beginPath();
        g.moveTo(px, yy);
        g.lineTo(px + pw * 0.5, Math.min(yBot, yy + (isLit ? 7 : -7)));
        g.lineTo(px + pw, yy);
        g.stroke();
      }
    }

    // Crisp outer paper cut edges
    g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, yTop);
    g.lineTo(x, yBot);
    g.moveTo(x + width, yTop);
    g.lineTo(x + width, yBot);
    g.stroke();
    g.restore();
  }

  function drawFoamCurl(g, x, y, r, rot, time, surgeVal) {
    const bob = Math.sin(time * (2.6 + surgeVal * 2) + x * 0.1) * (1.2 + surgeVal * 2.5);
    const sc = 0.85 + surgeVal * 0.32;
    g.save();
    g.translate(x, y + bob);
    g.rotate(rot);
    g.scale(sc, sc);
    g.beginPath();
    g.arc(0, 0, r, 0.3, Math.PI * 1.45);
    g.arc(r * 0.38, -r * 0.18, r * 0.48, Math.PI * 1.4, 0.4, true);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = 'rgba(138, 210, 200, 0.7)';
    g.lineWidth = 1;
    g.stroke();
    g.restore();
  }

  function drawWaterBand(g, yBase, amp, freq, phase, fill, rightYOffset = 0, edgeAlpha = 0.88) {
    g.save();
    g.beginPath();
    g.moveTo(140, MG_H + 10);
    for (let x = 140; x <= MG_W; x += 14) {
      const tX = (x - 140) / (MG_W - 140);
      const yy =
        lerp(yBase, yBase + rightYOffset, Math.pow(tX, 1.15)) +
        Math.sin(x * freq + phase) * amp * (1 - tX * 0.45);
      g.lineTo(x, yy);
    }
    g.lineTo(MG_W, MG_H + 10);
    g.closePath();
    g.fillStyle = fill;
    g.fill();

    // Crisp white paper cut wave crest
    g.beginPath();
    for (let x = 140; x <= MG_W; x += 14) {
      const tX = (x - 140) / (MG_W - 140);
      const yy =
        lerp(yBase, yBase + rightYOffset, Math.pow(tX, 1.15)) +
        Math.sin(x * freq + phase) * amp * (1 - tX * 0.45);
      if (x === 140) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.strokeStyle = `rgba(255, 255, 255, ${edgeAlpha})`;
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
  }

  function drawMistBand(g, x, y, w, h, drift) {
    g.save();
    const ox = Math.sin(drift) * 16;
    g.beginPath();
    g.moveTo(x + ox, y);
    g.quadraticCurveTo(x + ox + w * 0.35, y - h * 0.7, x + ox + w * 0.7, y);
    g.quadraticCurveTo(x + ox + w * 0.9, y + h * 0.5, x + ox + w, y + h * 0.1);
    g.lineTo(x + ox + w, y + h);
    g.quadraticCurveTo(x + ox + w * 0.5, y + h * 1.35, x + ox, y + h * 0.85);
    g.closePath();
    g.fillStyle = 'rgba(255, 255, 255, 0.46)';
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    g.lineWidth = 1;
    g.stroke();
    g.restore();
  }

  function drawCuppedHands(g, x, y, openT) {
    // Stylized warm paper-cut cupped hands gently cradling the boat at the pool edge
    const spread = easeOutCubic(clamp(openT)) * 22;
    const drop = easeOutCubic(clamp(openT)) * 18;
    const alpha = 1 - clamp(openT * 1.2);
    if (alpha <= 0.01) return;

    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y + drop);

    // Left cupped palm
    g.save();
    g.translate(-spread, 0);
    g.rotate(-0.14 - openT * 0.25);
    drawPaperPoly(
      g,
      [[-58, 12], [-22, 4], [-2, 12], [-8, 28], [-54, 30]],
      '#f7dfd0',
      { shadow: 0.14, shadowBlur: 8, shadowY: 3, edgeWidth: 1.4, grain: false }
    );
    g.restore();

    // Right cupped palm
    g.save();
    g.translate(spread, 0);
    g.rotate(0.14 + openT * 0.25);
    drawPaperPoly(
      g,
      [[58, 12], [22, 4], [2, 12], [8, 28], [54, 30]],
      '#f4d6c4',
      { shadow: 0.14, shadowBlur: 8, shadowY: 3, edgeWidth: 1.4, grain: false }
    );
    g.restore();

    g.restore();
  }

  function drawStep2(g) {
    // Cached static paper-cut cliffs & distant mountain backdrop
    g.drawImage(ensureWaterfallBackdrop(), 0, 0);

    const wSpeed = 32 + surge * 26;

    // Tier 1 waterfall & stepped pool
    drawPleatedWaterfall(g, 118, 46, 142, 48, 5, wSpeed, waterfallTime);
    g.save();
    roundRect(g, 92, 134, 152, 16, 8);
    g.fillStyle = '#97d8cf';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
    drawFoamCurl(g, 126, 140, 10, -0.3, waterfallTime, surge);
    drawFoamCurl(g, 158, 138, 11, 0.5, waterfallTime, surge);

    // Tier 2 waterfall & stepped pool
    drawPleatedWaterfall(g, 154, 144, 242, 60, 6, wSpeed * 1.1, waterfallTime + 0.3);
    g.save();
    roundRect(g, 128, 232, 164, 18, 9);
    g.fillStyle = '#82ccc3';
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.4;
    g.stroke();
    g.restore();
    drawFoamCurl(g, 166, 238, 11, -0.4, waterfallTime + 1.1, surge);
    drawFoamCurl(g, 204, 238, 12, 0.3, waterfallTime + 0.5, surge);

    // Tier 3 main waterfall into bottom splash pool
    drawPleatedWaterfall(g, 194, 244, 344, 72, 7, wSpeed * 1.2, waterfallTime + 0.7);

    // Distant downstream aqua stream ribbon (right horizon)
    g.save();
    g.beginPath();
    g.moveTo(395, 316);
    g.quadraticCurveTo(540, 294, 760, 272);
    g.lineTo(760, 326);
    g.quadraticCurveTo(560, 348, 395, 376);
    g.closePath();
    g.fillStyle = '#9cd9d1';
    g.fill();
    g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();

    // Animated bottom splash pool layered paper wave bands
    const waveAmp = 2.2 + surge * 6.5;
    drawWaterBand(g, 336, waveAmp, 0.035, waterfallTime * (2.0 + surge * 2.2), '#8ad2c8', -42);
    drawWaterBand(g, 358, waveAmp * 0.9, 0.03, -waterfallTime * (1.7 + surge * 1.8) + 1.4, '#6fc0b8', -36);

    // Swirling foam curls at the base of Tier 3 waterfall
    drawFoamCurl(g, 206, 340, 14, -0.2, waterfallTime, surge);
    drawFoamCurl(g, 236, 336, 16, 0.25, waterfallTime + 0.8, surge);
    drawFoamCurl(g, 266, 342, 13, 0.7, waterfallTime + 1.6, surge);

    // Gentle white translucent paper mist strips
    drawMistBand(g, 88, 128, 165, 13, waterfallTime * 0.65);
    drawMistBand(g, 124, 226, 185, 14, waterfallTime * 0.52 + 1.8);
    drawMistBand(g, 168, 324, 215, 16, waterfallTime * 0.45 + 3.2);
    drawMistBand(g, 420, 296, 190, 12, waterfallTime * 0.35 + 0.7);

    // Expanding ripples on pool
    for (const rp of ripples) {
      const k = rp.life / rp.max;
      g.save();
      g.strokeStyle = rp.color;
      g.globalAlpha = (1 - k) * 0.8;
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(rp.x, rp.y, lerp(8, rp.maxR, easeOutCubic(k)), lerp(3, rp.maxR * 0.34, easeOutCubic(k)), 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }

    // Foreground launch stone bank & step so waves tuck cleanly behind it
    drawPaperPoly(
      g,
      [[-10, 338], [148, 336], [216, 372], [242, 470], [-10, 470]],
      '#9cb5af',
      { shadow: 0.14, shadowBlur: 10, shadowY: -2, edgeWidth: 1.6 }
    );
    drawPaperPoly(
      g,
      [[104, 378], [242, 374], [260, 416], [116, 424]],
      '#ded8c8',
      { shadow: 0.1, shadowBlur: 6, shadowY: 2, edgeWidth: 1.5 }
    );

    // The origami boat (either waiting at pool edge or drifting downstream)
    const wish = chosenWish || WISHES[0];
    if (releaseState === 'waiting') {
      const idleBob = Math.sin(waterfallTime * 2.5) * (1.5 + surge * 2.2);
      const idleRot = Math.sin(waterfallTime * 2.1) * (0.02 + surge * 0.05);
      drawCuppedHands(g, BOAT_POOL_POS.x, BOAT_POOL_POS.y + 18, 0);
      drawOrigamiBoat(g, BOAT_POOL_POS.x, BOAT_POOL_POS.y + idleBob, 0.84, idleRot, paper, wish, 1, 1);

      // Ring indicator around the boat (Sage = calm window, Coral = turbulent)
      const ringColor = isCalm ? PALETTE.sage : PALETTE.coral;
      const ringRadius = 56 + (isCalm ? Math.sin(waterfallTime * 3.5) * 2.5 : Math.sin(waterfallTime * 9) * 1.5);
      const calmMeter = clamp(1 - surge);

      if (calmStreakPrompt > 0.02) {
        g.save();
        g.strokeStyle = rgba(PALETTE.sage, calmStreakPrompt * 0.55);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(
          BOAT_POOL_POS.x,
          BOAT_POOL_POS.y - 6,
          ringRadius + (1 - calmStreakPrompt) * 24,
          0,
          Math.PI * 2
        );
        g.stroke();
        g.restore();
      }

      drawRing(g, BOAT_POOL_POS.x, BOAT_POOL_POS.y - 6, ringRadius, calmMeter, ringColor, 4.5, 'rgba(255,255,255,0.55)');

      // Inner calm threshold marker tick on ring
      const threshAngle = -Math.PI / 2 + Math.PI * 2 * (1 - CALM_THRESHOLD);
      g.save();
      g.strokeStyle = PALETTE.ink;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(
        BOAT_POOL_POS.x + Math.cos(threshAngle) * (ringRadius - 6),
        BOAT_POOL_POS.y - 6 + Math.sin(threshAngle) * (ringRadius - 6)
      );
      g.lineTo(
        BOAT_POOL_POS.x + Math.cos(threshAngle) * (ringRadius + 6),
        BOAT_POOL_POS.y - 6 + Math.sin(threshAngle) * (ringRadius + 6)
      );
      g.stroke();
      g.restore();

      // Status pill above boat ring
      drawPill(
        g,
        BOAT_POOL_POS.x,
        BOAT_POOL_POS.y - 88,
        isCalm ? t('水势平缓 · 可放流', 'Calm Window · Ready') : t('浪涌湍急 · 暂候', 'Turbulent · Wait'),
        {
          size: 11.5,
          align: 'center',
          color: isCalm ? PALETTE.sage : PALETTE.coral,
          fill: isCalm ? 'rgba(244, 252, 248, 0.92)' : 'rgba(255, 244, 240, 0.92)'
        }
      );
    } else if (releaseState === 'floating') {
      drawCuppedHands(g, BOAT_POOL_POS.x, BOAT_POOL_POS.y + 18, clamp(releaseT * 3.5));
      const bPos = getFloatingBoatPos(releaseT);
      drawOrigamiBoat(g, bPos.x, bPos.y, bPos.scale, bPos.rot, paper, wish, 1, 1, bPos.alpha);
    } else {
      // Gently show tiny distant boat on horizon after finish() while result card is displayed
      const driftHold = Math.sin(waterfallTime * 2) * 1.5;
      drawOrigamiBoat(g, 712, 282 + driftHold, 0.21, 0.02, paper, wish, 1, 1, 0.34);
    }

    // Foreground water crest slightly lapping at bottom right bank
    drawWaterBand(g, 392, waveAmp * 0.85, 0.028, waterfallTime * (1.8 + surge * 1.5) + 2.3, '#58a8a1', -46, 0.82);

    // Drifting sakura petals on the canyon breeze & water
    for (const p of driftPetals) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = 0.82;
      g.beginPath();
      g.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
      g.fillStyle = p.color;
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.75)';
      g.lineWidth = 0.7;
      g.stroke();
      g.restore();
    }

    // Release button (visible while waiting)
    if (releaseState === 'waiting') {
      // Custom calm-sage / turbulent-coral button using drawCard-matched tactile styling
      const dy = pressedRelease ? 2 : hoverRelease ? -1 : 0;
      const lift = pressedRelease ? 1 : hoverRelease ? 5 : 3;
      const btnFill = isCalm
        ? (hoverRelease ? '#4b8677' : PALETTE.sage)
        : (hoverRelease ? '#e5735e' : PALETTE.coral);
      drawCard(g, RELEASE_BTN.x, RELEASE_BTN.y + dy, RELEASE_BTN.w, RELEASE_BTN.h, {
        fill: btnFill,
        stroke: isCalm ? 'rgba(38, 74, 65, 0.38)' : 'rgba(160, 60, 45, 0.35)',
        radius: 14,
        shadow: 0.18,
        lift,
        edge: 1.4
      });
      drawText(g, t('放 流', 'Release'), RELEASE_BTN.x + RELEASE_BTN.w / 2, RELEASE_BTN.y + dy + RELEASE_BTN.h / 2 + 1, {
        size: 16,
        weight: 600,
        color: '#fffaf3',
        align: 'center',
        baseline: 'middle',
        serif: true
      });
    }
  }

  // --------------------------------------------------------------------------
  // Main draw
  // --------------------------------------------------------------------------

  function draw(g, time = 0) {
    drawPaperBackground(g);

    if (step === 0) {
      drawStep0(g, time);
    } else if (step === 1) {
      drawStep1(g, time);
    } else {
      drawStep2(g);
    }

    particles.draw(g);
    floaters.draw(g);
  }

  // --------------------------------------------------------------------------
  // Pointer & Keyboard Input
  // --------------------------------------------------------------------------

  function pointerDown(x, y) {
    if (finished) return;

    if (step === 0) {
      if (subPhase === 'pickColor') {
        for (let i = 0; i < SWATCH_RECTS.length; i++) {
          if (hitRect(SWATCH_RECTS[i], x, y)) {
            selectPaperColor(i);
            return;
          }
        }
        return;
      }
      if (subPhase === 'folding') {
        if (hitRect(REPICK_BTN, x, y)) {
          repickPaperColor();
          return;
        }
        if (foldMode !== 'idle') return;
        const spec = FOLD_STEPS[foldIdx];
        const anchor = getFoldAnchor(foldIdx);
        const gx = anchor.x + spec.grab.x;
        const gy = anchor.y + spec.grab.y;
        const altGx = spec.altGrab ? anchor.x + spec.altGrab.x : -9999;
        const altGy = spec.altGrab ? anchor.y + spec.altGrab.y : -9999;

        const nearPrimary = hitCircle(gx, gy, 54, x, y);
        const nearAlt = spec.altGrab && hitCircle(altGx, altGy, 54, x, y);
        // Generous fallback: allow dragging anywhere on the central paper sheet
        const onSheet = hitRect({ x: 250, y: 105, w: 260, h: 240 }, x, y);

        if (nearPrimary || nearAlt || onSheet) {
          drag.active = true;
          drag.startX = x;
          drag.startY = y;
          drag.curX = x;
          drag.curY = y;
          drag.useAlt = Boolean(nearAlt && !nearPrimary);
          foldMode = 'dragging';
          sfx('tick', 0.35);
        }
      }
    } else if (step === 1) {
      if (wishAnimActive) return;
      for (let i = 0; i < WISH_CARD_RECTS.length; i++) {
        if (hitRect(WISH_CARD_RECTS[i], x, y)) {
          selectWish(i);
          return;
        }
      }
    } else if (step === 2) {
      if (releaseState !== 'waiting') return;
      if (hitRect(RELEASE_BTN, x, y)) {
        pressedRelease = true;
        return;
      }
      // Also allow clicking directly on the boat / ring
      if (hitCircle(BOAT_POOL_POS.x, BOAT_POOL_POS.y - 6, 66, x, y)) {
        triggerRelease(false);
      }
    }
  }

  function pointerMove(x, y) {
    if (finished) return;

    if (step === 0) {
      if (subPhase === 'pickColor') {
        let next = -1;
        for (let i = 0; i < SWATCH_RECTS.length; i++) {
          if (hitRect(SWATCH_RECTS[i], x, y)) {
            next = i;
            break;
          }
        }
        if (next !== hoverSwatch && next >= 0) {
          sfx('tick', 0.2);
          focusSwatch = next;
        }
        hoverSwatch = next;
        return;
      }
      if (subPhase === 'folding') {
        hoverRepick = hitRect(REPICK_BTN, x, y);
        if (drag.active && foldMode === 'dragging') {
          drag.curX = x;
          drag.curY = y;
          const spec = FOLD_STEPS[foldIdx];
          const dir = drag.useAlt && spec.altDir ? spec.altDir : spec.dir;
          const dx = x - drag.startX;
          const dy = y - drag.startY;
          const proj = dx * dir.x + dy * dir.y;
          foldT = clamp(proj / spec.travel, 0, 1);

          if (foldT >= 0.88) {
            drag.active = false;
            const mag = Math.hypot(dx, dy) || 1;
            const dot = proj / mag;
            const label = dot >= 0.88 ? 'great' : dot >= 0.65 ? 'good' : 'ok';
            const acc = dot >= 0.88 ? 1.0 : dot >= 0.65 ? 0.8 : 0.6;
            foldT = 1;
            completeFold(acc, label);
          }
        }
      }
    } else if (step === 1) {
      if (wishAnimActive) {
        hoverWish = -1;
        return;
      }
      let next = -1;
      for (let i = 0; i < WISH_CARD_RECTS.length; i++) {
        if (hitRect(WISH_CARD_RECTS[i], x, y)) {
          next = i;
          break;
        }
      }
      if (next !== hoverWish && next >= 0) {
        sfx('tick', 0.2);
        focusWish = next;
      }
      hoverWish = next;
    } else if (step === 2) {
      hoverRelease = releaseState === 'waiting' && hitRect(RELEASE_BTN, x, y);
    }
  }

  function pointerUp(x, y) {
    if (finished) return;

    if (step === 0 && subPhase === 'folding' && drag.active) {
      drag.active = false;
      const spec = FOLD_STEPS[foldIdx];
      const dir = drag.useAlt && spec.altDir ? spec.altDir : spec.dir;
      const dx = x - drag.startX;
      const dy = y - drag.startY;
      const mag = Math.hypot(dx, dy);
      const proj = dx * dir.x + dy * dir.y;

      if (foldT >= 0.48) {
        const dot = mag > 10 ? proj / mag : 0.7;
        const label = dot >= 0.88 ? 'great' : dot >= 0.65 ? 'good' : 'ok';
        const acc = dot >= 0.88 ? 1.0 : dot >= 0.65 ? 0.8 : 0.6;
        foldT = 1;
        completeFold(acc, label);
      } else {
        if (mag < 12) {
          floaters.spawn(
            t('沿箭头拖拽或按空格', 'Drag arrow or Space'),
            380,
            146,
            PALETTE.sage,
            15
          );
        }
        foldMode = 'returning';
      }
    } else if (step === 2 && pressedRelease) {
      const wasPressed = pressedRelease;
      pressedRelease = false;
      if (wasPressed && releaseState === 'waiting' && hitRect(RELEASE_BTN, x, y)) {
        triggerRelease(false);
      }
    }
  }

  function keyDown(code) {
    if (finished) return;

    if (step === 0) {
      if (subPhase === 'pickColor') {
        if (code === 'Digit1' || code === 'Numpad1') selectPaperColor(0);
        else if (code === 'Digit2' || code === 'Numpad2') selectPaperColor(1);
        else if (code === 'Digit3' || code === 'Numpad3') selectPaperColor(2);
        else if (code === 'Digit4' || code === 'Numpad4') selectPaperColor(3);
        else if (code === 'ArrowLeft') {
          focusSwatch = (focusSwatch + 3) % 4;
          sfx('tick', 0.25);
        } else if (code === 'ArrowRight') {
          focusSwatch = (focusSwatch + 1) % 4;
          sfx('tick', 0.25);
        } else if (code === 'Space' || code === 'Enter') {
          selectPaperColor(focusSwatch);
        }
        return;
      }
      if (subPhase === 'folding') {
        if (code === 'Space' || code === 'Enter') {
          triggerAutoFold();
        }
      }
    } else if (step === 1) {
      if (wishAnimActive) return;
      if (code === 'ArrowRight') {
        focusWish = (focusWish + 1) % 8;
        sfx('tick', 0.25);
      } else if (code === 'ArrowLeft') {
        focusWish = (focusWish + 7) % 8;
        sfx('tick', 0.25);
      } else if (code === 'ArrowDown') {
        focusWish = (focusWish + 4) % 8;
        sfx('tick', 0.25);
      } else if (code === 'ArrowUp') {
        focusWish = (focusWish + 4) % 8;
        sfx('tick', 0.25);
      } else if (code === 'Space' || code === 'Enter') {
        selectWish(focusWish);
      } else if (code.startsWith('Digit') || code.startsWith('Numpad')) {
        const n = parseInt(code.slice(-1), 10);
        if (n >= 1 && n <= 8) selectWish(n - 1);
      }
    } else if (step === 2) {
      if (releaseState === 'waiting' && (code === 'Space' || code === 'Enter')) {
        triggerRelease(false);
      }
    }
  }

  function keyUp() {}

  function destroy() {
    particles.clear();
    ripples.length = 0;
  }

  // Track internal clock in case director calls draw(g) without passing time
  let internalTime = 0;
  return {
    update(dt, time) {
      const clampedDt = Math.min(dt || 0.016, 0.05);
      internalTime = typeof time === 'number' ? time : internalTime + clampedDt;
      update(clampedDt);
    },
    draw(g) {
      draw(g, internalTime);
    },
    pointerDown,
    pointerMove,
    pointerUp,
    keyDown,
    keyUp,
    destroy
  };
}
