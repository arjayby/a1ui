"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** How a button's icon and label leave and arrive when its state changes. */
export const swapAnimations = {
  slide: {
    icon: {
      initial: { opacity: 0, scale: 0.5, rotate: -45 },
      exit: { opacity: 0, scale: 0.5, rotate: 45 },
    },
    label: { initial: { opacity: 0, y: 12 }, exit: { opacity: 0, y: -12 } },
  },
  blur: {
    icon: { initial: { opacity: 0, filter: "blur(4px)" }, exit: { opacity: 0, filter: "blur(4px)" } },
    label: { initial: { opacity: 0, filter: "blur(4px)" }, exit: { opacity: 0, filter: "blur(4px)" } },
  },
  flip: {
    icon: { initial: { opacity: 0, rotateX: -90 }, exit: { opacity: 0, rotateX: 90 } },
    label: { initial: { opacity: 0, rotateX: -90 }, exit: { opacity: 0, rotateX: 90 } },
  },
};

export type SwapAnimation = keyof typeof swapAnimations;

export const swapVisible = { opacity: 1, scale: 1, rotate: 0, rotateX: 0, y: 0, filter: "blur(0px)" };

/** The time a swap takes: none with reduced motion, and 0.2 seconds for an invalid duration. */
export function swapSeconds(duration: number, reducedMotion: boolean | null) {
  return reducedMotion ? 0 : Number.isFinite(duration) ? Math.max(0, duration) : 0.2;
}

// Movement settles on a critically damped spring; opacity and blur fade over the same time. The
// spring is the one Motion resolves `visualDuration` to, written as stiffness and damping because
// Motion drops velocity on time-defined springs, and a fast result or a quick tap swaps the label
// again mid-move.
export function swapTransition(seconds: number) {
  if (seconds === 0) return { duration: 0 };
  const fade = { type: "tween", duration: seconds } as const;
  const omega = (2 * Math.PI) / (seconds * 1.2);
  return {
    type: "spring",
    stiffness: omega * omega,
    damping: 2 * omega,
    opacity: fade,
    filter: fade,
  } as const;
}

// Feedback lands on pointer-down; the click still commits on release over the button.
export const pressClasses =
  "transition-[color,background-color,border-color,box-shadow,scale] motion-safe:active:scale-[0.97]";

export interface SwapProps {
  /** Names what is shown. A new value swaps the old content for the new. */
  id: string;
  part: "icon" | "label";
  animation: SwapAnimation;
  /** Transition time in seconds. Reduced motion skips it. */
  duration: number;
  /** Animate the first content in as well. */
  animateFirst?: boolean;
  /** `popLayout` takes the leaving content out of the layout, so only the new one sets the width. */
  mode?: "sync" | "popLayout";
  className?: string;
  children?: ReactNode;
}

/** Swaps its content in place. The parent is a grid, so the old and the new share its first cell. */
export function Swap({
  id,
  part,
  animation,
  duration,
  animateFirst = false,
  mode = "sync",
  className = "",
  children,
}: SwapProps) {
  const reducedMotion = useReducedMotion();
  const preset = swapAnimations[animation][part];

  return (
    <AnimatePresence initial={animateFirst} mode={mode}>
      <motion.span
        key={id}
        className={`col-start-1 row-start-1 ${className}`}
        initial={reducedMotion ? false : preset.initial}
        animate={swapVisible}
        exit={reducedMotion ? swapVisible : preset.exit}
        transition={swapTransition(swapSeconds(duration, reducedMotion))}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}
