import * as THREE from 'three';
import { MINI_SCALE, makeDieCutMesh, addContactShadow } from './models.js';

// Per-material-library cache so custom cardstock colors reuse Material instances across chunks
const paletteCache = new WeakMap();

function getMainArteryPalette(mats) {
  let pal = paletteCache.get(mats);
  if (pal) return pal;

  const mk = (hex, opts = {}) =>
    typeof mats.makeCard === 'function'
      ? mats.makeCard(hex, opts)
      : new THREE.MeshStandardMaterial({
          color: hex,
          roughness: opts.roughness ?? 0.88,
          metalness: opts.metalness ?? 0.01,
          side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
        });

  pal = {
    limestoneLight: mk(0xded8cc, { bumpScale: 0.015 }),
    limestoneMid: mk(0xc6c2b8, { bumpScale: 0.017 }),
    sandstoneWarm: mk(0xe9dec8, { bumpScale: 0.016 }),
    slateStone: mk(0x9fb0b8, { bumpScale: 0.018 }),
    riverStoneBlue: mk(0x889fa8, { bumpScale: 0.018 }),
    riverStoneWarm: mk(0xb7b3a8, { bumpScale: 0.017 }),
    coralTrim: mk(0xe2725b, { bumpScale: 0.015 }),
    celadonTrim: mk(0x6fb39a, { bumpScale: 0.015 }),
    mintSagePad: mk(0x95cfb3, { bumpScale: 0.015 }),
    mintSageDeep: mk(0x7ac09d, { bumpScale: 0.016 }),
    lilyPadGreen: mk(0x76b88c, { bumpScale: 0.015 }),
    lilyVeinMint: mk(0x9ed9b1, { bumpScale: 0.012 }),
    koiCoral: mk(0xe86b52, { bumpScale: 0.014 }),
    heronBeak: mk(0xe58d4e, { bumpScale: 0.012 }),
    lotusPink: mk(0xf4b2bd, { bumpScale: 0.014, doubleSide: true }),
    lotusSnow: mk(0xffffff, { bumpScale: 0.012, doubleSide: true }),
    parasolCoral: mk(0xf2957a, { bumpScale: 0.015, doubleSide: true }),
    parasolCeladon: mk(0x82c7b0, { bumpScale: 0.015, doubleSide: true }),
    awningCoral: mk(0xe06a54, { bumpScale: 0.016 }),
    slateWell: mk(0xa8b2b6, { bumpScale: 0.018 })
  };

  paletteCache.set(mats, pal);
  return pal;
}

function enableShadows(obj, cast = true, receive = true) {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
  return obj;
}

function createWildflowerTuft(mats, pal, seed = 0, scale = 1.0) {
  const tuft = new THREE.Group();
  const petalChoices = [mats.sakuraPink, mats.ginkgoGold, pal.coralTrim, pal.celadonTrim];
  const baseIdx = Math.abs(Math.floor(seed));

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + seed * 0.6;
    const dist = 0.09 * scale;

    const leaf = enableShadows(
      new THREE.Mesh(new THREE.DodecahedronGeometry(0.085 * scale, 0), mats.pineMoss)
    );
    leaf.scale.set(1.25, 0.55, 1.0);
    leaf.position.set(Math.cos(a) * dist, 0.04 * scale, Math.sin(a) * dist);
    leaf.rotation.y = a;
    tuft.add(leaf);

    const bloom = enableShadows(
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.058 * scale, 0),
        petalChoices[(baseIdx + i) % petalChoices.length]
      )
    );
    bloom.scale.set(1.0, 0.72, 1.0);
    bloom.position.set(Math.cos(a) * dist * 1.15, 0.105 * scale, Math.sin(a) * dist * 1.15);
    bloom.rotation.y = a + 0.4;
    tuft.add(bloom);
  }

  return tuft;
}

// ============================================================================
// 1. CROSSROADS TIMBER SIGNPOST (十字路标木牌)
// ============================================================================
export function createCrossroadsSignpost(mats, variant = 0) {
  const pal = getMainArteryPalette(mats);
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 0.72, 0.72, 0.012, 0.44);

  // Stepped octagonal limestone-paper plinth
  const basePlinth = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.49, 0.11, 8), pal.limestoneMid)
  );
  basePlinth.position.y = 0.055;
  group.add(basePlinth);

  const baseRim = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.016, 8), mats.cutEdgeRim)
  );
  baseRim.position.y = 0.112;
  group.add(baseRim);

  const upperPlinth = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.11, 8), pal.limestoneLight)
  );
  upperPlinth.position.y = 0.17;
  group.add(upperPlinth);

  const plinthCollar = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.08, 6), mats.kraftMid)
  );
  plinthCollar.position.y = 0.265;
  group.add(plinthCollar);

  // Main hexagonal timber post
  const post = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.084, 1.72, 6), mats.kraftDark)
  );
  post.position.y = 1.08;
  group.add(post);

  // Brass finial cap
  const finialCollar = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.092, 0.045, 8), mats.goldFoil)
  );
  finialCollar.position.y = 1.955;
  const finialOrb = enableShadows(
    new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), mats.goldFoil)
  );
  finialOrb.position.y = 2.045;
  const finialTip = enableShadows(
    new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 6), mats.goldFoil)
  );
  finialTip.position.y = 2.155;
  group.add(finialCollar, finialOrb, finialTip);

  // Build crisp die-cut arrow plaque silhouette (pointing +X)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.15, -0.105);
  arrowShape.lineTo(0.48, -0.105);
  arrowShape.lineTo(0.70, 0);
  arrowShape.lineTo(0.48, 0.105);
  arrowShape.lineTo(-0.15, 0.105);
  arrowShape.lineTo(-0.10, 0);
  arrowShape.closePath();

  const trimShape = new THREE.Shape();
  trimShape.moveTo(0.36, -0.082);
  trimShape.lineTo(0.47, -0.082);
  trimShape.lineTo(0.64, 0);
  trimShape.lineTo(0.47, 0.082);
  trimShape.lineTo(0.36, 0.082);
  trimShape.lineTo(0.48, 0);
  trimShape.closePath();

  const v = Math.abs(Math.floor(variant));
  const plaqueConfigs = [
    { y: 1.72, rotY: 0.24 + v * 0.45, tiltZ: 0.03, trimMat: pal.coralTrim },
    { y: 1.46, rotY: -1.42 + v * 0.35, tiltZ: -0.025, trimMat: pal.celadonTrim },
    { y: 1.20, rotY: 2.18 + v * 0.4, tiltZ: 0.02, trimMat: v % 2 === 0 ? pal.coralTrim : pal.celadonTrim }
  ];

  const barGeo = new THREE.BoxGeometry(0.34, 0.013, 0.008);
  const subBarGeo = new THREE.BoxGeometry(0.24, 0.010, 0.008);
  const rivetGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.236, 6);

  plaqueConfigs.forEach((cfg, idx) => {
    const holder = new THREE.Group();
    holder.position.y = cfg.y;
    holder.rotation.y = cfg.rotY;
    holder.rotation.z = cfg.tiltZ;

    const band = enableShadows(new THREE.Mesh(rivetGeo, mats.goldFoil));
    holder.add(band);

    const plaque = makeDieCutMesh(arrowShape, 0.034, mats.ivoryCard, mats.cutEdgeRim, 0.008);
    plaque.position.z = -0.017;
    holder.add(plaque);

    // Dual-sided colored directional chevron inlay & scored calligraphy lines
    [-1, 1].forEach((side) => {
      const trim = makeDieCutMesh(trimShape, 0.008, cfg.trimMat, mats.cutEdgeRim, 0.002);
      trim.position.z = side > 0 ? 0.023 : -0.031;
      holder.add(trim);

      const line1 = new THREE.Mesh(barGeo, mats.laserScorchedRim);
      line1.position.set(0.14, 0.028, side * 0.028);
      const line2 = new THREE.Mesh(subBarGeo, mats.kraftMid);
      line2.position.set(0.11, -0.025, side * 0.028);
      holder.add(line1, line2);
    });

    // Subtle colored tail-tab accent on back notch
    const tailTab = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.044), idx === 1 ? mats.ivoryCard : cfg.trimMat)
    );
    tailTab.position.set(-0.11, 0, 0);
    holder.add(tailTab);

    group.add(holder);
  });

  // Pastel wildflower tufts clustered cleanly around plinth base
  const tuftA = createWildflowerTuft(mats, pal, v + 1.2, 1.05);
  tuftA.position.set(0.36, 0.01, 0.26);
  const tuftB = createWildflowerTuft(mats, pal, v + 3.7, 0.85);
  tuftB.position.set(-0.34, 0.01, -0.22);
  group.add(tuftA, tuftB);

  return outer;
}

// ============================================================================
// 2. LAYERED DIE-CUT PAPER RIVER ISLET (河心叠纸翠洲)
// ============================================================================
function buildOrigamiHeron(mats, pal) {
  const heron = new THREE.Group();

  // Two slender stilt legs
  const legGeo = new THREE.CylinderGeometry(0.008, 0.007, 0.17, 5);
  [-0.022, 0.022].forEach((lx) => {
    const leg = enableShadows(new THREE.Mesh(legGeo, mats.kraftDark));
    leg.position.set(lx, 0.085, 0);
    heron.add(leg);
  });

  // Sleek folded origami diamond torso
  const body = enableShadows(new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.snowCap));
  body.scale.set(0.75, 0.72, 1.65);
  body.position.set(0, 0.20, 0);
  body.rotation.x = -0.18;
  heron.add(body);

  // Two crisp folded paper wings mirrored cleanly from spine
  const wingShapeR = new THREE.Shape();
  wingShapeR.moveTo(0, 0);
  wingShapeR.lineTo(0.14, 0.05);
  wingShapeR.lineTo(0.06, -0.06);
  wingShapeR.closePath();

  const wingShapeL = new THREE.Shape();
  wingShapeL.moveTo(0, 0);
  wingShapeL.lineTo(-0.06, -0.06);
  wingShapeL.lineTo(-0.14, 0.05);
  wingShapeL.closePath();

  [-1, 1].forEach((side) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.036, 0.22, -0.01);
    wingPivot.rotation.z = -side * 0.22;
    const wing = makeDieCutMesh(
      side > 0 ? wingShapeR : wingShapeL,
      0.010,
      mats.ivoryCard,
      mats.cutEdgeRim,
      0.003
    );
    wing.rotation.y = side * (Math.PI * 0.38);
    wingPivot.add(wing);
    heron.add(wingPivot);
  });

  // Graceful S-curved slender neck + folded crest head + coral-ochre beak
  const neckLower = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.14, 5), mats.snowCap)
  );
  neckLower.position.set(0, 0.29, 0.095);
  neckLower.rotation.x = 0.45;
  heron.add(neckLower);

  const neckUpper = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.13, 5), mats.snowCap)
  );
  neckUpper.position.set(0, 0.38, 0.115);
  neckUpper.rotation.x = -0.25;
  heron.add(neckUpper);

  const head = enableShadows(new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), mats.snowCap));
  head.scale.set(0.8, 0.85, 1.35);
  head.position.set(0, 0.445, 0.11);
  heron.add(head);

  const beak = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.075, 4), pal.heronBeak));
  beak.rotation.x = Math.PI * 0.56;
  beak.position.set(0, 0.44, 0.17);
  heron.add(beak);

  // Tail fold feather
  const tail = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.11, 4), mats.ivoryCard));
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.18, -0.14);
  heron.add(tail);

  return heron;
}

function buildMiniatureBonsaiPine(mats, seed = 0) {
  const bonsai = new THREE.Group();

  // Windswept curving S-bend trunk
  const lean = ((Math.abs(Math.floor(seed)) % 2 === 0) ? 1 : -1) * 0.16;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean * 0.9, 0.22, 0.05),
    new THREE.Vector3(-lean * 0.55, 0.46, -0.04),
    new THREE.Vector3(lean * 0.35, 0.68, 0.02)
  ]);
  const trunk = enableShadows(
    new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.046, 6, false), mats.kraftDark)
  );
  bonsai.add(trunk);

  const rootFlare = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.095, 0.10, 6), mats.kraftDark)
  );
  rootFlare.position.y = 0.05;
  bonsai.add(rootFlare);

  // 3 asymmetrical scalloped cloud-pad foliage tiers (die-cut cardstock pads)
  const makeBonsaiPad = (rx, rz, depth, mat) => {
    const padShape = new THREE.Shape();
    padShape.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    const pad = makeDieCutMesh(padShape, depth, mat, mats.cutEdgeRim, 0.012);
    pad.rotation.x = -Math.PI / 2;
    return pad;
  };

  const pads = [
    { x: lean * 1.4, y: 0.36, z: 0.07, rx: 0.24, rz: 0.18, d: 0.06, mat: mats.pineDeep },
    { x: -lean * 1.0, y: 0.52, z: -0.06, rx: 0.21, rz: 0.16, d: 0.055, mat: mats.pineMoss },
    { x: lean * 0.35, y: 0.72, z: 0.02, rx: 0.28, rz: 0.21, d: 0.065, mat: mats.pineDeep }
  ];

  pads.forEach((p, idx) => {
    // Slim twig branch to lower asymmetrical pads
    if (idx < 2) {
      const bCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(p.x * 0.25, p.y - 0.05, p.z * 0.25),
        new THREE.Vector3(p.x * 0.85, p.y + 0.01, p.z * 0.85)
      ]);
      const branch = enableShadows(
        new THREE.Mesh(new THREE.TubeGeometry(bCurve, 4, 0.020, 5, false), mats.kraftMid)
      );
      bonsai.add(branch);
    }

    const padMesh = makeBonsaiPad(p.rx, p.rz, p.d, p.mat);
    padMesh.position.set(p.x, p.y, p.z);
    bonsai.add(padMesh);

    const crownCap = makeBonsaiPad(p.rx * 0.65, p.rz * 0.65, p.d * 0.75, mats.pineMoss);
    crownCap.position.set(p.x + (idx % 2 === 0 ? 0.02 : -0.02), p.y + p.d + 0.008, p.z);
    bonsai.add(crownCap);
  });

  return bonsai;
}

export function createRiverIslet(mats, seed = 0) {
  const pal = getMainArteryPalette(mats);
  const group = new THREE.Group();

  // Overall footprint ~ 1.35 (Z) x 0.85 (X) world units, sitting cleanly on -0.36 riverbed
  // and rising ~0.18 world units above water level.
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-0.34, -0.44);
  lowerShape.bezierCurveTo(-0.44, -0.18, -0.42, 0.26, -0.24, 0.54);
  lowerShape.bezierCurveTo(-0.08, 0.70, 0.16, 0.68, 0.30, 0.44);
  lowerShape.bezierCurveTo(0.45, 0.18, 0.43, -0.24, 0.26, -0.52);
  lowerShape.bezierCurveTo(0.10, -0.70, -0.20, -0.66, -0.34, -0.44);
  lowerShape.closePath();

  // Lower pad: base reaches -0.015 (resting solidly on -0.38 bed when placed at -0.36), top at +0.098
  const lowerPad = makeDieCutMesh(lowerShape, 0.093, pal.mintSagePad, mats.cutEdgeRim, 0.010);
  lowerPad.rotation.x = -Math.PI / 2;
  lowerPad.position.y = -0.005;
  group.add(lowerPad);

  // Upper stepped warm-ivory cardstock pad (top reaches ~ +0.182 above base)
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.22, -0.30);
  upperShape.bezierCurveTo(-0.30, -0.10, -0.28, 0.18, -0.14, 0.36);
  upperShape.bezierCurveTo(-0.02, 0.47, 0.14, 0.44, 0.22, 0.26);
  upperShape.bezierCurveTo(0.30, 0.08, 0.28, -0.18, 0.16, -0.35);
  upperShape.bezierCurveTo(0.05, -0.46, -0.12, -0.44, -0.22, -0.30);
  upperShape.closePath();

  const upperPad = makeDieCutMesh(upperShape, 0.068, mats.parchmentWarm, mats.cutEdgeRim, 0.008);
  upperPad.rotation.x = -Math.PI / 2;
  upperPad.position.set(-0.02, 0.106, -0.05);
  group.add(upperPad);

  // 2 smooth faceted paper river stones nestled on the stepped shore
  const stoneA = enableShadows(
    new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), pal.riverStoneBlue)
  );
  stoneA.scale.set(1.22, 0.62, 0.96);
  stoneA.position.set(0.16, 0.12, 0.28);
  stoneA.rotation.y = 0.45 + seed * 0.5;
  group.add(stoneA);

  const stoneB = enableShadows(
    new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), pal.riverStoneWarm)
  );
  stoneB.scale.set(1.15, 0.68, 0.90);
  stoneB.position.set(0.04, 0.20, 0.18);
  stoneB.rotation.y = -0.7 + seed * 0.3;
  group.add(stoneB);

  // Miniature asymmetrical bonsai pine perched on the upper ivory terrace
  const bonsai = buildMiniatureBonsaiPine(mats, seed);
  bonsai.scale.setScalar(MINI_SCALE * 1.15);
  bonsai.position.set(-0.05, 0.18, -0.14);
  bonsai.rotation.y = (seed % 3) * 0.65;
  group.add(bonsai);

  // Tiny standing white origami heron/crane on the mint-sage foreshore
  const heron = buildOrigamiHeron(mats, pal);
  heron.scale.setScalar(MINI_SCALE * 1.1);
  heron.position.set(-0.12, 0.096, 0.47);
  heron.rotation.y = 0.48 + (seed % 2) * 0.35;
  group.add(heron);

  // Gentle miniature river-grass blades beside the stones
  const reed = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), pal.mintSageDeep));
  reed.position.set(0.24, 0.145, 0.16);
  reed.rotation.z = -0.12;
  group.add(reed);

  return group;
}

// ============================================================================
// 3. WATER-SURFACE LOTUS & KOI CLUSTER (折纸睡莲与跃水锦鲤)
// ============================================================================
function buildOrigamiLotus(mats, pal, isPink = true) {
  const lotus = new THREE.Group();
  const petalMat = isPink ? pal.lotusPink : pal.lotusSnow;
  const innerMat = isPink ? pal.lotusSnow : pal.lotusPink;

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(0.028, 0.036, 0, 0.088);
  petalShape.quadraticCurveTo(-0.028, 0.036, 0, 0);

  // Outer 6 petals
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = makeDieCutMesh(petalShape, 0.005, petalMat, mats.cutEdgeRim, 0.002);
    const holder = new THREE.Group();
    holder.rotation.y = a;
    petal.rotation.x = -0.92;
    petal.position.set(0, 0.005, -0.002);
    holder.add(petal);
    lotus.add(holder);
  }

  // Inner 5 steeper cupped petals
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.32;
    const petal = makeDieCutMesh(petalShape, 0.004, innerMat, mats.cutEdgeRim, 0.0015);
    petal.scale.setScalar(0.74);
    const holder = new THREE.Group();
    holder.rotation.y = a;
    petal.rotation.x = -0.46;
    petal.position.set(0, 0.012, -0.002);
    holder.add(petal);
    lotus.add(holder);
  }

  const stamen = enableShadows(
    new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), mats.ginkgoGold),
    false,
    true
  );
  stamen.position.y = 0.026;
  lotus.add(stamen);

  return lotus;
}

function buildOrigamiKoi(mats, pal) {
  const koi = new THREE.Group();

  // Coral-colored faceted head & upper torso (facing +Z)
  const head = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.095, 4), pal.koiCoral));
  head.rotation.x = Math.PI / 2;
  head.rotation.z = Math.PI / 4;
  head.scale.set(0.85, 1.0, 0.72);
  head.position.z = 0.042;
  koi.add(head);

  // Milk-white origami Kohaku saddle band
  const mid = enableShadows(new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.snowCap));
  mid.scale.set(0.76, 0.68, 1.25);
  mid.position.z = -0.01;
  koi.add(mid);

  // Tiny side pectoral fins
  [-1, 1].forEach((side) => {
    const fin = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.048, 3), mats.snowCap));
    fin.rotation.z = side * Math.PI * 0.46;
    fin.rotation.y = side * -0.45;
    fin.scale.set(0.35, 1.0, 0.85);
    fin.position.set(side * 0.028, -0.004, 0.016);
    koi.add(fin);
  });

  // Articulated tail pivot for smooth swimming wag
  const tailPivot = new THREE.Group();
  tailPivot.position.z = -0.042;

  const rearBody = enableShadows(
    new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.068, 4), pal.koiCoral)
  );
  rearBody.rotation.x = -Math.PI / 2;
  rearBody.rotation.z = Math.PI / 4;
  rearBody.scale.set(0.72, 1.0, 0.78);
  rearBody.position.z = -0.03;
  tailPivot.add(rearBody);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.055, 0.038);
  tailShape.lineTo(-0.035, 0);
  tailShape.lineTo(-0.055, -0.038);
  tailShape.closePath();

  const tailFin = makeDieCutMesh(tailShape, 0.004, mats.ivoryCard, mats.cutEdgeRim, 0.001);
  tailFin.rotation.y = -Math.PI / 2;
  tailFin.position.set(0.002, 0, -0.058);
  tailPivot.add(tailFin);

  koi.add(tailPivot);
  return { koi, tailPivot };
}

export function createLotusAndKoiCluster(mats, seed = 0) {
  const pal = getMainArteryPalette(mats);
  const group = new THREE.Group();

  // Positioned relative to water surface (y = 0) within ~1.1 world unit footprint
  // Three lily pads grouped in a natural crescent, leaving an open clear pool for the 2 koi
  const padSpecs = [
    { x: -0.23, z: -0.14, r: 0.19, rotY: 0.6 + seed * 0.4, lotus: true, pink: true },
    { x: -0.06, z: 0.22, r: 0.155, rotY: -1.1 + seed * 0.5, lotus: true, pink: false },
    { x: -0.36, z: 0.16, r: 0.125, rotY: 2.2 + seed * 0.3, lotus: false }
  ];

  const padMeshes = [];
  padSpecs.forEach((ps, idx) => {
    const padGroup = new THREE.Group();
    padGroup.position.set(ps.x, 0.004 + idx * 0.0015, ps.z);
    padGroup.rotation.y = ps.rotY;

    const notch = 0.34;
    const padShape = new THREE.Shape();
    padShape.moveTo(0, 0);
    padShape.absarc(0, 0, ps.r, notch, Math.PI * 2 - notch, false);
    padShape.lineTo(0, 0);
    padShape.closePath();

    const padMesh = makeDieCutMesh(padShape, 0.011, pal.lilyPadGreen, mats.cutEdgeRim, 0.003);
    padMesh.rotation.x = -Math.PI / 2;
    padGroup.add(padMesh);

    // Subtle radial mint vein creases on lily pad
    for (let v = 0; v < 4; v++) {
      const va = 0.75 + v * 1.25;
      const vein = new THREE.Mesh(
        new THREE.BoxGeometry(ps.r * 0.72, 0.003, 0.006),
        pal.lilyVeinMint
      );
      vein.position.set(Math.cos(va) * ps.r * 0.38, 0.014, -Math.sin(va) * ps.r * 0.38);
      vein.rotation.y = va;
      padGroup.add(vein);
    }

    if (ps.lotus) {
      const blossom = buildOrigamiLotus(mats, pal, ps.pink);
      blossom.position.set(ps.r * 0.12, 0.015, 0);
      blossom.scale.setScalar(ps.pink ? 1.05 : 0.92);
      padGroup.add(blossom);
    }

    group.add(padGroup);
    padMeshes.push({ padGroup, baseY: padGroup.position.y, phase: idx * 1.8 + seed });
  });

  // 2 tiny curved coral-and-white origami koi fish circling gracefully in the open water crescent
  const koiItems = [0, 1].map((idx) => {
    const built = buildOrigamiKoi(mats, pal);
    group.add(built.koi);
    return {
      koi: built.koi,
      tailPivot: built.tailPivot,
      centerX: idx === 0 ? 0.26 : 0.27,
      centerZ: idx === 0 ? -0.02 : 0.0,
      rx: idx === 0 ? 0.20 : 0.12,
      rz: idx === 0 ? 0.24 : 0.15,
      speed: idx === 0 ? 0.92 : -1.08,
      phase: seed * 1.3 + idx * Math.PI
    };
  });

  group.userData.animate = (time) => {
    for (let i = 0; i < padMeshes.length; i++) {
      const p = padMeshes[i];
      p.padGroup.position.y = p.baseY + Math.sin(time * 1.6 + p.phase) * 0.0035;
      p.padGroup.rotation.z = Math.sin(time * 1.2 + p.phase) * 0.025;
    }

    for (let i = 0; i < koiItems.length; i++) {
      const k = koiItems[i];
      const angle = time * k.speed + k.phase;
      const dir = k.speed >= 0 ? 1 : -1;
      const cx = k.centerX + Math.cos(angle) * k.rx;
      const cz = k.centerZ + Math.sin(angle) * k.rz;

      const leapWave = Math.sin(time * 2.2 + k.phase * 1.7);
      const bobY = 0.008 + Math.max(-0.006, leapWave * 0.026);
      const pitch = Math.cos(time * 2.2 + k.phase * 1.7) * 0.22;

      k.koi.position.set(cx, bobY, cz);
      // Tangent heading along ellipse
      const tx = -Math.sin(angle) * k.rx * dir;
      const tz = Math.cos(angle) * k.rz * dir;
      k.koi.rotation.y = Math.atan2(tx, tz);
      k.koi.rotation.x = -pitch;
      k.tailPivot.rotation.y = Math.sin(time * 6.4 + k.phase) * 0.30;
    }
  };

  // Initialize starting pose so frame 0 looks crisp even before first animate tick
  group.userData.animate(0);
  return group;
}

// ============================================================================
// 4. STONE QUAY PLAZA & ROOFED WELL COURTYARD (青石河埠头与微缩石井庭院)
// ============================================================================
function buildStoneWell(mats, pal) {
  const well = new THREE.Group();

  // Stepped circular limestone apron
  const apron = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.055, 8), pal.limestoneLight)
  );
  apron.position.y = 0.027;
  well.add(apron);

  // Octagonal stone well curb
  const curb = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.37, 0.38, 8), pal.slateWell)
  );
  curb.position.y = 0.23;
  well.add(curb);

  const coping = enableShadows(
    new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.052, 6, 8), mats.ivoryCard)
  );
  coping.rotation.x = Math.PI / 2;
  coping.position.y = 0.43;
  well.add(coping);

  // Recessed crystal-teal water surface inside the well
  const wellWater = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 8), mats.riverStrata[3]),
    false,
    true
  );
  wellWater.position.y = 0.32;
  well.add(wellWater);

  // Twin timber canopy posts
  [-0.34, 0.34].forEach((px) => {
    const post = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.84, 0.058), mats.kraftDark));
    post.position.set(px, 0.78, 0);
    well.add(post);
  });

  // Windlass axle + brass crank + hanging rope + miniature wooden bucket
  const axle = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.78, 8), mats.kraftMid)
  );
  axle.rotation.z = Math.PI / 2;
  axle.position.y = 0.90;
  well.add(axle);

  const crankArm = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), mats.goldFoil));
  crankArm.position.set(0.41, 0.85, 0);
  const crankHandle = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 6), mats.kraftDark)
  );
  crankHandle.rotation.z = Math.PI / 2;
  crankHandle.position.set(0.45, 0.79, 0);
  well.add(crankArm, crankHandle);

  const rope = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 5), mats.kraftLight)
  );
  rope.position.set(0, 0.75, 0);
  well.add(rope);

  const bucket = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.16, 8), mats.kraftMid)
  );
  bucket.position.set(0, 0.57, 0);
  const bucketBand = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.109, 0.104, 0.025, 8), mats.goldFoil)
  );
  bucketBand.position.set(0, 0.61, 0);
  well.add(bucket, bucketBand);

  // Pitched die-cut terracotta-paper well roof
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.48, 0);
  gableShape.lineTo(0, 0.34);
  gableShape.lineTo(0.48, 0);
  gableShape.lineTo(0.40, -0.04);
  gableShape.lineTo(0, 0.25);
  gableShape.lineTo(-0.40, -0.04);
  gableShape.closePath();

  const gableRoof = makeDieCutMesh(gableShape, 0.64, mats.roofTerracotta, mats.cutEdgeRim, 0.010);
  gableRoof.position.set(0, 1.15, -0.32);
  well.add(gableRoof);

  const ridgeBeam = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.70), mats.ivoryCard));
  ridgeBeam.position.set(0, 1.49, 0);
  well.add(ridgeBeam);

  return well;
}

function buildMarketAwning(mats, pal) {
  const stall = new THREE.Group();

  // Wooden stall counter & display jars
  const counterBase = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.48), mats.kraftMid)
  );
  counterBase.position.set(0, 0.18, 0.04);
  const counterTop = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.055, 0.56), mats.ivoryCard)
  );
  counterTop.position.set(0, 0.38, 0.05);
  stall.add(counterBase, counterTop);

  // Tiny ceramic / spice vessels on counter
  const jarA = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.14, 7), mats.roofSlate));
  jarA.position.set(-0.32, 0.47, 0.08);
  const jarB = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.11, 7), mats.ginkgoGold)
  );
  jarB.position.set(-0.14, 0.455, 0.12);
  const tray = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.20), mats.kraftLight));
  tray.position.set(0.24, 0.42, 0.06);
  stall.add(jarA, jarB, tray);

  // 4 slender frame posts (rear taller than front for sloped canopy)
  const postPos = [
    [-0.56, 1.24, -0.22],
    [0.56, 1.24, -0.22],
    [-0.56, 0.96, 0.28],
    [0.56, 0.96, 0.28]
  ];
  postPos.forEach(([px, h, pz]) => {
    const post = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.052, h, 0.052), mats.kraftDark));
    post.position.set(px, h * 0.5, pz);
    stall.add(post);
  });

  // Folded paper market awning in alternating coral & snow stripes
  const stripeCount = 7;
  const totalW = 1.26;
  const stripeW = totalW / stripeCount;

  const scallopShape = new THREE.Shape();
  scallopShape.moveTo(stripeW * 0.48, 0);
  scallopShape.lineTo(-stripeW * 0.48, 0);
  scallopShape.lineTo(-stripeW * 0.48, -0.09);
  scallopShape.absarc(0, -0.09, stripeW * 0.48, Math.PI, Math.PI * 2, false);
  scallopShape.closePath();

  for (let i = 0; i < stripeCount; i++) {
    const sx = -totalW * 0.5 + (i + 0.5) * stripeW;
    const isCoral = i % 2 === 0;
    const mat = isCoral ? pal.awningCoral : mats.snowCap;
    const pleatY = isCoral ? 0.018 : 0.0;

    const slat = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(stripeW + 0.008, 0.032, 0.74), mat));
    slat.position.set(sx, 1.12 + pleatY, 0.08);
    slat.rotation.x = 0.44;
    stall.add(slat);

    // Crisp scalloped front paper valence tab
    const valance = makeDieCutMesh(scallopShape, 0.018, mat, mats.cutEdgeRim, 0.004);
    valance.position.set(sx, 0.96 + pleatY * 0.4, 0.40);
    stall.add(valance);
  }

  // Tiny crimson banner tab hanging from right front post
  const banner = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.14), mats.crimsonTab));
  banner.position.set(0.61, 0.78, 0.28);
  stall.add(banner);

  return stall;
}

function buildBarrelAndCratePair(mats, pal) {
  const props = new THREE.Group();

  // Miniature bulged wooden barrel with brass/dark hoops
  const barrel = new THREE.Group();
  const body = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.135, 0.34, 8), mats.kraftMid));
  body.position.y = 0.17;
  const bulge = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.18, 8), mats.kraftMid)
  );
  bulge.position.y = 0.17;
  barrel.add(body, bulge);

  [0.08, 0.26].forEach((hy) => {
    const hoop = enableShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.158, 0.024, 8), mats.kraftDark));
    hoop.position.y = hy;
    barrel.add(hoop);
  });
  props.add(barrel);

  // Miniature framed wooden crate + terracotta amphora beside it
  const crate = new THREE.Group();
  crate.position.set(0.42, 0, -0.06);
  crate.rotation.y = 0.28;

  const crateCore = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), mats.kraftLight));
  crateCore.position.y = 0.13;
  crate.add(crateCore);

  const frameTop = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.036, 0.31), mats.kraftDark));
  frameTop.position.y = 0.245;
  const frameBot = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.036, 0.31), mats.kraftDark));
  frameBot.position.y = 0.018;
  crate.add(frameTop, frameBot);

  const pot = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.14, 7), pal.coralTrim)
  );
  pot.position.set(0.02, 0.33, -0.02);
  crate.add(pot);

  props.add(crate);
  return props;
}

export function createStoneQuayPlaza(mats, variant = 0) {
  const pal = getMainArteryPalette(mats);
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 1.95, 1.55, 0.012, 0.45);

  // Rounded sandstone-ivory courtyard deck
  const deckShape = new THREE.Shape();
  const hw = 1.55;
  const hd = 0.96;
  const r = 0.18;
  deckShape.moveTo(-hw + r, -hd);
  deckShape.lineTo(hw - r, -hd);
  deckShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  deckShape.lineTo(hw, hd - r);
  deckShape.quadraticCurveTo(hw, hd, hw - r, hd);
  deckShape.lineTo(-hw + r, hd);
  deckShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  deckShape.lineTo(-hw, -hd + r);
  deckShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  deckShape.closePath();

  const deck = makeDieCutMesh(deckShape, 0.085, pal.sandstoneWarm, mats.cutEdgeRim, 0.012);
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.012, -0.15);
  group.add(deck);

  // Subtle staggered flagstone pavers across the courtyard
  const paverSpecs = [
    [-0.95, -0.62, 0.62, 0.42, true],
    [-0.22, -0.58, 0.58, 0.40, false],
    [0.52, -0.64, 0.66, 0.38, true],
    [-0.45, 0.18, 0.68, 0.44, false],
    [0.34, 0.26, 0.56, 0.38, true]
  ];
  paverSpecs.forEach(([px, pz, pw, pd, ivory]) => {
    const paver = enableShadows(
      new THREE.Mesh(
        new THREE.BoxGeometry(pw, 0.018, pd),
        ivory ? mats.ivoryCard : pal.limestoneLight
      )
    );
    paver.position.set(px, 0.114, pz);
    group.add(paver);
  });

  // Stepped ivory & limestone riverside quay landing ledges along +Z edge
  const buildStepShape = (w, d) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, -d * 0.5);
    sh.lineTo(w * 0.5, -d * 0.5);
    sh.lineTo(w * 0.5, d * 0.5);
    sh.lineTo(-w * 0.5, d * 0.5);
    sh.closePath();
    return sh;
  };

  const step1 = makeDieCutMesh(buildStepShape(2.45, 0.36), 0.062, mats.ivoryCard, mats.cutEdgeRim, 0.009);
  step1.rotation.x = -Math.PI / 2;
  step1.position.set(0, 0.009, 0.94);
  group.add(step1);

  const step2 = makeDieCutMesh(buildStepShape(2.05, 0.30), 0.038, pal.limestoneLight, mats.cutEdgeRim, 0.008);
  step2.rotation.x = -Math.PI / 2;
  step2.position.set(0, 0.008, 1.24);
  group.add(step2);

  // Twin mooring bollards with coiled rope rings flanking quay steps
  [-0.98, 0.98].forEach((bx) => {
    const bollard = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.28, 7), mats.kraftDark)
    );
    bollard.position.set(bx, 0.22, 0.72);
    const cap = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.04, 7), mats.ivoryCard)
    );
    cap.position.set(bx, 0.36, 0.72);
    const ropeCoil = enableShadows(
      new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 5, 10), mats.kraftLight)
    );
    ropeCoil.rotation.x = Math.PI / 2;
    ropeCoil.position.set(bx, 0.14, 0.72);
    group.add(bollard, cap, ropeCoil);
  });

  const flip = Math.abs(Math.floor(variant)) % 2 === 0 ? 1 : -1;

  // Roofed miniature stone well on one side
  const well = buildStoneWell(mats, pal);
  well.position.set(-0.78 * flip, 0.105, -0.18);
  well.rotation.y = flip * 0.18;
  group.add(well);

  // Coral & snow striped folded paper market awning on opposite side
  const awning = buildMarketAwning(mats, pal);
  awning.position.set(0.76 * flip, 0.105, -0.32);
  awning.rotation.y = -flip * 0.14;
  group.add(awning);

  // 2 miniature wooden barrels/crates near quay steps
  const barrels = buildBarrelAndCratePair(mats, pal);
  barrels.position.set(0.18 * flip, 0.105, 0.44);
  barrels.rotation.y = -0.22 * flip;
  group.add(barrels);

  return outer;
}

// ============================================================================
// 5. ROADSIDE MILESTONE, SLATTED BENCH & PASTEL PARASOL (里程碑、长椅与折纸遮阳伞)
// ============================================================================
export function createMilestoneAndBench(mats, seed = 0) {
  const pal = getMainArteryPalette(mats);
  const outer = new THREE.Group();
  const group = new THREE.Group();
  group.scale.setScalar(MINI_SCALE);
  outer.add(group);

  addContactShadow(group, mats, 1.38, 0.72, 0.012, 0.42);

  // 1. Stone-paper milestone marker on left side
  const milestone = new THREE.Group();
  milestone.position.set(-0.78, 0, 0.04);

  const mBase = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.34), pal.limestoneMid)
  );
  mBase.position.y = 0.045;
  const mBaseTop = enableShadows(
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.28), mats.ivoryCard)
  );
  mBaseTop.position.y = 0.10;
  milestone.add(mBase, mBaseTop);

  const steleShape = new THREE.Shape();
  steleShape.moveTo(-0.18, 0);
  steleShape.lineTo(0.18, 0);
  steleShape.lineTo(0.16, 0.62);
  steleShape.absarc(0, 0.62, 0.16, 0, Math.PI, false);
  steleShape.closePath();

  const stele = makeDieCutMesh(steleShape, 0.095, mats.parchmentWarm, mats.cutEdgeRim, 0.012);
  stele.position.set(0, 0.11, -0.047);
  milestone.add(stele);

  // Vermilion seal & engraved distance lines on front/back
  [-1, 1].forEach((side) => {
    const seal = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.012), mats.crimsonTab);
    seal.position.set(0, 0.62, side * 0.056);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.008), mats.kraftDark);
    bar1.position.set(0, 0.44, side * 0.055);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.014, 0.008), mats.kraftMid);
    bar2.position.set(0, 0.36, side * 0.055);
    milestone.add(seal, bar1, bar2);
  });

  const mossTuft = createWildflowerTuft(mats, pal, seed + 2.5, 0.72);
  mossTuft.position.set(-0.22, 0.01, 0.16);
  milestone.add(mossTuft);
  group.add(milestone);

  // 2. Dainty slatted wooden rest bench
  const bench = new THREE.Group();
  bench.position.set(0.30, 0, 0.06);

  [-0.50, 0.50].forEach((lx) => {
    const frontLeg = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), mats.kraftDark));
    frontLeg.position.set(lx, 0.17, 0.17);
    const backLeg = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.76, 0.05), mats.kraftDark));
    backLeg.position.set(lx, 0.38, -0.18);
    backLeg.rotation.x = -0.10;
    const armSupport = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.40), mats.kraftMid));
    armSupport.position.set(lx, 0.48, 0.0);
    const frontArmPost = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.16, 0.042), mats.kraftDark));
    frontArmPost.position.set(lx, 0.41, 0.17);
    const crossBar = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.36), mats.kraftDark));
    crossBar.position.set(lx, 0.32, 0);
    bench.add(frontLeg, backLeg, armSupport, frontArmPost, crossBar);
  });

  // 3 seat slats
  [-0.12, 0, 0.12].forEach((sz, idx) => {
    const slat = enableShadows(
      new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.032, 0.095),
        idx === 1 ? mats.kraftMid : mats.kraftLight
      )
    );
    slat.position.set(0, 0.355, sz);
    bench.add(slat);
  });

  // 2 angled backrest slats
  [0.54, 0.69].forEach((by) => {
    const backSlat = enableShadows(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.095, 0.032), mats.kraftLight));
    backSlat.position.set(0, by, -0.19 - (by - 0.54) * 0.10);
    backSlat.rotation.x = -0.10;
    bench.add(backSlat);
  });
  group.add(bench);

  // 3. Tilted pastel paper parasol (coral-apricot or celadon-mint with thin radial ribs)
  const parasolGroup = new THREE.Group();
  parasolGroup.position.set(0.98, 0, -0.34);

  const standBase = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.11, 8), pal.limestoneMid)
  );
  standBase.position.y = 0.055;
  const standCollar = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.07, 8), mats.ivoryCard)
  );
  standCollar.position.y = 0.14;
  parasolGroup.add(standBase, standCollar);

  const polePivot = new THREE.Group();
  polePivot.position.y = 0.12;
  polePivot.rotation.z = 0.22; // tilts gracefully over the bench
  polePivot.rotation.x = 0.12;

  const pole = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.48, 6), mats.kraftDark)
  );
  pole.position.y = 0.74;
  polePivot.add(pole);

  const isCoral = Math.abs(Math.floor(seed)) % 2 === 0;
  const canopyMat = isCoral ? pal.parasolCoral : pal.parasolCeladon;
  const ribCount = 10;
  const canopyRadius = 0.76;
  const canopyHeight = 0.25;

  const canopy = enableShadows(
    new THREE.Mesh(new THREE.ConeGeometry(canopyRadius, canopyHeight, ribCount, 1, true), canopyMat)
  );
  canopy.position.y = 1.38;
  polePivot.add(canopy);

  // Thin radial bamboo/ivory ribs underneath + crisp white cut-paper rim edge
  const ribLen = Math.hypot(canopyRadius, canopyHeight) * 0.98;
  const ribAngle = Math.atan2(canopyHeight, canopyRadius);
  const ribGeo = new THREE.BoxGeometry(0.016, 0.016, ribLen);
  const rimSegLen = 2 * canopyRadius * Math.sin(Math.PI / ribCount) * 1.02;
  const rimSegGeo = new THREE.BoxGeometry(rimSegLen, 0.018, 0.018);

  for (let i = 0; i < ribCount; i++) {
    const a = (i / ribCount) * Math.PI * 2;
    const ribHolder = new THREE.Group();
    ribHolder.position.y = 1.50;
    ribHolder.rotation.y = a;

    const rib = enableShadows(new THREE.Mesh(ribGeo, mats.ivoryCard), false, false);
    rib.rotation.x = ribAngle;
    rib.position.set(0, -canopyHeight * 0.5 - 0.01, canopyRadius * 0.5);
    ribHolder.add(rib);
    polePivot.add(ribHolder);

    // Crisp pure milk-white cardstock perimeter rim segment along each faceted edge
    const midA = ((i + 0.5) / ribCount) * Math.PI * 2;
    const edgeR = canopyRadius * Math.cos(Math.PI / ribCount);
    const rimSeg = enableShadows(new THREE.Mesh(rimSegGeo, mats.cutEdgeRim));
    rimSeg.position.set(Math.sin(midA) * edgeR, 1.255, Math.cos(midA) * edgeR);
    rimSeg.rotation.y = midA;
    polePivot.add(rimSeg);
  }

  // Central hub collar + brass finial tip on parasol apex
  const innerHub = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 8), mats.kraftMid)
  );
  innerHub.position.y = 1.34;
  const apexCap = enableShadows(new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.09, 8), mats.goldFoil));
  apexCap.position.y = 1.545;
  polePivot.add(innerHub, apexCap);

  parasolGroup.add(polePivot);
  group.add(parasolGroup);

  return outer;
}
