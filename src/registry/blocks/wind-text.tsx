"use client";

import { clsx } from "clsx";
import { cancelFrame, frame, type FrameData } from "motion";
import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";

export interface WindTextProps extends Omit<
  ComponentPropsWithoutRef<"span">,
  "children" | "dangerouslySetInnerHTML"
> {
  text: string;
  /** How hard it blows, from 0 to 1. At 0 the air is still and the threads hang. */
  wind?: number;
  /** Where the wind blows to, in degrees clockwise. 0 is right, 90 is down. */
  direction?: number;
  /** Length of a thread, in multiples of the text size. */
  length?: number;
  /** Distance between threads, in multiples of the text size. */
  spacing?: number;
  /** Lets a pointer stir the threads and a press blow them outward. */
  interactive?: boolean;
}

interface Line {
  text: string;
  left: number;
  right: number;
  top: number;
  height: number;
}

/** A press, spreading outward as a ring of moving air. */
interface Puff {
  x: number;
  y: number;
  age: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback);

/** More threads than this and they are set further apart, so a long text stays cheap to draw. */
const MAX_THREADS = 8000;
/** Pixels sampled across each cell of the lattice, to tell how much of it the letter covers. */
const SAMPLES = 4;
/** Cells covered less than this are left out, which keeps counters and corners open. */
const COVERAGE = 0.35;
/** Smallest gap between threads in CSS pixels. */
const MIN_GAP = 2.5;
/** Widest gap that still spells a letter, in text sizes. Text that needs more stays solid type. */
const MAX_GAP = 0.085;

/** Pull of the wind at full strength, where 1 is the weight of a thread. */
const PULL = 2.6;
/** Seconds the air takes to follow a new `wind` or `direction`. */
const TURN = 0.35;
/** How fast gusts cross the text at full strength, in text sizes per second. */
const DRIFT = 4.5;

// Each thread is two pendulums end to end. The half by the root answers the air first and the tip
// follows it, so a gust runs down the thread like a whip. Both are underdamped: a thread that is
// let go swings past rest and back.
const ROOT = { frequency: 17, damping: 0.5 };
const TIP = { frequency: 11, damping: 0.3 };
/** Longest physics step in seconds, short enough that the swing is the same at any refresh rate. */
const STEP = 1 / 120;

/** Smooth, endless and never quite repeating, from -1 to 1. */
function gust(x: number, y: number) {
  return (
    (Math.sin(x * 2.3 + y * 0.7) +
      Math.sin(x * 1.1 - y * 1.9 + 1.7) * 0.8 +
      Math.sin(x * 3.7 + y * 2.9 + 4.2) * 0.45) /
    2.25
  );
}

/** The lines the browser broke the text into, measured from the page so the canvas matches it. */
function readLines(node: Text, bounds: DOMRect, scale: number): Line[] {
  const range = document.createRange();
  const lines: (Line & { start: number; end: number })[] = [];
  let index = 0;
  for (const character of node.data) {
    range.setStart(node, index);
    range.setEnd(node, index + character.length);
    index += character.length;
    const box = range.getBoundingClientRect();
    if (!box.width || !box.height) {
      // A combining mark or a joiner has no box of its own, and belongs to the line it is on.
      if (lines.length) lines[lines.length - 1].end = index;
      continue;
    }
    const left = (box.left - bounds.left) / scale;
    const right = (box.right - bounds.left) / scale;
    const top = (box.top - bounds.top) / scale;
    const height = box.height / scale;
    const line = lines.at(-1);
    if (line && Math.abs(line.top - top) < height / 2) {
      line.left = Math.min(line.left, left);
      line.right = Math.max(line.right, right);
      line.end = index;
    } else {
      lines.push({ text: "", left, right, top, height, start: index - character.length, end: index });
    }
  }
  return lines.map((line) => ({ ...line, text: node.data.slice(line.start, line.end).trim() }));
}

export function WindText({
  text,
  wind = 0.5,
  direction = 0,
  length = 0.24,
  spacing = 0.05,
  interactive = true,
  className,
  style,
  ...props
}: WindTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const aimRef = useRef<(() => void) | null>(null);
  // Until the threads are drawn, and wherever they can't be, the text is set as ordinary type.
  const [threaded, setThreaded] = useState(false);

  const strength = clamp(finite(wind, 0.5), 0, 1);
  const angle = (finite(direction, 0) * Math.PI) / 180;
  const reach = clamp(finite(length, 0.24), 0.05, 1);
  const pitch = clamp(finite(spacing, 0.05), 0.02, 0.2);

  // The air outlives a change of text, so new words come up in the wind that was already blowing.
  const air = useRef({ x: 0, y: 0, driftX: 0, driftY: 0, targetX: 0, targetY: 0, started: false });

  useEffect(() => {
    const current = air.current;
    current.targetX = Math.cos(angle) * strength;
    current.targetY = Math.sin(angle) * strength;
    if (!current.started) {
      current.x = current.targetX;
      current.y = current.targetY;
      current.started = true;
    }
    aimRef.current?.();
  }, [angle, strength]);

  useEffect(() => {
    const root = rootRef.current;
    const label = textRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!root || !label || !canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Readers who ask for more contrast, or pick their own colours, get the solid letters.
    const plain = window.matchMedia("(prefers-contrast: more), (forced-colors: active)");
    const current = air.current;

    let size = 0;
    let width = 0;
    let height = 0;
    let ink = "";
    let font = "";
    let running = false;
    let visible = true;

    // One entry per thread. Offsets and speeds are measured from its root, in CSS pixels.
    let count = 0;
    let rootX = new Float32Array(0);
    let rootY = new Float32Array(0);
    let radius = new Float32Array(0);
    /** A few percent of difference between neighbours, so they drift out of step. */
    let pace = new Float32Array(0);
    let midX = new Float32Array(0);
    let midY = new Float32Array(0);
    let tipX = new Float32Array(0);
    let tipY = new Float32Array(0);
    let midVX = new Float32Array(0);
    let midVY = new Float32Array(0);
    let tipVX = new Float32Array(0);
    let tipVY = new Float32Array(0);
    /** Half a thread, pointed the way the air pushes it. */
    let pushX = new Float32Array(0);
    let pushY = new Float32Array(0);

    const pointer = { x: 0, y: 0, time: 0, inside: false, windX: 0, windY: 0 };
    let puffs: Puff[] = [];

    /** Works out which way the air pushes every thread at this moment. */
    function blow() {
      const half = (reach * size) / 2;
      const stirred = Math.hypot(pointer.windX, pointer.windY) > 0.01;
      const stir = 1 / (2 * (0.75 * size) ** 2);
      const ring = 1 / (2 * (0.4 * size) ** 2);
      for (let i = 0; i < count; i++) {
        const x = rootX[i];
        const y = rootY[i];
        const u = x / size - current.driftX;
        const v = y / size - current.driftY;
        const swell = PULL * (1 + 0.75 * gust(u, v));
        const sway = PULL * 0.3 * gust(v + 7, u - 3);
        let forceX = current.x * swell - current.y * sway;
        // Every thread has weight, so without wind it hangs.
        let forceY = current.y * swell + current.x * sway + 1;
        if (stirred) {
          const near = Math.exp(-((x - pointer.x) ** 2 + (y - pointer.y) ** 2) * stir);
          forceX += pointer.windX * near;
          forceY += pointer.windY * near;
        }
        for (const puff of puffs) {
          const awayX = x - puff.x;
          const awayY = y - puff.y;
          const distance = Math.hypot(awayX, awayY) || 1;
          const front = distance - puff.age * 6 * size;
          const blast = 6 * Math.exp(-puff.age / 0.3 - front * front * ring);
          forceX += (awayX / distance) * blast;
          forceY += (awayY / distance) * blast;
        }
        // Air that cancels a thread's weight leaves it slack instead of snapping it upright.
        const force = Math.sqrt(forceX * forceX + forceY * forceY + 0.06);
        pushX[i] = (forceX / force) * half;
        pushY[i] = (forceY / force) * half;
      }
    }

    /** Puts every thread where the air would hold it. */
    function settle() {
      blow();
      for (let i = 0; i < count; i++) {
        midX[i] = pushX[i];
        midY[i] = pushY[i];
        tipX[i] = pushX[i] * 2;
        tipY[i] = pushY[i] * 2;
      }
      [midVX, midVY, tipVX, tipVY].forEach((speeds) => speeds.fill(0));
    }

    /** Swings every thread on by `seconds`, and reports the fastest tip. */
    function swing(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / STEP));
      const step = seconds / steps;
      let fastest = 0;
      for (let i = 0; i < count; i++) {
        const root = ROOT.frequency * pace[i];
        const tip = TIP.frequency * pace[i];
        const rootPull = root * root;
        const rootDrag = 2 * ROOT.damping * root;
        const tipPull = tip * tip;
        const tipDrag = 2 * TIP.damping * tip;
        for (let n = 0; n < steps; n++) {
          midVX[i] += ((pushX[i] - midX[i]) * rootPull - midVX[i] * rootDrag) * step;
          midVY[i] += ((pushY[i] - midY[i]) * rootPull - midVY[i] * rootDrag) * step;
          midX[i] += midVX[i] * step;
          midY[i] += midVY[i] * step;
          tipVX[i] += ((midX[i] + pushX[i] - tipX[i]) * tipPull - tipVX[i] * tipDrag) * step;
          tipVY[i] += ((midY[i] + pushY[i] - tipY[i]) * tipPull - tipVY[i] * tipDrag) * step;
          tipX[i] += tipVX[i] * step;
          tipY[i] += tipVY[i] * step;
        }
        fastest = Math.max(
          fastest,
          Math.abs(tipVX[i]),
          Math.abs(tipVY[i]),
          Math.abs(pushX[i] * 2 - tipX[i]),
          Math.abs(pushY[i] * 2 - tipY[i]),
        );
      }
      return fastest;
    }

    /** Draws every thread as one shape: round at the root, tapering to nothing at the tip. */
    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.fillStyle = ink;
      context.beginPath();
      const longest = reach * size;
      for (let i = 0; i < count; i++) {
        const x = rootX[i];
        const y = rootY[i];
        const wide = radius[i];
        // A thread can't stretch, however hard it is thrown.
        const stretch = Math.min(1, longest / (Math.hypot(tipX[i], tipY[i]) || 1));
        const endX = x + tipX[i] * stretch;
        const endY = y + tipY[i] * stretch;
        const bendX = x + midX[i];
        const bendY = y + midY[i];
        const heading = Math.atan2(midY[i], midX[i]);
        const sideX = -Math.sin(heading) * wide;
        const sideY = Math.cos(heading) * wide;
        context.moveTo(x + sideX, y + sideY);
        context.quadraticCurveTo(bendX + sideX * 0.5, bendY + sideY * 0.5, endX, endY);
        context.quadraticCurveTo(bendX - sideX * 0.5, bendY - sideY * 0.5, x - sideX, y - sideY);
        context.arc(x, y, wide, heading - Math.PI / 2, heading + Math.PI / 2, true);
      }
      context.fill();
    }

    const canRun = () => visible && !plain.matches && !reducedMotion.matches && count > 0;

    function tick({ delta }: FrameData) {
      running = false;
      if (!canRun()) return;
      const seconds = delta / 1000;

      // The air turns through still, the way wind does: it drops, then picks up the other way.
      const turn = 1 - Math.exp((-seconds * 3) / TURN);
      current.x += (current.targetX - current.x) * turn;
      current.y += (current.targetY - current.y) * turn;
      current.driftX += current.x * DRIFT * seconds;
      current.driftY += current.y * DRIFT * seconds;
      const calm = Math.exp(-seconds / 0.14);
      pointer.windX *= calm;
      pointer.windY *= calm;
      for (const puff of puffs) puff.age += seconds;
      puffs = puffs.filter(({ age }) => age < 1.5);

      blow();
      const fastest = swing(seconds);
      draw();

      // In still air the threads come to rest, and then nothing asks for another frame.
      const still =
        Math.hypot(current.x, current.y) < 0.002 &&
        Math.hypot(current.targetX, current.targetY) === 0 &&
        Math.hypot(pointer.windX, pointer.windY) < 0.01 &&
        puffs.length === 0;
      if (!still || fastest > 0.05) request();
    }

    function request() {
      if (running || !canRun()) return;
      running = true;
      frame.render(tick);
    }

    function stop() {
      cancelFrame(tick);
      running = false;
    }

    /** Draws the threads bent by the wind but not moving. */
    function hold() {
      stop();
      current.x = current.targetX;
      current.y = current.targetY;
      puffs = [];
      pointer.windX = pointer.windY = 0;
      settle();
      draw();
    }

    function aim() {
      if (reducedMotion.matches) hold();
      else request();
    }

    /** Finds where the letters are and roots a thread in every cell they cover. */
    function sample(unfurl: boolean) {
      const node = label!.firstChild;
      const bounds = root!.getBoundingClientRect();
      const computed = getComputedStyle(root!);
      size = parseFloat(computed.fontSize) || 16;
      ink = computed.color;
      font = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
      width = root!.offsetWidth;
      height = root!.offsetHeight;
      count = 0;
      const giveUp = () => {
        stop();
        setThreaded(false);
      };
      const scratch = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!(node instanceof Text) || !width || !height || !scratch || plain.matches) {
        giveUp();
        return;
      }

      const ratio = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(width, height));
      canvas!.width = Math.round(width * ratio);
      canvas!.height = Math.round(height * ratio);
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);

      const lines = readLines(node, bounds, bounds.width / width || 1);
      const rtl = computed.direction === "rtl";
      let roots: number[] = [];
      let gap = Math.max(MIN_GAP, pitch * size);
      const widest = Math.max(MAX_GAP, pitch) * size;
      for (;;) {
        if (gap > widest) {
          giveUp();
          return;
        }
        roots = [];
        for (const line of lines) {
          if (!line.text) continue;
          // Swashes and italics lean out of their box, so each side gets a little room.
          const margin = Math.ceil((size * 0.15) / gap);
          const columns = Math.ceil((line.right - line.left) / gap) + margin * 2;
          const rows = Math.ceil(line.height / gap) + 2;
          scratch.canvas.width = columns * SAMPLES;
          scratch.canvas.height = rows * SAMPLES;
          const zoom = SAMPLES / gap;
          scratch.setTransform(zoom, 0, 0, zoom, 0, 0);
          scratch.font = font;
          scratch.direction = rtl ? "rtl" : "ltr";
          scratch.textAlign = "left";
          if (computed.letterSpacing !== "normal") scratch.letterSpacing = computed.letterSpacing;
          const upper = computed.textTransform === "uppercase";
          const lower = computed.textTransform === "lowercase";
          const words = upper ? line.text.toUpperCase() : lower ? line.text.toLowerCase() : line.text;
          const metrics = scratch.measureText(words);
          const ascent = metrics.fontBoundingBoxAscent;
          const descent = metrics.fontBoundingBoxDescent;
          const baseline = (line.height - ascent - descent) / 2 + ascent;
          // The lattice starts from the baseline, so letters stand on a full row of threads.
          const lead = gap - (baseline % gap);
          scratch.fillText(words, margin * gap, baseline + lead);
          const { data } = scratch.getImageData(0, 0, columns * SAMPLES, rows * SAMPLES);
          for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
              let sum = 0;
              for (let y = 0; y < SAMPLES; y++) {
                for (let x = 0; x < SAMPLES; x++) {
                  sum += data[((row * SAMPLES + y) * columns * SAMPLES + column * SAMPLES + x) * 4 + 3];
                }
              }
              const covered = sum / (255 * SAMPLES * SAMPLES);
              if (covered < COVERAGE) continue;
              roots.push(
                line.left + (column - margin + 0.5) * gap,
                line.top - lead + (row + 0.5) * gap,
                // Thinner where the letter only clips the cell, so curves stay round.
                gap * 0.21 * Math.sqrt(covered),
              );
            }
          }
        }
        if (roots.length / 3 <= MAX_THREADS) break;
        gap *= Math.max(1.1, Math.sqrt(roots.length / 3 / MAX_THREADS));
      }

      count = roots.length / 3;
      const values = () => new Float32Array(count);
      [rootX, rootY, radius, pace] = [values(), values(), values(), values()];
      [midX, midY, tipX, tipY] = [values(), values(), values(), values()];
      [midVX, midVY, tipVX, tipVY] = [values(), values(), values(), values()];
      [pushX, pushY] = [values(), values()];
      for (let i = 0; i < count; i++) {
        rootX[i] = roots[i * 3];
        rootY[i] = roots[i * 3 + 1];
        radius[i] = roots[i * 3 + 2];
        pace[i] = 0.92 + ((i * 73) % 101) / 630;
      }
      // New words start as dots and let their threads out. A resize only moves them.
      if (reducedMotion.matches) hold();
      else {
        if (!unfurl) settle();
        draw();
        request();
      }
      setThreaded(count > 0);
    }

    const place = (event: PointerEvent) => {
      const bounds = root.getBoundingClientRect();
      const scale = bounds.width / width || 1;
      return { x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale };
    };

    function onMove(event: PointerEvent) {
      if (!event.isPrimary || !size || reducedMotion.matches) return;
      const { x, y } = place(event);
      const seconds = (event.timeStamp - pointer.time) / 1000;
      if (pointer.inside && seconds > 0 && seconds < 0.2) {
        // Text sizes per second, held to what a wave of the hand can do.
        const speedX = (x - pointer.x) / size / seconds;
        const speedY = (y - pointer.y) / size / seconds;
        const speed = Math.hypot(speedX, speedY);
        const push = speed ? Math.min(speed * 0.6, 5) / speed : 0;
        pointer.windX += (speedX * push - pointer.windX) * 0.5;
        pointer.windY += (speedY * push - pointer.windY) * 0.5;
      }
      Object.assign(pointer, { x, y, time: event.timeStamp, inside: true });
      request();
    }
    function onLeave() {
      pointer.inside = false;
    }
    function onDown(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || reducedMotion.matches) return;
      puffs = [...puffs.slice(-3), { ...place(event), age: 0 }];
      request();
    }

    // Any class or style above can change the colour or the font. Only those redraw the threads.
    function onTheme() {
      if (first) return;
      const computed = getComputedStyle(root!);
      const next = `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`;
      if (next !== font) sample(false);
      else if (computed.color !== ink) {
        ink = computed.color;
        draw();
      }
    }

    // Fonts and themes settle while the page loads. Redrawing for them before the threads have been
    // let out would show them at full length for a frame.
    let first = true;
    const resample = () => {
      if (!first) sample(false);
    };
    const resizeObserver = new ResizeObserver(() => {
      sample(first);
      first = false;
    });
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) request();
      else stop();
    });
    const themeObserver = new MutationObserver(onTheme);
    for (let ancestor: HTMLElement | null = root; ancestor; ancestor = ancestor.parentElement) {
      themeObserver.observe(ancestor, { attributes: true, attributeFilter: ["class", "style"] });
    }
    resizeObserver.observe(root);
    intersectionObserver.observe(root);
    reducedMotion.addEventListener("change", resample);
    plain.addEventListener("change", resample);
    document.fonts?.addEventListener("loadingdone", resample);
    if (interactive) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointercancel", onLeave);
      root.addEventListener("pointerdown", onDown);
    }
    aimRef.current = aim;

    return () => {
      stop();
      aimRef.current = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      reducedMotion.removeEventListener("change", resample);
      plain.removeEventListener("change", resample);
      document.fonts?.removeEventListener("loadingdone", resample);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointercancel", onLeave);
      root.removeEventListener("pointerdown", onDown);
    };
  }, [text, reach, pitch, interactive]);

  return (
    <span
      {...props}
      ref={rootRef}
      data-slot="wind-text"
      data-state={threaded ? "threads" : "text"}
      className={clsx("relative block", "wrap-break-word", interactive && "touch-pan-y", className)}
      // Room for a thread on every side, so the canvas never reaches outside the block.
      style={{ padding: `${reach}em`, ...style }}
    >
      {/* The real text sets the lines, and stays there to be read out, searched and copied. */}
      <span ref={textRef} className={clsx(threaded && "text-transparent transition-colors duration-300")}>
        {text}
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-0 size-full transition-opacity duration-300",
          !threaded && "opacity-0",
        )}
      />
    </span>
  );
}
