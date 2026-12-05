// ============================================================================
// mgSwing.js — 「古树秋千 · 拾遗书页」 / "Swing for Lost Pages"
// Side-view watercolor picture-book mini-game for Pop-up Atlas secret alcoves.
// ============================================================================
import {
  MG_W, MG_H, PALETTE, FONT_SERIF, FONT_SANS,
  clamp, lerp, invLerp, easeOutCubic, easeInOutSine, easeOutBack, dist, seededRandom, rgba, mixColor,
  drawPaperBackground, roundRect, drawCard, drawText, wrapText, drawButton, hitRect,
  watercolorBlob, brushStroke, drawGinkgoLeaf, drawSeal, drawRing, drawBar, drawPill,
  createFloaters, createParticles, drawHillBand, makeT
} from './mgKit.js';

const STORY_ZH = [
  '秋风轻叩旧木屋，',
  '金叶衔回散落书。',
  '银杏枝头藏秘境，',
  '一灯一卷待君读。'
];

const STORY_EN = [
  'Beneath old boughs, warm lanterns glow,',
  'Gold ginkgo leaves lift tales anew.',
  'Inside the nook where soft winds blow,',
  'A secret page was kept for you.'
];

export function createSwingGame(ctx) {
  const W = ctx.width || MG_W;
  const H = ctx.height || MG_H;
  const t = ctx.t || makeT(ctx.lang);

  const sfx = {
    note: (i, g, d) => ctx.sfx?.note?.(i, g, d),
    fold: (p, v) => ctx.sfx?.fold?.(p, v),
    whisk: (v) => ctx.sfx?.whisk?.(v),
    clack: (p, v) => ctx.sfx?.clack?.(p, v),
    chime: (f, g, d) => ctx.sfx?.chime?.(f, g, d),
    bell: (f, v) => ctx.sfx?.bell?.(f, v),
    tick: (v) => ctx.sfx?.tick?.(v),
    pop: (v) => ctx.sfx?.pop?.(v),
    success: () => ctx.sfx?.success?.(),
    miss: () => ctx.sfx?.miss?.()
  };

  // Pendulum geometry & physics constants
  const PIVOT_X = 382;
  const PIVOT_Y = 66;
  const ROPE_LEN = 226;
  const GRAVITY = 1900; // theta'' = -(g/L)*sin(theta) - damping*theta'
  const DAMPING = 0.052;
  const MAX_TIME = 45.0;
  const SWEET_ANGLE = 0.46; // radians (~26 deg) around bottom of arc

  const BOOK_X = 48;
  const BOOK_Y = 41;

  // Game state
  let state = 'playing'; // 'playing' | 'celebrating' | 'finished'
  let finishedCalled = false;
  let elapsed = 0;
  let celebTime = 0;

  let theta = -0.32; // start gently tilted so motion & direction cue are immediate
  let omega = 0.0;
  let peakTheta = 0.32;
  let maxPeakTheta = 0.32;
  let pumpAnim = 0; // 0..1 visual leg-kick & stretch
  let holdPumpedThisPass = false;
  let tappedThisPass = false;
  let lastSign = 1;
  let pumpCueCooldown = 0;
  let bookBounce = 0;
  let hoverFinish = false;
  let pressedFinish = false;
  let spaceHeld = false;
  let pointerHeld = false;

  const finishBtn = {
    x: W - 188,
    y: H - 56,
    w: 164,
    h: 38,
    label: t('合卷阅读 (2★)', 'Bind Book (2★)'),
    primary: true
  };

  // 5 lost pages arranged along reachable pendulum heights/angles
  const pages = [
    { id: 0, theta: 0.38, r: 222, collected: false, arrived: false, flyT: 0, startX: 0, startY: 0, rot: -0.12 },
    { id: 1, theta: -0.58, r: 218, collected: false, arrived: false, flyT: 0, startX: 0, startY: 0, rot: 0.14 },
    { id: 2, theta: 0.78, r: 214, collected: false, arrived: false, flyT: 0, startX: 0, startY: 0, rot: -0.09 },
    { id: 3, theta: -0.98, r: 210, collected: false, arrived: false, flyT: 0, startX: 0, startY: 0, rot: 0.11 },
    { id: 4, theta: 1.18, r: 206, collected: false, arrived: false, flyT: 0, startX: 0, startY: 0, rot: -0.15 }
  ];

  let collectedCount = 0;
  let stepIndex = -1;

  const floaters = createFloaters();
  const particles = createParticles();

  // Ambient drifting ginkgo leaves + chimney smoke puffs (fixed pools, zero alloc per frame)
  const rnd = seededRandom(42.7);
  const ambientLeaves = Array.from({ length: 14 }, (_, i) => ({
    x: rnd() * W,
    y: 45 + rnd() * (H - 110),
    vx: -14 - rnd() * 18,
    vy: 14 + rnd() * 16,
    rot: rnd() * Math.PI * 2,
    vr: (rnd() - 0.5) * 1.4,
    swayPhase: rnd() * Math.PI * 2,
    size: 7 + rnd() * 6,
    color: [PALETTE.butter, PALETTE.gold, '#f7da7c', PALETTE.apricot][i % 4]
  }));

  const smokePuffs = Array.from({ length: 5 }, (_, i) => ({
    t: i / 5,
    offsetX: (rnd() - 0.5) * 8
  }));

  // -------------------------------------------------------------------------
  // Offscreen static backdrop cache (built ONCE)
  // -------------------------------------------------------------------------
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = W;
  bgCanvas.height = H;
  buildStaticScene(bgCanvas.getContext('2d'), W, H, PIVOT_X, PIVOT_Y);

  function updateStepHeader() {
    let idx = 0;
    let zh = '蓄势起荡 · 寻觅散页';
    let en = 'Pump near bottom to swing higher';
    if (collectedCount >= 5) {
      idx = 4;
      zh = '五页悉归 · 书卷生光';
      en = 'All 5 pages gathered!';
    } else if (collectedCount === 4) {
      idx = 3;
      zh = '已拾四页 · 可合卷或冲顶';
      en = '4 found · Finish or reach the 5th!';
    } else if (collectedCount >= 2) {
      idx = 2;
      zh = '乘风高飞 · 拾取高枝书页';
      en = 'Keep pumping for higher pages';
    } else if (collectedCount === 1) {
      idx = 1;
      zh = '初拾一页 · 顺势再荡';
      en = 'First page found! Swing higher';
    }
    if (idx !== stepIndex) {
      stepIndex = idx;
      ctx.setStep?.(idx, 5, zh, en);
    }
    if (collectedCount === 4 && state === 'playing') {
      ctx.setHint?.(
        '点击右下「合卷阅读」或按 Enter 完成，也可继续荡高拾取第 5 页（三星）！',
        'Click "Bind Book" (or Enter) to finish, or swing higher for Page 5 (3★)!'
      );
    }
  }

  ctx.setStep?.(0, 5, '蓄势起荡 · 寻觅散页', 'Pump near bottom to swing higher');
  ctx.setHint?.(
    '当秋千荡过底部亮起青弧时，按 空格 或 点击/按住 蓄力荡高',
    'Press Space or Click/Hold as the swing passes the glowing bottom arc'
  );

  // -------------------------------------------------------------------------
  // Physics & Pumping
  // -------------------------------------------------------------------------
  function tryPump() {
    if (state !== 'playing') return;

    // Fail-safe: if pendulum has virtually stopped near center, give starter nudge
    if (Math.abs(omega) < 0.18 && Math.abs(theta) < 0.14) {
      const dir = theta <= 0 ? 1 : -1;
      omega += dir * 0.92;
      pumpAnim = 1.0;
      sfx.whisk(0.42);
      particles.spawn(PIVOT_X, PIVOT_Y + ROPE_LEN, {
        count: 8,
        shape: 'ginkgo',
        colors: [PALETTE.butter, PALETTE.mint, PALETTE.snow],
        speed: 95,
        size: 6,
        gravity: 30
      });
      return;
    }

    // Effective only when pressed near the bottom of the arc while moving
    if (Math.abs(theta) <= SWEET_ANGLE && Math.abs(omega) > 0.16) {
      if (tappedThisPass) return;
      const dir = Math.sign(omega);
      const sweet = 1 - 0.35 * (Math.abs(theta) / SWEET_ANGLE);
      const speedFactor = clamp(1 - Math.abs(omega) / 5.4, 0.45, 1.0);
      const impulse = (0.58 + 0.18 * sweet) * speedFactor;
      omega = clamp(omega + dir * impulse, -3.95, 3.95);
      pumpAnim = 1.0;
      tappedThisPass = true;
      holdPumpedThisPass = true;

      const seatX = PIVOT_X + ROPE_LEN * Math.sin(theta);
      const seatY = PIVOT_Y + ROPE_LEN * Math.cos(theta);
      sfx.whisk(0.45);
      sfx.fold(1.0 + sweet * 0.25, 0.35);

      particles.spawn(seatX, seatY + 6, {
        count: 9,
        shape: 'ginkgo',
        colors: [PALETTE.butter, PALETTE.gold, PALETTE.mint],
        speed: 110,
        angle: dir > 0 ? Math.PI : 0,
        spread: 1.1,
        size: 6,
        life: 0.9,
        gravity: 40
      });

      if (Math.abs(theta) < 0.22) {
        floaters.spawn(t('乘风!', 'Lift!'), seatX, seatY - 34, PALETTE.sage, 15);
      }
    } else if (pumpCueCooldown <= 0) {
      // Gentle feedback if clicked at the apex
      pumpCueCooldown = 0.45;
      sfx.tick(0.28);
      const seatX = PIVOT_X + ROPE_LEN * Math.sin(theta);
      const seatY = PIVOT_Y + ROPE_LEN * Math.cos(theta);
      floaters.spawn(t('待过底弧再发力', 'Pump at bottom arc'), seatX, seatY - 30, PALETTE.inkSoft, 12);
    }
  }

  function collectPage(page) {
    page.collected = true;
    collectedCount++;
    const pPos = getPagePos(page, elapsed);
    page.startX = pPos.x;
    page.startY = pPos.y;
    page.flyT = 0;

    const scaleNotes = [2, 4, 7, 9, 12];
    sfx.note(scaleNotes[clamp(collectedCount - 1, 0, 4)], 0.5, 0.42);
    sfx.pop(0.35);

    particles.spawn(pPos.x, pPos.y, {
      count: 15,
      shape: 'ginkgo',
      colors: [PALETTE.butter, PALETTE.gold, PALETTE.snow, PALETTE.coral],
      speed: 135,
      size: 7,
      life: 1.2,
      gravity: 55
    });

    floaters.spawn(t(`拾得第 ${collectedCount} 页`, `Page ${collectedCount}`), pPos.x, pPos.y - 16, PALETTE.coral, 16);
    updateStepHeader();

    if (collectedCount >= 5) {
      enterCelebration();
    }
  }

  function enterCelebration() {
    if (state !== 'playing') return;
    state = 'celebrating';
    celebTime = 0;
    spaceHeld = false;
    pointerHeld = false;
    sfx.success();
    ctx.setHint?.('书页重聚，共赏林间一诗……', 'The gathered pages unfold into a tale...');
    particles.spawn(W / 2, H / 2 - 10, {
      count: 28,
      shape: 'ginkgo',
      colors: [PALETTE.butter, PALETTE.gold, PALETTE.snow, PALETTE.apricot],
      speed: 170,
      size: 8,
      life: 2.0,
      gravity: 40
    });
  }

  function triggerFinish() {
    if (finishedCalled) return;
    finishedCalled = true;
    state = 'finished';

    const stars = collectedCount >= 5 ? 3 : collectedCount === 4 ? 2 : 1;
    const storyZh = STORY_ZH.join('\n');
    const storyEn = STORY_EN.join('\n');

    const titleZh = stars === 3 ? '书页归来 · 满树秋光' : stars === 2 ? '书页归来' : '初拾微光';
    const titleEn = stars === 3 ? 'All Pages Returned' : stars === 2 ? 'The Pages Return' : 'A Handful of Leaves';
    const summaryZh =
      stars === 3
        ? '五页散诗随金杏落回书匣，木屋秘境的灯火在秋风里悄然点亮。'
        : stars === 2
          ? '拾回四页残简，拼出古树下木屋的温柔旧事。'
          : '虽只拾得数页秋词，风过枝头时仍能听见书阁轻轻回响。';
    const summaryEn =
      stars === 3
        ? 'All five lost pages flutter back into the open book, lighting the secret ginkgo nook.'
        : stars === 2
          ? 'Four gathered pages bind together to reveal the quiet secret of the ginkgo cabin.'
          : 'A few stray pages found their way home on the golden autumn breeze.';

    ctx.finish({
      stars,
      titleZh,
      titleEn,
      summaryZh,
      summaryEn,
      payload: {
        pages: collectedCount,
        storyZh,
        storyEn
      }
    });
  }

  function getPagePos(page, time) {
    const bob = Math.sin(time * 2.1 + page.id * 1.4) * 5.5;
    const sway = Math.cos(time * 1.5 + page.id * 0.9) * 3.0;
    return {
      x: PIVOT_X + page.r * Math.sin(page.theta) + sway,
      y: PIVOT_Y + page.r * Math.cos(page.theta) + bob
    };
  }

  // -------------------------------------------------------------------------
  // Update
  // -------------------------------------------------------------------------
  function update(dt) {
    // Ambient drifting leaves
    for (let i = 0; i < ambientLeaves.length; i++) {
      const lf = ambientLeaves[i];
      lf.swayPhase += dt * 1.8;
      lf.x += (lf.vx + Math.sin(lf.swayPhase) * 14) * dt;
      lf.y += lf.vy * dt;
      lf.rot += lf.vr * dt;
      if (lf.y > H - 40 || lf.x < -30) {
        lf.x = 120 + ((i * 53 + elapsed * 37) % (W - 40));
        lf.y = 18 + (i % 3) * 18;
      }
    }

    // Chimney smoke puffs
    for (let i = 0; i < smokePuffs.length; i++) {
      smokePuffs[i].t = (smokePuffs[i].t + dt * 0.28) % 1;
    }

    floaters.update(dt);
    particles.update(dt);
    pumpCueCooldown = Math.max(0, pumpCueCooldown - dt);
    pumpAnim = Math.max(0, pumpAnim - dt * 2.6);
    bookBounce = Math.max(0, bookBounce - dt * 3.8);

    // Update flying pages to corner book
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (p.collected && !p.arrived) {
        p.flyT = Math.min(1, p.flyT + dt * 1.45);
        if (p.flyT >= 1) {
          p.arrived = true;
          bookBounce = 1.0;
          sfx.fold(1.3, 0.28);
        }
      }
    }

    // Sub-step pendulum physics for crisp stability
    const subSteps = 3;
    const sdt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const prevTheta = theta;
      const prevOmega = omega;
      const alpha = -(GRAVITY / ROPE_LEN) * Math.sin(theta) - DAMPING * omega;
      omega += alpha * sdt;

      // Holding Space / mouse gently pumps once through bottom sweet zone
      if (state === 'playing' && (spaceHeld || pointerHeld) && !tappedThisPass) {
        if (Math.abs(theta) <= 0.38 && Math.abs(omega) > 0.18) {
          if (!holdPumpedThisPass) {
            holdPumpedThisPass = true;
            pumpAnim = 0.85;
            sfx.whisk(0.32);
          }
          const dir = Math.sign(omega);
          const speedFactor = clamp(1 - Math.abs(omega) / 5.4, 0.45, 1.0);
          omega = clamp(omega + dir * 2.95 * speedFactor * sdt, -3.95, 3.95);
        }
      }
      if (Math.abs(theta) > SWEET_ANGLE || (prevOmega !== 0 && prevOmega * omega <= 0)) {
        holdPumpedThisPass = false;
        tappedThisPass = false;
      }

      theta += omega * sdt;

      // Soft max boundary near canopy
      if (Math.abs(theta) > 1.46) {
        theta = Math.sign(theta) * 1.46;
        omega *= -0.35;
      }

      // Track swing peak amplitude
      if ((prevTheta < 0 && theta >= 0) || (prevTheta > 0 && theta <= 0)) {
        lastSign = Math.sign(omega) || 1;
      }
    }

    // Smooth peak amplitude estimate from current mechanical energy
    const energy = 0.5 * omega * omega + (GRAVITY / ROPE_LEN) * (1 - Math.cos(theta));
    const cosEquiv = clamp(1 - energy / (GRAVITY / ROPE_LEN), -0.9, 1);
    const estPeak = Math.acos(cosEquiv);
    peakTheta = lerp(peakTheta, estPeak, clamp(dt * 6));
    if (peakTheta > maxPeakTheta) maxPeakTheta = peakTheta;

    if (state === 'playing') {
      elapsed += dt;

      // Check collision against uncollected pages using both seat & traveler center
      const seatX = PIVOT_X + ROPE_LEN * Math.sin(theta);
      const seatY = PIVOT_Y + ROPE_LEN * Math.cos(theta);
      const travX = PIVOT_X + (ROPE_LEN - 26) * Math.sin(theta);
      const travY = PIVOT_Y + (ROPE_LEN - 26) * Math.cos(theta);

      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        if (p.collected) continue;
        const pos = getPagePos(p, elapsed);
        if (dist(seatX, seatY, pos.x, pos.y) <= 38 || dist(travX, travY, pos.x, pos.y) <= 38) {
          collectPage(p);
        }
      }

      if (elapsed >= MAX_TIME) {
        enterCelebration();
      }
    } else if (state === 'celebrating') {
      celebTime += dt;
      // Gentle slow-down during open-book reveal
      omega *= Math.pow(0.55, dt);
      if (celebTime >= 3.35) {
        triggerFinish();
      }
    } else {
      omega *= Math.pow(0.75, dt);
    }
  }

  // -------------------------------------------------------------------------
  // Draw
  // -------------------------------------------------------------------------
  function draw(g) {
    drawPaperBackground(g, W, H);
    g.drawImage(bgCanvas, 0, 0);

    // Subtle rising chimney smoke puffs from the book-nook cabin
    for (let i = 0; i < smokePuffs.length; i++) {
      const sp = smokePuffs[i];
      const sy = 250 - sp.t * 48;
      const sx = 94 + sp.offsetX + Math.sin(sp.t * 5 + elapsed) * 6;
      const sr = 5 + sp.t * 9;
      g.save();
      g.globalAlpha = (1 - sp.t) * 0.45;
      g.fillStyle = PALETTE.snow;
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }

    // Swaying front ginkgo canopy clusters (framing upper corners)
    drawSwayingCanopy(g, elapsed, W);

    // Ambient drifting ginkgo leaves
    for (let i = 0; i < ambientLeaves.length; i++) {
      const lf = ambientLeaves[i];
      drawGinkgoLeaf(g, lf.x, lf.y, lf.size, lf.color, lf.rot, 0.72);
    }

    // Swing path guide & bottom pumping cue
    if (state === 'playing') {
      drawBottomTimingCue(g, PIVOT_X, PIVOT_Y, ROPE_LEN, theta, omega, SWEET_ANGLE);
    }

    // Uncollected lost story pages
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (p.collected) continue;
      const pos = getPagePos(p, elapsed);
      const isHighlight = collectedCount === 4 && p.id === 4;
      drawFloatingPage(g, pos.x, pos.y, p.rot + Math.sin(elapsed * 1.9 + p.id) * 0.1, elapsed, p.id, isHighlight);
    }

    // Swing ropes, plank, and tiny paper traveler
    drawSwingAndTraveler(g, PIVOT_X, PIVOT_Y, ROPE_LEN, theta, omega, pumpAnim, elapsed);

    // Flying pages curving toward the corner book
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      if (!p.collected || p.arrived) continue;
      const u = easeOutCubic(p.flyT);
      const ctrlX = lerp(p.startX, BOOK_X, 0.45);
      const ctrlY = Math.min(p.startY, BOOK_Y) - 65;
      const fx = (1 - u) * (1 - u) * p.startX + 2 * (1 - u) * u * ctrlX + u * u * BOOK_X;
      const fy = (1 - u) * (1 - u) * p.startY + 2 * (1 - u) * u * ctrlY + u * u * BOOK_Y;
      const sc = lerp(1.0, 0.35, u);
      g.save();
      g.translate(fx, fy);
      g.scale(sc, sc);
      drawFloatingPage(g, 0, 0, p.rot + u * Math.PI * 2.2, elapsed, p.id, false);
      g.restore();
    }

    // Particles & floaters
    particles.draw(g);
    floaters.draw(g);

    // Top-left: Book Counter HUD
    drawBookHud(g, BOOK_X, BOOK_Y, collectedCount, bookBounce, t);

    // Top-right: Amplitude & Timer HUD
    drawAmplitudeHud(g, W - 188, 18, peakTheta, MAX_TIME - elapsed, state === 'playing', t);

    // Optional early-finish button once 4 pages are gathered
    if (state === 'playing' && collectedCount === 4) {
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.025;
      g.save();
      g.translate(finishBtn.x + finishBtn.w / 2, finishBtn.y + finishBtn.h / 2);
      g.scale(pulse, pulse);
      g.translate(-(finishBtn.x + finishBtn.w / 2), -(finishBtn.y + finishBtn.h / 2));
      drawButton(g, finishBtn, hoverFinish, pressedFinish);
      g.restore();
    }

    // Celebratory open-book micro-story showcase
    if (state === 'celebrating' || state === 'finished') {
      drawOpenBookCelebration(g, W, H, celebTime, collectedCount, t);
    }
  }

  // -------------------------------------------------------------------------
  // Input handlers
  // -------------------------------------------------------------------------
  function pointerDown(x, y) {
    if (state !== 'playing') return;
    if (collectedCount === 4 && hitRect(finishBtn, x, y)) {
      pressedFinish = true;
      sfx.pop(0.4);
      enterCelebration();
      return;
    }
    pointerHeld = true;
    tryPump();
  }

  function pointerMove(x, y) {
    if (state !== 'playing') {
      hoverFinish = false;
      return;
    }
    hoverFinish = collectedCount === 4 && hitRect(finishBtn, x, y);
  }

  function pointerUp() {
    pointerHeld = false;
    pressedFinish = false;
  }

  function keyDown(code) {
    if (state !== 'playing') return;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!spaceHeld) {
        spaceHeld = true;
        tryPump();
      }
    } else if (code === 'Enter' && collectedCount === 4) {
      sfx.pop(0.4);
      enterCelebration();
    }
  }

  function keyUp(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      spaceHeld = false;
    }
  }

  return {
    update,
    draw,
    pointerDown,
    pointerMove,
    pointerUp,
    keyDown,
    keyUp
  };
}

// ===========================================================================
// Scenic Illustration Helpers for mgSwing.js
// ===========================================================================
function buildStaticScene(g, w, h, pivotX, pivotY) {
  // Soft morning sky washes
  watercolorBlob(g, 190, 95, 160, PALETTE.sky, 0.34, 3.1);
  watercolorBlob(g, 430, 125, 190, PALETTE.sky, 0.25, 8.2);
  watercolorBlob(g, 580, 90, 150, PALETTE.apricot, 0.14, 5.7);

  // Soft ivory morning sun
  g.save();
  g.fillStyle = 'rgba(255, 250, 232, 0.85)';
  g.beginPath();
  g.arc(185, 108, 38, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Soft paper clouds
  drawPaperCloud(g, 260, 118, 0.9);
  drawPaperCloud(g, 520, 146, 0.72);

  // Layered paper-cut hills
  drawHillBand(g, 300, 22, '#cde0d9', 11.4, w, h, 0.009, true);
  drawHillBand(g, 340, 18, '#a8c6b5', 23.8, w, h, 0.013, true);

  // A-frame book-nook cabin nestled in left-midground
  drawBookNookCabin(g, 74, 240);

  // Foreground grassy meadow
  drawHillBand(g, 378, 13, '#8eb67e', 42.1, w, h, 0.011, true);
  drawHillBand(g, 418, 10, '#78a268', 67.3, w, h, 0.015, true);

  // Scattered fallen ginkgo leaves on the lawn
  const rnd = seededRandom(99.2);
  for (let i = 0; i < 24; i++) {
    const lx = 35 + rnd() * (w - 70);
    const ly = 382 + rnd() * 62;
    const col = i % 3 === 0 ? PALETTE.gold : PALETTE.butter;
    drawGinkgoLeaf(g, lx, ly, 5 + rnd() * 4, col, rnd() * Math.PI * 2, 0.8);
  }

  // Grand golden ginkgo tree trunk + sweeping top branch
  drawGinkgoTreeFrame(g, w, h, pivotX, pivotY);

  // Back canopy clusters (above branch & flanking sides)
  const backClusters = [
    [668, 70, 62, PALETTE.goldDeep],
    [712, 112, 54, PALETTE.gold],
    [616, 48, 52, PALETTE.gold],
    [544, 26, 44, PALETTE.butter],
    [455, 16, 40, PALETTE.gold],
    [352, 12, 38, PALETTE.butter],
    [258, 18, 42, PALETTE.gold],
    [164, 28, 46, PALETTE.butter],
    [78, 42, 52, PALETTE.goldDeep]
  ];
  for (let i = 0; i < backClusters.length; i++) {
    const [cx, cy, cr, col] = backClusters[i];
    drawCanopyCluster(g, cx, cy, cr, col, i + 1);
  }
}

function drawPaperCloud(g, x, y, sc) {
  g.save();
  g.translate(x, y);
  g.scale(sc, sc);
  g.shadowColor = 'rgba(40, 52, 47, 0.08)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 3;
  g.fillStyle = 'rgba(255, 253, 248, 0.85)';
  g.beginPath();
  g.arc(-22, 6, 15, 0, Math.PI * 2);
  g.arc(0, 0, 21, 0, Math.PI * 2);
  g.arc(24, 6, 16, 0, Math.PI * 2);
  g.arc(4, 10, 16, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawBookNookCabin(g, x, y) {
  const cw = 112;
  const ch = 122;
  const peakX = x + cw * 0.5;
  const peakY = y;
  const baseY = y + ch;

  g.save();
  // Chimney on left roof slope
  g.fillStyle = '#c47b60';
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.6;
  roundRect(g, x + 18, y + 18, 16, 38, 3);
  g.fill();
  g.stroke();

  // Soft shadow behind cabin
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.2)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 5;

  // Inner cream cabin wall triangle
  g.beginPath();
  g.moveTo(peakX, peakY + 12);
  g.lineTo(x + cw - 12, baseY);
  g.lineTo(x + 12, baseY);
  g.closePath();
  g.fillStyle = '#faf2e1';
  g.fill();
  g.restore();

  // Warm timber cross-beams
  g.strokeStyle = '#9e704c';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(x + 28, baseY - 58);
  g.lineTo(x + cw - 28, baseY - 58);
  g.stroke();

  // Cozy golden attic circle window
  g.save();
  g.beginPath();
  g.arc(peakX, peakY + 46, 12, 0, Math.PI * 2);
  g.fillStyle = '#f5cb66';
  g.fill();
  g.strokeStyle = '#8c6544';
  g.lineWidth = 2;
  g.stroke();
  g.beginPath();
  g.moveTo(peakX - 12, peakY + 46);
  g.lineTo(peakX + 12, peakY + 46);
  g.moveTo(peakX, peakY + 34);
  g.lineTo(peakX, peakY + 58);
  g.lineWidth = 1.2;
  g.stroke();
  g.restore();

  // Arched wood doorway with warm book-nook glow
  g.save();
  g.beginPath();
  g.moveTo(peakX - 14, baseY);
  g.lineTo(peakX - 14, baseY - 30);
  g.arc(peakX, baseY - 30, 14, Math.PI, 0);
  g.lineTo(peakX + 14, baseY);
  g.closePath();
  g.fillStyle = '#d88c52';
  g.fill();
  g.strokeStyle = '#734f34';
  g.lineWidth = 2;
  g.stroke();
  // Tiny brass doorknob
  g.fillStyle = PALETTE.butter;
  g.beginPath();
  g.arc(peakX + 7, baseY - 18, 2, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Steep A-frame shingled eaves (paper cut-out!)
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.16)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 3;
  g.beginPath();
  g.moveTo(peakX, peakY);
  g.lineTo(x + cw + 4, baseY + 3);
  g.lineTo(x + cw - 9, baseY + 3);
  g.lineTo(peakX, peakY + 18);
  g.lineTo(x + 9, baseY + 3);
  g.lineTo(x - 4, baseY + 3);
  g.closePath();
  g.fillStyle = '#b47452';
  g.fill();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.8;
  g.stroke();
  g.restore();

  // Cute potted fern on cabin porch
  g.fillStyle = PALETTE.coral;
  roundRect(g, x + cw - 26, baseY - 11, 11, 11, 2);
  g.fill();
  g.fillStyle = PALETTE.matcha;
  g.beginPath();
  g.arc(x + cw - 20.5, baseY - 14, 7, 0, Math.PI * 2);
  g.fill();

  g.restore();
}

function drawGinkgoTreeFrame(g, w, h, pivotX, pivotY) {
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.22)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 4;

  // Main gnarled trunk on right + spanning horizontal branch
  g.beginPath();
  g.moveTo(626, h - 24);
  g.quadraticCurveTo(646, 260, 646, 130);
  g.quadraticCurveTo(646, 86, 560, 74);
  g.quadraticCurveTo(445, 62, 190, 54);
  g.quadraticCurveTo(140, 52, 115, 44);
  g.quadraticCurveTo(145, 38, 225, 42);
  g.quadraticCurveTo(455, 48, 635, 58);
  g.quadraticCurveTo(695, 64, 706, 145);
  g.quadraticCurveTo(705, 280, 728, h - 20);
  g.closePath();
  g.fillStyle = PALETTE.bark;
  g.fill();
  g.restore();

  // White paper-cut edge on trunk & branch
  g.save();
  g.beginPath();
  g.moveTo(626, h - 24);
  g.quadraticCurveTo(646, 260, 646, 130);
  g.quadraticCurveTo(646, 86, 560, 74);
  g.quadraticCurveTo(445, 62, 190, 54);
  g.quadraticCurveTo(140, 52, 115, 44);
  g.quadraticCurveTo(145, 38, 225, 42);
  g.quadraticCurveTo(455, 48, 635, 58);
  g.quadraticCurveTo(695, 64, 706, 145);
  g.quadraticCurveTo(705, 280, 728, h - 20);
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = 2;
  g.stroke();

  // Warm bark highlight lines
  g.strokeStyle = rgba(PALETTE.barkLight, 0.55);
  g.lineWidth = 2;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(662, 355);
  g.quadraticCurveTo(672, 230, 668, 120);
  g.moveTo(684, 340);
  g.quadraticCurveTo(688, 250, 686, 165);
  g.moveTo(570, 62);
  g.quadraticCurveTo(445, 54, 290, 48);
  g.stroke();

  // Small upward twigs into foliage
  g.strokeStyle = PALETTE.bark;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(510, 52);
  g.quadraticCurveTo(495, 32, 472, 18);
  g.moveTo(295, 47);
  g.quadraticCurveTo(280, 32, 262, 18);
  g.stroke();

  // Knot wraps at swing anchor
  g.fillStyle = '#c89b62';
  roundRect(g, pivotX - 15, pivotY - 12, 8, 14, 3);
  g.fill();
  roundRect(g, pivotX + 7, pivotY - 12, 8, 14, 3);
  g.fill();
  g.restore();
}

function drawCanopyCluster(g, x, y, r, color, seed) {
  const rnd = seededRandom(seed * 13.7);
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.14)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;

  g.beginPath();
  const lobes = 9;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const lr = r * (0.48 + rnd() * 0.22);
    const lx = x + Math.cos(a) * r * 0.52;
    const ly = y + Math.sin(a) * r * 0.42;
    g.moveTo(lx + lr, ly);
    g.arc(lx, ly, lr, 0, Math.PI * 2);
  }
  g.fillStyle = color;
  g.fill();
  g.restore();

  // Crisp paper-cut white outer rim
  g.save();
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + seed;
    const lx = x + Math.cos(a) * r * 0.5;
    const ly = y + Math.sin(a) * r * 0.4;
    g.beginPath();
    g.arc(lx, ly, r * 0.46, a - 0.8, a + 0.8);
    g.stroke();
  }
  g.restore();
}

function drawSwayingCanopy(g, time, w) {
  const front = [
    [694, 52, 48, PALETTE.butter, 1.1],
    [618, 22, 40, '#f7da7c', 1.7],
    [118, 18, 38, PALETTE.butter, 2.3],
    [36, 56, 44, PALETTE.gold, 2.9],
    [w - 28, 146, 36, PALETTE.butter, 3.5]
  ];
  for (let i = 0; i < front.length; i++) {
    const [cx, cy, cr, col, ph] = front[i];
    const dx = Math.sin(time * 1.15 + ph) * 3.5;
    const dy = Math.cos(time * 0.9 + ph) * 1.8;
    drawCanopyCluster(g, cx + dx, cy + dy, cr, col, 10 + i);
  }
}

function drawBottomTimingCue(g, px, py, len, theta, omega, sweetAngle) {
  const r = len + 18;
  // Subtle full swing trajectory arc
  g.save();
  g.setLineDash([4, 6]);
  g.strokeStyle = 'rgba(63, 117, 104, 0.16)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(px, py, r, Math.PI / 2 - 1.24, Math.PI / 2 + 1.24);
  g.stroke();
  g.restore();

  // Sweet pumping zone arc centered at straight-down (PI/2)
  const inZone = Math.abs(theta) <= sweetAngle && Math.abs(omega) > 0.15;
  const glow = inZone ? clamp(1 - (Math.abs(theta) / sweetAngle) * 0.45) : 0;
  const arcAlpha = lerp(0.28, 0.92, glow);

  g.save();
  g.lineCap = 'round';
  // Outer soft white paper backing when active
  if (glow > 0.1) {
    g.strokeStyle = rgba(PALETTE.snow, glow * 0.85);
    g.lineWidth = 9;
    g.beginPath();
    g.arc(px, py, r, Math.PI / 2 - sweetAngle, Math.PI / 2 + sweetAngle);
    g.stroke();
  }
  g.strokeStyle = inZone ? rgba(PALETTE.sage, arcAlpha) : 'rgba(63, 117, 104, 0.24)';
  g.lineWidth = lerp(3.5, 5.5, glow);
  g.beginPath();
  g.arc(px, py, r, Math.PI / 2 - sweetAngle, Math.PI / 2 + sweetAngle);
  g.stroke();

  // Inner golden sweet-spot highlight near exact bottom
  if (inZone) {
    g.strokeStyle = rgba(PALETTE.butter, glow * 0.95);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(px, py, r, Math.PI / 2 - 0.18, Math.PI / 2 + 0.18);
    g.stroke();
  }

  // Tiny directional arrowhead indicating current sweep direction
  const dir = Math.sign(omega) || 1;
  const clampedTheta = clamp(theta, -sweetAngle, sweetAngle);
  const ax = px + r * Math.sin(clampedTheta);
  const ay = py + r * Math.cos(clampedTheta);
  const tangentAngle = -clampedTheta + (dir > 0 ? 0 : Math.PI);
  g.translate(ax, ay);
  g.rotate(tangentAngle);
  g.fillStyle = inZone ? PALETTE.coral : rgba(PALETTE.sage, 0.55);
  g.beginPath();
  g.moveTo(7, 0);
  g.lineTo(-4, -4.5);
  g.lineTo(-4, 4.5);
  g.closePath();
  g.fill();
  g.restore();
}

function drawFloatingPage(g, x, y, rot, time, idx, highlight) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);

  if (highlight) {
    const pulse = 18 + Math.sin(time * 5) * 3;
    g.strokeStyle = rgba(PALETTE.gold, 0.65);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, pulse, 0, Math.PI * 2);
    g.stroke();
  }

  g.shadowColor = 'rgba(40, 52, 47, 0.2)';
  g.shadowBlur = 9;
  g.shadowOffsetY = 3;

  // Cream sheet with turned corner
  const pw = 24;
  const ph = 30;
  g.beginPath();
  g.moveTo(-pw / 2, -ph / 2);
  g.lineTo(pw / 2 - 6, -ph / 2);
  g.lineTo(pw / 2, -ph / 2 + 6);
  g.lineTo(pw / 2, ph / 2);
  g.lineTo(-pw / 2, ph / 2);
  g.closePath();
  g.fillStyle = '#fffaf0';
  g.fill();
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;

  g.strokeStyle = PALETTE.snow;
  g.lineWidth = 1.6;
  g.stroke();
  g.strokeStyle = rgba(PALETTE.bark, 0.35);
  g.lineWidth = 0.8;
  g.stroke();

  // Folded corner flap
  g.fillStyle = PALETTE.paperDeep;
  g.beginPath();
  g.moveTo(pw / 2 - 6, -ph / 2);
  g.lineTo(pw / 2 - 6, -ph / 2 + 6);
  g.lineTo(pw / 2, -ph / 2 + 6);
  g.closePath();
  g.fill();

  // Miniature handwritten ink lines + tiny coral page seal
  g.strokeStyle = rgba(PALETTE.inkSoft, 0.6);
  g.lineWidth = 1.1;
  g.lineCap = 'round';
  for (let l = 0; l < 4; l++) {
    const ly = -7 + l * 5;
    const lw = l === 3 ? 8 : 13;
    g.beginPath();
    g.moveTo(-7, ly);
    g.lineTo(-7 + lw, ly);
    g.stroke();
  }
  g.fillStyle = rgba(PALETTE.coral, 0.78);
  g.fillRect(3, 6, 4, 4);

  // Subtle floating index sparkle
  if (idx === 4) {
    g.fillStyle = PALETTE.gold;
    g.beginPath();
    g.arc(-pw / 2 + 2, -ph / 2 + 2, 2.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function drawSwingAndTraveler(g, px, py, len, theta, omega, pumpAnim, time) {
  g.save();
  g.translate(px, py);
  // Canvas rotates +Y clockwise, so -theta aligns local (0, len) with (+sin(theta), +cos(theta))
  g.rotate(-theta);

  // Ropes (subtle shadow + hemp paper line)
  g.strokeStyle = 'rgba(130, 100, 68, 0.9)';
  g.lineWidth = 2.4;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-11, -4);
  g.lineTo(-15, len);
  g.moveTo(11, -4);
  g.lineTo(15, len);
  g.stroke();

  // Subtle white edge highlight on ropes
  g.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(-10, -4);
  g.lineTo(-14, len);
  g.moveTo(12, -4);
  g.lineTo(16, len);
  g.stroke();

  // Wooden swing plank at (0, len)
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.22)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 4;
  roundRect(g, -21, len - 4, 42, 9, 4);
  g.fillStyle = PALETTE.bark;
  g.fill();
  g.restore();
  roundRect(g, -21, len - 4, 42, 9, 4);
  g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  g.lineWidth = 1.2;
  g.stroke();

  // Traveler seated on plank with squash/stretch & leg-kick from pumpAnim
  const facing = omega >= -0.05 ? 1 : -1;
  const kick = Math.sin(pumpAnim * Math.PI) * 0.65;
  const sx = 1 - pumpAnim * 0.08;
  const sy = 1 + pumpAnim * 0.1;

  g.save();
  g.translate(0, len - 3);
  g.scale(facing * sx, sy);

  // Fluttering cream scarf tail behind traveler
  const flutter = clamp(Math.abs(omega) * 5, 2, 16);
  g.save();
  g.beginPath();
  g.moveTo(-4, -22);
  g.quadraticCurveTo(-12 - flutter * 0.6, -24 + Math.sin(time * 9) * 3, -15 - flutter, -17 + Math.cos(time * 8) * 3);
  g.lineTo(-12 - flutter * 0.8, -13);
  g.quadraticCurveTo(-8, -18, -3, -18);
  g.closePath();
  g.fillStyle = PALETTE.snow;
  g.fill();
  g.strokeStyle = 'rgba(93, 107, 100, 0.35)';
  g.lineWidth = 0.8;
  g.stroke();
  g.restore();

  // Dangling legs & little boots (kick forward on pump!)
  g.save();
  g.translate(4, -2);
  g.rotate(-0.25 - kick);
  g.fillStyle = '#52463d';
  roundRect(g, -2, 0, 5, 13, 2);
  g.fill();
  roundRect(g, -1, 10, 8, 5, 2);
  g.fillStyle = '#6d4b37';
  g.fill();
  g.restore();

  // Coral coat torso (with crisp white paper cut edge)
  g.save();
  g.shadowColor = 'rgba(40, 52, 47, 0.18)';
  g.shadowBlur = 7;
  g.shadowOffsetY = 2;
  g.beginPath();
  g.moveTo(-8, -2);
  g.quadraticCurveTo(-10, -18, -4, -24);
  g.lineTo(5, -24);
  g.quadraticCurveTo(10, -15, 9, -2);
  g.closePath();
  g.fillStyle = PALETTE.coral;
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  g.lineWidth = 1.4;
  g.stroke();

  // Small hand gripping front rope
  g.fillStyle = '#f8e2c9';
  g.beginPath();
  g.arc(9, -15, 3, 0, Math.PI * 2);
  g.fill();

  // Paper head
  g.beginPath();
  g.arc(1, -30, 8.5, 0, Math.PI * 2);
  g.fillStyle = '#f8e2c9';
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1.2;
  g.stroke();
  // Eye
  g.fillStyle = PALETTE.ink;
  g.beginPath();
  g.arc(4.5, -30, 1.3, 0, Math.PI * 2);
  g.fill();

  // Woven straw hat (golden dome + wide paper-cut brim + coral ribbon)
  g.save();
  g.translate(0, -35);
  g.rotate(-0.08);
  g.fillStyle = '#f2cf78';
  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 1.2;
  // Crown
  g.beginPath();
  g.arc(0, 0, 8, Math.PI, 0);
  g.closePath();
  g.fill();
  g.stroke();
  // Ribbon
  g.fillStyle = PALETTE.vermilion;
  g.fillRect(-7.5, -2.5, 15, 2.5);
  // Brim
  g.beginPath();
  g.ellipse(0, 0.5, 15, 3.6, 0, 0, Math.PI * 2);
  g.fillStyle = '#f7dc92';
  g.fill();
  g.stroke();
  g.restore();

  g.restore();
  g.restore();
}

function drawBookHud(g, bx, by, count, bounce, t) {
  drawCard(g, 18, 16, 154, 48, {
    fill: 'rgba(255, 252, 244, 0.94)',
    radius: 14,
    edge: 1.5,
    shadow: 0.14
  });

  // Miniature book icon at (bx, by)
  const sc = 1 + Math.sin(bounce * Math.PI) * 0.22;
  g.save();
  g.translate(bx, by);
  g.scale(sc, sc);
  roundRect(g, -13, -10, 26, 20, 3);
  g.fillStyle = count >= 5 ? PALETTE.gold : PALETTE.coral;
  g.fill();
  g.strokeStyle = PALETTE.snow;
  g.lineWidth = 1.4;
  g.stroke();
  // Cream page edge & bookmark ribbon
  g.fillStyle = '#fff9ec';
  g.fillRect(-10, -7, 20, 14);
  g.strokeStyle = rgba(PALETTE.bark, 0.4);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -7);
  g.lineTo(0, 7);
  g.stroke();
  g.fillStyle = PALETTE.vermilion;
  g.fillRect(3, 6, 3, 6);
  g.restore();

  drawText(g, `${t('书页', 'Pages')}  ${count} / 5`, 72, 34, {
    size: 13,
    weight: 700,
    color: PALETTE.ink,
    serif: true
  });

  // 5 tiny page pips
  for (let i = 0; i < 5; i++) {
    const px = 76 + i * 16;
    const py = 49;
    roundRect(g, px, py - 5, 10, 7, 1.5);
    g.fillStyle = i < count ? PALETTE.gold : 'rgba(110, 132, 122, 0.22)';
    g.fill();
  }
}

function drawAmplitudeHud(g, x, y, peakTheta, remTime, playing, t) {
  drawCard(g, x, y, 170, 48, {
    fill: 'rgba(255, 252, 244, 0.94)',
    radius: 14,
    edge: 1.5,
    shadow: 0.14
  });

  const normAmp = clamp(peakTheta / 1.24);
  drawText(g, t('荡幅', 'Swing Arc'), x + 14, y + 20, {
    size: 12,
    weight: 600,
    color: PALETTE.inkSoft
  });
  const deg = Math.round((peakTheta * 180) / Math.PI);
  drawText(g, `${deg}°`, x + 114, y + 20, {
    size: 12,
    weight: 700,
    color: PALETTE.sage,
    align: 'right'
  });
  drawBar(g, x + 14, y + 29, 100, 7, normAmp, normAmp > 0.78 ? PALETTE.coral : PALETTE.sage);

  // Subtle threshold ticks for pages 4 & 5
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.fillRect(x + 14 + 100 * (0.98 / 1.24), y + 29, 1.5, 7);

  // Countdown ring
  const rem = clamp(remTime, 0, 45);
  const ringCol = rem <= 10 ? PALETTE.coral : PALETTE.sage;
  drawRing(g, x + 143, y + 24, 15, playing ? rem / 45 : 0, ringCol, 3.2);
  drawText(g, `${Math.ceil(rem)}`, x + 143, y + 25, {
    size: 11,
    weight: 700,
    color: rem <= 10 ? PALETTE.coral : PALETTE.ink,
    align: 'center',
    baseline: 'middle'
  });
}

function drawOpenBookCelebration(g, w, h, celebTime, collectedCount, t) {
  const openT = easeOutBack(clamp(celebTime / 0.65));
  g.save();
  g.fillStyle = `rgba(251, 247, 238, ${0.42 * clamp(celebTime / 0.5)})`;
  g.fillRect(0, 0, w, h);

  const bw = 420;
  const bh = 236;
  const cx = w / 2;
  const cy = h / 2 - 6;

  g.translate(cx, cy);
  g.scale(openT, lerp(0.65, 1, clamp(celebTime / 0.55)));

  // Book cover backing (warm terracotta/coral cloth)
  drawCard(g, -bw / 2 - 8, -bh / 2 - 6, bw + 16, bh + 12, {
    fill: '#c9654f',
    stroke: 'rgba(130, 50, 35, 0.35)',
    radius: 14,
    shadow: 0.24,
    lift: 6
  });

  // Left and right cream pages
  drawCard(g, -bw / 2, -bh / 2, bw / 2 - 2, bh, {
    fill: '#fffaf0',
    stroke: 'rgba(140, 118, 90, 0.25)',
    radius: 8,
    shadow: 0.08,
    lift: 1
  });
  drawCard(g, 2, -bh / 2, bw / 2 - 2, bh, {
    fill: '#fffdf7',
    stroke: 'rgba(140, 118, 90, 0.25)',
    radius: 8,
    shadow: 0.08,
    lift: 1
  });

  // Center spine crease & crimson bookmark ribbon
  g.fillStyle = 'rgba(120, 100, 75, 0.14)';
  g.fillRect(-5, -bh / 2 + 2, 10, bh - 4);
  g.fillStyle = PALETTE.vermilion;
  g.beginPath();
  g.moveTo(-2, bh / 2 - 2);
  g.lineTo(-2, bh / 2 + 20);
  g.lineTo(3, bh / 2 + 14);
  g.lineTo(8, bh / 2 + 20);
  g.lineTo(8, bh / 2 - 2);
  g.closePath();
  g.fill();

  // Left page decorative pressed ginkgo leaf + miniature nook emblem + seal
  watercolorBlob(g, -bw / 4, -18, 46, PALETTE.butter, 0.22, 5.2);
  drawGinkgoLeaf(g, -bw / 4 - 16, -24, 24, PALETTE.gold, -0.35, 0.9);
  drawGinkgoLeaf(g, -bw / 4 + 18, -4, 18, PALETTE.butter, 0.45, 0.9);

  drawText(g, t('古树秋千 · 拾页集', 'The Ginkgo Nook'), -bw / 4, 42, {
    size: 14,
    weight: 700,
    color: PALETTE.ink,
    align: 'center',
    serif: true
  });
  drawText(g, t(`拾页 ${collectedCount} / 5`, `${collectedCount} / 5 Pages Bound`), -bw / 4, 64, {
    size: 11,
    weight: 500,
    color: PALETTE.inkSoft,
    align: 'center'
  });
  drawSeal(g, -bw / 4, 92, 26, t('拾页', 'PG'), PALETTE.vermilion, -0.06, 0.92);

  // Right page: 4-line poetic micro-story revealed gracefully line-by-line
  const isZh = t('zh', 'en') === 'zh';
  for (let i = 0; i < 4; i++) {
    const lineReveal = clamp((celebTime - (0.35 + i * 0.36)) / 0.45);
    if (lineReveal <= 0) continue;
    const isGathered = i < Math.max(1, collectedCount);
    const ly = -56 + i * 38;
    const col = isGathered ? PALETTE.ink : rgba(PALETTE.inkSoft, 0.55);
    const lineStr = t(STORY_ZH[i], STORY_EN[i]);
    if (isZh) {
      drawText(g, lineStr, bw / 4, ly, {
        size: 15,
        weight: 600,
        color: col,
        align: 'center',
        baseline: 'middle',
        serif: true,
        alpha: lineReveal
      });
    } else {
      const wrapped = wrapText(g, lineStr, bw / 2 - 28, 12.5, true, 600);
      for (let wIdx = 0; wIdx < wrapped.length; wIdx++) {
        drawText(g, wrapped[wIdx], bw / 4, ly + wIdx * 15 - (wrapped.length - 1) * 7, {
          size: 12.5,
          weight: 600,
          color: col,
          align: 'center',
          baseline: 'middle',
          serif: true,
          alpha: lineReveal
        });
      }
    }
  }

  g.restore();
}
