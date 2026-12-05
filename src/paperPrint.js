import * as THREE from 'three';

// ============================================================================
// paperPrint.js — Procedural Layered Paper-Collage Illustration Engine
// Implements xikhar/papercraft craft laws:
//   * Dead matte cardstock (roughness 0.96, metalness 0.0)
//   * 3-5 contrasting inks per piece with warm-umber drop shadows & lit lips
//   * Dark-umber cut-edge ink silhouette (#3b2416) + lit-side highlight ONLY
//   * Cached CanvasTextures so 100+ instanced trees & folk cutouts stay 60+ FPS
// ============================================================================

function seeded(seed, k = 0) {
  const x = Math.sin(seed * 127.1 + k * 311.7 + 19.19) * 47453.5453;
  return x - Math.floor(x);
}

export function hexToRgb(hex) {
  const n = typeof hex === 'string' ? parseInt(hex.replace('#', ''), 16) : hex;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixHex(a, b, t) {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

// Quiet cardstock tooth + two-tone speckle + warm directional paper tone
function paintPaperFill(ctx, w, h, baseHex, seed = 1) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, mixHex(baseHex, 0xfff6e5, 0.14));
  grad.addColorStop(0.55, mixHex(baseHex, 0xffffff, 0.0));
  grad.addColorStop(1, mixHex(baseHex, 0x3b2416, 0.16));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper speckle (2 tones, quiet amplitude)
  const darkDot = mixHex(baseHex, 0x382315, 0.28);
  const lightDot = mixHex(baseHex, 0xfff8ea, 0.26);
  for (let i = 0; i < 65; i++) {
    const x = seeded(seed, i * 3) * w;
    const y = seeded(seed, i * 3 + 1) * h;
    const r = 1 + seeded(seed, i * 3 + 2) * 2.4;
    ctx.fillStyle = i % 2 === 0 ? darkDot : lightDot;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Draw a cut-paper layer with a soft warm-umber drop shadow & lit-side pale lip
function drawCutLayer(ctx, pathFn, fillStyle, { shadow = true, lip = true, lipColor = 'rgba(255,248,232,0.52)', outline = null } = {}) {
  if (shadow) {
    ctx.save();
    ctx.translate(2.5, 3.2);
    ctx.fillStyle = 'rgba(56, 33, 18, 0.28)';
    ctx.beginPath();
    pathFn(ctx);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  pathFn(ctx);
  ctx.fill();
  if (lip) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = lipColor;
    ctx.lineWidth = 3.2;
    ctx.translate(1.4, 1.4);
    ctx.beginPath();
    pathFn(ctx);
    ctx.stroke();
    ctx.restore();
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pathFn(ctx);
    ctx.stroke();
  }
  ctx.restore();
}

// Almond leaf motif (fat, countable, veined — straight from procedural-art.md)
function drawLeaf(ctx, cx, cy, rx, ry, angle, fillHex, veinHex) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  // Subtle drop shadow
  ctx.fillStyle = 'rgba(54, 32, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(1.5, 2.2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Leaf body
  ctx.fillStyle = fillHex;
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.quadraticCurveTo(0, -ry * 1.35, rx, 0);
  ctx.quadraticCurveTo(0, ry * 1.35, -rx, 0);
  ctx.closePath();
  ctx.fill();
  // Crisp pale central vein
  ctx.strokeStyle = veinHex;
  ctx.lineWidth = Math.max(1.4, ry * 0.24);
  ctx.beginPath();
  ctx.moveTo(-rx * 0.65, 0);
  ctx.lineTo(rx * 0.65, 0);
  ctx.stroke();
  ctx.restore();
}

// Five-petal blossom motif (Jiangnan peach/sakura)
function drawBlossom(ctx, cx, cy, r, petalHex, centerHex) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(54, 32, 16, 0.20)';
  ctx.beginPath();
  ctx.arc(1.5, 2, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = petalHex;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerHex;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// 1. PRINTED FOLIAGE TEXTURE LIBRARY (used on slotted cross-card trees!)
// ----------------------------------------------------------------------------
const FOLIAGE_TEX_CACHE = new Map();

export function getPrintedFoliageTexture(species) {
  if (FOLIAGE_TEX_CACHE.has(species)) return FOLIAGE_TEX_CACHE.get(species);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const specs = {
    pine:          { base: 0x346b54, mid: 0x4b8768, acc1: 0x76ad7e, acc2: 0x224a3b, vein: '#c4dec2', kind: 'conifer' },
    moss:          { base: 0x568d65, mid: 0x72ab78, acc1: 0xebd99e, acc2: 0x345e45, vein: '#e7f2d6', kind: 'broadleaf' },
    sakura:        { base: 0xe396a2, mid: 0xf4c3cb, acc1: 0xfff4ea, acc2: 0xc95569, vein: '#fff7ee', kind: 'blossom' },
    ginkgo:        { base: 0xe2a838, mid: 0xf2c85b, acc1: 0xc96b34, acc2: 0xfff0b8, vein: '#fff5cf', kind: 'broadleaf' },
    poplar_gold:   { base: 0xd99e36, mid: 0xf0c254, acc1: 0xb85e2a, acc2: 0xfae39e, vein: '#fff3c4', kind: 'broadleaf' },
    huyang:        { base: 0xd98f2b, mid: 0xf2be46, acc1: 0xb84928, acc2: 0xffe49c, vein: '#fff2c2', kind: 'broadleaf' },
    cypress:       { base: 0x3b6e52, mid: 0x528a66, acc1: 0x89b882, acc2: 0x264a38, vein: '#cce0c4', kind: 'conifer' },
    maple:         { base: 0xc9523b, mid: 0xe3784d, acc1: 0xf0b550, acc2: 0x8f2e24, vein: '#ffe5be', kind: 'broadleaf' },
    maple_cloud:   { base: 0xc44835, mid: 0xe06d46, acc1: 0xf2b852, acc2: 0x87281f, vein: '#ffe4ba', kind: 'broadleaf' },
    peach_cloud:   { base: 0xe68d9a, mid: 0xf5bdc6, acc1: 0xfff2e8, acc2: 0xc44b60, vein: '#fff6ee', kind: 'blossom' },
    frost:         { base: 0x4b7485, mid: 0x729cad, acc1: 0xf0f4f7, acc2: 0x304f5e, vein: '#f4f8fa', kind: 'snow_conifer' },
    crystal_cedar: { base: 0x3d6478, mid: 0x628ea3, acc1: 0xf3f6f8, acc2: 0x274554, vein: '#f5f8fa', kind: 'snow_conifer' }
  };
  const sp = specs[species] || specs.pine;
  const seed = [...species].reduce((a, c) => a + c.charCodeAt(0) * 13, 7);

  paintPaperFill(ctx, size, size, sp.base, seed);

  // Layered scallop foliage bands & bold countable motifs
  if (sp.kind === 'conifer' || sp.kind === 'snow_conifer') {
    for (let row = 0; row < 5; row++) {
      const y = 26 + row * 48;
      const col = row % 2 === 0 ? mixHex(sp.mid, 0xffffff, 0) : mixHex(sp.base, 0x2d1b10, 0.14);
      drawCutLayer(ctx, (c) => {
        c.moveTo(0, y + 36);
        for (let x = 0; x <= size; x += 32) {
          c.quadraticCurveTo(x + 16, y - 10, x + 32, y + 18);
        }
        c.lineTo(size, y + 48);
        c.lineTo(0, y + 48);
        c.closePath();
      }, col, { shadow: true, lip: true });
      if (sp.kind === 'snow_conifer') {
        // Chunky scalloped cream-white snow cap on each cedar tier!
        drawCutLayer(ctx, (c) => {
          c.moveTo(0, y + 6);
          for (let x = 0; x <= size; x += 32) {
            c.quadraticCurveTo(x + 16, y - 8, x + 32, y + 6);
          }
          c.lineTo(size, y + 18);
          c.lineTo(0, y + 18);
          c.closePath();
        }, '#f2f5f7', { shadow: true, lip: false });
      }
    }
    // Branch & needle strokes
    for (let i = 0; i < 18; i++) {
      const lx = 18 + seeded(seed, i * 5 + 1) * (size - 36);
      const ly = 24 + seeded(seed, i * 5 + 2) * (size - 48);
      drawLeaf(ctx, lx, ly, 16, 7, -0.5 + seeded(seed, i * 5 + 3) * 1.0, i % 3 === 0 ? mixHex(sp.acc1, 0, 0) : mixHex(sp.acc2, 0, 0), sp.vein);
    }
  } else if (sp.kind === 'blossom') {
    // Soft inner ink branches
    ctx.strokeStyle = '#5c3b29';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.quadraticCurveTo(size * 0.45, size * 0.55, size * 0.25, size * 0.25);
    ctx.moveTo(size * 0.48, size * 0.65);
    ctx.quadraticCurveTo(size * 0.65, size * 0.45, size * 0.78, size * 0.22);
    ctx.stroke();
    // Countable bold 5-petal blossoms in 3 value steps
    for (let i = 0; i < 22; i++) {
      const bx = 20 + seeded(seed, i * 4 + 1) * (size - 40);
      const by = 20 + seeded(seed, i * 4 + 2) * (size - 40);
      const br = 12 + seeded(seed, i * 4 + 3) * 10;
      const pHex = i % 3 === 0 ? mixHex(sp.acc1, 0, 0) : i % 3 === 1 ? mixHex(sp.mid, 0, 0) : mixHex(sp.acc2, 0, 0);
      drawBlossom(ctx, bx, by, br, pHex, '#f2c85b');
    }
  } else {
    // Broadleaf collage: tapered trunk branches + 20 bold contrasting almond leaves!
    ctx.strokeStyle = '#4c3220';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.lineTo(size * 0.5, size * 0.42);
    ctx.moveTo(size * 0.5, size * 0.62);
    ctx.lineTo(size * 0.22, size * 0.30);
    ctx.moveTo(size * 0.5, size * 0.56);
    ctx.lineTo(size * 0.78, size * 0.26);
    ctx.stroke();
    for (let i = 0; i < 22; i++) {
      const lx = 18 + seeded(seed, i * 5 + 1) * (size - 36);
      const ly = 18 + seeded(seed, i * 5 + 2) * (size - 40);
      const rx = 16 + seeded(seed, i * 5 + 3) * 10;
      const ang = (seeded(seed, i * 5 + 4) - 0.5) * 2.4;
      const fill = i % 5 === 0 ? mixHex(sp.acc1, 0, 0) : i % 3 === 0 ? mixHex(sp.acc2, 0, 0) : mixHex(sp.mid, 0, 0);
      drawLeaf(ctx, lx, ly, rx, rx * 0.52, ang, fill, sp.vein);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  FOLIAGE_TEX_CACHE.set(species, tex);
  return tex;
}

// ----------------------------------------------------------------------------
// 2. REGIONAL MOUNTAIN MINERAL-STRATA PRINT TEXTURES (Zhangye Danxia, Qinglv, Snow!)
// ----------------------------------------------------------------------------
const MTN_TEX_CACHE = new Map();

export function getMountainPrintTexture(style) {
  if (MTN_TEX_CACHE.has(style)) return MTN_TEX_CACHE.get(style);
  const w = 256, h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (style === 'karst_peaks') {
    // Zhangye Seven-Color Danxia diagonal mineral strata! (张掖七彩丹霞斜纹岩层)
    paintPaperFill(ctx, w, h, 0xc97450, 31);
    const bands = ['#b84c35', '#e3a852', '#8f5246', '#d97a4a', '#6d7a82', '#e8c47d', '#c4583b'];
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.34);
    for (let i = -8; i <= 8; i++) {
      const y = i * 26;
      const col = bands[Math.abs(i) % bands.length];
      drawCutLayer(ctx, (c) => {
        c.moveTo(-240, y);
        c.quadraticCurveTo(-80, y - 10, 0, y + 4);
        c.quadraticCurveTo(100, y + 14, 240, y - 6);
        c.lineTo(240, y + 26);
        c.lineTo(-240, y + 26);
        c.closePath();
      }, col, { shadow: true, lip: true, lipColor: 'rgba(255,244,218,0.36)' });
    }
    ctx.restore();
  } else if (style === 'alpine_spires') {
    // Tibetan Snowpeak faceted blue-slate ridges & snow strata
    paintPaperFill(ctx, w, h, 0x67889e, 47);
    for (let i = 0; i < 6; i++) {
      const y = i * 44;
      drawCutLayer(ctx, (c) => {
        c.moveTo(0, y + 20);
        c.lineTo(w * 0.35, y - 8);
        c.lineTo(w * 0.72, y + 16);
        c.lineTo(w, y - 4);
        c.lineTo(w, y + 50);
        c.lineTo(0, y + 50);
        c.closePath();
      }, i < 2 ? '#eef3f7' : (i % 2 === 0 ? '#7ea0b5' : '#4e6f85'), { shadow: true, lip: true });
    }
  } else {
    // Song Qinglv Shan-Shui layered mineral-wash ridge folds (千里江山青绿叠峦)
    paintPaperFill(ctx, w, h, style === 'pastoral_bluffs' ? 0x9ab878 : 0x4b8774, 17);
    const cols = style === 'pastoral_bluffs'
      ? ['#c4cf82', '#89ad6e', '#d6bc72', '#6e9664']
      : ['#6da88d', '#3e7868', '#89b898', '#2d5e56'];
    for (let i = 0; i < 5; i++) {
      const y = i * 52;
      drawCutLayer(ctx, (c) => {
        c.moveTo(0, y + 18);
        c.quadraticCurveTo(w * 0.3, y - 14, w * 0.6, y + 10);
        c.quadraticCurveTo(w * 0.85, y + 22, w, y + 4);
        c.lineTo(w, y + 60);
        c.lineTo(0, y + 60);
        c.closePath();
      }, cols[i % cols.length], { shadow: true, lip: true, lipColor: 'rgba(244,240,215,0.34)' });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  MTN_TEX_CACHE.set(style, tex);
  return tex;
}

// ----------------------------------------------------------------------------
// 3. LAMINATED ILLUSTRATED PAPERCRAFT CUTOUT CARD BUILDER (xikhar/papercraft!)
//    Renders crisp 2D layered collage art -> alpha-cut 3D standing paper slab
//    with dark-umber cut silhouette, warm drop shadows & contact shadow!
// ----------------------------------------------------------------------------
const CUTOUT_MAT_CACHE = new Map();

export function createPrintedCutoutCard(cacheKey, wWorld, hWorld, texW, texH, drawFn, mats) {
  let pair = CUTOUT_MAT_CACHE.get(cacheKey);
  if (!pair) {
    const canvas = document.createElement('canvas');
    canvas.width = texW;
    canvas.height = texH;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, texW, texH);
    drawFn(ctx, texW, texH);

    // Multiply quiet paper tooth over drawn pixels only (keeps alpha cutout crisp!)
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const seed = [...cacheKey].reduce((a, c) => a + c.charCodeAt(0) * 19, 3);
    for (let i = 0; i < 70; i++) {
      const px = seeded(seed, i * 3) * texW;
      const py = seeded(seed, i * 3 + 1) * texH;
      const pr = 1 + seeded(seed, i * 3 + 2) * 2.2;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(62,40,22,0.10)' : 'rgba(255,249,235,0.14)';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Subtle grounded contact darkening at the hinge foot (look.md §4!)
    const footGrad = ctx.createLinearGradient(0, texH - 26, 0, texH);
    footGrad.addColorStop(0, 'rgba(68, 42, 22, 0.0)');
    footGrad.addColorStop(1, 'rgba(68, 42, 22, 0.22)');
    ctx.fillStyle = footGrad;
    ctx.fillRect(0, texH - 26, texW, 26);
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const frontMat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.45,
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.DoubleSide
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xe8dfd0, // Slightly warmer/quieter paper back so never bright sliver
      alphaTest: 0.45,
      roughness: 0.97,
      metalness: 0.0,
      side: THREE.BackSide
    });
    pair = { frontMat, backMat, tex };
    CUTOUT_MAT_CACHE.set(cacheKey, pair);
  }

  // Two slightly offset laminated planes give authentic 2% cardstock thickness without white halo!
  const grp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(wWorld, hWorld);
  geo.translate(0, hWorld * 0.5, 0);
  const front = new THREE.Mesh(geo, pair.frontMat);
  front.position.z = 0.012;
  front.castShadow = true;
  front.receiveShadow = true;
  const back = new THREE.Mesh(geo, pair.backMat);
  back.position.z = -0.012;
  back.castShadow = true;
  back.receiveShadow = true;
  grp.add(front, back);
  return grp;
}

export { drawCutLayer, drawLeaf, drawBlossom, paintPaperFill };
