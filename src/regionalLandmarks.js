import * as THREE from 'three';
import { MINI_SCALE, addContactShadow } from './models.js';
import { createPrintedCutoutCard, drawCutLayer } from './paperPrint.js';

// ============================================================================
// regionalLandmarks.js — 4-Region Authentic Chinese Architecture & Unmistakable
// Physical Pop-Up Book Mechanisms (following xikhar/papercraft craft laws:
// layered printed cardstock, visible fold creases, kraft glue tabs, dark-umber
// cut edges, elastic hinge rotation, and giant crimson-gold brass-eyelet
// PULL-TABS that showcase true pop-up book engineering in every chapter!)
// ============================================================================

const INK = '#3b2416';
const TEX_CACHE = new Map();

function getCachedPrintMat(key, w, h, drawFn, extra = {}) {
  let tex = TEX_CACHE.get(key);
  if (!tex) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    drawFn(ctx, w, h);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = extra.wrapS || THREE.RepeatWrapping;
    tex.wrapT = extra.wrapT || THREE.RepeatWrapping;
    tex.anisotropy = 4;
    TEX_CACHE.set(key, tex);
  }
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    roughness: 0.96,
    metalness: 0.0,
    side: extra.doubleSide ? THREE.DoubleSide : THREE.FrontSide
  });
}

// Paper elastic hinge overshoot (papercraft Law 10: 8-15% overshoot + 2-cycle quiver!)
function paperSpringEase(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.4 * t) * Math.cos(t * Math.PI * 2.4);
}

// ============================================================================
// SHARED PRINTED ARCHITECTURAL MATERIALS (Dead-Matte Layered Paper Collages!)
// ============================================================================
function getQingTileMat() {
  return getCachedPrintMat('rl_qing_tile', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#384b59';
    ctx.fillRect(0, 0, w, h);
    const rows = 9;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#465c6b' : '#3a4e5c';
      ctx.fillRect(0, y, w, rh - 2);
      ctx.fillStyle = 'rgba(36, 22, 14, 0.40)';
      ctx.fillRect(0, y + rh - 5, w, 5);
      ctx.fillStyle = 'rgba(220, 232, 236, 0.25)';
      ctx.fillRect(0, y + 1, w, 2);
    }
    for (let x = 0; x < w; x += 22) {
      ctx.fillStyle = 'rgba(30, 20, 14, 0.36)';
      ctx.fillRect(x, 0, 3.5, h);
      ctx.fillStyle = 'rgba(216, 228, 232, 0.22)';
      ctx.fillRect(x + 3.5, 0, 2, h);
    }
  });
}

function getSichuanWallMat() {
  return getCachedPrintMat('rl_sichuan_wall', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f3ebd8';
    ctx.fillRect(0, 0, w, h);
    // Chuandou timber-frame grid (川西穿斗木构白墙)
    ctx.fillStyle = '#5c3c24';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h * 0.46, w, 12);
    ctx.fillRect(0, h - 18, w, 18);
    [0, w * 0.33, w * 0.66, w - 14].forEach((x) => ctx.fillRect(x, 0, 14, h));
    // Warm lattice windows in upper bays
    [w * 0.12, w * 0.45, w * 0.76].forEach((wx) => {
      ctx.fillStyle = '#5c3c24';
      ctx.fillRect(wx, 34, 42, 62);
      ctx.fillStyle = '#f5ca78';
      ctx.fillRect(wx + 5, 39, 32, 52);
      ctx.strokeStyle = '#6e472b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(wx + 13, 39, 16, 52);
      ctx.beginPath();
      ctx.moveTo(wx + 5, 65); ctx.lineTo(wx + 37, 65);
      ctx.stroke();
    });
  });
}

function getRammedEarthMat() {
  return getCachedPrintMat('rl_rammed_earth', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cfa46e';
    ctx.fillRect(0, 0, w, h);
    const bands = ['#d8b07a', '#c39058', '#d4a66d', '#b8824c', '#dcba88'];
    const bh = h / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = bands[i % bands.length];
      ctx.fillRect(0, i * bh, w, bh - 1);
      ctx.fillStyle = 'rgba(84, 48, 24, 0.25)';
      ctx.fillRect(0, (i + 1) * bh - 3, w, 3);
      ctx.fillStyle = 'rgba(255, 240, 210, 0.18)';
      ctx.fillRect(0, i * bh + 1, w, 2);
    }
    // Weathered mud-brick joints
    ctx.fillStyle = 'rgba(78, 44, 22, 0.22)';
    for (let i = 0; i < 12; i++) {
      for (let x = (i % 2) * 24; x < w; x += 48) {
        ctx.fillRect(x, i * bh, 2, bh);
      }
    }
  });
}

function getTibetanWallMat() {
  return getCachedPrintMat('rl_tibetan_wall', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, w, h);
    // Iconic deep-crimson Bianma wall top frieze (藏式红赭边玛墙女儿墙)
    ctx.fillStyle = '#8f2c24';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#e5b84b';
    ctx.fillRect(0, 44, w, 7);
    for (let x = 14; x < w; x += 38) {
      ctx.beginPath();
      ctx.arc(x, 22, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tapered black-framed Tibetan windows with red lintels
    [42, 128, 212].forEach((cx) => {
      [96, 174].forEach((cy) => {
        ctx.fillStyle = '#241f22';
        ctx.beginPath();
        ctx.moveTo(cx - 22, cy - 22);
        ctx.lineTo(cx + 22, cy - 22);
        ctx.lineTo(cx + 18, cy + 24);
        ctx.lineTo(cx - 18, cy + 24);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#bf372c';
        ctx.fillRect(cx - 24, cy - 26, 48, 7);
        ctx.fillStyle = '#f2c76e';
        ctx.fillRect(cx - 11, cy - 13, 22, 26);
      });
    });
    // Ground contact darkening
    ctx.fillStyle = 'rgba(72, 84, 108, 0.24)';
    ctx.fillRect(0, h - 16, w, 16);
  });
}

function getPrayerDrumMat() {
  return getCachedPrintMat('rl_prayer_drum', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e3b043';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b8342a';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillRect(0, h - 20, w, 20);
    // Stylized Tibetan lotus & gold mantra medallions
    for (let x = 22; x < w; x += 42) {
      ctx.strokeStyle = '#5c3318';
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 14, 28, 28, h - 56);
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(x, h * 0.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bd372c';
      ctx.beginPath();
      ctx.arc(x, h * 0.5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// ============================================================================
// SHARED PHYSICAL POP-UP BOOK PULL-TAB HANDLE & FOLD CREASE (显性立体书拉纸条!)
// ============================================================================
export function createPopUpPullTabHandle(mats, labelZh = '拉 · 机关', opts = {}) {
  const root = new THREE.Group();
  const dir = opts.dir ?? 1;

  // Printed dark die-cut slot + pale crease score line flat on the book page
  const slotMat = mats.makeCard(0x4a311e, { noSeason: true });
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.016, 0.72), slotMat);
  slot.position.set(0, 0.01, 0);
  root.add(slot);

  // Moving crimson-gold cardstock pull tongue sliding out of the slot
  const tongue = new THREE.Group();
  tongue.position.set(0, 0.025, 0);
  root.add(tongue);

  const tabBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.54), mats.crimsonTab);
  tabBody.position.set(dir * 0.45, 0.02, 0);
  tabBody.castShadow = true;
  tabBody.receiveShadow = true;
  tongue.add(tabBody);

  const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.052, 0.44), mats.goldFoil);
  goldBorder.position.set(dir * 0.45, 0.022, 0);
  tongue.add(goldBorder);

  const innerCrimson = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.058, 0.36), mats.crimsonTab);
  innerCrimson.position.set(dir * 0.45, 0.024, 0);
  tongue.add(innerCrimson);

  // Punched brass eyelet ring at outer end of pull-tab (classic pop-up book craft detail!)
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 16), mats.goldFoil);
  eyelet.rotation.x = Math.PI / 2;
  eyelet.position.set(dir * 0.88, 0.048, 0);
  tongue.add(eyelet);

  // Upright printed paper-flag sign so the player immediately reads the mechanism from across the page!
  const signCard = createPrintedCutoutCard(`pull_lbl_${labelZh}`, 1.24, 0.62, 240, 120, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => {
      c.moveTo(16, 12);
      c.lineTo(w - 28, 12);
      c.lineTo(w - 8, h * 0.5);
      c.lineTo(w - 28, h - 14);
      c.lineTo(16, h - 14);
      c.closePath();
    }, '#c4372c', { shadow: true, lip: true, outline: INK });
    ctx.strokeStyle = '#f2c85b';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 21, w - 58, h - 42);
    ctx.fillStyle = '#fff6e4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
    ctx.fillText(labelZh, w * 0.47, h * 0.51);
  }, mats);
  signCard.position.set(dir * 0.48, 0.34, 0);
  tongue.add(signCard);

  let pulled = false;
  let slide = 0;
  root.userData.setPulled = (v) => {
    pulled = !!v;
    signCard.visible = !pulled;
  };
  root.userData.update = (dt, time) => {
    const target = pulled ? 0.56 : 0;
    slide += (target - slide) * Math.min(1, dt * 6.5);
    const breath = pulled ? 0 : Math.sin(time * 3.8) * 0.09;
    tongue.position.x = dir * (slide + breath);
    if (!pulled) {
      signCard.position.y = 0.34 + Math.sin(time * 3.2) * 0.06;
    }
  };
  return root;
}

// Printed dashed fold-crease & kraft glue tabs flat on the page (mechanisms.md §3!)
export function addFoldCreaseBase(group, mats, width, depth) {
  const creaseMat = mats.makeCard(0x9a7b58, { noSeason: true });
  creaseMat.polygonOffset = true;
  creaseMat.polygonOffsetFactor = -2;
  const segs = 5;
  for (let i = 0; i < segs; i++) {
    const u = (i + 0.5) / segs - 0.5;
    const dash = new THREE.Mesh(new THREE.BoxGeometry((width / segs) * 0.62, 0.012, 0.055), creaseMat);
    dash.position.set(u * width, 0.008, depth * 0.52);
    group.add(dash);
  }
  // Two visible kraft trapezoid glue tabs
  [-width * 0.32, width * 0.32].forEach((tx) => {
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.014, 0.24), mats.kraftLight);
    tab.position.set(tx, 0.009, depth * 0.52 + 0.14);
    group.add(tab);
  });
}

// ============================================================================
// CH.I 江南水乡 — 1. 粉墙黛瓦江南骑楼水街 (Jiangnan Whitewash Arcade Street)
// ============================================================================
export function createJiangnanArcadeRow(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.12);
  outer.add(group);
  addContactShadow(group, mats, 3.4, 1.5, 0.016, 0.48);

  const roofMat = getQingTileMat();
  const specs = [
    { x: -1.42, w: 1.32, h: 1.65, d: 1.25 },
    { x: 0.0,   w: 1.52, h: 2.05, d: 1.36 },
    { x: 1.44,  w: 1.26, h: 1.55, d: 1.22 }
  ];
  specs.forEach((b, idx) => {
    // White-washed lime wall
    const wall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mats.ivoryCard);
    wall.position.set(b.x, b.h * 0.5, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Iconic stepped Matouqiang horse-head fire-wall gables on both sides!
    [-b.w * 0.51, b.w * 0.51].forEach((gx) => {
      const gable = new THREE.Mesh(new THREE.BoxGeometry(0.10, b.h + 0.42, b.d + 0.14), mats.ivoryCard);
      gable.position.set(b.x + gx, (b.h + 0.42) * 0.5, 0);
      gable.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, b.d + 0.20), roofMat);
      cap.position.set(b.x + gx, b.h + 0.46, 0);
      group.add(gable, cap);
    });

    // Pitched Qing-tile double-slope roof
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.16, 0.08, b.d * 0.68), [roofMat, mats.laserScorchedRim]);
    roofL.position.set(b.x, b.h + 0.22, -b.d * 0.24);
    roofL.rotation.x = 0.48;
    roofL.castShadow = true;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.16, 0.08, b.d * 0.68), [roofMat, mats.laserScorchedRim]);
    roofR.position.set(b.x, b.h + 0.22, b.d * 0.24);
    roofR.rotation.x = -0.48;
    roofR.castShadow = true;
    group.add(roofL, roofR);

    // Warm backlit lattice window & red hanging lantern
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.08), mats.kraftDark);
    winFrame.position.set(b.x, b.h * 0.62, b.d * 0.50);
    const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.10), mats.glowingVellum);
    winPane.position.set(b.x, b.h * 0.62, b.d * 0.51);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.08), mats.kraftDark);
    door.position.set(b.x, 0.36, b.d * 0.50);
    group.add(winFrame, winPane, door);

    if (idx === 1) {
      [-0.55, 0.55].forEach((lx) => {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.crimsonTab);
        lan.position.set(b.x + lx, b.h - 0.18, b.d * 0.58);
        group.add(lan);
      });
    }
  });
  return outer;
}

// ============================================================================
// CH.I 江南水乡 — 2. 双开剪纸水闸廊桥机关 (Hinged Pop-Up Drawbridge!)
// ============================================================================
export function createJiangnanDrawbridgeMechanism(mats, span = 4.6, opts = {}) {
  const root = new THREE.Group();
  const halfSpan = span * 0.5;
  const deckW = 1.48;

  // Twin stone bridge abutments + crimson corner pillars on both banks
  [-halfSpan, halfSpan].forEach((bx) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, deckW + 0.36), mats.ivoryCard);
    pier.position.set(bx, 0.18, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    root.add(pier);
    [-deckW * 0.5, deckW * 0.5].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.05, 6), mats.crimsonTab);
      post.position.set(bx, 0.68, pz);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mats.goldFoil);
      cap.position.set(bx, 1.24, pz);
      root.add(post, cap);
    });
  });

  // Left & Right hinged pop-up bridge leaves (start folded UP 76 deg, swing flat when pulled!)
  const makeLeaf = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * halfSpan, 0.32, 0);
    const leafLen = halfSpan + 0.06;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(leafLen, 0.09, deckW), [mats.kraftMid, mats.laserScorchedRim]);
    deck.position.set(-side * leafLen * 0.5, 0, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    pivot.add(deck);

    // Decorative vermilion lattice handrails on each leaf
    [-deckW * 0.46, deckW * 0.46].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(leafLen * 0.94, 0.07, 0.06), mats.crimsonTab);
      rail.position.set(-side * leafLen * 0.5, 0.34, rz);
      pivot.add(rail);
      for (let k = 1; k <= 3; k++) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), mats.kraftDark);
        bal.position.set(-side * (k / 4) * leafLen, 0.17, rz);
        pivot.add(bal);
      }
    });
    root.add(pivot);
    return pivot;
  };
  const leftLeaf = makeLeaf(-1);
  const rightLeaf = makeLeaf(1);

  // Giant physical pull-tab on the left bank (-halfSpan)
  const pullTab = createPopUpPullTabHandle(mats, '拉 · 落桥', { dir: -1 });
  pullTab.position.set(-halfSpan - 0.35, 0.02, 0.95);
  root.add(pullTab);

  let activated = !!opts.initialActive;
  let animT = activated ? 1 : 0;
  pullTab.userData.setPulled(activated);

  const applyAngle = (p) => {
    const ang = THREE.MathUtils.lerp(1.28, 0, p);
    leftLeaf.rotation.z = ang;
    rightLeaf.rotation.z = -ang;
  };
  applyAngle(animT);

  root.userData.isActivated = () => activated;
  root.userData.activate = () => {
    if (activated) return false;
    activated = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (activated && animT < 1) {
      animT = Math.min(1, animT + dt * 1.15);
      applyAngle(paperSpringEase(animT));
    }
    pullTab.userData.update(dt, time);
  };
  root.userData.sampleSurfaceLocal = (lx, lz) => {
    if (animT < 0.72) return null;
    if (Math.abs(lx) <= halfSpan + 0.35 && Math.abs(lz) <= deckW * 0.65) {
      return 0.38;
    }
    return null;
  };
  root.userData.handleOffset = new THREE.Vector3(-halfSpan - 0.85, 0.3, 0.95);
  return root;
}

// ============================================================================
// CH.I 江南水乡 — 3. 立体掀页折扉 · 江南染坊秘匣 (Lift-the-Flap Secret Door!)
// ============================================================================
export function createJiangnanLiftFlapMechanism(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 1.85, 1.45, 0.015, 0.44);
  addFoldCreaseBase(root, mats, 2.2, 1.3);

  // Recessed shadowbox wall frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.72, 0.42), mats.ivoryCard);
  frame.position.set(0, 0.86, -0.18);
  frame.castShadow = true;
  frame.receiveShadow = true;
  root.add(frame);

  // Roof eaves crowning the lift-flap frame
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.14, 0.82), [getQingTileMat(), mats.laserScorchedRim]);
  roof.position.set(0, 1.80, -0.05);
  roof.castShadow = true;
  root.add(roof);

  // Hidden interior: golden silk-scroll chest + turquoise origami bird that pops forward!
  const recess = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.38, 0.12), mats.makeCard(0x284b6e, { noSeason: true }));
  recess.position.set(0, 0.84, 0.01);
  root.add(recess);

  const treasurePivot = new THREE.Group();
  treasurePivot.position.set(0, 0.38, 0.06);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.44), mats.crimsonTab);
  chest.position.y = 0.21;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.48), mats.goldFoil);
  trim.position.y = 0.34;
  const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.goldFoil);
  starGem.position.y = 0.78;
  treasurePivot.add(chest, trim, starGem);
  root.add(treasurePivot);

  // Hinged Front Cardstock Flap (hinges along top edge y = 1.62!)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 1.62, 0.08);
  const flapCard = createPrintedCutoutCard('jn_lift_flap', 1.82, 1.44, 256, 200, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => {
      c.rect(8, 8, w - 16, h - 16);
    }, '#f4ead6', { shadow: false, lip: true, outline: INK });
    // Printed blue indigo floral window lattice + "掀" seal
    ctx.strokeStyle = '#2d5278';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.lineWidth = 3;
    for (let x = 64; x < w - 30; x += 42) {
      ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x, h - 22); ctx.stroke();
    }
    for (let y = 56; y < h - 24; y += 44) {
      ctx.beginPath(); ctx.moveTo(22, y); ctx.lineTo(w - 22, y); ctx.stroke();
    }
    ctx.fillStyle = '#c4372c';
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5e2';
    ctx.font = '700 32px "Noto Serif SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('掀', w * 0.5, h * 0.52);
  }, mats);
  flapCard.position.set(0, -1.44, 0);
  flapPivot.add(flapCard);
  root.add(flapPivot);

  const pullTab = createPopUpPullTabHandle(mats, '拉 · 掀扉', { dir: 1 });
  pullTab.position.set(0.95, 0.02, 0.65);
  root.add(pullTab);

  let activated = !!opts.initialActive;
  let animT = activated ? 1 : 0;
  pullTab.userData.setPulled(activated);

  const applyPose = (p) => {
    flapPivot.rotation.x = -p * 2.15; // Hinges upward & open 123 deg!
    treasurePivot.position.z = 0.06 + p * 0.45;
    treasurePivot.scale.setScalar(0.35 + p * 0.65);
  };
  applyPose(animT);

  root.userData.isActivated = () => activated;
  root.userData.activate = () => {
    if (activated) return false;
    activated = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (activated && animT < 1) {
      animT = Math.min(1, animT + dt * 1.35);
      applyPose(paperSpringEase(animT));
    }
    starGem.rotation.y = time * 2.1;
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(1.15, 0.3, 0.65);
  return root;
}

// ============================================================================
// CH.II 西南成都平原 — 1. 川西青瓦穿斗竹院茶楼 (Sichuan Chuandou Courtyard)
// ============================================================================
export function createSichuanCourtyardHouse(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.16);
  outer.add(group);
  addContactShadow(group, mats, 2.7, 2.1, 0.016, 0.46);

  const wallMat = getSichuanWallMat();
  const roofMat = getQingTileMat();

  // Raised bluestone plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 2.35), mats.kraftLight);
  base.position.y = 0.12;
  base.receiveShadow = true;
  group.add(base);

  // Two-story Chuandou timber-plaster main hall
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.32, 1.95), wallMat);
  lower.position.y = 0.88;
  lower.castShadow = true;
  lower.receiveShadow = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.08, 1.72), wallMat);
  upper.position.y = 2.08;
  upper.castShadow = true;
  group.add(lower, upper);

  // Second-floor bamboo veranda railing & timber brackets
  const veranda = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.12, 2.24), mats.kraftDark);
  veranda.position.y = 1.56;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.26, 0.07), mats.crimsonTab);
  rail.position.set(0, 1.75, 1.08);
  group.add(veranda, rail);

  // Wide overhanging Sichuan pitched Qing-tile eaves (lower + upper)
  const makeEave = (y, w, d) => {
    const rF = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d * 0.62), [roofMat, mats.laserScorchedRim]);
    rF.position.set(0, y, d * 0.24);
    rF.rotation.x = 0.42;
    rF.castShadow = true;
    const rB = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d * 0.62), [roofMat, mats.laserScorchedRim]);
    rB.position.set(0, y, -d * 0.24);
    rB.rotation.x = -0.42;
    rB.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.13, 0.14), mats.ivoryCard);
    ridge.position.set(0, y + 0.28, 0);
    group.add(rF, rB, ridge);
  };
  makeEave(2.78, 3.05, 2.25);

  // Hanging Sichuan red lanterns under the porch
  [-0.95, 0.95].forEach((lx) => {
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.24, 6), mats.crimsonTab);
    lan.position.set(lx, 1.32, 1.12);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mats.glowingVellum);
    glow.position.set(lx, 1.32, 1.12);
    group.add(lan, glow);
  });
  return outer;
}

// ============================================================================
// CH.II 西南成都平原 — 2. 川剧变脸拉条纸戏台 (Interactive Face-Changing Stage!)
// ============================================================================
const OPERA_FACES = [
  { nameZh: '红忠 · 关羽', main: '#c8342a', acc: '#fff3da', brow: '#1f1b19' },
  { nameZh: '金慧 · 悟空', main: '#e8ae38', acc: '#c8342a', brow: '#2a1f18' },
  { nameZh: '靛正 · 包公', main: '#254473', acc: '#f7ecd8', brow: '#e8b948' },
  { nameZh: '紫智 · 诸葛', main: '#6c3c7a', acc: '#f5e6c8', brow: '#e3b242' }
];

export function createSichuanOperaStageMechanism(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 2.8, 2.0, 0.016, 0.48);
  addFoldCreaseBase(root, mats, 3.2, 2.0);

  // Raised wooden opera stage deck (open timber posts + crimson apron)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.44, 2.1), mats.kraftMid);
  deck.position.y = 0.22;
  deck.castShadow = true;
  deck.receiveShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.14, 2.16), mats.crimsonTab);
  apron.position.y = 0.44;
  root.add(deck, apron);

  // 4 Vermilion lacquer stage pillars + upturned Qing-tile opera pavilion roof
  [[-1.42, -0.88], [1.42, -0.88], [-1.42, 0.88], [1.42, 0.88]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 2.45, 6), mats.crimsonTab);
    p.position.set(px, 1.65, pz);
    p.castShadow = true;
    root.add(p);
  });
  const roofMat = getQingTileMat();
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.65, 1.05, 4), [roofMat, mats.laserScorchedRim]);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.35;
  roof.castShadow = true;
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.goldFoil);
  finial.position.y = 3.98;
  root.add(roof, finial);

  // Printed gold plaque "川剧变脸" across the proscenium beam
  const plaque = createPrintedCutoutCard('cd_opera_plaque', 1.95, 0.48, 280, 72, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => { c.rect(6, 6, w - 12, h - 12); }, '#24303d', { shadow: false, lip: true, outline: INK });
    ctx.strokeStyle = '#e8b948'; ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#f5cb5c';
    ctx.font = '700 32px "Noto Serif SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('川 剧 变 脸', w * 0.5, h * 0.53);
  }, mats);
  plaque.position.set(0, 2.18, 1.12);
  root.add(plaque);

  // Painted backdrop screen inside the stage
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(2.72, 2.15, 0.08), mats.makeCard(0xe8d5b0, { noSeason: true }));
  backdrop.position.set(0, 1.56, -0.78);
  root.add(backdrop);

  // Folding accordion red side curtains that flare out on each face-change!
  const curtainL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.08), mats.crimsonTab);
  curtainL.position.set(-1.12, 1.54, 0.72);
  const curtainR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.1, 0.08), mats.crimsonTab);
  curtainR.position.set(1.12, 1.54, 0.72);
  root.add(curtainL, curtainR);

  // Center-stage Sichuan Opera performer with 4 rotating hand-painted masks!
  const actorPivot = new THREE.Group();
  actorPivot.position.set(0, 0.48, 0.08);
  root.add(actorPivot);

  // Opera costume robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.18, 6), mats.crimsonTab);
  robe.position.y = 0.58;
  robe.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.14, 6), mats.goldFoil);
  collar.position.y = 1.06;
  actorPivot.add(robe, collar);

  // 4-sided rotating face mask wheel (snaps 90 deg on every pull!)
  const headWheel = new THREE.Group();
  headWheel.position.set(0, 1.48, 0.08);
  actorPivot.add(headWheel);

  const faceCards = OPERA_FACES.map((f, idx) => {
    const card = createPrintedCutoutCard(`cd_face_${idx}`, 0.88, 1.02, 192, 224, (ctx, w, h) => {
      const cx = w * 0.5, cy = h * 0.52;
      // Ornate golden opera headdress wings
      drawCutLayer(ctx, (c) => {
        c.ellipse(cx, cy - 58, 54, 24, 0, 0, Math.PI * 2);
      }, '#e5b241', { shadow: false, lip: true, outline: INK });
      // Bold painted face oval
      drawCutLayer(ctx, (c) => {
        c.ellipse(cx, cy, 48, 60, 0, 0, Math.PI * 2);
      }, f.main, { shadow: true, lip: true, outline: INK });
      // Forehead cloud mark
      ctx.fillStyle = f.acc;
      ctx.beginPath(); ctx.ellipse(cx, cy - 26, 26, 11, 0, 0, Math.PI * 2); ctx.fill();
      // Dramatic upturned opera eyes & sweeping brows
      ctx.fillStyle = f.brow;
      ctx.beginPath(); ctx.ellipse(cx - 18, cy - 6, 11, 6, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 18, cy - 6, 11, 6, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath(); ctx.arc(cx - 16, cy - 6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 16, cy - 6, 3.2, 0, Math.PI * 2); ctx.fill();
      // Stylized beard / cheek whorls
      ctx.strokeStyle = f.acc; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(cx, cy + 20, 18, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    }, mats);
    card.position.set(0, -0.42, 0);
    card.visible = idx === 0;
    headWheel.add(card);
    return card;
  });

  // Giant physical pull-tab sticking out on the right side of the stage!
  const pullTab = createPopUpPullTabHandle(mats, '拉 · 变脸', { dir: 1 });
  pullTab.position.set(1.58, 0.02, 0.92);
  root.add(pullTab);

  let faceIdx = 0;
  let changes = opts.initialActive ? 4 : 0;
  let solved = !!opts.initialActive;
  let spinPulse = 0;
  pullTab.userData.setPulled(solved);

  root.userData.isActivated = () => solved;
  root.userData.getFaceName = () => OPERA_FACES[faceIdx].nameZh;
  root.userData.getProgress = () => changes;
  root.userData.activate = () => {
    if (solved) return false;
    faceIdx = (faceIdx + 1) % OPERA_FACES.length;
    faceCards.forEach((c, i) => { c.visible = i === faceIdx; });
    changes++;
    spinPulse = 1.0;
    if (changes >= 4) {
      solved = true;
      pullTab.userData.setPulled(true);
      return 'solved';
    }
    return 'step';
  };
  root.userData.update = (dt, time) => {
    if (spinPulse > 0) {
      spinPulse = Math.max(0, spinPulse - dt * 2.8);
      const wave = Math.sin(spinPulse * Math.PI);
      actorPivot.rotation.y = spinPulse * Math.PI * 2;
      actorPivot.position.y = 0.48 + wave * 0.28;
      curtainL.scale.x = 1 - wave * 0.45;
      curtainR.scale.x = 1 - wave * 0.45;
    } else {
      actorPivot.rotation.y = Math.sin(time * 1.6) * 0.08;
      actorPivot.position.y = 0.48;
      curtainL.scale.x = 1;
      curtainR.scale.x = 1;
    }
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(2.05, 0.35, 0.95);
  return root;
}

// ============================================================================
// CH.II 西南成都平原 — 3. 竹林大熊猫投喂互动点 (Interactive Panda Bamboo Feed!)
// ============================================================================
export function createPandaFeedSpot(mats, opts = {}) {
  const root = new THREE.Group();
  const pullTab = createPopUpPullTabHandle(mats, '喂 · 熊猫', { dir: -1 });
  pullTab.position.set(-0.65, 0.02, 0.95);
  root.add(pullTab);

  // Woven bamboo basket overflowing with tender emerald bamboo shoots
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.34, 8), mats.kraftMid);
  basket.position.set(-0.12, 0.17, 0.85);
  basket.castShadow = true;
  root.add(basket);
  const shootMat = mats.makeCard(0x73b05e, { noSeason: true });
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 5), shootMat);
    sh.position.set(-0.12 + (i - 1.5) * 0.09, 0.42, 0.85 + (i % 2) * 0.06);
    sh.rotation.z = (i - 1.5) * 0.22;
    root.add(sh);
  }

  // Happy crimson paper heart floating up when fed!
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), mats.crimsonTab);
  heart.position.set(0.25, 1.35, 0.2);
  heart.visible = false;
  root.add(heart);

  let fed = !!opts.initialActive;
  let joyTimer = 0;
  pullTab.userData.setPulled(fed);

  root.userData.isActivated = () => fed;
  root.userData.activate = () => {
    if (fed) return false;
    fed = true;
    joyTimer = 3.5;
    heart.visible = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (joyTimer > 0) {
      joyTimer = Math.max(0, joyTimer - dt);
      heart.position.y = 1.45 + Math.sin(time * 5.2) * 0.22;
      heart.rotation.y = time * 3.0;
    } else if (fed) {
      heart.visible = false;
    }
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(-0.95, 0.3, 0.95);
  return root;
}

// ============================================================================
// CH.III 西北七彩丹霞 — 1. 玉门关土夯烽燧关城 (Yumen Pass Frontier Fortress)
// ============================================================================
export function createYumenPassFortress(mats, span = 5.4) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  outer.add(group);

  const earthMat = getRammedEarthMat();
  const half = span * 0.5;

  // Twin rammed-earth gate piers flanking the walkable Silk Road sand canyon!
  [-half - 0.95, half + 0.95].forEach((px) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.85, 1.85), earthMat);
    tower.position.set(px, 1.42, 0);
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);
    // Battlement merlons along the top
    for (let m = -1; m <= 1; m++) {
      const mer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.26), earthMat);
      mer.position.set(px + m * 0.62, 2.98, 0.80);
      const merB = mer.clone();
      merB.position.z = -0.80;
      group.add(mer, merB);
    }
  });

  // High fortified lintel arch bridging over the Silk Road caravan road!
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(span + 0.3, 0.95, 1.55), earthMat);
  lintel.position.set(0, 2.48, 0);
  lintel.castShadow = true;
  group.add(lintel);

  // Crimson "玉门关" stone plaque centered above the pass
  const plaque = createPrintedCutoutCard('nw_yumen_plaque', 1.68, 0.56, 240, 84, (ctx, w, h) => {
    drawCutLayer(ctx, (c) => { c.rect(6, 6, w - 12, h - 12); }, '#8f2c22', { shadow: false, lip: true, outline: INK });
    ctx.strokeStyle = '#f0c456'; ctx.lineWidth = 3.5;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#fff5e0';
    ctx.font = '700 34px "Noto Serif SC", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('玉 门 关', w * 0.5, h * 0.53);
  }, mats);
  plaque.position.set(0, 2.46, 0.82);
  group.add(plaque);

  // Fluttering crimson frontier pennants atop both towers
  const flags = [];
  [-half - 0.95, half + 0.95].forEach((px, i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.65, 6), mats.kraftDark);
    pole.position.set(px, 3.62, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.42), mats.crimsonTab);
    flag.material = mats.makeCard(0xc6382b, { doubleSide: true, noSeason: true });
    flag.position.set(px + 0.42, 4.18, 0);
    group.add(pole, flag);
    flags.push({ flag, phase: i * 1.4 });
  });

  outer.userData.animate = (time) => {
    flags.forEach((f) => {
      f.flag.rotation.y = Math.sin(time * 3.8 + f.phase) * 0.28;
    });
  };
  return outer;
}

// ============================================================================
// CH.III 西北七彩丹霞 — 2. 莫高窟丹霞崖壁九层飞檐佛阁 (Mogao Cliff Pavilion)
// ============================================================================
export function createMogaoCliffTemple(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.18);
  outer.add(group);
  addContactShadow(group, mats, 2.6, 1.8, 0.016, 0.48);

  const earthMat = getRammedEarthMat();
  // Tall stepped Danxia cliff backing block
  const cliff = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.4, 1.35), earthMat);
  cliff.position.set(0, 2.2, -0.68);
  cliff.castShadow = true;
  cliff.receiveShadow = true;
  group.add(cliff);

  // 4-tier crimson timber cave-temple facade (homage to Dunhuang Nine-Story Pavilion!)
  const roofMat = getQingTileMat();
  for (let tier = 0; tier < 4; tier++) {
    const tw = 2.45 - tier * 0.34;
    const ty = 0.52 + tier * 0.98;
    const bay = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.88, 0.72), mats.crimsonTab);
    bay.position.set(0, ty, 0.22);
    bay.castShadow = true;
    const niche = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.46, 0.62, 0.10), mats.goldFoil);
    niche.position.set(0, ty, 0.58);
    const eave = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.52, 0.14, 1.08), [roofMat, mats.laserScorchedRim]);
    eave.position.set(0, ty + 0.48, 0.28);
    eave.rotation.x = 0.18;
    eave.castShadow = true;
    group.add(bay, niche, eave);
  }
  const topRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.78, 4), [mats.goldFoil, mats.laserScorchedRim]);
  topRoof.rotation.y = Math.PI / 4;
  topRoof.position.set(0, 4.82, 0.22);
  group.add(topRoof);

  return outer;
}

// ============================================================================
// CH.III 西北七彩丹霞 — 3. 敦煌月牙泉绿洲 (Crescent Moon Desert Oasis!)
// ============================================================================
export function createCrescentOasis(mats, opts = {}) {
  const root = new THREE.Group();

  // Hand-cut layered turquoise crescent-moon spring pool!
  const makeCrescent = (rOut, rIn, offset, y, mat) => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, rOut, -Math.PI * 0.72, Math.PI * 0.72, false);
    sh.absarc(offset, 0, rIn, Math.PI * 0.65, -Math.PI * 0.65, true);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 16 });
    const m = new THREE.Mesh(geo, [mat, mats.cutEdgeRim]);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.receiveShadow = true;
    return m;
  };
  root.add(makeCrescent(2.45, 1.65, 0.92, 0.015, mats.riverStrata[0]));
  root.add(makeCrescent(2.15, 1.48, 0.85, 0.032, mats.riverStrata[2]));
  root.add(makeCrescent(1.72, 1.18, 0.76, 0.046, mats.riverStrata[4]));

  // Lakeside crimson Dunhuang Oasis Pavilion (月牙泉畔抱厦亭)
  const pav = new THREE.Group();
  pav.position.set(-1.35, 0.04, -0.35);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.14, 6), mats.ivoryCard);
  deck.position.y = 0.07;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.62, 6), [mats.crimsonTab, mats.laserScorchedRim]);
  roof.position.y = 1.48;
  roof.castShadow = true;
  const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mats.goldFoil);
  spire.position.y = 1.88;
  pav.add(deck, roof, spire);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.15, 5), mats.crimsonTab);
    p.position.set(Math.cos(a) * 0.72, 0.68, Math.sin(a) * 0.72);
    pav.add(p);
  }
  root.add(pav);

  const pullTab = createPopUpPullTabHandle(mats, '祈 · 月牙泉', { dir: -1 });
  pullTab.position.set(-2.35, 0.03, 1.15);
  root.add(pullTab);

  let wished = !!opts.initialActive;
  pullTab.userData.setPulled(wished);
  root.userData.isActivated = () => wished;
  root.userData.activate = () => {
    if (wished) return false;
    wished = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(-2.65, 0.3, 1.15);
  return root;
}

// ============================================================================
// CH.III 西北七彩丹霞 — 4. 丝路烽火台拉条点烽机关 (Silk-Road Beacon Tower!)
// ============================================================================
export function createSilkRoadBeaconMechanism(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 1.8, 1.8, 0.016, 0.48);

  const earthMat = getRammedEarthMat();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.08, 2.35, 4), earthMat);
  tower.rotation.y = Math.PI / 4;
  tower.position.y = 1.18;
  tower.castShadow = true;
  tower.receiveShadow = true;
  root.add(tower);

  // Top parapet & brazier bowl
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 1.36), earthMat);
  rim.position.y = 2.42;
  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.32, 0.26, 8), mats.kraftDark);
  brazier.position.y = 2.62;
  root.add(rim, brazier);

  // Pop-up 3-layer cut-paper crimson-gold beacon flame + swirling smoke plume!
  const flamePivot = new THREE.Group();
  flamePivot.position.y = 2.72;
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.28, 5), mats.crimsonTab);
  flameOuter.position.y = 0.64;
  const flameMid = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.02, 5), mats.makeCard(0xf09335, { noSeason: true }));
  flameMid.position.y = 0.56;
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 5), mats.glowingVellum);
  flameCore.position.y = 0.44;
  const smoke1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), mats.ivoryCard);
  smoke1.position.set(0.18, 1.55, 0);
  const smoke2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.20, 0), mats.parchmentWarm);
  smoke2.position.set(0.42, 2.05, -0.1);
  flamePivot.add(flameOuter, flameMid, flameCore, smoke1, smoke2);
  root.add(flamePivot);

  const pullTab = createPopUpPullTabHandle(mats, '拉 · 点烽', { dir: opts.tabDir ?? 1 });
  pullTab.position.set((opts.tabDir ?? 1) * 0.95, 0.02, 0.85);
  root.add(pullTab);

  let lit = !!opts.initialActive;
  let pop = lit ? 1 : 0;
  flamePivot.scale.setScalar(lit ? 1 : 0.001);
  flamePivot.visible = lit;
  pullTab.userData.setPulled(lit);

  root.userData.isActivated = () => lit;
  root.userData.activate = () => {
    if (lit) return false;
    lit = true;
    flamePivot.visible = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (lit && pop < 1) {
      pop = Math.min(1, pop + dt * 1.8);
      flamePivot.scale.setScalar(Math.max(0.01, paperSpringEase(pop)));
    }
    if (lit) {
      flameOuter.rotation.y = time * 2.2;
      flameMid.rotation.y = -time * 3.1;
      flamePivot.scale.y = Math.max(0.01, paperSpringEase(pop)) * (0.94 + Math.sin(time * 7.5) * 0.08);
      smoke1.position.y = 1.52 + Math.sin(time * 2.4) * 0.14;
      smoke2.position.y = 2.04 + Math.cos(time * 2.1) * 0.18;
    }
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3((opts.tabDir ?? 1) * 1.25, 0.3, 0.85);
  return root;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 1. 藏式红白梯形碉房 (Tibetan Fortress House)
// ============================================================================
export function createTibetanFortressHouse(mats, seed = 0) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.18);
  outer.add(group);
  addContactShadow(group, mats, 2.3, 1.9, 0.016, 0.46);

  const wallMat = getTibetanWallMat();
  // Tapered trapezoidal Tibetan fortress body (上窄下宽经典碉房)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.66, 2.15, 4), wallMat);
  body.rotation.y = Math.PI / 4;
  body.position.y = 1.08;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Flat snow-dusted rooftop + crimson terrace parapet + corner prayer flag poles
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 2.12), mats.snowCap);
  roof.position.y = 2.20;
  roof.receiveShadow = true;
  group.add(roof);

  const flagCols = [0x2b6cb8, 0xfaf5e8, 0xd4372c, 0x3f8f54, 0xebb636];
  [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].forEach(([cx, cz], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.05, 5), mats.crimsonTab);
    pole.position.set(cx, 2.72, cz);
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.24),
      mats.makeCard(flagCols[(i + Math.floor(seed)) % 5], { doubleSide: true, noSeason: true })
    );
    fl.position.set(cx + 0.18, 3.05, cz);
    group.add(pole, fl);
  });
  return outer;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 2. 藏式金顶转经筒长廊 (5 Spinning Prayer Wheels!)
// ============================================================================
export function createPrayerWheelGalleryMechanism(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 1.2, 3.6, 0.015, 0.46);

  const drumMat = getPrayerDrumMat();
  // Scarlet timber gallery roof & pillars sheltering 5 golden prayer wheels along Z!
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 4.95), [mats.crimsonTab, mats.laserScorchedRim]);
  roof.position.set(0, 1.98, 0);
  roof.castShadow = true;
  const goldRidge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 4.82), mats.goldFoil);
  goldRidge.position.set(0, 2.10, 0);
  root.add(roof, goldRidge);

  [-2.25, 0, 2.25].forEach((pz) => {
    [-0.46, 0.46].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.96, 6), mats.crimsonTab);
      p.position.set(px, 0.98, pz);
      p.castShadow = true;
      root.add(p);
    });
  });

  const wheels = [];
  for (let i = 0; i < 5; i++) {
    const wz = -1.7 + i * 0.85;
    const pivot = new THREE.Group();
    pivot.position.set(0, 1.02, wz);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.78, 12), drumMat);
    drum.castShadow = true;
    const capT = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 10), mats.goldFoil);
    capT.position.y = 0.50;
    const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.26, 0.10, 10), mats.crimsonTab);
    capB.position.y = -0.44;
    pivot.add(drum, capT, capB);
    root.add(pivot);
    wheels.push({ pivot, speed: opts.initialActive ? 3.5 : 0.0 });
  }

  const pullTab = createPopUpPullTabHandle(mats, '转 · 经筒', { dir: -1 });
  pullTab.position.set(-0.62, 0.02, 1.45);
  root.add(pullTab);

  let spunCount = opts.initialActive ? 5 : 0;
  let solved = !!opts.initialActive;
  pullTab.userData.setPulled(solved);

  root.userData.isActivated = () => solved;
  root.userData.getCount = () => spunCount;
  root.userData.activate = () => {
    if (solved) return false;
    // Spin all 5 prayer wheels sequentially with crisp cascade speed!
    wheels.forEach((w, idx) => { w.speed = 7.5 + idx * 0.6; });
    spunCount = 5;
    solved = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    wheels.forEach((w) => {
      if (w.speed > 0.02) {
        w.pivot.rotation.y += dt * w.speed;
        if (w.speed > 2.2) w.speed = Math.max(2.2, w.speed - dt * 1.4);
      }
    });
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(-0.98, 0.3, 1.45);
  return root;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 3. 布达拉式雪巅圣殿 V-Fold 跨页大展阁!
// Starts FOLDED FLAT on the page with glue tabs & pull-tab; pulling dramatically
// hinges White Palace, Red Palace & Gilded Roofs UP 90 deg in staggered sequence!
// ============================================================================
export function createVFoldPotalaMechanism(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 3.6, 2.4, 0.016, 0.50);
  addFoldCreaseBase(root, mats, 4.4, 2.2);

  const tibWall = getTibetanWallMat();
  const redWall = mats.makeCard(0x9e2f26, { noSeason: true });

  // Layer 1 (Back-to-front staggered V-Fold hinges!): Grand White Palace Base
  const tier1Pivot = new THREE.Group();
  tier1Pivot.position.set(0, 0.05, 0.45);
  const whiteBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.48, 1.65), tibWall);
  whiteBase.position.set(0, 0.74, -0.82);
  whiteBase.castShadow = true;
  whiteBase.receiveShadow = true;
  const stairCard = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.25, 0.24), mats.ivoryCard);
  stairCard.position.set(0, 0.62, 0.06);
  stairCard.rotation.x = -0.28;
  tier1Pivot.add(whiteBase, stairCard);
  root.add(tier1Pivot);

  // Layer 2: Central Crimson Red Palace (红宫) rising from White Palace roof!
  const tier2Pivot = new THREE.Group();
  tier2Pivot.position.set(0, 1.48, -0.15);
  const redPalace = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.56, 1.22), redWall);
  redPalace.position.set(0, 0.78, -0.58);
  redPalace.castShadow = true;
  // Golden monastic frieze + backlit windows
  const goldFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.16, 1.28), mats.goldFoil);
  goldFrieze.position.set(0, 1.46, -0.58);
  [-0.75, 0, 0.75].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.10), mats.glowingVellum);
    win.position.set(wx, 0.85, 0.04);
    tier2Pivot.add(win);
  });
  tier2Pivot.add(redPalace, goldFrieze);
  tier1Pivot.add(tier2Pivot);

  // Layer 3: Triple Gilded Tibetan Palace Roofs (金顶宝刹)
  const tier3Pivot = new THREE.Group();
  tier3Pivot.position.set(0, 1.56, -0.58);
  [-0.86, 0, 0.86].forEach((rx, idx) => {
    const sc = idx === 1 ? 1.15 : 0.78;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68 * sc, 0.56 * sc, 4), [mats.goldFoil, mats.laserScorchedRim]);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(rx, 0.28 * sc, 0);
    roof.castShadow = true;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * sc, 0), mats.crimsonTab);
    spire.position.set(rx, 0.66 * sc, 0);
    tier3Pivot.add(roof, spire);
  });
  tier2Pivot.add(tier3Pivot);

  // Giant impossible-to-miss crimson pull-tab right in front of the snow palace!
  const pullTab = createPopUpPullTabHandle(mats, '拉 · 展殿', { dir: 1 });
  pullTab.position.set(1.65, 0.03, 1.25);
  root.add(pullTab);

  let unfolded = !!opts.initialActive;
  let animT = unfolded ? 1 : 0;
  pullTab.userData.setPulled(unfolded);

  const applyVFold = (t) => {
    // Staggered pop-up book hinge opening (each tier unfolds 0.14s after the one beneath it!)
    const p1 = paperSpringEase(THREE.MathUtils.clamp(t / 0.65, 0, 1));
    const p2 = paperSpringEase(THREE.MathUtils.clamp((t - 0.18) / 0.65, 0, 1));
    const p3 = paperSpringEase(THREE.MathUtils.clamp((t - 0.34) / 0.66, 0, 1));
    tier1Pivot.rotation.x = -(1 - p1) * (Math.PI * 0.47);
    tier2Pivot.rotation.x = -(1 - p2) * (Math.PI * 0.44);
    tier3Pivot.rotation.x = -(1 - p3) * (Math.PI * 0.46);
  };
  applyVFold(animT);

  root.userData.isActivated = () => unfolded;
  root.userData.activate = () => {
    if (unfolded) return false;
    unfolded = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (unfolded && animT < 1) {
      animT = Math.min(1, animT + dt * 0.85);
      applyVFold(animT);
    }
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(2.05, 0.35, 1.25);
  return root;
}

// ============================================================================
// CH.IV 雪域高原雪山 — 4. 玛尼石堆叠石祈福 (Interactive Mani Stone Cairn!)
// ============================================================================
export function createManiStoneShrine(mats, opts = {}) {
  const root = new THREE.Group();
  addContactShadow(root, mats, 1.45, 1.45, 0.015, 0.44);

  const baseStones = [
    { r: 0.72, h: 0.24, y: 0.12, c: 0xd9dce0 },
    { r: 0.56, h: 0.22, y: 0.34, c: 0xcbd2da },
    { r: 0.40, h: 0.20, y: 0.54, c: 0xf0e9dc }
  ];
  baseStones.forEach((s) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.9, s.r, s.h, 7), mats.makeCard(s.c, { noSeason: true }));
    m.position.y = s.y;
    m.castShadow = true;
    root.add(m);
  });

  // Top crimson-gold mantra stone that drops & settles onto the cairn when blessed!
  const blessingStone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.22, 6), mats.crimsonTab);
  blessingStone.position.y = 0.76;
  const goldMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.goldFoil);
  goldMark.position.y = 0.98;
  const blessGroup = new THREE.Group();
  blessGroup.add(blessingStone, goldMark);
  blessGroup.visible = !!opts.initialActive;
  root.add(blessGroup);

  const pullTab = createPopUpPullTabHandle(mats, '祈 · 玛尼', { dir: 1 });
  pullTab.position.set(0.75, 0.02, 0.65);
  root.add(pullTab);

  let blessed = !!opts.initialActive;
  let pop = blessed ? 1 : 0;
  pullTab.userData.setPulled(blessed);

  root.userData.isActivated = () => blessed;
  root.userData.activate = () => {
    if (blessed) return false;
    blessed = true;
    blessGroup.visible = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    if (blessed && pop < 1) {
      pop = Math.min(1, pop + dt * 2.2);
      blessGroup.position.y = (1 - paperSpringEase(pop)) * 0.9;
    }
    goldMark.rotation.y = time * 2.2;
    pullTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(1.05, 0.3, 0.65);
  return root;
}
