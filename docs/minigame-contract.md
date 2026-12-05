# Pop-up Atlas · Secret Alcove Mini-game FILE CONTRACT

## File
- One ES module per game at `C:\Users\diaos\.gemini\antigravity\scratch\popup-atlas\src\<file>.js`.
- Imports allowed ONLY from `./mgKit.js` (read it first; use exact exported names):
  `MG_W, MG_H, PALETTE, FONT_SERIF, FONT_SANS, clamp, lerp, invLerp, easeOutCubic, easeInOutSine, easeOutBack, dist, seededRandom, hexToRgb, rgba, mixColor, drawPaperBackground, roundRect, drawCard, drawText, wrapText, drawButton, hitRect, hitCircle, watercolorBlob, brushStroke, drawSakura, drawMapleLeaf, drawGinkgoLeaf, drawSnowflake, drawLotusPad, drawCrane, drawStars, drawStar, drawSeal, drawRing, drawBar, drawPill, createFloaters, createParticles, drawHillBand, makeT`
- Export exactly ONE factory: `export function create<Name>Game(ctx) { ... return game; }`

## ctx (provided by the director)
```js
ctx = {
  width: 760, height: 460,            // logical canvas size (DPR already handled)
  lang: 'zh' | 'en',
  t: (zh, en) => string,              // bilingual helper
  sfx: {                               // all safe to call any time (silently no-op if muted)
    note(idx, gain?, dur?),            // pentatonic note, idx 0..14 (C D E G A over 3 octaves)
    chime(freq, gain?, dur?), fold(pitch?, vol?), clack(pitch?, vol?), splash(vol?, dur?),
    whisk(vol?), bell(freq?, vol?), clap(vol?), tick(vol?), pop(vol?), success(), miss()
  },
  setStep(index, total, labelZh, labelEn),   // header step dots + label (index is 0-based)
  setHint(zh, en),                            // footer hint line (controls / instruction)
  finish(result)                              // call EXACTLY ONCE when the game is complete
}
```

## result passed to ctx.finish
```js
{
  stars: 1 | 2 | 3,
  titleZh, titleEn,          // short result title, e.g. '上品 · 春山雪沫' / 'Superb Froth'
  summaryZh, summaryEn,      // one or two poetic sentences shown on the result card
  payload: { ... }           // game-specific data described in each brief
}
```

## Game object
```js
{
  update(dt, time),          // REQUIRED. dt in seconds (<= 0.05), time in seconds
  draw(g),                   // REQUIRED. g is a 2D context already scaled to 760x460. Repaint everything every frame (start with drawPaperBackground(g)).
  pointerDown(x, y), pointerMove(x, y), pointerUp(x, y),   // optional, logical coords
  keyDown(code), keyUp(code),                               // optional, KeyboardEvent.code ('Space','KeyA','ArrowDown',...)
  destroy()                                                 // optional
}
```

## Director responsibilities (do NOT duplicate)
- Title header (game name), step dots (driven by your setStep calls), close button + Esc, footer hint (driven by setHint), and the FINAL RESULT CARD (stars + title + summary + continue button) shown after you call `finish()`.
- After `finish()` the director overlays its result card; keep drawing a gentle celebratory frame underneath (particles etc.) but stop accepting game input.

## Quality bar
- Playable by mouse alone; keyboard where natural. Never require text input.
- 40–90 seconds, never soft-lock; timeouts must still finish (min 1 star).
- Juicy but gentle feedback: easing, paper particles, floaters, sounds on every meaningful action, pulsing affordances.
- Every frame should look like an illustrated watercolor picture-book page: layered paper cut-outs, crisp white cut edges, soft shadows, NO neon / additive glow.
- Cache offscreen canvases once; no per-frame canvas creation; draw < 2 ms.
- All strings bilingual via `ctx.t(zh, en)`; Chinese copy poetic and elegant.
