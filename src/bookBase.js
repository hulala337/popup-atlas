import * as THREE from 'three';

export const BOOK_WIDTH = 38;   // Crisp macro two-page spread width (X: -19 .. +19)
export const BOOK_DEPTH = 52;   // Crisp macro two-page spread depth (Z: -26 .. +26)

export function getBookArchY(x) {
  const nx = Math.min(1, Math.abs(x) / (BOOK_WIDTH * 0.5));
  const spineDip = -0.12 * Math.exp(-Math.pow(x / 1.6, 2));
  const pageArch = Math.sin(nx * Math.PI) * 0.18;
  return spineDip + pageArch;
}

export function createGrandAtlasBook(maps, mats) {
  const root = new THREE.Group();

  // 1. Antique Rosewood & Walnut Scholar's Desk (胡桃紫檀书案)
  const deskGeo = new THREE.PlaneGeometry(220, 220);
  deskGeo.rotateX(-Math.PI / 2);
  const deskMat = new THREE.MeshStandardMaterial({
    color: 0xc29e7a,
    map: maps.walnutMap,
    bumpMap: maps.walnutMap,
    bumpScale: 0.022,
    roughness: 0.72,
    metalness: 0.02
  });
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.y = -1.45;
  desk.receiveShadow = true;
  root.add(desk);

  // Clean soft contact shadow beneath hardcover book on light oak desk
  const bookDropGeo = new THREE.PlaneGeometry(BOOK_WIDTH + 6, BOOK_DEPTH + 6);
  bookDropGeo.rotateX(-Math.PI / 2);
  const bookDropMat = new THREE.MeshBasicMaterial({
    color: 0x5c4732,
    transparent: true,
    opacity: 0.28,
    depthWrite: false
  });
  const bookDrop = new THREE.Mesh(bookDropGeo, bookDropMat);
  bookDrop.position.y = -1.42;
  root.add(bookDrop);

  // 2. Song-Dynasty Celadon-Jade Brocade Hardcover Boards + Brass Clasps (天青织锦函套)
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x2d5c56,
    bumpMap: maps.paperBumpMap,
    bumpScale: 0.02,
    roughness: 0.80,
    metalness: 0.04
  });

  const boardW = BOOK_WIDTH * 0.5 + 1.3;
  const boardD = BOOK_DEPTH + 2.4;
  const boardGeo = new THREE.BoxGeometry(boardW, 0.28, boardD);

  const leftBoard = new THREE.Mesh(boardGeo, coverMat);
  leftBoard.position.set(-boardW * 0.5 - 0.2, -1.26, 0);
  leftBoard.castShadow = true;
  leftBoard.receiveShadow = true;
  root.add(leftBoard);

  const rightBoard = new THREE.Mesh(boardGeo, coverMat);
  rightBoard.position.set(boardW * 0.5 + 0.2, -1.26, 0);
  rightBoard.castShadow = true;
  rightBoard.receiveShadow = true;
  root.add(rightBoard);

  // Spine safely tucked below riverbed (-0.42)
  const spineGeo = new THREE.CylinderGeometry(0.65, 0.78, boardD + 0.3, 16, 1, false, 0, Math.PI);
  spineGeo.rotateZ(Math.PI / 2);
  spineGeo.rotateY(Math.PI / 2);
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0x1f4540,
    roughness: 0.76,
    metalness: 0.05
  });
  const spine = new THREE.Mesh(spineGeo, spineMat);
  spine.position.set(0, -1.32, 0);
  root.add(spine);

  // Delicate brass corner plates
  const cornerGeo = new THREE.BoxGeometry(1.5, 0.32, 1.5);
  [
    [-BOOK_WIDTH * 0.5 - 0.75, -BOOK_DEPTH * 0.5 - 0.45],
    [-BOOK_WIDTH * 0.5 - 0.75,  BOOK_DEPTH * 0.5 + 0.45],
    [ BOOK_WIDTH * 0.5 + 0.75, -BOOK_DEPTH * 0.5 - 0.45],
    [ BOOK_WIDTH * 0.5 + 0.75,  BOOK_DEPTH * 0.5 + 0.45]
  ].forEach(([cx, cz]) => {
    const corner = new THREE.Mesh(cornerGeo, mats.goldFoil);
    corner.position.set(cx, -1.25, cz);
    root.add(corner);
  });

  // 3. Crisp Stacked Milk-Ivory Page Strata
  const pageStackGroup = new THREE.Group();
  const strataCount = 12;
  for (let i = 0; i < strataCount; i++) {
    const t = i / (strataCount - 1);
    const y = -1.08 + t * 1.06;
    const inset = (1 - t) * 0.85;
    const w = BOOK_WIDTH + inset * 1.3;
    const d = BOOK_DEPTH + inset * 0.75;
    const shade = new THREE.Color().setHSL(0.102, 0.30, 0.79 + (i % 2 === 0 ? 0.025 : -0.015) + t * 0.05);
    const layerMat = new THREE.MeshStandardMaterial({
      color: shade,
      roughness: 0.88
    });
    const rimT = 1.65;
    const lrGeo = new THREE.BoxGeometry(rimT, 0.075, d);
    const lMesh = new THREE.Mesh(lrGeo, layerMat);
    lMesh.position.set(-w * 0.5 + rimT * 0.5, y, 0);
    lMesh.receiveShadow = true;
    lMesh.castShadow = true;
    pageStackGroup.add(lMesh);

    const rMesh = new THREE.Mesh(lrGeo, layerMat);
    rMesh.position.set(w * 0.5 - rimT * 0.5, y, 0);
    rMesh.receiveShadow = true;
    rMesh.castShadow = true;
    pageStackGroup.add(rMesh);

    const fbGeo = new THREE.BoxGeometry(w - rimT * 2, 0.075, rimT);
    const fMesh = new THREE.Mesh(fbGeo, layerMat);
    fMesh.position.set(0, y, d * 0.5 - rimT * 0.5);
    fMesh.receiveShadow = true;
    pageStackGroup.add(fMesh);

    const bMesh = new THREE.Mesh(fbGeo, layerMat);
    bMesh.position.set(0, y, -d * 0.5 + rimT * 0.5);
    bMesh.receiveShadow = true;
    pageStackGroup.add(bMesh);
  }
  root.add(pageStackGroup);

  // Coral-crimson silk bookmark ribbon draping onto honey-oak table
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.15, -0.1, BOOK_DEPTH * 0.5 - 0.4),
    new THREE.Vector3(0.85, -0.65, BOOK_DEPTH * 0.5 + 1.8),
    new THREE.Vector3(2.1, -1.38, BOOK_DEPTH * 0.5 + 4.2),
    new THREE.Vector3(1.6, -1.40, BOOK_DEPTH * 0.5 + 6.8)
  ]);
  const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 20, 0.2, 6, false);
  ribbonGeo.scale(1.6, 0.16, 1.0);
  const ribbon = new THREE.Mesh(ribbonGeo, mats.crimsonTab);
  ribbon.castShadow = true;
  root.add(ribbon);

  // 4. Delicate Miniature Sky Mobile (Slender Brass Arch + Dainty Paper Clouds + Tiny Origami Cranes)
  const skyMobile = new THREE.Group();

  const archPts = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const x = (u - 0.5) * (BOOK_WIDTH + 1.5);
    const y = Math.sin(u * Math.PI) * 12.8 - 0.4;
    const z = -7.5 + Math.cos(u * Math.PI * 2) * 1.6;
    archPts.push(new THREE.Vector3(x, y, z));
  }
  const wireGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 48, 0.024, 6, false);
  const wireMesh = new THREE.Mesh(wireGeo, mats.goldFoil);
  skyMobile.add(wireMesh);

  // Dainty Gilded Sun Medallion
  const sunDiscGroup = new THREE.Group();
  sunDiscGroup.position.set(-9.5, 10.2, -8.2);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.1, 6), mats.goldFoil);
  thread.position.y = 1.05;
  sunDiscGroup.add(thread);

  const discShape = new THREE.Shape();
  discShape.absarc(0, 0, 0.92, 0, Math.PI * 2, false);
  const discGeo = new THREE.ExtrudeGeometry(discShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015
  });
  const disc = new THREE.Mesh(discGeo, [mats.goldFoil, mats.cutEdgeRim]);
  disc.castShadow = true;
  sunDiscGroup.add(disc);
  skyMobile.add(sunDiscGroup);

  // Proportionally miniaturized Paper Clouds (kept framing outer margins so central river & paths stay clear!)
  const clouds = [];
  const cloudSpecs = [
    { x: -14.2, y: 9.0, z: -12.5, s: 0.66 },
    { x: -5.2,  y: 10.2, z: -15.0, s: 0.72 },
    { x: 6.8,   y: 9.8, z: -13.5, s: 0.64 },
    { x: 14.6,  y: 8.6, z: -8.0, s: 0.68 },
    { x: -14.8, y: 9.4, z: 1.5, s: 0.54 },
    { x: 15.0,  y: 9.4, z: 2.2, s: 0.56 }
  ];
  cloudSpecs.forEach((cs, idx) => {
    const cg = new THREE.Group();
    cg.position.set(cs.x, cs.y, cs.z);

    for (let layer = 0; layer < 2; layer++) {
      const sh = new THREE.Shape();
      sh.moveTo(-2.1, -0.42);
      sh.lineTo(2.1, -0.42);
      sh.absarc(1.4, 0.05, 0.68, -Math.PI * 0.4, Math.PI * 0.75, false);
      sh.absarc(0.32, 0.45, 0.96, -Math.PI * 0.15, Math.PI * 0.85, false);
      sh.absarc(-0.9, 0.2, 0.78, Math.PI * 0.1, Math.PI * 0.95, false);
      sh.absarc(-1.7, -0.08, 0.52, Math.PI * 0.2, Math.PI * 1.1, false);
      sh.closePath();

      const cGeo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012
      });
      const cMesh = new THREE.Mesh(
        cGeo,
        [layer === 0 ? mats.snowCap : mats.ivoryCard, mats.cutEdgeRim]
      );
      cMesh.position.set(layer * 0.14, -layer * 0.08, -layer * 0.18);
      cMesh.scale.setScalar(cs.s * (1 - layer * 0.12));
      cMesh.castShadow = cs.z < -9;
      cg.add(cMesh);
    }

    const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.8, 4), mats.goldFoil);
    cw.position.y = 1.5;
    cg.add(cw);

    skyMobile.add(cg);
    clouds.push({ group: cg, baseX: cs.x, baseY: cs.y, phase: idx * 1.37 });
  });

  // Dainty Miniature Origami Cranes
  const cranes = [];
  for (let i = 0; i < 9; i++) {
    const crane = new THREE.Group();
    const wingGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, 0.20,   0, 0, -0.20,   0.36, 0.07, -0.03
    ]);
    wingGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    wingGeo.computeVertexNormals();

    const rWing = new THREE.Mesh(wingGeo, mats.makeCard(0xffffff, { doubleSide: true }));
    const lWing = rWing.clone();
    lWing.scale.x = -1;
    rWing.castShadow = true;
    lWing.castShadow = true;

    const bodyGeo = new THREE.ConeGeometry(0.06, 0.44, 4);
    bodyGeo.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, mats.ivoryCard);
    crane.add(body, rWing, lWing);
    skyMobile.add(crane);

    cranes.push({
      group: crane,
      rWing,
      lWing,
      radius: 8.5 + (i % 3) * 3.8,
      height: 5.4 + (i % 4) * 1.1,
      speed: 0.28 + (i % 3) * 0.05,
      angle: (i / 9) * Math.PI * 2
    });
  }

  root.add(skyMobile);

  // 5. True 3D Curved 180° Page-Turn Spine Rig (deforming heavy 300gsm folio leaf)
  const leafCols = 28;
  const leafRows = 14;
  const leafHalfW = BOOK_WIDTH * 0.5 - 1.35;
  const leafDepth = BOOK_DEPTH - 2.6;
  const leafGeo = new THREE.BufferGeometry();
  const leafVertCount = (leafCols + 1) * (leafRows + 1);
  const leafPositions = new Float32Array(leafVertCount * 3);
  const leafUvs = new Float32Array(leafVertCount * 2);
  const leafIndices = [];

  for (let r = 0; r <= leafRows; r++) {
    const v = r / leafRows;
    for (let c = 0; c <= leafCols; c++) {
      const u = c / leafCols;
      const idx = r * (leafCols + 1) + c;
      leafPositions[idx * 3] = u * leafHalfW;
      leafPositions[idx * 3 + 1] = 0.09;
      leafPositions[idx * 3 + 2] = (v - 0.5) * leafDepth;
      leafUvs[idx * 2] = u * 0.5 + 0.5;
      leafUvs[idx * 2 + 1] = 1 - v;
    }
  }
  for (let r = 0; r < leafRows; r++) {
    for (let c = 0; c < leafCols; c++) {
      const a = r * (leafCols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (leafCols + 1) + c;
      const e = d + 1;
      leafIndices.push(a, d, b, b, d, e);
    }
  }
  leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPositions, 3));
  leafGeo.setAttribute('uv', new THREE.BufferAttribute(leafUvs, 2));
  leafGeo.setIndex(leafIndices);
  leafGeo.computeVertexNormals();

  const turningLeafMat = new THREE.MeshStandardMaterial({
    color: 0xfffcf5,
    map: maps.bookPageMap,
    bumpMap: maps.paperBumpMap,
    bumpScale: 0.015,
    roughness: 0.85,
    metalness: 0.01,
    side: THREE.DoubleSide
  });
  const turningLeaf = new THREE.Mesh(leafGeo, turningLeafMat);
  turningLeaf.castShadow = true;
  turningLeaf.receiveShadow = true;
  turningLeaf.visible = false;
  turningLeaf.frustumCulled = false;
  root.add(turningLeaf);

  let pageTurn = null; // { t, dur, dir, swapped, onMidpoint }

  function triggerPageTurn(dir = 1, onMidpoint = null) {
    pageTurn = {
      t: 0,
      dur: 0.94,
      dir: dir >= 0 ? 1 : -1,
      swapped: false,
      onMidpoint
    };
    turningLeaf.visible = true;
  }

  function updatePageTurn(dt) {
    if (!pageTurn) return 1.0;
    pageTurn.t = Math.min(1, pageTurn.t + Math.max(0, dt) / pageTurn.dur);
    const p = pageTurn.t;

    if (!pageTurn.swapped && p >= 0.46) {
      pageTurn.swapped = true;
      if (pageTurn.onMidpoint) pageTurn.onMidpoint();
    }

    // Smooth cubic S-curve for 180° spine rotation (0 -> PI for forward turn, PI -> 0 for reverse)
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const startAng = pageTurn.dir > 0 ? 0 : Math.PI;
    const endAng = pageTurn.dir > 0 ? Math.PI : 0;
    const spineTheta = startAng + (endAng - startAng) * ease;
    const flexBell = Math.sin(p * Math.PI);
    const lagDir = pageTurn.dir > 0 ? -1 : 1;

    const posAttr = leafGeo.attributes.position;
    const arr = posAttr.array;
    for (let r = 0; r <= leafRows; r++) {
      const v = r / leafRows;
      const z = (v - 0.5) * leafDepth;
      const zArch = (1 - Math.pow((v - 0.5) * 2, 2)) * flexBell * 0.34;

      for (let c = 0; c <= leafCols; c++) {
        const u = c / leafCols;
        const radius = u * leafHalfW;
        // Outer edge lags gracefully with organic cardstock stiffness, then snaps crisp & flat
        const theta = THREE.MathUtils.clamp(
          spineTheta + lagDir * flexBell * Math.pow(u, 1.38) * 0.52,
          0.01,
          Math.PI - 0.01
        );
        const x = Math.cos(theta) * radius;
        const y = 0.095 + Math.sin(theta) * radius * 0.88 + zArch * u;
        const idx = (r * (leafCols + 1) + c) * 3;
        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
      }
    }
    posAttr.needsUpdate = true;
    leafGeo.computeVertexNormals();

    // Global pop-up fold envelope: old page folds flat (0..0.42), new page pops upright (0.52..1.0)
    let foldEnvelope = 1.0;
    if (p < 0.42) {
      foldEnvelope = Math.max(0, 1 - p / 0.42);
    } else if (p < 0.54) {
      foldEnvelope = 0.0;
    } else {
      foldEnvelope = Math.min(1, (p - 0.54) / 0.46);
    }

    if (p >= 1) {
      turningLeaf.visible = false;
      pageTurn = null;
      return 1.0;
    }
    return foldEnvelope;
  }

  function update(time, anchorZ) {
    root.position.z = anchorZ;
    sunDiscGroup.rotation.y = Math.sin(time * 0.45) * 0.35;

    clouds.forEach((c) => {
      c.group.position.x = c.baseX + Math.sin(time * 0.28 + c.phase) * 0.55;
      c.group.position.y = c.baseY + Math.cos(time * 0.42 + c.phase) * 0.14;
    });

    cranes.forEach((cr, idx) => {
      const a = cr.angle + time * cr.speed;
      const nx = Math.cos(a) * cr.radius;
      const nz = Math.sin(a) * (cr.radius * 0.68) - 3;
      const ny = cr.height + Math.sin(time * 1.4 + idx) * 0.28;
      const prevPos = cr.group.position.clone();
      cr.group.position.set(nx, ny, nz);
      const vel = cr.group.position.clone().sub(prevPos);
      if (vel.lengthSq() > 0.00001) {
        cr.group.rotation.y = Math.atan2(vel.x, vel.z);
      }
      const flap = Math.sin(time * 7.5 + idx * 1.1) * 0.55;
      cr.rWing.rotation.z = flap;
      cr.lWing.rotation.z = -flap;
    });
  }

  return {
    root,
    update,
    triggerPageTurn,
    updatePageTurn,
    isTurningPage: () => !!pageTurn
  };
}
