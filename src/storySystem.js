import * as THREE from 'three';
import { MINI_SCALE, poolGeo, addContactShadow } from './models.js';

// ============================================================================
// storySystem.js — 《残卷归春 · The Unfolding Atlas》
// Connects all 4 chapters into a cohesive interactive storybook quest:
//  * 4 Articulated Origami NPCs (Elder Mo, Wind-Shepherdess Chime,
//    Canyon Courier Azure-Plume, Star-Archivist Lumina)
//  * 4 Meaningful Gameplay Upgrades unlocked by restoring each chapter's Wonder
//  * Instanced Sky-Lantern & Firefly Night Festival (1 draw call!)
// ============================================================================

const STORY_STORE_KEY = 'popupAtlas.story.v1';

export const STORY_ACTS = [
  {
    chapter: 0,
    id: 'act1',
    wonderId: 'watermill',
    cost: 3,
    upgradeId: 'sail',
    npcNameZh: '纸坊老匠 · 墨伯',
    npcNameEn: 'Paper-Mill Elder Mo',
    sealZh: '墨',
    titleZh: '第一章 · 折梯通幽与苏醒的水车',
    titleEn: 'Act I · The Folded Stair & Silent Mill',
    objectiveRestoreZh: '收集 3 颗折纸星，前往【雕花水车修复印台】唤醒水车坊（或拉动山坡折扇山梯寻宝）',
    objectiveRestoreEn: 'Gather 3 Origami Stars to restore the Watermill Plinth (or pull the Folding Cliff Stairs)',
    objectiveDoneZh: '水车已重转！已习得「疾风纸帆」——体验翠谷行舟穿环，或前往第二章风车平原',
    objectiveDoneEn: 'Watermill restored! Learned Swift Paper Sail — try the River Ring Slalom or head to Ch.II',
    upgradeNameZh: '疾风纸帆（行舟提速 +38%）',
    upgradeNameEn: 'Swift Paper Sail (+38% Boat Speed)',
    badgeZh: '纸帆',
    badgeEn: 'Sail',
    introZh: '「旅人你来得正好！昨夜秋风吹散了四方书脊印，连这溪谷水车都塌成素白草稿了。山坡旁藏着【折扇山梯机关】，拉环即可折出登山阶梯取高台星匣；凑齐 3 颗折纸星来印台重绘水车，老夫便把压箱底的【疾风纸帆】赠你！」',
    introEn: '"Welcome, young cartographer! A great gale shattered the four Spine-Seals and flattened our Watermill into blank draft-paper. Pull the Folding Cliff-Stair tab nearby to climb for a star chest, then bring 3 Origami Stars to the Restoration Plinth—I will gift you my Swift Paper Sail!"',
    doneZh: '「听这水车重新咿呀转动，整卷溪谷都活过来啦！带着【疾风纸帆】顺流穿过河面金环，再去北边的风车平原找牧云姑娘风铃吧！」',
    doneEn: '"Listen to the waterwheel turning again—the whole valley breathes! Take the Swift Paper Sail through the river rings, then journey north to meet Chime on the Windmill Plains!"',
    palette: { coat: 0x265b5a, hat: 0xc29e65, accent: 0xdfb152 }
  },
  {
    chapter: 1,
    id: 'act2',
    wonderId: 'windmill',
    cost: 4,
    upgradeId: 'doubleGlide',
    npcNameZh: '牧云少女 · 风铃',
    npcNameEn: 'Wind-Shepherdess Chime',
    sealZh: '风',
    titleZh: '第二章 · 平原转盘与云翼借风',
    titleEn: 'Act II · The Meadow Volvelle & Twin Wings',
    objectiveRestoreZh: '转动【书页圆盘机关】对准风道，并用 4 颗折纸星在风车印台唤醒大风车',
    objectiveRestoreEn: 'Rotate the Meadow Volvelle Disc to align the windway & spend 4 Stars to restore the Windmill',
    objectiveDoneZh: '风车重鸣！已习得「二段御风翼」（滑翔空中再按 Space 振翼攀升），挑战平原穿环吧',
    objectiveDoneEn: 'Windmill spinning! Learned Double-Updraft Wings (press Space mid-air) — fly the Meadow Rings!',
    upgradeNameZh: '二段御风翼（空中按 Space 二段攀升）',
    upgradeNameEn: 'Double-Updraft Wings (Mid-air Space Boost)',
    badgeZh: '双翼',
    badgeEn: 'Wings',
    introZh: '「羊群都惊呆啦——书页里嵌着的【风向转盘机关】卡歪了，大风车也折平不动！你去按 [E] 或点击转动那枚大圆盘，让金箭头指正风车唤醒风道，再用 4 颗折纸星修复风车，我教你折一双能在半空二次振翼的【二段御风翼】！」',
    introEn: '"The sheep are baffled—the giant Volvelle turntable embedded in the meadow is misaligned and the Windmill collapsed! Click or press [E] to spin the disc until the brass arrows lock onto the Windmill, then restore it with 4 Stars to learn my Double-Updraft Glider boost!"',
    doneZh: '「太棒了！现在只要在滑翔途中再按一次 [Space]，就能逆风二次攀升！顺着田野上空的金环飞一圈，然后去第三章赤岩峡谷帮帮信使青羽吧！」',
    doneEn: '"Splendid! Press [Space] anytime mid-glide for an extra wind-flap surge! Soar through the golden sky-rings above the fields, then head to Red-Rock Canyon to aid Courier Azure-Plume!"',
    palette: { coat: 0xcf7736, hat: 0xc9a86e, accent: 0x62a384 }
  },
  {
    chapter: 2,
    id: 'act3',
    wonderId: 'pagoda',
    cost: 5,
    upgradeId: 'lanternBloom',
    npcNameZh: '峡谷信使 · 青羽',
    npcNameEn: 'Canyon Courier Azure-Plume',
    sealZh: '青',
    titleZh: '第三章 · 赤岩折阶与孔明灯夜',
    titleEn: 'Act III · Red-Rock Escalator & Lantern Night',
    objectiveRestoreZh: '展开【赤岩折页天梯】登上崖顶秘匣，并用 5 颗折纸星修复五重晴霞塔',
    objectiveRestoreEn: 'Unfold the Red-Rock Cliff Escalator to reach the mesa chest & spend 5 Stars at the Pagoda Plinth',
    objectiveDoneZh: '晴霞塔点亮！已解锁「星火提灯」与【孔明灯夜市庆典】，准备踏上雪峰冰川',
    objectiveDoneEn: 'Pagoda lit! Unlocked Lantern-Festival Charm & Sky-Lantern Night toggle — onward to Ch.IV!',
    upgradeNameZh: '星火提灯（解锁孔明灯夜市庆典 + 2.4x 亮灯范围）',
    upgradeNameEn: 'Lantern Charm (Sky-Lantern Festival + 2.4x Light Radius)',
    badgeZh: '星灯',
    badgeEn: 'Lantern',
    introZh: '「风把峡谷悬崖的石阶折断了，高台上的金匣和滑翔起跳点都上不去！还好崖底留着一枚【赤岩折页天梯】拉环——展开天梯就能一步步走上赤岩高台、从崖顶飞穿三孔虹桥！再以 5 颗折纸星重绘晴霞塔，我为你点起满城【孔明灯夜市】！」',
    introEn: '"The gale sheared off our canyon steps! Pull the Red-Rock Accordion Escalator tab at the cliff base to unfold a walkable staircase right up onto the high mesa—you can even glide off the summit through the Three-Arch Viaduct! Restore the Pagoda with 5 Stars to awaken our Sky-Lantern Festival!"',
    doneZh: '「满峡谷的孔明灯都升起来了！右上角随时可以切换【夜市】赏灯，你的提灯也能隔远点亮沿途街灯。最后一枚书脊印就在北方的雪峰冰川，星澈在星轨拱门等你！」',
    doneEn: '"Look at the Kongming lanterns rising through the canyon! You can toggle Night Festival anytime in the top bar. Only the final Spine-Seal remains on the Snowpeak Glacier—Archivist Lumina awaits by the Starlight Arch!"',
    palette: { coat: 0xb33339, hat: 0xc49f68, accent: 0xe5b34f }
  },
  {
    chapter: 3,
    id: 'act4',
    wonderId: 'citadel',
    cost: 6,
    upgradeId: 'iceDash',
    npcNameZh: '观星守卷人 · 星澈',
    npcNameEn: 'Star-Archivist Lumina',
    sealZh: '星',
    titleZh: '第四章 · 翻页冰桥与云冠归卷',
    titleEn: 'Act IV · The Flip-Page Glacier & Grand Finale',
    objectiveRestoreZh: '翻转【星轨冰桥翻页机关】，踏冰穿过冰川拱门并集齐 6 颗折纸星重塑云冠圣殿',
    objectiveRestoreEn: 'Flip the Glacier Page-Bridge, skate the Ice Slalom Gates & spend 6 Stars to restore the Citadel',
    objectiveDoneZh: '四方书脊印全部圆满！《立体书漫游奇境》重焕生机，自由漫游、造景或拍明信片留念吧',
    objectiveDoneEn: 'All 4 Spine-Seals restored! The Pop-Up Atlas shines anew — roam freely, craft dioramas, or stamp postcards!',
    upgradeNameZh: '破冰银刃（冰面滑行提速 + Space 冰上疾冲）',
    upgradeNameEn: 'Frost-Edge Skates (Faster Skating + Space Ice-Dash)',
    badgeZh: '冰刃',
    badgeEn: 'Skates',
    introZh: '「终于等到制图师了！前方冰河常年封冻，先去触发【星轨翻页冰桥】让冰页翻折架通两岸，再踏冰疾驰穿过五道冰晶穿门赢得星辰。只要以 6 颗折纸星重塑【云冠圣殿】，四方书脊印便将彻底归位，唤醒整本立体书的星灯奇境！」',
    introEn: '"At last, Cartographer! Flip the hinged Glacier Page-Bridge ahead to span the frozen chasm, then carve through the 5 Ice Slalom Gates on skates. Bring 6 Origami Stars to the Cloud-Crown Citadel Plinth to reunite all four Spine-Seals and awaken the Grand Finale!"',
    doneZh: '「四印合璧，山河归卷！这本立体书的每一折山川、每一盏星灯都因你的足迹而重新呼吸。愿你怀揣【破冰银刃】与全套旅艺，随时回访这片纸上人间。」',
    doneEn: '"All four Spine-Seals are united and the Atlas breathes anew! With Frost-Edge Skates and every craft mastered, this miniature world is forever yours to roam and reshape."',
    palette: { coat: 0x274575, hat: 0x233347, accent: 0xebc45e }
  }
];

let NPC_PROTOS = null;
function getNpcProtos() {
  if (NPC_PROTOS) return NPC_PROTOS;
  NPC_PROTOS = {
    body: poolGeo(new THREE.ConeGeometry(0.46, 1.04, 6)),
    cape: poolGeo(new THREE.ConeGeometry(0.42, 0.42, 6)),
    head: poolGeo(new THREE.OctahedronGeometry(0.22, 1)),
    hatBrim: poolGeo(new THREE.ConeGeometry(0.70, 0.24, 8)),
    arm: poolGeo(new THREE.BoxGeometry(0.13, 0.42, 0.13)),
    markerDiamond: poolGeo(new THREE.OctahedronGeometry(0.20, 0)),
    markerRing: poolGeo(new THREE.TorusGeometry(0.32, 0.025, 6, 16)),
    pedestal: poolGeo(new THREE.CylinderGeometry(0.62, 0.68, 0.07, 8)),
    propStaff: poolGeo(new THREE.CylinderGeometry(0.03, 0.035, 1.35, 5)),
    propOrb: poolGeo(new THREE.TorusGeometry(0.18, 0.025, 5, 12))
  };
  return NPC_PROTOS;
}

export function createStoryNpc(mats, actIdx) {
  const act = STORY_ACTS[actIdx] || STORY_ACTS[0];
  const P = getNpcProtos();
  const outer = new THREE.Group();
  const root = new THREE.Group();
  root.scale.setScalar(MINI_SCALE * 1.24);
  outer.add(root);

  addContactShadow(root, mats, 0.92, 0.92, 0.018, 0.56);

  const coatMat = mats.makeCard(act.palette.coat, { noSeason: true });
  const hatMat = mats.makeCard(act.palette.hat, { noSeason: true });
  const accentMat = mats.makeCard(act.palette.accent, { noSeason: true });

  // Printed story rug plinth so NPC stands out cleanly from terrain
  const rug = new THREE.Mesh(P.pedestal, mats.ivoryCard);
  rug.position.y = 0.035;
  rug.receiveShadow = true;
  root.add(rug);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.06;
  root.add(bodyPivot);

  const body = new THREE.Mesh(P.body, coatMat);
  body.position.y = 0.56;
  body.castShadow = true;
  bodyPivot.add(body);

  const cape = new THREE.Mesh(P.cape, accentMat);
  cape.position.y = 0.92;
  bodyPivot.add(cape);

  const head = new THREE.Mesh(P.head, mats.ivoryCard);
  head.position.y = 1.34;
  bodyPivot.add(head);

  const hat = new THREE.Mesh(P.hatBrim, hatMat);
  hat.position.y = 1.54;
  hat.castShadow = true;
  bodyPivot.add(hat);

  // Waving right arm
  const wavePivot = new THREE.Group();
  wavePivot.position.set(0.32, 0.98, 0.08);
  const arm = new THREE.Mesh(P.arm, coatMat);
  arm.position.set(0.06, 0.16, 0);
  wavePivot.add(arm);
  bodyPivot.add(wavePivot);

  // Signature character prop held in left hand
  const staff = new THREE.Mesh(P.propStaff, mats.kraftDark);
  staff.position.set(-0.38, 0.72, 0.12);
  staff.rotation.z = 0.12;
  bodyPivot.add(staff);

  const charm = new THREE.Mesh(P.propOrb, mats.goldFoil);
  charm.position.set(-0.46, 1.38, 0.12);
  bodyPivot.add(charm);

  // Floating Origami Quest Diamond Marker (gold = active quest, jade = done)
  const markerGroup = new THREE.Group();
  markerGroup.position.y = 2.28;
  const markerMat = mats.makeCard(0xeab548, { noSeason: true });
  const diamond = new THREE.Mesh(P.markerDiamond, markerMat);
  diamond.scale.set(0.85, 1.45, 0.85);
  const ring = new THREE.Mesh(P.markerRing, mats.crimsonTab);
  markerGroup.add(diamond, ring);
  root.add(markerGroup);

  let isCompleted = false;
  outer.userData.setCompleted = (done) => {
    isCompleted = !!done;
    markerMat.color.setHex(isCompleted ? 0x62b88a : 0xeab548);
    ring.visible = !isCompleted;
  };
  outer.userData.animate = (time) => {
    const phase = actIdx * 1.7;
    bodyPivot.position.y = 0.06 + Math.sin(time * 2.4 + phase) * 0.025;
    wavePivot.rotation.z = -0.35 + Math.sin(time * 5.2 + phase) * 0.42;
    charm.rotation.y = time * 1.6 + phase;
    markerGroup.position.y = 2.28 + Math.sin(time * 3.1 + phase) * 0.12;
    diamond.rotation.y = time * 2.1 + phase;
    ring.rotation.x = time * 1.4;
  };

  return outer;
}

// ============================================================================
// SKY-LANTERN & FIREFLY NIGHT FESTIVAL (Single InstancedMesh = 1 Draw Call!)
// ============================================================================
export class SkyLanternFestival {
  constructor(scene, mats) {
    this.scene = scene;
    this.active = false;
    this.blend = 0;
    this.count = 44;

    const lanternGeo = poolGeo(new THREE.CylinderGeometry(0.16, 0.11, 0.28, 6));
    this.mat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.mesh = new THREE.InstancedMesh(lanternGeo, this.mat, this.count);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    scene.add(this.mesh);

    this.seeds = [];
    for (let i = 0; i < this.count; i++) {
      this.seeds.push({
        ox: (Math.random() - 0.5) * 30,
        oz: (Math.random() - 0.5) * 34,
        y0: 0.6 + Math.random() * 11,
        speed: 0.42 + Math.random() * 0.48,
        sway: Math.random() * Math.PI * 2,
        sc: 0.72 + Math.random() * 0.55
      });
    }
    this._dummy = new THREE.Object3D();
  }

  setActive(on) {
    this.active = !!on;
  }

  update(dt, time, anchorZ) {
    const target = this.active ? 1 : 0;
    this.blend += (target - this.blend) * Math.min(1, dt * 1.8);
    this.mesh.visible = this.blend > 0.015;
    if (!this.mesh.visible) return;
    this.mat.opacity = 0.88 * this.blend;

    for (let i = 0; i < this.count; i++) {
      const s = this.seeds[i];
      const y = ((s.y0 + time * s.speed) % 12.0) + 0.5;
      const x = s.ox + Math.sin(time * 0.7 + s.sway) * 0.9;
      const z = anchorZ + s.oz + Math.cos(time * 0.55 + s.sway) * 0.7;
      const fadeTop = y > 10.5 ? Math.max(0.01, (12.5 - y) / 2.0) : Math.min(1, y / 1.4);
      const sc = s.sc * fadeTop * this.blend;
      this._dummy.position.set(x, y, z);
      this._dummy.rotation.set(Math.sin(time + s.sway) * 0.08, time * 0.5 + s.sway, Math.cos(time + s.sway) * 0.08);
      this._dummy.scale.setScalar(Math.max(0.01, sc));
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ============================================================================
// STORY STATE MANAGER
// ============================================================================
export class StoryManager {
  constructor({ onChange, onToast, getLang } = {}) {
    this.onChange = onChange;
    this.onToast = onToast;
    this.getLang = getLang || (() => 'zh');
    this.state = {
      restored: {},     // { 0: true, 1: true, ... }
      talked: {},       // { 0: true, ... }
      mechanisms: {},   // { '0:stairs': true, '1:volvelle': true, ... }
      chests: {},       // { '0:chest': true, ... }
      courses: {},      // { 0: true, ... }
      upgrades: {
        sail: false,
        doubleGlide: false,
        lanternBloom: false,
        iceDash: false
      },
      festivalMode: false,
      epilogueShown: false
    };
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORY_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state = {
          ...this.state,
          ...parsed,
          upgrades: { ...this.state.upgrades, ...(parsed.upgrades || {}) }
        };
      }
    } catch (_) { /* ignore */ }
  }

  save() {
    try {
      localStorage.setItem(STORY_STORE_KEY, JSON.stringify(this.state));
    } catch (_) { /* ignore */ }
  }

  isRestored(chIdx) {
    return !!this.state.restored[chIdx];
  }

  restoredCount() {
    return STORY_ACTS.filter((a) => this.state.restored[a.chapter]).length;
  }

  hasUpgrade(id) {
    return !!this.state.upgrades[id];
  }

  markTalked(chIdx) {
    this.state.talked[chIdx] = true;
    this.save();
    if (this.onChange) this.onChange();
  }

  markMechanism(key) {
    if (this.state.mechanisms[key]) return false;
    this.state.mechanisms[key] = true;
    this.save();
    if (this.onChange) this.onChange();
    return true;
  }

  markChest(key) {
    if (this.state.chests[key]) return false;
    this.state.chests[key] = true;
    this.save();
    if (this.onChange) this.onChange();
    return true;
  }

  markCourse(chIdx) {
    const first = !this.state.courses[chIdx];
    this.state.courses[chIdx] = true;
    this.save();
    if (this.onChange) this.onChange();
    return first;
  }

  completeRestoration(chIdx) {
    const act = STORY_ACTS[chIdx];
    if (!act || this.state.restored[chIdx]) return null;
    this.state.restored[chIdx] = true;
    if (act.upgradeId) this.state.upgrades[act.upgradeId] = true;
    if (chIdx === 2 || this.restoredCount() >= 4) {
      this.state.festivalMode = true;
    }
    this.save();
    if (this.onChange) this.onChange();
    return act;
  }

  toggleFestival() {
    this.state.festivalMode = !this.state.festivalMode;
    this.save();
    if (this.onChange) this.onChange();
    return this.state.festivalMode;
  }

  getActiveObjectiveText(activeChapterIdx) {
    const zh = this.getLang() === 'zh';
    const act = STORY_ACTS[activeChapterIdx] || STORY_ACTS[0];
    const count = this.restoredCount();
    const prefix = zh ? `残卷修复 ${count}/4 · ` : `Atlas Seals ${count}/4 · `;
    if (this.isRestored(act.chapter)) {
      return prefix + (zh ? act.objectiveDoneZh : act.objectiveDoneEn);
    }
    return prefix + (zh ? act.objectiveRestoreZh : act.objectiveRestoreEn);
  }
}
