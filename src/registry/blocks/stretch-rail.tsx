"use client";

import { animate, cancelFrame, frame, motionValue } from "motion";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type PointerEvent } from "react";

import { useSectionPosition } from "./use-section-position";

export type StretchRailShape = "bead" | "ring" | "spool" | "leaf";

export interface StretchRailItem {
  /** The id of the section this marker stands for. */
  id: string;
  label: string;
  /** The outline its dots fill. Markers without one take turns through all four. */
  shape?: StretchRailShape;
}

export interface StretchRailProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  sections: StretchRailItem[];
  /** The side of the rail the labels appear on. */
  labelSide?: "left" | "right";
  ariaLabel?: string;
}

function settle(response: number): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency };
}
const PEEK = settle(0.3);
const FOLLOW = settle(0.14);

/** The height of a squashed marker in pixels, so it stays easy to hit: what half the rail allows, within these. */
const MIN_HEIGHT = 24;
const ROOMY_HEIGHT = 44;
/** How far the stretch reaches, in markers. */
const REACH = 0.8;
const DRAG_SLOP = 4;
const DOT = 2.75;
/** Space kept free above and below the dots of a marker, in pixels. */
const PADDING = 3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Half the width of each outline, from 0 to 1, at a height from -1 (top) to 1 (bottom), and its hole. */
const OUTLINES: Record<StretchRailShape, (y: number) => [outer: number, inner: number]> = {
  bead: (y) => [Math.sqrt(1 - y * y), -1],
  ring: (y) => [Math.sqrt(1 - y * y), Math.abs(y) < 0.5 ? Math.sqrt(1 - (y / 0.5) ** 2) * 0.5 : -1],
  spool: (y) => [0.25 + 0.75 * y * y, -1],
  leaf: (y) => [1 - Math.abs(y), -1],
};
const SHAPES = Object.keys(OUTLINES) as StretchRailShape[];
const ROWS = 15;
const COLUMNS = 9;

/** The dots of each shape, as places from -1 to 1 across and 0 to 1 down. */
const DOTS = Object.fromEntries(
  SHAPES.map((shape) => {
    const dots: [x: number, y: number][] = [];
    for (let row = 0; row < ROWS; row += 1) {
      const y = row / (ROWS - 1);
      const [outer, inner] = OUTLINES[shape](y * 2 - 1);
      // Every other row sits half a step across, like the dots of a halftone.
      const shift = row % 2 ? 0.5 : 0;
      for (let column = 0; column < COLUMNS - (row % 2); column += 1) {
        const x = ((column + shift) / (COLUMNS - 1)) * 2 - 1;
        if (Math.abs(x) <= outer + 0.06 && Math.abs(x) > inner) dots.push([x, y]);
      }
    }
    return [shape, dots];
  }),
) as Record<StretchRailShape, [number, number][]>;

/**
 * Every dot is a vertical line with round caps. In a squashed marker it has no length and is a plain dot;
 * as the rows come apart it is drawn out into a stroke, so the marker keeps its outline at any height.
 */
function dotsPath(shape: StretchRailShape, width: number, height: number) {
  const across = Math.max(0, width / 2 - PADDING);
  const down = Math.max(0, height - PADDING * 2);
  const length = Math.max(0, down / ROWS - DOT * 1.2);
  const room = Math.max(0, down - length);
  return DOTS[shape]
    .map(
      ([x, y]) =>
        `M${(width / 2 + x * across).toFixed(1)} ${(PADDING + y * room).toFixed(1)}v${length.toFixed(1)}`,
    )
    .join("");
}

/** The height of every marker with the stretch centered on `at`. They always add up to `total`. */
function heights(count: number, at: number, total: number) {
  const least = Math.min(clamp(total / 2 / count, MIN_HEIGHT, ROOMY_HEIGHT), total / count);
  const weights = Array.from({ length: count }, (_, index) => Math.exp(-(((index - at) / REACH) ** 2)));
  const sum = weights.reduce((added, weight) => added + weight, 0);
  return weights.map((weight) => least + (weight / sum) * (total - least * count));
}

/** Whether focus arrived from the keyboard. Browsers without the selector count every focus. */
function isFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

export function StretchRail({
  sections,
  labelSide = "left",
  ariaLabel = "Page sections",
  className,
  ...props
}: StretchRailProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { position, activeIndex, goTo, grab, drag, release } = useSectionPosition(
    sections.map(({ id }) => id),
    reducedMotion,
  );
  /** Where the pointer or the keyboard has moved the stretch, and how far that outweighs the scroll position. */
  const [peek] = useState(() => motionValue(0));
  const [peeking] = useState(() => motionValue(0));
  const [labelled, setLabelled] = useState<number | null>(null);
  const press = useRef<{ id: number; y: number; dragging: boolean } | null>(null);
  /** The marker the pointer went down on. That is where a click goes. */
  const aimed = useRef(0);
  const suppressClick = useRef(false);
  /** Whether the keyboard put the stretch where it is, rather than the pointer. */
  const keyed = useRef(false);

  const count = sections.length;
  const order = sections.map(({ id }) => id).join();
  const shapes = sections.map(({ shape }, index) => shape ?? SHAPES[index % SHAPES.length]).join();

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const outlines = shapes.split(",") as StretchRailShape[];
    const paint = () => {
      const width = list.clientWidth;
      const at = mix(position.get(), peek.get(), clamp(peeking.get(), 0, 1));
      const sizes = heights(count, clamp(at, 0, count - 1), list.clientHeight);
      let top = 0;
      let marked = 0;
      for (let index = 0; index < count; index += 1) {
        const marker = list.children[index];
        const path = marker?.querySelector("path");
        if (!(marker instanceof HTMLElement) || !path) continue;
        const height = sizes[index];
        marker.style.transform = `translateY(${top.toFixed(2)}px)`;
        marker.style.height = `${height.toFixed(2)}px`;
        path.setAttribute("d", dotsPath(outlines[index], width, height));
        // The label rides beside the stretch, between the middles of the two markers it is between.
        marked += (top + height / 2) * Math.max(0, 1 - Math.abs(index - clamp(at, 0, count - 1)));
        top += height;
      }
      if (labelRef.current) labelRef.current.style.transform = `translateY(${marked.toFixed(2)}px)`;
    };
    const schedule = () => frame.render(paint);
    paint();
    const stops = [position, peek, peeking].map((value) => value.on("change", schedule));
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(list);
    return () => {
      cancelFrame(paint);
      stops.forEach((stop) => stop());
      observer?.disconnect();
    };
    // A label that has just appeared has to be put in its place as well, and markers that change
    // places get their first-paint styles back from React.
  }, [order, count, shapes, position, peek, peeking, labelled]);

  const peekAt = (at: number, byKeyboard = false) => {
    setLabelled(Math.round(at));
    keyed.current = byKeyboard;
    const target = reducedMotion ? Math.round(at) : at;
    // Tab is pressed many times in a row, so the keyboard never waits for the stretch to travel.
    if (reducedMotion || byKeyboard) {
      peek.jump(target);
      peeking.jump(1);
      return;
    }
    if (peeking.get() < 0.01) peek.jump(target);
    else animate(peek, target, FOLLOW);
    animate(peeking, 1, PEEK);
  };
  const stopPeeking = () => {
    setLabelled(null);
    if (reducedMotion || keyed.current) peeking.jump(0);
    else animate(peeking, 0, PEEK);
    keyed.current = false;
  };

  /**
   * The stretch that puts itself under the pointer. It depends on the pointer alone and not on where the
   * markers happen to be, so a marker that grows or shrinks under the pointer can't set it off again.
   */
  const positionAt = (event: PointerEvent) => {
    const box = listRef.current?.getBoundingClientRect();
    if (!box?.height || count < 2) return 0;
    const firstMiddle = heights(count, 0, box.height)[0] / 2;
    const along = (event.clientY - box.top - firstMiddle) / (box.height - firstMiddle * 2);
    return clamp(along, 0, 1) * (count - 1);
  };

  /** Which marker an event landed on, or -1. */
  const markerOf = (target: EventTarget) => {
    const marker = target instanceof Element ? target.closest("li") : null;
    return marker ? [...(listRef.current?.children ?? [])].indexOf(marker) : -1;
  };

  const endPress = (event: PointerEvent) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    if (held.dragging) release();
    if (event.pointerType !== "mouse") stopPeeking();
  };

  if (count === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      data-stretch-rail=""
      className={["text-foreground relative h-96 w-12 select-none", className].filter(Boolean).join(" ")}
      {...props}
    >
      <ol
        ref={listRef}
        // A finger on the rail moves through the page, like the thumb of a scrollbar.
        className="absolute inset-0 m-0 touch-none list-none p-0"
        onPointerDown={(event) => {
          suppressClick.current = false;
          if (event.button !== 0 || press.current) return;
          press.current = { id: event.pointerId, y: event.clientY, dragging: false };
          // A press means the marker it landed on, wherever that goes once the stretch moves.
          const pressed = markerOf(event.target);
          aimed.current = pressed < 0 ? Math.round(positionAt(event)) : pressed;
          if (event.pointerType !== "mouse") peekAt(aimed.current);
        }}
        onPointerMove={(event) => {
          const held = press.current;
          const at = positionAt(event);
          if (event.pointerType === "mouse") peekAt(at);
          if (!held || held.id !== event.pointerId) return;
          if (!held.dragging) {
            if (Math.abs(event.clientY - held.y) < DRAG_SLOP) return;
            // The button may have been let go outside the window.
            if (event.buttons === 0) {
              press.current = null;
              return;
            }
            event.currentTarget.setPointerCapture?.(event.pointerId);
            held.dragging = true;
            suppressClick.current = true;
            grab(at);
          }
          if (event.pointerType !== "mouse") peekAt(at);
          drag(at);
        }}
        onPointerUp={endPress}
        onPointerCancel={endPress}
        onPointerLeave={() => {
          if (!press.current?.dragging) stopPeeking();
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) stopPeeking();
        }}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        // On the list and not on each link: a marker can move out from under the pointer between
        // press and release, and then the click belongs to neither link.
        onClick={(event) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey
          )
            return;
          // A click without a press behind it comes from the keyboard or a screen reader.
          const byKeyboard = event.detail === 0;
          const index = byKeyboard ? markerOf(event.target) : aimed.current;
          const link = event.currentTarget.children[index]?.querySelector("a");
          if (!link || !event.currentTarget.ownerDocument.getElementById(sections[index].id)) return;
          event.preventDefault();
          goTo(index, byKeyboard);
          window.history.replaceState(window.history.state, "", link.href);
        }}
      >
        {sections.map(({ id, label }, index) => (
          <li
            key={id}
            className="absolute inset-x-0 top-0 m-0 p-0 [contain:layout_size]"
            // Equal markers until the first paint. The values never change, so React never writes
            // them again over the ones painted above.
            style={{ height: `${100 / count}%`, transform: `translateY(${index * 100}%)` }}
          >
            <a
              href={`#${id}`}
              aria-label={label}
              aria-current={index === activeIndex ? "location" : undefined}
              draggable={false}
              className={[
                "focus-visible:outline-ring absolute inset-0 block rounded-sm text-inherit no-underline transition-opacity duration-200 outline-none focus-visible:outline-2 active:opacity-60",
                index === (labelled ?? activeIndex) ? "opacity-100" : "opacity-45",
              ].join(" ")}
              onFocus={(event) => {
                if (isFocusVisible(event.currentTarget)) peekAt(index, true);
              }}
            >
              <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
                <path fill="none" stroke="currentColor" strokeWidth={DOT} strokeLinecap="round" />
              </svg>
            </a>
          </li>
        ))}
      </ol>
      <AnimatePresence>
        {labelled !== null && sections[labelled] && (
          <motion.span
            ref={labelRef}
            aria-hidden="true"
            className={[
              "pointer-events-none absolute top-0 block h-0 w-max max-w-48",
              labelSide === "left" ? "right-full mr-3" : "left-full ml-3",
            ].join(" ")}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: "easeOut" }}
          >
            <span className="bg-popover text-popover-foreground border-border block -translate-y-1/2 truncate rounded-sm border px-2 py-1 text-xs leading-4">
              {sections[labelled].label}
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </nav>
  );
}
