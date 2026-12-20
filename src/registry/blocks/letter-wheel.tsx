"use client";

import { cancelFrame, frame } from "motion";
import { useReducedMotion } from "motion/react";
import {
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { useSectionPosition } from "./use-section-position";

export interface LetterWheelItem {
  /** The id of the section this letter stands for. */
  id: string;
  /** One or two characters. */
  label: string;
  /** What a screen reader says, when the label alone is not enough. */
  name?: string;
}

export interface LetterWheelProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: LetterWheelItem[];
  /** What to show in the middle of the wheel. A function is given the current item. */
  children?: ReactNode | ((current: LetterWheelItem) => ReactNode);
  ariaLabel?: string;
}

/** Empty places between the last letter and the first, so the wheel has a visible start and end. */
const GAP = 1.5;
/** Pointer travel before a press becomes a drag, so a click still picks a letter. */
const DRAG_SLOP = 4;
/** How strongly the wheel catches on each letter as it is turned, from 0 to 1. */
const DETENT = 0.5;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Lingers on whole numbers and hurries between them, like a dial with notches. */
function notch(at: number) {
  const past = at - Math.round(at);
  return at - (Math.sin(past * 2 * Math.PI) / (2 * Math.PI)) * DETENT;
}

/** Past either end the wheel follows less and less, and never by more than about a letter. */
function resist(at: number, last: number) {
  const inside = clamp(at, 0, last);
  const past = at - inside;
  return inside + (past * 0.55) / (1 + 0.55 * Math.abs(past));
}

/** Places one letter. `distance` is how many letters it sits from the top, so everything follows from position. */
function letterStyle(distance: number, step: number) {
  const near = Math.exp(-(distance * distance) / 0.8);
  // The letter at the top is larger, so its neighbors move aside to make room.
  const aside = Math.tanh(distance * 1.4) * 0.6;
  return {
    turn: `rotate(${((distance + aside) * step).toFixed(3)}deg)`,
    scale: `scale(${(1 + near * 1.4).toFixed(3)})`,
    opacity: (0.6 + near * 0.4).toFixed(3),
  };
}

export function LetterWheel({
  items,
  children,
  ariaLabel = "Index",
  className,
  onKeyDown,
  ...props
}: LetterWheelProps) {
  const navRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLOListElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { position, activeIndex, goTo, grab, drag, release } = useSectionPosition(
    items.map(({ id }) => id),
    reducedMotion,
  );
  const press = useRef<{
    id: number;
    x: number;
    y: number;
    angle: number;
    /** How far the pointer has turned the wheel, before notches and resistance. */
    turned: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  const count = items.length;
  const order = items.map(({ id }) => id).join();
  const last = count - 1;
  const step = 360 / (count + GAP);
  const current = items[Math.min(activeIndex, last)];

  useLayoutEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const paint = () => {
      const at = position.get();
      for (let index = 0; index < ring.children.length; index += 1) {
        const spoke = ring.children[index];
        const glyph = spoke.querySelector<HTMLElement>("[data-letter]");
        if (!(spoke instanceof HTMLElement) || !glyph) continue;
        const style = letterStyle(index - at, step);
        spoke.style.transform = style.turn;
        glyph.style.transform = style.scale;
        glyph.style.opacity = style.opacity;
      }
    };
    paint();
    const stop = position.on("change", () => frame.render(paint));
    return () => {
      stop();
      cancelFrame(paint);
    };
    // Letters that change places get their first-paint styles back from React, so they are painted again.
  }, [position, step, order]);

  /** The pointer's angle around the middle of the wheel in degrees, or null too close to it to tell. */
  const angleOf = (event: PointerEvent) => {
    const box = navRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    return Math.hypot(x, y) < box.width * 0.1 ? null : (Math.atan2(y, x) * 180) / Math.PI;
  };

  const endPress = (event: PointerEvent, flung: boolean) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    if (held.dragging) release(flung ? position.getVelocity() : 0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const links = [...(ringRef.current?.querySelectorAll<HTMLElement>("a") ?? [])];
    // From the focused letter, not the current one: the list is still on its way there when keys
    // are pressed in a row.
    const focused = links.findIndex((link) => link === event.target);
    const from = focused < 0 ? activeIndex : focused;
    let next: number;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = from + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = from - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else {
      const key = event.key.toLocaleLowerCase();
      next = items.findIndex(({ label }) => label.toLocaleLowerCase() === key);
      if (next < 0) return;
    }
    event.preventDefault();
    next = clamp(next, 0, last);
    goTo(next, true);
    links[next]?.focus({ preventScroll: true });
  };

  if (count === 0) return null;

  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      data-letter-wheel=""
      className={[
        "text-foreground [container-type:inline-size] relative aspect-square w-72 max-w-full cursor-grab select-none active:cursor-grabbing",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onKeyDown={handleKeyDown}
      {...props}
    >
      <ol
        ref={ringRef}
        className="absolute inset-0 m-0 list-none p-0"
        onPointerDown={(event) => {
          suppressClick.current = false;
          if (event.button !== 0 || press.current) return;
          press.current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            angle: angleOf(event) ?? 0,
            turned: 0,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const held = press.current;
          if (!held || held.id !== event.pointerId) return;
          const angle = angleOf(event);
          if (!held.dragging) {
            if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAG_SLOP) return;
            // The button may have been let go outside the window.
            if (event.buttons === 0) {
              press.current = null;
              return;
            }
            event.currentTarget.setPointerCapture?.(event.pointerId);
            held.dragging = true;
            held.turned = position.get();
            held.angle = angle ?? held.angle;
            suppressClick.current = true;
            grab(held.turned);
            return;
          }
          if (angle === null) return;
          // The short way round, so crossing from 180 to -180 degrees is one small step.
          const delta = ((angle - held.angle + 540) % 360) - 180;
          held.angle = angle;
          held.turned -= delta / step;
          drag(notch(resist(held.turned, last)));
        }}
        onPointerUp={(event) => endPress(event, true)}
        onPointerCancel={(event) => endPress(event, false)}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {items.map(({ id, label, name }, index) => {
          // Where each letter sits before the first paint. It never changes with the position, so
          // React never writes it again over what is painted above.
          const initial = letterStyle(index, step);
          return (
            <li
              key={id}
              className="pointer-events-none absolute inset-0 m-0 p-0"
              style={{ transform: initial.turn }}
            >
              <a
                href={`#${id}`}
                aria-label={name ?? label}
                aria-current={index === activeIndex ? "location" : undefined}
                tabIndex={index === activeIndex ? 0 : -1}
                draggable={false}
                className="group/letter pointer-events-auto absolute top-0 left-1/2 flex h-[16cqw] w-(--letter-width) -translate-x-1/2 touch-none items-center justify-center rounded-sm text-inherit no-underline outline-none"
                // As wide as the space each letter has on the ring, so there are no dead spots between.
                style={
                  { "--letter-width": `${Math.min(16, (Math.PI * 84) / (count + GAP))}cqw` } as CSSProperties
                }
                onClick={(event) => {
                  if (
                    event.defaultPrevented ||
                    event.button !== 0 ||
                    event.altKey ||
                    event.ctrlKey ||
                    event.metaKey ||
                    event.shiftKey ||
                    !event.currentTarget.ownerDocument.getElementById(id)
                  )
                    return;
                  event.preventDefault();
                  // A click without a press behind it comes from the keyboard or a screen reader.
                  goTo(index, event.detail === 0);
                  window.history.replaceState(window.history.state, "", event.currentTarget.href);
                }}
              >
                <span
                  data-letter=""
                  aria-hidden="true"
                  className="group-focus-visible/letter:outline-ring block min-w-[1.25em] rounded-sm text-center text-[6cqw] leading-[1.25] font-medium will-change-transform group-hover/letter:opacity-100! group-focus-visible/letter:outline-2 group-active/letter:opacity-60!"
                  style={{ transform: initial.scale, opacity: initial.opacity }}
                >
                  {label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {children !== undefined && (
        <div className="pointer-events-none absolute inset-[22%] flex items-center justify-center text-center">
          {typeof children === "function" ? children(current) : children}
        </div>
      )}
    </nav>
  );
}
