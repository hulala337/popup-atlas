import * as THREE from 'three';
import { makeDieCutMesh, addContactShadow, poolGeo } from './models.js';
import { createFlutteringButterflies } from './atmosphere.js';

// ============================================================================
// alcoveRewards.js — 3D consequences of the secret-alcove mini-games
//  • WishBoatFleet : origami wish boats ride the 3-tier falls, follow the paper
//                    rill into the main river, drift downstream and finally
//                    unfold into white cranes that fly off the page.
//  • Leaf boats    : bamboo-leaf boats released from the bamboo grove.
//  • CraneFlock    : transient origami crane flights.
//  • Persistent props attached to alcove pop-up pivots (omikuji rope knots,
//    tethered paper kite, honey jars & butterflies, storybook lectern,
//    floating completion markers).
// ============================================================================

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Shared tiny geometries (module-level, never disposed — tiny & reused)
// ---------------------------------------------------------------------------
let SHARED = null;
function shared(mats) {
  if (SHARED) return SHARED;

  // Classic origami boat hull (side profile trapezoid) — forward axis +Z after rotation
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.26, 0.11);
  hullShape.lineTo(0.26, 0.11);
  hullShape.lineTo(0.15, 0.0);
  hullShape.lineTo(-0.15, 0.0);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    curveSegments: 2
  });
  hullGeo.translate(0, 0, -0.065);
  hullGeo.rotateY(-Math.PI / 2);

  // Bamboo-leaf boat (folded leaf with pointed ends)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(-0.26, 0.05);
  leafShape.quadraticCurveTo(0, -0.03, 0.26, 0.05);
  leafShape.lineTo(0.2, 0.03);
  leafShape.quadraticCurveTo(0, 0.0, -0.2, 0.03);
  leafShape.closePath();
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.07,
    bevelEnabled: false,
    curveSegments: 6
  });
  leafGeo.translate(0, 0, -0.035);
  leafGeo.rotateY(-Math.PI / 2);

  // Crane parts
  const craneBody = new THREE.ConeGeometry(0.035, 0.26, 4);
  craneBody.rotateX(Math.PI / 2);
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0.11, 0, 0, -0.09, 0.22, 0.04, -0.02
  ]), 3));
  wing.computeVertexNormals();
  const craneNeck = new THREE.ConeGeometry(0.014, 0.12, 3);
  craneNeck.rotateX(-Math.PI / 3.2);

  const candleCup = new THREE.CylinderGeometry(0.03, 0.024, 0.04, 6);
  const knotGeo = new THREE.BoxGeometry(0.06, 0.018, 0.028);
  const markerGeo = new THREE.OctahedronGeometry(0.075, 0);
  const ringGeo = new THREE.TorusGeometry(0.11, 0.008, 4, 18);
  const splashGeo = new THREE.TetrahedronGeometry(0.03, 0);

  const craneMat = mats.makeCard(0xffffff, { doubleSide: true, noSeason: true });
  const leafMat = mats.makeCard(0x7ec28e, { doubleSide: true, noSeason: true });

  SHARED = {
    hullGeo: poolGeo(hullGeo),
    leafGeo: poolGeo(leafGeo),
    craneBody: poolGeo(craneBody),
    wing: poolGeo(wing),
    craneNeck: poolGeo(craneNeck),
    candleCup: poolGeo(candleCup),
    knotGeo: poolGeo(knotGeo),
    markerGeo: poolGeo(markerGeo),
    ringGeo: poolGeo(ringGeo),
    splashGeo: poolGeo(splashGeo),
    craneMat,
    leafMat
  };
  return SHARED;
}

// Sail texture: triangle of washi paper with a vermilion brush character
function makeSailTexture(char, paperHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.beginPath();
  g.moveTo(64, 4);
  g.lineTo(122, 124);
  g.lineTo(6, 124);
  g.closePath();
  g.fillStyle = paperHex;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = '#ffffff';
  g.stroke();
  g.fillStyle = '#c8473b';
  g.font = '700 54px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(char, 64, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCrane(mats) {
  const S = shared(mats);
  const g = new THREE.Group();
  const body = new THREE.Mesh(S.craneBody, S.craneMat);
  const neck = new THREE.Mesh(S.craneNeck, S.craneMat);
  neck.position.set(0, 0.04, 0.12);
  const rw = new THREE.Mesh(S.wing, S.craneMat);
  const lw = new THREE.Mesh(S.wing, S.craneMat);
  lw.scale.x = -1;
  [body, neck, rw, lw].forEach((m) => {
    m.castShadow = true;
  });
  g.add(body, neck, rw, lw);
  g.userData.rw = rw;
  g.userData.lw = lw;
  return g;
}

// ============================================================================
// CraneFlock — transient crane flights (rewards & boat finales)
// ============================================================================
export class CraneFlock {
  constructor(scene, mats) {
    this.scene = scene;
    this.mats = mats;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.items = [];
  }

  spawn(origin, count = 3, opts = {}) {
    const { spread = 0.6, lift = 1.0, duration = 4.6, drift = new THREE.Vector3(0.4, 0, -1.2) } = opts;
    for (let i = 0; i < count; i++) {
      const crane = buildCrane(this.mats);
      crane.position.copy(origin).add(new THREE.Vector3(
        (Math.random() - 0.5) * spread,
        Math.random() * 0.15,
        (Math.random() - 0.5) * spread
      ));
      crane.scale.setScalar(0.001);
      this.group.add(crane);
      this.items.push({
        mesh: crane,
        age: -i * 0.18,
        dur: duration + Math.random() * 1.2,
        start: crane.position.clone(),
        vel: new THREE.Vector3(
          drift.x + (Math.random() - 0.5) * 0.8,
          (1.1 + Math.random() * 0.5) * lift,
          drift.z + (Math.random() - 0.5) * 0.6
        ),
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.6
      });
    }
  }

  update(dt, time) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age += dt;
      if (it.age < 0) continue;
      const t = it.age / it.dur;
      if (t >= 1) {
        this.group.remove(it.mesh);
        this.items.splice(i, 1);
        continue;
      }
      const a = it.age;
      const p = it.mesh.position;
      p.set(
        it.start.x + it.vel.x * a + Math.sin(a * 1.6 + it.phase) * 0.35,
        it.start.y + it.vel.y * a + Math.sin(a * 3.1 + it.phase) * 0.06,
        it.start.z + it.vel.z * a + Math.cos(a * 1.3 + it.phase) * 0.3
      );
      const appear = Math.min(1, it.age / 0.35);
      const vanish = t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1;
      it.mesh.scale.setScalar(Math.max(0.001, appear * vanish * 1.15));
      it.mesh.rotation.y = Math.atan2(it.vel.x, it.vel.z) + Math.sin(a + it.phase) * 0.3 + it.spin * a * 0.2;
      it.mesh.rotation.z = Math.sin(a * 1.6 + it.phase) * 0.25;
      const flap = Math.sin(time * 9 + it.phase) * 0.7;
      it.mesh.userData.rw.rotation.z = flap;
      it.mesh.userData.lw.rotation.z = -flap;
    }
  }
}

// ============================================================================
// WishBoatFleet — origami wish boats & bamboo-leaf boats
// ============================================================================
export class WishBoatFleet {
  /**
   * @param river { getRiverCenterX(z), getRiverHalfWidth(z) }
   */
  constructor(scene, mats, audio, river, cranes) {
    this.scene = scene;
    this.mats = mats;
    this.audio = audio;
    this.river = river;
    this.cranes = cranes;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.boats = [];
    this.splashes = [];
  }

  _buildWishBoat(char, paperHex) {
    const S = shared(this.mats);
    const g = new THREE.Group();
    const hullMat = this.mats.makeCard(new THREE.Color(paperHex).getHex(), { doubleSide: true, noSeason: true });
    const hull = new THREE.Mesh(S.hullGeo, [hullMat, this.mats.cutEdgeRim]);
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);

    const tex = makeSailTexture(char, paperHex);
    const sailMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.35,
      roughness: 0.86,
      metalness: 0.0
    });
    const sailGeo = new THREE.PlaneGeometry(0.2, 0.2);
    const sailA = new THREE.Mesh(sailGeo, sailMat);
    sailA.position.set(0.012, 0.2, 0);
    sailA.rotation.y = Math.PI / 2;
    const sailB = new THREE.Mesh(sailGeo, sailMat);
    sailB.position.set(-0.012, 0.2, 0);
    sailB.rotation.y = -Math.PI / 2;
    sailA.castShadow = true;
    g.add(sailA, sailB);

    // Tiny warm vellum candle cup at the stern (soft emissive paper, no halo)
    const candle = new THREE.Mesh(S.candleCup, this.mats.glowingVellum);
    candle.position.set(0, 0.13, -0.17);
    g.add(candle);

    g.userData.disposables = [hullMat, tex, sailMat, sailGeo];
    return g;
  }

  _buildLeafBoat() {
    const S = shared(this.mats);
    const g = new THREE.Group();
    const leaf = new THREE.Mesh(S.leafGeo, [S.leafMat, this.mats.cutEdgeRim]);
    leaf.castShadow = true;
    g.add(leaf);
    g.userData.disposables = [];
    return g;
  }

  _splashAt(pos, count = 6) {
    const S = shared(this.mats);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(S.splashGeo, i % 2 === 0 ? this.mats.snowCap : this.mats.riverStrata[0]);
      m.position.copy(pos);
      this.group.add(m);
      const a = Math.random() * Math.PI * 2;
      this.splashes.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * 0.6, 0.9 + Math.random() * 0.6, Math.sin(a) * 0.6),
        age: 0,
        dur: 0.6 + Math.random() * 0.3
      });
    }
  }

  /**
   * Launch a wish boat down the waterfall.
   * record.cascadePoints / record.rillPoints are world-space Vector3 arrays.
   */
  launchFromWaterfall(record, wish, paperHex = '#ffffff') {
    const mesh = this._buildWishBoat(wish?.char || '愿', paperHex);
    mesh.scale.setScalar(0.001);
    this.group.add(mesh);
    let cascadePts = record.cascadePoints;
    if (!cascadePts || cascadePts.length < 2) {
      // Fallback (e.g. debug launch): glide from the alcove straight onto the river bank
      const z = record.z ?? 0;
      const bank = this.river.getRiverCenterX(z) + this.river.getRiverHalfWidth(z) + 0.2;
      cascadePts = [new THREE.Vector3(record.x ?? bank + 1, 0.6, z), new THREE.Vector3(bank, 0.1, z)];
    }
    const cascade = new THREE.CatmullRomCurve3(cascadePts.map((p) => p.clone()), false, 'centripetal');
    const rill = record.rillPoints && record.rillPoints.length > 1
      ? new THREE.CatmullRomCurve3(record.rillPoints.map((p) => p.clone()), false, 'centripetal')
      : null;
    this.boats.push({
      kind: 'wish',
      mesh,
      phase: 'cascade',
      u: 0,
      age: 0,
      cascade,
      cascadeLen: cascade.getLength(),
      rill,
      rillLen: rill ? rill.getLength() : 0,
      lateral: (Math.random() - 0.5) * 0.5,
      wobble: Math.random() * Math.PI * 2,
      lastDrop: 0,
      riverZ: 0,
      riverX: 0,
      yaw: 0,
      finale: 0
    });
    if (this.audio) this.audio.splash(0.08, 0.5);
  }

  /** Release several leaf boats onto the main river near z. */
  launchLeafBoats(z, count = 4) {
    for (let i = 0; i < count; i++) {
      const mesh = this._buildLeafBoat();
      const zz = z + (Math.random() - 0.5) * 1.6 + i * 0.35;
      mesh.position.set(
        this.river.getRiverCenterX(zz) + (Math.random() - 0.5) * this.river.getRiverHalfWidth(zz) * 0.9,
        -0.33,
        zz
      );
      mesh.scale.setScalar(0.001);
      this.group.add(mesh);
      this.boats.push({
        kind: 'leaf',
        mesh,
        phase: 'river',
        age: -i * 0.25,
        riverZ: zz,
        lateral: (mesh.position.x - this.river.getRiverCenterX(zz)),
        wobble: Math.random() * Math.PI * 2,
        yaw: Math.random() * Math.PI,
        finale: 0
      });
    }
    if (this.audio) this.audio.splash(0.06, 0.4);
  }

  _disposeBoat(b) {
    this.group.remove(b.mesh);
    (b.mesh.userData.disposables || []).forEach((d) => d.dispose && d.dispose());
  }

  update(dt, time, anchorZ) {
    for (let i = this.boats.length - 1; i >= 0; i--) {
      const b = this.boats[i];
      b.age += dt;
      if (b.age < 0) continue;
      const m = b.mesh;
      const grow = Math.min(1, b.age / 0.5);

      if (b.phase === 'cascade') {
        // Ride the three tiers: slower on pools, quick on the drops
        const speed = 0.5 + Math.max(0, -(b.cascade.getTangentAt(Math.min(0.999, b.u)).y)) * 1.6;
        b.u = Math.min(1, b.u + (dt * speed) / Math.max(0.5, b.cascadeLen));
        b.cascade.getPointAt(b.u, _v);
        b.cascade.getTangentAt(Math.min(0.999, b.u), _v2);
        m.position.copy(_v);
        m.position.y += 0.03 + Math.sin(time * 4 + b.wobble) * 0.01;
        m.rotation.y = Math.atan2(_v2.x, _v2.z) + Math.sin(time * 1.7 + b.wobble) * 0.35;
        m.rotation.x = THREE.MathUtils.clamp(-_v2.y * 0.9, -0.7, 0.7);
        m.scale.setScalar(Math.max(0.001, grow));
        // Splash at every steep drop landing
        if (_v2.y < -0.55 && b.age - b.lastDrop > 0.6) {
          b.lastDrop = b.age;
          b.pendingSplash = true;
        } else if (b.pendingSplash && _v2.y > -0.2) {
          b.pendingSplash = false;
          this._splashAt(m.position, 7);
          if (this.audio) this.audio.splash(0.07, 0.35);
        }
        if (b.u >= 1) {
          b.phase = b.rill ? 'rill' : 'river';
          b.u = 0;
          if (!b.rill) {
            b.riverZ = m.position.z;
          }
        }
      } else if (b.phase === 'rill') {
        b.u = Math.min(1, b.u + (dt * 0.75) / Math.max(0.5, b.rillLen));
        b.rill.getPointAt(b.u, _v);
        b.rill.getTangentAt(Math.min(0.999, b.u), _v2);
        m.position.copy(_v);
        m.position.y += 0.035 + Math.sin(time * 3.4 + b.wobble) * 0.008;
        m.rotation.y = Math.atan2(_v2.x, _v2.z) + Math.sin(time * 1.3 + b.wobble) * 0.4;
        m.rotation.x = 0;
        m.scale.setScalar(1);
        if (b.u >= 1) {
          b.phase = 'drop';
          b.dropT = 0;
          b.dropFrom = m.position.clone();
          b.riverZ = m.position.z - 0.25;
          b.lateral = this.river.getRiverHalfWidth(b.riverZ) * 0.35;
        }
      } else if (b.phase === 'drop') {
        // Little spill from the paper rill lip down onto the main river
        b.dropT = Math.min(1, b.dropT + dt * 1.8);
        const tx = this.river.getRiverCenterX(b.riverZ) + b.lateral;
        m.position.set(
          THREE.MathUtils.lerp(b.dropFrom.x, tx, b.dropT),
          THREE.MathUtils.lerp(b.dropFrom.y, -0.33, b.dropT * b.dropT) + Math.sin(b.dropT * Math.PI) * 0.12,
          THREE.MathUtils.lerp(b.dropFrom.z, b.riverZ, b.dropT)
        );
        m.rotation.x = Math.sin(b.dropT * Math.PI) * 0.5;
        if (b.dropT >= 1) {
          b.phase = 'river';
          this._splashAt(m.position, 8);
          if (this.audio) this.audio.splash(0.08, 0.45);
        }
      } else if (b.phase === 'river') {
        // Drift downstream (toward the unread pages, -Z) with gentle meander & spin
        const speed = b.kind === 'wish' ? 1.05 : 0.9;
        b.riverZ -= speed * dt;
        const hw = this.river.getRiverHalfWidth(b.riverZ);
        const lat = THREE.MathUtils.clamp(b.lateral + Math.sin(time * 0.5 + b.wobble) * 0.25, -hw * 0.75, hw * 0.75);
        m.position.set(
          this.river.getRiverCenterX(b.riverZ) + lat,
          -0.33 + Math.sin(time * 2.2 + b.wobble) * 0.012,
          b.riverZ
        );
        b.yaw += dt * 0.35 * Math.sin(time * 0.3 + b.wobble);
        m.rotation.y = Math.PI + b.yaw + Math.sin(time * 0.8 + b.wobble) * 0.9;
        m.rotation.x = Math.sin(time * 1.9 + b.wobble) * 0.05;
        m.rotation.z = Math.cos(time * 1.6 + b.wobble) * 0.06;
        if (b.kind === 'leaf') m.scale.setScalar(Math.max(0.001, grow));

        const relZ = b.riverZ - anchorZ;
        const tooFar = relZ < -18.5 || relZ > 21;
        const tooOld = b.age > (b.kind === 'wish' ? 95 : 45);
        if (tooFar || tooOld) {
          b.phase = 'finale';
          b.finale = 0;
          if (b.kind === 'wish' && this.cranes && !tooFar) {
            // Fold into a crane and take flight (only if still visible)
            this.cranes.spawn(m.position.clone().add(new THREE.Vector3(0, 0.2, 0)), 1, { lift: 1.2 });
          }
        }
      } else if (b.phase === 'finale') {
        b.finale += dt;
        const k = Math.max(0, 1 - b.finale / 0.8);
        m.scale.setScalar(Math.max(0.001, k));
        m.position.y += dt * (b.kind === 'wish' ? 0.5 : -0.1);
        m.rotation.y += dt * 4;
        if (b.finale >= 0.8) {
          this._disposeBoat(b);
          this.boats.splice(i, 1);
        }
      }
    }

    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i];
      s.age += dt;
      s.vel.y -= 4.2 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += dt * 6;
      s.mesh.scale.setScalar(Math.max(0.001, 1 - s.age / s.dur));
      if (s.age >= s.dur) {
        this.group.remove(s.mesh);
        this.splashes.splice(i, 1);
      }
    }
  }

  get activeWishCount() {
    return this.boats.filter((b) => b.kind === 'wish').length;
  }
}

// ============================================================================
// Paper rill geometry (tributary stream from the falls to the main river)
// ============================================================================
export function buildRillStrip(points, width, y) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const segs = 40;
  const pos = [];
  const uv = [];
  const idx = [];
  const tan = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, p);
    curve.getTangentAt(t, tan);
    const nx = -tan.z;
    const nz = tan.x;
    const len = Math.hypot(nx, nz) || 1;
    // Gentle organic width variation, tapering at the spring
    const w = width * (0.72 + 0.28 * Math.min(1, t * 4)) * (1 + Math.sin(t * 17.0) * 0.06);
    pos.push(p.x + (nx / len) * w * 0.5, y, p.z + (nz / len) * w * 0.5);
    pos.push(p.x - (nx / len) * w * 0.5, y, p.z - (nz / len) * w * 0.5);
    uv.push(0, t * 6, 1, t * 6);
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function createPaperRill(points, mats, clippedMats) {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(buildRillStrip(points, 0.62, 0.066), clippedMats.rim);
  const bank = new THREE.Mesh(buildRillStrip(points, 0.52, 0.071), clippedMats.bank);
  const water = new THREE.Mesh(buildRillStrip(points, 0.3, 0.077), clippedMats.water);
  [rim, bank, water].forEach((m) => {
    m.receiveShadow = true;
  });
  group.add(rim, bank, water);

  // Tiny white paper ripple dashes along the rill
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const dashGeo = new THREE.BoxGeometry(0.03, 0.006, 0.16);
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    const p = curve.getPointAt(t);
    const tg = curve.getTangentAt(t);
    const d = new THREE.Mesh(dashGeo, clippedMats.rim);
    d.position.set(p.x + (i % 2 ? 0.05 : -0.05), 0.081, p.z);
    d.rotation.y = Math.atan2(tg.x, tg.z);
    group.add(d);
  }
  return group;
}

// ============================================================================
// Persistent alcove props
// ============================================================================

// Floating completion marker: coral paper diamond (unfinished) → gold folded star (finished)
export function createAlcoveMarker(mats) {
  const S = shared(mats);
  const g = new THREE.Group();
  const gem = new THREE.Mesh(S.markerGeo, mats.crimsonTab);
  gem.scale.set(1, 1.35, 1);
  gem.castShadow = true;
  const ring = new THREE.Mesh(S.ringGeo, mats.cutEdgeRim);
  ring.rotation.x = Math.PI / 2;
  g.add(gem, ring);
  g.userData.gem = gem;
  g.userData.ring = ring;
  g.userData.setDone = (done) => {
    gem.material = done ? mats.goldFoil : mats.crimsonTab;
    ring.visible = !done;
    g.userData.done = done;
  };
  g.userData.animate = (time, seed = 0) => {
    const bob = Math.sin(time * 2.2 + seed) * 0.05;
    gem.position.y = bob;
    gem.rotation.y = time * (g.userData.done ? 0.6 : 1.6) + seed;
    ring.position.y = bob - 0.02;
    ring.rotation.z = time * 0.8;
    const s = g.userData.done ? 0.72 : 1;
    gem.scale.set(s, 1.35 * s, s);
  };
  return g;
}

// Omikuji rope frame: two timber posts and a straw rope where fortunes are tied
export function createOmikujiRope(mats) {
  const S = shared(mats);
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.45, 0.16, 0.012, 0.32);
  const postGeo = new THREE.BoxGeometry(0.035, 0.42, 0.035);
  [-0.38, 0.38].forEach((x) => {
    const post = new THREE.Mesh(postGeo, mats.kraftDark);
    post.position.set(x, 0.21, 0);
    post.castShadow = true;
    g.add(post);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), mats.crimsonTab);
    cap.position.set(x, 0.43, 0);
    g.add(cap);
  });
  [0.36, 0.26].forEach((y) => {
    const ropePts = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      ropePts.push(new THREE.Vector3(-0.38 + u * 0.76, y - Math.sin(u * Math.PI) * 0.035, 0));
    }
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 14, 0.007, 4, false),
      mats.kraftLight
    );
    g.add(rope);
  });
  const knots = [];
  g.userData.setKnots = (n) => {
    while (knots.length < Math.min(n, 14)) {
      const k = knots.length;
      const row = k % 2;
      const slot = Math.floor(k / 2);
      const u = 0.1 + (slot / 7) * 0.8;
      const knot = new THREE.Mesh(S.knotGeo, mats.snowCap);
      const y = (row === 0 ? 0.36 : 0.26) - Math.sin(u * Math.PI) * 0.035;
      knot.position.set(-0.38 + u * 0.76, y, 0.006);
      knot.rotation.z = (Math.random() - 0.5) * 0.5;
      knot.castShadow = true;
      // Dangling slip tail
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.06, 0.004), mats.ivoryCard);
      tail.position.set(0.006, -0.035, 0);
      knot.add(tail);
      g.add(knot);
      knots.push(knot);
    }
  };
  g.userData.animate = (time) => {
    knots.forEach((k, i) => {
      k.rotation.x = Math.sin(time * 1.8 + i) * 0.12;
    });
  };
  return g;
}

// Tethered diamond paper kite with bow tail (belvedere reward)
export function createTetheredKite(mats, colorHex = 0xf07f6c) {
  const g = new THREE.Group();
  const kite = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.26);
  shape.lineTo(0.17, 0.02);
  shape.lineTo(0, -0.3);
  shape.lineTo(-0.17, 0.02);
  shape.closePath();
  const face = mats.makeCard(colorHex, { doubleSide: true, noSeason: true });
  const kiteMesh = makeDieCutMesh(shape, 0.012, face, mats.cutEdgeRim, 0.004);
  kite.add(kiteMesh);
  const spar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.008, 0.016), mats.kraftDark);
  spar.position.set(0, 0.02, 0.012);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.56, 0.016), mats.kraftDark);
  spine.position.set(0, -0.02, 0.012);
  kite.add(spar, spine);

  // Bow tail
  const bows = [];
  for (let i = 0; i < 5; i++) {
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.008), i % 2 ? mats.snowCap : mats.ginkgoGold);
    bow.position.set(0, -0.34 - i * 0.09, 0);
    kite.add(bow);
    bows.push(bow);
  }
  g.add(kite);

  const stringGeo = new THREE.BufferGeometry();
  stringGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 12), 3));
  const string = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0x8c7b66, transparent: true, opacity: 0.75 }));
  g.add(string);

  const anchor = new THREE.Vector3(0.0, 0.42, 0.25);
  g.userData.animate = (time) => {
    kite.position.set(Math.sin(time * 0.5) * 0.35, 2.6 + Math.sin(time * 0.9) * 0.18, -0.9 + Math.cos(time * 0.4) * 0.2);
    kite.rotation.z = Math.sin(time * 1.1) * 0.25;
    kite.rotation.x = -0.35 + Math.sin(time * 0.7) * 0.08;
    bows.forEach((b, i) => {
      b.position.x = Math.sin(time * 2.4 - i * 0.7) * 0.03 * (i + 1) * 0.5;
      b.rotation.z = Math.sin(time * 2.4 - i * 0.7) * 0.4;
    });
    const arr = stringGeo.attributes.position.array;
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const sag = Math.sin(u * Math.PI) * 0.22;
      arr[i * 3] = THREE.MathUtils.lerp(anchor.x, kite.position.x, u);
      arr[i * 3 + 1] = THREE.MathUtils.lerp(anchor.y, kite.position.y - 0.05, u) - sag;
      arr[i * 3 + 2] = THREE.MathUtils.lerp(anchor.z, kite.position.z, u);
    }
    stringGeo.attributes.position.needsUpdate = true;
  };
  return g;
}

// Honey jars on a tiny crate + optional butterfly swarm (terrace reward)
export function createHoneyCrate(mats) {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.24, 0.18, 0.012, 0.3);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.2), mats.kraftLight);
  crate.position.y = 0.05;
  crate.castShadow = true;
  crate.receiveShadow = true;
  g.add(crate);
  const honeyMat = mats.makeCard(0xe9a93a, { noSeason: true });
  const jarGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.08, 8);
  const lidGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.018, 8);
  const jars = [];
  g.userData.setJars = (n) => {
    while (jars.length < Math.min(n, 6)) {
      const k = jars.length;
      const jar = new THREE.Group();
      const body = new THREE.Mesh(jarGeo, honeyMat);
      body.castShadow = true;
      const lid = new THREE.Mesh(lidGeo, k % 2 ? mats.crimsonTab : mats.ivoryCard);
      lid.position.y = 0.05;
      jar.add(body, lid);
      jar.position.set(-0.11 + (k % 3) * 0.11, 0.14 + Math.floor(k / 3) * 0.1, 0);
      g.add(jar);
      jars.push(jar);
    }
  };
  g.userData.addButterflies = (parent, animatedList, seed) => {
    const b = createFlutteringButterflies(mats, seed);
    b.position.set(0, 0.45, 0);
    g.add(b);
    if (b.userData?.animate && animatedList) animatedList.push(b);
  };
  return g;
}

// Storybook lectern with fluttering pages (book nook reward)
export function createStoryLectern(mats) {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.2, 0.16, 0.012, 0.3);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.28, 6), mats.kraftDark);
  stand.position.y = 0.14;
  stand.castShadow = true;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.016, 0.18), mats.kraftMid);
  desk.position.y = 0.29;
  desk.rotation.x = -0.35;
  desk.castShadow = true;
  g.add(stand, desk);
  const pageGeo = new THREE.BoxGeometry(0.11, 0.004, 0.15);
  const left = new THREE.Mesh(pageGeo, mats.ivoryCard);
  left.position.set(-0.058, 0.305, 0);
  left.rotation.set(-0.35, 0, 0.12);
  const right = new THREE.Mesh(pageGeo, mats.snowCap);
  right.position.set(0.058, 0.305, 0);
  right.rotation.set(-0.35, 0, -0.12);
  g.add(left, right);
  const flutter = [];
  g.userData.setPages = (n) => {
    while (flutter.length < Math.min(n, 5)) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.003, 0.09), mats.snowCap);
      p.userData.phase = flutter.length * 1.3;
      g.add(p);
      flutter.push(p);
    }
  };
  g.userData.animate = (time) => {
    flutter.forEach((p) => {
      const a = time * 0.8 + p.userData.phase;
      p.position.set(Math.cos(a) * 0.32, 0.55 + Math.sin(a * 1.7) * 0.12, Math.sin(a) * 0.32);
      p.rotation.set(Math.sin(a * 2) * 0.8, a, Math.cos(a * 1.4) * 0.6);
    });
  };
  return g;
}

// Small decorative stone "season stele" beside the tea pavilion showing the active season seal
export function createSeasonStele(mats) {
  const g = new THREE.Group();
  addContactShadow(g, mats, 0.16, 0.12, 0.012, 0.3);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.06), mats.parchmentWarm);
  stone.position.y = 0.15;
  stone.castShadow = true;
  g.add(stone);
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  plate.position.set(0, 0.19, 0.031);
  g.add(plate);
  g.userData.setSeal = (char) => {
    const x = c.getContext('2d');
    x.clearRect(0, 0, 64, 64);
    x.fillStyle = '#d45145';
    x.fillRect(4, 4, 56, 56);
    x.strokeStyle = '#fff6ec';
    x.lineWidth = 2;
    x.strokeRect(8, 8, 48, 48);
    x.fillStyle = '#fff6ec';
    x.font = '700 34px "Noto Serif SC", "Songti SC", "STSong", serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(char || '茶', 32, 34);
    tex.needsUpdate = true;
  };
  g.userData.setSeal('茶');
  return g;
}
