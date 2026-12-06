import * as THREE from 'three';
import { MINI_SCALE, poolGeo, addContactShadow } from './models.js';
import { bakeStaticObject } from './staticBatch.js';
import { createPopUpPullTabHandle, addFoldCreaseBase } from './regionalLandmarks.js';

// ============================================================================
// popupMechanisms.js — Interactive 3D Pop-Up Book Spatial Mechanisms,
// Wonder Restoration Plinths, Elevated Origami Chests & 3D Ring Courses.
// ============================================================================

let MECH_PROTOS = null;
function getMechProtos() {
  if (MECH_PROTOS) return MECH_PROTOS;
  MECH_PROTOS = {
    box: poolGeo(new THREE.BoxGeometry(1, 1, 1)),
    cyl8: poolGeo(new THREE.CylinderGeometry(1, 1, 1, 8)),
    cyl24: poolGeo(new THREE.CylinderGeometry(1, 1, 1, 24)),
    oct: poolGeo(new THREE.OctahedronGeometry(0.24, 0)),
    torusRing: poolGeo(new THREE.TorusGeometry(1.08, 0.085, 7, 22)),
    torusInner: poolGeo(new THREE.TorusGeometry(0.92, 0.032, 6, 18)),
    cone: poolGeo(new THREE.ConeGeometry(0.26, 0.48, 4)),
    plinthRing: poolGeo(new THREE.RingGeometry(0.62, 0.78, 24))
  };
  MECH_PROTOS.plinthRing.rotateX(-Math.PI / 2);
  return MECH_PROTOS;
}

// ============================================================================
// 1. ACCORDION FOLD-OUT STAIRCASE / CANYON ESCALATOR (Walkable 3D Ramp!)
//    Unfolds 6 stepped origami treads from (0,0,0) along +dir*X up to summit deck!
// ============================================================================
export function createAccordionStairsMechanism(mats, opts = {}) {
  const P = getMechProtos();
  const dir = opts.dir ?? -1; // -1 unfolds toward -X (left cliff), +1 toward +X
  const topH = opts.topH ?? 1.85;
  const runLen = opts.runLen ?? 4.2;
  const stairW = opts.width ?? 1.9;
  const stepCount = 6;
  const deckW = 2.65;
  const deckD = 2.55;
  const wallHex = opts.wallHex ?? 0xc98b63;
  const trimHex = opts.trimHex ?? 0xfcf7ed;

  const root = new THREE.Group();
  const treadMat = mats.makeCard(wallHex, { noSeason: true });
  const rimMat = mats.makeCard(trimHex, { noSeason: true });

  // Giant physical pop-up book pull-tab right at the foot of the accordion stairs!
  const pullTab = createPopUpPullTabHandle(mats, opts.labelZh || '拉 · 折梯', { dir: -dir });
  pullTab.position.set(-dir * 0.45, 0.02, 0);
  root.add(pullTab);
  addFoldCreaseBase(root, mats, runLen * 0.72, stairW);

  // 6 individual accordion steps that sequentially pop up
  const stepPivots = [];
  const stepLen = runLen / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const u = (i + 1) / stepCount;
    const h = u * topH;
    const pivot = new THREE.Group();
    pivot.position.set(dir * (i + 0.5) * stepLen, 0, 0);

    const riser = new THREE.Mesh(P.box, treadMat);
    riser.scale.set(stepLen * 1.04, h, stairW);
    riser.position.y = h * 0.5;
    riser.castShadow = true;
    riser.receiveShadow = true;

    const topTrim = new THREE.Mesh(P.box, rimMat);
    topTrim.scale.set(stepLen * 1.08, 0.055, stairW + 0.08);
    topTrim.position.y = h + 0.02;
    topTrim.receiveShadow = true;

    // Tiny crimson handrail posts on outer Z edges
    [-stairW * 0.46, stairW * 0.46].forEach((rz) => {
      const post = new THREE.Mesh(P.box, mats.kraftDark);
      post.scale.set(0.06, 0.34, 0.06);
      post.position.set(0, h + 0.18, rz);
      pivot.add(post);
    });

    pivot.add(riser, topTrim);
    bakeStaticObject(pivot, { force: true });
    root.add(pivot);
    stepPivots.push({ pivot, h, delay: i * 0.11 });
  }

  // Elevated Summit Overlook Deck at the top of the stairs
  const deckCenterX = dir * (runLen + deckW * 0.5);
  const deckPivot = new THREE.Group();
  deckPivot.position.set(deckCenterX, 0, 0);
  const deckBody = new THREE.Mesh(P.box, treadMat);
  deckBody.scale.set(deckW, topH, deckD);
  deckBody.position.y = topH * 0.5;
  deckBody.castShadow = true;
  deckBody.receiveShadow = true;
  const deckTop = new THREE.Mesh(P.box, rimMat);
  deckTop.scale.set(deckW + 0.12, 0.065, deckD + 0.12);
  deckTop.position.y = topH + 0.03;
  deckTop.receiveShadow = true;
  deckPivot.add(deckBody, deckTop);
  bakeStaticObject(deckPivot, { force: true });
  root.add(deckPivot);

  let activated = !!opts.initialActive;
  let unfold = activated ? 1 : 0;
  let deckScaleY = 0.04;

  const setUnfoldVisual = (t) => {
    stepPivots.forEach((sp) => {
      const local = THREE.MathUtils.clamp((t - sp.delay) / 0.42, 0, 1);
      const eased = 1 - Math.pow(1 - local, 3);
      sp.pivot.scale.set(1, Math.max(0.04, eased), 1);
    });
    const deckLocal = THREE.MathUtils.clamp((t - 0.55) / 0.45, 0, 1);
    const deckEased = 1 - Math.pow(1 - deckLocal, 3);
    deckScaleY = Math.max(0.04, deckEased);
    deckPivot.scale.set(1, deckScaleY, 1);
    pullTab.userData.setPulled(activated);
  };
  setUnfoldVisual(unfold);

  root.userData.getDeckTopY = () => deckScaleY * (topH + 0.06);
  root.userData.isActivated = () => activated;
  root.userData.activate = () => {
    if (activated) return false;
    activated = true;
    pullTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    const target = activated ? 1 : 0;
    if (Math.abs(unfold - target) > 0.001) {
      unfold += (target - unfold) * Math.min(1, dt * 3.8);
      setUnfoldVisual(unfold);
    }
    pullTab.userData.update(dt, time);
  };
  // World-space walkable ramp & summit surface sampler (relative to originX, originY, originZ)
  root.userData.sampleSurfaceLocal = (lx, lz) => {
    if (unfold < 0.72) return null;
    const along = lx * dir;
    if (along >= -0.45 && along <= runLen + 0.25 && Math.abs(lz) <= stairW * 0.68) {
      const u = THREE.MathUtils.clamp(along / runLen, 0, 1);
      return u * topH + 0.055;
    }
    if (along >= runLen - 0.15 && along <= runLen + deckW + 0.28 && Math.abs(lz) <= deckD * 0.62) {
      return topH + 0.065;
    }
    return null;
  };
  root.userData.summitOffset = new THREE.Vector3(deckCenterX, topH + 0.07, 0);
  root.userData.handleOffset = new THREE.Vector3(-dir * 0.45, 0.35, 0);

  return root;
}

// ============================================================================
// 2. VOLVELLE ROTARY DISC TURNTABLE (Chapter II Windmill Plains Spatial Puzzle!)
//    Spin 90 deg per interaction until gold compass arrows lock at step === 2!
// ============================================================================
export function createVolvelleTurntableMechanism(mats, opts = {}) {
  const P = getMechProtos();
  const radius = 2.35;
  const root = new THREE.Group();

  addContactShadow(root, mats, radius * 1.08, radius * 1.08, 0.014, 0.44);

  // Outer brass-rimmed housing ring fixed in the meadow
  const housing = new THREE.Mesh(P.cyl24, mats.ivoryCard);
  housing.scale.set(radius + 0.22, 0.06, radius + 0.22);
  housing.position.y = 0.03;
  housing.receiveShadow = true;
  root.add(housing);

  // Target alignment notch (fixed crimson chevron pointing +Z toward windmill/windway)
  const targetNotch = new THREE.Mesh(P.cone, mats.crimsonTab);
  targetNotch.rotation.x = Math.PI / 2;
  targetNotch.scale.set(0.75, 0.85, 0.55);
  targetNotch.position.set(0, 0.14, -(radius + 0.18));
  root.add(targetNotch);

  // Rotating Volvelle Disc
  const discGroup = new THREE.Group();
  discGroup.position.y = 0.065;
  root.add(discGroup);

  const discMat = mats.makeCard(0xeadcc2, { noSeason: true });
  const disc = new THREE.Mesh(P.cyl24, discMat);
  disc.scale.set(radius, 0.065, radius);
  disc.receiveShadow = true;
  discGroup.add(disc);

  // Raised wooden causeway across the disc diameter
  const causeway = new THREE.Mesh(P.box, mats.kraftMid);
  causeway.scale.set(0.92, 0.07, radius * 1.92);
  causeway.position.y = 0.055;
  causeway.castShadow = true;
  causeway.receiveShadow = true;
  discGroup.add(causeway);

  // Painted crimson-gold directional arrow mounted on the disc (points -Z when step===2)
  const arrowMat = mats.makeCard(0xd95348, { noSeason: true });
  const arrowTip = new THREE.Mesh(P.cone, arrowMat);
  arrowTip.rotation.x = -Math.PI / 2;
  arrowTip.scale.set(1.05, 1.35, 0.55);
  arrowTip.position.set(0, 0.14, radius * 0.72);
  discGroup.add(arrowTip);

  // Center brass volvelle pin & wind-vane totem
  const pin = new THREE.Mesh(P.cyl8, mats.goldFoil);
  pin.scale.set(0.24, 0.42, 0.24);
  pin.position.y = 0.22;
  pin.castShadow = true;
  discGroup.add(pin);

  const beacon = new THREE.Mesh(P.oct, mats.goldFoil);
  beacon.position.y = 0.92;
  discGroup.add(beacon);

  const volTab = createPopUpPullTabHandle(mats, '转 · 风盘', { dir: 1 });
  volTab.position.set(radius + 0.15, 0.02, 0.65);
  root.add(volTab);

  let solved = !!opts.initialActive;
  let step = solved ? 2 : 0; // Target alignment is step === 2 (180 deg)
  let currentAngle = step * (Math.PI * 0.5);
  discGroup.rotation.y = currentAngle;
  volTab.userData.setPulled(solved);
  if (solved) {
    arrowMat.color.setHex(0xeac164);
    beacon.visible = false;
  }

  root.userData.isActivated = () => solved;
  root.userData.activate = () => {
    if (solved) return false;
    step = (step + 1) % 4;
    if (step === 2) {
      solved = true;
      arrowMat.color.setHex(0xeac164);
      beacon.visible = false;
      volTab.userData.setPulled(true);
      return 'solved';
    }
    return 'rotated';
  };
  root.userData.getStep = () => step;
  root.userData.update = (dt, time) => {
    const targetAngle = step * (Math.PI * 0.5);
    let diff = targetAngle - currentAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    currentAngle += diff * Math.min(1, dt * 6.5);
    discGroup.rotation.y = currentAngle;
    if (!solved) {
      beacon.position.y = 0.92 + Math.sin(time * 3.4) * 0.10;
      beacon.rotation.y = time * 2.0;
    }
    volTab.userData.update(dt, time);
  };
  root.userData.handleOffset = new THREE.Vector3(0, 0.55, 0);
  return root;
}

// ============================================================================
// 3. FLIP-PAGE GLACIER BRIDGE (Chapter IV Snowpeak Glacier Hinged Leaf!)
// ============================================================================
export function createFlipPageGlacierBridge(mats, opts = {}) {
  const P = getMechProtos();
  const span = opts.span ?? 4.6;
  const width = opts.width ?? 1.65;
  const root = new THREE.Group();

  // Hinged at left bank (x = -span/2); flips down 90 deg across +X!
  const hingePivot = new THREE.Group();
  hingePivot.position.set(-span * 0.5, 0.06, 0);
  root.add(hingePivot);

  const iceDeckMat = mats.makeCard(0xdceef7, { noSeason: true });
  const leaf = new THREE.Mesh(P.box, iceDeckMat);
  leaf.scale.set(span, 0.12, width);
  leaf.position.set(span * 0.5, 0.06, 0);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  hingePivot.add(leaf);

  const trim = new THREE.Mesh(P.box, mats.ivoryCard);
  trim.scale.set(span + 0.10, 0.04, width + 0.12);
  trim.position.set(span * 0.5, 0.12, 0);
  hingePivot.add(trim);

  // Twin brass hinge barrels & crystalline side arches on the flipping leaf
  [-width * 0.44, width * 0.44].forEach((rz) => {
    const barrel = new THREE.Mesh(P.cyl8, mats.goldFoil);
    barrel.scale.set(0.11, 0.34, 0.11);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.08, rz);
    hingePivot.add(barrel);

    const rail = new THREE.Mesh(P.box, mats.goldFoil);
    rail.scale.set(span * 0.86, 0.07, 0.06);
    rail.position.set(span * 0.5, 0.36, rz);
    hingePivot.add(rail);
  });

  const flipTab = createPopUpPullTabHandle(mats, '拉 · 翻桥', { dir: -1 });
  flipTab.position.set(-span * 0.5 - 0.35, 0.02, 0.85);
  root.add(flipTab);

  let activated = !!opts.initialActive;
  let flip = activated ? 1 : 0;
  hingePivot.rotation.z = (1 - flip) * (Math.PI * 0.47);
  flipTab.userData.setPulled(activated);

  root.userData.isActivated = () => activated;
  root.userData.activate = () => {
    if (activated) return false;
    activated = true;
    flipTab.userData.setPulled(true);
    return true;
  };
  root.userData.update = (dt, time) => {
    const target = activated ? 1 : 0;
    if (Math.abs(flip - target) > 0.001) {
      flip += (target - flip) * Math.min(1, dt * 4.2);
      const eased = 1 - Math.pow(1 - flip, 3);
      hingePivot.rotation.z = (1 - eased) * (Math.PI * 0.47);
    }
    flipTab.userData.update(dt, time);
  };
  root.userData.sampleSurfaceLocal = (lx, lz) => {
    if (flip < 0.75) return null;
    if (Math.abs(lx) <= span * 0.52 && Math.abs(lz) <= width * 0.55) {
      return 0.14;
    }
    return null;
  };
  root.userData.handleOffset = new THREE.Vector3(-span * 0.5 - 0.55, 0.45, 0);
  return root;
}

// ============================================================================
// 4. WONDER RESTORATION PLINTH (Spend Origami Stars to Unfold & Re-Ink Wonders!)
// ============================================================================
export function createRestorationPlinth(mats, cost = 3, initialRestored = false) {
  const P = getMechProtos();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE * 1.15);

  addContactShadow(root, mats, 0.95, 0.95, 0.015, 0.48);

  const base = new THREE.Mesh(P.cyl8, mats.ivoryCard);
  base.scale.set(0.76, 0.22, 0.76);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const sealPlateMat = mats.makeCard(initialRestored ? 0x60b386 : 0xc83e32, { noSeason: true });
  const sealPlate = new THREE.Mesh(P.cyl8, sealPlateMat);
  sealPlate.scale.set(0.58, 0.08, 0.58);
  sealPlate.position.y = 0.25;
  root.add(sealPlate);

  const haloMat = new THREE.MeshBasicMaterial({
    color: initialRestored ? 0x60b386 : 0xeac164,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const floorRing = new THREE.Mesh(P.plinthRing, haloMat);
  floorRing.position.y = 0.025;
  root.add(floorRing);

  const starGem = new THREE.Mesh(P.oct, mats.goldFoil);
  starGem.scale.set(1.15, 1.55, 1.15);
  starGem.position.y = 0.95;
  starGem.castShadow = true;
  root.add(starGem);

  // Cost pip dots orbiting the plinth rim
  const pips = [];
  for (let i = 0; i < cost; i++) {
    const a = (i / cost) * Math.PI * 2;
    const pip = new THREE.Mesh(P.oct, mats.goldFoil);
    pip.scale.setScalar(0.32);
    pip.position.set(Math.cos(a) * 0.66, 0.34, Math.sin(a) * 0.66);
    root.add(pip);
    pips.push(pip);
  }

  let restored = initialRestored;
  const applyVisual = () => {
    sealPlateMat.color.setHex(restored ? 0x5fb086 : 0xc83e32);
    haloMat.color.setHex(restored ? 0x5fb086 : 0xeac164);
    pips.forEach((p) => { p.visible = !restored; });
    starGem.scale.setScalar(restored ? 0.65 : 1.18);
  };
  applyVisual();

  root.userData.setRestored = (val) => {
    restored = !!val;
    applyVisual();
  };
  root.userData.update = (time) => {
    starGem.rotation.y = time * (restored ? 0.9 : 2.3);
    starGem.position.y = (restored ? 0.62 : 0.98) + Math.sin(time * 3.0) * 0.10;
    const pulse = restored ? 1.0 : 1.0 + Math.sin(time * 3.2) * 0.06;
    floorRing.scale.set(pulse, 1, pulse);
  };
  return root;
}

// ============================================================================
// 5. ELEVATED ORIGAMI STAR CHEST (Hidden Reward on Unfolded Cliff Overlooks!)
// ============================================================================
export function createOrigamiChest(mats, initialOpened = false) {
  const P = getMechProtos();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE * 1.12);

  addContactShadow(root, mats, 0.65, 0.55, 0.012, 0.42);

  const box = new THREE.Mesh(P.box, mats.kraftMid);
  box.scale.set(0.92, 0.54, 0.64);
  box.position.y = 0.27;
  box.castShadow = true;
  root.add(box);

  const clasp = new THREE.Mesh(P.box, mats.goldFoil);
  clasp.scale.set(0.18, 0.22, 0.68);
  clasp.position.y = 0.36;
  root.add(clasp);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.54, -0.32);
  const lid = new THREE.Mesh(P.box, mats.crimsonTab);
  lid.scale.set(0.96, 0.16, 0.68);
  lid.position.set(0, 0.08, 0.32);
  lid.castShadow = true;
  lidPivot.add(lid);
  root.add(lidPivot);

  const star = new THREE.Mesh(P.oct, mats.goldFoil);
  star.position.y = 0.92;
  star.visible = !initialOpened;
  root.add(star);

  let opened = initialOpened;
  let openBlend = opened ? 1 : 0;
  lidPivot.rotation.x = -openBlend * 1.85;

  root.userData.isOpened = () => opened;
  root.userData.open = () => {
    if (opened) return false;
    opened = true;
    star.visible = false;
    return true;
  };
  root.userData.update = (dt, time) => {
    const target = opened ? 1 : 0;
    openBlend += (target - openBlend) * Math.min(1, dt * 6.0);
    lidPivot.rotation.x = -openBlend * 1.85;
    if (!opened) {
      star.position.y = 0.96 + Math.sin(time * 3.6) * 0.12;
      star.rotation.y = time * 2.4;
    }
  };
  return root;
}

// ============================================================================
// 6. 3D MOVEMENT RING-RUN COURSES (Boat Slalom / Aerial Glider / Glacier Skate)
// ============================================================================
export function createRingCourse(mats, opts) {
  const P = getMechProtos();
  const points = opts.points || [];
  const mode = opts.mode || 'glide'; // 'boat' | 'glide' | 'skate'
  const root = new THREE.Group();

  const rings = points.map((pt, idx) => {
    const g = new THREE.Group();
    g.position.set(pt.x, pt.y, pt.z);
    if (pt.rotY) g.rotation.y = pt.rotY;

    const ringMat = mats.makeCard(idx === 0 ? 0xeac164 : 0xd95348, { noSeason: true });
    const outerMesh = new THREE.Mesh(P.torusRing, ringMat);
    const innerMesh = new THREE.Mesh(P.torusInner, mats.ivoryCard);
    g.add(outerMesh, innerMesh);

    if (mode === 'boat' || mode === 'skate') {
      // Twin floating / ice-anchored pillars framing the gate
      [-1.12, 1.12].forEach((px) => {
        const pillar = new THREE.Mesh(P.box, mats.ivoryCard);
        pillar.scale.set(0.12, 1.25, 0.12);
        pillar.position.set(px, -0.55, 0);
        g.add(pillar);
      });
    }

    root.add(g);
    return {
      group: g,
      mat: ringMat,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      passed: false
    };
  });

  let nextIdx = 0;
  let completed = !!opts.initialCompleted;
  if (completed) {
    rings.forEach((r) => {
      r.passed = true;
      r.mat.color.setHex(0x62b88a);
    });
    nextIdx = rings.length;
  }

  const refreshColors = () => {
    rings.forEach((r, i) => {
      if (r.passed) r.mat.color.setHex(0x62b88a);
      else if (i === nextIdx) r.mat.color.setHex(0xf2c64d);
      else r.mat.color.setHex(0xd95348);
    });
  };
  refreshColors();

  root.userData.update = (time, playerPos) => {
    let hitEvent = null;
    rings.forEach((r, i) => {
      const isNext = !completed && i === nextIdx;
      const bob = Math.sin(time * 2.8 + i * 1.1) * (mode === 'glide' ? 0.14 : 0.04);
      r.group.position.y = r.y + bob;
      const sc = isNext ? 1.12 + Math.sin(time * 5.0) * 0.05 : (r.passed ? 0.84 : 0.96);
      r.group.scale.setScalar(sc);
    });

    if (!completed && nextIdx < rings.length && playerPos) {
      const r = rings[nextIdx];
      const dx = playerPos.x - r.x;
      const dz = playerPos.z - r.z;
      const dy = (playerPos.y + 0.55) - r.y;
      const hitRad = mode === 'glide' ? 2.45 : 1.95;
      const yTol = mode === 'glide' ? 2.35 : 1.55;
      if (dx * dx + dz * dz < hitRad * hitRad && Math.abs(dy) < yTol) {
        r.passed = true;
        nextIdx++;
        if (nextIdx >= rings.length) {
          completed = true;
          hitEvent = { kind: 'complete', idx: nextIdx, total: rings.length };
        } else {
          hitEvent = { kind: 'gate', idx: nextIdx, total: rings.length };
        }
        refreshColors();
      }
    }
    return hitEvent;
  };

  root.userData.reset = () => {
    if (completed) return;
    nextIdx = 0;
    rings.forEach((r) => { r.passed = false; });
    refreshColors();
  };

  return root;
}
