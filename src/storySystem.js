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
    titleZh: '第一章 · 江南水乡与苏醒的水车坊',
    titleEn: 'Act I · Jiangnan Watertown & Silent Mill',
    objectiveRestoreZh: '体验【掀扉染坊】【双开水闸桥】【折扇山梯】等立体机关，凑 3 颗折纸星修复江南水车坊',
    objectiveRestoreEn: 'Try the Lift-Flap Dye Door, Pop-Up Drawbridge & Cliff Stairs, then spend 3 Stars at Jiangnan Watermill',
    objectiveDoneZh: '江南水车重转！已习得「疾风纸帆」——摇橹乌篷穿环，或前往第二章西南成都平原',
    objectiveDoneEn: 'Watermill restored! Learned Swift Paper Sail — cruise the Jiangnan canal or head to Ch.II Chengdu Plain',
    upgradeNameZh: '疾风纸帆（行舟提速 +38%）',
    upgradeNameEn: 'Swift Paper Sail (+38% Boat Speed)',
    badgeZh: '纸帆',
    badgeEn: 'Sail',
    introZh: '「旅人来得正好！昨夜一场烟雨吹散四方书脊印，连江南蓝印花布染坊旁的水车都塌成素白草稿了。山坡旁藏着【折扇山梯机关】，拉环即可折出阶梯取星匣；凑齐 3 颗折纸星来印台重绘水车坊，老夫便把压箱底的【疾风纸帆】赠你！」',
    introEn: '"Welcome, cartographer! A spring squall shattered our four Spine-Seals and flattened the Jiangnan Watermill by the indigo dye racks. Pull the Folding Cliff-Stair tab nearby for a star chest, then bring 3 Origami Stars to restore the mill—I will gift you my Swift Paper Sail!"',
    doneZh: '「听这水车重新咿呀转动，粉墙黛瓦与乌篷水巷都活过来啦！带着【疾风纸帆】顺流穿环，再去西南天府成都平原找茶娘风铃逛熊猫竹林、品盖碗茶吧！」',
    doneEn: '"Listen to the waterwheel turning again—our Jiangnan canals breathe! Take the Swift Paper Sail through the river rings, then journey to the Chengdu Plain to visit Chime by the bamboo panda grove and teahouse!"',
    palette: { coat: 0x265b5a, hat: 0xc29e65, accent: 0xdfb152 }
  },
  {
    chapter: 1,
    id: 'act2',
    wonderId: 'windmill',
    cost: 4,
    upgradeId: 'doubleGlide',
    npcNameZh: '蜀地茶娘 · 风铃',
    npcNameEn: 'Chengdu Tea-Keeper Chime',
    sealZh: '蜀',
    titleZh: '第二章 · 天府成都平原与川韵风帆',
    titleEn: 'Act II · Chengdu Plain, Pandas & Wind-Sail',
    objectiveRestoreZh: '拉动【川剧变脸纸戏台】、投喂【竹林大熊猫】、转动【风向大圆盘】，用 4 星唤醒蜀韵风帆楼',
    objectiveRestoreEn: 'Pull the Sichuan Opera Stage, feed Giant Pandas, spin the Volvelle Disc & restore the Wind-Sail Tower',
    objectiveDoneZh: '蜀韵风帆楼重鸣！已习得「二段御风翼」（空中按 Space 振翼攀升），飞越油菜花海去西北丹霞吧',
    objectiveDoneEn: 'Wind-Sail Tower spinning! Learned Double-Updraft Wings — glide over the Chengdu rapeseed fields toward Northwest Danxia!',
    upgradeNameZh: '二段御风翼（空中按 Space 二段攀升）',
    upgradeNameEn: 'Double-Updraft Wings (Mid-air Space Boost)',
    badgeZh: '双翼',
    badgeEn: 'Wings',
    introZh: '「来老成都竹椅盖碗茶摊歇口气嘛！竹林里的大熊猫吃得正香、川剧变脸彩幡也支起来了，可惜书页里嵌着的【风向转盘机关】卡歪了，蜀韵风帆楼折平不动！你去按 [E] 或点击转动圆盘唤醒风道，再用 4 颗折纸星修复风帆楼，我教你折【二段御风翼】！」',
    introEn: '"Pull up a bamboo chair for Chengdu gaiwan tea! The giant pandas are munching bamboo and Sichuan Opera masks hang bright, yet the meadow Volvelle turntable is misaligned! Spin the disc to align the windway and restore the Wind-Sail Tower with 4 Stars to learn Double-Updraft Wings!"',
    doneZh: '「巴适得很！现在滑翔途中再按一次 [Space] 就能逆风二次攀升！飞越油菜花田和稻浪，下一站去第三章西北七彩丹霞找丝路信使青羽吧！」',
    doneEn: '"Splendid! Press [Space] mid-glide for an extra wind-flap surge! Soar above the rapeseed and rice fields, then journey to Northwest Rainbow Danxia to aid Silk-Road Courier Azure-Plume!"',
    palette: { coat: 0xcf7736, hat: 0xc9a86e, accent: 0x62a384 }
  },
  {
    chapter: 2,
    id: 'act3',
    wonderId: 'pagoda',
    cost: 5,
    upgradeId: 'lanternBloom',
    npcNameZh: '丝路信使 · 青羽',
    npcNameEn: 'Silk-Road Courier Azure-Plume',
    sealZh: '丹',
    titleZh: '第三章 · 西北丹霞丝路与上元灯夜',
    titleEn: 'Act III · Rainbow Danxia, Camels & Lantern Night',
    objectiveRestoreZh: '穿过【玉门关】点燃【丝路烽火台】、探访【月牙泉】与【莫高窟佛阁】，以 5 星修复五重晴霞塔',
    objectiveRestoreEn: 'Pass Yumen Gate, light Silk-Road Beacons, visit Crescent Moon Oasis & Mogao Temple, then restore Pagoda',
    objectiveDoneZh: '丹霞晴霞塔点亮！已解锁「星火提灯」与【上元孔明灯夜】，继续向雪域高原雪山进发',
    objectiveDoneEn: 'Danxia Pagoda lit! Unlocked Lantern Charm & Sky-Lantern Night — onward to Ch.IV Tibetan Snowpeaks!',
    upgradeNameZh: '星火提灯（解锁上元孔明灯夜 + 2.4x 亮灯范围）',
    upgradeNameEn: 'Lantern Charm (Sky-Lantern Festival + 2.4x Light Radius)',
    badgeZh: '星灯',
    badgeEn: 'Lantern',
    introZh: '「驼铃回荡张掖七彩丹霞，西域毡房与金色胡杨正迎夕照，可惜大风折断了丹霞岩阶！崖底留着【丹霞折页天梯】拉环——展开即可步上彩岩高台、御风飞穿三孔虹桥！再以 5 颗折纸星重绘五重晴霞塔，我为你点起满峡【上元孔明灯夜】！」',
    introEn: '"Camel bells echo across Zhangye Rainbow Danxia beside Silk-Road yurts and golden poplars, yet the gale sheared off our cliff steps! Pull the Danxia Accordion Escalator tab to climb the striped mesa, glide through the Three-Arch Bridge, and restore the Pagoda with 5 Stars for our Sky-Lantern Night!"',
    doneZh: '「满峡谷的孔明灯映照七彩丹霞！右上角随时可切换【上元夜】赏灯。最后一枚书脊印在北方的雪域高原雪山，守卷人星澈在藏式白塔与风马经幡下等你！」',
    doneEn: '"Sky lanterns glow over the rainbow Danxia cliffs! Toggle Night Festival anytime in the top bar. The final Spine-Seal rests on the Snowpeak Plateau—Archivist Lumina awaits beside the Tibetan stupa and prayer flags!"',
    palette: { coat: 0xb33339, hat: 0xc49f68, accent: 0xe5b34f }
  },
  {
    chapter: 3,
    id: 'act4',
    wonderId: 'citadel',
    cost: 6,
    upgradeId: 'iceDash',
    npcNameZh: '雪域守卷人 · 星澈',
    npcNameEn: 'Plateau Archivist Lumina',
    sealZh: '雪',
    titleZh: '第四章 · 雪域高原白塔与金顶归卷',
    titleEn: 'Act IV · Tibetan Plateau, Stupa & Golden Palace',
    objectiveRestoreZh: '拨动【藏式转经筒】、展开【布达拉 V-Fold 大展阁】、翻转【冰桥】祈福玛尼堆，以 6 星重塑金顶圣殿',
    objectiveRestoreEn: 'Spin Tibetan Prayer Wheels, unfold V-Fold Potala Palace, flip Glacier Bridge & stack Mani stones (6 Stars)',
    objectiveDoneZh: '四方书脊印全部圆满！江南、成都、丹霞、雪域四境重焕生机，自由漫游、造景或拍明信片留念吧',
    objectiveDoneEn: 'All 4 Spine-Seals restored! Jiangnan, Chengdu, Danxia & Snowpeak Plateau shine anew — roam freely or stamp postcards!',
    upgradeNameZh: '破冰银刃（冰面滑行提速 + Space 冰上疾冲）',
    upgradeNameEn: 'Frost-Edge Skates (Faster Skating + Space Ice-Dash)',
    badgeZh: '冰刃',
    badgeEn: 'Skates',
    introZh: '「扎西德勒，制图师！五彩风马经幡在藏式白塔间猎猎生风，高原牦牛群守望冰河。先去触发【星轨翻页冰桥】让冰页翻折架通两岸，再踏冰疾驰穿过冰晶穿门。只要以 6 颗折纸星重塑【雪域金顶圣殿】，四方书脊印便将彻底归位！」',
    introEn: '"Tashi Delek, Cartographer! Five-color prayer flags flutter from the Tibetan white stupa while shaggy yaks graze by the frozen river. Flip the Glacier Page-Bridge, skate the Ice Slalom Gates, and bring 6 Stars to restore the Snowpeak Golden Palace!"',
    doneZh: '「四印合璧，山河归卷！江南水乡、成都平原、西北丹霞与雪域高原皆因你的足迹重焕光华。愿你怀揣【破冰银刃】与全套旅艺，随时回访这片纸上山河。」',
    doneEn: '"All four Spine-Seals are united! Jiangnan, Chengdu Plain, Northwest Danxia, and the Snowpeak Plateau breathe anew beneath your footsteps."',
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
