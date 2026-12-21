"use client";

import { animate, cancelFrame, frame, motionValue } from "motion";
import { useReducedMotion, type Transition } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type HTMLAttributeAnchorTarget,
  type PointerEvent,
  type ReactNode,
} from "react";

export interface FlipRingItem {
  id: string;
  title: string;
  href: string;
  /** The picture on the card. It fills a 4:3 frame. */
  image?: ReactNode;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface FlipRingProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: FlipRingItem[];
  /** The card that starts at 12 o'clock. */
  defaultIndex?: number;
  /** Called with the index of the card at 12 o'clock whenever another card reaches it. */
  onIndexChange?: (index: number) => void;
  ariaLabel?: string;
}

/** A spring named by how long it takes and how much it bounces, from 0 for none. */
function spring(response: number, bounce = 0): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency * (1 - bounce) };
}
/** The ring settles onto a card with a little give, keeping the speed it had. */
const SPIN = spring(0.6, 0.12);
/** The wheel leads the ring closely, so a mouse wheel's steps read as one turn. */
const WHEEL = spring(0.3);
/** How much larger the card at 12 o'clock is. */
const GROW = 0.6;
/** How far a card at 3 or 9 o'clock leans, and how much each card leans its own way, in degrees. */
const LEAN = 16;
const JITTER = 10;
/** Scrolled pixels that turn the ring by one card: one step of a mouse wheel. */
const WHEEL_STEP = 100;
/** How long the wheel rests before the ring settles onto a card. */
const WHEEL_REST = 140;
/** How far a let-go ring carries on, in seconds of its speed. */
const CARRY = 0.35;
const DRAG_SLOP = 4;
/** Near the middle a pointer's angle swings wildly, so it does not turn the ring there. */
const HUB = 12;
/** The width of a card, which the CSS variable sets. */
const CARD_WIDTH = "var(--flip-ring-card-width,5.5rem)";
const TAU = Math.PI * 2;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const wrap = (value: number, count: number) => ((value % count) + count) % count;
/** How many cards along the ring a card is from 12 o'clock, the short way round: plus is clockwise. */
const offsetOf = (index: number, position: number, count: number) =>
  wrap(index - position + count / 2, count) - count / 2;
const smooth = (value: number) => value * value * (3 - 2 * value);

// Seeded noise keeps the server render and the first client render the same.
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * Each card turns once on its own axis for every place it travels. The turn eases in and out of
 * each place, so the cards face front whenever the ring is at rest and spin in between.
 */
function flipOf(position: number) {
  const part = wrap(position, 1);
  return 360 * (part - Math.sin(part * TAU) / TAU);
}

/** Where a card sits for a ring turned to `position`: its place on the circle, lean, size and stacking. */
function poseOf(index: number, position: number, count: number) {
  const offset = offsetOf(index, position, count);
  const angle = (offset / count) * TAU;
  const near = smooth(clamp(1 - Math.abs(offset), 0, 1));
  return {
    across: Math.sin(angle),
    down: -Math.cos(angle),
    lean: (1 - near) * (Math.sin(angle) * LEAN + (noise(index) - 0.5) * JITTER),
    scale: 1 + GROW * near,
    near,
    layer: Math.round(1000 - Math.abs(offset) * 10),
  };
}

/** Whether a press should go to the browser instead: modifier keys and other buttons. */
const isPlainPress = (event: {
  button: number;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}) => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

export function FlipRing({
  items,
  defaultIndex = 0,
  onIndexChange,
  ariaLabel = "Pages",
  className,
  onKeyDown,
  ...props
}: FlipRingProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const count = items.length;
  const order = items.map(({ id }) => id).join();
  const [start] = useState(() => (count ? wrap(Math.round(defaultIndex) || 0, count) : 0));
  /** How far the ring has turned, in cards: card `n` is at 12 o'clock when it is `n`. */
  const [position] = useState(() => motionValue(start));
  const [current, setCurrent] = useState(start);
  const currentRef = useRef(start);
  /** Where the ring is settling, in cards, or null while it is held or scrolled. */
  const goal = useRef<number | null>(start);
  const room = useRef({ radius: 0 });
  const reducedRef = useRef(reducedMotion);
  const onIndexChangeRef = useRef(onIndexChange);
  useLayoutEffect(() => {
    reducedRef.current = reducedMotion;
    onIndexChangeRef.current = onIndexChange;
  });
  const wheel = useRef<{ to: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const press = useRef<{
    pointer: number;
    startX: number;
    startY: number;
    angle: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  const endWheel = () => {
    if (!wheel.current) return;
    clearTimeout(wheel.current.timer);
    wheel.current = null;
  };

  /**
   * Turns the ring until the card at `to` reaches 12 o'clock, keeping any speed it has. The keyboard
   * turns it at once, since keys are pressed many times in a row.
   */
  const settle = (to: number, instant = false) => {
    goal.current = to;
    if (reducedRef.current || instant) {
      position.stop();
      position.jump(to);
      return;
    }
    animate(position, to, SPIN);
  };
  const base = () => goal.current ?? Math.round(position.get());
  const spinTo = (index: number, instant = false) => {
    const from = base();
    const to = from + offsetOf(index, from, count);
    if (to !== goal.current || (instant && position.get() !== to)) settle(to, instant);
  };
  const step = (by: number) => {
    endWheel();
    settle(base() + by, true);
  };

  // Paints every card straight onto the page, once a frame, while the ring turns.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const elements = [...list.children].filter((child) => child.tagName === "LI") as HTMLElement[];
    const paint = () => {
      const turned = position.get();
      const flip = reducedRef.current ? 0 : flipOf(turned);
      // Past a quarter turn every card shows its back.
      list.toggleAttribute("data-flipped", Math.cos((flip * Math.PI) / 180) < 0);
      const { radius } = room.current;
      elements.forEach((element, index) => {
        const pose = poseOf(index, turned, count);
        element.style.transform =
          `translate(-50%,-50%) translate3d(${(pose.across * radius).toFixed(2)}px,${(pose.down * radius).toFixed(2)}px,0) ` +
          `rotate(${pose.lean.toFixed(2)}deg) scale(${pose.scale.toFixed(4)}) perspective(400px) rotateY(${flip.toFixed(2)}deg)`;
        element.style.zIndex = String(pose.layer);
        element.style.setProperty("--flip-ring-near", pose.near.toFixed(3));
      });
    };
    const stop = position.on("change", (turned) => {
      frame.render(paint);
      const next = wrap(Math.round(turned), count);
      if (next === currentRef.current) return;
      currentRef.current = next;
      setCurrent(next);
      onIndexChangeRef.current?.(next);
    });
    const measure = () => {
      const card = elements[0]?.offsetWidth ?? 0;
      // The same room the first paint keeps in CSS: the card at 12 o'clock grows and the side cards lean.
      room.current.radius = Math.max(
        0,
        Math.min(list.clientWidth / 2 - 0.6 * card, list.clientHeight / 2 - 0.65 * card) - 4,
      );
      paint();
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(list);
    if (elements[0]) observer?.observe(elements[0]);
    return () => {
      stop();
      cancelFrame(paint);
      observer?.disconnect();
    };
    // Cards that change places get their first-paint styles back from React, so they are painted again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, reducedMotion]);

  // Scrolling over the ring turns it instead of the page.
  useEffect(() => {
    const list = listRef.current;
    if (!list || count === 0) return;
    const onWheel = (event: WheelEvent) => {
      // Pinch-zoom on a trackpad arrives as a wheel with Control held.
      if (event.ctrlKey || press.current?.dragging) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? list.clientHeight : 1;
      const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
      if (!delta) return;
      event.preventDefault();
      const from = wheel.current?.to ?? goal.current ?? position.get();
      if (wheel.current) clearTimeout(wheel.current.timer);
      const to = from + delta / WHEEL_STEP;
      goal.current = null;
      wheel.current = {
        to,
        // Once the wheel rests, the ring settles onto the nearest card.
        timer: setTimeout(() => {
          wheel.current = null;
          settle(Math.round(to));
        }, WHEEL_REST),
      };
      if (reducedRef.current) position.jump(to);
      else animate(position, to, WHEEL);
    };
    list.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      list.removeEventListener("wheel", onWheel);
      endWheel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, position]);

  useEffect(() => () => position.stop(), [position]);

  /** The pointer's angle round the middle of the ring, clockwise from 12 o'clock, and how far out it is. */
  const pointerAngle = (event: { clientX: number; clientY: number }) => {
    const box = listRef.current!.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2];
    return { angle: Math.atan2(x, -y), reach: Math.hypot(x, y) };
  };

  const endPress = (event: PointerEvent<HTMLUListElement>) => {
    const held = press.current;
    if (!held || held.pointer !== event.pointerId) return;
    press.current = null;
    delete event.currentTarget.dataset.dragging;
    if (!held.dragging) {
      // A press that caught the ring mid-turn lets it settle where it is.
      if (goal.current === null && !wheel.current) settle(Math.round(position.get()));
      return;
    }
    // Let go while turning, the ring carries on as far as its speed takes it.
    const turned = position.get();
    const carry = reducedRef.current ? 0 : clamp(position.getVelocity() * CARRY, -count, count);
    settle(Math.round(turned + carry));
  };

  if (count === 0) return null;

  const pad = (value: number) => String(value).padStart(Math.max(2, String(count).length), "0");

  return (
    <nav
      aria-label={ariaLabel}
      data-flip-ring=""
      className={["text-foreground relative flex h-96 w-full flex-col", className].filter(Boolean).join(" ")}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        const to = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : undefined;
        if (by === undefined && to === undefined) return;
        event.preventDefault();
        if (by !== undefined) step(by);
        else spinTo(to!, true);
        // Keyboard focus moves with the ring, to the card now at 12 o'clock.
        const list = listRef.current;
        if (list?.contains(document.activeElement)) {
          const link = list.querySelectorAll("a")[wrap(base(), count)];
          link?.focus({ preventScroll: true });
        }
      }}
      {...props}
    >
      <ul
        ref={listRef}
        // A finger dragged sideways turns the ring; up or down it scrolls the page.
        className="group/ring [container-type:size] relative m-0 min-h-0 flex-1 cursor-grab touch-pan-y list-none p-0 select-none data-[dragging]:cursor-grabbing"
        style={
          {
            "--flip-ring-radius": `max(0px, min(50cqw - 0.6 * ${CARD_WIDTH}, 50cqh - 0.65 * ${CARD_WIDTH}) - 4px)`,
          } as CSSProperties
        }
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerDown={(event) => {
          suppressClick.current = false;
          if (!isPlainPress(event) || press.current) return;
          // Pressing a turning ring catches it, and that press does not follow a link.
          const turning = wheel.current !== null || Math.abs(position.getVelocity()) > 0.5;
          if (turning) suppressClick.current = true;
          if (turning || position.isAnimating()) {
            endWheel();
            position.stop();
            goal.current = null;
          }
          press.current = {
            pointer: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            angle: pointerAngle(event).angle,
            dragging: false,
          };
        }}
        onPointerMove={(event) => {
          const held = press.current;
          if (!held || held.pointer !== event.pointerId) return;
          if (!held.dragging) {
            if (Math.hypot(event.clientX - held.startX, event.clientY - held.startY) < DRAG_SLOP) return;
            // The button may have been let go outside the window.
            if (event.buttons === 0) {
              press.current = null;
              return;
            }
            event.currentTarget.setPointerCapture?.(event.pointerId);
            held.dragging = true;
            suppressClick.current = true;
            endWheel();
            position.stop();
            goal.current = null;
            event.currentTarget.dataset.dragging = "";
          }
          // The ring turns with the pointer as it goes round the middle.
          const { angle, reach } = pointerAngle(event);
          const turn = Math.atan2(Math.sin(angle - held.angle), Math.cos(angle - held.angle));
          held.angle = angle;
          if (reach < HUB) return;
          position.set(position.get() - (turn / TAU) * count);
        }}
        onPointerUp={endPress}
        onPointerCancel={endPress}
      >
        {items.map(({ id, title, href, image, target, rel }, index) => {
          const pose = poseOf(index, start, count);
          return (
            <li
              key={id}
              data-current={index === current ? "" : undefined}
              className="group/card absolute top-1/2 left-1/2 m-0 w-[var(--flip-ring-card-width,5.5rem)] p-0"
              // The first ring, laid out by the browser until the first paint. The values never change,
              // so React never writes them again over the ones painted after it.
              style={
                {
                  zIndex: pose.layer,
                  "--flip-ring-near": pose.near.toFixed(3),
                  transform: `translate(-50%,-50%) translate(calc(${pose.across.toFixed(4)} * var(--flip-ring-radius)), calc(${pose.down.toFixed(4)} * var(--flip-ring-radius))) rotate(${pose.lean.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`,
                } as CSSProperties
              }
            >
              <a
                href={href}
                target={target}
                rel={rel}
                draggable={false}
                className="group/link focus-visible:outline-ring relative block rounded-md text-inherit no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
                onFocus={() => {
                  // A card reached with the keyboard turns to 12 o'clock. One pressed waits for the click.
                  if (!press.current) spinTo(index, true);
                }}
                onClick={(event) => {
                  // A click on a card away from 12 o'clock turns it there first. The keyboard,
                  // which brought it there on focus, and clicks with modifier keys follow the link.
                  if (event.detail === 0 || !isPlainPress(event) || index === currentRef.current) return;
                  event.preventDefault();
                  spinTo(index);
                }}
              >
                <span className="bg-card border-border relative block rounded-md border p-1 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_20px_-8px_rgb(0_0_0/0.25)] transition-[scale,box-shadow] duration-150 ease-out group-hover/card:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_14px_28px_-10px_rgb(0_0_0/0.32)] group-active/card:scale-[0.97] group-data-[dragging]/ring:scale-100 motion-reduce:transition-none">
                  <span className="bg-muted relative block aspect-[4/3] overflow-hidden rounded-sm [&>*]:pointer-events-none [&>*]:size-full [&>*]:object-cover">
                    {image}
                  </span>
                  {/* The back of the card, shown on every card at once while the ring turns them over. */}
                  <span
                    aria-hidden="true"
                    className="bg-card border-border absolute -inset-px hidden rounded-md border bg-[radial-gradient(circle,var(--muted-foreground)_1px,transparent_1.5px)] bg-[length:6px_6px] bg-center group-data-[flipped]/ring:block"
                  />
                </span>
                <span className="absolute top-full left-1/2 mt-1.5 block max-w-[10rem] -translate-x-1/2 truncate text-[0.6875rem] leading-4 font-medium whitespace-nowrap opacity-[var(--flip-ring-near,0)] group-hover/card:opacity-100 group-focus-visible/link:opacity-100 group-data-[flipped]/ring:invisible">
                  {title}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <span
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute inset-0 grid place-items-center font-mono text-xs tabular-nums"
      >
        {pad(current + 1)} / {pad(count)}
      </span>
    </nav>
  );
}
