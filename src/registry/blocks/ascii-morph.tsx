"use client";

import { clsx } from "clsx";
import { animate, cancelFrame, frame, spring, type FrameData, type KeyframeGenerator } from "motion";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type AsciiMorphShape = "globe" | "flower" | "a1" | "logo";

export type AsciiMorphProps = {
  shape?: AsciiMorphShape;
  defaultShape?: AsciiMorphShape;
  /** Shapes a click or arrow key cycles through, in order. Defaults to globe, flower and a1. */
  shapes?: readonly AsciiMorphShape[];
  onShapeChange?: (shape: AsciiMorphShape) => void;
  /** Approximate settling time in milliseconds, clamped to 400–4000. Defaults to 1200. */
  duration?: number;
  interactive?: boolean;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

type Point = { x: number; y: number };
/** Position, plus the offset from the target and velocity (units/s) at the last retarget. */
type Particle = Point & { ox: number; oy: number; vx: number; vy: number };
const defaultOrder: readonly AsciiMorphShape[] = ["globe", "flower", "a1"];
const names = { globe: "Globe", flower: "Flower", a1: "a1 monogram", logo: "a1ui logo" };
const glyphs = "01.:+*#@";
const count = 512;
/** The drawing's own units. The canvas scales them to whatever size it is shown at. */
const stageWidth = 480;
const stageHeight = 400;
const fontFamily = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const fontSize = 8;
/** The largest side of the canvas's bitmap, in pixels, however large the block is. */
const maxBitmap = 2400;
/** Glyphs take turns through this many shades. */
const shades = 11;
const glyphOf = (i: number) => glyphs[(i * 7 + Math.floor(i / 9)) % glyphs.length];
const opacityOf = (i: number) => 0.48 + ((i * 13) % shades) * 0.052;
const tau = Math.PI * 2;

function makeShapes(): Record<AsciiMorphShape, Point[]> {
  const globe: Point[] = [];
  const flower: Point[] = [];
  const monogram: Point[] = [];
  const logo: Point[] = [];
  // Three meridians and the rim, tilted together around the globe's axis.
  for (const width of [0.24, 0.57, 0.83, 1]) {
    for (let i = 0; i < 78; i++) {
      const angle = (i / 78) * tau;
      const x = Math.cos(angle) * 133 * width;
      const y = Math.sin(angle) * 133;
      globe.push({ x: 240 + x * 0.966 - y * 0.259, y: 200 + x * 0.259 + y * 0.966 });
    }
  }
  for (const latitude of [-0.72, -0.38, 0, 0.38, 0.72]) {
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * tau;
      const radius = Math.sqrt(1 - latitude * latitude) * 133;
      const x = Math.cos(angle) * radius;
      const y = latitude * 133 + Math.sin(angle) * radius * 0.13;
      globe.push({ x: 240 + x * 0.966 - y * 0.259, y: 200 + x * 0.259 + y * 0.966 });
    }
  }
  for (let petal = 0; petal < 8; petal++) {
    const rotation = (petal / 8) * tau;
    for (let i = 0; i < 54; i++) {
      const angle = (i / 54) * tau;
      const radial = 79 + Math.cos(angle) * 53;
      const side = Math.sin(angle) * 25;
      flower.push({
        x: 240 + radial * Math.cos(rotation) - side * Math.sin(rotation),
        y: 200 + radial * Math.sin(rotation) + side * Math.cos(rotation),
      });
    }
  }
  for (let i = 0; i < 80; i++) {
    const angle = i * 2.399963;
    const radius = Math.sqrt(i / 80) * 25;
    flower.push({ x: 240 + Math.cos(angle) * radius, y: 200 + Math.sin(angle) * radius });
  }
  // Sample a double-story a and a slab-serif 1 on a monospace grid. Cells are 7 × 9 units, so
  // u and v below measure the glyphs in stage units from their top-left corner.
  const ellipse = (u: number, v: number, cx: number, cy: number, rx: number, ry: number) =>
    ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
  const ring = (u: number, v: number, cx: number, cy: number, rx: number, ry: number, weight: number) =>
    ellipse(u, v, cx, cy, rx, ry) && !ellipse(u, v, cx, cy, rx - weight, ry - weight);
  // Rectangles reach half a cell past their outer cells, so the 18-unit radius trims just the corners.
  const box = (u: number, v: number, left: number, top: number, right: number, bottom: number) => {
    const dx = Math.max(left + 18 - u, u - right + 18, 0);
    const dy = Math.max(top + 18 - v, v - bottom + 18, 0);
    return u >= left && u <= right && v >= top && v <= bottom && dx * dx + dy * dy <= 18 * 18;
  };
  // Within 12 units of the 1's flag, a segment sloping down to the left from the stem.
  const flag = (u: number, v: number) => {
    const t = Math.max(0, Math.min(1, ((180 - u) * 33 + (v - 12) * 19) / (33 * 33 + 19 * 19)));
    return (u - 180 + t * 33) ** 2 + (v - 12 - t * 19) ** 2 <= 12 * 12;
  };
  for (let y = 0; y < 19; y++) {
    for (let x = 0; x < 36; x++) {
      const u = x * 7;
      const v = y * 9;
      const stem = box(u, v, 82, 80, 116, 166);
      const shoulder = v <= 94 && u >= 14 && ring(u, v, 56, 94, 56, 36, 26);
      const bowl = u <= 90 && ring(u, v, 54, 131, 54, 32, 22);
      const one = box(u, v, 171, -4, 207, 166) || flag(u, v) || box(u, v, 136, 138, 242, 166);
      if (stem || shoulder || bowl || one) monogram.push({ x: 117.5 + u, y: 119 + v });
    }
  }
  // Sample the a1ui mark: four rounded squares around a four-pointed star cut out of the middle.
  // The 256-unit artwork maps onto 26 × 20 cells, fewer than the particle count, so none stay empty.
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 26; x++) {
      const u = ((x + 0.5) / 26) * 256;
      const v = ((y + 0.5) / 20) * 256;
      // Distance outside the quadrant's square, inset by its 20-unit corner radius.
      const dx = Math.max(20 - (u % 128), (u % 128) - 108, 0);
      const dy = Math.max(20 - (v % 128), (v % 128) - 108, 0);
      const star =
        Math.abs(u - 128) < 64 &&
        Math.abs(v - 128) < 64 &&
        [64, 192].every((cx) => [64, 192].every((cy) => (u - cx) ** 2 + (v - cy) ** 2 > 64 * 64));
      if (dx * dx + dy * dy <= 400 && !star) logo.push({ x: 152.5 + x * 7, y: 114.5 + y * 9 });
    }
  }
  // Each shape keeps exactly the same particles. Coprime permutations make
  // characters cross the stage instead of merely sliding along the outlines.
  const sample = (points: Point[], stride: number) =>
    Array.from(
      { length: count },
      (_, i) => points[Math.floor((((i * stride) % count) / count) * points.length)],
    );
  return {
    globe: sample(globe, 1),
    flower: sample(flower, 197),
    a1: sample(monogram, 307),
    logo: sample(logo, 209),
  };
}

const shapes = makeShapes();

/** One text element per shade, each placing its glyphs with lists of coordinates. */
function StillGlyphs({ points }: { points: Point[] }) {
  return Array.from({ length: shades }, (_, shade) => {
    const members = points.flatMap((point, i) => (i % shades === shade ? [{ ...point, i }] : []));
    return (
      <text
        key={shade}
        x={members.map(({ x }) => x.toFixed(2)).join(" ")}
        y={members.map(({ y }) => y.toFixed(2)).join(" ")}
        opacity={opacityOf(shade)}
      >
        {members.map(({ i }) => glyphOf(i)).join("")}
      </text>
    );
  });
}

// Each axis of each glyph is a critically damped spring. Their rates come from 31 steps, so the
// glyphs arrive slightly staggered. Springs are linear, so a glyph released from an offset with
// some velocity follows offset × settle(t) + velocity × kick(t). Every glyph retargets at the same
// moment, so 31 pairs of Motion spring generators, each sampled once per frame, drive all 1,024
// axes.
const rates = 31;
const rateOf = (i: number, axis: "x" | "y") => (i * (axis === "x" ? 17 : 29)) % rates;
type Curves = { settle: KeyframeGenerator<number>; kick: KeyframeGenerator<number> }[];
function springsFor(settlingTime: number): Curves {
  return Array.from({ length: rates }, (_, step) => {
    const omega = ((9 + (step / rates) * 5) * 1000) / settlingTime;
    const stiffness = omega * omega;
    // Written as 2√k so Motion computes a damping ratio of exactly 1.
    const physics = {
      stiffness,
      damping: 2 * Math.sqrt(stiffness),
      mass: 1,
      restDelta: 1e-6,
      restSpeed: 1e-5,
    };
    return {
      settle: spring({ ...physics, keyframes: [1, 0] }),
      kick: spring({ ...physics, keyframes: [0, 0], velocity: 1 }),
    };
  });
}

// A press makes the stage give a little and return, critically damped with about a 0.2s response.
// Written as physics rather than a duration, so Motion keeps the stage's velocity when a quick tap
// lets go mid-press.
const GIVE = {
  type: "spring",
  stiffness: 1000,
  damping: 2 * Math.sqrt(1000),
  restDelta: 0.0005,
  restSpeed: 0.005,
} as const;
// Under reduced motion the stage dims instead of moving.
const DIM = { duration: 0.1, ease: "easeOut" } as const;

export function AsciiMorph({
  shape,
  defaultShape = "globe",
  shapes: order = defaultOrder,
  onShapeChange,
  duration = 1200,
  interactive = true,
  ariaLabel = "Change ASCII shape",
  className,
  style,
}: AsciiMorphProps) {
  const [internalShape, setInternalShape] = useState(defaultShape);
  const current = shape ?? internalShape;
  // The animation owns the live coordinates, so an unrelated render cannot reset a travelling glyph.
  const [initialPoints] = useState(() => shapes[current]);
  /** Whether the canvas has taken over from the server's drawing. */
  const [drawn, setDrawn] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const artRef = useRef<HTMLCanvasElement>(null);
  const selectionRef = useRef(current);
  const engineRef = useRef<{
    configure: (next: AsciiMorphShape, duration: number, interactive: boolean) => void;
    /** A key went down on the stage or came up. */
    press: (down: boolean) => void;
    /** A pointer went down on the stage, or came up anywhere. */
    hold: (down: boolean) => void;
    /** The pointer left the stage, or came back over it still down. Only a held one changes anything. */
    hover: (over: boolean) => void;
  } | null>(null);
  const instructionsId = useId();
  const statusId = useId();

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const art = artRef.current;
    const context = art?.getContext("2d");
    if (!root || !stage || !art || !context) return;
    const particles: Particle[] = initialPoints.map((point) => ({ ...point, ox: 0, oy: 0, vx: 0, vy: 0 }));
    let target = initialPoints;
    let running = false;
    let moving = false;
    let visible = true;
    let enabled = true;
    let settlingTime = 1200;
    let curves = springsFor(settlingTime);
    // Milliseconds since every glyph was last retargeted.
    let elapsed = 0;
    let color = "";
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Sample each spring once for the current time: settle and kick positions, then velocities.
    function sample() {
      return curves.map(({ settle, kick }) => [
        settle.next(elapsed).value,
        kick.next(elapsed).value,
        settle.velocity!(elapsed),
        kick.velocity!(elapsed),
      ]);
    }

    // Aim every glyph at new targets or springs from where it is now, keeping its velocity.
    function retarget(next: Point[], nextCurves: Curves) {
      const at = sample();
      particles.forEach((particle, i) => {
        const [, , settleX, kickX] = at[rateOf(i, "x")];
        const [, , settleY, kickY] = at[rateOf(i, "y")];
        Object.assign(particle, {
          vx: particle.ox * settleX + particle.vx * kickX,
          vy: particle.oy * settleY + particle.vy * kickY,
          ox: particle.x - next[i].x,
          oy: particle.y - next[i].y,
        });
      });
      target = next;
      curves = nextCurves;
      elapsed = 0;
    }

    // One bitmap redrawn whole. As 512 SVG elements, every frame laid out and repainted each of them.
    function paint() {
      if (!context || !art || !art.width || !color) return;
      const scale = art.width / stageWidth;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, stageWidth, stageHeight);
      context.font = `${fontSize}px ${fontFamily}`;
      context.textAlign = "center";
      // Centers a glyph as SVG's central baseline does, so nothing shifts when the canvas takes over.
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText("0");
      const center = (ascent - descent) / 2;
      context.fillStyle = color;
      particles.forEach((particle, i) => {
        context.globalAlpha = opacityOf(i);
        context.fillText(glyphOf(i), particle.x, particle.y + center);
      });
    }

    function resize() {
      const width = stage!.clientWidth;
      const height = stage!.clientHeight;
      if (!width || !height) return;
      // The stage's units fit inside the block whole, as the canvas's object-fit shows them.
      const fit = Math.min(width / stageWidth, height / stageHeight);
      const scale = Math.min(fit * (window.devicePixelRatio || 1), maxBitmap / stageWidth);
      const bitmapWidth = Math.round(stageWidth * scale);
      if (art!.width === bitmapWidth) return;
      art!.width = bitmapWidth;
      art!.height = Math.round(stageHeight * scale);
      paint();
      setDrawn(true);
    }

    // An ancestor's class or style changes for many reasons besides a new theme. Only a new color
    // repaints the glyphs.
    function themed() {
      const next = getComputedStyle(root!).color;
      if (next === color) return;
      color = next;
      paint();
    }

    function stop() {
      if (running) cancelFrame(tick);
      running = false;
    }

    function start() {
      if (running) return;
      frame.render(tick, true);
      running = true;
    }

    function snap() {
      particles.forEach((particle, i) => Object.assign(particle, target[i], { ox: 0, oy: 0, vx: 0, vy: 0 }));
      elapsed = 0;
      moving = false;
      root!.dataset.state = "idle";
      paint();
    }

    // Runs in Motion's render step, after any other Motion animations update this frame.
    function tick({ delta }: FrameData) {
      // The glyphs move on the first frame after a click. Motion reports its default delta when
      // its loop wakes, and a long frame advances at most 32ms, so neither a main-thread stall nor
      // a suspended tab causes a visible leap.
      elapsed += Math.min(delta, 32);
      const at = sample();
      let unsettled = false;
      particles.forEach((particle, i) => {
        const [settleX, kickX, speedX, speedKickX] = at[rateOf(i, "x")];
        const [settleY, kickY, speedY, speedKickY] = at[rateOf(i, "y")];
        particle.x = target[i].x + particle.ox * settleX + particle.vx * kickX;
        particle.y = target[i].y + particle.oy * settleY + particle.vy * kickY;
        if (
          !unsettled &&
          (Math.abs(particle.x - target[i].x) > 0.025 ||
            Math.abs(particle.y - target[i].y) > 0.025 ||
            Math.abs(particle.ox * speedX + particle.vx * speedKickX) > 0.1 ||
            Math.abs(particle.oy * speedY + particle.vy * speedKickY) > 0.1)
        ) {
          unsettled = true;
        }
      });
      if (!unsettled) {
        stop();
        snap();
        return;
      }
      paint();
    }

    // Under reduced motion a new shape cross-fades in place: the glyphs fade out, swap to the
    // new shape unseen, and fade back in, instead of travelling or cutting in a single frame.
    let fade: ReturnType<typeof animate> | null = null;
    let swapping = false;
    let disposed = false;
    function crossFade() {
      // A shape picked during the fade-out is swapped in at its midpoint.
      if (swapping) return;
      swapping = true;
      fade?.stop();
      fade = animate(
        art!,
        { opacity: 0 },
        {
          duration: 0.1,
          ease: "linear",
          onComplete() {
            swapping = false;
            if (disposed) return;
            // If reduced motion was turned off meanwhile, the spring morph carries on instead.
            if (media.matches) snap();
            fade = animate(art!, { opacity: 1 }, { duration: 0.1, ease: "easeOut" });
          },
        },
      );
    }

    // Press feedback starts on pointer-down, ahead of the click that starts the morph.
    let held = false;
    let pressed: "scale" | "opacity" | null = null;
    let give: ReturnType<typeof animate> | null = null;
    let dim: ReturnType<typeof animate> | null = null;
    function press(down: boolean) {
      if (down === Boolean(pressed)) return;
      // A release undoes what its press did, even if the motion preference changed in between.
      const feedback = pressed ?? (media.matches ? "opacity" : "scale");
      pressed = down ? feedback : null;
      // Each animation starts from the value on screen, and the spring keeps its velocity.
      if (feedback === "scale") give = animate(stage!, { scale: down ? 0.97 : 1 }, GIVE);
      else dim = animate(stage!, { opacity: down ? 0.7 : 1 }, DIM);
    }
    function hold(down: boolean) {
      held = down;
      press(down);
    }
    const lift = () => hold(false);

    function sync() {
      root!.dataset.motion = media.matches ? "reduced" : enabled ? "enabled" : "static";
      if (media.matches && enabled && moving) {
        stop();
        crossFade();
      } else if (media.matches || !enabled) {
        // Static previews and an unchanged shape need no fade.
        stop();
        snap();
      } else if (!visible || document.hidden) {
        stop();
      } else if (moving) {
        start();
      }
    }

    engineRef.current = {
      configure(next, milliseconds, isInteractive) {
        const time = Number.isFinite(milliseconds) ? Math.min(4000, Math.max(400, milliseconds)) : 1200;
        enabled = isInteractive;
        // The button is gone, so nothing else would release a press that was under way.
        if (!enabled) hold(false);
        // Retargeting changes only the destination or the springs; position and velocity
        // survive repeated clicks and duration changes mid-flight.
        if (time !== settlingTime) {
          settlingTime = time;
          retarget(target, springsFor(time));
        }
        if (target !== shapes[next]) {
          retarget(shapes[next], curves);
          moving = true;
          root.dataset.state = "morphing";
        }
        sync();
      },
      press,
      hold,
      // Sliding off a held stage cancels the press, and sliding back resumes it.
      hover(over) {
        if (held) press(over);
      },
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root);
    const resizeObserver = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(themed);
    for (let ancestor: HTMLElement | null = root; ancestor; ancestor = ancestor.parentElement) {
      themeObserver.observe(ancestor, { attributes: true, attributeFilter: ["class", "style"] });
    }
    themed();
    resize();
    resizeObserver.observe(stage);
    // Moving to a screen with another pixel density changes the bitmap but not the layout.
    window.addEventListener("resize", resize);
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    // A pointer that slid off the stage comes up somewhere else.
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    return () => {
      stop();
      disposed = true;
      fade?.stop();
      give?.stop();
      dim?.stop();
      art.style.opacity = "";
      stage.style.opacity = "";
      stage.style.transform = "";
      observer.disconnect();
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      engineRef.current = null;
    };
  }, [initialPoints]);

  useEffect(() => {
    selectionRef.current = current;
    engineRef.current?.configure(current, duration, interactive);
  }, [current, duration, interactive]);

  function cycle(direction = 1) {
    const next = order[(order.indexOf(selectionRef.current) + direction + order.length) % order.length];
    if (shape === undefined) {
      selectionRef.current = next;
      setInternalShape(next);
    }
    onShapeChange?.(next);
  }

  return (
    <div
      ref={rootRef}
      data-slot="ascii-morph"
      data-shape={current}
      data-state="idle"
      role={interactive ? undefined : "img"}
      aria-label={interactive ? undefined : `ASCII ${names[current]}`}
      className={clsx("text-foreground relative isolate w-full", className)}
      style={style}
    >
      <div
        ref={stageRef}
        data-slot="ascii-morph-art"
        aria-hidden="true"
        className="pointer-events-none relative size-full select-none"
        style={{ aspectRatio: `${stageWidth} / ${stageHeight}` }}
      >
        <canvas
          ref={artRef}
          className={clsx("absolute inset-0 size-full object-contain", !drawn && "invisible")}
        />
        {/* The server draws the resting shape, which shows until the canvas has its first frame. */}
        {drawn ? null : (
          <svg
            viewBox={`0 0 ${stageWidth} ${stageHeight}`}
            className="absolute inset-0 size-full"
            fill="currentColor"
            fontFamily={fontFamily}
            fontSize={fontSize}
            textAnchor="middle"
            dominantBaseline="central"
          >
            <StillGlyphs points={shapes[current]} />
          </svg>
        )}
      </div>
      {interactive ? (
        <>
          <button
            type="button"
            aria-label={ariaLabel}
            aria-describedby={`${instructionsId} ${statusId}`}
            className="focus-visible:outline-ring absolute inset-0 size-full cursor-pointer touch-manipulation rounded-[inherit] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:-outline-offset-4"
            onClick={() => cycle()}
            // The stage gives way the moment it is pressed; the morph itself starts on release.
            onPointerDown={(event) => {
              if (event.pointerType !== "mouse" || event.button === 0) engineRef.current?.hold(true);
            }}
            onPointerEnter={(event) => engineRef.current?.hover(event.buttons === 1)}
            onPointerLeave={() => engineRef.current?.hover(false)}
            onBlur={() => engineRef.current?.hold(false)}
            onKeyDown={(event) => {
              if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
                event.preventDefault();
                cycle(event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1);
              } else if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                engineRef.current?.press(true);
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") engineRef.current?.press(false);
            }}
          />
          <span id={instructionsId} className="sr-only">
            Click, press Enter or Space for the next shape. Arrow keys cycle in either direction.
          </span>
          <span id={statusId} className="sr-only" role="status">
            {names[current]}
          </span>
        </>
      ) : null}
    </div>
  );
}
