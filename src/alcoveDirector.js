import * as THREE from 'three';
import { MG_W, MG_H, makeT } from './mgKit.js';
import { createTeaGame } from './mgTea.js';
import { createWishGame } from './mgWish.js';
import { createHoneyGame } from './mgHoney.js';
import { createOmikujiGame } from './mgOmikuji.js';
import { createSwingGame } from './mgSwing.js';
import { createBambooGame } from './mgBamboo.js';
import { createTelescopeGame } from './mgTelescope.js';
import {
  createAlcoveMarker,
  createOmikujiRope,
  createTetheredKite,
  createHoneyCrate,
  createStoryLectern,
  createSeasonStele
} from './alcoveRewards.js';

// ============================================================================
// alcoveDirector.js — Secret Alcove Mini-game Director
// Detects the traveler near a sub-branch alcove, opens a washi-card overlay
// running the alcove's bespoke canvas mini-game, shows a result card, persists
// progress (localStorage) and triggers the 3D consequences in the pop-up book.
// ============================================================================

export const ALCOVE_GAMES = {
  tea_pavilion: {
    id: 'tea',
    factory: createTeaGame,
    titleZh: '春山点茶 · 四季更迭',
    titleEn: 'Tea of Seasons',
    subZh: '樱花曲水茶亭',
    subEn: 'Sakura Brook Tea Pavilion',
    promptZh: '按 [E] 入亭点茶 · 一盏茶唤起四季更迭',
    promptEn: 'Press [E] · Whisk a bowl of tea and turn the seasons',
    seal: '茶',
    markerY: 1.55
  },
  waterfall: {
    id: 'wish',
    factory: createWishGame,
    titleZh: '三叠飞瀑 · 折纸许愿船',
    titleEn: 'Wish Boats of the Falls',
    subZh: '山涧三叠飞瀑',
    subEn: 'Three-Tier Paper Waterfall',
    promptZh: '按 [E] 折一只许愿纸船 · 放流三叠飞瀑',
    promptEn: 'Press [E] · Fold a wish boat and release it down the falls',
    seal: '愿',
    markerY: 2.6
  },
  flower_terraces: {
    id: 'honey',
    factory: createHoneyGame,
    titleZh: '梯田引蜂 · 百花酿蜜',
    titleEn: 'Terrace Bee Garden',
    subZh: '叠层梯田花圃',
    subEn: 'Terraced Flower Apiary',
    promptZh: '按 [E] 引蜂采花 · 酿一罐百花蜜',
    promptEn: 'Press [E] · Guide the bee and brew wildflower honey',
    seal: '蜜',
    markerY: 1.35
  },
  mountain_shrine: {
    id: 'omikuji',
    factory: createOmikujiGame,
    titleZh: '鸟居石祠 · 御神签',
    titleEn: 'Shrine Fortune Slip',
    subZh: '隐世鸟居石祠',
    subEn: 'Mountain Torii Shrine',
    promptZh: '按 [E] 参拜求签 · 系一纸御神签',
    promptEn: 'Press [E] · Pay respects and draw a fortune',
    seal: '签',
    markerY: 1.75
  },
  woodland_booknook: {
    id: 'swing',
    factory: createSwingGame,
    titleZh: '古树秋千 · 拾遗书页',
    titleEn: 'Swing for Lost Pages',
    subZh: '古树秋千书屋',
    subEn: 'Woodland Swing & Book Nook',
    promptZh: '按 [E] 荡起秋千 · 拾回散落的书页',
    promptEn: 'Press [E] · Swing high to catch the lost pages',
    seal: '书',
    markerY: 2.1
  },
  bamboo_grove: {
    id: 'bamboo',
    factory: createBambooGame,
    titleZh: '翠竹惊鹿 · 听竹节拍',
    titleEn: 'Shishi-odoshi Rhythm',
    subZh: '翠竹添水唐臼',
    subEn: 'Bamboo Shishi-odoshi Grove',
    promptZh: '按 [E] 静坐竹下 · 听惊鹿节拍',
    promptEn: 'Press [E] · Sit beneath the bamboo and keep the rhythm',
    seal: '竹',
    markerY: 2.05
  },
  glider_belvedere: {
    id: 'telescope',
    factory: createTelescopeGame,
    titleZh: '云崖远眺 · 千里镜寻踪',
    titleEn: 'Spyglass of the Cliffs',
    subZh: '云崖鲤鱼旗台',
    subEn: 'Koinobori Cliff Belvedere',
    promptZh: '按 [E] 执千里镜 · 远眺寻踪',
    promptEn: 'Press [E] · Raise the spyglass and seek far-off wonders',
    seal: '望',
    markerY: 1.9
  }
};

export const ALCOVE_ORDER = [
  'tea_pavilion',
  'waterfall',
  'flower_terraces',
  'mountain_shrine',
  'woodland_booknook',
  'bamboo_grove',
  'glider_belvedere'
];

const STORE_KEY = 'popupAtlas.alcoves.v1';
const SEASON_NAME = {
  spring: ['春 · 樱', 'Spring'],
  summer: ['夏 · 荷', 'Summer'],
  autumn: ['秋 · 枫', 'Autumn'],
  winter: ['冬 · 雪', 'Winter']
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        best: s.best || {},
        plays: s.plays || {},
        props: s.props || {},
        wishes: Array.isArray(s.wishes) ? s.wishes.slice(-12) : [],
        stories: Array.isArray(s.stories) ? s.stories.slice(-4) : [],
        fortunes: Array.isArray(s.fortunes) ? s.fortunes.slice(-6) : [],
        season: s.season || null
      };
    }
  } catch (e) {
    /* ignore corrupted storage */
  }
  return { best: {}, plays: {}, props: {}, wishes: [], stories: [], fortunes: [], season: null };
}

export class AlcoveDirector {
  /**
   * opts: {
   *   mats, audio, getLang: () => 'zh'|'en',
   *   onReward(type, result, record) -> { lineZh, lineEn } (applies 3D/global consequences),
   *   onOpenChange(isOpen)
   * }
   */
  constructor(opts) {
    this.mats = opts.mats;
    this.audio = opts.audio;
    this.getLang = opts.getLang;
    this.onReward = opts.onReward;
    this.onOpenChange = opts.onOpenChange;

    this.records = new Map(); // key -> record
    this.state = loadState();
    this.active = null; // { record, def, game, finished, result, resultShownAt }
    this.time = 0;

    // DOM
    this.el = {
      overlay: document.getElementById('mg-overlay'),
      sheet: document.getElementById('mg-sheet'),
      seal: document.getElementById('mg-seal'),
      title: document.getElementById('mg-title'),
      sub: document.getElementById('mg-sub'),
      steps: document.getElementById('mg-steps'),
      stepLabel: document.getElementById('mg-step-label'),
      canvas: document.getElementById('mg-canvas'),
      hint: document.getElementById('mg-hint'),
      close: document.getElementById('mg-close'),
      result: document.getElementById('mg-result'),
      resultSeal: document.getElementById('mg-result-seal'),
      resultStars: document.getElementById('mg-result-stars'),
      resultTitle: document.getElementById('mg-result-title'),
      resultSummary: document.getElementById('mg-result-summary'),
      resultReward: document.getElementById('mg-result-reward'),
      resultBtn: document.getElementById('mg-result-btn')
    };
    this.g = this.el.canvas.getContext('2d');

    this._bindDom();
  }

  // --------------------------------------------------------------------------
  // Persistence
  // --------------------------------------------------------------------------
  save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(this.state));
    } catch (e) {
      /* storage may be unavailable (private mode / sandbox) */
    }
  }

  get completedCount() {
    return ALCOVE_ORDER.filter((t) => (this.state.best[t] || 0) > 0).length;
  }

  // --------------------------------------------------------------------------
  // World registration
  // --------------------------------------------------------------------------
  onAlcoveBuilt(record) {
    const def = ALCOVE_GAMES[record.type];
    if (!def) return;
    this.records.set(record.key, record);

    // Anchor group in the vignette's local frame (rides the pop-up fold animation)
    const anchor = new THREE.Group();
    anchor.rotation.y = record.rotY;
    record.pivot.add(anchor);
    record.anchor = anchor;

    // Floating completion marker
    const marker = createAlcoveMarker(this.mats);
    marker.position.set(0, def.markerY, 0.15);
    marker.userData.setDone((this.state.best[record.type] || 0) > 0);
    anchor.add(marker);
    record.marker = marker;
    const seed = (record.chunkIdx * 1.7) % 6.28;
    record.animatedNodes.push({ userData: { animate: (t) => marker.userData.animate(t, seed) } });

    this._attachPersistentProps(record);
  }

  onChunkDisposed(chunkIdx) {
    for (const [key, rec] of this.records) {
      if (rec.chunkIdx === chunkIdx) this.records.delete(key);
    }
  }

  _propsFor(key) {
    if (!this.state.props[key]) this.state.props[key] = {};
    return this.state.props[key];
  }

  _attachPersistentProps(record) {
    const p = this.state.props[record.key] || {};
    const anchor = record.anchor;
    const anim = record.animatedNodes;

    if (record.type === 'tea_pavilion') {
      const stele = createSeasonStele(this.mats);
      stele.position.set(1.22, 0, 0.92);
      stele.rotation.y = -0.35;
      const info = this.state.season ? SEASON_NAME[this.state.season] : null;
      stele.userData.setSeal(info ? info[0][0] : '茶');
      anchor.add(stele);
      record.stele = stele;
    }

    if (record.type === 'mountain_shrine' && p.knots > 0) {
      this._ensureRope(record).userData.setKnots(p.knots);
    }

    if (record.type === 'glider_belvedere' && p.kite) {
      this._ensureKite(record, p.kite);
    }

    if (record.type === 'flower_terraces' && p.jars > 0) {
      const crate = this._ensureCrate(record);
      crate.userData.setJars(p.jars);
      if (!record.butterfliesAdded && p.jars >= 3) {
        crate.userData.addButterflies(anchor, anim, record.chunkIdx * 3.3);
        record.butterfliesAdded = true;
      }
    }

    if (record.type === 'woodland_booknook' && p.pages > 0) {
      this._ensureLectern(record).userData.setPages(p.pages);
    }
  }

  _ensureRope(record) {
    if (!record.rope) {
      const rope = createOmikujiRope(this.mats);
      rope.position.set(1.32, 0, 0.82);
      rope.rotation.y = -0.45;
      record.anchor.add(rope);
      record.animatedNodes.push(rope);
      record.rope = rope;
    }
    return record.rope;
  }

  _ensureKite(record, color) {
    if (!record.kite) {
      const kite = createTetheredKite(this.mats, color);
      kite.position.set(0.1, 0, 0.1);
      record.anchor.add(kite);
      record.animatedNodes.push(kite);
      record.kite = kite;
    }
    return record.kite;
  }

  _ensureCrate(record) {
    if (!record.crate) {
      const crate = createHoneyCrate(this.mats);
      crate.position.set(-1.28, 0, 1.05);
      crate.rotation.y = 0.3;
      record.anchor.add(crate);
      record.crate = crate;
    }
    return record.crate;
  }

  _ensureLectern(record) {
    if (!record.lectern) {
      const lectern = createStoryLectern(this.mats);
      lectern.position.set(1.18, 0, 0.95);
      lectern.rotation.y = -0.5;
      record.anchor.add(lectern);
      record.animatedNodes.push(lectern);
      record.lectern = lectern;
    }
    return record.lectern;
  }

  refreshSeasonSteles(seasonId) {
    const info = seasonId ? SEASON_NAME[seasonId] : null;
    for (const rec of this.records.values()) {
      if (rec.stele) rec.stele.userData.setSeal(info ? info[0][0] : '茶');
    }
  }

  // --------------------------------------------------------------------------
  // Proximity
  // --------------------------------------------------------------------------
  findNearby(pos, maxDist = 2.6) {
    let best = null;
    let bestD = maxDist;
    for (const rec of this.records.values()) {
      if (rec.popup && rec.popup.progress < 0.8) continue;
      const d = Math.hypot(rec.x - pos.x, rec.z - pos.z);
      if (d < bestD) {
        bestD = d;
        best = rec;
      }
    }
    return best;
  }

  promptFor(record) {
    const def = ALCOVE_GAMES[record.type];
    if (!def) return '';
    const lang = this.getLang();
    const best = this.state.best[record.type] || 0;
    const stars = best ? ` · ${'★'.repeat(best)}${'☆'.repeat(3 - best)}` : '';
    return (lang === 'zh' ? def.promptZh : def.promptEn) + stars;
  }

  // --------------------------------------------------------------------------
  // Overlay lifecycle
  // --------------------------------------------------------------------------
  get isOpen() {
    return !!this.active;
  }

  open(record) {
    if (this.active || !record) return;
    const def = ALCOVE_GAMES[record.type];
    if (!def) return;
    const lang = this.getLang();
    const t = makeT(lang);

    this.el.title.textContent = lang === 'zh' ? def.titleZh : def.titleEn;
    this.el.sub.textContent = lang === 'zh' ? `子分支秘境 · ${def.subZh}` : `Secret Alcove · ${def.subEn}`;
    this.el.seal.textContent = def.seal;
    this.el.steps.innerHTML = '';
    this.el.stepLabel.textContent = '';
    this.el.hint.textContent = '';
    this.el.result.classList.remove('show');
    this.el.close.textContent = lang === 'zh' ? '离开 · Esc' : 'Leave · Esc';
    this.el.overlay.classList.add('open');
    this._resizeCanvas();

    const active = { record, def, game: null, finished: false, result: null, finishAt: 0 };
    this.active = active;

    const sfx = this._makeSfx();
    const ctx = {
      width: MG_W,
      height: MG_H,
      lang,
      t,
      sfx,
      setStep: (index, total, zh, en) => this._setStep(index, total, lang === 'zh' ? zh : en),
      setHint: (zh, en) => {
        this.el.hint.textContent = lang === 'zh' ? zh : en;
      },
      finish: (result) => {
        if (active.finished) return;
        active.finished = true;
        active.result = result || { stars: 1 };
        active.finishAt = this.time;
      }
    };

    try {
      active.game = def.factory(ctx);
    } catch (err) {
      console.error('[AlcoveDirector] failed to start mini-game', record.type, err);
      active.game = null;
      ctx.finish({ stars: 1, fallback: true, titleZh: '静观片刻', titleEn: 'A Quiet Moment', summaryZh: '秘境暂时安静，你在此静坐片刻。', summaryEn: 'The alcove is quiet; you rest here a while.', payload: {} });
    }

    if (this.audio) this.audio.playPaperFold(0.9, 0.12);
    if (this.onOpenChange) this.onOpenChange(true);
  }

  close(applyReward = false) {
    const active = this.active;
    if (!active) return;
    try {
      if (active.game && active.game.destroy) active.game.destroy();
    } catch (e) {
      /* ignore */
    }
    this.el.overlay.classList.remove('open');
    this.el.result.classList.remove('show');
    this.active = null;
    if (applyReward && active.result) this._applyResult(active);
    if (this.onOpenChange) this.onOpenChange(false);
  }

  _applyResult(active) {
    const { record, result } = active;
    if (result.fallback) return; // a crashed/aborted game never counts as completion
    const type = record.type;
    const stars = Math.max(1, Math.min(3, result.stars || 1));
    this.state.best[type] = Math.max(this.state.best[type] || 0, stars);
    this.state.plays[type] = (this.state.plays[type] || 0) + 1;
    const payload = result.payload || {};
    const props = this._propsFor(record.key);

    switch (type) {
      case 'tea_pavilion':
        if (payload.season) this.state.season = payload.season;
        break;
      case 'waterfall':
        if (payload.wish && payload.wish.char) {
          this.state.wishes.push({ char: payload.wish.char, lineZh: payload.wish.lineZh || '', lineEn: payload.wish.lineEn || '', color: payload.paperColor || '#ffffff' });
          this.state.wishes = this.state.wishes.slice(-12);
        }
        break;
      case 'flower_terraces': {
        const jars = Math.max(1, payload.jars || 1);
        props.jars = Math.min(6, (props.jars || 0) + jars);
        const crate = this._ensureCrate(record);
        crate.userData.setJars(props.jars);
        if (!record.butterfliesAdded && props.jars >= 3) {
          crate.userData.addButterflies(record.anchor, record.animatedNodes, record.chunkIdx * 3.3);
          record.butterfliesAdded = true;
        }
        break;
      }
      case 'mountain_shrine':
        props.knots = Math.min(14, (props.knots || 0) + 1);
        this._ensureRope(record).userData.setKnots(props.knots);
        if (payload.rank) {
          this.state.fortunes.push({ rank: payload.rank, rankEn: payload.rankEn || '', verseZh: payload.verseZh || '', number: payload.number || 0 });
          this.state.fortunes = this.state.fortunes.slice(-6);
        }
        break;
      case 'woodland_booknook':
        props.pages = Math.min(5, Math.max(props.pages || 0, payload.pages || 1));
        this._ensureLectern(record).userData.setPages(props.pages);
        if (payload.storyZh) {
          this.state.stories.push({ zh: payload.storyZh, en: payload.storyEn || '' });
          this.state.stories = this.state.stories.slice(-4);
        }
        break;
      case 'glider_belvedere': {
        const palette = [0xf07f6c, 0x6db3dc, 0xf4c44e, 0x9b8ad4];
        props.kite = props.kite || palette[Math.abs(record.chunkIdx) % palette.length];
        this._ensureKite(record, props.kite);
        break;
      }
      default:
        break;
    }

    if (record.marker) record.marker.userData.setDone(true);
    for (const rec of this.records.values()) {
      if (rec.type === type && rec.marker) rec.marker.userData.setDone(true);
    }
    this.save();

    if (this.onReward) this.onReward(type, { ...result, stars }, record);
  }

  _rewardLine(type, result) {
    const p = result.payload || {};
    const lang = this.getLang();
    const zh = lang === 'zh';
    switch (type) {
      case 'tea_pavilion': {
        const s = SEASON_NAME[p.season] || SEASON_NAME.spring;
        return zh ? `四季更迭 · 整本立体书将步入「${s[0]}」` : `The whole atlas will turn to ${s[1]}`;
      }
      case 'waterfall':
        return zh
          ? `许愿船「${p.wish?.char || '愿'}」将顺三叠飞瀑而下，汇入主河远行`
          : `Your “${p.wish?.char || '愿'}” boat will ride the falls into the great river`;
      case 'flower_terraces':
        return zh ? `百花蜜 +${Math.max(1, p.jars || 1)} 罐 · 蜜罐将陈列于梯田旁` : `+${Math.max(1, p.jars || 1)} honey jar(s) set beside the terraces`;
      case 'mountain_shrine':
        return zh ? `「${p.rank || '吉'}」签将系于石祠签绳之上` : `Your ${p.rankEn || 'fortune'} slip will be tied to the shrine rope`;
      case 'woodland_booknook':
        return zh ? `拾回书页 ${p.pages || 1} 张 · 书台上将飞舞散页` : `${p.pages || 1} page(s) recovered · they'll flutter over the lectern`;
      case 'bamboo_grove':
        return zh ? `竹叶舟将顺流而去 · 准确率 ${Math.round((p.accuracy || 0) * 100)}%` : `Bamboo-leaf boats set adrift · ${Math.round((p.accuracy || 0) * 100)}% accuracy`;
      case 'glider_belvedere':
        return zh ? `纸鸢将升空于云崖之上 · 寻得 ${p.found || 0}/6` : `A paper kite will rise over the cliff · ${p.found || 0}/6 found`;
      default:
        return '';
    }
  }

  _showResult() {
    const active = this.active;
    if (!active || !active.result) return;
    const r = active.result;
    const lang = this.getLang();
    const zh = lang === 'zh';
    const stars = Math.max(1, Math.min(3, r.stars || 1));
    this.el.resultSeal.textContent = active.def.seal;
    this.el.resultStars.innerHTML = [0, 1, 2]
      .map((i) => `<span class="${i < stars ? 'on' : ''}">★</span>`)
      .join('');
    this.el.resultTitle.textContent = (zh ? r.titleZh : r.titleEn) || (zh ? '秘境雅事 · 圆满' : 'Alcove Complete');
    this.el.resultSummary.textContent = (zh ? r.summaryZh : r.summaryEn) || '';
    const starLine = zh ? `折纸星 +${stars}` : `+${stars} origami stars`;
    this.el.resultReward.textContent = `${this._rewardLine(active.record.type, r)}  ·  ${starLine}`;
    this.el.resultBtn.textContent = zh ? '收下 · 回到书页' : 'Accept · Return to the Atlas';
    this.el.result.classList.add('show');
    if (this.audio) this.audio.playWonderStamp();
    active.resultShown = true;
  }

  // --------------------------------------------------------------------------
  // Frame update
  // --------------------------------------------------------------------------
  update(dt, time) {
    this.time = time;
    const active = this.active;
    if (!active) return;

    const game = active.game;
    if (game) {
      try {
        game.update(Math.min(0.05, dt), time);
      } catch (err) {
        console.error('[AlcoveDirector] mini-game update error', err);
        active.game = null;
        if (!active.finished) {
          active.finished = true;
          active.result = { stars: 1, fallback: true, payload: {} };
          active.finishAt = time;
        }
      }
    }

    // Draw
    const g = this.g;
    const c = this.el.canvas;
    const scale = c.width / MG_W;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    if (active.game) {
      try {
        active.game.draw(g);
      } catch (err) {
        console.error('[AlcoveDirector] mini-game draw error', err);
        active.game = null;
      }
    } else {
      g.fillStyle = '#fbf7ee';
      g.fillRect(0, 0, MG_W, MG_H);
    }

    if (active.finished && !active.resultShown && time - active.finishAt > 0.9) {
      this._showResult();
    }
  }

  // --------------------------------------------------------------------------
  // Input
  // --------------------------------------------------------------------------
  handleKeyDown(e) {
    const active = this.active;
    if (!active) return false;
    if (e.code === 'Escape') {
      this.close(active.resultShown);
      return true;
    }
    if (active.resultShown) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        this.close(true);
      }
      return true;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!active.finished && active.game && active.game.keyDown) {
      try {
        active.game.keyDown(e.code);
      } catch (err) {
        console.error(err);
      }
    }
    return true;
  }

  handleKeyUp(e) {
    const active = this.active;
    if (!active) return false;
    if (!active.finished && active.game && active.game.keyUp) {
      try {
        active.game.keyUp(e.code);
      } catch (err) {
        console.error(err);
      }
    }
    return true;
  }

  _toLogical(e) {
    const rect = this.el.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * MG_W,
      y: ((e.clientY - rect.top) / rect.height) * MG_H
    };
  }

  _bindDom() {
    const c = this.el.canvas;
    c.addEventListener('pointerdown', (e) => {
      const a = this.active;
      if (!a || a.finished || !a.game) return;
      e.preventDefault();
      try {
        c.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      const p = this._toLogical(e);
      if (a.game.pointerDown) {
        try {
          a.game.pointerDown(p.x, p.y);
        } catch (err) {
          console.error(err);
        }
      }
    });
    c.addEventListener('pointermove', (e) => {
      const a = this.active;
      if (!a || a.finished || !a.game || !a.game.pointerMove) return;
      const p = this._toLogical(e);
      try {
        a.game.pointerMove(p.x, p.y);
      } catch (err) {
        console.error(err);
      }
    });
    const up = (e) => {
      const a = this.active;
      if (!a || a.finished || !a.game || !a.game.pointerUp) return;
      const p = this._toLogical(e);
      try {
        a.game.pointerUp(p.x, p.y);
      } catch (err) {
        console.error(err);
      }
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    this.el.close.addEventListener('click', () => this.close(!!(this.active && this.active.resultShown)));
    this.el.resultBtn.addEventListener('click', () => this.close(true));
    this.el.overlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.overlay.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    window.addEventListener('resize', () => {
      if (this.active) this._resizeCanvas();
    });
  }

  _resizeCanvas() {
    const c = this.el.canvas;
    const rect = c.getBoundingClientRect();
    const cssW = rect.width || MG_W;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(cssW * dpr);
    c.height = Math.round((cssW * MG_H / MG_W) * dpr);
  }

  _setStep(index, total, label) {
    const steps = this.el.steps;
    if (steps.childElementCount !== total) {
      steps.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const d = document.createElement('span');
        steps.appendChild(d);
      }
    }
    [...steps.children].forEach((d, i) => {
      d.className = i < index ? 'done' : i === index ? 'on' : '';
    });
    this.el.stepLabel.textContent = label || '';
  }

  _makeSfx() {
    const a = this.audio;
    const safe = (fn) => (...args) => {
      try {
        if (a && a.enabled) fn(...args);
      } catch (e) {
        /* audio is decorative */
      }
    };
    return {
      note: safe((i, gn, d) => a.note(i, gn, d)),
      chime: safe((f, gn, d) => a.chime(f, gn, d)),
      fold: safe((p, v) => a.fold(p, v)),
      clack: safe((p, v) => a.clack(p, v)),
      splash: safe((v, d) => a.splash(v, d)),
      whisk: safe((v) => a.whisk(v)),
      bell: safe((f, v) => a.bell(f, v)),
      clap: safe((v) => a.clap(v)),
      tick: safe((v) => a.tick(v)),
      pop: safe((v) => a.pop(v)),
      success: safe(() => a.success()),
      miss: safe(() => a.miss())
    };
  }

  // --------------------------------------------------------------------------
  // QA helper: instantly complete an alcove with a given result (used by tests)
  // --------------------------------------------------------------------------
  debugComplete(type, result = {}) {
    const rec = [...this.records.values()].find((r) => r.type === type);
    if (!rec) return false;
    const def = ALCOVE_GAMES[type];
    if (this.active) this.close(false);
    this.open(rec);
    if (this.active) {
      this.active.finished = true;
      this.active.result = {
        stars: 3,
        titleZh: def ? `${def.titleZh} · 圆满` : '秘境雅事 · 圆满',
        titleEn: def ? `${def.titleEn} · Complete` : 'Alcove Complete',
        summaryZh: '',
        summaryEn: '',
        payload: {},
        ...result
      };
      this.active.finishAt = this.time - 1;
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // Ledger section (秘境雅事录)
  // --------------------------------------------------------------------------
  renderLedger(container) {
    if (!container) return;
    const lang = this.getLang();
    const zh = lang === 'zh';
    const cards = ALCOVE_ORDER.map((type) => {
      const def = ALCOVE_GAMES[type];
      const best = this.state.best[type] || 0;
      const plays = this.state.plays[type] || 0;
      const stars = [0, 1, 2].map((i) => `<i class="${i < best ? 'on' : ''}">★</i>`).join('');
      return `
        <div class="alcove-card ${best ? 'done' : ''}">
          <span class="alcove-seal">${def.seal}</span>
          <div class="alcove-meta">
            <div class="alcove-name">${zh ? def.titleZh : def.titleEn}</div>
            <div class="alcove-sub">${zh ? def.subZh : def.subEn}${plays ? ` · ${zh ? '已游' : 'played'} ${plays}` : ''}</div>
          </div>
          <div class="alcove-stars">${best ? stars : `<em>${zh ? '未至' : 'unvisited'}</em>`}</div>
        </div>`;
    }).join('');

    const wishes = this.state.wishes.length
      ? this.state.wishes.map((w) => `<span class="wish-chip" style="--paper:${w.color}" title="${zh ? w.lineZh : w.lineEn}">${w.char}</span>`).join('')
      : `<em>${zh ? '尚未放流许愿船' : 'No wish boats released yet'}</em>`;

    const lastFortune = this.state.fortunes[this.state.fortunes.length - 1];
    const lastStory = this.state.stories[this.state.stories.length - 1];
    const season = this.state.season ? SEASON_NAME[this.state.season] : null;

    container.innerHTML = `
      <div class="alcove-head">
        <h3>${zh ? '秘境雅事录' : 'Alcove Pastimes'}</h3>
        <span>${zh ? `已得雅趣 ${this.completedCount}/7` : `${this.completedCount}/7 pastimes enjoyed`}${season ? ` · ${zh ? '当前时令' : 'Season'} ${zh ? season[0] : season[1]}` : ''}</span>
      </div>
      <div class="alcove-grid">${cards}</div>
      <div class="alcove-extras">
        <div><b>${zh ? '许愿船' : 'Wish boats'}</b><div class="wish-row">${wishes}</div></div>
        ${lastFortune ? `<div><b>${zh ? '最新御神签' : 'Latest fortune'}</b><p>「${lastFortune.rank}」 ${lastFortune.verseZh && zh ? lastFortune.verseZh : lastFortune.rankEn || ''}</p></div>` : ''}
        ${lastStory ? `<div><b>${zh ? '拾遗书页' : 'Recovered story'}</b><p>${zh ? lastStory.zh : lastStory.en}</p></div>` : ''}
      </div>`;
  }
}
