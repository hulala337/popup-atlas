import * as THREE from 'three';
import { MINI_SCALE, makeDieCutMesh, addContactShadow, poolGeo } from './models.js';

// ============================================================================
// workshop.js — Stage 4: Pop-up Diorama Prop Workshop + Washi Stamp Postcard
// Studio + Shareable URL World Seed Generator
// ============================================================================

const WORKSHOP_STORE_KEY = 'popupAtlas.workshop.v1';

export const WORKSHOP_PROPS = [
  { id: 'crane', icon: '鹤', zh: '千羽折纸鹤', en: 'Origami Crane' },
  { id: 'bonsai', icon: '松', zh: '樱云微盆景', en: 'Sakura Bonsai' },
  { id: 'lantern', icon: '灯', zh: '苔庭雪见灯', en: 'Snow Lantern' },
  { id: 'parasol', icon: '伞', zh: '绯白油纸伞', en: 'Paper Parasol' },
  { id: 'pinwheel', icon: '风', zh: '金箔转风车', en: 'Gold Pinwheel' },
  { id: 'rabbit', icon: '兔', zh: '望月折纸兔', en: 'Origami Rabbit' }
];

let WS_PROTOS = null;
function getWorkshopProtos() {
  if (WS_PROTOS) return WS_PROTOS;

  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0.16, 0, 0, -0.16, 0.34, 0.08, -0.02
  ]), 3));
  wingGeo.computeVertexNormals();
  poolGeo(wingGeo);

  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.42, 0.36);
  crownShape.lineTo(0.42, 0.36);
  crownShape.absarc(0.30, 0.62, 0.28, -Math.PI * 0.35, Math.PI * 0.55, false);
  crownShape.absarc(0, 0.88, 0.36, -Math.PI * 0.12, Math.PI * 1.12, false);
  crownShape.absarc(-0.30, 0.62, 0.28, Math.PI * 0.45, Math.PI * 1.35, false);
  crownShape.closePath();
  const bonsaiCrownGeo = poolGeo(new THREE.ExtrudeGeometry(crownShape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    curveSegments: 10
  }));

  WS_PROTOS = {
    plinthGeo: poolGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 8)),
    craneBodyGeo: poolGeo(new THREE.ConeGeometry(0.06, 0.42, 4)),
    wingGeo,
    bonsaiPotGeo: poolGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.14, 8)),
    bonsaiTrunkGeo: poolGeo(new THREE.CylinderGeometry(0.045, 0.075, 0.46, 6)),
    bonsaiCrownGeo,
    lanternPostGeo: poolGeo(new THREE.CylinderGeometry(0.055, 0.075, 0.36, 6)),
    lanternCoreGeo: poolGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.20, 6)),
    lanternRoofGeo: poolGeo(new THREE.ConeGeometry(0.32, 0.18, 6)),
    parasolPoleGeo: poolGeo(new THREE.CylinderGeometry(0.024, 0.03, 1.18, 6)),
    parasolWedgeGeo: poolGeo(new THREE.ConeGeometry(0.68, 0.24, 8, 1, false, 0, Math.PI / 4)),
    pinPoleGeo: poolGeo(new THREE.CylinderGeometry(0.02, 0.026, 1.12, 6)),
    pinVaneGeo: poolGeo(new THREE.BoxGeometry(0.38, 0.075, 0.016)),
    rabbitBodyGeo: poolGeo(new THREE.DodecahedronGeometry(0.19, 0)),
    rabbitHeadGeo: poolGeo(new THREE.OctahedronGeometry(0.13, 1)),
    rabbitEarGeo: poolGeo(new THREE.ConeGeometry(0.042, 0.24, 4))
  };
  return WS_PROTOS;
}

export function buildWorkshopPropMesh(type, mats) {
  const P = getWorkshopProtos();
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE * 1.08);
  outer.add(root);

  addContactShadow(root, mats, 0.52, 0.52, 0.012, 0.38);

  if (type === 'crane') {
    const plinth = new THREE.Mesh(P.plinthGeo, mats.kraftLight);
    plinth.position.y = 0.04;
    plinth.castShadow = true;
    const stand = new THREE.Mesh(P.pinPoleGeo, mats.goldFoil);
    stand.scale.set(0.7, 0.48, 0.7);
    stand.position.y = 0.30;
    const crane = new THREE.Group();
    crane.position.y = 0.58;
    const body = new THREE.Mesh(P.craneBodyGeo, mats.snowCap);
    body.rotation.x = Math.PI / 2;
    const crest = new THREE.Mesh(P.rabbitEarGeo, mats.crimsonTab);
    crest.scale.set(0.6, 0.5, 0.6);
    crest.position.set(0, 0.08, 0.18);
    const rw = new THREE.Mesh(P.wingGeo, mats.snowCap);
    const lw = new THREE.Mesh(P.wingGeo, mats.snowCap);
    lw.scale.x = -1;
    body.castShadow = true;
    rw.castShadow = true;
    lw.castShadow = true;
    crane.add(body, crest, rw, lw);
    root.add(plinth, stand, crane);
    outer.userData.animate = (time, seed = 0) => {
      const flap = Math.sin(time * 4.5 + seed) * 0.42;
      rw.rotation.z = flap;
      lw.rotation.z = -flap;
      crane.position.y = 0.58 + Math.sin(time * 2.4 + seed) * 0.04;
    };
  } else if (type === 'bonsai') {
    const pot = new THREE.Mesh(P.bonsaiPotGeo, mats.roofSlate);
    pot.position.y = 0.07;
    pot.castShadow = true;
    const trunk = new THREE.Mesh(P.bonsaiTrunkGeo, mats.kraftDark);
    trunk.position.set(0.02, 0.32, 0);
    trunk.rotation.z = -0.14;
    const cA = new THREE.Mesh(P.bonsaiCrownGeo, [mats.sakuraPink, mats.cutEdgeRim]);
    cA.position.z = -0.015;
    cA.castShadow = true;
    const cB = new THREE.Mesh(P.bonsaiCrownGeo, [mats.sakuraPink, mats.cutEdgeRim]);
    cB.rotation.y = Math.PI / 2;
    cB.position.x = -0.015;
    cB.castShadow = true;
    root.add(pot, trunk, cA, cB);
  } else if (type === 'lantern') {
    const base = new THREE.Mesh(P.plinthGeo, mats.parchmentWarm);
    base.position.y = 0.04;
    const post = new THREE.Mesh(P.lanternPostGeo, mats.ivoryCard);
    post.position.y = 0.24;
    post.castShadow = true;
    const core = new THREE.Mesh(P.lanternCoreGeo, mats.glowingVellum);
    core.position.y = 0.50;
    const roof = new THREE.Mesh(P.lanternRoofGeo, [mats.roofSlate, mats.cutEdgeRim]);
    roof.position.y = 0.68;
    roof.castShadow = true;
    root.add(base, post, core, roof);
  } else if (type === 'parasol') {
    const stool = new THREE.Mesh(P.plinthGeo, mats.kraftMid);
    stool.scale.set(0.85, 1.8, 0.85);
    stool.position.set(0.18, 0.07, 0.12);
    stool.castShadow = true;
    const umb = new THREE.Group();
    umb.rotation.set(0.08, 0.2, -0.18);
    const pole = new THREE.Mesh(P.parasolPoleGeo, mats.kraftDark);
    pole.position.y = 0.59;
    pole.castShadow = true;
    umb.add(pole);
    for (let w = 0; w < 8; w++) {
      const wedge = new THREE.Mesh(P.parasolWedgeGeo, w % 2 === 0 ? mats.crimsonTab : mats.ivoryCard);
      wedge.position.y = 1.12;
      wedge.rotation.y = (w * Math.PI) / 4;
      wedge.castShadow = true;
      umb.add(wedge);
    }
    root.add(stool, umb);
  } else if (type === 'pinwheel') {
    const base = new THREE.Mesh(P.plinthGeo, mats.ivoryCard);
    base.scale.set(0.7, 1, 0.7);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(P.pinPoleGeo, mats.kraftDark);
    pole.position.y = 0.58;
    pole.castShadow = true;
    const hub = new THREE.Group();
    hub.position.set(0, 1.10, 0.04);
    for (let i = 0; i < 4; i++) {
      const vane = new THREE.Mesh(P.pinVaneGeo, i % 2 === 0 ? mats.goldFoil : mats.crimsonTab);
      vane.rotation.z = (i * Math.PI) / 4;
      vane.castShadow = true;
      hub.add(vane);
    }
    root.add(base, pole, hub);
    outer.userData.animate = (time, seed = 0) => {
      hub.rotation.z = -time * 3.8 - seed;
    };
  } else {
    // Origami Rabbit
    const plinth = new THREE.Mesh(P.plinthGeo, mats.pineMoss);
    plinth.position.y = 0.04;
    const hop = new THREE.Group();
    const body = new THREE.Mesh(P.rabbitBodyGeo, mats.snowCap);
    body.scale.set(0.95, 0.85, 1.2);
    body.position.y = 0.22;
    body.castShadow = true;
    const head = new THREE.Mesh(P.rabbitHeadGeo, mats.ivoryCard);
    head.position.set(0, 0.36, 0.16);
    head.castShadow = true;
    [-0.055, 0.055].forEach((ex) => {
      const ear = new THREE.Mesh(P.rabbitEarGeo, mats.sakuraPink);
      ear.position.set(ex, 0.54, 0.14);
      ear.rotation.x = -0.22;
      ear.castShadow = true;
      hop.add(ear);
    });
    hop.add(body, head);
    root.add(plinth, hop);
    outer.userData.animate = (time, seed = 0) => {
      const bounce = Math.max(0, Math.sin(time * 3.6 + seed));
      hop.position.y = bounce * 0.11;
      hop.rotation.x = -bounce * 0.16;
    };
  }

  return outer;
}

export class DioramaWorkshop {
  constructor({ scene, mats, audio, getLang, sampleSurface, onToast, onChange }) {
    this.scene = scene;
    this.mats = mats;
    this.audio = audio;
    this.getLang = getLang;
    this.sampleSurface = sampleSurface;
    this.onToast = onToast;
    this.onChange = onChange;

    this.active = false;
    this.selectedType = WORKSHOP_PROPS[0].id;
    this.rotationStep = 0;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // Placement preview ring
    const previewGeo = poolGeo(new THREE.RingGeometry(0.28, 0.36, 24));
    previewGeo.rotateX(-Math.PI / 2);
    this.previewMat = new THREE.MeshBasicMaterial({
      color: 0xeac164,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide
    });
    this.previewRing = new THREE.Mesh(previewGeo, this.previewMat);
    this.previewRing.visible = false;
    this.scene.add(this.previewRing);

    this.items = []; // { id, type, x, y, z, rotY, mesh, fold }
    this._load();
  }

  _load() {
    try {
      if (new URLSearchParams(location.search).get('reset') === '1') {
        localStorage.removeItem(WORKSHOP_STORE_KEY);
      }
      const raw = localStorage.getItem(WORKSHOP_STORE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          list.slice(-36).forEach((item) => this._spawnEntry(item, false));
        }
      }
    } catch (e) {
      /* ignore */
    }
  }

  save() {
    try {
      const data = this.items.map((it) => ({
        type: it.type,
        x: Number(it.x.toFixed(2)),
        y: Number(it.y.toFixed(3)),
        z: Number(it.z.toFixed(2)),
        rotY: Number(it.rotY.toFixed(2))
      }));
      localStorage.setItem(WORKSHOP_STORE_KEY, JSON.stringify(data));
    } catch (e) {
      /* ignore */
    }
  }

  _spawnEntry(entry, animatePop = true) {
    const valid = WORKSHOP_PROPS.some((p) => p.id === entry.type) ? entry.type : 'crane';
    const mesh = buildWorkshopPropMesh(valid, this.mats);
    mesh.position.set(entry.x, entry.y ?? 0.065, entry.z);
    mesh.rotation.y = entry.rotY || 0;
    const obj = {
      type: valid,
      x: entry.x,
      y: entry.y ?? 0.065,
      z: entry.z,
      rotY: entry.rotY || 0,
      mesh,
      fold: animatePop ? 0.01 : 1.0,
      seed: Math.random() * 6.28
    };
    this.group.add(mesh);
    this.items.push(obj);
    return obj;
  }

  toggle(force) {
    this.active = typeof force === 'boolean' ? force : !this.active;
    this.previewRing.visible = this.active;
    if (this.audio) this.audio.playPaperFold(this.active ? 1.2 : 0.9, 0.08);
    if (this.onChange) this.onChange(this.active);
    return this.active;
  }

  selectProp(id) {
    if (WORKSHOP_PROPS.some((p) => p.id === id)) {
      this.selectedType = id;
      if (this.audio) this.audio.tick(0.03);
      if (this.onChange) this.onChange(this.active);
    }
  }

  rotateNext() {
    this.rotationStep = (this.rotationStep + 1) % 8;
    if (this.audio) this.audio.tick(0.04);
    if (this.onChange) this.onChange(this.active);
  }

  updatePreview(x, z) {
    if (!this.active) {
      this.previewRing.visible = false;
      return;
    }
    const surf = this.sampleSurface ? this.sampleSurface(x, z) : { y: 0.065 };
    this.previewRing.visible = true;
    this.previewRing.position.set(x, surf.y + 0.025, z);
  }

  placeAt(x, z) {
    if (!this.active) return false;
    const surf = this.sampleSurface ? this.sampleSurface(x, z) : { y: 0.065, inRiver: false };
    const y = surf.inRiver ? -0.32 : surf.y;
    if (this.items.length >= 36) {
      const oldest = this.items.shift();
      if (oldest) this.group.remove(oldest.mesh);
    }
    const rotY = (this.rotationStep * Math.PI) / 4;
    this._spawnEntry({ type: this.selectedType, x, y, z, rotY }, true);
    this.save();
    if (this.audio) {
      this.audio.playPaperFold(1.28, 0.1);
      this.audio.pop(0.05);
    }
    if (this.onChange) this.onChange(this.active);
    return true;
  }

  undoLast() {
    const last = this.items.pop();
    if (!last) return false;
    this.group.remove(last.mesh);
    this.save();
    if (this.audio) this.audio.playPaperFold(0.85, 0.08);
    if (this.onChange) this.onChange(this.active);
    return true;
  }

  clearAll() {
    while (this.items.length) {
      const it = this.items.pop();
      this.group.remove(it.mesh);
    }
    this.save();
    if (this.audio) this.audio.playPaperFold(0.75, 0.1);
    if (this.onChange) this.onChange(this.active);
  }

  update(dt, time, anchorZ, pageTurnFold = 1.0) {
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const relZ = it.z - anchorZ;
      let target = 1.0;
      if (relZ < -18.5) target = Math.max(0, 1 - (-18.5 - relZ) / 4.5);
      else if (relZ > 17.5) target = Math.max(0, 1 - (relZ - 17.5) / 4.5);
      target *= pageTurnFold;

      it.fold += (target - it.fold) * Math.min(1, dt * 8.5);
      it.mesh.visible = it.fold > 0.02;
      if (!it.mesh.visible) continue;
      it.mesh.scale.set(1, Math.max(0.02, it.fold), Math.max(0.15, it.fold));
      it.mesh.rotation.x = (1 - it.fold) * (Math.PI * 0.45) * (relZ < 0 ? -1 : 1);
      if (it.mesh.userData.animate) {
        it.mesh.userData.animate(time, it.seed);
      }
    }
  }
}

// ============================================================================
// Washi Postcard Stamp & Calligraphy Studio
// ============================================================================
export class PostcardStudio {
  constructor({ canvas, getLang, audio }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getLang = getLang;
    this.audio = audio;

    this.snapshotImg = null;
    this.chapterTitle = '';
    this.seasonLabel = '';
    this.inscription = '';
    this.selectedSeal = '漫游';
    this.stamps = []; // { x, y, text, angle }

    this._bindEvents();
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      this.stamps.push({
        x,
        y,
        text: this.selectedSeal || '奇境',
        angle: (Math.random() - 0.5) * 0.22
      });
      if (this.audio) this.audio.playWonderStamp();
      this.render();
    });
  }

  captureFromRenderer(domElement, meta = {}) {
    this.chapterTitle = meta.chapterTitle || '';
    this.seasonLabel = meta.seasonLabel || '';
    if (!this.inscription) {
      this.inscription = this.getLang() === 'zh'
        ? '晴风翻书页，一舟入桃霞'
        : 'Where sunlit pages unfold into mountain rivers';
    }
    const dataUrl = domElement.toDataURL('image/png');
    const img = new Image();
    img.onload = () => {
      this.snapshotImg = img;
      // Place one tasteful default corner seal if none stamped yet
      if (this.stamps.length === 0) {
        this.stamps.push({
          x: this.canvas.width - 96,
          y: this.canvas.height - 62,
          text: this.selectedSeal || '奇境',
          angle: -0.08
        });
      }
      this.render();
    };
    img.src = dataUrl;
  }

  clearStamps() {
    this.stamps = [];
    this.render();
  }

  setInscription(text) {
    this.inscription = text;
    this.render();
  }

  render() {
    const c = this.canvas;
    const g = this.ctx;
    const W = c.width;
    const H = c.height;

    // 1. 300gsm Milk-Ivory Washi Postcard Mount
    g.fillStyle = '#fcf8ef';
    g.fillRect(0, 0, W, H);

    // Delicate sage-gold double frame
    g.strokeStyle = 'rgba(110, 132, 122, 0.34)';
    g.lineWidth = 2;
    g.strokeRect(16, 16, W - 32, H - 32);
    g.strokeStyle = 'rgba(201, 149, 47, 0.28)';
    g.lineWidth = 1;
    g.strokeRect(22, 22, W - 44, H - 44);

    // 2. Live WebGL Diorama Photo Window
    const padX = 36;
    const padTop = 34;
    const photoW = W - padX * 2;
    const photoH = H - 134;
    if (this.snapshotImg) {
      g.save();
      g.beginPath();
      g.roundRect(padX, padTop, photoW, photoH, 6);
      g.clip();
      const imgAspect = this.snapshotImg.width / Math.max(1, this.snapshotImg.height);
      const boxAspect = photoW / photoH;
      let sx = 0, sy = 0, sw = this.snapshotImg.width, sh = this.snapshotImg.height;
      if (imgAspect > boxAspect) {
        sw = sh * boxAspect;
        sx = (this.snapshotImg.width - sw) * 0.5;
      } else {
        sh = sw / boxAspect;
        sy = (this.snapshotImg.height - sh) * 0.5;
      }
      g.drawImage(this.snapshotImg, sx, sy, sw, sh, padX, padTop, photoW, photoH);
      g.restore();
    }

    // Photo window subtle inner border
    g.strokeStyle = 'rgba(40, 51, 47, 0.14)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(padX, padTop, photoW, photoH, 6);
    g.stroke();

    // 3. Bottom Artbook Colophon & Calligraphy Inscription
    const baseLineY = H - 56;
    g.fillStyle = '#28332f';
    g.font = '600 21px "Noto Serif SC", "Songti SC", "STSong", Georgia, serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(this.inscription || '', padX + 4, baseLineY - 8);

    g.fillStyle = '#687670';
    g.font = '500 13px "Inter", "PingFang SC", sans-serif';
    const metaLine = ['POP-UP ATLAS · 立体书漫游奇境', this.chapterTitle, this.seasonLabel]
      .filter(Boolean)
      .join('  ·  ');
    g.fillText(metaLine, padX + 4, baseLineY + 20);

    // 4. Stamped Cinnabar Seals (朱砂藏书印)
    for (const st of this.stamps) {
      this._drawCinnabarSeal(g, st.x, st.y, st.text, st.angle);
    }
  }

  _drawCinnabarSeal(g, x, y, text, angle = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    const size = text.length > 2 ? 62 : 52;
    const hs = size * 0.5;

    g.fillStyle = 'rgba(208, 68, 55, 0.92)';
    g.beginPath();
    g.roundRect(-hs, -hs, size, size, 6);
    g.fill();

    g.strokeStyle = 'rgba(255, 248, 238, 0.88)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.roundRect(-hs + 4.5, -hs + 4.5, size - 9, size - 9, 3);
    g.stroke();

    g.fillStyle = '#fff9f0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (text.length <= 1) {
      g.font = '700 28px "Noto Serif SC", "Songti SC", serif';
      g.fillText(text, 0, 1);
    } else if (text.length === 2) {
      g.font = '700 20px "Noto Serif SC", "Songti SC", serif';
      g.fillText(text, 0, 1);
    } else {
      g.font = '700 16px "Noto Serif SC", "Songti SC", serif';
      const top = text.slice(0, 2);
      const bot = text.slice(2, 4);
      g.fillText(top, 0, bot ? -9 : 1);
      if (bot) g.fillText(bot, 0, 11);
    }
    g.restore();
  }

  toDataURL() {
    this.render();
    return this.canvas.toDataURL('image/png');
  }
}
