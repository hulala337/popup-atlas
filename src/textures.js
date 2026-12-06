import * as THREE from 'three';
import { registerSeasonalMaterial } from './seasons.js';

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createPaperTextures() {
  // 1. Fine-grain 300gsm cold-press watercolor paper fiber texture (bright, clean, airy)
  const size = 512;
  const fiberCanvas = document.createElement('canvas');
  fiberCanvas.width = size;
  fiberCanvas.height = size;
  const ctx = fiberCanvas.getContext('2d');

  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let y = 0; y < size; y++) {
    const laidLine = Math.sin((y / size) * Math.PI * 128) * 5.2;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = hash2(x * 0.65, y * 0.65) * 18;
      const n2 = hash2(Math.floor(x * 0.14), Math.floor(y * 0.14)) * 14;
      const fleck = hash2(x * 1.3, y * 1.7) > 0.994 ? -22 : 0;
      const v = Math.max(212, Math.min(255, 242 + laidLine * 0.65 + (n1 + n2) * 0.55 - 10 + fleck));
      data[idx] = v;
      data[idx + 1] = Math.max(208, v - 2);
      data[idx + 2] = Math.max(202, v - 5);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const paperFiberMap = new THREE.CanvasTexture(fiberCanvas);
  paperFiberMap.wrapS = paperFiberMap.wrapT = THREE.RepeatWrapping;
  paperFiberMap.repeat.set(10, 10);
  paperFiberMap.colorSpace = THREE.SRGBColorSpace;

  const paperBumpMap = new THREE.CanvasTexture(fiberCanvas);
  paperBumpMap.wrapS = paperBumpMap.wrapT = THREE.RepeatWrapping;
  paperBumpMap.repeat.set(10, 10);

  // 2. Eye-Soothing Unbleached Mulberry-Oatmeal Washi Page Texture (warm matte cream + soft watercolor sage washes)
  const pageW = 1024, pageH = 1024;
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = pageW;
  pageCanvas.height = pageH;
  const pctx = pageCanvas.getContext('2d');

  const renderPageBase = (overlayImg = null) => {
    // Warm unbleached oat-parchment ground (#e9dfca — comfortable matte mid-light, zero blinding white!)
    pctx.fillStyle = '#e9dfca';
    pctx.fillRect(0, 0, pageW, pageH);

    // Soft organic watercolor landscape washes (gentle sage-tea & warm sand clouds across the folio)
    const washes = [
      { x: 240, y: 280, r: 340, col: 'rgba(154, 184, 152, 0.20)' },
      { x: 780, y: 320, r: 360, col: 'rgba(158, 188, 162, 0.18)' },
      { x: 290, y: 760, r: 330, col: 'rgba(198, 178, 140, 0.18)' },
      { x: 740, y: 740, r: 350, col: 'rgba(148, 179, 156, 0.19)' },
      { x: 512, y: 512, r: 420, col: 'rgba(214, 198, 166, 0.15)' }
    ];
    washes.forEach((w) => {
      const wg = pctx.createRadialGradient(w.x, w.y, 18, w.x, w.y, w.r);
      wg.addColorStop(0, w.col);
      wg.addColorStop(1, 'rgba(233, 223, 202, 0)');
      pctx.fillStyle = wg;
      pctx.fillRect(0, 0, pageW, pageH);
    });

    if (overlayImg) {
      pctx.save();
      pctx.globalCompositeOperation = 'multiply';
      pctx.globalAlpha = 0.62;
      pctx.drawImage(overlayImg, 0, 0, pageW, pageH);
      pctx.restore();
    }

    pctx.globalAlpha = 0.24;
    for (let gx = 0; gx < pageW; gx += 256) {
      for (let gy = 0; gy < pageH; gy += 256) {
        pctx.drawImage(fiberCanvas, gx, gy, 256, 256);
      }
    }
    pctx.globalAlpha = 1.0;

    // Gentle book-gutter & outer folio margin shading so edges feel tactile and restful
    const spineGrad = pctx.createLinearGradient(0, 0, pageW, 0);
    spineGrad.addColorStop(0.0, 'rgba(138, 118, 92, 0.22)');
    spineGrad.addColorStop(0.06, 'rgba(138, 118, 92, 0.0)');
    spineGrad.addColorStop(0.46, 'rgba(255, 255, 255, 0.0)');
    spineGrad.addColorStop(0.50, 'rgba(120, 104, 82, 0.24)');
    spineGrad.addColorStop(0.54, 'rgba(255, 255, 255, 0.0)');
    spineGrad.addColorStop(0.94, 'rgba(138, 118, 92, 0.0)');
    spineGrad.addColorStop(1.0, 'rgba(138, 118, 92, 0.22)');
    pctx.fillStyle = spineGrad;
    pctx.fillRect(0, 0, pageW, pageH);

    // Delicate sage-grey & warm-bronze folio ruled border
    pctx.strokeStyle = 'rgba(96, 118, 106, 0.36)';
    const drawFolioBorder = (ox, ow) => {
      pctx.lineWidth = 1.6;
      pctx.strokeRect(ox + 26, 28, ow - 52, pageH - 56);
      pctx.lineWidth = 0.9;
      pctx.strokeRect(ox + 32, 34, ow - 64, pageH - 68);
      for (let t = 56; t < pageH - 56; t += 44) {
        pctx.beginPath();
        pctx.moveTo(ox + 26, t);
        pctx.lineTo(ox + 32, t);
        pctx.moveTo(ox + ow - 32, t);
        pctx.lineTo(ox + ow - 26, t);
        pctx.stroke();
      }
    };
    drawFolioBorder(0, pageW * 0.5);
    drawFolioBorder(pageW * 0.5, pageW * 0.5);

    // Fine cartographic graticule & contour rings
    pctx.strokeStyle = 'rgba(102, 124, 112, 0.14)';
    pctx.lineWidth = 0.9;
    for (let gx = 64; gx < pageW; gx += 88) {
      pctx.beginPath();
      pctx.moveTo(gx, 36);
      pctx.lineTo(gx, pageH - 36);
      pctx.stroke();
    }
    for (let gy = 64; gy < pageH; gy += 88) {
      pctx.beginPath();
      pctx.moveTo(36, gy);
      pctx.lineTo(pageW - 36, gy);
      pctx.stroke();
    }

    const drawCompass = (cx, cy, r) => {
      pctx.save();
      pctx.translate(cx, cy);
      pctx.strokeStyle = 'rgba(94, 116, 104, 0.34)';
      pctx.lineWidth = 1.1;
      pctx.beginPath();
      pctx.arc(0, 0, r, 0, Math.PI * 2);
      pctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      pctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const len = k % 2 === 0 ? r * 1.25 : r * 0.85;
        pctx.beginPath();
        pctx.moveTo(0, 0);
        pctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        pctx.stroke();
      }
      pctx.restore();
    };
    drawCompass(108, 110, 32);
    drawCompass(pageW - 108, pageH - 110, 30);

    pctx.strokeStyle = 'rgba(108, 128, 112, 0.16)';
    for (let c = 0; c < 11; c++) {
      const cx = 120 + hash2(c, 9.1) * (pageW - 240);
      const cy = 120 + hash2(c, 4.7) * (pageH - 240);
      for (let ring = 1; ring <= 4; ring++) {
        pctx.beginPath();
        pctx.ellipse(cx, cy, ring * 22, ring * 14, hash2(c, 2.2) * Math.PI, 0, Math.PI * 2);
        pctx.stroke();
      }
    }
  };
  renderPageBase(null);

  const bookPageMap = new THREE.CanvasTexture(pageCanvas);
  bookPageMap.colorSpace = THREE.SRGBColorSpace;
  bookPageMap.anisotropy = 8;

  // Blend bespoke kozo/washi botanical art via multiply so warm oatmeal paper tone stays restful!
  const washiSrc = (typeof window !== 'undefined' && window.__WASHI_PAGE_URI__) || './assets/washi_atlas_page.jpg';
  const washiImg = new Image();
  washiImg.crossOrigin = 'anonymous';
  washiImg.onload = () => {
    renderPageBase(washiImg);
    bookPageMap.needsUpdate = true;
  };
  washiImg.src = washiSrc;

  // 3. Warm Sandstone-Travertine Cobblestone Path Texture (distinct warm biscuit-tan against oatmeal page!)
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 256;
  cobCanvas.height = 256;
  const cctx = cobCanvas.getContext('2d');
  cctx.fillStyle = '#d4c3aa';
  cctx.fillRect(0, 0, 256, 256);

  // Subtle left & right curbstones
  cctx.fillStyle = '#baa588';
  cctx.fillRect(0, 0, 10, 256);
  cctx.fillRect(246, 0, 10, 256);

  const rows = 10;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = 10 + (r % 2) * -10;
    while (x < 246) {
      const w = Math.min(246 - x, 22 + hash2(x + 3, r * 7) * 14);
      if (w < 8) break;
      const h = rowH - 4;
      const pad = 2.0;
      const rx = x + pad;
      const ry = y + pad;
      const rw = w - pad * 2;
      const rh = h - pad;
      const tone = Math.floor(172 + hash2(x * 1.7, r * 3.1) * 24);
      cctx.fillStyle = `rgb(${tone + 10}, ${tone}, ${tone - 16})`;
      cctx.strokeStyle = 'rgba(98, 80, 58, 0.62)';
      cctx.lineWidth = 1.3;
      cctx.beginPath();
      cctx.roundRect(rx, ry, rw, rh, 4);
      cctx.fill();
      cctx.stroke();

      cctx.strokeStyle = 'rgba(255, 252, 244, 0.68)';
      cctx.lineWidth = 0.9;
      cctx.beginPath();
      cctx.moveTo(rx + 3, ry + 1.5);
      cctx.lineTo(rx + rw - 3, ry + 1.5);
      cctx.stroke();

      x += w;
    }
  }
  const cobbleMap = new THREE.CanvasTexture(cobCanvas);
  cobbleMap.wrapS = cobbleMap.wrapT = THREE.RepeatWrapping;
  cobbleMap.colorSpace = THREE.SRGBColorSpace;
  cobbleMap.anisotropy = 8;

  // 4. Sunlit Natural Honey-Oak / Light Ash Craft Table Wood Texture (fresh, warm, Nordic studio feel!)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wctx = woodCanvas.getContext('2d');
  wctx.fillStyle = '#c8a882';
  wctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x += 2) {
      const plank = Math.floor(y / 128);
      const grain = Math.sin((x * 0.032) + Math.sin(y * 0.08 + plank * 2.1) * 2.1 + plank * 3.7);
      const fine = hash2(x, y * 0.25) * 10;
      const base = 176 + grain * 10 + fine + (plank % 2) * 5;
      wctx.fillStyle = `rgb(${Math.min(242, Math.floor(base * 1.12))}, ${Math.min(225, Math.floor(base * 0.96))}, ${Math.min(198, Math.floor(base * 0.78))})`;
      wctx.fillRect(x, y, 2, 1);
    }
  }
  wctx.fillStyle = 'rgba(118, 92, 64, 0.35)';
  for (let py = 128; py < 512; py += 128) {
    wctx.fillRect(0, py - 1, 512, 2);
  }
  const walnutMap = new THREE.CanvasTexture(woodCanvas);
  walnutMap.wrapS = walnutMap.wrapT = THREE.RepeatWrapping;
  walnutMap.repeat.set(7, 7);
  walnutMap.colorSpace = THREE.SRGBColorSpace;

  // 5. Warm-Umber Contact Ambient Occlusion Shadow Texture (papercraft aoTint #5a3214!)
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const actx = aoCanvas.getContext('2d');
  const rad = actx.createRadialGradient(64, 64, 4, 64, 64, 60);
  rad.addColorStop(0.0, 'rgba(66, 38, 18, 0.56)');
  rad.addColorStop(0.50, 'rgba(78, 48, 24, 0.24)');
  rad.addColorStop(1.0, 'rgba(78, 48, 24, 0.0)');
  actx.fillStyle = rad;
  actx.fillRect(0, 0, 128, 128);
  const softShadowMap = new THREE.CanvasTexture(aoCanvas);

  // 6. Subtle Tiny Candle Core Texture (strictly restrained, no oversized halo!)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 64;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 246, 214, 0.85)');
  grad.addColorStop(0.35, 'rgba(255, 204, 112, 0.28)');
  grad.addColorStop(1.0, 'rgba(255, 180, 80, 0.0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 64, 64);
  const haloMap = new THREE.CanvasTexture(glowCanvas);

  // 7. Old Chengdu Bluestone Flagstone Street Texture (宽窄巷子青石板老街)
  const cdCanvas = document.createElement('canvas');
  cdCanvas.width = 256;
  cdCanvas.height = 256;
  const cdx = cdCanvas.getContext('2d');
  cdx.fillStyle = '#c5bfb0';
  cdx.fillRect(0, 0, 256, 256);
  // Warm vermilion-ochre Sichuan brick side-curbs
  cdx.fillStyle = '#b45c44';
  cdx.fillRect(0, 0, 14, 256);
  cdx.fillRect(242, 0, 14, 256);
  cdx.fillStyle = '#e5d9c3';
  cdx.fillRect(14, 0, 5, 256);
  cdx.fillRect(237, 0, 5, 256);
  // Staggered Sichuan bluestone slabs with ink-brown mortar & lit top lips
  const sRows = 8;
  const sRowH = 256 / sRows;
  for (let r = 0; r < sRows; r++) {
    const sy = r * sRowH;
    let sx = 22 + (r % 2) * -18;
    while (sx < 234) {
      const sw = Math.min(234 - sx, 44 + hash2(sx + 5, r * 11) * 26);
      if (sw < 14) break;
      const tone = Math.floor(172 + hash2(sx * 0.9, r * 4.3) * 18);
      cdx.fillStyle = `rgb(${tone - 4}, ${tone + 1}, ${tone - 5})`;
      cdx.strokeStyle = 'rgba(72, 56, 42, 0.52)';
      cdx.lineWidth = 1.5;
      cdx.fillRect(sx + 2, sy + 2, sw - 4, sRowH - 4);
      cdx.strokeRect(sx + 2, sy + 2, sw - 4, sRowH - 4);
      cdx.fillStyle = 'rgba(252, 246, 232, 0.35)';
      cdx.fillRect(sx + 3, sy + 3, sw - 6, 2.5);
      sx += sw;
    }
  }
  const chengduFlagstoneMap = new THREE.CanvasTexture(cdCanvas);
  chengduFlagstoneMap.wrapS = chengduFlagstoneMap.wrapT = THREE.RepeatWrapping;
  chengduFlagstoneMap.colorSpace = THREE.SRGBColorSpace;
  chengduFlagstoneMap.anisotropy = 8;

  return {
    paperFiberMap,
    paperBumpMap,
    bookPageMap,
    cobbleMap,
    walnutMap,
    softShadowMap,
    haloMap,
    chengduFlagstoneMap
  };
}

export function createPaperMaterialLibrary(maps) {
  const makeCard = (hex, opts = {}) => {
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      map: maps.paperFiberMap,
      bumpMap: maps.paperBumpMap,
      bumpScale: opts.bumpScale ?? 0.015,
      roughness: opts.roughness ?? 0.96, // Dead-matte cardstock (papercraft law 2: zero plastic sheen)
      metalness: opts.metalness ?? 0.0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
    // Every cardstock joins the four-season palette system (rivers & special papers opt out)
    if (!opts.noSeason) registerSeasonalMaterial(m);
    return m;
  };

  // Warm parchment paper-core edge (subtle, never glowing white sticker halo)
  const cutEdgeRim = new THREE.MeshStandardMaterial({
    color: 0xe6dac4,
    roughness: 0.94,
    metalness: 0.0
  });

  // Dark-umber kraft cut edge for dark trees, mountains & timber (papercraft law 5!)
  const laserScorchedRim = new THREE.MeshStandardMaterial({
    color: 0x563924,
    roughness: 0.96,
    metalness: 0.0
  });

  // Warm backlit vellum paper (gentle translucent warmth — NO blinding neon glow!)
  const glowingVellum = new THREE.MeshStandardMaterial({
    color: 0xffe8ad,
    emissive: new THREE.Color(0xffb347),
    emissiveIntensity: 0.68,
    roughness: 0.72
  });

  const unlitVellum = new THREE.MeshStandardMaterial({
    color: 0xf0e8d8,
    emissive: new THREE.Color(0x4a3d2c),
    emissiveIntensity: 0.05,
    roughness: 0.88
  });

  return {
    makeCard,
    cutEdgeRim,
    laserScorchedRim,
    glowingVellum,
    unlitVellum,
    // Guofeng Song-Dynasty Mineral Pigment & Xuan-Paper Palette (青绿山水宣纸设色)
    kraftLight: makeCard(0xd9ba8e, { bumpScale: 0.018 }),
    kraftMid: makeCard(0xb88b5e, { bumpScale: 0.018 }),
    kraftDark: makeCard(0x6e4d33, { bumpScale: 0.02 }),
    roofTerracotta: makeCard(0xc64c3b, { bumpScale: 0.018 }), // 朱砂琉璃瓦
    roofSlate: makeCard(0x3c4d59, { bumpScale: 0.018 }),      // 江南青黛瓦
    ivoryCard: makeCard(0xf7f0df, { bumpScale: 0.014 }),      // 仿古熟宣
    parchmentWarm: makeCard(0xebdcbc, { bumpScale: 0.016 }),  // 淡赭宣纸
    goldFoil: makeCard(0xe2b14a, { roughness: 0.86, metalness: 0.08, bumpScale: 0.014, noSeason: true }),
    crimsonTab: makeCard(0xbf372c, { bumpScale: 0.016 }),     // 朱砂官红
    // Guofeng Botanical Mineral Foliage (青松·墨竹·绯桃·金杏·丹枫·寒松)
    pineDeep: makeCard(0x2f6853, { bumpScale: 0.018 }),
    pineMoss: makeCard(0x5b946a, { bumpScale: 0.018 }),
    ginkgoGold: makeCard(0xe5ad3e, { bumpScale: 0.018 }),
    mapleRust: makeCard(0xcf563e, { bumpScale: 0.018 }),
    sakuraPink: makeCard(0xe89ca6, { bumpScale: 0.018 }),
    frostSpruce: makeCard(0x4e7c8a, { bumpScale: 0.018 }),
    snowCap: makeCard(0xfdfbf4, { bumpScale: 0.012 }),
    // Five-Layer Song Mineral Celadon-Jade River Strata (Ch.I 江南运河专属)
    riverStrata: [
      makeCard(0xd4e6da, { bumpScale: 0.014, noSeason: true }), // 1. 月白青瓷岸缘
      makeCard(0xa7d1c4, { bumpScale: 0.014, noSeason: true }), // 2. 浅石绿水浅
      makeCard(0x75b6ad, { bumpScale: 0.014, noSeason: true }), // 3. 二青碧波
      makeCard(0x4c9693, { bumpScale: 0.014, noSeason: true }), // 4. 石青中流
      makeCard(0x2f7579, { bumpScale: 0.014, noSeason: true })  // 5. 黛青深潭
    ],
    // Ch.II 西南成都平原专属 — 宽窄青石板老街 (NO river!)
    chengduAvenue: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: maps.chengduFlagstoneMap,
      bumpMap: maps.paperBumpMap,
      bumpScale: 0.016,
      roughness: 0.96,
      metalness: 0.0
    }),
    chengduCurbStrata: [
      makeCard(0xded5be, { bumpScale: 0.014, noSeason: true }),
      makeCard(0xc9bd9f, { bumpScale: 0.014, noSeason: true }),
      makeCard(0xb85e46, { bumpScale: 0.014, noSeason: true }),
      makeCard(0x9c998e, { bumpScale: 0.014, noSeason: true }),
      makeCard(0xb8b5aa, { bumpScale: 0.014, noSeason: true })
    ],
    // Ch.III 西北丹霞专属 — 五层丝路黄沙驼道峡谷 (NO river!)
    danxiaSandStrata: [
      makeCard(0xedd8b0, { bumpScale: 0.016, noSeason: true }), // 1. 浅沙砾岸沿
      makeCard(0xe1bb7e, { bumpScale: 0.016, noSeason: true }), // 2. 暖金沙丘纹
      makeCard(0xcf9656, { bumpScale: 0.016, noSeason: true }), // 3. 赭黄驼道沙阶
      makeCard(0xb8763c, { bumpScale: 0.016, noSeason: true }), // 4. 丹霞赤沙槽
      makeCard(0xa15e32, { bumpScale: 0.016, noSeason: true })  // 5. 深赭古道沙底
    ],
    // Ch.IV 雪域高原专属 — 五层圣洁冰晶雪镜朝圣天路 (NO liquid summer river!)
    glacierIceStrata: [
      makeCard(0xf0f6fc, { bumpScale: 0.014, noSeason: true }), // 1. 素雪冰檐
      makeCard(0xd8e8f5, { bumpScale: 0.014, noSeason: true }), // 2. 浅冰蓝霜阶
      makeCard(0xb6d1e8, { bumpScale: 0.014, noSeason: true }), // 3. 冰川淡蓝层
      makeCard(0x8eb2d4, { bumpScale: 0.014, noSeason: true }), // 4. 靛蓝冰镜道
      makeCard(0x6c90b8, { bumpScale: 0.014, noSeason: true })  // 5. 深冰晶核心
    ],
    cobblePath: new THREE.MeshStandardMaterial({
      color: 0xd4ccb9,
      map: maps.cobbleMap,
      bumpMap: maps.cobbleMap,
      bumpScale: 0.022,
      roughness: 0.90,
      metalness: 0.0
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: maps.softShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
      // Bias soft contact shadows toward the camera so they never z-fight the ground
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4
    })
  };
}
