"use client";

import {
  cancelFrame,
  frame,
  motion,
  spring,
  type FrameData,
  type KeyframeGenerator,
  type Transition,
} from "motion/react";
import { useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from "react";

import { createSymbol, noise, TAU, type ParticleShape, type Point } from "./particle-shapes";

export type { GrainShape, MatrixShape, ParticleShape } from "./particle-shapes";

export interface ParticleMenuItem {
  id: string;
  label: string;
  shape: ParticleShape;
  href?: string;
  onSelect?: () => void;
}

export interface ParticleMenuProps {
  items: readonly ParticleMenuItem[];
  ariaLabel?: string;
  strength?: number;
  radius?: number;
  /** Wraps an item's link or button, for example to attach a popover or a Card Vortex to it. */
  renderItem?: (item: ParticleMenuItem, control: ReactNode) => ReactNode;
  className?: string;
}

const CENTER = 60;

// Each grain is a damped spring toward a target. Springs are linear, so a grain released from an
// offset with some velocity follows offset × settle(t) + velocity × kick(t). Two shared Motion
// spring generators per phase give those curves, so thousands of grains need no generator of
// their own, and grains retargeted together share one set of exponentials and sines per frame.
type Basis = { settle: KeyframeGenerator<number>; kick: KeyframeGenerator<number> };
function basis(physics: { stiffness: number; damping: number }): Basis {
  // Tight rest thresholds, since these curves are scaled by offsets of up to ~70 units.
  const precise = { ...physics, mass: 1, restDelta: 1e-6, restSpeed: 1e-5 };
  return {
    settle: spring({ ...precise, keyframes: [1, 0] }),
    kick: spring({ ...precise, keyframes: [0, 0], velocity: 1 }),
  };
}
// Grains answer the pointer, a held finger or keyboard focus quickly and without overshoot
// (critically damped, response ~0.38s). Only a moving pointer, which hands them its velocity,
// earns a slight liquid give (damping ratio 0.8). After leaving they drift home slowly, again
// without overshoot (damping ratio 1.24).
const SCATTER = basis({ stiffness: 267.6, damping: 2 * Math.sqrt(267.6) });
const SWEEP = basis({ stiffness: 267.6, damping: 26.17 });
const RETURN = basis({ stiffness: 13.35, damping: 9.05 });
// A grain counts as home once it is within this distance and slower than this speed (units/s).
// 0.15 units is about a seventh of a pixel at the default size, so the snap home is invisible.
const REST_DISTANCE = 0.15;
const REST_SPEED = 1.8;
// A moving pointer hands grains in its reach this share of its velocity, so a swipe pushes them
// along its path. Pointer speed is capped (units/s) so a fast flick stays a nudge.
const FLICK = 0.5;
const MAX_POINTER_SPEED = 600;
// Pointer samples further apart than this (ms) are treated as a fresh start, not a swipe.
const FLICK_WINDOW = 100;

// Pressing dims an item the moment the pointer or the Enter key goes down, like a highlighted
// menu row, and gives it slightly; both come back on release. With reduced motion the sigil stays
// still, so the press only dims, and hover and keyboard focus dim it slightly instead of scattering it.
const FADE: Transition = { type: "spring", visualDuration: 0.15, bounce: 0 };
const PRESSED = { opacity: 0.6, scale: 0.97, transition: { opacity: { duration: 0 }, scale: FADE } };
const PRESSED_STILL = { opacity: 0.6, transition: { duration: 0 } };
const DIMMED = { opacity: 0.75 };

// Motion's useReducedMotion keeps the value from the first render. The menu follows the setting
// as it changes, so it subscribes to the media query. The server renders as if motion is allowed.
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION);
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}
const prefersReducedMotion = () => window.matchMedia?.(REDUCED_MOTION).matches ?? false;
const assumeMotion = () => false;

type Grain = Point & {
  /** Target, offset from it, and velocity at the last retarget, and time since then in ms. */
  targetX: number;
  targetY: number;
  offsetX: number;
  offsetY: number;
  velocityX: number;
  velocityY: number;
  elapsed: number;
};

function dotPath(points: Point[]) {
  return points
    .map(({ x, y, size }) => {
      const r = size.toFixed(2);
      const diameter = (size * 2).toFixed(2);
      return `M${(x - size).toFixed(2)},${y.toFixed(2)}a${r},${r} 0 1,0 ${diameter},0a${r},${r} 0 1,0 -${diameter},0`;
    })
    .join("");
}

function ParticleMenuEntry({
  item,
  strength,
  radius,
  reducedMotion,
  renderItem,
}: {
  item: ParticleMenuItem;
  strength: number;
  radius: number;
  reducedMotion: boolean;
  renderItem?: ParticleMenuProps["renderItem"];
}) {
  const itemRef = useRef<HTMLLIElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const points = useMemo(() => createSymbol(item.shape), [item.shape]);
  const restingPath = useMemo(() => dotPath(points), [points]);

  useEffect(() => {
    const control = itemRef.current?.querySelector<HTMLElement>("a, button");
    const svg = svgRef.current;
    const path = pathRef.current;
    // With reduced motion the sigil is static. Turning the setting on mid-flight re-runs this
    // effect, and the cleanup below puts every grain back at once.
    if (!control || !svg || !path || strength <= 0 || reducedMotion) return;

    const grains: Grain[] = points.map((point) => ({
      ...point,
      targetX: point.x,
      targetY: point.y,
      offsetX: 0,
      offsetY: 0,
      velocityX: 0,
      velocityY: 0,
      elapsed: 0,
    }));
    const pointer = { x: CENTER, y: CENTER, velocityX: 0, velocityY: 0, time: -Infinity };
    let active = false;
    /** Whether keyboard focus scattered the grains, so they go home at once when it moves on. */
    let keyed = false;
    let running = false;
    let curves = RETURN;

    const settleAt = (grain: Grain) => curves.settle.next(grain.elapsed).value;
    const kickAt = (grain: Grain) => curves.kick.next(grain.elapsed).value;
    const speedAt = (grain: Grain, offset: number, velocity: number) =>
      offset * curves.settle.velocity!(grain.elapsed) + velocity * curves.kick.velocity!(grain.elapsed);

    // Aim a grain at a new target from where it is now, keeping its current velocity.
    const retarget = (grain: Grain, targetX: number, targetY: number) => {
      const velocityX = speedAt(grain, grain.offsetX, grain.velocityX);
      const velocityY = speedAt(grain, grain.offsetY, grain.velocityY);
      Object.assign(grain, {
        targetX,
        targetY,
        offsetX: grain.x - targetX,
        offsetY: grain.y - targetY,
        velocityX,
        velocityY,
        elapsed: 0,
      });
    };

    // Where each grain should sit for the current pointer: pushed away from it, with a slight
    // tangential twist that gives the scatter a curling, liquid movement. A moving pointer also
    // hands its velocity to the grains it passes, which then spring back to those targets.
    const aim = (pushX = 0, pushY = 0) => {
      const next = !active ? RETURN : pushX !== 0 || pushY !== 0 ? SWEEP : SCATTER;
      const phaseChanged = next !== curves;
      grains.forEach((grain, index) => {
        const home = points[index];
        const dx = home.x - pointer.x;
        const dy = home.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        const influence = active ? Math.pow(Math.max(0, 1 - distance / radius), 2) : 0;
        const angle = distance > 0.01 ? Math.atan2(dy, dx) : noise(index) * TAU;
        const displacement = influence * 36 * strength;
        const targetX = home.x + (Math.cos(angle) - Math.sin(angle) * 0.35) * displacement;
        const targetY = home.y + (Math.sin(angle) + Math.cos(angle) * 0.35) * displacement;
        const push = influence > 0 && (pushX !== 0 || pushY !== 0);
        if (phaseChanged || push || targetX !== grain.targetX || targetY !== grain.targetY) {
          // The velocity carries over from the current curves before switching phase.
          retarget(grain, targetX, targetY);
        }
        if (push) {
          grain.velocityX += influence * pushX * FLICK * strength;
          grain.velocityY += influence * pushY * FLICK * strength;
        }
      });
      curves = next;
    };

    const stop = () => {
      if (running) cancelFrame(draw);
      running = false;
    };

    const reset = () => {
      stop();
      curves = RETURN;
      grains.forEach((grain, index) =>
        Object.assign(grain, points[index], {
          targetX: points[index].x,
          targetY: points[index].y,
          offsetX: 0,
          offsetY: 0,
          velocityX: 0,
          velocityY: 0,
          elapsed: 0,
        }),
      );
      path.setAttribute("d", restingPath);
    };

    // Runs in Motion's render step. Motion caps long frame gaps, so a stall cannot fling grains.
    const draw = ({ delta }: FrameData) => {
      let moving = false;
      for (const grain of grains) {
        grain.elapsed += delta;
        const settle = settleAt(grain);
        const kick = kickAt(grain);
        grain.x = grain.targetX + grain.offsetX * settle + grain.velocityX * kick;
        grain.y = grain.targetY + grain.offsetY * settle + grain.velocityY * kick;
        if (
          !moving &&
          (Math.abs(grain.x - grain.targetX) > REST_DISTANCE ||
            Math.abs(grain.y - grain.targetY) > REST_DISTANCE ||
            Math.abs(speedAt(grain, grain.offsetX, grain.velocityX)) > REST_SPEED ||
            Math.abs(speedAt(grain, grain.offsetY, grain.velocityY)) > REST_SPEED)
        ) {
          moving = true;
        }
      }

      path.setAttribute("d", dotPath(grains));
      if (moving) return;
      stop();
      // Snap the settled grains to their exact homes so the sigil's silhouette is restored.
      if (!active) reset();
    };

    const wake = () => {
      if (!running && !document.hidden) {
        frame.render(draw, true);
        running = true;
      }
    };

    const steer = (pushX = 0, pushY = 0) => {
      if (document.hidden) return;
      aim(pushX, pushY);
      wake();
    };

    const move = (event: PointerEvent) => {
      keyed = false;
      const bounds = svg.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = ((event.clientX - bounds.left) / bounds.width) * 120;
      const y = ((event.clientY - bounds.top) / bounds.height) * 120;
      const now = performance.now();
      const elapsed = now - pointer.time;
      if (elapsed > FLICK_WINDOW) {
        pointer.velocityX = pointer.velocityY = 0;
      } else if (elapsed > 0) {
        // Blend with the last sample so one jittery event cannot fling the grains.
        let velocityX = ((x - pointer.x) / elapsed) * 1000;
        let velocityY = ((y - pointer.y) / elapsed) * 1000;
        const speed = Math.hypot(velocityX, velocityY);
        if (speed > MAX_POINTER_SPEED) {
          velocityX *= MAX_POINTER_SPEED / speed;
          velocityY *= MAX_POINTER_SPEED / speed;
        }
        pointer.velocityX = (pointer.velocityX + velocityX) / 2;
        pointer.velocityY = (pointer.velocityY + velocityY) / 2;
      }
      Object.assign(pointer, { x, y, time: now });
      active = true;
      steer(pointer.velocityX, pointer.velocityY);
    };

    // Puts every grain straight onto its target, at rest.
    const place = () => {
      stop();
      grains.forEach((grain) =>
        Object.assign(grain, {
          x: grain.targetX,
          y: grain.targetY,
          offsetX: 0,
          offsetY: 0,
          velocityX: 0,
          velocityY: 0,
          elapsed: 0,
        }),
      );
      path.setAttribute("d", dotPath(grains));
    };

    // Tab is pressed many times in a row, so keyboard focus scatters the grains at once. Focus kept
    // after the pointer leaves scatters them on the springs, from wherever the pointer left them.
    const focus = (instant = true) => {
      if (!control.matches(":focus-visible")) return;
      Object.assign(pointer, { x: CENTER, y: CENTER, time: -Infinity });
      active = true;
      if (!instant) return steer();
      if (document.hidden) return;
      keyed = true;
      aim();
      place();
    };

    const leave = () => {
      active = false;
      pointer.time = -Infinity;
      if (control.matches(":focus-visible")) return focus(false);
      steer();
    };

    const blur = () => {
      if (!keyed) return leave();
      keyed = false;
      active = false;
      pointer.time = -Infinity;
      reset();
    };

    const endTouch = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") leave();
    };

    const onFocus = () => focus();

    const visibilityChanged = () => {
      active = false;
      reset();
    };

    control.addEventListener("pointerenter", move);
    control.addEventListener("pointermove", move, { passive: true });
    control.addEventListener("pointerleave", leave);
    control.addEventListener("pointercancel", leave);
    control.addEventListener("pointerup", endTouch);
    control.addEventListener("focus", onFocus);
    control.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibilityChanged);

    return () => {
      reset();
      control.removeEventListener("pointerenter", move);
      control.removeEventListener("pointermove", move);
      control.removeEventListener("pointerleave", leave);
      control.removeEventListener("pointercancel", leave);
      control.removeEventListener("pointerup", endTouch);
      control.removeEventListener("focus", onFocus);
      control.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, [points, restingPath, strength, radius, reducedMotion, item.href]);

  const content = (
    <>
      <svg
        ref={svgRef}
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="pointer-events-none size-28 overflow-visible"
      >
        <path ref={pathRef} d={restingPath} fill="currentColor" />
      </svg>
      <span className="text-xs leading-none font-medium tracking-wide uppercase">{item.label}</span>
    </>
  );
  const feedback = {
    className:
      "text-foreground flex cursor-pointer flex-col items-center gap-2 rounded-sm bg-transparent px-3 pt-1 pb-4 font-sans no-underline outline-offset-4 select-none focus-visible:outline-1 focus-visible:outline-current",
    whileTap: reducedMotion ? PRESSED_STILL : PRESSED,
    whileHover: reducedMotion ? DIMMED : undefined,
    whileFocus: reducedMotion ? DIMMED : undefined,
    transition: FADE,
  };

  const control =
    item.href !== undefined ? (
      <motion.a href={item.href} onClick={item.onSelect} {...feedback}>
        {content}
      </motion.a>
    ) : (
      <motion.button type="button" onClick={item.onSelect} {...feedback}>
        {content}
      </motion.button>
    );

  // The particles follow the item's first link or button, so a wrapper must render the control first.
  return <li ref={itemRef}>{renderItem ? renderItem(item, control) : control}</li>;
}

export function ParticleMenu({
  items,
  ariaLabel = "Particle menu",
  strength = 1,
  radius = 38,
  renderItem,
  className,
}: ParticleMenuProps) {
  const safeStrength = Number.isFinite(strength) ? Math.min(2, Math.max(0, strength)) : 1;
  const safeRadius = Number.isFinite(radius) ? Math.min(70, Math.max(10, radius)) : 38;
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, assumeMotion);

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-4 gap-y-6 p-0">
        {items.map((item) => (
          <ParticleMenuEntry
            key={item.id}
            item={item}
            strength={safeStrength}
            radius={safeRadius}
            reducedMotion={reducedMotion}
            renderItem={renderItem}
          />
        ))}
      </ul>
    </nav>
  );
}
