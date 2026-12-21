"use client";

import { animate, cancelFrame, frame, motionValue } from "motion";
import { useReducedMotion, type Transition } from "motion/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type HTMLAttributeAnchorTarget,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

export interface TickDialItem {
  id: string;
  title: string;
  href: string;
  /** A short line under the title, such as the kind of work and a year. */
  meta?: string;
  /** The picture shown beside the dial while this item is current. It fills the stage. */
  image?: ReactNode;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface TickDialProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: TickDialItem[];
  /** The item the dial starts on. */
  defaultIndex?: number;
  /** Called when the dial is turned to another item. */
  onIndexChange?: (index: number) => void;
  ariaLabel?: string;
}

/** Degrees between one item and the next on the rim. */
const STEP = 12;
/** How much each item fades for each place it sits from the current one. */
const FADE = 0.26;
/** Pointer travel before a press becomes a drag, so a click still picks an item. */
const DRAG_SLOP = 4;
/** Scrolling this far turns the dial one item. A mouse wheel's notch is about 100 pixels. */
const WHEEL_STEP = 40;
/** How strongly the dial catches on each item while it is dragged, from 0 to 1. */
const NOTCH = 0.45;

/** A spring named by how long it takes and how much it bounces, from 0 for none. */
function spring(response: number, bounce = 0): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency * (1 - bounce) };
}
/** Stiff, with a little overshoot: each turn clicks into place instead of gliding there. */
const DETENT = spring(0.26, 0.3);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Lingers on whole numbers and hurries between them, like a dial with notches. */
function notch(at: number) {
  const past = at - Math.round(at);
  return at - (Math.sin(past * 2 * Math.PI) / (2 * Math.PI)) * NOTCH;
}

/** Past either end the dial follows less and less, and never by more than about an item. */
function resist(at: number, last: number) {
  const inside = clamp(at, 0, last);
  const past = at - inside;
  return inside + (past * 0.55) / (1 + 0.55 * Math.abs(past));
}

/** Places one label. `distance` is how many items it sits from the current one. */
function labelStyle(distance: number) {
  const opacity = clamp(1 - Math.abs(distance) * FADE, 0, 1);
  return { transform: `rotate(${(distance * STEP).toFixed(3)}deg)`, opacity: opacity.toFixed(3) };
}

/** Shows one picture. Only the current one, and the next while the dial is between them. */
function pictureStyle(distance: number) {
  const away = Math.min(1, Math.abs(distance));
  return { opacity: (1 - away).toFixed(3), transform: `scale(${(1 + away * 0.06).toFixed(4)})` };
}

/** Whether a press should be left to the browser: modifier keys and other buttons. */
const isPlainPress = (event: MouseEvent | PointerEvent) =>
  event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

export function TickDial({
  items,
  defaultIndex = 0,
  onIndexChange,
  ariaLabel = "Projects",
  className,
  onKeyDown,
  ...props
}: TickDialProps) {
  const count = items.length;
  const last = Math.max(0, count - 1);
  const order = items.map(({ id }) => id).join();
  const reducedMotion = useReducedMotion() ?? false;

  /** Where the dial started. The first paint is laid out from it, and it never changes after. */
  const [initial] = useState(() => clamp(Math.round(defaultIndex), 0, last));
  /** The item the dial is on, or heading to. */
  const [current, setCurrent] = useState(initial);
  const [position] = useState(() => motionValue(initial));
  const target = useRef(initial);
  /** The item last reported to `onIndexChange`. A drag passes items without reporting them. */
  const reported = useRef(initial);
  /** Names each link by its title alone, and describes it by its meta line. */
  const labelId = useId();

  const dialRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const pawlRef = useRef<HTMLSpanElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const press = useRef<{
    id: number;
    y: number;
    from: number;
    /** Items per pixel of pointer travel. */
    rate: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const wheel = useRef({ travel: 0 });
  /** When the pointer last went down on the dial, so the focus a press brings is told apart. */
  const pressedAt = useRef(-Infinity);
  const reducedRef = useRef(reducedMotion);
  /** Set while the keyboard turns the dial, so the pawl does not kick for a turn that is not shown. */
  const still = useRef(false);
  useLayoutEffect(() => {
    reducedRef.current = reducedMotion;
  });
  const hasStage = items.some(({ image }) => image !== undefined && image !== null);

  /**
   * Turns the dial to an item: at once, or on the detent spring from wherever it is now. The
   * keyboard and screen readers turn it at once, since keys are pressed many times in a row.
   */
  const turnTo = (index: number, velocity = position.getVelocity(), instant = false) => {
    const next = clamp(index, 0, last);
    target.current = next;
    setCurrent(next);
    if (reducedMotion || instant) {
      still.current = true;
      position.jump(next);
      still.current = false;
    } else animate(position, next, { ...DETENT, velocity: clamp(velocity, -24, 24) });
    if (next !== reported.current) {
      reported.current = next;
      onIndexChange?.(next);
    }
  };
  const turnToRef = useRef(turnTo);
  useLayoutEffect(() => {
    turnToRef.current = turnTo;
  });

  // Paints the labels, the ticks and the pictures from the dial's position on every frame.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let lastTick = Math.round(position.get());
    const paint = () => {
      const at = position.get();
      for (let index = 0; index < list.children.length; index += 1) {
        const label = list.children[index] as HTMLElement;
        const style = labelStyle(index - at);
        label.style.transform = style.transform;
        label.style.opacity = style.opacity;
        // Out of sight, a label cannot be pressed, but a screen reader still finds it.
        label.style.pointerEvents = Number(style.opacity) < 0.05 ? "none" : "";
      }
      if (ringRef.current) ringRef.current.style.transform = `rotate(${(-at * STEP).toFixed(3)}deg)`;
      const pictures = stageRef.current?.querySelectorAll<HTMLElement>("[data-picture]") ?? [];
      pictures.forEach((picture, index) => {
        const style = pictureStyle(index - at);
        picture.style.opacity = style.opacity;
        picture.style.transform = style.transform;
      });
    };
    const kick = () => {
      const tick = Math.round(position.get());
      if (tick === lastTick) return;
      lastTick = tick;
      // The pawl gives a little as each tick passes it.
      const pawl = pawlRef.current;
      if (pawl && !reducedRef.current && !still.current)
        animate(pawl, { x: [-3, 0] }, { duration: 0.16, ease: [0.2, 0, 0, 1] });
    };
    paint();
    const stopPaint = position.on("change", () => frame.render(paint));
    const stopKick = position.on("change", kick);
    return () => {
      stopPaint();
      stopKick();
      cancelFrame(paint);
    };
    // Labels that change places get their first-paint styles back from React, so they are painted again.
  }, [position, order]);

  // Fewer items than the dial was on: it turns back to the last one.
  useEffect(() => {
    if (target.current > last) turnToRef.current(last, 0);
  }, [last]);

  useEffect(() => () => position.stop(), [position]);

  // Scrolling over the dial turns it an item at a time. At either end, the page scrolls on.
  useEffect(() => {
    const dial = dialRef.current;
    if (!dial) return;
    let quiet: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
      const forward = delta > 0;
      if (forward ? target.current >= last : target.current <= 0) {
        wheel.current.travel = 0;
        return;
      }
      event.preventDefault();
      // A change of direction starts again from nothing.
      if (Math.sign(wheel.current.travel) !== Math.sign(delta)) wheel.current.travel = 0;
      wheel.current.travel += delta;
      clearTimeout(quiet);
      quiet = setTimeout(() => (wheel.current.travel = 0), 200);
      if (Math.abs(wheel.current.travel) < WHEEL_STEP) return;
      wheel.current.travel = 0;
      turnToRef.current(target.current + (forward ? 1 : -1));
    };
    dial.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      dial.removeEventListener("wheel", onWheel);
      clearTimeout(quiet);
    };
  }, [last]);

  const links = () => [...(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? [])];

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!listRef.current?.contains(event.target as Node)) return;
    // From where the dial is heading, so keys pressed in a row each count.
    const from = target.current;
    let next: number;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = from + 1;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = from - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key.length === 1 && event.key.trim()) {
      // The next item whose title starts with the letter typed, going round.
      const key = event.key.toLocaleLowerCase();
      const found = Array.from({ length: count }, (_, step) => (from + 1 + step) % count).find((index) =>
        items[index].title.toLocaleLowerCase().startsWith(key),
      );
      if (found === undefined) return;
      next = found;
    } else return;
    event.preventDefault();
    next = clamp(next, 0, last);
    if (next !== from) turnTo(next, 0, true);
    links()[next]?.focus({ preventScroll: true });
  };

  const endPress = (event: PointerEvent<HTMLDivElement>, flung: boolean) => {
    const held = press.current;
    if (!held || held.id !== event.pointerId) return;
    press.current = null;
    if (!held.dragging) return;
    delete event.currentTarget.dataset.dragging;
    const velocity = flung ? position.getVelocity() : 0;
    // A flick carries the dial a little further, then it clicks into the nearest notch.
    turnTo(Math.round(position.get() + clamp(velocity, -24, 24) * 0.12), velocity);
  };

  if (count === 0) return null;

  const firstRing = `rotate(${(-initial * STEP).toFixed(3)}deg)`;

  return (
    <nav
      aria-label={ariaLabel}
      data-tick-dial=""
      className={["text-foreground @container relative h-96 w-full", className].filter(Boolean).join(" ")}
      onKeyDown={handleKeyDown}
      {...props}
    >
      <div
        className={[
          "grid h-full gap-3",
          hasStage
            ? "grid-rows-[minmax(0,2fr)_minmax(0,3fr)] @lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @lg:grid-rows-1"
            : "grid-rows-1",
        ].join(" ")}
      >
        <div
          ref={dialRef}
          data-dial=""
          className="[container-type:size] relative min-h-0 min-w-0 cursor-grab touch-none overflow-hidden select-none data-[dragging]:cursor-grabbing"
          style={
            {
              // The rim's radius, and how far in from the left the labels start. The pivot sits off the edge.
              "--tick-dial-r": "var(--tick-dial-radius, max(9rem, 56cqh))",
              "--tick-dial-inset": "2.75rem",
            } as CSSProperties
          }
          onPointerDown={(event) => {
            suppressClick.current = false;
            pressedAt.current = performance.now();
            if (!isPlainPress(event) || press.current) return;
            const radius = (ringRef.current?.offsetWidth ?? 0) / 2;
            press.current = {
              id: event.pointerId,
              y: event.clientY,
              from: position.get(),
              rate: 1 / (radius > 0 ? (radius * STEP * Math.PI) / 180 : 40),
              dragging: false,
            };
          }}
          onPointerMove={(event) => {
            const held = press.current;
            if (!held || held.id !== event.pointerId) return;
            const dy = event.clientY - held.y;
            if (!held.dragging) {
              if (Math.abs(dy) < DRAG_SLOP) return;
              // The button may have been let go outside the window.
              if (event.buttons === 0) {
                press.current = null;
                return;
              }
              event.currentTarget.setPointerCapture?.(event.pointerId);
              event.currentTarget.dataset.dragging = "";
              held.dragging = true;
              suppressClick.current = true;
              // Caught from where it is, even mid-turn.
              position.stop();
              held.from = position.get();
              held.y = event.clientY;
              return;
            }
            // Pulling the rim up brings the next item round.
            const at = resist(notch(held.from - dy * held.rate), last);
            position.set(at);
            const near = clamp(Math.round(at), 0, last);
            if (near !== target.current) {
              target.current = near;
              setCurrent(near);
            }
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
          {/* The scale: a fine tick every third of a step from the first item to the last, turning with
              the labels and fading off towards the top and bottom. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(transparent,#000_30%,#000_70%,transparent)]"
          >
            <div
              ref={ringRef}
              className="absolute top-[calc(50%-var(--tick-dial-r))] left-[calc(var(--tick-dial-inset)-2*var(--tick-dial-r))] size-[calc(2*var(--tick-dial-r))] rounded-full opacity-35"
              style={{
                transform: firstRing,
                backgroundImage: `repeating-conic-gradient(from 89.6deg, currentColor 0deg 0.8deg, transparent 0.8deg ${STEP / 3}deg)`,
                maskImage: `radial-gradient(closest-side, transparent calc(100% - 1.25rem), #000 calc(100% - 1.25rem) calc(100% - 1rem), transparent calc(100% - 1rem)), conic-gradient(from 89.5deg, #000 0deg ${last * STEP + 1}deg, transparent 0deg)`,
                maskComposite: "intersect",
              }}
            />
          </div>
          {/* The pawl the dial clicks against. */}
          <span
            ref={pawlRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[calc(var(--tick-dial-inset)-2rem)] -mt-[3px] size-1.5 rounded-full bg-current"
          />
          <ol ref={listRef} className="absolute inset-0 m-0 list-none p-0">
            {items.map(({ id, title, meta, href, target: linkTarget, rel }, index) => {
              // Where each label sits before the first paint. It never changes with the position, so
              // React never writes it again over what is painted.
              const first = labelStyle(index - initial);
              const isCurrent = index === current;
              return (
                <li
                  key={id}
                  className="absolute top-1/2 left-[calc(var(--tick-dial-inset)-var(--tick-dial-r))] m-0 size-0 origin-top-left p-0"
                  style={{ transform: first.transform, opacity: first.opacity }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-[calc(var(--tick-dial-r)-1.25rem)] h-0.5 w-2.5 -translate-y-1/2 bg-current"
                  />
                  <a
                    href={href}
                    target={linkTarget}
                    rel={rel}
                    aria-current={isCurrent ? "true" : undefined}
                    aria-labelledby={meta ? `${labelId}-title-${index}` : undefined}
                    aria-describedby={meta ? `${labelId}-meta-${index}` : undefined}
                    tabIndex={isCurrent ? 0 : -1}
                    draggable={false}
                    className="group/label focus-visible:outline-ring absolute top-0 left-(--tick-dial-r) block w-max max-w-[calc(100cqw-var(--tick-dial-inset)-0.75rem)] -translate-y-1/2 rounded-sm py-1 pr-2 text-inherit no-underline outline-none focus-visible:outline-2"
                    onFocus={() => {
                      // A screen reader moving to another label turns the dial to it. A press does that on
                      // click instead, so a tap on another label turns the dial and does not open it.
                      if (performance.now() - pressedAt.current < 1000 || index === target.current) return;
                      turnTo(index, 0, true);
                    }}
                    onClick={(event) => {
                      if (event.defaultPrevented || !isPlainPress(event)) return;
                      // The current item opens. Pressing another turns the dial to it first; from the
                      // keyboard or a screen reader, where there is no pointer, every link opens.
                      if (index === target.current || event.detail === 0) return;
                      event.preventDefault();
                      turnTo(index);
                    }}
                  >
                    <span
                      id={`${labelId}-title-${index}`}
                      className="block truncate text-sm leading-5 font-medium decoration-1 underline-offset-2 group-hover/label:underline group-active/label:opacity-60"
                    >
                      {title}
                    </span>
                    {meta && (
                      <span
                        id={`${labelId}-meta-${index}`}
                        className="text-muted-foreground block truncate text-xs leading-4"
                      >
                        {meta}
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
        {hasStage && (
          <div
            ref={stageRef}
            aria-hidden="true"
            className="bg-muted relative order-first min-h-0 overflow-hidden rounded-md @lg:order-none"
          >
            {items.map(({ id, image }, index) => {
              const first = pictureStyle(index - initial);
              return (
                <span
                  key={id}
                  data-picture=""
                  className="absolute inset-0 block motion-reduce:transition-opacity motion-reduce:duration-150 [&>*]:pointer-events-none [&>*]:size-full [&>*]:object-cover"
                  style={{ opacity: first.opacity, transform: first.transform }}
                >
                  {image}
                </span>
              );
            })}
            <span className="bg-background/90 absolute bottom-2 left-2 rounded-sm px-1.5 font-mono text-xs leading-5 tabular-nums">
              {String(current + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>
    </nav>
  );
}
