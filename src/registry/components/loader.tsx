"use client";

import { motion, useReducedMotion, type Easing, type Transition } from "motion/react";
import { useSyncExternalStore, type ReactNode } from "react";

// Motion's useReducedMotion reads the media query on the first client render, which the server
// cannot know. Applying it only after hydration keeps the client's first render identical to the
// server HTML; React re-renders with the real preference right after hydrating.
const subscribeNever = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

export const loaderVariants = [
  "ring",
  "dots",
  "bars",
  "grid",
  "swap",
  "ripple",
  "tiles",
  "infinity",
  "morph",
  "stack",
  "tumble",
  "line",
] as const;
export type LoaderVariant = (typeof loaderVariants)[number];

export interface LoaderProps {
  /** Which animation to show. */
  variant?: LoaderVariant;
  /** Height of the animation in pixels. Every part scales from it. */
  size?: number;
  /** Seconds per loop, between 0.4 and 2.5. Zero holds a still frame. */
  cycle?: number;
  /** Visible text beside the animation. It replaces the hidden `aria-label` text. */
  label?: ReactNode;
  /** Visually hidden text announced when there is no visible label. */
  "aria-label"?: string;
  className?: string;
}

// Loops never run slower than 2.5 seconds, which keeps them clear of the 0.2 Hz sway that is most
// likely to cause motion discomfort, or faster than 0.4 seconds, where small shapes start to flash.
const MIN_CYCLE = 0.4;
const MAX_CYCLE = 2.5;
const SWING = [0.65, 0, 0.35, 1] as const;

const round = (value: number) => Math.round(value * 100) / 100;

function loop(duration: number, options: Transition = {}): Transition {
  return { duration, ease: "linear", repeat: Infinity, ...options };
}

// Given one easing for a list of keyframes, the browser eases the whole list as a single move.
// Every step gets its own copy here so that each one settles before the next begins.
function each<Ease extends Easing>(ease: Ease, steps: number): Ease[] {
  return Array.from({ length: steps }, () => ease);
}

// A negative delay starts a loop partway through, so staggered parts are already out of step on
// the first frame instead of starting together and drifting apart.
const stagger = (cycle: number, offset: number) => -cycle * (1 - offset);

interface GlyphProps {
  size: number;
  /** Seconds per loop. Zero leaves every part in its resting pose. */
  cycle: number;
}

// Each glyph animates only `transform` and `opacity`, so the loop keeps running on the compositor
// while the main thread is busy with the work the loader stands in for.

function Ring({ size, cycle }: GlyphProps) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      initial={{ transform: "rotate(0deg)" }}
      // The arc never stops, but it leans into each turn instead of spinning at one speed.
      animate={cycle ? { transform: ["rotate(0deg)", "rotate(360deg)"] } : undefined}
      transition={loop(cycle, { ease: [0.45, 0.2, 0.55, 0.8] })}
    >
      <circle cx={12} cy={12} r={9.5} opacity={0.15} />
      <path d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5" />
    </motion.svg>
  );
}

function Dots({ size, cycle }: GlyphProps) {
  const dot = round(size * 0.24);
  const lift = round(size * 0.2);
  return (
    <span className="flex items-center justify-between" style={{ width: size, height: size }}>
      {[0, 1, 2].map((index) => (
        <motion.span
          key={index}
          className="rounded-full bg-current"
          style={{ width: dot, height: dot }}
          initial={{ transform: "translateY(0px)", opacity: 1 }}
          animate={
            cycle
              ? {
                  transform: [
                    `translateY(${lift / 2}px)`,
                    `translateY(${-lift}px)`,
                    `translateY(${lift / 2}px)`,
                    `translateY(${lift / 2}px)`,
                  ],
                  opacity: [0.3, 1, 0.3, 0.3],
                }
              : undefined
          }
          transition={loop(cycle, {
            times: [0, 0.3, 0.6, 1],
            ease: each("easeInOut", 3),
            delay: stagger(cycle, index * 0.14),
          })}
        />
      ))}
    </span>
  );
}

const BAR_REST = [0.55, 1, 0.75, 0.4];

function Bars({ size, cycle }: GlyphProps) {
  const width = round(size * 0.16);
  return (
    <span className="flex items-center justify-between" style={{ width: size, height: size }}>
      {BAR_REST.map((rest, index) => (
        <motion.span
          key={index}
          className="h-full rounded-full bg-current"
          style={{ width }}
          initial={{ transform: `scaleY(${rest})` }}
          animate={cycle ? { transform: ["scaleY(0.3)", "scaleY(1)", "scaleY(0.3)"] } : undefined}
          transition={loop(cycle, { ease: each("easeInOut", 2), delay: stagger(cycle, index * 0.16) })}
        />
      ))}
    </span>
  );
}

function Grid({ size, cycle }: GlyphProps) {
  return (
    <span className="grid grid-cols-3" style={{ width: size, height: size, gap: round(size * 0.14) }}>
      {Array.from({ length: 9 }, (_, index) => (
        <motion.span
          key={index}
          className="bg-current"
          style={{ borderRadius: round(size * 0.06) }}
          initial={{ transform: "scale(1)", opacity: 1 }}
          animate={
            cycle
              ? {
                  transform: ["scale(0.6)", "scale(1)", "scale(0.6)", "scale(0.6)"],
                  opacity: [0.2, 1, 0.2, 0.2],
                }
              : undefined
          }
          // The wave crosses the grid from its top-left corner to its bottom-right one.
          transition={loop(cycle, {
            times: [0, 0.3, 0.6, 1],
            ease: each("easeInOut", 3),
            delay: stagger(cycle, ((index % 3) + Math.floor(index / 3)) * 0.1),
          })}
        />
      ))}
    </span>
  );
}

function Swap({ size, cycle }: GlyphProps) {
  const dot = round(size * 0.36);
  return (
    <motion.span
      className="flex items-center justify-between"
      style={{ width: size, height: size }}
      initial={{ transform: "rotate(0deg)" }}
      // Two dots trade places on each half turn and settle before they go again.
      animate={cycle ? { transform: ["rotate(0deg)", "rotate(180deg)", "rotate(360deg)"] } : undefined}
      transition={loop(cycle, { ease: each(SWING, 2) })}
    >
      {[0, 1].map((index) => (
        <motion.span
          key={index}
          className="rounded-full bg-current"
          style={{ width: dot, height: dot }}
          initial={{ transform: "scale(1)" }}
          animate={
            cycle
              ? {
                  transform: index
                    ? ["scale(1)", "scale(1.2)", "scale(1)", "scale(0.55)", "scale(1)"]
                    : ["scale(1)", "scale(0.55)", "scale(1)", "scale(1.2)", "scale(1)"],
                }
              : undefined
          }
          transition={loop(cycle, { ease: each("easeInOut", 4) })}
        />
      ))}
    </motion.span>
  );
}

function Ripple({ size, cycle }: GlyphProps) {
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      {[0, 1].map((index) => (
        <motion.span
          key={index}
          className="absolute inset-0 rounded-full border-current"
          style={{ borderWidth: round(size * 0.1) }}
          initial={index ? { transform: "scale(0.45)", opacity: 1 } : { transform: "scale(1)", opacity: 0.3 }}
          animate={cycle ? { transform: ["scale(0.1)", "scale(1)"], opacity: [1, 0] } : undefined}
          transition={loop(cycle, { ease: "easeOut", delay: stagger(cycle, index * 0.5) })}
        />
      ))}
    </span>
  );
}

// Three tiles share a two-by-two board. The tile behind the gap slides into it, so the gap walks
// around the board once per cycle while each tile takes three cycles to come back to its corner.
function tileLoop(index: number, far: number) {
  const corners = [
    [0, 0],
    [far, 0],
    [far, far],
    [0, far],
  ];
  const at = (corner: number) => {
    const [x, y] = corners[corner % 4];
    return `translate(${x}px, ${y}px)`;
  };
  const start = 2 - index;
  const transform = [at(start)];
  const steps = [0];
  for (let move = 0; move < 4; move++) {
    const begins = index + move * 3;
    if (begins > 0) {
      transform.push(at(start + move));
      steps.push(begins);
    }
    transform.push(at(start + move + 1));
    steps.push(begins + 1);
  }
  if (steps[steps.length - 1] < 12) {
    transform.push(at(start));
    steps.push(12);
  }
  return { transform, times: steps.map((step) => step / 12) };
}

function Tiles({ size, cycle }: GlyphProps) {
  const tile = round(size * 0.44);
  const far = round(size - tile);
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      {[0, 1, 2].map((index) => {
        const { transform, times } = tileLoop(index, far);
        return (
          <motion.span
            key={index}
            className="absolute top-0 left-0 bg-current"
            style={{ width: tile, height: tile, borderRadius: round(size * 0.1) }}
            initial={{ transform: transform[0] }}
            animate={cycle ? { transform } : undefined}
            transition={loop(cycle * 3, { times, ease: each(SWING, times.length - 1) })}
          />
        );
      })}
    </span>
  );
}

// One continuous figure eight, so a dash can travel it without lifting.
const INFINITY_PATH =
  "M12 12c2-2.67 4-4 6-4a4 4 0 0 1 0 8c-2 0-4-1.33-6-4c-2-2.67-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.33 6-4Z";
const INFINITY_STROKE = 2.5;
const INFINITY_STEPS = 40;
/** The dash is a chain of overlapping pills, one step of the path apart. They cover 30% of it. */
const INFINITY_DASH = 13;

/**
 * Where a pill is, and how far it is turned, at equal steps along the figure eight. Moving a dash along
 * the path itself redraws it on the main thread, but placing pills on it takes only transforms.
 */
const INFINITY_POINTS = (() => {
  const curve = (points: number[][]) => (t: number) =>
    [0, 1].map((axis) => {
      const [a, b, c, d] = points.map((point) => point[axis]);
      return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
    });
  // The right half: out from the middle, around the end, and back. The left half is its mirror image.
  const pieces = [
    curve([
      [0, 0],
      [2, -2.67],
      [4, -4],
      [6, -4],
    ]),
    (t: number) => [6 + 4 * Math.sin(Math.PI * t), -4 * Math.cos(Math.PI * t)],
    curve([
      [6, 4],
      [4, 4],
      [2, 2.67],
      [0, 0],
    ]),
  ];
  const line = [[0, 0]];
  for (const side of [1, -1])
    for (const piece of pieces)
      for (let step = 1; step <= 64; step++) {
        const [x, y] = piece(step / 64);
        line.push([x * side, y]);
      }
  const travelled = [0];
  for (let index = 1; index < line.length; index++) {
    const [x, y] = line[index];
    const [fromX, fromY] = line[index - 1];
    travelled.push(travelled[index - 1] + Math.hypot(x - fromX, y - fromY));
  }
  let turn = 0;
  return Array.from({ length: INFINITY_STEPS + 1 }, (_, step) => {
    const distance = (travelled[travelled.length - 1] * step) / INFINITY_STEPS;
    const next = Math.min(
      line.length - 1,
      Math.max(
        1,
        travelled.findIndex((length) => length >= distance),
      ),
    );
    const [x, y] = line[next];
    const [fromX, fromY] = line[next - 1];
    const along = (distance - travelled[next - 1]) / (travelled[next] - travelled[next - 1]);
    const facing = (Math.atan2(y - fromY, x - fromX) * 180) / Math.PI;
    // Kept within half a turn of the step before, so a pill never spins the long way round.
    turn = step ? facing + 360 * Math.round((turn - facing) / 360) : facing;
    return { x: fromX + (x - fromX) * along, y: fromY + (y - fromY) * along, turn };
  });
})();

function InfinityLoop({ size, cycle }: GlyphProps) {
  const unit = size / 24;
  const width = round(INFINITY_STROKE * 1.4 * unit);
  const height = round(INFINITY_STROKE * unit);
  const path = INFINITY_POINTS.map(
    ({ x, y, turn }) => `translate(${round(x * unit)}px, ${round(y * unit)}px) rotate(${round(turn)}deg)`,
  );
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={INFINITY_STROKE}
        className="absolute inset-0"
      >
        <path d={INFINITY_PATH} opacity={0.15} />
      </svg>
      {Array.from({ length: INFINITY_DASH }, (_, index) => (
        <motion.span
          key={index}
          className="absolute rounded-full bg-current"
          style={{ width, height, left: round((size - width) / 2), top: round((size - height) / 2) }}
          initial={{ transform: path[index + 4] }}
          animate={cycle ? { transform: path } : undefined}
          transition={loop(cycle, { delay: stagger(cycle, 1 - index / INFINITY_STEPS) })}
        />
      ))}
    </span>
  );
}

/**
 * The corners of a shape around the center of a 24 by 24 box, the first one pointing up. `inner` below 1
 * pulls a second ring of corners in to make a star. `turn` rotates the shape, in degrees. `drop` moves it
 * along its own downward direction, for a shape like the triangle that otherwise looks too high.
 */
function polygon(corners: number, radius: number, turn: number, inner = 1, drop = 0) {
  const count = inner < 1 ? corners * 2 : corners;
  const turned = (turn * Math.PI) / 180;
  return Array.from({ length: count }, (_, index) => {
    const reach = index % 2 && inner < 1 ? radius * inner : radius;
    const angle = (index / count) * Math.PI * 2 + turned;
    const x = 12 + reach * Math.sin(angle) - drop * Math.sin(turned);
    const y = 12 - reach * Math.cos(angle) + drop * Math.cos(turned);
    return `${round(x)},${round(y)}`;
  }).join(" ");
}

// The glyph turns a quarter with each change of shape, so each shape is drawn turned back far enough to
// land upright. Without a loop the square stands alone, turned to lie flat.
const MORPH_SHAPES = [null, polygon(3, 10.4, -90, 1, 1.3), polygon(4, 10, -135), polygon(5, 10.6, -198, 0.5)];
const MORPH_STILL = 2;
const MORPH_TURNS = [0, 90, 180, 270, 360].map((degrees) => `rotate(${degrees}deg)`);
/** Small enough for any shape to be out of sight behind any other. */
const MORPH_TUCKED = 0.45;

/**
 * When one shape is out, over the four changes of a loop. The next shape grows out from behind the last
 * one while that shrinks away behind it, so together they read as a single outline changing. A shape that
 * is tucked away is also faded out, so it never shows through a translucent text color.
 */
function morphLoop(shape: number) {
  const out = (stop: number) => stop % 4 === shape;
  const transform = [0, 1, 2, 3, 4].map((stop) => `scale(${out(stop) ? 1 : MORPH_TUCKED})`);
  const opacity = [out(0) ? 1 : 0];
  const times = [0];
  for (let change = 0; change < 4; change++) {
    // The curve barely moves at either end of a change, so that is where the fades are hidden.
    opacity.push(out(change) || out(change + 1) ? 1 : 0, out(change) || out(change + 1) ? 1 : 0);
    opacity.push(out(change + 1) ? 1 : 0);
    times.push((change + 0.12) / 4, (change + 0.88) / 4, (change + 1) / 4);
  }
  return { transform, opacity, times };
}

function Morph({ size, cycle }: GlyphProps) {
  return (
    <motion.span
      className="relative block"
      style={{ width: size, height: size }}
      initial={{ transform: MORPH_TURNS[0] }}
      animate={cycle ? { transform: MORPH_TURNS } : undefined}
      transition={loop(cycle * 2, { ease: each(SWING, 4) })}
    >
      {MORPH_SHAPES.map((points, index) => {
        const { transform, opacity, times } = morphLoop(index);
        const still = index === MORPH_STILL;
        return (
          <motion.svg
            key={index}
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={2.4}
            strokeLinejoin="round"
            className="absolute inset-0"
            initial={{ transform: `scale(${still ? 1 : MORPH_TUCKED})`, opacity: still ? 1 : 0 }}
            animate={cycle ? { transform, opacity } : undefined}
            transition={{
              transform: loop(cycle * 2, { ease: each(SWING, 4) }),
              opacity: loop(cycle * 2, { times }),
            }}
          >
            {points ? <polygon points={points} /> : <circle cx={12} cy={12} r={8.4} />}
          </motion.svg>
        );
      })}
    </motion.span>
  );
}

const STACK_WIDTHS = ["100%", "60%", "80%"];
// The share of each cycle the lines spend moving; they rest for the remainder.
const STACK_MOVE = 0.55 / 3;

// Three lines of a list climb one row per cycle. The top line leaves upward as it fades and comes
// back in from below, so each line takes three cycles to return to the row it started on.
function Stack({ size, cycle }: GlyphProps) {
  const pitch = round(size * 0.3);
  const rows = [round(size * 0.1), round(size * 0.4), round(size * 0.7)];
  const at = (y: number) => `translateY(${round(y)}px)`;
  const transform = [
    at(rows[2]),
    at(rows[1]),
    at(rows[1]),
    at(rows[0]),
    at(rows[0]),
    at(rows[0] - pitch * 0.6),
    at(rows[2] + pitch * 0.6),
    at(rows[2]),
    at(rows[2]),
  ];
  const opacity = [1, 1, 1, 1, 1, 0, 0, 1, 1];
  const third = 1 / 3;
  const times = [
    0,
    STACK_MOVE,
    third,
    third + STACK_MOVE,
    third * 2,
    third * 2 + STACK_MOVE * 0.45,
    third * 2 + STACK_MOVE * 0.55,
    third * 2 + STACK_MOVE,
    1,
  ];
  const ease = [SWING, "linear", SWING, "linear", "easeIn", "linear", "easeOut", "linear"] as const;

  return (
    <span className="relative block" style={{ width: size, height: size }}>
      {STACK_WIDTHS.map((width, index) => (
        <motion.span
          key={index}
          className="absolute top-0 left-0 rounded-full bg-current"
          style={{ width, height: round(size * 0.2) }}
          initial={{ transform: at(rows[2 - index]), opacity: 1 }}
          animate={cycle ? { transform, opacity } : undefined}
          transition={loop(cycle * 3, { times, ease: [...ease], delay: -cycle * index })}
        />
      ))}
    </span>
  );
}

function Tumble({ size, cycle }: GlyphProps) {
  const side = round(size * 0.6);
  // A square turning on its center needs this much lift to keep its corner on the ground; a
  // little more makes the quarter turn read as a hop.
  const hop = round(size * 0.2);
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      <motion.span
        className="absolute bottom-0 bg-current"
        style={{ width: side, height: side, left: round((size - side) / 2), borderRadius: round(size * 0.1) }}
        initial={{ transform: "translateY(0px) rotate(0deg)" }}
        animate={
          cycle
            ? {
                transform: [
                  "translateY(0px) rotate(0deg)",
                  `translateY(${-hop}px) rotate(45deg)`,
                  "translateY(0px) rotate(90deg)",
                  "translateY(0px) rotate(90deg)",
                ],
              }
            : undefined
        }
        transition={loop(cycle, { times: [0, 0.3, 0.6, 1], ease: ["easeOut", "easeIn", "linear"] })}
      />
    </span>
  );
}

function Line({ size, cycle }: GlyphProps) {
  return (
    <span
      className="relative block min-w-12 overflow-hidden rounded-full"
      style={{ height: Math.max(2, Math.round(size / 6)) }}
    >
      <span className="absolute inset-0 bg-current opacity-15" />
      <motion.span
        className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-current"
        initial={{ transform: "translateX(75%) scaleX(1)" }}
        // The pill stretches as it picks up speed and gathers itself again before it leaves.
        animate={
          cycle
            ? {
                transform: [
                  "translateX(-100%) scaleX(0.6)",
                  "translateX(75%) scaleX(1.5)",
                  "translateX(250%) scaleX(0.6)",
                ],
              }
            : undefined
        }
        transition={loop(cycle, { ease: ["easeIn", "easeOut"] })}
      />
    </span>
  );
}

const glyphs: Record<LoaderVariant, (props: GlyphProps) => ReactNode> = {
  ring: Ring,
  dots: Dots,
  bars: Bars,
  grid: Grid,
  swap: Swap,
  ripple: Ripple,
  tiles: Tiles,
  infinity: InfinityLoop,
  morph: Morph,
  stack: Stack,
  tumble: Tumble,
  line: Line,
};

export function Loader({
  variant = "ring",
  size = 24,
  cycle = 1.2,
  label,
  "aria-label": ariaLabel = "Loading",
  className,
}: LoaderProps) {
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = hydrated && prefersReducedMotion === true;
  const pixels = Number.isFinite(size) && size > 0 ? size : 24;
  const seconds = !Number.isFinite(cycle)
    ? 1.2
    : cycle <= 0
      ? 0
      : Math.min(Math.max(cycle, MIN_CYCLE), MAX_CYCLE);
  // Reduced motion keeps the shape still and breathes its opacity instead, so the loader still
  // reads as working without anything travelling across the screen.
  const motionMode = seconds === 0 ? "none" : reducedMotion ? "reduced" : "full";
  const Glyph = glyphs[variant] ?? Ring;
  const line = variant === "line";

  return (
    <span
      role="status"
      data-slot="loader"
      data-variant={variant}
      data-motion={motionMode}
      className={`${line ? "flex flex-col gap-2" : "inline-flex items-center gap-2"} ${className ?? ""}`}
    >
      <motion.span
        // A new key restarts every part together when the loop it runs on changes.
        key={`${variant}-${motionMode}-${seconds}-${pixels}`}
        aria-hidden="true"
        data-slot="loader-glyph"
        className={line ? "order-last block" : "inline-flex shrink-0"}
        animate={motionMode === "reduced" ? { opacity: [1, 0.4, 1] } : undefined}
        transition={loop(Math.min(Math.max(seconds * 1.5, 1.2), MAX_CYCLE), { ease: each("easeInOut", 2) })}
      >
        <Glyph size={pixels} cycle={motionMode === "full" ? seconds : 0} />
      </motion.span>
      {label ? (
        <span data-slot="loader-label" className="text-sm leading-none font-medium">
          {label}
        </span>
      ) : (
        <span className="sr-only">{ariaLabel}</span>
      )}
    </span>
  );
}
