// ============================================================================
// mgBamboo.js — 「翠竹惊鹿 · 听竹节拍」 / "Shishi-odoshi Rhythm"
// Meditative side-view zen garden rhythm mini-game for Pop-up Atlas.
// ============================================================================
import {
  MG_W, MG_H, PALETTE, FONT_SERIF, FONT_SANS,
  clamp, lerp, invLerp, easeOutCubic, easeInOutSine, easeOutBack, seededRandom, rgba, mixColor,
  drawPaperBackground,
  watercolorBlob, roundRect, drawCard, drawText, drawSeal, drawRing,
  createFloaters, createParticles, drawHillBand, makeT
} from './mgKit.js';

// Calm 16-beat evolving rhythm chart: intervals in 0.90..1.80s,
// gentle syncopations in the middle, and a soft accelerando at the end.
const BEAT_INTERVALS = [
  1.75, 1.75, 1.65,
  1.45, 1.00, 1.65, 1.40,
  1.02, 1.50, 0.96, 1.62,
  1.32, 1.15, 1.00, 0.90
];
const LEAD_IN = 2.65;
const APPROACH_WIN = 1.30; // constant visual shrink window (seconds)
const PERFECT_WIN = 0.070;
const GOOD_WIN = 0.140;
const HIT_SEARCH_WIN = 0.340;
const AUTO_MISS_DELAY = 0.180;

const PENTATONIC = [2, 4, 7, 9, 12, 9, 7, 4];

export function createBambooGame(ctx) {
  const W = ctx.width || MG_W;
  const H = ctx.height || MG_H;
  const t = ctx.t || makeT(ctx.lang);

  const sfx = {
    note: (i, g, d) => ctx.sfx?.note?.(i, g, d),
    clack: (p, v) => ctx.sfx?.clack?.(p, v),
    splash: (v, d) => ctx.sfx?.splash?.(v, d),
    bell: (f, v) => ctx.sfx?.bell?.(f, v),
    fold: (p, v) => ctx.sfx?.fold?.(p, v),
    tick: (v) => ctx.sfx?.tick?.(v),
    success: () => ctx.sfx?.success?.()
  };

  // Zen garden coordinates
  const PIVOT_X = 376;
  const PIVOT_Y = 236;
  const TUBE_LEFT = 118;
  const TUBE_RIGHT = 112;
  const REST_ANGLE = -0.30;
  const POUR_ANGLE = 0.46;
  const STONE_X = 263;
  const STONE_Y = 272;
  const SPOUT_X = 484;
  const SPOUT_Y = 152;
  const BASIN_X = 506;
  const BASIN_Y = 358;
  const BASIN_RX = 142;
  const BASIN_RY = 34;

  // Build 16-beat chart
  const beats = [];
  {
    let cur = LEAD_IN;
    for (let i = 0; i < 16; i++) {
      beats.push({
        idx: i,
        time: cur,
        prevTime: i === 0 ? 0 : beats[i - 1].time,
        struck: false,
        poured: false,
        judged: false,
        grade: null // 'perfect' | 'good' | 'miss'
      });
      if (i < BEAT_INTERVALS.length) cur += BEAT_INTERVALS[i];
    }
  }
  const END_TIME = beats[beats.length - 1].time + 2.6;

  // Game state
  let state = 'playing'; // 'playing' | 'finished'
  let finishedCalled = false;
  let elapsed = 0;

  let combo = 0;
  let maxCombo = 0;
  let comboPop = 0;
  let perfectCount = 0;
  let goodCount = 0;
  let judgedCount = 0;
  let scoreSum = 0;
  let stepIdx = -1;

  let tubeAngle = REST_ANGLE;
  let fillLevel = 0;
  let pourStrength = 0;
  let stoneBounce = 0;
  let targetFlash = 0;
  let targetFlashColor = PALETTE.sage;

  // Koi swim & jump state
  const koiJump = { active: false, t: 0, startX: BASIN_X - 42, endX: BASIN_X + 52 };

  // Fixed pool of basin ripples
  const ripples = [];

  const floaters = createFloaters();
  const particles = createParticles();
  const heldKeys = new Set();

  // Ambient falling bamboo leaves
  const rnd = seededRandom(71.3);
  const bambooLeaves = Array.from({ length: 12 }, (_, i) => ({
    x: rnd() * W,
    y: rnd() * H * 0.85,
    vx: -16 - rnd() * 14,
    vy: 15 + rnd() * 14,
    rot: rnd() * Math.PI * 2,
    vr: (rnd() - 0.5) * 1.3,
    phase: rnd() * Math.PI * 2,
    len: 10 + rnd() * 6,
    color: i % 3 === 0 ? PALETTE.matcha : i % 3 === 1 ? PALETTE.sageLight : '#9bc488'
  }));

  // Offscreen static backdrop cache (built ONCE)
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = W;
  bgCanvas.height = H;
  buildZenBackdrop(bgCanvas.getContext('2d'), W, H, {
    PIVOT_X, PIVOT_Y, STONE_X, STONE_Y, SPOUT_X, SPOUT_Y, BASIN_X, BASIN_Y, BASIN_RX, BASIN_RY
  });

  function updateStep(currentBeatIdx) {
    const stage = clamp(Math.floor(currentBeatIdx / 4), 0, 3);
    if (stage !== stepIdx) {
      stepIdx = stage;
      const labels = [
        ['起势 · 聆水', 'Listen to the water'],
        ['微澜 · 应节', 'Flow with the rhythm'],
        ['竹影 · 错落', 'Catch the syncopations'],
        ['归寂 · 收韵', 'Gentle closing cadence']
      ];
      ctx.setStep?.(stage, 4, labels[stage][0], labels[stage][1]);
    }
  }

  updateStep(0);
  ctx.setHint?.(
    '看准缩向苔石的竹环，在竹筒「叩」石瞬间按 空格 或 点击',
    'Press Space or Click right as the bamboo strikes the mossy stone'
  );

  function spawnRipple(x, y, maxR = 46, color = PALETTE.snow, count = 1) {
    for (let i = 0; i < count; i++) {
      ripples.push({
        x,
        y,
        r: 4 + i * 6,
        maxR: maxR + i * 14,
        life: -i * 0.1,
        max: 1.05 + i * 0.2,
        color
      });
    }
  }

  function triggerKoiJump() {
    if (koiJump.active) return;
    koiJump.active = true;
    koiJump.t = 0;
    sfx.splash(0.32, 0.24);
    spawnRipple(koiJump.startX, BASIN_Y - 2, 42, PALETTE.snow, 2);
    particles.spawn(koiJump.startX, BASIN_Y - 4, {
      count: 10,
      shape: 'bubble',
      colors: [PALETTE.aqua, PALETTE.snow],
      speed: 95,
      angle: -Math.PI / 2,
      spread: 1.1,
      size: 4,
      life: 0.75,
      gravity: 160
    });
  }

  function judgeHit() {
    if (state !== 'playing') return;

    let best = null;
    let bestAbs = Infinity;
    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      if (b.judged) continue;
      const d = Math.abs(elapsed - b.time);
      if (d < bestAbs) {
        bestAbs = d;
        best = b;
      }
    }

    if (!best || bestAbs > HIT_SEARCH_WIN) {
      // Harmless stray tap well between beats
      sfx.tick(0.22);
      spawnRipple(BASIN_X + (Math.random() - 0.5) * 40, BASIN_Y, 26, rgba(PALETTE.snow, 0.7), 1);
      floaters.spawn(t('听水待落', 'Wait for strike'), STONE_X, STONE_Y - 44, PALETTE.inkSoft, 12);
      return;
    }

    best.judged = true;
    judgedCount++;
    const delta = elapsed - best.time;

    if (bestAbs <= PERFECT_WIN) {
      best.grade = 'perfect';
      perfectCount++;
      scoreSum += 1.0;
      combo++;
      comboPop = 1.0;
      if (combo > maxCombo) maxCombo = combo;

      targetFlash = 1.0;
      targetFlashColor = PALETTE.coral;
      sfx.note(PENTATONIC[best.idx % PENTATONIC.length], 0.44, 0.36);
      sfx.bell(880, 0.15);

      floaters.spawn(t('绝妙', 'Perfect!'), STONE_X, STONE_Y - 52, PALETTE.coral, 19);
      spawnRipple(BASIN_X - 18, BASIN_Y + 2, 62, PALETTE.snow, 3);
      particles.spawn(STONE_X, STONE_Y - 4, {
        count: 12,
        shape: 'petal',
        colors: [PALETTE.coral, PALETTE.gold, PALETTE.snow],
        speed: 115,
        size: 5.5,
        life: 0.9,
        gravity: 75
      });

      if (combo >= 6) triggerKoiJump();
    } else if (bestAbs <= GOOD_WIN) {
      best.grade = 'good';
      goodCount++;
      scoreSum += 0.7;
      combo++;
      comboPop = 0.85;
      if (combo > maxCombo) maxCombo = combo;

      targetFlash = 0.85;
      targetFlashColor = PALETTE.sage;
      sfx.note(PENTATONIC[best.idx % PENTATONIC.length], 0.34, 0.30);

      floaters.spawn(t('妙', 'Good'), STONE_X, STONE_Y - 48, PALETTE.sage, 17);
      spawnRipple(BASIN_X - 10, BASIN_Y + 3, 46, PALETTE.aqua, 2);
      particles.spawn(STONE_X, STONE_Y - 4, {
        count: 8,
        shape: 'petal',
        colors: [PALETTE.mint, PALETTE.sageLight, PALETTE.snow],
        speed: 90,
        size: 5,
        life: 0.8,
        gravity: 70
      });

      if (combo >= 6) triggerKoiJump();
    } else {
      best.grade = 'miss';
      combo = 0;
      targetFlash = 0.7;
      targetFlashColor = PALETTE.inkSoft;
      sfx.fold(0.75, 0.24);
      const label = delta < 0 ? t('早 · 错拍', 'Early') : t('迟 · 错拍', 'Late');
      floaters.spawn(label, STONE_X, STONE_Y - 44, PALETTE.inkSoft, 14);
      spawnRipple(BASIN_X, BASIN_Y + 2, 28, rgba(PALETTE.snow, 0.55), 1);
    }

    updateStep(best.idx);
  }

  function finishGame() {
    if (finishedCalled) return;
    finishedCalled = true;
    state = 'finished';

    // Catch any unjudged beats if needed
    const rawAcc = clamp(scoreSum / beats.length, 0, 1);
    const accuracy = Math.round(rawAcc * 1000) / 1000;
    const stars = accuracy >= 0.85 ? 3 : accuracy >= 0.60 ? 2 : 1;

    sfx.success();

    const titleZh = stars === 3 ? '心如止水' : stars === 2 ? '竹韵清心' : '听竹初悟';
    const titleEn = stars === 3 ? 'Still as Water' : stars === 2 ? 'Bamboo Serenity' : 'First Listen';
    const pct = Math.round(accuracy * 100);
    const summaryZh =
      stars === 3
        ? `竹落石鸣共十六声，拍拍合韵（准确度 ${pct}%），池中锦鲤亦跃波相迎。`
        : stars === 2
          ? `随流水听竹十六拍（准确度 ${pct}%），心神渐定，涟漪微漾。`
          : `初聆山林惊鹿竹韵（准确度 ${pct}%），细水仍在石间缓缓流淌。`;
    const summaryEn =
      stars === 3
        ? `Every bamboo strike rang clear (${pct}% accuracy) — even the koi leapt in harmony.`
        : stars === 2
          ? `A calm meditation through sixteen bamboo beats (${pct}% accuracy).`
          : `You listened along the quiet stream (${pct}% accuracy) as the bamboo kept its steady pulse.`;

    ctx.finish({
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        accuracy,
        perfect: perfectCount,
        maxCombo
      }
    });
  }

  // -------------------------------------------------------------------------
  // Update
  // -------------------------------------------------------------------------
  function update(dt) {
    elapsed += dt;

    // Ambient falling bamboo leaves
    for (let i = 0; i < bambooLeaves.length; i++) {
      const lf = bambooLeaves[i];
      lf.phase += dt * 1.9;
      lf.x += (lf.vx + Math.sin(lf.phase) * 10) * dt;
      lf.y += lf.vy * dt;
      lf.rot += lf.vr * dt;
      if (lf.y > H + 16 || lf.x < -20) {
        lf.x = 90 + ((i * 61 + elapsed * 31) % (W - 60));
        lf.y = -12;
      }
    }

    // Ripples update
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life += dt;
      if (rp.life >= rp.max) {
        ripples.splice(i, 1);
      }
    }

    // Koi jump update
    if (koiJump.active) {
      koiJump.t += dt * 1.15;
      if (koiJump.t >= 1) {
        koiJump.active = false;
        sfx.splash(0.24, 0.18);
        spawnRipple(koiJump.endX, BASIN_Y + 2, 46, PALETTE.snow, 2);
        particles.spawn(koiJump.endX, BASIN_Y, {
          count: 8,
          shape: 'bubble',
          colors: [PALETTE.aqua, PALETTE.snow],
          speed: 75,
          angle: -Math.PI / 2,
          spread: 1.0,
          size: 3.5,
          life: 0.6,
          gravity: 150
        });
      }
    }

    floaters.update(dt);
    particles.update(dt);
    stoneBounce = Math.max(0, stoneBounce - dt * 5.2);
    targetFlash = Math.max(0, targetFlash - dt * 3.6);
    comboPop = Math.max(0, comboPop - dt * 4.0);

    // Find next active beat to drive the physical shishi-odoshi tube
    let activeBeat = null;
    for (let i = 0; i < beats.length; i++) {
      if (!beats[i].struck) {
        activeBeat = beats[i];
        break;
      }
    }

    if (activeBeat) {
      const span = Math.max(0.5, activeBeat.time - activeBeat.prevTime);
      const u = clamp((elapsed - activeBeat.prevTime) / span, 0, 1);

      if (u < 0.68) {
        const settle = u < 0.08 && activeBeat.idx > 0 ? Math.sin((u / 0.08) * Math.PI) * 0.035 : 0;
        tubeAngle = REST_ANGLE + settle;
        fillLevel = easeInOutSine(u / 0.68);
        pourStrength = 0;
      } else if (u < 0.88) {
        const tTip = (u - 0.68) / 0.20;
        tubeAngle = lerp(REST_ANGLE, POUR_ANGLE, easeInOutSine(tTip));
        fillLevel = lerp(1, 0, tTip);
        pourStrength = Math.sin(tTip * Math.PI);
        if (!activeBeat.poured && u >= 0.77) {
          activeBeat.poured = true;
          sfx.splash(0.22, 0.22);
          spawnRipple(BASIN_X - 24, BASIN_Y - 2, 44, PALETTE.aqua, 2);
          particles.spawn(BASIN_X - 26, BASIN_Y - 6, {
            count: 7,
            shape: 'bubble',
            colors: [PALETTE.aqua, PALETTE.snow],
            speed: 65,
            angle: -Math.PI / 2,
            spread: 1.2,
            size: 3.5,
            life: 0.55,
            gravity: 160
          });
        }
      } else {
        const tSnap = (u - 0.88) / 0.12;
        tubeAngle = lerp(POUR_ANGLE, REST_ANGLE, tSnap * tSnap);
        fillLevel = 0;
        pourStrength = 0;
      }

      // Exact beat strike moment ("kokon!")
      if (elapsed >= activeBeat.time) {
        activeBeat.struck = true;
        tubeAngle = REST_ANGLE;
        stoneBounce = 1.0;
        sfx.clack(0.96 + (activeBeat.idx % 3) * 0.04, 0.78);
        particles.spawn(STONE_X, STONE_Y - 2, {
          count: 5,
          shape: 'dot',
          colors: [PALETTE.matcha, PALETTE.snow],
          speed: 55,
          angle: -Math.PI / 2,
          spread: 1.8,
          size: 3.5,
          life: 0.45,
          gravity: 90
        });
        updateStep(activeBeat.idx);
      }
    } else {
      // Post-beat 16 calm filling state
      const postT = clamp((elapsed - beats[beats.length - 1].time) / 2.6, 0, 1);
      tubeAngle = REST_ANGLE;
      fillLevel = postT * 0.65;
      pourStrength = 0;
    }

    if (state === 'playing') {
      // Auto-miss beats past +180ms without breaking music
      for (let i = 0; i < beats.length; i++) {
        const b = beats[i];
        if (!b.judged && elapsed > b.time + AUTO_MISS_DELAY) {
          b.judged = true;
          b.grade = 'miss';
          judgedCount++;
          combo = 0;
          floaters.spawn(t('迟 · 失拍', 'Late'), STONE_X, STONE_Y - 46, PALETTE.inkSoft, 14);
          updateStep(b.idx);
        }
      }

      if (elapsed >= END_TIME) {
        finishGame();
      }
    }
  }

  // -------------------------------------------------------------------------
  // Draw
  // -------------------------------------------------------------------------
  function draw(g) {
    drawPaperBackground(g, W, H);
    g.drawImage(bgCanvas, 0, 0);

    // Swaying top bamboo leaf sprays
    drawSwayingBambooSprays(g, elapsed);

    // Basin water ripples & subsurface/leaping koi
    drawBasinLife(g, BASIN_X, BASIN_Y, BASIN_RX, BASIN_RY, elapsed, ripples, koiJump);

    // Continuous water stream from spout into bamboo tube or pouring into basin
    drawWaterStreams(g, SPOUT_X, SPOUT_Y, PIVOT_X, PIVOT_Y, TUBE_RIGHT, tubeAngle, pourStrength, elapsed);

    // Pivoting bamboo shishi-odoshi tube (with visible rising water level) + front fork post
    drawShishiOdoshi(g, PIVOT_X, PIVOT_Y, TUBE_LEFT, TUBE_RIGHT, tubeAngle, fillLevel, stoneBounce);

    // Upcoming timing rings & filling arc at the mossy stone
    if (state === 'playing') {
      drawTimingCues(g, STONE_X, STONE_Y, elapsed, beats, fillLevel, targetFlash, targetFlashColor);
    }

    // Falling bamboo leaves
    for (let i = 0; i < bambooLeaves.length; i++) {
      const lf = bambooLeaves[i];
      drawBambooLeaf(g, lf.x, lf.y, lf.len, lf.color, lf.rot, 0.78);
    }

    particles.draw(g);
    floaters.draw(g);

    // Top-left: Progress & Accuracy HUD
    drawProgressHud(g, judgedCount, beats.length, scoreSum, t);

    // Top-right: Serif Combo HUD
    drawComboHud(g, W - 166, 16, combo, comboPop, t);
  }

  // -------------------------------------------------------------------------
  // Input handlers
  // -------------------------------------------------------------------------
  function pointerDown() {
    if (state !== 'playing') return;
    judgeHit();
  }

  function keyDown(code) {
    if (state !== 'playing') return;
    if (code === 'Space' || code === 'Enter' || code === 'ArrowDown' || code === 'KeyJ' || code === 'KeyK' || code === 'KeyF') {
      if (heldKeys.has(code)) return;
      heldKeys.add(code);
      judgeHit();
    }
  }

  function keyUp(code) {
    heldKeys.delete(code);
  }

  return {
    update,
    draw,
    pointerDown,
    keyDown,
    keyUp
  };
}

// ===========================================================================
// Scenic Illustration & Mechanics Helpers for mgBamboo.js
// ===========================================================================
function buildZenBackdrop(g, w, h, geo) {
  const { PIVOT_X, PIVOT_Y, STONE_X, STONE_Y, SPOUT_X, SPOUT_Y, BASIN_X, BASIN_Y, BASIN_RX, BASIN_RY } = geo;

  // Mist washes
  watercolorBlob(g, 190, 95, 175, PALETTE.sky, 0.28, 2.3);
  watercolorBlob(g, 560, 110, 185, PALETTE.mint, 0.25, 6.4);

  // Layered misty hills
  drawHillBand(g, 232, 20, '#d3e4da', 19.2, w, h, 0.008, true);
  drawHillBand(g, 278, 16, '#b7d0c1', 33.7, w, h, 0.011, true);

  // Far & mid celadon bamboo culms
  const stalks = [
    [52, 295, 8, '#a4c4b2', -0.03],
    [82, 305, 11, '#8eb6a0', 0.02],
    [138, 290, 7, '#a8c8b6', -0.02],
    [195, 310, 12, '#7da992', 0.015],
    [306, 298, 9, '#9ac0aa', -0.015],
    [588, 308, 13, '#72a189', -0.02],
    [624, 318, 10, '#8db59f', 0.025],
    [684, 322, 14, '#5e9078', -0.01],
    [726, 315, 9, '#85af98', 0.03]
  ];
  for (let i = 0; i < stalks.length; i++) {
    const [sx, sy, sw, col, tilt] = stalks[i];
    drawBambooStalk(g, sx, sy, sw, col, tilt);
  }

  // Raked gravel garden bed (kare-sansui)
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.12)';
  g.shadowBlur = 10;
  g.shadowOffsetY = -2;
  g.beginPath();
  g.moveTo(0, 324);
  g.quadraticCurveTo(w * 0.35, 310, w, 326);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.closePath();
  g.fillStyle = '#efe6d4';
  g.fill();
  g.restore();

  // Crisp paper-cut white top edge of gravel terrace
  g.save();
  g.beginPath();
  g.moveTo(0, 324);
  g.quadraticCurveTo(w * 0.35, 310, w, 326);
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 2;
  g.stroke();

  // Parallel raked gravel wave lines & concentric rock rings
  g.strokeStyle = 'rgba(158, 145, 120, 0.35)';
  g.lineWidth = 1.4;
  for (let row = 0; row < 6; row++) {
    const ry = 342 + row * 18;
    g.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const wave = Math.sin(x * 0.022 + row * 0.3) * 4;
      if (x === 0) g.moveTo(x, ry + wave);
      else g.lineTo(x, ry + wave);
    }
    g.stroke();
  }
  // Concentric raked rings around left decorative garden rock
  for (let r = 24; r <= 54; r += 10) {
    g.beginPath();
    g.ellipse(116, 400, r * 1.45, r * 0.52, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Decorative mossy accent stone in foreground-left gravel
  drawMossStone(g, 116, 396, 34, 18);

  // Carved stone water basin (tsukubai) on the right
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.18)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 4;
  g.beginPath();
  g.ellipse(BASIN_X, BASIN_Y + 6, BASIN_RX + 22, BASIN_RY + 14, 0, 0, Math.PI * 2);
  g.fillStyle = '#a9a59b';
  g.fill();
  g.restore();
  // White cut-edge on stone rim
  g.save();
  g.beginPath();
  g.ellipse(BASIN_X, BASIN_Y + 2, BASIN_RX + 18, BASIN_RY + 11, 0, 0, Math.PI * 2);
  g.fillStyle = '#c4c0b6';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = 1.8;
  g.stroke();

  // Basin water surface
  g.beginPath();
  g.ellipse(BASIN_X, BASIN_Y, BASIN_RX, BASIN_RY, 0, 0, Math.PI * 2);
  g.fillStyle = '#7ebbb4';
  g.fill();
  g.beginPath();
  g.ellipse(BASIN_X - 8, BASIN_Y + 2, BASIN_RX - 14, BASIN_RY - 6, 0, 0, Math.PI * 2);
  g.fillStyle = '#97cec7';
  g.fill();
  g.restore();

  // Moss cushion next to basin
  drawMossStone(g, BASIN_X - BASIN_RX - 10, BASIN_Y + 12, 22, 12);

  // Strike stone (mossy river rock under shishi-odoshi left tail)
  drawMossStone(g, STONE_X, STONE_Y + 26, 46, 32);

  // Back bamboo support upright post for shishi-odoshi pivot
  drawSupportPost(g, PIVOT_X - 7, PIVOT_Y - 12, 338, '#5f8f6b');

  // Bamboo spout (kakei) feeder on the right
  drawBambooSpout(g, SPOUT_X, SPOUT_Y, w);
}

function drawBambooStalk(g, x, bottomY, width, color, tilt) {
  g.save();
  g.translate(x, bottomY);
  g.rotate(tilt);

  const topY = -bottomY - 20;
  g.fillStyle = color;
  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 1.2;
  g.fillRect(-width / 2, topY, width, -topY);
  g.strokeRect(-width / 2, topY, width, -topY);

  // Segmented node rings every ~56px
  for (let ny = -40; ny > topY; ny -= 56) {
    g.fillStyle = 'rgba(255, 252, 240, 0.75)';
    roundRect(g, -width / 2 - 1.5, ny - 2, width + 3, 3.5, 1.5);
    g.fill();
    g.fillStyle = 'rgba(40, 70, 55, 0.22)';
    g.fillRect(-width / 2, ny + 1.5, width, 1.5);
  }
  g.restore();
}

function drawMossStone(g, cx, cy, rx, ry) {
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.2)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;

  // Stone body
  g.beginPath();
  g.moveTo(cx - rx, cy + ry * 0.55);
  g.quadraticCurveTo(cx - rx * 1.05, cy - ry * 0.7, cx - rx * 0.15, cy - ry * 0.92);
  g.quadraticCurveTo(cx + rx * 0.95, cy - ry * 0.85, cx + rx, cy + ry * 0.55);
  g.quadraticCurveTo(cx, cy + ry * 0.82, cx - rx, cy + ry * 0.55);
  g.closePath();
  g.fillStyle = '#a39f95';
  g.fill();
  g.restore();

  // Crisp paper-cut white border
  g.save();
  g.beginPath();
  g.moveTo(cx - rx, cy + ry * 0.55);
  g.quadraticCurveTo(cx - rx * 1.05, cy - ry * 0.7, cx - rx * 0.15, cy - ry * 0.92);
  g.quadraticCurveTo(cx + rx * 0.95, cy - ry * 0.85, cx + rx, cy + ry * 0.55);
  g.quadraticCurveTo(cx, cy + ry * 0.82, cx - rx, cy + ry * 0.55);
  g.closePath();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.8;
  g.stroke();

  // Matcha moss cap on upper curve
  g.beginPath();
  g.ellipse(cx - rx * 0.08, cy - ry * 0.45, rx * 0.74, ry * 0.46, -0.06, Math.PI, 0);
  g.quadraticCurveTo(cx + rx * 0.4, cy - ry * 0.12, cx, cy - ry * 0.22);
  g.quadraticCurveTo(cx - rx * 0.45, cy - ry * 0.12, cx - rx * 0.8, cy - ry * 0.42);
  g.closePath();
  g.fillStyle = PALETTE.matcha;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  g.lineWidth = 1;
  g.stroke();
  g.restore();
}

function drawSupportPost(g, x, topY, bottomY, color) {
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.16)';
  g.shadowBlur = 6;
  g.shadowOffsetX = 2;
  roundRect(g, x - 6, topY, 12, bottomY - topY, 4);
  g.fillStyle = color;
  g.fill();
  g.restore();
  roundRect(g, x - 6, topY, 12, bottomY - topY, 4);
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.3;
  g.stroke();
}

function drawBambooSpout(g, tipX, tipY, w) {
  g.save();
  // Vertical feeder pipe in background right
  drawSupportPost(g, w - 78, 96, 336, '#65946f');

  g.shadowColor = 'rgba(40, 52, 47, 0.18)';
  g.shadowBlur = 9;
  g.shadowOffsetY = 4;

  // Angled spout nozzle extending left from feeder pipe
  g.save();
  g.translate(w - 72, 118);
  g.rotate(-0.16);
  const len = Math.hypot(w - 72 - tipX, tipY - 118);
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(-len, -10);
  g.lineTo(-len - 10, 8);
  g.lineTo(0, 8);
  g.closePath();
  g.fillStyle = '#7fae5a';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = 1.6;
  g.stroke();

  // Bamboo node & dark hollow tip
  g.fillStyle = 'rgba(255, 252, 240, 0.8)';
  g.fillRect(-len * 0.45, -11, 4, 20);
  g.fillStyle = '#334d39';
  g.beginPath();
  g.ellipse(-len - 5, -1, 4, 8, 0.35, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Hemp rope lashing at pipe junction
  g.fillStyle = PALETTE.barkLight;
  roundRect(g, w - 86, 107, 16, 20, 3);
  g.fill();
  g.restore();
}

function drawBambooLeaf(g, x, y, len, color, rot, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.globalAlpha *= alpha;
  g.beginPath();
  g.moveTo(-len, 0);
  g.quadraticCurveTo(0, -len * 0.34, len, 0);
  g.quadraticCurveTo(0, len * 0.34, -len, 0);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  g.lineWidth = 0.9;
  g.stroke();
  g.restore();
}

function drawSwayingBambooSprays(g, time) {
  const sprays = [
    [66, 26, 0.25, 0.1],
    [186, 18, 0.42, 1.3],
    [616, 22, -0.35, 2.1],
    [706, 36, -0.5, 3.0]
  ];
  for (let s = 0; s < sprays.length; s++) {
    const [sx, sy, baseRot, ph] = sprays[s];
    const sway = Math.sin(time * 1.45 + ph) * 0.07;
    g.save();
    g.translate(sx, sy);
    g.rotate(baseRot + sway);
    drawBambooLeaf(g, -18, 12, 22, PALETTE.sageLight, -0.5, 0.92);
    drawBambooLeaf(g, 0, 16, 26, PALETTE.matcha, 0.15, 0.95);
    drawBambooLeaf(g, 20, 10, 21, '#98c284', 0.68, 0.9);
    g.restore();
  }
}

function drawBasinLife(g, bx, by, rx, ry, time, ripples, koiJump) {
  // Clip subsurface koi & ripples cleanly inside basin water ellipse
  g.save();
  g.beginPath();
  g.ellipse(bx, by, rx - 2, ry - 2, 0, 0, Math.PI * 2);
  g.clip();

  // Subsurface koi gliding gently when not leaping
  if (!koiJump.active) {
    const kx = bx + Math.sin(time * 0.55) * 62;
    const ky = by + Math.sin(time * 1.1) * 10;
    const dir = Math.cos(time * 0.55) >= 0 ? 1 : -1;
    drawKoi(g, kx, ky, dir, 0, time, 0.62);
  }

  // Water ripple rings
  for (let i = 0; i < ripples.length; i++) {
    const rp = ripples[i];
    if (rp.life < 0) continue;
    const u = clamp(rp.life / rp.max);
    const rad = lerp(rp.r, rp.maxR, easeOutCubic(u));
    g.strokeStyle = rp.color;
    g.globalAlpha = (1 - u) * 0.78;
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(rp.x, rp.y, rad, rad * 0.34, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Leaping koi above basin surface on combo >= 6!
  if (koiJump.active) {
    const u = clamp(koiJump.t);
    const kx = lerp(koiJump.startX, koiJump.endX, u);
    const ky = by - 4 - Math.sin(u * Math.PI) * 106;
    const vy = -Math.cos(u * Math.PI) * 106 * Math.PI;
    const vx = koiJump.endX - koiJump.startX;
    const rot = Math.atan2(vy, vx);
    drawKoi(g, kx, ky, 1, rot, time, 1.0);
  }
}

function drawKoi(g, x, y, dir, rot, time, alpha) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(dir, 1);
  g.globalAlpha *= alpha;

  const wag = Math.sin(time * 10) * 3;
  // Tail fin
  g.fillStyle = PALETTE.snow;
  g.beginPath();
  g.moveTo(-14, 0);
  g.lineTo(-24, -7 + wag);
  g.lineTo(-21, 0);
  g.lineTo(-24, 7 + wag);
  g.closePath();
  g.fill();

  // Body
  g.beginPath();
  g.moveTo(15, 0);
  g.quadraticCurveTo(4, -9, -15, 0);
  g.quadraticCurveTo(4, 9, 15, 0);
  g.closePath();
  g.fillStyle = PALETTE.coral;
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.2;
  g.stroke();

  // Cream koi markings
  g.fillStyle = PALETTE.snow;
  g.beginPath();
  g.ellipse(1, -2, 4.5, 2.8, 0.2, 0, Math.PI * 2);
  g.ellipse(-6, 1, 3.2, 2.2, -0.3, 0, Math.PI * 2);
  g.fill();

  // Eye
  g.fillStyle = PALETTE.ink;
  g.beginPath();
  g.arc(9.5, -1.8, 1.2, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawWaterStreams(g, sx, sy, px, py, tubeRight, angle, pourStrength, time) {
  const mouthX = px + (tubeRight - 4) * Math.cos(angle);
  const mouthY = py + (tubeRight - 4) * Math.sin(angle);

  // 1. Continuous thin water ribbon from spout down to tube mouth (or basin when tilted down)
  const hitY = angle < 0.08 ? mouthY - 2 : 352;
  const hitX = angle < 0.08 ? mouthX : sx - 6;

  g.save();
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  g.lineWidth = 5.5;
  g.beginPath();
  g.moveTo(sx, sy);
  g.quadraticCurveTo(sx - 6, (sy + hitY) * 0.45, hitX, hitY);
  g.stroke();

  g.strokeStyle = PALETTE.aqua;
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(sx, sy);
  g.quadraticCurveTo(sx - 6, (sy + hitY) * 0.45, hitX, hitY);
  g.stroke();

  // Animated shimmering droplets running down the stream
  g.setLineDash([7, 9]);
  g.lineDashOffset = -time * 95;
  g.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(sx, sy);
  g.quadraticCurveTo(sx - 6, (sy + hitY) * 0.45, hitX, hitY);
  g.stroke();
  g.restore();

  // 2. Pouring cascade from tube mouth into basin when tube tips forward
  if (pourStrength > 0.05) {
    g.save();
    g.lineCap = 'round';
    g.globalAlpha = pourStrength;
    g.strokeStyle = PALETTE.snow;
    g.lineWidth = 8 * pourStrength;
    g.beginPath();
    g.moveTo(mouthX, mouthY + 2);
    g.quadraticCurveTo(mouthX + 10, mouthY + 34, mouthX + 12, 355);
    g.stroke();

    g.strokeStyle = PALETTE.teal;
    g.lineWidth = 4.6 * pourStrength;
    g.beginPath();
    g.moveTo(mouthX, mouthY + 2);
    g.quadraticCurveTo(mouthX + 10, mouthY + 34, mouthX + 12, 355);
    g.stroke();
    g.restore();
  }
}

function drawShishiOdoshi(g, px, py, lenL, lenR, angle, fillLevel, stoneBounce) {
  const bounceY = Math.sin(stoneBounce * Math.PI) * 2.5;

  g.save();
  g.translate(px, py + bounceY * 0.35);
  g.rotate(angle);

  // Drop shadow of tube
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.22)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 5;

  // Main bamboo cylinder silhouette with diagonal beveled right spout cut
  g.beginPath();
  g.moveTo(-lenL, -11);
  g.lineTo(lenR - 14, -11);
  g.lineTo(lenR + 4, 11);
  g.lineTo(-lenL, 11);
  g.closePath();
  g.fillStyle = '#85b368';
  g.fill();
  g.restore();

  // Crisp paper-cut white border
  g.beginPath();
  g.moveTo(-lenL, -11);
  g.lineTo(lenR - 14, -11);
  g.lineTo(lenR + 4, 11);
  g.lineTo(-lenL, 11);
  g.closePath();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.8;
  g.stroke();

  // Translucent cutaway water gauge window on right half so player sees water level rising!
  const winX = 14;
  const winW = lenR - 32;
  g.save();
  roundRect(g, winX, -7, winW, 14, 5);
  g.fillStyle = '#e8f4ee';
  g.fill();
  g.clip();
  // Water filling from mouth toward center
  const fillW = winW * clamp(fillLevel);
  if (fillW > 0.5) {
    g.fillStyle = PALETTE.teal;
    g.fillRect(winX + winW - fillW, -7, fillW, 14);
    g.fillStyle = PALETTE.aqua;
    g.fillRect(winX + winW - fillW, -7, fillW, 5);
  }
  g.restore();
  roundRect(g, winX, -7, winW, 14, 5);
  g.strokeStyle = 'rgba(63, 117, 104, 0.45)';
  g.lineWidth = 1;
  g.stroke();

  // Bamboo joint nodes
  const nodes = [-lenL + 16, -34, 8];
  for (let i = 0; i < nodes.length; i++) {
    g.fillStyle = 'rgba(255, 252, 240, 0.85)';
    roundRect(g, nodes[i], -12, 4, 24, 2);
    g.fill();
  }

  // Dark hollow bevel opening on right mouth
  g.fillStyle = '#334d39';
  g.beginPath();
  g.ellipse(lenR - 5, 0, 5, 10, -0.55, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Front upright fork post + pivot pin (in front of tube)
  drawSupportPost(g, px + 5, py - 10, 344, '#6d9d78');
  g.save();
  g.fillStyle = PALETTE.bark;
  g.beginPath();
  g.arc(px + 2, py, 5, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = PALETTE.snow;
  g.lineWidth = 1.2;
  g.stroke();
  g.restore();
}

function drawTimingCues(g, sx, sy, elapsed, beats, fillLevel, flash, flashColor) {
  const TARGET_R = 24;

  // Find next upcoming unjudged beat to color the target zone
  let nearestDiff = Infinity;
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.judged) continue;
    const d = Math.abs(b.time - elapsed);
    if (d < nearestDiff) nearestDiff = d;
  }

  const inPerfect = nearestDiff <= PERFECT_WIN;
  const inGood = nearestDiff <= GOOD_WIN;

  // Base target ring on the mossy stone
  g.save();
  g.fillStyle = inPerfect
    ? rgba(PALETTE.coral, 0.16)
    : inGood
      ? rgba(PALETTE.sage, 0.14)
      : 'rgba(255, 252, 244, 0.25)';
  g.beginPath();
  g.arc(sx, sy, TARGET_R, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = inPerfect ? PALETTE.coral : inGood ? PALETTE.sage : 'rgba(255, 255, 255, 0.92)';
  g.lineWidth = inPerfect ? 3.2 : 2.4;
  g.beginPath();
  g.arc(sx, sy, TARGET_R, 0, Math.PI * 2);
  g.stroke();

  if (flash > 0.02) {
    g.strokeStyle = rgba(flashColor, flash * 0.8);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(sx, sy, TARGET_R + (1 - flash) * 22, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Water filling arc wrapping the stone ring
  drawRing(g, sx, sy, TARGET_R + 7, fillLevel, PALETTE.teal, 3.2, 'rgba(63, 163, 166, 0.15)');

  // Approaching shrinking rings for upcoming unjudged beats
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b.judged) continue;
    const timeToBeat = b.time - elapsed;
    if (timeToBeat > APPROACH_WIN || timeToBeat < -AUTO_MISS_DELAY) continue;

    const p = (APPROACH_WIN - timeToBeat) / APPROACH_WIN; // 0 -> 1 at strike, >1 if slightly late
    const r = Math.max(12, lerp(84, TARGET_R, p));
    const alpha = clamp(p * 2.4, 0, 1) * (timeToBeat < 0 ? 1 - (-timeToBeat / AUTO_MISS_DELAY) : 1);

    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = Math.abs(timeToBeat) <= PERFECT_WIN
      ? PALETTE.coral
      : Math.abs(timeToBeat) <= GOOD_WIN
        ? PALETTE.gold
        : PALETTE.sage;
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(sx, sy, r, 0, Math.PI * 2);
    g.stroke();

    // Crisp white inner hair-line for paper-cut clarity
    g.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(sx, sy, Math.max(10, r - 2), 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}

function drawProgressHud(g, judged, total, scoreSum, t) {
  drawCard(g, 18, 16, 166, 48, {
    fill: 'rgba(255, 252, 244, 0.94)',
    radius: 14,
    edge: 1.5,
    shadow: 0.14
  });

  drawSeal(g, 44, 40, 26, t('听竹', 'ZN'), PALETTE.vermilion, -0.05, 0.92);

  const accPct = judged > 0 ? Math.round((scoreSum / judged) * 100) : 100;
  drawText(g, `${t('节拍', 'Beats')}  ${Math.min(judged, total)} / ${total}`, 66, 35, {
    size: 13,
    weight: 700,
    color: PALETTE.ink,
    serif: true
  });
  drawText(g, `${t('澄心', 'Sync')}  ${accPct}%`, 66, 53, {
    size: 11.5,
    weight: 600,
    color: PALETTE.sage
  });
}

function drawComboHud(g, x, y, combo, comboPop, t) {
  const sc = 1 + Math.sin(comboPop * Math.PI) * 0.08;
  g.save();
  g.translate(x + 74, y + 24);
  g.scale(sc, sc);
  g.translate(-(x + 74), -(y + 24));

  drawCard(g, x, y, 148, 48, {
    fill: combo >= 6 ? 'rgba(255, 247, 236, 0.96)' : 'rgba(255, 252, 244, 0.94)',
    stroke: combo >= 6 ? rgba(PALETTE.coral, 0.42) : undefined,
    radius: 14,
    edge: 1.5,
    shadow: 0.14
  });

  drawText(g, t('连韵', 'Combo'), x + 16, y + 32, {
    size: 12.5,
    weight: 600,
    color: combo >= 6 ? PALETTE.coral : PALETTE.inkSoft,
    serif: true
  });

  drawText(g, combo > 0 ? `${combo}` : '—', x + 104, y + 34, {
    size: 23,
    weight: 700,
    color: combo >= 6 ? PALETTE.coral : PALETTE.ink,
    align: 'center',
    serif: true
  });

  // Tiny koi badge glows softly once combo >= 6
  if (combo >= 6) {
    g.fillStyle = PALETTE.coral;
    g.beginPath();
    g.arc(x + 132, y + 24, 4.5, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}
