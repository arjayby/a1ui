"use client";

import { spring as springCurve, type KeyframeGenerator } from "motion";
import { motion, useReducedMotion, type Transition, type Variants } from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributeAnchorTarget,
  type ReactNode,
} from "react";

export interface CardVortexItem {
  id: string;
  title: string;
  href: string;
  image?: ReactNode;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface CardVortexProps {
  /** The trigger. Any element works; use a button or link so the keyboard can reach it. */
  children: ReactNode;
  items: CardVortexItem[];
  /** Distance from the trigger's center to each card's center, in pixels. */
  radius?: number;
  /** Angle of the first card in degrees. -90 is straight up; cards continue clockwise. */
  startAngle?: number;
  /** The direction each card first heads in, in degrees clockwise of its final position. */
  fromAngle?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

const cardVortexTheme = {
  "--card-vortex-card": "var(--muted, var(--background))",
  "--card-vortex-image": "color-mix(in oklab, var(--background) 92%, var(--foreground))",
  "--card-vortex-border": "var(--border)",
  "--card-vortex-foreground": "var(--foreground)",
  "--card-vortex-accent": "var(--ring, var(--foreground))",
  "--card-vortex-shadow": "0 1px 2px rgb(0 0 0 / 0.06), 0 12px 28px -10px rgb(0 0 0 / 0.28)",
} as CSSProperties;

const CLOSE_DELAY = 140;
/** Below this the titles get too small to read and the cards too small to tap. */
const MIN_FIT = 0.75;
/** Room kept between the ring and the edge it fits inside, in pixels. */
const EDGE = 8;
const FOCUSABLE = "a[href],button:not([disabled]),[tabindex]:not([tabindex='-1'])";

// A card lifts under the pointer or keyboard focus and dips the moment it is pressed.
// Nothing here carries momentum, so both springs are critically damped; each one starts
// from the scale on screen, so a press during the lift, or a release, never jumps. They are
// named by response time and written as stiffness and damping, because Motion drops velocity on
// time-defined springs and these are retargeted mid-flight all the time.
function spring(response: number): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency };
}
const LIFT = spring(0.24);
const PRESS = spring(0.12);
const surfaceVariants: Variants = {
  hover: { scale: 1.05 },
  // Tab is pressed many times in a row, so a focused card is lifted at once.
  focus: { scale: 1.05, transition: { duration: 0 } },
  press: { scale: 0.98, transition: PRESS },
};
const iconVariants: Variants = { hover: { scale: 1.1 } };
// With reduced motion nothing changes size: a press dims the card instead.
const stillSurfaceVariants: Variants = { press: { opacity: 0.8, transition: { duration: 0.1 } } };

// Both ways a card flies are critically damped too.
const FLY_OUT = { stiffness: 560, damping: 48 };
const FLY_HOME = { stiffness: 760, damping: 56 };
/** With reduced motion the cards fade in place over this long, in milliseconds. */
const FADE = 150;
/** The time between the points a flight is drawn through, in milliseconds. */
const FLIGHT_STEP = 1000 / 60;

interface Layout {
  fit: number;
  reach: number;
  offsetX: number;
  offsetY: number;
  cardWidth: number;
}

interface Geometry extends Omit<Layout, "reach"> {
  angle: number;
  radius: number;
  fromAngle: number;
  reducedMotion: boolean;
}

/** A card on its way: the browser's animation, and the curve that says how far along it is. */
interface Flight {
  animation: Animation;
  delay: number;
  /** Progress at each step of the flight, from where it started to where it ends. */
  points: number[];
  /** Progress, and its speed, a number of milliseconds after setting off. */
  at: (elapsed: number) => { value: number; velocity: number };
}

/**
 * Where a card is `p` of the way from the trigger's center to its place on the ring. It leaves
 * heading for a neighbouring position and curves round to its own, growing from a dot and fading
 * in as it goes. The card itself is centered by its `translate`, so this holds only lengths.
 */
function pose(p: number, geometry: Geometry) {
  const { angle, radius, fromAngle, fit, offsetX, offsetY, cardWidth, reducedMotion } = geometry;
  const shown = Math.max(0, p);
  const travel = reducedMotion ? 1 : p;
  const theta = ((angle + fromAngle * (1 - travel)) * Math.PI) / 180;
  const distance = radius * fit * travel;
  // When the ring is moved away from an edge, its center slides there from the trigger.
  const x = offsetX * travel + Math.cos(theta) * distance;
  const y = offsetY * travel + Math.sin(theta) * distance;
  // A card is a single pixel wide at the center and full size on the ring.
  const dot = 1 / Math.max(1, cardWidth);
  const scale = reducedMotion ? fit : Math.max(dot, fit * Math.min(1, shown));
  return {
    transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(4)})`,
    opacity: Math.min(1, shown).toFixed(3),
  };
}

/** Plans a flight from `from`, at the speed the card already has, to `target`. */
function plan(
  from: number,
  velocity: number,
  target: number,
  reducedMotion: boolean,
): Pick<Flight, "points" | "at"> {
  if (reducedMotion) {
    const at = (elapsed: number) => ({
      value: from + (target - from) * Math.min(1, elapsed / FADE),
      velocity: 0,
    });
    return { points: Array.from({ length: 10 }, (_, step) => at((step * FADE) / 9).value), at };
  }
  const curve: KeyframeGenerator<number> = springCurve({
    ...(target ? FLY_OUT : FLY_HOME),
    keyframes: [from, target],
    velocity,
  });
  const points = [from];
  for (let step = 1; step < 120; step++) {
    const { value, done } = curve.next(step * FLIGHT_STEP);
    points.push(done ? target : value);
    if (done) break;
  }
  return {
    points,
    at: (elapsed) => ({
      value: curve.next(elapsed).value,
      velocity: curve.velocity?.(elapsed) ?? 0,
    }),
  };
}

/** How far to move a ring centered at `center` so `extent` either side of it stays between `start` and `end`. */
function shiftInto(center: number, extent: number, start: number, end: number) {
  if (end - start <= extent * 2) return (start + end) / 2 - center;
  return Math.min(Math.max(center, start + extent), end - extent) - center;
}

function VortexCard({
  item,
  index,
  count,
  open,
  instant,
  geometry,
}: {
  item: CardVortexItem;
  index: number;
  count: number;
  open: boolean;
  /** The keyboard opened or closed the ring, so the card is placed or hidden at once. */
  instant: boolean;
  geometry: Geometry;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const geometryRef = useRef(geometry);
  /** Where the card is while it rests, and the speed it had if its flight was cut short. */
  const restRef = useRef({ value: 0, velocity: 0 });
  const flightRef = useRef<Flight | null>(null);
  const { angle, radius, fromAngle, fit, offsetX, offsetY, cardWidth, reducedMotion } = geometry;

  /** Puts the card somewhere at once and leaves it there. */
  const place = useCallback((value: number, velocity = 0) => {
    const element = ref.current;
    restRef.current = { value, velocity };
    if (element) {
      Object.assign(element.style, pose(value, geometryRef.current));
      element.style.visibility = value > 0.005 ? "visible" : "hidden";
    }
    // Only now, so the card is never seen without a place.
    flightRef.current?.animation.cancel();
    flightRef.current = null;
  }, []);

  /** Stops the card where it is on screen, keeping its speed for whatever moves it next. */
  const hold = useCallback(() => {
    const flight = flightRef.current;
    if (!flight) return;
    const elapsed = Number(flight.animation.currentTime ?? 0) - flight.delay;
    const { value, velocity } = elapsed > 0 ? flight.at(elapsed) : { value: flight.points[0], velocity: 0 };
    place(value, velocity);
  }, [place]);

  // The whole flight is handed to the browser as keyframes, which can play them away from the main
  // thread. So the cards keep moving while the page is busy, such as drawing what the cards show.
  const fly = useCallback(
    (target: number, delay: number) => {
      const element = ref.current;
      const { value, velocity } = restRef.current;
      if (!element?.animate || (value === target && velocity === 0)) return place(target);
      const { points, at } = plan(value, velocity, target, geometryRef.current.reducedMotion);
      const duration = geometryRef.current.reducedMotion ? FADE : (points.length - 1) * FLIGHT_STEP;
      element.style.visibility = "visible";
      const animation = element.animate(
        points.map((point) => pose(point, geometryRef.current)),
        { duration, delay, easing: "linear", fill: "both" },
      );
      flightRef.current = { animation, delay, points, at };
      animation.onfinish = () => {
        if (flightRef.current?.animation === animation) place(target);
      };
    },
    [place],
  );

  useLayoutEffect(() => {
    geometryRef.current = {
      angle,
      radius,
      fromAngle,
      fit,
      offsetX,
      offsetY,
      cardWidth,
      reducedMotion,
    };
    // Titles sit at the top of each card, so lower cards stack above higher ones.
    if (ref.current) {
      ref.current.style.zIndex = String(Math.round((Math.sin((angle * Math.PI) / 180) + 1) * 10) + 1);
    }
    const flight = flightRef.current;
    if (!flight) return place(restRef.current.value, restRef.current.velocity);
    // The ring moved or resized under a card in flight: same moment, new path.
    (flight.animation.effect as KeyframeEffect).setKeyframes(
      flight.points.map((point) => pose(point, geometryRef.current)),
    );
  }, [angle, radius, fromAngle, fit, offsetX, offsetY, cardWidth, reducedMotion, place]);

  useEffect(() => {
    // Cards enter one after another and leave in reverse order. Only a card at rest waits
    // its turn: one that is already moving turns round at once, so it never stalls.
    const target = open ? 1 : 0;
    if (instant) {
      place(target);
      return;
    }
    const { value } = restRef.current;
    const fromRest = open ? value <= 0.001 : value >= 0.999;
    fly(target, fromRest && !reducedMotion ? (open ? index * 20 : (count - 1 - index) * 10) : 0);
    // Whatever comes next starts from where the card is now.
    return hold;
  }, [open, instant, index, count, reducedMotion, place, fly, hold]);

  // The link names the gestures; the surface and the icon inside it answer them. Motion
  // has nothing to animate on the link itself, so its transform stays with the flight above.
  return (
    <motion.a
      ref={ref}
      href={item.href}
      target={item.target}
      rel={item.rel}
      data-card-vortex-card=""
      whileHover="hover"
      whileFocus="focus"
      whileTap="press"
      className={[
        "group/card invisible absolute top-1/2 left-1/2 block w-[var(--card-vortex-card-width,9.5rem)] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform outline-none hover:z-30! focus-visible:z-30!",
        open ? "" : "pointer-events-none",
      ].join(" ")}
      draggable={false}
    >
      <motion.span
        data-card-vortex-surface=""
        variants={reducedMotion ? stillSurfaceVariants : surfaceVariants}
        transition={reducedMotion ? { duration: 0.1 } : LIFT}
        className="block rounded-[calc(var(--radius,0.5rem)+2px)] border border-[var(--card-vortex-border)] bg-[var(--card-vortex-card)] p-1 text-[var(--card-vortex-foreground)] [box-shadow:var(--card-vortex-shadow)] group-focus-visible/card:outline-2 group-focus-visible/card:outline-offset-2 group-focus-visible/card:outline-[var(--card-vortex-accent)]"
      >
        <span className="flex h-6 items-center justify-between gap-2 px-1.5">
          <span className="truncate text-xs leading-none font-medium">{item.title}</span>
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            variants={reducedMotion ? undefined : iconVariants}
            transition={LIFT}
            className="size-3 shrink-0"
          >
            <path d="M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9" />
          </motion.svg>
        </span>
        <span className="relative mt-1 block h-[var(--card-vortex-image-height,5rem)] overflow-hidden rounded-[var(--radius,0.5rem)] bg-[var(--card-vortex-image)]">
          {item.image}
        </span>
      </motion.span>
    </motion.a>
  );
}

export function CardVortex({
  children,
  items,
  radius = 165,
  startAngle = -90,
  fromAngle = 45,
  open: controlledOpen,
  onOpenChange,
  ariaLabel = "Related pages",
  className,
  style,
}: CardVortexProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchWasOpen = useRef<boolean | null>(null);
  const skipFocusOpen = useRef(false);
  const navId = useId();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  /** Whether the keyboard made the last change, so the ring opens or closes without the vortex. */
  const [instant, setInstant] = useState(false);
  const [layout, setLayout] = useState<Layout>({
    fit: 1,
    reach: 0,
    offsetX: 0,
    offsetY: 0,
    cardWidth: 0,
  });
  const reducedMotion = useReducedMotion() ?? false;
  const open = controlledOpen ?? uncontrolledOpen;

  // Fit the ring inside the viewport, or inside a [data-card-vortex-boundary] ancestor.
  // It scales down only as far as it must to fit at all, then moves its center away
  // from any edge it would still cross, so the cards stay readable near an edge.
  const measure = useCallback(() => {
    const root = rootRef.current;
    const card = root?.querySelector<HTMLElement>("[data-card-vortex-card]");
    if (!root || !card) return;
    const bounds = root.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const area = root.closest("[data-card-vortex-boundary]")?.getBoundingClientRect() ?? {
      left: 0,
      top: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
    };
    const left = area.left + EDGE;
    const right = area.right - EDGE;
    const top = area.top + EDGE;
    const bottom = area.bottom - EDGE;
    const cardWidth = card.offsetWidth;
    const halfWidth = cardWidth / 2;
    const halfHeight = card.offsetHeight / 2;
    const fit = Math.max(
      MIN_FIT,
      Math.min(1, (right - left) / (2 * (radius + halfWidth)), (bottom - top) / (2 * (radius + halfHeight))),
    );
    const next: Layout = {
      fit,
      reach: Math.round(fit * (radius + Math.hypot(halfWidth, halfHeight))),
      offsetX: Math.round(shiftInto(x, fit * (radius + halfWidth), left, right)),
      offsetY: Math.round(shiftInto(y, fit * (radius + halfHeight), top, bottom)),
      cardWidth,
    };
    setLayout((current) =>
      Math.abs(current.fit - next.fit) < 0.001 &&
      current.reach === next.reach &&
      current.offsetX === next.offsetX &&
      current.offsetY === next.offsetY &&
      current.cardWidth === next.cardWidth
        ? current
        : next,
    );
  }, [radius]);

  const setOpen = useCallback(
    (next: boolean, keyboard = false) => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      setInstant(keyboard);
      setUncontrolledOpen(next);
      if (next !== open) onOpenChange?.(next);
    },
    [onOpenChange, open],
  );

  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
  };

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Measure before the browser paints, so the first frame of the cards already uses it.
  useLayoutEffect(() => {
    if (open) measure();
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("resize", measure);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [open, measure, setOpen]);

  // Tell assistive technology that the trigger opens the cards' nav.
  useEffect(() => {
    const control = triggerRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    if (!control) return;
    control.setAttribute("aria-expanded", String(open));
    control.setAttribute("aria-controls", navId);
    return () => {
      control.removeAttribute("aria-expanded");
      control.removeAttribute("aria-controls");
    };
  }, [open, navId]);

  if (items.length === 0) return <>{children}</>;

  return (
    <div
      ref={rootRef}
      data-card-vortex=""
      data-state={open ? "open" : "closed"}
      className={["relative inline-flex", open ? "z-[var(--card-vortex-z,40)]" : "", className]
        .filter(Boolean)
        .join(" ")}
      style={{ ...cardVortexTheme, ...style }}
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") cancelClose();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") scheduleClose();
      }}
      onFocus={(event) => {
        if (skipFocusOpen.current) return;
        let keyboard = true;
        try {
          keyboard = event.target.matches(":focus-visible");
        } catch {
          // Older engines without :focus-visible open on any focus.
        }
        if (keyboard) setOpen(true, true);
      }}
      onBlur={(event) => {
        const root = event.currentTarget;
        // A press outside has already closed it, and that close keeps its animation.
        if (!open || root.contains(event.relatedTarget)) return;
        // Focus that leaves for somewhere else on the page went there by the keyboard.
        if (!root.matches(":hover")) setOpen(false, event.relatedTarget !== null);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        // Return focus to the trigger without that focus opening the ring again.
        if (!triggerRef.current?.contains(document.activeElement)) {
          skipFocusOpen.current = true;
          triggerRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
          skipFocusOpen.current = false;
        }
        setOpen(false, true);
      }}
    >
      {/* Covers the ring while it is open so the pointer can cross the gaps between
          cards. A press on it, between the cards, closes the ring. */}
      <span
        aria-hidden="true"
        data-card-vortex-area=""
        className={["absolute top-1/2 left-1/2 rounded-full", open ? "" : "pointer-events-none"].join(" ")}
        style={{
          width: layout.reach * 2,
          height: layout.reach * 2,
          transform: `translate(-50%,-50%) translate(${layout.offsetX}px,${layout.offsetY}px)`,
        }}
        onPointerDown={() => setOpen(false)}
      />
      <div
        ref={triggerRef}
        data-card-vortex-trigger=""
        className="relative inline-flex"
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") setOpen(true);
        }}
        onPointerDown={(event) => {
          touchWasOpen.current = event.pointerType === "touch" ? open : null;
        }}
        onClick={(event) => {
          // A tap toggles. Focus from the same tap may already have opened it.
          const wasOpen = touchWasOpen.current;
          touchWasOpen.current = null;
          if (wasOpen === null) return;
          // The first tap on a link trigger opens the ring; the next one follows the link.
          if (!wasOpen) event.preventDefault();
          setOpen(!wasOpen);
        }}
      >
        {children}
      </div>
      <nav id={navId} aria-label={ariaLabel} className="absolute top-1/2 left-1/2 size-0">
        {items.map((item, index) => (
          <VortexCard
            key={item.id}
            item={item}
            index={index}
            count={items.length}
            open={open}
            instant={instant}
            geometry={{
              fit: layout.fit,
              offsetX: layout.offsetX,
              offsetY: layout.offsetY,
              cardWidth: layout.cardWidth,
              angle: startAngle + (index * 360) / items.length,
              radius,
              fromAngle,
              reducedMotion,
            }}
          />
        ))}
      </nav>
    </div>
  );
}
