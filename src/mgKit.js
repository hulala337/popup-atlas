// ============================================================================
// mgKit.js — Shared Washi-Paper Canvas Toolkit for Pop-up Atlas Secret Mini-games
// All mini-games draw on a 760 x 460 logical canvas (DPR handled by director).
// Aesthetic: bright watercolor washi, ink-dark typography, coral seal accents,
// crisp paper-cut edges, soft drop shadows — ZERO neon glow.
// ============================================================================

export const MG_W = 760;
export const MG_H = 460;

export const PALETTE = {
  paper: '#fbf7ee',
  paperDeep: '#f1e8d6',
  paperShade: '#e6dcc8',
  ink: '#2b3530',
  inkSoft: '#5d6b64',
  inkFaint: 'rgba(43, 53, 48, 0.35)',
  sage: '#3f7568',
  sageLight: '#7fb3a2',
  mint: '#b8e3d4',
  aqua: '#8ad2c8',
  teal: '#3fa3a6',
  coral: '#e06a54',
  vermilion: '#d45145',
  apricot: '#f2a97c',
  gold: '#e2b552',
  goldDeep: '#c9952f',
  butter: '#f4c44e',
  sakura: '#f4b2bd',
  sakuraDeep: '#e88a9c',
  lavender: '#9b8ad4',
  sky: '#cfe6f2',
  skyDeep: '#8ec0d8',
  matcha: '#7fae5a',
  matchaDeep: '#4f7d3a',
  bark: '#8c6544',
  barkLight: '#b8906a',
  stone: '#b7b3a8',
  slate: '#6c8fa3',
  snow: '#ffffff'
};

export const FONT_SERIF = '"Noto Serif SC", "Songti SC", "STSong", "SimSun", "Source Han Serif SC", serif';
export const FONT_SANS = '"Inter", "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Microsoft YaHei", system-ui, sans-serif';

// ---------------------------------------------------------------------------
// Math helpers
// ---------------------------------------------------------------------------
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOutSine = (t) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;
export const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

// Deterministic seeded random (returns function)
export function seededRandom(seed = 1) {
  let s = Math.floor(seed * 9973) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Color helpers
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
export function rgba(hex, a = 1) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
export function mixColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(lerp(a.r, b.r, t));
  const g = Math.round(lerp(a.g, b.g, t));
  const bl = Math.round(lerp(a.b, b.b, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

// ---------------------------------------------------------------------------
// Paper background (cached)
// ---------------------------------------------------------------------------
const paperCache = new Map();
export function drawPaperBackground(g, w = MG_W, h = MG_H, tint = PALETTE.paper) {
  const key = `${w}x${h}:${tint}`;
  let cached = paperCache.get(key);
  if (!cached) {
    cached = document.createElement('canvas');
    cached.width = w;
    cached.height = h;
    const c = cached.getContext('2d');
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
    const rnd = seededRandom(7.31);
    // Soft mottled watercolor wash
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 60 + rnd() * 160;
      const grad = c.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(232, 222, 200, 0.16)');
      grad.addColorStop(1, 'rgba(232, 222, 200, 0)');
      c.fillStyle = grad;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Kozo fibres
    c.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const a = rnd() * Math.PI * 2;
      const len = 3 + rnd() * 14;
      c.strokeStyle = rnd() > 0.5 ? 'rgba(196, 180, 150, 0.16)' : 'rgba(255, 255, 255, 0.5)';
      c.lineWidth = 0.6 + rnd() * 0.6;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(a + 0.6) * len * 0.5, y + Math.sin(a + 0.6) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
      c.stroke();
    }
    // Faint specks
    for (let i = 0; i < 140; i++) {
      c.fillStyle = 'rgba(150, 130, 100, 0.12)';
      c.beginPath();
      c.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 0.9, 0, Math.PI * 2);
      c.fill();
    }
    paperCache.set(key, cached);
  }
  g.drawImage(cached, 0, 0, w, h);
}

// ---------------------------------------------------------------------------
// Shapes & cards
// ---------------------------------------------------------------------------
export function roundRect(g, x, y, w, h, r = 10) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.lineTo(x + w - rr, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rr);
  g.lineTo(x + w, y + h - rr);
  g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  g.lineTo(x + rr, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rr);
  g.lineTo(x, y + rr);
  g.quadraticCurveTo(x, y, x + rr, y);
  g.closePath();
}

/**
 * Paper card with crisp white cut-edge and soft drop shadow.
 * opts: { fill, stroke, radius, shadow (0..1), lift (px), edge (white cut-edge px) }
 */
export function drawCard(g, x, y, w, h, opts = {}) {
  const {
    fill = PALETTE.snow,
    stroke = 'rgba(110, 132, 122, 0.28)',
    radius = 12,
    shadow = 0.18,
    lift = 4,
    edge = 0
  } = opts;
  g.save();
  if (shadow > 0) {
    g.shadowColor = `rgba(40, 52, 47, ${shadow})`;
    g.shadowBlur = 10 + lift * 2;
    g.shadowOffsetY = lift;
  }
  roundRect(g, x, y, w, h, radius);
  g.fillStyle = fill;
  g.fill();
  g.restore();
  if (edge > 0) {
    g.save();
    roundRect(g, x + edge * 0.5, y + edge * 0.5, w - edge, h - edge, Math.max(2, radius - edge * 0.5));
    g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    g.lineWidth = edge;
    g.stroke();
    g.restore();
  }
  if (stroke) {
    roundRect(g, x, y, w, h, radius);
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }
}

/**
 * Text helper.
 * opts: { size, weight, color, align, baseline, serif, letterSpacing(ignored), alpha, maxWidth }
 */
export function drawText(g, text, x, y, opts = {}) {
  const {
    size = 14,
    weight = 500,
    color = PALETTE.ink,
    align = 'left',
    baseline = 'alphabetic',
    serif = false,
    alpha = 1,
    maxWidth
  } = opts;
  g.save();
  g.globalAlpha *= alpha;
  g.font = `${weight} ${size}px ${serif ? FONT_SERIF : FONT_SANS}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = baseline;
  if (maxWidth) g.fillText(text, x, y, maxWidth);
  else g.fillText(text, x, y);
  g.restore();
}

// Wrap text into lines that fit maxWidth; returns array of lines
export function wrapText(g, text, maxWidth, size = 14, serif = false, weight = 400) {
  g.save();
  g.font = `${weight} ${size}px ${serif ? FONT_SERIF : FONT_SANS}`;
  const lines = [];
  let line = '';
  // Works for CJK (char by char) and latin (word aware)
  const tokens = /[\u3400-\u9fff]/.test(text) ? text.split('') : text.split(/(\s+)/);
  for (const tok of tokens) {
    const test = line + tok;
    if (g.measureText(test).width > maxWidth && line.trim().length) {
      lines.push(line.trim());
      line = tok.trimStart();
    } else {
      line = test;
    }
  }
  if (line.trim().length) lines.push(line.trim());
  g.restore();
  return lines;
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------
/** btn: { x, y, w, h, label, primary?, disabled?, icon? } */
export function drawButton(g, btn, hover = false, pressed = false) {
  const { x, y, w, h, label, primary = false, disabled = false } = btn;
  const lift = disabled ? 0 : pressed ? 1 : hover ? 5 : 3;
  const dy = disabled ? 0 : pressed ? 2 : hover ? -1 : 0;
  const fill = disabled
    ? '#ece7dc'
    : primary
      ? (hover ? '#e5735e' : PALETTE.coral)
      : (hover ? '#ffffff' : '#fdfaf3');
  drawCard(g, x, y + dy, w, h, {
    fill,
    stroke: primary ? 'rgba(160, 60, 45, 0.35)' : 'rgba(110, 132, 122, 0.35)',
    radius: Math.min(12, h / 2),
    shadow: disabled ? 0.05 : 0.16,
    lift,
    edge: primary ? 0 : 1.5
  });
  drawText(g, label, x + w / 2, y + dy + h / 2 + 1, {
    size: Math.min(15, h * 0.42),
    weight: 600,
    color: disabled ? '#a9a59b' : primary ? '#fffaf3' : PALETTE.ink,
    align: 'center',
    baseline: 'middle'
  });
}

export function hitRect(r, px, py) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function hitCircle(cx, cy, radius, px, py) {
  return dist(cx, cy, px, py) <= radius;
}

// ---------------------------------------------------------------------------
// Watercolor & paper motifs
// ---------------------------------------------------------------------------
export function watercolorBlob(g, x, y, r, color, alpha = 0.35, seed = 1) {
  const rnd = seededRandom(seed);
  g.save();
  for (let layer = 0; layer < 3; layer++) {
    g.beginPath();
    const pts = 14;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr = r * (0.82 + rnd() * 0.3) * (1 - layer * 0.12);
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr * 0.92;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = rgba(color, alpha * (0.5 + layer * 0.22));
    g.fill();
  }
  g.restore();
}

// Ink brush stroke from (x1,y1) to (x2,y2) with tapering width
export function brushStroke(g, x1, y1, x2, y2, width = 6, color = PALETTE.ink, alpha = 0.9) {
  const steps = 12;
  g.save();
  g.fillStyle = color;
  g.globalAlpha *= alpha;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = lerp(x1, x2, t);
    const py = lerp(y1, y2, t);
    const wv = width * Math.sin(Math.PI * clamp(t * 0.9 + 0.08));
    g.beginPath();
    g.arc(px, py, Math.max(0.4, wv * 0.5), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

// Five-petal sakura blossom
export function drawSakura(g, x, y, r, color = PALETTE.sakura, rot = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i / 5) * Math.PI * 2);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(r * 0.55, -r * 0.25, r * 0.6, -r * 0.95, r * 0.08, -r * 1.0);
    g.lineTo(0, -r * 0.86);
    g.lineTo(-r * 0.08, -r * 1.0);
    g.bezierCurveTo(-r * 0.6, -r * 0.95, -r * 0.55, -r * 0.25, 0, 0);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 0.8;
    g.stroke();
    g.restore();
  }
  g.fillStyle = PALETTE.gold;
  g.beginPath();
  g.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

// Maple leaf (7-point stylised)
export function drawMapleLeaf(g, x, y, r, color = PALETTE.coral, rot = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  g.beginPath();
  const pts = [
    [0, -1], [0.18, -0.55], [0.55, -0.72], [0.42, -0.32], [0.95, -0.18], [0.5, 0.08],
    [0.62, 0.42], [0.12, 0.28], [0.06, 0.62], [0, 0.95],
    [-0.06, 0.62], [-0.12, 0.28], [-0.62, 0.42], [-0.5, 0.08], [-0.95, -0.18], [-0.42, -0.32],
    [-0.55, -0.72], [-0.18, -0.55]
  ];
  pts.forEach(([px, py], i) => {
    if (i === 0) g.moveTo(px * r, py * r);
    else g.lineTo(px * r, py * r);
  });
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 1;
  g.stroke();
  g.strokeStyle = 'rgba(120, 40, 25, 0.35)';
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(0, r * 0.95);
  g.lineTo(0, -r * 0.7);
  g.stroke();
  g.restore();
}

// Ginkgo fan leaf
export function drawGinkgoLeaf(g, x, y, r, color = PALETTE.butter, rot = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  g.beginPath();
  g.moveTo(0, r * 0.2);
  g.arc(0, r * 0.2, r, -Math.PI * 0.85, -Math.PI * 0.15);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)';
  g.lineWidth = 1;
  g.stroke();
  g.strokeStyle = rgba(PALETTE.goldDeep, 0.6);
  g.beginPath();
  g.moveTo(0, r * 0.2);
  g.lineTo(0, r * 0.75);
  g.stroke();
  g.restore();
}

// Six-arm paper snowflake
export function drawSnowflake(g, x, y, r, color = PALETTE.skyDeep, rot = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.2, r * 0.12);
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i / 6) * Math.PI * 2);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.55);
    g.lineTo(r * 0.28, -r * 0.78);
    g.moveTo(0, -r * 0.55);
    g.lineTo(-r * 0.28, -r * 0.78);
    g.stroke();
    g.restore();
  }
  g.restore();
}

// Lotus leaf (top-down) with notch
export function drawLotusPad(g, x, y, r, color = PALETTE.matcha, rot = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, r, 0.22, Math.PI * 2 - 0.22);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 1.2;
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 7; i++) {
    const a = 0.5 + (i / 7) * (Math.PI * 2 - 1.0);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    g.stroke();
  }
  g.restore();
}

// Folded origami crane silhouette (side view)
export function drawCrane(g, x, y, s, color = PALETTE.snow, flap = 0, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.globalAlpha *= alpha;
  g.fillStyle = color;
  g.strokeStyle = 'rgba(120, 132, 126, 0.55)';
  g.lineWidth = 0.9;
  // body
  g.beginPath();
  g.moveTo(-s * 1.0, -s * 0.15);
  g.lineTo(-s * 0.15, s * 0.12);
  g.lineTo(s * 0.55, -s * 0.05);
  g.lineTo(s * 1.05, -s * 0.55);
  g.lineTo(s * 0.62, s * 0.18);
  g.lineTo(-s * 0.1, s * 0.32);
  g.closePath();
  g.fill();
  g.stroke();
  // wing
  const wy = -s * (0.6 + flap * 0.5);
  g.beginPath();
  g.moveTo(-s * 0.3, s * 0.05);
  g.lineTo(s * 0.05, wy);
  g.lineTo(s * 0.32, s * 0.02);
  g.closePath();
  g.fillStyle = mixColor('#ffffff', '#e3ebe7', 0.4);
  g.fill();
  g.stroke();
  g.restore();
}

// Star rating (folded paper stars)
export function drawStars(g, cx, cy, filled, max = 3, size = 16, gap = 8) {
  const total = max * size * 2 + (max - 1) * gap;
  let x = cx - total / 2 + size;
  for (let i = 0; i < max; i++) {
    drawStar(g, x, cy, size, i < filled ? PALETTE.gold : '#e5ded0', i < filled ? PALETTE.goldDeep : '#cfc6b4');
    x += size * 2 + gap;
  }
}

export function drawStar(g, x, y, r, fill = PALETTE.gold, stroke = PALETTE.goldDeep) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = 1;
  g.stroke();
  // fold crease
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(0, r * 0.4);
  g.stroke();
  g.restore();
}

// Vermilion seal stamp with 1-2 characters
export function drawSeal(g, x, y, size, text, color = PALETTE.vermilion, rot = -0.08, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  roundRect(g, -size / 2, -size / 2, size, size, size * 0.14);
  g.fillStyle = color;
  g.fill();
  roundRect(g, -size / 2 + 3, -size / 2 + 3, size - 6, size - 6, size * 0.1);
  g.strokeStyle = 'rgba(255, 246, 236, 0.85)';
  g.lineWidth = 1.4;
  g.stroke();
  g.fillStyle = '#fff6ec';
  g.font = `700 ${text.length > 1 ? size * 0.36 : size * 0.58}px ${FONT_SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (text.length > 1) {
    g.fillText(text[0], 0, -size * 0.18);
    g.fillText(text[1], 0, size * 0.2);
  } else {
    g.fillText(text, 0, size * 0.03);
  }
  g.restore();
}

// Timer ring / progress arc
export function drawRing(g, x, y, r, t, color = PALETTE.coral, width = 4, bg = 'rgba(110, 132, 122, 0.18)') {
  g.save();
  g.lineCap = 'round';
  g.lineWidth = width;
  g.strokeStyle = bg;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = color;
  g.beginPath();
  g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(t));
  g.stroke();
  g.restore();
}

// Horizontal progress bar
export function drawBar(g, x, y, w, h, t, color = PALETTE.sage, bg = 'rgba(110, 132, 122, 0.16)') {
  roundRect(g, x, y, w, h, h / 2);
  g.fillStyle = bg;
  g.fill();
  if (t > 0.001) {
    roundRect(g, x, y, Math.max(h, w * clamp(t)), h, h / 2);
    g.fillStyle = color;
    g.fill();
  }
}

// Small label pill (e.g. "第 2 / 3 步")
export function drawPill(g, x, y, text, opts = {}) {
  const { size = 11, color = PALETTE.sage, fill = 'rgba(63, 117, 104, 0.1)', align = 'left' } = opts;
  g.save();
  g.font = `600 ${size}px ${FONT_SANS}`;
  const w = g.measureText(text).width + size * 1.6;
  const h = size * 2;
  const px = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  roundRect(g, px, y, w, h, h / 2);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = rgba('#3f7568', 0.25);
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, px + w / 2, y + h / 2 + 0.5);
  g.restore();
  return { x: px, y, w, h };
}

// Floating judgement text (returns updater list helper)
export function createFloaters() {
  const items = [];
  return {
    spawn(text, x, y, color = PALETTE.coral, size = 18) {
      items.push({ text, x, y, color, size, life: 0, max: 0.9 });
    },
    update(dt) {
      for (let i = items.length - 1; i >= 0; i--) {
        items[i].life += dt;
        if (items[i].life >= items[i].max) items.splice(i, 1);
      }
    },
    draw(g) {
      for (const it of items) {
        const t = it.life / it.max;
        drawText(g, it.text, it.x, it.y - easeOutCubic(t) * 26, {
          size: it.size,
          weight: 700,
          color: it.color,
          align: 'center',
          baseline: 'middle',
          serif: true,
          alpha: 1 - t * t
        });
      }
    }
  };
}

// ---------------------------------------------------------------------------
// Paper confetti / petal particle system (no glow)
// shapes: 'petal' | 'sakura' | 'maple' | 'ginkgo' | 'snow' | 'dot' | 'diamond' | 'bubble'
// ---------------------------------------------------------------------------
export function createParticles() {
  const list = [];
  return {
    spawn(x, y, opts = {}) {
      const {
        count = 12,
        colors = [PALETTE.sakura, PALETTE.snow, PALETTE.gold],
        speed = 120,
        spread = Math.PI * 2,
        angle = -Math.PI / 2,
        size = 6,
        life = 1.4,
        gravity = 90,
        drag = 0.9,
        shape = 'petal'
      } = opts;
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const v = speed * (0.45 + Math.random() * 0.7);
        list.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 6,
          size: size * (0.6 + Math.random() * 0.7),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 0,
          max: life * (0.7 + Math.random() * 0.6),
          gravity,
          drag,
          shape,
          sway: Math.random() * Math.PI * 2
        });
      }
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        if (p.life >= p.max) {
          list.splice(i, 1);
          continue;
        }
        p.vx *= Math.pow(p.drag, dt * 3);
        p.vy = p.vy * Math.pow(p.drag, dt * 3) + p.gravity * dt;
        p.sway += dt * 3;
        p.x += (p.vx + Math.sin(p.sway) * 12) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
    },
    draw(g) {
      for (const p of list) {
        const a = 1 - Math.pow(p.life / p.max, 2);
        switch (p.shape) {
          case 'sakura':
            drawSakura(g, p.x, p.y, p.size, p.color, p.rot, a);
            break;
          case 'maple':
            drawMapleLeaf(g, p.x, p.y, p.size, p.color, p.rot, a);
            break;
          case 'ginkgo':
            drawGinkgoLeaf(g, p.x, p.y, p.size, p.color, p.rot, a);
            break;
          case 'snow':
            drawSnowflake(g, p.x, p.y, p.size, p.color, p.rot, a);
            break;
          case 'bubble':
            g.save();
            g.globalAlpha = a * 0.85;
            g.strokeStyle = 'rgba(255,255,255,0.95)';
            g.fillStyle = rgba(p.color, 0.35);
            g.lineWidth = 1;
            g.beginPath();
            g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            g.fill();
            g.stroke();
            g.restore();
            break;
          case 'dot':
            g.save();
            g.globalAlpha = a;
            g.fillStyle = p.color;
            g.beginPath();
            g.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
            g.fill();
            g.restore();
            break;
          case 'diamond':
          case 'petal':
          default:
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.rot);
            g.globalAlpha = a;
            g.beginPath();
            if (p.shape === 'diamond') {
              g.moveTo(0, -p.size);
              g.lineTo(p.size * 0.6, 0);
              g.lineTo(0, p.size);
              g.lineTo(-p.size * 0.6, 0);
            } else {
              g.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, Math.PI * 2);
            }
            g.closePath();
            g.fillStyle = p.color;
            g.fill();
            g.strokeStyle = 'rgba(255,255,255,0.7)';
            g.lineWidth = 0.7;
            g.stroke();
            g.restore();
            break;
        }
      }
    },
    get count() {
      return list.length;
    },
    clear() {
      list.length = 0;
    }
  };
}

// ---------------------------------------------------------------------------
// Layered paper-cut hill silhouette band (for backgrounds)
// ---------------------------------------------------------------------------
export function drawHillBand(g, y, amp, color, seed = 1, w = MG_W, h = MG_H, freq = 0.012, edge = true) {
  const rnd = seededRandom(seed);
  const p1 = rnd() * 10;
  const p2 = rnd() * 10;
  g.save();
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) {
    const yy = y - Math.sin(x * freq + p1) * amp - Math.sin(x * freq * 2.3 + p2) * amp * 0.35;
    g.lineTo(x, yy);
  }
  g.lineTo(w, h);
  g.closePath();
  g.fillStyle = color;
  g.shadowColor = 'rgba(40, 52, 47, 0.14)';
  g.shadowBlur = 8;
  g.shadowOffsetY = -2;
  g.fill();
  g.restore();
  if (edge) {
    g.save();
    g.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const yy = y - Math.sin(x * freq + p1) * amp - Math.sin(x * freq * 2.3 + p2) * amp * 0.35;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// Bilingual helper factory
// ---------------------------------------------------------------------------
export function makeT(lang) {
  return (zh, en) => (lang === 'en' ? en : zh);
}
