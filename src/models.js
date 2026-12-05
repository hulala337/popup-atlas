import * as THREE from 'three';
import { getPrintedFoliageTexture, getMountainPrintTexture } from './paperPrint.js';

export const MINI_SCALE = 0.54; // Global miniature scale factor for delicate, jewel-like papercraft!

// Mark shared prototype geometries so chunk disposal never frees them
let _pooledGeoCount = 0;
export function poolGeo(geo) {
  if (geo && !geo.userData.pooled) {
    geo.userData.pooled = true;
    _pooledGeoCount++;
  }
  return geo;
}
export function getPooledGeometryCount() {
  return _pooledGeoCount;
}

export const SHADOW_GEO = (() => {
  const g = new THREE.PlaneGeometry(2, 2);
  g.rotateX(-Math.PI / 2);
  return poolGeo(g);
})();
const SHADOW_MAT_CACHE = new WeakMap();
const MTN_MAT_CACHE = new WeakMap();

function getCachedCardMat(mats, hex, bumpScale = 0.016) {
  let bucket = MTN_MAT_CACHE.get(mats);
  if (!bucket) {
    bucket = new Map();
    MTN_MAT_CACHE.set(mats, bucket);
  }
  const key = `${hex}:${bumpScale}`;
  if (!bucket.has(key)) {
    bucket.set(key, mats.makeCard(hex, { bumpScale }));
  }
  return bucket.get(key);
}

function getPrintedCardMat(mats, key, tex, tintHex = 0xffffff, rx = 1, ry = 1) {
  let bucket = MTN_MAT_CACHE.get(mats);
  if (!bucket) {
    bucket = new Map();
    MTN_MAT_CACHE.set(mats, bucket);
  }
  const fullKey = `print:${key}:${tintHex}`;
  if (!bucket.has(fullKey)) {
    const tClone = tex.clone();
    tClone.repeat.set(rx, ry);
    tClone.needsUpdate = true;
    const m = mats.makeCard(tintHex, { roughness: 0.96, metalness: 0.0, bumpScale: 0.012 });
    m.map = tClone;
    m.needsUpdate = true;
    bucket.set(fullKey, m);
  }
  return bucket.get(fullKey);
}

// Helper: Extruded die-cut cardstock with crisp white paper-core cut edges
export function makeDieCutMesh(shape, depth, faceMat, rimMat, bevel = 0.012) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 14
  });
  const mesh = new THREE.Mesh(geo, [faceMat, rimMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function getContactShadowMaterial(mats, opacity = 0.45) {
  let bucket = SHADOW_MAT_CACHE.get(mats);
  if (!bucket) {
    bucket = new Map();
    SHADOW_MAT_CACHE.set(mats, bucket);
  }
  const qOpacity = Math.round(opacity * 20) / 20;
  let mat = bucket.get(qOpacity);
  if (!mat) {
    mat = mats.contactShadow.clone();
    mat.opacity = qOpacity;
    bucket.set(qOpacity, mat);
  }
  return mat;
}

export function addContactShadow(parent, mats, rx = 1.2, rz = 1.2, y = 0.012, opacity = 0.45) {
  const m = new THREE.Mesh(SHADOW_GEO, getContactShadowMaterial(mats, opacity));
  m.scale.set(rx, 1, rz);
  m.position.y = y;
  m.userData.isContactShadow = true;
  parent.add(m);
  return m;
}

// ============================================================================
// 1. MINIATURE PAPERCRAFT TRAVELER + DAINTY LANTERN + GLIDER + PAPER BOAT
// ============================================================================
export function createPapercraftTraveler(maps, mats) {
  const outer = new THREE.Group();
  const root = new THREE.Group();
  // Slightly larger heroic miniature presence (1.28x) so traveler reads immediately across the folio!
  root.scale.setScalar(MINI_SCALE * 1.28);
  outer.add(root);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const groundShadow = addContactShadow(root, mats, 0.98, 0.98, 0.02, 0.65);

  // Crisp Halo-Free Cartographic Compass Foot-Ring (printed vermilion & brass ink locator on the page!)
  const locatorGroup = new THREE.Group();
  locatorGroup.position.y = 0.028;
  const outerLocGeo = new THREE.RingGeometry(0.60, 0.71, 28);
  outerLocGeo.rotateX(-Math.PI / 2);
  const outerLocMat = new THREE.MeshBasicMaterial({
    color: 0xc83e32,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const outerLocRing = new THREE.Mesh(outerLocGeo, outerLocMat);

  const innerLocGeo = new THREE.RingGeometry(0.43, 0.48, 24);
  innerLocGeo.rotateX(-Math.PI / 2);
  const innerLocMat = new THREE.MeshBasicMaterial({
    color: 0x2c3e4f,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const innerLocRing = new THREE.Mesh(innerLocGeo, innerLocMat);

  // Forward heading pointer chevron at +Z
  const pointerGeo = new THREE.CircleGeometry(0.15, 3);
  pointerGeo.rotateZ(Math.PI / 2);
  pointerGeo.rotateX(-Math.PI / 2);
  const pointerMesh = new THREE.Mesh(pointerGeo, outerLocMat);
  pointerMesh.position.set(0, 0.002, 0.80);

  locatorGroup.add(outerLocRing, innerLocRing, pointerMesh);
  root.add(locatorGroup);

  // Articulated Dark Espresso Boots + Winter Origami Skate Blades
  const bootMat = mats.makeCard(0x382821, { bumpScale: 0.018, noSeason: true });
  const legGeo = new THREE.BoxGeometry(0.18, 0.46, 0.23);
  const skateBladeGeo = new THREE.BoxGeometry(0.035, 0.055, 0.44);
  const skateBladeMat = mats.makeCard(0xeaf6ff, { noSeason: true });
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.13, 0.23, 0);
  leftLeg.castShadow = true;
  const leftBlade = new THREE.Mesh(skateBladeGeo, skateBladeMat);
  leftBlade.position.set(0, -0.24, 0.03);
  leftBlade.visible = false;
  leftLeg.add(leftBlade);

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.13, 0.23, 0);
  rightLeg.castShadow = true;
  const rightBlade = new THREE.Mesh(skateBladeGeo, skateBladeMat);
  rightBlade.position.set(0, -0.24, 0.03);
  rightBlade.visible = false;
  rightLeg.add(rightBlade);
  bodyPivot.add(leftLeg, rightLeg);

  // High-Contrast Jewel-Tone Cinnabar & Deep Indigo Origami Traveler Coat (dyeable via Wardrobe!)
  const coatGroup = new THREE.Group();
  coatGroup.position.y = 0.42;

  const coatMat = mats.makeCard(0xc83e32, { doubleSide: true, bumpScale: 0.018, noSeason: true });
  const capeFaceMat = mats.makeCard(0x2c4257, { bumpScale: 0.016, noSeason: true });
  const scarfMat = mats.makeCard(0xe04838, { doubleSide: true, bumpScale: 0.014, noSeason: true });

  const mainCoatGeo = new THREE.ConeGeometry(0.54, 1.08, 6, 1, true);
  const mainCoat = new THREE.Mesh(mainCoatGeo, coatMat);
  mainCoat.position.y = 0.52;
  mainCoat.castShadow = true;
  mainCoat.receiveShadow = true;
  coatGroup.add(mainCoat);

  const hem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.545, 0.56, 0.07, 6, 1, true),
    mats.goldFoil
  );
  hem.position.y = 0.02;
  coatGroup.add(hem);

  // Deep Contrasting Shoulder Capelet (reads crisply from 38° top-down camera!)
  const cape = new THREE.Mesh(
    new THREE.ConeGeometry(0.47, 0.44, 6),
    [capeFaceMat, mats.goldFoil]
  );
  cape.position.y = 0.88;
  cape.castShadow = true;
  coatGroup.add(cape);

  // Animated Twin-Tail Fluttering Origami Scarf (catches the eye immediately in motion!)
  const scarfPivot = new THREE.Group();
  scarfPivot.position.set(0, 1.02, -0.16);
  const scarfTailGeo = new THREE.BoxGeometry(0.13, 0.03, 0.68);
  scarfTailGeo.translate(0, 0, -0.34);
  const scarfLeft = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfLeft.position.set(-0.10, 0, 0);
  scarfLeft.rotation.set(-0.28, -0.16, 0);
  scarfLeft.castShadow = true;
  const scarfRight = new THREE.Mesh(scarfTailGeo, scarfMat);
  scarfRight.scale.set(0.88, 1, 0.82);
  scarfRight.position.set(0.11, -0.02, 0);
  scarfRight.rotation.set(-0.34, 0.18, 0);
  scarfRight.castShadow = true;
  scarfPivot.add(scarfLeft, scarfRight);
  coatGroup.add(scarfPivot);

  // Miniature Folded Rucksack + Rich Leather-Walnut Map Scroll
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.64, -0.32);
  const packBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.44, 0.22),
    mats.makeCard(0x6e4932, { noSeason: true })
  );
  packBox.castShadow = true;
  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.24), mats.goldFoil);
  packFlap.position.y = 0.16;
  const mapRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.52, 10),
    scarfMat
  );
  mapRoll.rotation.z = Math.PI / 2;
  mapRoll.position.set(0, 0.28, 0);
  packGroup.add(packBox, packFlap, mapRoll);
  coatGroup.add(packGroup);

  bodyPivot.add(coatGroup);

  // Origami Head + Classical Chinese Bamboo Conical Hat (江湖斗笠) + Jade Finial & Crimson Silk Tassel!
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.54;
  const headMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.23, 1), mats.ivoryCard);
  headMesh.scale.set(0.95, 1.05, 0.95);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const bambooHatMat = mats.makeCard(0xc9a56b, { bumpScale: 0.022, noSeason: true });
  const bambooRimMat = mats.makeCard(0x523b26, { bumpScale: 0.018, noSeason: true });
  const jadeKnotMat = mats.makeCard(0x3a7a6c, { bumpScale: 0.012, noSeason: true });
  const douli = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.25, 8), bambooHatMat);
  douli.position.set(0, 0.20, -0.02);
  douli.rotation.x = -0.08;
  douli.castShadow = true;
  const douliRim = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.025, 6, 16), bambooRimMat);
  douliRim.rotation.x = Math.PI / 2 - 0.08;
  douliRim.position.set(0, 0.08, -0.01);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.06, 8), scarfMat);
  hatBand.position.set(0, 0.22, -0.02);
  const jadeTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), jadeKnotMat);
  jadeTop.position.set(0, 0.34, -0.03);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 5), scarfMat);
  tassel.position.set(0.22, 0.14, -0.22);
  tassel.rotation.set(0.45, 0, -0.32);
  headGroup.add(douli, douliRim, hatBand, jadeTop, tassel);
  bodyPivot.add(headGroup);

  // Right Arm + Slender Bamboo Staff + Classical Hexagonal Palace Lantern (六角红纱宫灯)
  const armGroup = new THREE.Group();
  armGroup.position.set(0.31, 1.24, 0.08);

  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.40, 0.15), capeFaceMat);
  sleeve.position.set(0.04, -0.14, 0.14);
  sleeve.rotation.x = -0.85;
  sleeve.castShadow = true;
  armGroup.add(sleeve);

  const poleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, -0.24, 0.18),
    new THREE.Vector3(0.07, -0.04, 0.52),
    new THREE.Vector3(0.07, 0.07, 0.78),
    new THREE.Vector3(0.07, -0.04, 0.90)
  ]);
  const poleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(poleCurve, 12, 0.02, 6, false),
    mats.kraftDark
  );
  poleMesh.castShadow = true;
  armGroup.add(poleMesh);

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0.07, -0.04, 0.90);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.09, 6), mats.crimsonTab);
  lanternCap.position.y = -0.07;
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.045, 6), mats.crimsonTab);
  lanternBase.position.y = -0.32;
  const lanternTassel = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 5), mats.crimsonTab);
  lanternTassel.position.y = -0.40;
  lanternTassel.rotation.x = Math.PI;
  const lanternCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.088, 0.21, 6),
    mats.glowingVellum
  );
  lanternCore.position.y = -0.20;

  for (let r = 0; r < 6; r++) {
    const a = (r * Math.PI) / 3;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.22, 0.016), mats.crimsonTab);
    rib.position.set(Math.cos(a) * 0.098, -0.20, Math.sin(a) * 0.098);
    lanternPivot.add(rib);
  }

  // Subtle short-range warm palace lantern light
  const lanternLight = new THREE.PointLight(0xffb85c, 0.70, 5.5, 1.6);
  lanternLight.position.set(0, -0.20, 0.04);

  lanternPivot.add(lanternCap, lanternBase, lanternTassel, lanternCore, lanternLight);
  armGroup.add(lanternPivot);
  bodyPivot.add(armGroup);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.40, 0.15), capeFaceMat);
  leftArm.position.set(-0.32, 1.12, 0);
  leftArm.castShadow = true;
  bodyPivot.add(leftArm);

  // Classical Chinese Swallow-Kite Glider Wings (燕尾竹骨纸鸢滑翔翼)
  const gliderGroup = new THREE.Group();
  gliderGroup.position.set(0, 1.36, -0.20);
  gliderGroup.scale.setScalar(0.001);
  gliderGroup.visible = false;

  const wingFaceMat = mats.makeCard(0xfdf5e2, { bumpScale: 0.012, noSeason: true });
  const wingTrimMat = mats.crimsonTab.clone();

  const buildPleatedWing = (side) => {
    const wg = new THREE.Group();
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.10);
    wingShape.quadraticCurveTo(side * 1.15, 0.52, side * 2.32, 0.34);
    wingShape.lineTo(side * 1.92, -0.24);
    wingShape.quadraticCurveTo(side * 1.15, -0.52, side * 0.68, -0.78);
    wingShape.lineTo(side * 0.26, -0.34);
    wingShape.lineTo(0, -0.26);
    wingShape.closePath();

    const wMesh = makeDieCutMesh(wingShape, 0.025, wingFaceMat, wingTrimMat, 0.008);
    wMesh.rotation.x = -Math.PI * 0.36;
    wg.add(wMesh);

    const spar = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.032, 0.038), mats.goldFoil);
    spar.position.set(side * 1.05, 0.12, -0.06);
    spar.rotation.z = side * 0.15;
    wg.add(spar);
    return wg;
  };
  const leftWing = buildPleatedWing(-1);
  const rightWing = buildPleatedWing(1);
  gliderGroup.add(leftWing, rightWing);
  bodyPivot.add(gliderGroup);

  // Jiangnan Canopied Origami Boat (江南乌篷画舫轻舟)
  const boatGroup = new THREE.Group();
  boatGroup.scale.setScalar(0.001);
  boatGroup.visible = false;

  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.58);
  hullShape.lineTo(0.62, 0.42);
  hullShape.lineTo(0.58, -0.62);
  hullShape.lineTo(0, -1.48);
  hullShape.lineTo(-0.58, -0.62);
  hullShape.lineTo(-0.62, 0.42);
  hullShape.closePath();

  const hullMesh = makeDieCutMesh(hullShape, 0.24, mats.parchmentWarm, mats.kraftDark, 0.015);
  hullMesh.rotation.x = Math.PI / 2;
  hullMesh.position.y = 0.28;
  boatGroup.add(hullMesh);

  // Curved Jiangnan Wupeng Canopy (乌篷拱棚) behind the standing traveler
  const canopyArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.50, 0.82, 10, 1, true, 0, Math.PI),
    mats.roofSlate
  );
  canopyArch.rotation.z = Math.PI / 2;
  canopyArch.rotation.y = Math.PI / 2;
  canopyArch.position.set(0, 0.44, -0.58);
  canopyArch.castShadow = true;
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.84), mats.crimsonTab);
  canopyTrim.position.set(0, 0.30, -0.58);
  const bowLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 6), mats.glowingVellum);
  bowLantern.position.set(0, 0.46, 1.24);
  boatGroup.add(canopyArch, canopyTrim, bowLantern);

  const wakeGeo = new THREE.RingGeometry(0.72, 0.86, 24);
  wakeGeo.rotateX(-Math.PI / 2);
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide
  });
  const wakeRing = new THREE.Mesh(wakeGeo, wakeMat);
  wakeRing.position.y = 0.05;
  boatGroup.add(wakeRing);

  root.add(boatGroup);

  let walkCycle = 0;
  let gliderBlend = 0;
  let boatBlend = 0;

  function setOutfit(spec) {
    if (!spec) return;
    if (spec.coatHex != null) {
      coatMat.color.setHex(spec.coatHex);
      outerLocMat.color.setHex(spec.coatHex);
    }
    if (spec.capeHex != null) capeFaceMat.color.setHex(spec.capeHex);
    if (spec.scarfHex != null) scarfMat.color.setHex(spec.scarfHex);
    if (spec.wingHex != null) wingFaceMat.color.setHex(spec.wingHex);
    if (spec.trimHex != null) wingTrimMat.color.setHex(spec.trimHex);
    if (spec.lanternHex != null) lanternLight.color.setHex(spec.lanternHex);
  }

  function update(dt, time, speed, mode, lanternBasePower = 0.65, groundOffset = 0) {
    const moving = speed > 0.1;
    if (moving && (mode === 'walk' || mode === 'skate')) {
      walkCycle += dt * (mode === 'skate' ? 4.2 + speed * 0.9 : 6.2 + speed * 1.35);
    }

    const isSkate = mode === 'skate';
    leftBlade.visible = isSkate;
    rightBlade.visible = isSkate;

    // Keep compass locator visible on the ground even while gliding (projects straight down for pinpoint landings!)
    locatorGroup.visible = true;
    const invScale = 1 / (MINI_SCALE * 1.28);
    locatorGroup.position.y = mode === 'glide'
      ? Math.min(0.028, groundOffset * invScale + 0.04)
      : 0.028;
    const locScale = mode === 'boat' ? 1.16 : mode === 'glide' ? 1.12 : 1.0 + Math.sin(time * 3.0) * 0.03;
    locatorGroup.scale.set(locScale, 1, locScale);

    // Dynamic twin-tail scarf flutter
    const flutterAmp = 0.12 + Math.min(1, speed / 5.0) * 0.34;
    const flutterFreq = 5.5 + speed * 1.6;
    scarfLeft.rotation.x = -0.22 + Math.sin(time * flutterFreq) * flutterAmp;
    scarfLeft.rotation.y = -0.16 + Math.cos(time * flutterFreq * 0.8) * 0.14;
    scarfRight.rotation.x = -0.28 + Math.sin(time * flutterFreq + 1.4) * flutterAmp;
    scarfRight.rotation.y = 0.18 + Math.sin(time * flutterFreq * 0.7) * 0.14;

    const targetGlide = mode === 'glide' ? 1 : 0;
    const targetBoat = mode === 'boat' ? 1 : 0;
    gliderBlend += (targetGlide - gliderBlend) * Math.min(1, dt * 8.5);
    boatBlend += (targetBoat - boatBlend) * Math.min(1, dt * 8.5);

    gliderGroup.visible = gliderBlend > 0.02;
    gliderGroup.scale.setScalar(Math.max(0.001, gliderBlend));
    if (gliderGroup.visible) {
      const wingBank = Math.sin(time * 3.8) * 0.08;
      leftWing.rotation.z = wingBank;
      rightWing.rotation.z = -wingBank;
    }

    boatGroup.visible = boatBlend > 0.02;
    boatGroup.scale.setScalar(Math.max(0.001, boatBlend));
    if (boatGroup.visible) {
      boatGroup.rotation.z = Math.sin(time * 2.6) * 0.045;
      boatGroup.rotation.x = Math.cos(time * 2.1) * 0.035;
      const pulse = 1 + Math.sin(time * 3.5) * 0.10;
      wakeRing.scale.set(pulse, pulse, 1);
      wakeMat.opacity = 0.30 + Math.sin(time * 3.5) * 0.10;
    }

    groundShadow.visible = mode !== 'glide';

    if (mode === 'walk') {
      const stride = moving ? Math.sin(walkCycle) * 0.46 : 0;
      leftLeg.rotation.x = stride;
      rightLeg.rotation.x = -stride;
      leftArm.rotation.x = -stride * 0.65;
      bodyPivot.position.y = moving ? Math.abs(Math.cos(walkCycle)) * 0.075 : Math.sin(time * 2.0) * 0.012;
      bodyPivot.rotation.x = moving ? 0.06 : 0;
      bodyPivot.rotation.z = moving ? Math.sin(walkCycle) * 0.035 : 0;
    } else if (mode === 'skate') {
      const glideSweep = moving ? Math.sin(walkCycle * 0.65) * 0.52 : 0;
      leftLeg.rotation.x = glideSweep;
      rightLeg.rotation.x = -glideSweep;
      leftArm.rotation.x = -glideSweep * 0.55;
      bodyPivot.position.y = 0.035 + (moving ? Math.abs(Math.sin(walkCycle * 0.65)) * 0.055 : 0);
      bodyPivot.rotation.x = moving ? 0.14 : 0.03;
      bodyPivot.rotation.z = moving ? Math.cos(walkCycle * 0.65) * 0.11 : 0;
    } else if (mode === 'boat') {
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      bodyPivot.position.y = 0.20 + Math.sin(time * 2.6) * 0.025;
      bodyPivot.rotation.x = 0.02;
      bodyPivot.rotation.z = Math.sin(time * 2.6) * 0.035;
    } else if (mode === 'glide') {
      leftLeg.rotation.x = 0.34;
      rightLeg.rotation.x = 0.26;
      bodyPivot.position.y = 0.14;
      bodyPivot.rotation.x = 0.34;
      bodyPivot.rotation.z = 0;
    }

    lanternPivot.rotation.x = -bodyPivot.rotation.x * 0.6 + Math.sin(time * 4.2) * (0.05 + speed * 0.02);
    lanternPivot.rotation.z = Math.cos(time * 3.3) * (0.04 + speed * 0.02);

    const flicker = 0.96 + Math.sin(time * 9.5) * 0.04;
    lanternLight.intensity = lanternBasePower * flicker;
  }

  return { root: outer, lanternLight, setOutfit, update };
}

// ============================================================================
// 2. MINIATURE LAYERED DIE-CUT MOUNTAIN RANGE (4 Chapter Landform Styles!)
// ============================================================================
// Pooled unit-normalized mountain layer prototypes across 4 distinct chapter landforms
let MTN_PROTOS = null;
function getMountainProtos() {
  if (MTN_PROTOS) return MTN_PROTOS;
  const extrudeOpts = {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.0042,
    bevelThickness: 0.010,
    curveSegments: 12
  };

  // 1. Chapter I: Rolling Spring Valley & Tea-Hill Ridges ('terraced_hills')
  const hills = [0, 1].map((p) => {
    const sh = new THREE.Shape();
    sh.moveTo(-1, 0);
    if (p === 0) {
      sh.bezierCurveTo(-0.86, 0.24, -0.62, 0.64, -0.38, 0.66);
      sh.bezierCurveTo(-0.18, 0.68, -0.10, 0.46, 0.04, 0.50);
      sh.bezierCurveTo(0.18, 0.54, 0.22, 0.98, 0.42, 1.0);
      sh.bezierCurveTo(0.64, 1.0, 0.84, 0.26, 1, 0);
    } else {
      sh.bezierCurveTo(-0.90, 0.20, -0.68, 0.88, -0.44, 0.92);
      sh.bezierCurveTo(-0.24, 0.94, -0.12, 0.54, 0.08, 0.58);
      sh.bezierCurveTo(0.28, 0.62, 0.44, 0.78, 0.60, 0.74);
      sh.bezierCurveTo(0.78, 0.68, 0.90, 0.20, 1, 0);
    }
    sh.closePath();
    return poolGeo(new THREE.ExtrudeGeometry(sh, extrudeOpts));
  });

  // 2. Chapter II: Sweeping Pastoral Bluffs & Low Meadow Escarpments ('pastoral_bluffs')
  const bluffs = [0, 1].map((p) => {
    const sh = new THREE.Shape();
    sh.moveTo(-1, 0);
    if (p === 0) {
      sh.bezierCurveTo(-0.92, 0.36, -0.72, 0.78, -0.42, 0.82);
      sh.bezierCurveTo(-0.12, 0.86, 0.18, 0.96, 0.46, 0.92);
      sh.bezierCurveTo(0.74, 0.88, 0.88, 0.32, 1, 0);
    } else {
      sh.bezierCurveTo(-0.88, 0.22, -0.58, 0.56, -0.26, 0.60);
      sh.bezierCurveTo(0.02, 0.64, 0.16, 0.98, 0.48, 0.96);
      sh.bezierCurveTo(0.76, 0.94, 0.90, 0.40, 1, 0);
    }
    sh.closePath();
    return poolGeo(new THREE.ExtrudeGeometry(sh, extrudeOpts));
  });

  // 3. Chapter III: Vertical Jiangnan / Guilin Karst Pinnacles ('karst_peaks')
  const karsts = [0, 1].map((p) => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.94, 0);
    if (p === 0) {
      sh.bezierCurveTo(-0.88, 0.32, -0.76, 0.86, -0.58, 0.90);
      sh.bezierCurveTo(-0.42, 0.92, -0.36, 0.30, -0.22, 0.28);
      sh.bezierCurveTo(-0.08, 0.26, -0.02, 1.02, 0.16, 1.02);
      sh.bezierCurveTo(0.34, 1.02, 0.38, 0.44, 0.50, 0.46);
      sh.bezierCurveTo(0.62, 0.48, 0.68, 0.78, 0.78, 0.74);
      sh.bezierCurveTo(0.88, 0.68, 0.92, 0.18, 0.96, 0);
    } else {
      sh.bezierCurveTo(-0.86, 0.18, -0.72, 0.64, -0.56, 0.66);
      sh.bezierCurveTo(-0.42, 0.68, -0.36, 0.24, -0.24, 0.26);
      sh.bezierCurveTo(-0.10, 0.28, -0.06, 0.98, 0.14, 1.0);
      sh.bezierCurveTo(0.32, 1.0, 0.46, 0.36, 0.68, 0.24);
      sh.bezierCurveTo(0.82, 0.16, 0.90, 0.08, 0.94, 0);
    }
    sh.closePath();
    return poolGeo(new THREE.ExtrudeGeometry(sh, extrudeOpts));
  });

  // 4. Chapter IV: Faceted Crystalline Matterhorn Alpine Spires ('alpine_spires')
  const spires = [0, 1].map((p) => {
    const sh = new THREE.Shape();
    sh.moveTo(-1, 0);
    if (p === 0) {
      sh.lineTo(-0.76, 0.38);
      sh.lineTo(-0.56, 0.32);
      sh.lineTo(-0.32, 0.82);
      sh.lineTo(-0.14, 0.56);
      sh.lineTo(0.18, 1.04);
      sh.lineTo(0.44, 0.64);
      sh.lineTo(0.62, 0.74);
      sh.lineTo(1, 0);
    } else {
      sh.lineTo(-0.82, 0.44);
      sh.lineTo(-0.48, 0.96);
      sh.lineTo(-0.22, 0.58);
      sh.lineTo(0.06, 0.88);
      sh.lineTo(0.28, 0.52);
      sh.lineTo(0.56, 0.78);
      sh.lineTo(1, 0);
    }
    sh.closePath();
    return poolGeo(new THREE.ExtrudeGeometry(sh, {
      ...extrudeOpts,
      curveSegments: 4
    }));
  });

  const capShapeA = new THREE.Shape();
  capShapeA.moveTo(-0.08, 0.68);
  capShapeA.lineTo(0.18, 1.05);
  capShapeA.lineTo(0.42, 0.67);
  capShapeA.lineTo(0.26, 0.62);
  capShapeA.lineTo(0.14, 0.70);
  capShapeA.closePath();
  const snowCapGeoA = poolGeo(new THREE.ExtrudeGeometry(capShapeA, {
    depth: 0.052,
    bevelEnabled: true,
    bevelSize: 0.0035,
    bevelThickness: 0.008,
    curveSegments: 4
  }));

  const capShapeB = new THREE.Shape();
  capShapeB.moveTo(-0.70, 0.64);
  capShapeB.lineTo(-0.48, 0.97);
  capShapeB.lineTo(-0.30, 0.68);
  capShapeB.lineTo(-0.48, 0.62);
  capShapeB.closePath();
  const snowCapGeoB = poolGeo(new THREE.ExtrudeGeometry(capShapeB, {
    depth: 0.052,
    bevelEnabled: true,
    bevelSize: 0.0035,
    bevelThickness: 0.008,
    curveSegments: 4
  }));

  const tabGeo = poolGeo(new THREE.BoxGeometry(1, 0.02, 0.18));
  MTN_PROTOS = {
    styles: {
      terraced_hills: hills,
      pastoral_bluffs: bluffs,
      karst_peaks: karsts,
      alpine_spires: spires
    },
    snowCaps: [snowCapGeoA, snowCapGeoB],
    tabGeo
  };
  return MTN_PROTOS;
}

export function createLayeredMountainRange(mats, opts = {}) {
  const group = new THREE.Group();
  const style = opts.style ?? 'terraced_hills';
  const seed = opts.seed ?? 1.0;
  const layers = opts.layers ?? 5;
  const width = (opts.width ?? 9.8) * MINI_SCALE * 1.10;
  const maxHeight = (opts.height ?? 5.6) * MINI_SCALE * 1.04;
  const palette = opts.palette ?? [0x78b07e, 0xf0ba5c, 0xe58264, 0x68a389, 0x8cbd78];
  const snowCapped = opts.snowCapped ?? false;
  const P = getMountainProtos();
  const styleProtos = P.styles[style] || P.styles.terraced_hills;

  addContactShadow(group, mats, width * 0.50, layers * 0.26 + 0.50, 0.012, 0.40);

  const hash = (k) => {
    const x = Math.sin((seed * 19.37 + k * 43.11)) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < layers; i++) {
    const t = i / Math.max(1, layers - 1);
    const r1 = hash(i * 3 + 1);
    const r2 = hash(i * 5 + 2);
    const flip = (r1 > 0.5 ? 1 : -1) * (opts.flipX ? -1 : 1);
    const layerW = width * (0.68 + Math.sin(t * Math.PI) * 0.30 + (r2 - 0.5) * 0.18);
    const heightEnvelope = style === 'pastoral_bluffs'
      ? (0.42 + t * 0.36)
      : style === 'karst_peaks'
        ? (0.52 + Math.pow(t, 0.85) * 0.58)
        : (0.46 + t * 0.54);
    const layerH = maxHeight * heightEnvelope * (0.82 + r1 * 0.28);
    const zOff = (i - (layers - 1) * 0.5) * 0.36;
    const xShift = (r2 - 0.5) * width * 0.26;
    const hw = layerW * 0.5;

    const palIdx = Math.floor(hash(i * 7 + 4) * palette.length) % palette.length;
    const mtnTex = getMountainPrintTexture(style);
    // Subtle per-layer value variation on top of regional mineral-strata print (papercraft law 4 & 5!)
    const tint = style === 'karst_peaks'
      ? [0xffffff, 0xf7e7d8, 0xedd6c4, 0xfaf0e2][palIdx % 4]
      : style === 'alpine_spires'
        ? [0xffffff, 0xe8f0f6, 0xd8e4ee][palIdx % 3]
        : [0xffffff, 0xeef5e8, 0xe2ecd8, 0xf4f0dc][palIdx % 4];
    const faceMat = getPrintedCardMat(mats, `mtn_${style}`, mtnTex, tint, 0.52, 1.0);
    const protoIdx = (i + (r1 > 0.45 ? 1 : 0)) % styleProtos.length;
    const card = new THREE.Mesh(styleProtos[protoIdx], [faceMat, mats.laserScorchedRim]);
    card.scale.set(hw * flip, layerH, 1);
    card.position.set(xShift, 0, zOff);
    card.rotation.x = (i % 2 === 0 ? -0.04 : 0.035);
    card.castShadow = true;
    card.receiveShadow = true;
    group.add(card);

    if (snowCapped && style === 'alpine_spires' && layerH > maxHeight * 0.64) {
      const capMesh = new THREE.Mesh(P.snowCaps[protoIdx], [mats.snowCap, mats.cutEdgeRim]);
      capMesh.scale.set(hw * flip, layerH, 1);
      capMesh.position.set(xShift, 0.01, zOff + 0.008);
      capMesh.rotation.x = card.rotation.x;
      capMesh.castShadow = true;
      capMesh.receiveShadow = true;
      group.add(capMesh);
    }

    const tabMesh = new THREE.Mesh(P.tabGeo, faceMat);
    tabMesh.scale.set(layerW * 0.66, 1, 1);
    tabMesh.position.set(xShift, 0.01, zOff + 0.10);
    tabMesh.receiveShadow = true;
    group.add(tabMesh);
  }

  return group;
}

// ============================================================================
// 3. MINIATURE LASER-CUT WATERMILL COTTAGE + VILLAGE MICRO-PROPS
// ============================================================================
export function createWatermillCottage(maps, mats, opts = {}) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  const w = 3.3, d = 2.7, wallH = 2.0, peakH = 3.35;
  addContactShadow(group, mats, 2.3, 2.0, 0.02, 0.5);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.18, d + 0.24), mats.ivoryCard);
  plinth.position.y = 0.09;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const vellumMat = opts.lit !== false ? mats.glowingVellum : mats.unlitVellum;
  const innerCore = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, wallH - 0.18, d - 0.22), vellumMat);
  innerCore.position.y = 0.18 + (wallH - 0.18) * 0.5;
  group.add(innerCore);

  const wallFaceMat = opts.wallMat ?? mats.snowCap;

  const buildGableWall = (hasDoor) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, 0);
    sh.lineTo(w * 0.5, 0);
    sh.lineTo(w * 0.5, wallH);
    sh.lineTo(0, peakH);
    sh.lineTo(-w * 0.5, wallH);
    sh.closePath();

    const atticHole = new THREE.Path();
    atticHole.moveTo(-0.24, wallH + 0.22);
    atticHole.lineTo(0.24, wallH + 0.22);
    atticHole.lineTo(0.24, wallH + 0.74);
    atticHole.lineTo(-0.24, wallH + 0.74);
    atticHole.closePath();
    sh.holes.push(atticHole);

    [-0.88, 0.88].forEach((wx) => {
      const wh = new THREE.Path();
      wh.moveTo(wx - 0.26, 0.68);
      wh.lineTo(wx + 0.26, 0.68);
      wh.lineTo(wx + 0.26, 1.44);
      wh.lineTo(wx - 0.26, 1.44);
      wh.closePath();
      sh.holes.push(wh);
    });

    if (hasDoor) {
      const dh = new THREE.Path();
      dh.moveTo(-0.28, 0);
      dh.lineTo(0.28, 0);
      dh.lineTo(0.28, 1.24);
      dh.lineTo(-0.28, 1.24);
      dh.closePath();
      sh.holes.push(dh);
    }

    return makeDieCutMesh(sh, 0.08, wallFaceMat, mats.cutEdgeRim, 0.012);
  };

  const frontWall = buildGableWall(true);
  frontWall.position.set(0, 0.18, d * 0.5 - 0.06);
  const backWall = buildGableWall(false);
  backWall.position.set(0, 0.18, -d * 0.5 - 0.02);
  group.add(frontWall, backWall);

  [-0.88, 0.88].forEach((wx) => {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.78, 0.05), mats.kraftDark);
    vBar.position.set(wx, 1.24, d * 0.5 - 0.01);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.05), mats.kraftDark);
    hBar.position.set(wx, 1.24, d * 0.5 - 0.01);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.15), mats.snowCap);
    sill.position.set(wx, 0.84, d * 0.5 + 0.03);
    group.add(vBar, hBar, sill);
  });

  // Crimson Jiangnan lattice doorway + hanging eaves lanterns
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.24, 0.06), mats.crimsonTab);
  doorPanel.position.set(0, 0.80, d * 0.5 - 0.02);
  const doorPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.07), mats.roofSlate);
  doorPlaque.position.set(0, 1.62, d * 0.5 + 0.04);
  const plaqueRim = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.28, 0.04), mats.goldFoil);
  plaqueRim.position.set(0, 1.62, d * 0.5 + 0.02);
  group.add(doorPanel, plaqueRim, doorPlaque);
  [-0.55, 0.55].forEach((lx) => {
    const lBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.20, 6), mats.crimsonTab);
    lBulb.position.set(lx, 1.72, d * 0.5 + 0.22);
    group.add(lBulb);
  });

  // Jiangnan Stepped Horse-Head Fire-Gables (粉墙黛瓦马头墙) flanking both sides!
  [-1, 1].forEach((side) => {
    const mh = new THREE.Group();
    mh.position.set(side * (w * 0.5 + 0.04), 0.18, 0);
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.48, d + 0.26), mats.snowCap);
    tier1.position.y = (wallH + 0.48) * 0.5;
    tier1.castShadow = true;
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, d + 0.34), mats.roofSlate);
    cap1.position.y = wallH + 0.52;
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, d * 0.62), mats.snowCap);
    tier2.position.y = wallH + 0.82;
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, d * 0.68), mats.roofSlate);
    cap2.position.y = wallH + 1.20;
    mh.add(tier1, cap1, tier2, cap2);
    group.add(mh);
  });

  const buildSideWall = () => {
    const sh = new THREE.Shape();
    sh.moveTo(-d * 0.5, 0);
    sh.lineTo(d * 0.5, 0);
    sh.lineTo(d * 0.5, wallH);
    sh.lineTo(-d * 0.5, wallH);
    sh.closePath();
    [-0.52, 0.52].forEach((wz) => {
      const h = new THREE.Path();
      h.moveTo(wz - 0.22, 0.70);
      h.lineTo(wz + 0.22, 0.70);
      h.lineTo(wz + 0.22, 1.42);
      h.lineTo(wz - 0.22, 1.42);
      h.closePath();
      sh.holes.push(h);
    });
    return makeDieCutMesh(sh, 0.08, mats.parchmentWarm, mats.cutEdgeRim, 0.012);
  };
  const leftWall = buildSideWall();
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-w * 0.5 - 0.02, 0.18, 0);
  const rightWall = buildSideWall();
  rightWall.rotation.y = Math.PI / 2;
  rightWall.position.set(w * 0.5 - 0.06, 0.18, 0);
  group.add(leftWall, rightWall);

  const slopeW = Math.hypot(w * 0.5 + 0.42, peakH - wallH + 0.2);
  const slopeAng = Math.atan2(peakH - wallH, w * 0.5);
  const roofMat = opts.roofMat ?? mats.roofSlate;

  [-1, 1].forEach((side) => {
    const roofPivot = new THREE.Group();
    roofPivot.position.set(0, 0.18 + peakH + 0.03, 0);
    roofPivot.rotation.z = -side * slopeAng;

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(slopeW, 0.08, d + 0.68),
      [roofMat, roofMat, roofMat, mats.cutEdgeRim, mats.cutEdgeRim, mats.cutEdgeRim]
    );
    panel.position.set(side * (slopeW * 0.5 - 0.04), 0, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    roofPivot.add(panel);

    // Traditional cylindrical tile ribs (青黛瓦楞) + upturned flying eave tip
    for (let s = -5; s <= 5; s++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(slopeW - 0.16, 0.045, 0.065),
        mats.cutEdgeRim
      );
      slat.position.set(side * (slopeW * 0.5 - 0.04), 0.055, s * 0.27);
      slat.castShadow = true;
      roofPivot.add(slat);
    }
    const eaveFlip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, d + 0.82), roofMat);
    eaveFlip.position.set(side * (slopeW - 0.04), 0.08, 0);
    eaveFlip.rotation.z = side * 0.34;
    roofPivot.add(eaveFlip);
    group.add(roofPivot);
  });

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, d + 0.76), mats.roofSlate);
  ridge.position.set(0, 0.18 + peakH + 0.07, 0);
  ridge.castShadow = true;
  const ridgeFinialL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 4), mats.goldFoil);
  ridgeFinialL.position.set(0, 0.18 + peakH + 0.24, d * 0.5 + 0.34);
  const ridgeFinialR = ridgeFinialL.clone();
  ridgeFinialR.position.z = -d * 0.5 - 0.34;
  group.add(ridge, ridgeFinialL, ridgeFinialR);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 0.38), mats.ivoryCard);
  chimney.position.set(-0.82, peakH + 0.12, -0.52);
  chimney.castShadow = true;
  group.add(chimney);

  const smokeRings = [];
  for (let k = 0; k < 3; k++) {
    const sr = new THREE.Mesh(new THREE.TorusGeometry(0.14 + k * 0.04, 0.028, 6, 12), mats.snowCap);
    sr.rotation.x = Math.PI / 2;
    sr.position.set(-0.82, peakH + 0.85 + k * 0.42, -0.52);
    group.add(sr);
    smokeRings.push({ mesh: sr, offset: k / 3 });
  }

  // Optional 10-Paddle Waterwheel
  let wheelGroup = null;
  if (opts.hasWheel !== false) {
    wheelGroup = new THREE.Group();
    const wheelSide = opts.wheelSide ?? 1;
    wheelGroup.position.set(wheelSide * (w * 0.5 + 0.22), 1.02, 0.08);

    [-0.12, 0.12].forEach((xo) => {
      const rimShape = new THREE.Shape();
      rimShape.absarc(0, 0, 0.96, 0, Math.PI * 2, false);
      const innerHole = new THREE.Path();
      innerHole.absarc(0, 0, 0.78, 0, Math.PI * 2, true);
      rimShape.holes.push(innerHole);

      const rim = makeDieCutMesh(rimShape, 0.045, mats.kraftMid, mats.cutEdgeRim, 0.008);
      rim.rotation.y = Math.PI / 2;
      rim.position.x = xo;
      wheelGroup.add(rim);
    });

    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.04), mats.ivoryCard);
      paddle.position.set(0, Math.sin(a) * 0.87, Math.cos(a) * 0.87);
      paddle.rotation.x = -a;
      paddle.castShadow = true;
      wheelGroup.add(paddle);

      if (p % 2 === 0) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.78, 0.06), mats.kraftDark);
        spoke.rotation.x = a;
        wheelGroup.add(spoke);
      }
    }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), mats.kraftDark);
    axle.rotation.z = Math.PI / 2;
    wheelGroup.add(axle);
    group.add(wheelGroup);
  }

  outer.userData.animate = (time) => {
    if (wheelGroup) wheelGroup.rotation.x = -time * 1.15;
    smokeRings.forEach((s) => {
      const u = (time * 0.35 + s.offset) % 1;
      s.mesh.position.y = peakH + 0.8 + u * 1.65;
      s.mesh.position.x = -0.82 + Math.sin(time * 1.6 + s.offset * 6) * 0.15;
      const sc = 0.6 + Math.sin(u * Math.PI) * 0.75;
      s.mesh.scale.setScalar(sc);
    });
  };

  return outer;
}

// Dainty Miniature Wooden Pier + Moored White Origami Boat
export function createWoodenPier(mats) {
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);

  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.06, 0.28),
      i % 2 === 0 ? mats.kraftLight : mats.ivoryCard
    );
    plank.position.set(0, 0.16, i * 0.34 - 0.85);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  [[-0.48, -0.75], [0.48, -0.75], [-0.48, 0.75], [0.48, 0.75]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 6), mats.kraftDark);
    post.position.set(px, 0.12, pz);
    post.castShadow = true;
    group.add(post);
  });

  // Tiny moored paper boat bobbing beside pier
  const miniBoat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 4), mats.snowCap);
  miniBoat.rotation.x = Math.PI / 2;
  miniBoat.scale.set(0.85, 1, 0.45);
  miniBoat.position.set(0.95, -0.22, 0.2);
  miniBoat.castShadow = true;
  group.add(miniBoat);

  group.userData.animate = (time) => {
    miniBoat.position.y = -0.22 + Math.sin(time * 2.4) * 0.03;
    miniBoat.rotation.z = Math.sin(time * 1.9) * 0.06;
  };
  return group;
}

// Dainty Miniature Picket Fence & Watercolor Wildflower Cluster
export function createFenceAndFlowers(mats, seed = 0) {
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);

  // 4-post ivory picket fence
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 0.04), mats.ivoryCard);
  rail1.position.y = 0.42;
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 0.04), mats.ivoryCard);
  rail2.position.y = 0.22;
  group.add(rail1, rail2);

  for (let p = -2; p <= 2; p++) {
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.05), mats.snowCap);
    picket.position.set(p * 0.42, 0.29, 0);
    picket.castShadow = true;
    group.add(picket);
  }

  // Pastel paper wildflower tufts in front of fence
  const flowerMats = [mats.mapleRust, mats.ginkgoGold, mats.sakuraPink, mats.pineMoss];
  for (let f = 0; f < 5; f++) {
    const fx = (f - 2) * 0.36 + Math.sin(seed + f) * 0.08;
    const fz = 0.22 + (f % 2) * 0.14;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mats.pineMoss);
    bush.scale.set(1.2, 0.75, 1.1);
    bush.position.set(fx, 0.1, fz);
    bush.castShadow = true;

    const petal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      flowerMats[(f + Math.floor(seed)) % flowerMats.length]
    );
    petal.position.set(fx, 0.22, fz);
    petal.castShadow = true;
    group.add(bush, petal);
  }

  return group;
}

// ============================================================================
// 4. WALKABLE MINIATURE ARCHED TIMBER-PAPER FOOTBRIDGE
// ============================================================================
export function createArchedBridge(maps, mats, worldSpan = 3.8, worldWidth = 1.35) {
  // Built directly in world coordinates so bridge span matches exact river width cleanly!
  const group = new THREE.Group();
  const span = worldSpan;
  const width = worldWidth;
  const archH = 0.78;
  addContactShadow(group, mats, width * 0.62, span * 0.5, 0.012, 0.38);

  const buildArchRib = () => {
    const sh = new THREE.Shape();
    const hs = span * 0.5;
    sh.moveTo(-hs, 0);
    sh.quadraticCurveTo(0, archH * 1.85, hs, 0);
    sh.lineTo(hs - 0.2, 0);
    sh.quadraticCurveTo(0, archH * 1.35, -hs + 0.2, 0);
    sh.closePath();
    return makeDieCutMesh(sh, 0.065, mats.kraftMid, mats.cutEdgeRim, 0.009);
  };

  [-width * 0.5, width * 0.5 - 0.065].forEach((xo) => {
    const rib = buildArchRib();
    rib.rotation.y = Math.PI / 2;
    rib.position.x = xo;
    group.add(rib);
  });

  const plankCount = 15;
  for (let i = 0; i < plankCount; i++) {
    const u = (i / (plankCount - 1)) * 2 - 1;
    const z = u * (span * 0.47);
    const y = (1 - u * u) * archH + 0.07;
    const slope = -2 * u * archH / (span * 0.47);
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.06, 0.045, (span / plankCount) * 0.86),
      i % 2 === 0 ? mats.snowCap : mats.parchmentWarm
    );
    plank.position.set(0, y, z);
    plank.rotation.x = Math.atan(slope);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);

    if (i % 3 === 0) {
      [-width * 0.46, width * 0.46].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.05), mats.kraftDark);
        post.position.set(px, y + 0.18, z);
        post.castShadow = true;
        group.add(post);
      });
    }
  }

  [-width * 0.46, width * 0.46].forEach((rx) => {
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const u = (k / 10) * 2 - 1;
      pts.push(new THREE.Vector3(rx, (1 - u * u) * archH + 0.42, u * span * 0.48));
    }
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.024, 6, false),
      mats.kraftLight
    );
    rail.castShadow = true;
    group.add(rail);
  });

  return group;
}

// ============================================================================
// 5. SONG-DYNASTY OCTAGONAL WIND-SAIL PAVILION TOWER (宋韵八角风帆亭塔)
// ============================================================================
export function createHighlandWindmill(maps, mats) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 2.9, 2.9, 0.02, 0.5);

  // White-jade carved Sumeru octagonal base (汉白玉须弥台基)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.50, 1.15, 8), mats.snowCap);
  base.position.y = 0.575;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.88, 5.2, 8), mats.parchmentWarm);
  tower.position.y = 1.15 + 2.6;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // 8 Vermilion lacquer timber columns (八面朱红亭柱)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 5.3, 6), mats.crimsonTab);
    col.position.set(Math.cos(a) * 1.66, 3.8, Math.sin(a) * 1.66);
    col.rotation.z = Math.cos(a) * 0.09;
    col.rotation.x = -Math.sin(a) * 0.09;
    col.castShadow = true;
    group.add(col);
  }

  // Lower Upturned Chinese Skirt Eave (底层飞檐腰檐)
  const skirtEave = new THREE.Mesh(new THREE.ConeGeometry(2.62, 0.72, 8), [mats.roofTerracotta, mats.cutEdgeRim]);
  skirtEave.position.y = 3.25;
  skirtEave.castShadow = true;
  const skirtRim = new THREE.Mesh(new THREE.CylinderGeometry(2.60, 2.66, 0.07, 8, 1, true), mats.goldFoil);
  skirtRim.position.y = 2.90;
  group.add(skirtEave, skirtRim);

  for (let w = 0; w < 4; w++) {
    const wa = (w * Math.PI) / 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.10), mats.glowingVellum);
    win.position.set(Math.sin(wa) * 1.64, 4.35, Math.cos(wa) * 1.64);
    win.rotation.y = wa;
    group.add(win);
  }

  // Upper Double-Tiered Upturned Pagoda Cap + Gilded Finial (重檐攒尖鎏金宝顶)
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.55, 8), [mats.roofTerracotta, mats.cutEdgeRim]);
  cap.position.y = 7.12;
  cap.castShadow = true;
  const capRim = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.18, 0.07, 8, 1, true), mats.goldFoil);
  capRim.position.y = 6.38;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), mats.goldFoil);
  finial.position.y = 8.42;
  group.add(cap, capRim, finial);

  const sailsPivot = new THREE.Group();
  sailsPivot.position.set(0, 5.45, 1.58);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 8), mats.crimsonTab);
  hub.rotation.x = Math.PI / 2;
  const hubGold = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.68, 8), mats.goldFoil);
  hubGold.rotation.x = Math.PI / 2;
  sailsPivot.add(hub, hubGold);

  // Traditional Chinese Bamboo-Battened Sails (竹骨云纹大风帆)
  for (let s = 0; s < 4; s++) {
    const wing = new THREE.Group();
    wing.rotation.z = (s * Math.PI) / 2;

    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.15, 0.10), mats.crimsonTab);
    mast.position.y = 2.08;
    mast.castShadow = true;
    wing.add(mast);

    const sailShape = new THREE.Shape();
    sailShape.moveTo(0.08, 0.55);
    sailShape.lineTo(1.02, 0.78);
    sailShape.lineTo(0.86, 4.02);
    sailShape.lineTo(0.08, 4.10);
    sailShape.closePath();
    const sailMesh = makeDieCutMesh(sailShape, 0.03, mats.ivoryCard, mats.goldFoil, 0.008);
    sailMesh.position.z = 0.035;
    wing.add(sailMesh);

    for (let r = 0; r < 6; r++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.045, 0.05), mats.kraftDark);
      bar.position.set(0.50, 0.88 + r * 0.58, 0.07);
      wing.add(bar);
    }
    sailsPivot.add(wing);
  }
  group.add(sailsPivot);

  outer.userData.spinSpeed = 0.85;
  outer.userData.animate = (time) => {
    sailsPivot.rotation.z = -time * outer.userData.spinSpeed;
  };

  return outer;
}

// ============================================================================
// 6. MINIATURE THREE-ARCH CANYON VIADUCT (~12.4 Units Wide, Boat-Passable!)
// ============================================================================
export function createGrandViaduct(maps, mats) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.04);
  outer.add(group);

  const totalW = 22.0;
  const deckH = 5.1;
  const depth = 2.4;

  addContactShadow(group, mats, totalW * 0.48, 1.9, 0.02, 0.45);

  const sh = new THREE.Shape();
  sh.moveTo(-totalW * 0.5, 0);
  sh.lineTo(totalW * 0.5, 0);
  sh.lineTo(totalW * 0.5, deckH);
  sh.lineTo(-totalW * 0.5, deckH);
  sh.closePath();

  [-6.2, 0, 6.2].forEach((ax, idx) => {
    const archR = idx === 1 ? 2.55 : 2.05;
    const springY = 1.95;
    const hole = new THREE.Path();
    hole.moveTo(ax - archR, 0);
    hole.lineTo(ax - archR, springY);
    hole.absarc(ax, springY, archR, Math.PI, 0, true);
    hole.lineTo(ax + archR, 0);
    hole.closePath();
    sh.holes.push(hole);
  });

  [-3.2, 3.2].forEach((ox) => {
    const oc = new THREE.Path();
    oc.absarc(ox, 3.65, 0.46, 0, Math.PI * 2, true);
    sh.holes.push(oc);
  });

  const frontWall = makeDieCutMesh(sh, 0.18, mats.ivoryCard, mats.cutEdgeRim, 0.018);
  frontWall.position.z = depth * 0.5 - 0.18;
  const backWall = makeDieCutMesh(sh, 0.18, mats.ivoryCard, mats.cutEdgeRim, 0.018);
  backWall.position.z = -depth * 0.5;
  group.add(frontWall, backWall);

  [-9.6, -3.2, 3.2, 9.6].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, deckH, depth - 0.1), mats.parchmentWarm);
    pier.position.set(px, deckH * 0.5, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  });

  const roadDeck = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.5, 0.22, depth + 0.34), mats.snowCap);
  roadDeck.position.y = deckH + 0.11;
  roadDeck.castShadow = true;
  roadDeck.receiveShadow = true;
  group.add(roadDeck);

  [-depth * 0.5 - 0.08, depth * 0.5 + 0.08].forEach((pz) => {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.5, 0.52, 0.12), mats.crimsonTab);
    parapet.position.set(0, deckH + 0.46, pz);
    parapet.castShadow = true;
    const railGold = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.56, 0.09, 0.16), mats.goldFoil);
    railGold.position.set(0, deckH + 0.74, pz);
    group.add(parapet, railGold);
  });

  // Central Chinese Archway Pavilion atop the Three-Arch Rainbow Bridge (桥心飞檐牌楼)
  [-1.85, 1.85].forEach((cx) => {
    [-depth * 0.45, depth * 0.45].forEach((cz) => {
      const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.25, 6), mats.crimsonTab);
      pCol.position.set(cx, deckH + 1.32, cz);
      pCol.castShadow = true;
      group.add(pCol);
    });
  });
  const pavBeam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, depth + 0.3), mats.crimsonTab);
  pavBeam.position.set(0, deckH + 2.35, 0);
  const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(3.15, 1.15, 4), [mats.roofSlate, mats.cutEdgeRim]);
  pavRoof.rotation.y = Math.PI / 4;
  pavRoof.scale.set(1.22, 1.0, 0.85);
  pavRoof.position.set(0, deckH + 3.02, 0);
  pavRoof.castShadow = true;
  const pavFinial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 6), mats.goldFoil);
  pavFinial.position.set(0, deckH + 3.78, 0);
  group.add(pavBeam, pavRoof, pavFinial);

  [-8.0, -4.2, 4.2, 8.0].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.12), mats.crimsonTab);
    post.position.set(lx, deckH + 0.78, depth * 0.5 + 0.08);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.28, 6), mats.glowingVellum);
    lamp.position.set(lx, deckH + 1.38, depth * 0.5 + 0.08);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.10, 6), mats.crimsonTab);
    lampCap.position.set(lx, deckH + 1.56, depth * 0.5 + 0.08);
    group.add(post, lamp, lampCap);
  });

  return outer;
}

// ============================================================================
// 7. MINIATURE FIVE-TIER PAGODA (~5.8 Units Tall — Crisp Eaves, Zero Glow Blur!)
// ============================================================================
export function createLanternPagoda(maps, mats) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 3.0, 3.0, 0.02, 0.5);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 4.2), mats.ivoryCard);
  podium.position.y = 0.3;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  let currY = 0.6;
  const danglingLanterns = [];

  for (let tier = 0; tier < 5; tier++) {
    const scale = 1 - tier * 0.145;
    const coreW = 2.55 * scale;
    const coreH = 1.32 * (1 - tier * 0.06);

    // Architectural kraft & ivory walls with delicate window panels (not giant glowing cylinders!)
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(coreW * 0.66, coreW * 0.7, coreH, 8),
      mats.parchmentWarm
    );
    core.position.y = currY + coreH * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    group.add(core);

    // Subtle warm window panels on 4 cardinal faces
    for (let w = 0; w < 4; w++) {
      const wa = (w * Math.PI) / 2;
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.36 * scale, coreH * 0.55, 0.06),
        mats.glowingVellum
      );
      win.position.set(Math.sin(wa) * coreW * 0.66, currY + coreH * 0.5, Math.cos(wa) * coreW * 0.66);
      win.rotation.y = wa;
      group.add(win);
    }

    const roofR = coreW * 1.18;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(roofR, 0.65, 8),
      [mats.roofTerracotta, mats.cutEdgeRim]
    );
    roof.position.y = currY + coreH + 0.26;
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    const eaveRim = new THREE.Mesh(
      new THREE.CylinderGeometry(roofR * 1.01, roofR * 1.03, 0.055, 8, 1, true),
      mats.cutEdgeRim
    );
    eaveRim.position.y = currY + coreH - 0.025;
    group.add(eaveRim);

    if (tier < 3) {
      for (let c = 0; c < 4; c++) {
        const a = (c * Math.PI) / 2 + Math.PI / 4;
        const lg = new THREE.Group();
        lg.position.set(Math.cos(a) * roofR * 0.94, currY + coreH - 0.05, Math.sin(a) * roofR * 0.94);
        const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 6), mats.glowingVellum);
        bulb.position.y = -0.14;
        lg.add(bulb);
        group.add(lg);
        danglingLanterns.push({ group: lg, phase: tier * 1.3 + c });
      }
    }

    currY += coreH + 0.34;
  }

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.8, 8), mats.goldFoil);
  finial.position.y = currY + 0.88;
  finial.castShadow = true;
  group.add(finial);

  outer.userData.animate = (time) => {
    danglingLanterns.forEach((dl) => {
      dl.group.rotation.z = Math.sin(time * 2.2 + dl.phase) * 0.10;
      dl.group.rotation.x = Math.cos(time * 1.9 + dl.phase) * 0.08;
    });
  };

  return outer;
}

// ============================================================================
// 8. MINIATURE ASTROLABE OBSERVATORY & CLOUD-CROWN CITADEL (Full Spires Visible!)
// ============================================================================
export function createAstrolabeObservatory(maps, mats) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 3.2, 3.2, 0.02, 0.48);

  for (let s = 0; s < 3; s++) {
    const r = 3.0 - s * 0.68;
    const tier = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.94, r, 0.56, 16),
      s % 2 === 0 ? mats.snowCap : mats.parchmentWarm
    );
    tier.position.y = 0.28 + s * 0.56;
    tier.castShadow = true;
    tier.receiveShadow = true;
    group.add(tier);
  }

  const armillaryCenter = new THREE.Group();
  armillaryCenter.position.y = 4.25;

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.075, 8, 32), mats.goldFoil);
  ring1.castShadow = true;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.065, 8, 28), mats.snowCap);
  ring2.castShadow = true;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 8, 24), mats.goldFoil);
  ring3.castShadow = true;
  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.goldFoil);

  armillaryCenter.add(ring1, ring2, ring3, starCore);
  group.add(armillaryCenter);

  [-1.82, 1.82].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.55, 0.36), mats.kraftLight);
    pillar.position.set(px, 2.95, 0);
    pillar.castShadow = true;
    group.add(pillar);
  });

  outer.userData.animate = (time) => {
    ring1.rotation.y = time * 0.42;
    ring1.rotation.x = 0.35;
    ring2.rotation.x = time * 0.65;
    ring2.rotation.z = 0.45;
    ring3.rotation.y = -time * 0.88;
    ring3.rotation.z = time * 0.52;
    starCore.rotation.y = time * 1.2;
  };

  return outer;
}

export function createCloudCrownCitadel(maps, mats) {
  // Classical Chinese Kunlun Imperial Palace Complex (昆仑云巅重檐紫禁大殿 + 双侧角楼)
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 0.86);
  outer.add(group);

  addContactShadow(group, mats, 6.0, 4.8, 0.02, 0.54);

  // Two-Tier White-Jade Sumeru Terrace (汉白玉重台须弥座 + 丹陛御阶)
  const terrace1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.58, 7.4), mats.snowCap);
  terrace1.position.y = 0.29;
  terrace1.castShadow = true;
  terrace1.receiveShadow = true;
  const terrace2 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.54, 5.8), mats.ivoryCard);
  terrace2.position.y = 0.85;
  terrace2.castShadow = true;
  terrace2.receiveShadow = true;
  const royalRamp = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 1.45), mats.goldFoil);
  royalRamp.position.set(0, 0.56, 3.65);
  royalRamp.rotation.x = 0.36;
  group.add(terrace1, terrace2, royalRamp);

  // Main Vermilion Palace Hall (朱漆重檐正殿)
  const baseY = 1.12;
  const hallW = 5.2, hallH = 3.25, hallD = 3.8;
  const hallCore = new THREE.Mesh(new THREE.BoxGeometry(hallW, hallH, hallD), mats.crimsonTab);
  hallCore.position.y = baseY + hallH * 0.5;
  hallCore.castShadow = true;
  hallCore.receiveShadow = true;
  group.add(hallCore);

  // Warm glowing carved palace lattice doors & windows across front facade
  [-1.55, 0, 1.55].forEach((wx, idx) => {
    const gw = idx === 1 ? 1.18 : 0.82;
    const gh = idx === 1 ? 1.92 : 1.38;
    const gy = idx === 1 ? baseY + 0.98 : baseY + 1.45;
    const glowWin = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.12), mats.glowingVellum);
    glowWin.position.set(wx, gy, hallD * 0.5 + 0.02);
    group.add(glowWin);
  });

  // Grand Crimson Colonnade (前廊朱柱)
  [-2.35, -1.18, 1.18, 2.35].forEach((cx) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, hallH + 0.08, 8), mats.crimsonTab);
    pillar.position.set(cx, baseY + hallH * 0.5, hallD * 0.5 + 0.28);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // Lower Upturned Imperial Eave (下层重檐琉璃瓦顶)
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(4.55, 1.25, 4), [mats.goldFoil, mats.cutEdgeRim]);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.22, 1.0, 0.92);
  lowerRoof.position.y = baseY + hallH + 0.45;
  lowerRoof.castShadow = true;
  lowerRoof.receiveShadow = true;
  group.add(lowerRoof);

  // Upper Clerestory & Imperial Double-Eave Roof (上层重檐庑殿顶 + 鎏金脊饰)
  const upperHall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.35, 2.65), mats.crimsonTab);
  upperHall.position.y = baseY + hallH + 1.35;
  upperHall.castShadow = true;
  const upperPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 0.14), mats.roofSlate);
  upperPlaque.position.set(0, baseY + hallH + 1.35, 1.38);
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(3.65, 1.75, 4), [mats.goldFoil, mats.cutEdgeRim]);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.28, 1.0, 0.90);
  upperRoof.position.y = baseY + hallH + 2.58;
  upperRoof.castShadow = true;
  const mainRidge = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 0.22), mats.goldFoil);
  mainRidge.position.y = baseY + hallH + 3.48;
  const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 6), mats.goldFoil);
  centerSpire.position.y = baseY + hallH + 4.05;
  group.add(upperHall, upperPlaque, upperRoof, mainRidge, centerSpire);

  // Flanking Classical Chinese Corner Watch-Pavilions (左右重檐角楼 + 朱砂锦幡)
  const pennants = [];
  [-3.85, 3.85].forEach((tx, idx) => {
    const basePav = new THREE.Mesh(new THREE.BoxGeometry(1.75, 3.45, 1.75), mats.snowCap);
    basePav.position.set(tx, 0.58 + 1.72, 0.55);
    basePav.castShadow = true;
    basePav.receiveShadow = true;
    const pavBody = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.92, 1.65, 8), mats.crimsonTab);
    pavBody.position.set(tx, 0.58 + 3.45 + 0.82, 0.55);
    pavBody.castShadow = true;
    const pavEave1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.72, 8), [mats.roofSlate, mats.cutEdgeRim]);
    pavEave1.position.set(tx, 0.58 + 3.45 + 1.85, 0.55);
    pavEave1.castShadow = true;
    const pavEave2 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.92, 8), [mats.goldFoil, mats.cutEdgeRim]);
    pavEave2.position.set(tx, 0.58 + 3.45 + 2.52, 0.55);
    pavEave2.castShadow = true;
    group.add(basePav, pavBody, pavEave1, pavEave2);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.25, 6), mats.goldFoil);
    pole.position.set(tx, 0.58 + 3.45 + 3.55, 0.55);
    group.add(pole);

    const flagShape = new THREE.Shape();
    flagShape.moveTo(0, 0);
    flagShape.lineTo(1.10, 0.14);
    flagShape.lineTo(0, 0.34);
    flagShape.closePath();
    const flag = makeDieCutMesh(flagShape, 0.02, mats.crimsonTab, mats.goldFoil, 0.005);
    flag.position.set(tx, 0.58 + 3.45 + 3.82, 0.55);
    group.add(flag);
    pennants.push({ mesh: flag, phase: idx * 2.1 });
  });

  outer.userData.animate = (time) => {
    pennants.forEach((p) => {
      p.mesh.rotation.y = Math.sin(time * 3.8 + p.phase) * 0.35;
    });
  };

  return outer;
}

// ============================================================================
// 9. MINIATURE BOTANICAL TREES (Conifers + Round-Canopy Ginkgo/Sakura),
//    HALO-FREE LANTERNS, CRISP ORIGAMI STARS & DAINTY PULL-TABS
// ============================================================================
// Pooled botanical tree, street lantern, pull-tab, updraft & origami star prototypes
let PROP_PROTOS = null;
function getPropProtos() {
  if (PROP_PROTOS) return PROP_PROTOS;
  const s = MINI_SCALE;

  // 1. Round-canopy crown (ginkgo / sakura)
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.62 * s, 1.12 * s);
  crownShape.lineTo(0.62 * s, 1.12 * s);
  crownShape.absarc(0.48 * s, 1.52 * s, 0.44 * s, -Math.PI * 0.35, Math.PI * 0.55, false);
  crownShape.absarc(0, 1.96 * s, 0.54 * s, -Math.PI * 0.12, Math.PI * 1.12, false);
  crownShape.absarc(-0.48 * s, 1.52 * s, 0.44 * s, Math.PI * 0.45, Math.PI * 1.35, false);
  crownShape.closePath();
  const roundCrownGeo = poolGeo(new THREE.ExtrudeGeometry(crownShape, {
    depth: 0.03 * s,
    bevelEnabled: true,
    bevelSize: 0.008 * s,
    bevelThickness: 0.008 * s,
    curveSegments: 12
  }));
  const roundTrunkGeo = poolGeo(new THREE.CylinderGeometry(0.075 * s, 0.12 * s, 1.15 * s, 6));

  // 2. Slotted conifer silhouette (pine / moss / maple / frost)
  const sh = new THREE.Shape();
  const h = 3.05 * s;
  const w = 1.18 * s;
  sh.moveTo(-0.12 * s, 0);
  sh.lineTo(-0.12 * s, 0.46 * s);
  sh.lineTo(-w, 0.40 * s);
  sh.lineTo(-w * 0.50, 1.14 * s);
  sh.lineTo(-w * 0.82, 1.08 * s);
  sh.lineTo(-w * 0.36, 1.82 * s);
  sh.lineTo(-w * 0.62, 1.76 * s);
  sh.lineTo(-w * 0.20, 2.45 * s);
  sh.lineTo(-w * 0.40, 2.38 * s);
  sh.lineTo(0, h);
  sh.lineTo(w * 0.40, 2.38 * s);
  sh.lineTo(w * 0.20, 2.45 * s);
  sh.lineTo(w * 0.62, 1.76 * s);
  sh.lineTo(w * 0.36, 1.82 * s);
  sh.lineTo(w * 0.82, 1.08 * s);
  sh.lineTo(w * 0.50, 1.14 * s);
  sh.lineTo(w, 0.40 * s);
  sh.lineTo(0.12 * s, 0.46 * s);
  sh.lineTo(0.12 * s, 0);
  sh.closePath();
  const coniferGeo = poolGeo(new THREE.ExtrudeGeometry(sh, {
    depth: 0.03 * s,
    bevelEnabled: true,
    bevelSize: 0.007 * s,
    bevelThickness: 0.007 * s,
    curveSegments: 8
  }));
  const snowTipGeo = poolGeo(new THREE.ConeGeometry(0.35 * s, 0.70 * s, 4));

  // 2b. Tall slender pastoral Cypress / Poplar silhouette ('cypress' / 'poplar_gold')
  const cypSh = new THREE.Shape();
  cypSh.moveTo(-0.08 * s, 0);
  cypSh.lineTo(-0.08 * s, 0.52 * s);
  cypSh.bezierCurveTo(-0.56 * s, 0.65 * s, -0.58 * s, 1.75 * s, -0.34 * s, 2.55 * s);
  cypSh.bezierCurveTo(-0.18 * s, 3.05 * s, -0.04 * s, 3.42 * s, 0, 3.55 * s);
  cypSh.bezierCurveTo(0.04 * s, 3.42 * s, 0.18 * s, 3.05 * s, 0.34 * s, 2.55 * s);
  cypSh.bezierCurveTo(0.58 * s, 1.75 * s, 0.56 * s, 0.65 * s, 0.08 * s, 0.52 * s);
  cypSh.lineTo(0.08 * s, 0);
  cypSh.closePath();
  const cypressGeo = poolGeo(new THREE.ExtrudeGeometry(cypSh, {
    depth: 0.028 * s,
    bevelEnabled: true,
    bevelSize: 0.006 * s,
    bevelThickness: 0.006 * s,
    curveSegments: 10
  }));

  // 2c. Bamboo culm & feathered leaf fan ('bamboo')
  const bambooCulmGeo = poolGeo(new THREE.CylinderGeometry(0.036 * s, 0.050 * s, 2.85 * s, 6));
  const bambooNodeGeo = poolGeo(new THREE.CylinderGeometry(0.056 * s, 0.056 * s, 0.035 * s, 6));
  const bamLeafSh = new THREE.Shape();
  bamLeafSh.moveTo(0, 0);
  bamLeafSh.quadraticCurveTo(0.28 * s, 0.16 * s, 0.66 * s, 0.04 * s);
  bamLeafSh.quadraticCurveTo(0.32 * s, -0.08 * s, 0.12 * s, -0.04 * s);
  bamLeafSh.quadraticCurveTo(0.36 * s, -0.22 * s, 0.58 * s, -0.26 * s);
  bamLeafSh.quadraticCurveTo(0.22 * s, -0.24 * s, 0, 0);
  bamLeafSh.closePath();
  const bambooLeafGeo = poolGeo(new THREE.ExtrudeGeometry(bamLeafSh, {
    depth: 0.014 * s,
    bevelEnabled: false,
    curveSegments: 6
  }));

  // 2d. Jiangnan Cloud-Canopy Peach / Maple Bonsai Tree ('peach_cloud' / 'maple_cloud')
  const cloudPadSh = new THREE.Shape();
  cloudPadSh.moveTo(-0.68 * s, 0);
  cloudPadSh.quadraticCurveTo(-0.74 * s, 0.24 * s, -0.36 * s, 0.28 * s);
  cloudPadSh.quadraticCurveTo(0, 0.42 * s, 0.38 * s, 0.26 * s);
  cloudPadSh.quadraticCurveTo(0.74 * s, 0.20 * s, 0.66 * s, 0);
  cloudPadSh.quadraticCurveTo(0.28 * s, -0.08 * s, -0.68 * s, 0);
  cloudPadSh.closePath();
  const cloudPadGeo = poolGeo(new THREE.ExtrudeGeometry(cloudPadSh, {
    depth: 0.036 * s,
    bevelEnabled: true,
    bevelSize: 0.007 * s,
    bevelThickness: 0.007 * s,
    curveSegments: 8
  }));
  const gnarledBranchGeo = poolGeo(new THREE.CylinderGeometry(0.042 * s, 0.068 * s, 0.92 * s, 5));

  // 2e. Alpine Crystal Cedar with snow-draped eaves ('crystal_cedar')
  const cedSh = new THREE.Shape();
  cedSh.moveTo(-0.09 * s, 0);
  cedSh.lineTo(-0.09 * s, 0.38 * s);
  cedSh.lineTo(-0.88 * s, 0.32 * s);
  cedSh.lineTo(-0.34 * s, 1.02 * s);
  cedSh.lineTo(-0.74 * s, 0.98 * s);
  cedSh.lineTo(-0.26 * s, 1.72 * s);
  cedSh.lineTo(-0.58 * s, 1.68 * s);
  cedSh.lineTo(-0.18 * s, 2.40 * s);
  cedSh.lineTo(-0.38 * s, 2.36 * s);
  cedSh.lineTo(0, 3.38 * s);
  cedSh.lineTo(0.38 * s, 2.36 * s);
  cedSh.lineTo(0.18 * s, 2.40 * s);
  cedSh.lineTo(0.58 * s, 1.68 * s);
  cedSh.lineTo(0.26 * s, 1.72 * s);
  cedSh.lineTo(0.74 * s, 0.98 * s);
  cedSh.lineTo(0.34 * s, 1.02 * s);
  cedSh.lineTo(0.88 * s, 0.32 * s);
  cedSh.lineTo(0.09 * s, 0.38 * s);
  cedSh.lineTo(0.09 * s, 0);
  cedSh.closePath();
  const crystalCedarGeo = poolGeo(new THREE.ExtrudeGeometry(cedSh, {
    depth: 0.03 * s,
    bevelEnabled: true,
    bevelSize: 0.006 * s,
    bevelThickness: 0.006 * s,
    curveSegments: 4
  }));
  const snowLedgeGeo = poolGeo(new THREE.ConeGeometry(0.48 * s, 0.26 * s, 6));

  // 3. Street lantern parts
  const lampPostGeo = poolGeo(new THREE.CylinderGeometry(0.05, 0.07, 1.68, 6));
  const lampArmGeo = poolGeo(new THREE.BoxGeometry(0.44, 0.055, 0.055));
  const lampCapGeo = poolGeo(new THREE.ConeGeometry(0.19, 0.13, 4));
  const lampShadeGeo = poolGeo(new THREE.CylinderGeometry(0.12, 0.095, 0.24, 4));

  // 4. Origami Star Relic parts
  const starOuterGeo = poolGeo(new THREE.OctahedronGeometry(0.26, 0));
  const starInnerGeo = poolGeo(new THREE.OctahedronGeometry(0.20, 0));
  const starRingGeo = poolGeo(new THREE.TorusGeometry(0.38, 0.02, 6, 16));

  // 5. Pull-tab parts
  const tabSleeveGeo = poolGeo(new THREE.BoxGeometry(1.3, 0.055, 0.82));
  const stripShape = new THREE.Shape();
  stripShape.moveTo(-1.05, -0.26);
  stripShape.lineTo(0.92, -0.26);
  stripShape.lineTo(1.24, 0);
  stripShape.lineTo(0.92, 0.26);
  stripShape.lineTo(-1.05, 0.26);
  stripShape.closePath();
  const fingerHole = new THREE.Path();
  fingerHole.absarc(0.74, 0, 0.12, 0, Math.PI * 2, true);
  stripShape.holes.push(fingerHole);
  const tabStripGeo = poolGeo(new THREE.ExtrudeGeometry(stripShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 10
  }));
  const tabChevGeo = poolGeo(new THREE.ConeGeometry(0.10, 0.20, 3));
  const tabMarkerGeo = poolGeo(new THREE.OctahedronGeometry(0.18, 0));

  // 6. Updraft spiral ribbons
  const updraftRibbons = [0, 1].map((r) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const ang = u * Math.PI * 2.6 + r * Math.PI;
      const rad = 1.25 - u * 0.38 + Math.sin(u * Math.PI) * 0.18;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, u * 6.2 + 0.2, Math.sin(ang) * rad));
    }
    return poolGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.016, 5, false));
  });
  const updraftMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.32
  });

  PROP_PROTOS = {
    roundCrownGeo, roundTrunkGeo, coniferGeo, snowTipGeo,
    cypressGeo, bambooCulmGeo, bambooNodeGeo, bambooLeafGeo,
    cloudPadGeo, gnarledBranchGeo, crystalCedarGeo, snowLedgeGeo,
    lampPostGeo, lampArmGeo, lampCapGeo, lampShadeGeo,
    starOuterGeo, starInnerGeo, starRingGeo,
    tabSleeveGeo, tabStripGeo, tabChevGeo, tabMarkerGeo,
    updraftRibbons, updraftMat
  };
  return PROP_PROTOS;
}

export function createSlottedTree(mats, variant = 'pine', scale = 1.0, seed = 0) {
  const group = new THREE.Group();
  const s = MINI_SCALE;
  const P = getPropProtos();
  const r1 = Math.abs(Math.sin(seed * 37.7 + 5.1));
  const r2 = Math.abs(Math.cos(seed * 61.3 + 2.7));
  const sx = scale * (0.86 + r1 * 0.28);
  const sy = scale * (0.84 + r2 * 0.36);

  addContactShadow(group, mats, 0.82 * s * sx, 0.82 * s * sx, 0.012, 0.40);

  const inner = new THREE.Group();
  inner.scale.set(sx, sy, sx);
  inner.rotation.z = (r1 - 0.5) * 0.07;
  inner.rotation.x = (r2 - 0.5) * 0.05;
  group.add(inner);

  // Variant A: Multi-culm emerald bamboo clump (Chapter I signature!)
  if (variant === 'bamboo') {
    const culmMat = getCachedCardMat(mats, 0x6ea864, 0.015);
    const leafMat = getCachedCardMat(mats, 0x84bd72, 0.012);
    const culmCount = 3 + (r1 > 0.55 ? 1 : 0);
    for (let c = 0; c < culmCount; c++) {
      const ang = (c / culmCount) * Math.PI * 2 + seed;
      const dist = (0.10 + (c % 2) * 0.08) * s;
      const hScale = 0.72 + ((c * 0.31 + r2) % 1) * 0.42;
      const stalk = new THREE.Group();
      stalk.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      stalk.rotation.z = Math.cos(ang) * -0.09;
      stalk.rotation.x = Math.sin(ang) * 0.09;

      const culm = new THREE.Mesh(P.bambooCulmGeo, culmMat);
      culm.scale.set(1, hScale, 1);
      culm.position.y = 1.42 * s * hScale;
      culm.castShadow = true;
      stalk.add(culm);

      for (let n = 1; n <= 2; n++) {
        const ring = new THREE.Mesh(P.bambooNodeGeo, mats.ivoryCard);
        ring.position.y = n * 0.88 * s * hScale;
        stalk.add(ring);

        const fan = new THREE.Mesh(P.bambooLeafGeo, [leafMat, mats.cutEdgeRim]);
        fan.position.set(0, (0.85 + n * 0.86) * s * hScale, 0);
        fan.rotation.y = ang + n * 1.9;
        fan.rotation.z = 0.18;
        fan.castShadow = true;
        stalk.add(fan);
      }
      inner.add(stalk);
    }
    return group;
  }

  // Variant B: Tall slender Cypress / Golden Poplar (Chengdu Plain & Jiangnan!)
  if (variant === 'cypress' || variant === 'poplar_gold') {
    const cypMat = getPrintedCardMat(mats, variant, getPrintedFoliageTexture(variant), 0xffffff, 0.85, 0.56);
    const cardA = new THREE.Mesh(P.cypressGeo, [cypMat, mats.laserScorchedRim]);
    cardA.position.z = -0.014 * s;
    cardA.castShadow = true;
    cardA.receiveShadow = true;
    const cardB = new THREE.Mesh(P.cypressGeo, [cypMat, mats.laserScorchedRim]);
    cardB.rotation.y = Math.PI / 2;
    cardB.position.x = -0.014 * s;
    cardB.castShadow = true;
    cardB.receiveShadow = true;
    inner.add(cardA, cardB);
    return group;
  }

  // Variant C: Cantilevered Cloud-Canopy Peach / Crimson Maple / Desert Huyang Tree!
  if (variant === 'peach_cloud' || variant === 'maple_cloud' || variant === 'huyang') {
    const padTex = getPrintedFoliageTexture(variant);
    const padMat = getPrintedCardMat(mats, variant, padTex, 0xffffff, 1.05, 1.15);
    const padAccent = getPrintedCardMat(mats, `${variant}_hi`, padTex, 0xfff5e8, 1.05, 1.15);

    const trunk = new THREE.Mesh(P.roundTrunkGeo, mats.kraftDark);
    trunk.position.y = 0.56 * s;
    trunk.rotation.z = variant === 'huyang' ? 0.22 : 0.14;
    trunk.castShadow = true;
    inner.add(trunk);

    const isHuyang = variant === 'huyang';
    const tiers = isHuyang
      ? [
          { x: -0.44 * s, y: 1.12 * s, z: 0.20 * s, sc: 1.26, mat: padMat, lean: 0.34 },
          { x: 0.46 * s, y: 1.38 * s, z: -0.18 * s, sc: 1.22, mat: padAccent, lean: -0.36 },
          { x: -0.18 * s, y: 1.66 * s, z: -0.22 * s, sc: 1.18, mat: padAccent, lean: 0.18 },
          { x: 0.08 * s, y: 1.94 * s, z: 0.06 * s, sc: 1.34, mat: padMat, lean: -0.08 }
        ]
      : [
          { x: -0.34 * s, y: 1.18 * s, z: 0.14 * s, sc: 0.98, mat: padMat, lean: 0.32 },
          { x: 0.36 * s, y: 1.48 * s, z: -0.12 * s, sc: 0.92, mat: padAccent, lean: -0.36 },
          { x: -0.04 * s, y: 1.88 * s, z: 0.02 * s, sc: 1.12, mat: padMat, lean: 0.08 }
        ];
    tiers.forEach((tr, idx) => {
      const bough = new THREE.Mesh(P.gnarledBranchGeo, mats.kraftDark);
      bough.scale.set(0.65, 0.72, 0.65);
      bough.position.set(tr.x * 0.5, tr.y - 0.32 * s, tr.z * 0.5);
      bough.rotation.z = -tr.lean;
      inner.add(bough);

      const padA = new THREE.Mesh(P.cloudPadGeo, [tr.mat, mats.laserScorchedRim]);
      padA.scale.setScalar(tr.sc);
      padA.position.set(tr.x, tr.y, tr.z);
      padA.rotation.y = idx * 1.1 + r1;
      padA.castShadow = true;
      padA.receiveShadow = true;
      const padB = new THREE.Mesh(P.cloudPadGeo, [tr.mat, mats.laserScorchedRim]);
      padB.scale.setScalar(tr.sc * 0.88);
      padB.position.set(tr.x, tr.y - 0.02 * s, tr.z);
      padB.rotation.y = idx * 1.1 + r1 + Math.PI * 0.5;
      padB.castShadow = true;
      inner.add(padA, padB);
    });
    return group;
  }

  // Variant D: Snow-Laden Tibetan Plateau Crystal Cedar (Chapter IV signature!)
  if (variant === 'crystal_cedar') {
    const cedarMat = getPrintedCardMat(mats, 'crystal_cedar', getPrintedFoliageTexture('crystal_cedar'), 0xffffff, 0.82, 0.56);
    const cardA = new THREE.Mesh(P.crystalCedarGeo, [cedarMat, mats.laserScorchedRim]);
    cardA.position.z = -0.015 * s;
    cardA.castShadow = true;
    cardA.receiveShadow = true;
    const cardB = new THREE.Mesh(P.crystalCedarGeo, [cedarMat, mats.laserScorchedRim]);
    cardB.rotation.y = Math.PI / 2;
    cardB.position.x = -0.015 * s;
    cardB.castShadow = true;
    cardB.receiveShadow = true;
    inner.add(cardA, cardB);

    [1.12, 1.86, 2.62].forEach((ly, idx) => {
      const snow = new THREE.Mesh(P.snowLedgeGeo, mats.snowCap);
      const ledgeScale = 1.08 - idx * 0.24;
      snow.scale.set(ledgeScale, 0.72, ledgeScale);
      snow.position.y = ly * s;
      snow.rotation.y = idx * 0.6;
      snow.castShadow = true;
      inner.add(snow);
    });
    return group;
  }

  if (variant === 'ginkgo' || variant === 'sakura') {
    const foliageMat = getPrintedCardMat(mats, variant, getPrintedFoliageTexture(variant), 0xffffff, 1.12, 1.12);
    const trunk = new THREE.Mesh(P.roundTrunkGeo, mats.kraftDark);
    trunk.position.y = 0.58 * s;
    trunk.castShadow = true;
    inner.add(trunk);

    const cardA = new THREE.Mesh(P.roundCrownGeo, [foliageMat, mats.laserScorchedRim]);
    cardA.position.z = -0.015 * s;
    cardA.castShadow = true;
    cardA.receiveShadow = true;

    const cardB = new THREE.Mesh(P.roundCrownGeo, [foliageMat, mats.laserScorchedRim]);
    cardB.rotation.y = Math.PI / 2;
    cardB.position.x = -0.015 * s;
    cardB.castShadow = true;
    cardB.receiveShadow = true;

    inner.add(cardA, cardB);
    return group;
  }

  const conKey = (variant === 'moss' || variant === 'maple' || variant === 'frost') ? variant : 'pine';
  const foliageMat = getPrintedCardMat(mats, conKey, getPrintedFoliageTexture(conKey), 0xffffff, 0.78, 0.58);

  const cardA = new THREE.Mesh(P.coniferGeo, [foliageMat, mats.laserScorchedRim]);
  cardA.position.z = -0.015 * s;
  cardA.castShadow = true;
  cardA.receiveShadow = true;

  const cardB = new THREE.Mesh(P.coniferGeo, [foliageMat, mats.laserScorchedRim]);
  cardB.rotation.y = Math.PI / 2;
  cardB.position.x = -0.015 * s;
  cardB.castShadow = true;
  cardB.receiveShadow = true;
  inner.add(cardA, cardB);

  if (variant === 'frost') {
    const snowTip = new THREE.Mesh(P.snowTipGeo, mats.snowCap);
    snowTip.position.y = (3.05 - 0.30) * s;
    inner.add(snowTip);
  }

  return group;
}

// Halo-free Dainty Shepherd-Hook Vellum Street Lantern!
export function createStreetLantern(maps, mats, initiallyLit = false) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);
  const P = getPropProtos();

  addContactShadow(group, mats, 0.4, 0.4, 0.015, 0.4);

  const post = new THREE.Mesh(P.lampPostGeo, mats.kraftDark);
  post.position.y = 0.84;
  post.castShadow = true;
  group.add(post);

  const arm = new THREE.Mesh(P.lampArmGeo, mats.kraftDark);
  arm.position.set(0.17, 1.64, 0);
  arm.castShadow = true;
  group.add(arm);

  const cap = new THREE.Mesh(P.lampCapGeo, mats.kraftDark);
  cap.position.set(0.34, 1.52, 0);
  cap.rotation.y = Math.PI / 4;
  cap.castShadow = true;
  group.add(cap);

  const shadeMat = initiallyLit ? mats.glowingVellum : mats.unlitVellum;
  const shade = new THREE.Mesh(P.lampShadeGeo, shadeMat);
  shade.position.set(0.34, 1.35, 0);
  shade.rotation.y = Math.PI / 4;
  group.add(shade);

  outer.userData.isLit = initiallyLit;
  outer.userData.ignite = () => {
    if (outer.userData.isLit) return false;
    outer.userData.isLit = true;
    shade.material = mats.glowingVellum;
    return true;
  };

  return outer;
}

// Halo-free Dainty Bookmark Pull-Tab Mechanism!
export function createPullTabMechanism(maps, mats) {
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.05);
  outer.add(group);
  const P = getPropProtos();

  addContactShadow(group, mats, 1.05, 0.6, 0.012, 0.42);

  const sleeve = new THREE.Mesh(P.tabSleeveGeo, mats.snowCap);
  sleeve.position.y = 0.028;
  sleeve.receiveShadow = true;
  group.add(sleeve);

  const slider = new THREE.Group();
  const stripMesh = new THREE.Mesh(P.tabStripGeo, [mats.crimsonTab, mats.goldFoil]);
  stripMesh.rotation.x = -Math.PI / 2;
  stripMesh.position.y = 0.06;
  stripMesh.castShadow = true;
  stripMesh.receiveShadow = true;
  slider.add(stripMesh);

  for (let c = 0; c < 2; c++) {
    const chev = new THREE.Mesh(P.tabChevGeo, mats.goldFoil);
    chev.rotation.z = -Math.PI / 2;
    chev.position.set(-0.18 + c * 0.34, 0.075, 0);
    slider.add(chev);
  }

  const marker = new THREE.Mesh(P.tabMarkerGeo, mats.goldFoil);
  marker.position.set(0.62, 0.72, 0);
  marker.castShadow = true;
  group.add(slider, marker);

  outer.userData.pulled = false;
  outer.userData.pullProgress = 0;
  outer.userData.update = (dt, time) => {
    const target = outer.userData.pulled ? 1 : 0;
    outer.userData.pullProgress += (target - outer.userData.pullProgress) * Math.min(1, dt * 5.2);
    slider.position.x = outer.userData.pullProgress * 1.1;
    if (!outer.userData.pulled) {
      marker.visible = true;
      marker.position.y = 0.72 + Math.sin(time * 3.6) * 0.12;
      marker.rotation.y = time * 2.0;
    } else {
      marker.visible = false;
    }
  };

  return outer;
}

export function createUpdraftSpiral(mats) {
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE * 1.08);
  const P = getPropProtos();
  const ribbons = P.updraftRibbons.map((geo) => {
    const mesh = new THREE.Mesh(geo, P.updraftMat);
    group.add(mesh);
    return mesh;
  });

  group.userData.animate = (time, active = true) => {
    group.visible = active;
    if (!active) return;
    group.rotation.y = time * 2.2;
    ribbons.forEach((rb, idx) => {
      rb.position.y = Math.sin(time * 3.0 + idx * 2) * 0.16;
    });
  };

  return group;
}

// Halo-free Jewel-Like Folded Gold Origami Star Relic!
export function createOrigamiStarRelic(maps, mats) {
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  const P = getPropProtos();

  const star = new THREE.Mesh(P.starOuterGeo, mats.goldFoil);
  star.scale.set(1, 1.32, 1);
  star.castShadow = true;

  const innerStar = new THREE.Mesh(P.starInnerGeo, mats.snowCap);
  innerStar.rotation.y = Math.PI / 4;

  const ring = new THREE.Mesh(P.starRingGeo, mats.goldFoil);

  group.add(star, innerStar, ring);
  group.userData.animate = (time, seed = 0) => {
    group.rotation.y = time * 1.8 + seed;
    ring.rotation.x = time * 1.3 + seed;
    const bob = Math.sin(time * 3.1 + seed) * 0.10;
    star.position.y = bob;
    innerStar.position.y = bob;
    ring.position.y = bob;
  };
  return group;
}
