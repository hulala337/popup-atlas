import * as THREE from 'three';
import { MINI_SCALE, addContactShadow } from './models.js';
import { createPrintedCutoutCard, drawCutLayer, drawLeaf } from './paperPrint.js';

// ============================================================================
// regionalFolk.js — Iconic Chinese Regional Folk-Life Papercraft Vignettes
// Built following xikhar/papercraft craft laws (layered collage prints,
// dark-umber cut outlines, grounded contact shadows, calm breeze animation):
//   Ch.I  江南水乡 : 蓝印花布晾晒染坊架 (Jiangnan Indigo Batik Dye Rack)
//   Ch.II 成都平原 : 国宝大熊猫竹林聚落 / 老成都盖碗茶摊 / 川剧变脸彩幡
//   Ch.III 西北丹霞: 丝路彩鞍双峰驼队 / 西域红金毡房驿站
//   Ch.IV 雪域高原 : 藏式白塔与五彩经幡玛尼堆 / 高原长毛牦牛群
// ============================================================================

const INK = '#3b2416';

const FOLK_TEX_CACHE = new Map();
function getCachedFolkPrintMat(key, w, h, drawFn, mats, extra = {}) {
  let tex = FOLK_TEX_CACHE.get(key);
  if (!tex) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    drawFn(ctx, w, h);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = extra.wrapS || THREE.RepeatWrapping;
    tex.wrapT = extra.wrapT || THREE.RepeatWrapping;
    tex.anisotropy = 4;
    FOLK_TEX_CACHE.set(key, tex);
  }
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    roughness: 0.96,
    metalness: 0.0,
    side: extra.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
}

function getQingTileRoofMat(mats) {
  return getCachedFolkPrintMat('qing_tile_roof', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3b4e5c';
    ctx.fillRect(0, 0, w, h);
    // Scalloped horizontal shingle courses with warm-umber drop shadows & pale-blue lit lips
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#475d6d' : '#3d5160';
      ctx.fillRect(0, y, w, rh - 2);
      ctx.fillStyle = 'rgba(42, 26, 16, 0.36)';
      ctx.fillRect(0, y + rh - 5, w, 5);
      ctx.fillStyle = 'rgba(218, 228, 232, 0.24)';
      ctx.fillRect(0, y + 1, w, 2.5);
    }
    // Vertical clay-tile ribs
    for (let x = 0; x < w; x += 24) {
      ctx.fillStyle = 'rgba(34, 24, 18, 0.34)';
      ctx.fillRect(x, 0, 4, h);
      ctx.fillStyle = 'rgba(210, 224, 230, 0.22)';
      ctx.fillRect(x + 4, 0, 2.5, h);
    }
  }, mats);
}

function getYurtWallPrintMat(mats) {
  return getCachedFolkPrintMat('silk_yurt_wall', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f2e8d4';
    ctx.fillRect(0, 0, w, h);
    // Subtle diamond wooden khana lattice lines under felt
    ctx.strokeStyle = 'rgba(136, 98, 62, 0.26)';
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x + h * 0.75, h - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + h * 0.75, 22); ctx.lineTo(x, h - 10); ctx.stroke();
    }
    // Top crimson-gold Silk-Road geometric frieze band
    ctx.fillStyle = '#bd382c';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#e8b948';
    for (let x = 8; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x + 8, 4); ctx.lineTo(x + 15, 12); ctx.lineTo(x + 8, 20); ctx.lineTo(x + 1, 12);
      ctx.closePath(); ctx.fill();
    }
    // Grounded warm-umber foot darkening
    ctx.fillStyle = 'rgba(92, 60, 34, 0.28)';
    ctx.fillRect(0, h - 12, w, 12);
  }, mats);
}

// ============================================================================
// CH.I 江南水乡 — 蓝印花布晾布架 (Jiangnan Indigo Batik Dye-House Rack)
// ============================================================================
export function createJiangnanDyeRack(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.12);
  outer.add(group);
  addContactShadow(group, mats, 1.85, 0.85, 0.015, 0.42);

  // Timber drying frame
  [-1.35, 1.35].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 2.35, 6), mats.kraftDark);
    post.position.set(x, 1.18, 0);
    post.castShadow = true;
    group.add(post);
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 3.05, 6), mats.kraftMid);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 2.24;
  bar.castShadow = true;
  group.add(bar);

  // 3 Hanging printed Jiangnan Indigo Batik Cloths (蓝印花布)
  const cloths = [];
  [-0.84, 0, 0.84].forEach((cx, idx) => {
    const card = createPrintedCutoutCard(`jn_indigo_${idx}`, 0.72, 1.78, 160, 320, (ctx, w, h) => {
      const base = idx === 1 ? '#294c73' : '#325a85';
      drawCutLayer(ctx, (c) => {
        c.moveTo(10, 6); c.lineTo(w - 10, 6);
        c.lineTo(w - 8, h - 14);
        c.quadraticCurveTo(w * 0.5, h - 4, 8, h - 14);
        c.closePath();
      }, base, { shadow: false, lip: true, outline: INK });
      // Traditional white plum & cloud resist-dye floral medallions
      ctx.fillStyle = '#f5eedc';
      for (let r = 0; r < 4; r++) {
        const py = 46 + r * 68;
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2 + r * 0.3;
          ctx.beginPath();
          ctx.arc(w * 0.5 + Math.cos(ang) * 16, py + Math.sin(ang) * 16, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(w * 0.5, py, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Woven hem border
      ctx.fillStyle = '#ebe2cc';
      ctx.fillRect(14, h - 34, w - 28, 7);
    }, mats);
    card.position.set(cx, 0.44, 0);
    group.add(card);
    cloths.push({ card, phase: seed + idx * 1.3 });
  });

  // Stone indigo dye vat beside the rack
  const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.32, 0.55, 8), mats.roofSlate);
  vat.position.set(1.75, 0.28, 0.32);
  vat.castShadow = true;
  const dyeLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 8), mats.makeCard(0x234266, { noSeason: true }));
  dyeLiquid.position.set(1.75, 0.55, 0.32);
  group.add(vat, dyeLiquid);

  outer.userData.animate = (time) => {
    cloths.forEach((c) => {
      c.card.rotation.x = Math.sin(time * 2.1 + c.phase) * 0.08;
    });
  };
  return outer;
}

// ============================================================================
// CH.II 西南成都平原 — 1. 国宝大熊猫竹林聚落 (Giant Panda Bamboo Cluster)
// ============================================================================
function drawPandaArt(ctx, w, h, munching = true) {
  // Chunky seated giant panda layered paper collage with dark-umber cut edge
  const cx = w * 0.5;
  // Back shadow feet & hind legs
  drawCutLayer(ctx, (c) => {
    c.ellipse(cx - 46, h - 30, 26, 20, -0.2, 0, Math.PI * 2);
    c.ellipse(cx + 46, h - 30, 26, 20, 0.2, 0, Math.PI * 2);
  }, '#2b2421', { shadow: false, lip: false, outline: INK });
  // Plump cream-white belly body
  drawCutLayer(ctx, (c) => {
    c.ellipse(cx, h - 72, 62, 58, 0, 0, Math.PI * 2);
  }, '#faf3e3', { shadow: true, lip: true, outline: INK });
  // Charcoal shoulder band & chunky arms
  drawCutLayer(ctx, (c) => {
    c.ellipse(cx, h - 102, 58, 22, 0, 0, Math.PI * 2);
    c.ellipse(cx - 44, h - 82, 20, 32, 0.45, 0, Math.PI * 2);
    c.ellipse(cx + 44, h - 82, 20, 32, -0.45, 0, Math.PI * 2);
  }, '#2b2421', { shadow: true, lip: false, outline: INK });
  // Round ears
  drawCutLayer(ctx, (c) => {
    c.arc(cx - 38, h - 178, 17, 0, Math.PI * 2);
    c.arc(cx + 38, h - 178, 17, 0, Math.PI * 2);
  }, '#2b2421', { shadow: false, lip: false, outline: INK });
  // Chunky cream-white head
  drawCutLayer(ctx, (c) => {
    c.ellipse(cx, h - 148, 48, 42, 0, 0, Math.PI * 2);
  }, '#fcf6e8', { shadow: true, lip: true, outline: INK });
  // Iconic dark eye patches + bright eye dots + warm blush cheeks + cute nose
  ctx.fillStyle = '#26201d';
  ctx.beginPath(); ctx.ellipse(cx - 18, h - 150, 13, 15, -0.28, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 18, h - 150, 13, 15, 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff9ee';
  ctx.beginPath(); ctx.arc(cx - 16, h - 153, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 16, h - 153, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e58e88';
  ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.arc(cx - 31, h - 134, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 31, h - 134, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#26201d';
  ctx.beginPath(); ctx.ellipse(cx, h - 136, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  if (munching) {
    // Crisp jade bamboo stalk held across belly with leaves!
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 50, h - 62); ctx.lineTo(cx + 58, h - 118); ctx.stroke();
    ctx.strokeStyle = '#6da862';
    ctx.lineWidth = 8.5;
    ctx.beginPath(); ctx.moveTo(cx - 50, h - 62); ctx.lineTo(cx + 58, h - 118); ctx.stroke();
    drawLeaf(ctx, cx + 52, h - 122, 16, 7, -0.6, '#589452', '#d7ebc2');
    drawLeaf(ctx, cx + 64, h - 108, 14, 6, 0.25, '#7bb86a', '#d7ebc2');
  }
}

export function createGiantPandaCluster(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.18);
  outer.add(group);
  addContactShadow(group, mats, 1.8, 1.4, 0.015, 0.44);

  // Mama panda munching bamboo
  const mama = createPrintedCutoutCard('cd_panda_mama', 1.48, 1.48, 256, 256, (c, w, h) => drawPandaArt(c, w, h, true), mats);
  mama.position.set(-0.36, 0, 0.22);
  mama.rotation.y = 0.22;
  group.add(mama);

  // Playful baby panda cub beside her
  const cub = createPrintedCutoutCard('cd_panda_cub', 0.96, 0.96, 256, 256, (c, w, h) => drawPandaArt(c, w, h, false), mats);
  cub.position.set(0.68, 0, 0.36);
  cub.rotation.y = -0.32;
  group.add(cub);

  // Fresh green Chengdu bamboo culm cluster WITH lush printed bamboo-leaf plumes!
  const bambooMat = mats.makeCard(0x5a9455, { bumpScale: 0.014 });
  for (let b = 0; b < 4; b++) {
    const bx = -0.9 + b * 0.56;
    const bz = -0.45 - (b % 2) * 0.22;
    const bh = 2.0 + (b % 3) * 0.45;
    const culm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, bh, 6), bambooMat);
    culm.position.set(bx, bh * 0.5, bz);
    culm.rotation.z = (b - 1.5) * 0.06;
    culm.castShadow = true;
    group.add(culm);

    // Printed layered bamboo leaf spray crowning each stalk
    const plume = createPrintedCutoutCard(`cd_bplume_${b % 2}`, 0.92, 0.76, 160, 128, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.72;
      [[-0.95, 42, '#3d7845'], [-0.45, 50, '#5a9952'], [0.05, 54, '#6fb05e'], [0.55, 48, '#4a854c'], [0.98, 40, '#7bbd6a']].forEach(([ang, len, col]) => {
        drawLeaf(ctx, cx + Math.sin(ang) * len * 0.42, cy - Math.cos(ang) * len * 0.48, len * 0.46, 10, ang - Math.PI * 0.5, col, '#d6ecc0');
      });
    }, mats);
    plume.position.set(bx + (b - 1.5) * 0.06, bh - 0.36, bz + 0.04);
    plume.rotation.y = (b % 2 === 0 ? 0.2 : -0.2);
    group.add(plume);
  }

  outer.userData.animate = (time) => {
    mama.rotation.z = Math.sin(time * 2.2 + seed) * 0.04;
    cub.position.y = Math.abs(Math.sin(time * 3.1 + seed)) * 0.08;
  };
  return outer;
}

// ============================================================================
// CH.II 西南成都平原 — 2. 老成都竹椅盖碗茶摊 (Chengdu Gaiwan Teahouse Stand)
// ============================================================================
export function createChengduTeahouseStand(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.12);
  outer.add(group);
  addContactShadow(group, mats, 1.9, 1.6, 0.015, 0.46);

  // Printed bamboo-mat floor rug
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.50, 0.06, 8), mats.kraftLight);
  rug.position.y = 0.03;
  rug.receiveShadow = true;
  group.add(rug);

  // 4 Bamboo canopy poles + slate-tile upturned awning
  [[-1.0, -0.7], [1.0, -0.7], [-1.0, 0.7], [1.0, 0.7]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.05, 6), mats.kraftDark);
    p.position.set(px, 1.05, pz);
    p.castShadow = true;
    group.add(p);
  });
  const awning = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.72, 4), [getQingTileRoofMat(mats), mats.laserScorchedRim]);
  awning.rotation.y = Math.PI / 4;
  awning.position.y = 2.40;
  awning.castShadow = true;
  const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.09, 2.42), mats.crimsonTab);
  eaveTrim.position.y = 2.04;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 6), mats.goldFoil);
  finial.position.y = 2.86;
  group.add(awning, eaveTrim, finial);

  // Hanging printed crimson "茶" pennant sign (老成都茶馆酒幌)
  const flag = createPrintedCutoutCard('cd_tea_flag', 0.56, 0.92, 128, 192, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => {
      c.moveTo(12, 8); c.lineTo(w - 12, 8); c.lineTo(w - 12, h - 34);
      c.lineTo(w * 0.5, h - 10); c.lineTo(12, h - 34); c.closePath();
    }, '#c43b30', { shadow: false, lip: true, outline: INK });
    ctx.strokeStyle = '#f2c85b'; ctx.lineWidth = 3;
    ctx.strokeRect(20, 18, w - 40, h - 60);
    ctx.fillStyle = '#fff6e4';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 44px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('茶', w * 0.5, h * 0.44);
  }, mats);
  flag.position.set(1.22, 1.28, 0.72);
  group.add(flag);

  // Low bamboo tea table + 2 blue-and-white Gaiwan teacups + brass long-spout kettle
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.42, 8), mats.kraftMid);
  table.position.set(0, 0.24, 0.08);
  table.castShadow = true;
  const cupMat = mats.makeCard(0xf2f6fa, { noSeason: true });
  [-0.18, 0.18].forEach((cx) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.09, 8), cupMat);
    cup.position.set(cx, 0.50, 0.12);
    group.add(cup);
  });
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.20, 8), mats.goldFoil);
  kettle.position.set(0, 0.55, -0.05);
  group.add(table, kettle);

  // Two Chengdu bamboo lounge chairs (竹躺椅)
  [-0.78, 0.78].forEach((cx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.52), mats.kraftLight);
    seat.position.set(cx, 0.30, 0.12);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.07), mats.kraftMid);
    back.position.set(cx, 0.56, -0.14);
    back.rotation.x = -0.28;
    group.add(seat, back);
  });

  // Glowing oil-paper lantern
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 6), mats.glowingVellum);
  lantern.position.set(-0.98, 1.82, 0.72);
  group.add(lantern);

  outer.userData.animate = (time) => {
    flag.rotation.z = Math.sin(time * 2.4 + seed) * 0.07;
  };
  return outer;
}

// ============================================================================
// CH.II 西南成都平原 — 3. 川剧变脸彩幡架 (Sichuan Opera Lianpu Banner)
// ============================================================================
export function createSichuanOperaBanner(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.15);
  outer.add(group);
  addContactShadow(group, mats, 1.6, 0.6, 0.014, 0.38);

  [-0.95, 0.95].forEach((x) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), mats.crimsonTab);
    pole.position.set(x, 1.2, 0);
    pole.castShadow = true;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), mats.goldFoil);
    tip.position.set(x, 2.48, 0);
    group.add(pole, tip);
  });
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.09), mats.crimsonTab);
  crossbar.position.y = 2.25;
  group.add(crossbar);

  const maskCard = createPrintedCutoutCard('cd_opera_banner', 1.68, 1.18, 256, 180, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => {
      c.moveTo(8, 8); c.lineTo(w - 8, 8); c.lineTo(w - 8, h - 22);
      c.lineTo(w * 0.75, h - 6); c.lineTo(w * 0.5, h - 22);
      c.lineTo(w * 0.25, h - 6); c.lineTo(8, h - 22); c.closePath();
    }, '#f5ead4', { shadow: false, lip: true, outline: INK });
    // 3 Bold Sichuan Opera Face-Changing Masks (红·金·靛三色变脸脸谱)
    const palettes = [['#c8372d', '#fff4e0'], ['#e3a83b', '#262b3d'], ['#2c4d7a', '#f7ecd8']];
    palettes.forEach(([main, acc], i) => {
      const mx = 52 + i * 76, my = 80;
      drawCutLayer(ctx, (c) => { c.ellipse(mx, my, 27, 36, 0, 0, Math.PI * 2); }, main, { shadow: true, lip: false, outline: INK });
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.ellipse(mx, my - 12, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#241e1b';
      ctx.beginPath(); ctx.ellipse(mx - 10, my - 4, 6, 4, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(mx + 10, my - 4, 6, 4, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = acc; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my + 12, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    });
  }, mats);
  maskCard.position.set(0, 1.04, 0);
  group.add(maskCard);

  outer.userData.animate = (time) => {
    maskCard.rotation.x = Math.sin(time * 2.5 + seed) * 0.08;
  };
  return outer;
}

// ============================================================================
// CH.III 西北丹霞地貌 — 1. 丝路彩鞍双峰驼队 (Silk Road Bactrian Camel Caravan)
// ============================================================================
function drawCamelArt(ctx, w, h, flip = false) {
  ctx.save();
  if (flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // 4 Sturdy legs grounded on flat base
  drawCutLayer(ctx, (c) => {
    [70, 96, 152, 178].forEach((lx) => {
      c.rect(lx - 7, h - 84, 14, 78);
    });
  }, '#b87d3e', { shadow: false, lip: false, outline: INK });
  // Twin-humped Bactrian camel torso + arched neck + head
  drawCutLayer(ctx, (c) => {
    c.moveTo(64, h - 78);
    c.quadraticCurveTo(56, h - 122, 82, h - 134);
    c.quadraticCurveTo(96, h - 168, 114, h - 138); // Rear hump
    c.quadraticCurveTo(130, h - 130, 140, h - 140);
    c.quadraticCurveTo(154, h - 172, 172, h - 134); // Front hump
    c.quadraticCurveTo(192, h - 124, 206, h - 156); // Curved neck
    c.quadraticCurveTo(214, h - 182, 232, h - 178); // Head & muzzle
    c.quadraticCurveTo(244, h - 172, 238, h - 156);
    c.quadraticCurveTo(218, h - 152, 210, h - 120);
    c.quadraticCurveTo(198, h - 84, 178, h - 76);
    c.lineTo(64, h - 78);
    c.closePath();
  }, '#d99e52', { shadow: true, lip: true, outline: INK });
  // Embroidered Silk-Road Crimson & Gold Geometric Saddle Rug (西域织锦驼鞍)
  drawCutLayer(ctx, (c) => {
    c.moveTo(86, h - 142); c.lineTo(170, h - 142);
    c.lineTo(178, h - 94); c.lineTo(78, h - 94); c.closePath();
  }, '#bd382c', { shadow: true, lip: false, outline: INK });
  ctx.fillStyle = '#f2c85b';
  for (let d = 0; d < 3; d++) {
    const dx = 102 + d * 26, dy = h - 118;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 10); ctx.lineTo(dx + 9, dy); ctx.lineTo(dx, dy + 10); ctx.lineTo(dx - 9, dy); ctx.closePath();
    ctx.fill();
  }
  // Silk scroll bundle & warm eye dot
  ctx.fillStyle = '#f5ead2';
  ctx.fillRect(114, h - 154, 28, 14);
  ctx.fillStyle = '#291e18';
  ctx.beginPath(); ctx.arc(224, h - 170, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function createSilkRoadCamelCaravan(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.22);
  outer.add(group);
  addContactShadow(group, mats, 2.2, 1.3, 0.015, 0.44);

  const c1 = createPrintedCutoutCard('nw_camel_a', 1.85, 1.62, 256, 224, (c, w, h) => drawCamelArt(c, w, h, false), mats);
  c1.position.set(-0.52, 0, 0.18);
  c1.rotation.y = 0.24;
  const c2 = createPrintedCutoutCard('nw_camel_b', 1.56, 1.38, 256, 224, (c, w, h) => drawCamelArt(c, w, h, true), mats);
  c2.position.set(0.82, 0, -0.26);
  c2.rotation.y = -0.18;
  group.add(c1, c2);

  outer.userData.animate = (time) => {
    c1.rotation.z = Math.sin(time * 2.0 + seed) * 0.03;
    c2.rotation.z = Math.cos(time * 1.9 + seed) * 0.03;
  };
  return outer;
}

// ============================================================================
// CH.III 西北丹霞地貌 — 2. 西北丝路毡房驿站 (Silk Road Yurt & Cargo Camp)
// ============================================================================
export function createSilkRoadYurtCamp(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.08);
  outer.add(group);
  addContactShadow(group, mats, 2.1, 1.9, 0.015, 0.46);

  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.34, 1.05, 10), getYurtWallPrintMat(mats));
  wall.position.y = 0.52;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.16, 10), mats.crimsonTab);
  band.position.y = 0.98;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.44, 0.92, 10), [mats.parchmentWarm, mats.laserScorchedRim]);
  dome.position.y = 1.50;
  dome.castShadow = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 8), mats.crimsonTab);
  crown.position.y = 1.96;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.86, 0.14), mats.crimsonTab);
  door.position.set(0, 0.44, 1.28);
  const doorGold = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.08), mats.goldFoil);
  doorGold.position.set(0, 0.46, 1.24);
  group.add(wall, band, dome, crown, doorGold, door);

  // Stacked silk-road spice crates & merchant pennant
  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.54), mats.kraftMid);
  crate1.position.set(1.52, 0.23, 0.42);
  crate1.rotation.y = 0.3;
  crate1.castShadow = true;
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), mats.kraftLight);
  crate2.position.set(1.56, 0.64, 0.40);
  crate2.rotation.y = -0.2;
  crate2.castShadow = true;
  group.add(crate1, crate2);

  return outer;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 1. 藏式白塔与五彩经幡玛尼堆 (Tibetan Stupa & Prayer Flags)
// ============================================================================
export function createTibetanStupaAndFlags(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.16);
  outer.add(group);
  addContactShadow(group, mats, 2.0, 1.6, 0.015, 0.44);

  // Stepped white Tibetan Stupa (藏式覆钵白塔)
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 1.48), mats.snowCap);
  plinth1.position.y = 0.21;
  plinth1.castShadow = true;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.32, 1.16), mats.ivoryCard);
  plinth2.position.y = 0.58;
  plinth2.castShadow = true;
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.58, 0.78, 10), mats.snowCap);
  bell.position.y = 1.12;
  bell.castShadow = true;
  // Festive crimson-gold monastic lotus band wrapping the Tibetan stupa waist (warm accent against blue snow!)
  const lotusBand = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.62, 0.22, 10), mats.crimsonTab);
  lotusBand.position.y = 0.84;
  const goldTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.08, 10), mats.goldFoil);
  goldTrim.position.y = 1.48;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.44), mats.crimsonTab);
  neck.position.y = 1.64;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.98, 8), mats.goldFoil);
  spire.position.y = 2.26;
  spire.castShadow = true;
  const sunDisc = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.crimsonTab);
  sunDisc.position.y = 2.84;
  group.add(plinth1, plinth2, bell, lotusBand, goldTrim, neck, spire, sunDisc);

  // Two prayer-flag poles strung with bold fluttering 5-color Wind-Horse Prayer Flags (蓝白红绿黄五彩经幡!)
  const poleA = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 2.55, 6), mats.crimsonTab);
  poleA.position.set(-1.62, 1.28, 0.35);
  const poleB = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 2.45, 6), mats.crimsonTab);
  poleB.position.set(1.65, 1.22, 0.35);
  group.add(poleA, poleB);

  const flagColors = [0x2b6cb8, 0xfaf5e8, 0xd4372c, 0x3f8f54, 0xebb636];
  const flags = [];
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12;
    const fx = THREE.MathUtils.lerp(-1.54, 1.56, u);
    const sag = Math.sin(u * Math.PI) * 0.48;
    const fy = 2.34 - sag;
    const fMat = mats.makeCard(flagColors[i % 5], { doubleSide: true, noSeason: true });
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.38), fMat);
    fm.position.set(fx, fy - 0.16, 0.36);
    fm.castShadow = true;
    group.add(fm);
    flags.push({ mesh: fm, phase: seed + i * 0.65 });
  }

  outer.userData.animate = (time) => {
    flags.forEach((f) => {
      f.mesh.rotation.x = Math.sin(time * 4.2 + f.phase) * 0.24;
      f.mesh.rotation.y = Math.cos(time * 3.1 + f.phase) * 0.12;
    });
  };
  return outer;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 2. 高原长毛牦牛群 (Plateau Shaggy Yak Flock)
// ============================================================================
function drawYakArt(ctx, w, h, flip = false) {
  ctx.save();
  if (flip) { ctx.translate(w, 0); ctx.scale(-1, 1); }
  // Sturdy legs
  drawCutLayer(ctx, (c) => {
    [76, 102, 154, 178].forEach((lx) => { c.rect(lx - 8, h - 68, 16, 62); });
  }, '#2b2320', { shadow: false, lip: false, outline: INK });
  // Chunky high-shouldered shaggy yak body + scalloped wool skirt
  drawCutLayer(ctx, (c) => {
    c.moveTo(64, h - 58);
    c.quadraticCurveTo(54, h - 114, 88, h - 126);
    c.quadraticCurveTo(132, h - 148, 178, h - 138);
    c.quadraticCurveTo(212, h - 128, 206, h - 80);
    c.quadraticCurveTo(186, h - 54, 162, h - 60);
    c.quadraticCurveTo(134, h - 46, 108, h - 58);
    c.quadraticCurveTo(84, h - 46, 64, h - 58);
    c.closePath();
  }, '#3a2f2a', { shadow: true, lip: true, lipColor: 'rgba(210,200,185,0.28)', outline: INK });
  // Shaggy dark wool highlight layer
  drawCutLayer(ctx, (c) => {
    c.ellipse(128, h - 104, 52, 24, -0.08, 0, Math.PI * 2);
  }, '#4f413a', { shadow: false, lip: true, lipColor: 'rgba(220,210,196,0.24)' });
  // Curved ivory yak horns
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(192, h - 124); ctx.quadraticCurveTo(218, h - 154, 204, h - 168); ctx.stroke();
  ctx.strokeStyle = '#efe6d4'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(192, h - 124); ctx.quadraticCurveTo(218, h - 154, 204, h - 168); ctx.stroke();
  // Festive Tibetan crimson-and-saffron woven saddle blanket & red neck tassel (pops warmly on blue snow!)
  drawCutLayer(ctx, (c) => {
    c.moveTo(96, h - 134); c.lineTo(164, h - 134); c.lineTo(170, h - 94); c.lineTo(90, h - 94); c.closePath();
  }, '#cf362b', { shadow: true, lip: true, outline: INK });
  ctx.fillStyle = '#f2c44d';
  ctx.fillRect(96, h - 118, 66, 8);
  drawCutLayer(ctx, (c) => {
    c.moveTo(176, h - 114); c.lineTo(198, h - 82); c.lineTo(180, h - 74); c.lineTo(162, h - 104); c.closePath();
  }, '#d4372c', { shadow: true, lip: false, outline: INK });
  ctx.fillStyle = '#f5ca52';
  ctx.beginPath(); ctx.arc(182, h - 92, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function createPlateauYakFlock(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.18);
  outer.add(group);
  addContactShadow(group, mats, 2.0, 1.3, 0.015, 0.42);

  const y1 = createPrintedCutoutCard('tb_yak_a', 1.66, 1.38, 256, 210, (c, w, h) => drawYakArt(c, w, h, false), mats);
  y1.position.set(-0.48, 0, 0.16);
  y1.rotation.y = 0.18;
  const y2 = createPrintedCutoutCard('tb_yak_b', 1.36, 1.14, 256, 210, (c, w, h) => drawYakArt(c, w, h, true), mats);
  y2.position.set(0.74, 0, -0.22);
  y2.rotation.y = -0.25;
  group.add(y1, y2);

  outer.userData.animate = (time) => {
    y1.rotation.z = Math.sin(time * 1.8 + seed) * 0.028;
    y2.rotation.z = Math.cos(time * 2.1 + seed) * 0.028;
  };
  return outer;
}
