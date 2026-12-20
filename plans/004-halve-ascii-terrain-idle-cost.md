# 004: Draw the idle ASCII Terrain at 30fps

- **Status**: DONE
- **Commit**: 7e3e0d9
- **Severity**: MEDIUM
- **Category**: Performance
- **Estimated scope**: 1 file, about 12 lines

## Problem

While it is on screen, ASCII Terrain redraws every glyph on every display frame, forever, even when nobody
is touching it. That is up to 120 × 64 = 7,680 `fillText` calls a frame. The drift it is showing moves a
glyph by a fraction of a pixel per frame. Offscreen, hidden and paused terrains already stop, so this is
only about the visible, idle one.

Measured in headless Chromium at 120Hz and 2x pixel density, pointer away from the block:

| Size         | CPU          | Main thread busy      | Page frame rate |
| ------------ | ------------ | --------------------- | --------------- |
| 696 × 384px  | full speed   | 398ms of every second | 120fps          |
| 1280 × 640px | full speed   | 902ms of every second | 120fps          |
| 696 × 384px  | 4x throttled | 999ms of every second | 73fps           |
| 1280 × 640px | 4x throttled | 999ms of every second | 32fps           |

Headless Chromium rasterises the canvas on the CPU, so a real GPU will show smaller totals. The script
share alone (441ms a second at 1280 × 640) does not depend on that.

```ts
// src/registry/blocks/ascii-terrain.tsx:232-251 (current)
function tick({ delta }: FrameData) {
  if (!canAnimate()) return stop();
  // Motion clamps long gaps between frames, so a stalled tab cannot fling the terrain forward.
  timeRef.current += delta / 1000;
  // Drift adds up frame by frame, so it holds still under reduced motion while a glow fades.
  if (!still() && !inert) driftRef.current += (delta / 1000) * rate * 0.16;
  // Motion's generators are analytic, so the response is the same at any refresh rate.
  advance(pointer.x, delta);
  advance(pointer.z, delta);
  advance(pointer.strength, delta);
  const life = still() ? glowRise + glowFall : 4;
  ripples = ripples.filter(
    (ripple) =>
      timeRef.current - ripple.started < life &&
      (ripple.released === undefined || timeRef.current - ripple.released < 0.24),
  );
  draw();
  // Everything has come to rest, so the loop rests too until the next input wakes it.
  if (!moving()) stop();
}
```

## Target

The clock, drift and springs still advance every frame. Only the drawing is skipped, and only while the
terrain is doing nothing but drift. A hill or a ripple is drawn on every frame, as today.

With the change, the 1280 × 640 case drops from 902ms to 237ms at full speed, and from 32fps to 54fps
when throttled. The 696 × 384 case returns to 119fps when throttled.

## Repo conventions to follow

- Constants sit above the component with a comment that says why the value is what it is.
- Loop state (`running`, `width`) is declared with `let` at the top of the effect. Add the new one there.

## Steps

1. Above `export function AsciiTerrain({` (line 90), add:

   ```ts
   // Milliseconds between drawings while the terrain only drifts: 30fps, less 1ms for timer jitter.
   const IDLE_FRAME = 1000 / 30 - 1;
   ```

2. Below `let running = false;` (line 136), add:

   ```ts
   // Milliseconds of drift since the last drawing.
   let undrawn = 0;
   ```

3. In `tick`, replace the single `draw();` (line 248) with:

   ```ts
   // The idle drift moves a glyph by a fraction of a pixel per frame, so it is drawn at 30fps. A hill
   // or a ripple answers the pointer, so it is drawn on every frame.
   undrawn += delta;
   if (ripples.length > 0 || !settled() || !moving() || undrawn >= IDLE_FRAME) {
     undrawn = 0;
     draw();
   }
   ```

   `!moving()` keeps the last frame before the loop rests, so the terrain never stops one drawing short.

4. Run `pnpm registry:build` and commit the changed files in `public/r` and `public/docs`.

## Boundaries

- Do NOT change the other `draw()` calls (in `respond` and `sync`).
- Do NOT change `speed`, the wave maths, or the glyph count.
- Do NOT apply this to `ascii-lens.tsx` or `ascii-morph.tsx`. Their loops already stop at rest.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and
  `E2E_PORT=3105 pnpm test:e2e ascii-terrain` pass.
- **Feel check**, on `/blocks/ascii-terrain`, on a real screen:
  - Leave the pointer out. The drift looks as smooth as before. If it looks stepped at `speed` 3, raise
    the idle rate to 60fps (`1000 / 60 - 1`) and say so.
  - Move the pointer across it. The hill follows without any stepping.
  - Click. The ripple spreads smoothly, and the drift carries on from it with no visible change of pace.
  - In the DevTools Performance panel, an idle recording shows about 30 canvas draws a second.
  - With `prefers-reduced-motion` on, the terrain is still, and a click glows and fades.
- **Done when**: the idle main-thread cost falls by at least half and no one can see the difference.
