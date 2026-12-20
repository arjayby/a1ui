"use client";

import { animate, cancelFrame, frame, motionValue, type MotionValue } from "motion";
import { useReducedMotion, type Transition } from "motion/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type HTMLAttributeAnchorTarget,
  type PointerEvent,
} from "react";

export interface ThreadIndexItem {
  id: string;
  label: string;
  /** Where the label links to. Without one it is plain text that still lights up its threads. */
  href?: string;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface ThreadIndexProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  /** The list on the left. */
  from: ThreadIndexItem[];
  /** The list on the right. */
  to: ThreadIndexItem[];
  /** Which labels belong together, as pairs of a left id and a right id. */
  threads: readonly (readonly [from: string, to: string])[];
  fromLabel?: string;
  toLabel?: string;
  /** Says what a label is tied to, for screen readers. */
  describe?: (labels: string[]) => string;
  ariaLabel?: string;
}

type Side = "from" | "to";

interface Thread {
  key: string;
  from: string;
  to: string;
  /** How far the string is pulled off its line, in pixels, and how far along it, from 0 to 1. */
  pull: MotionValue<number>;
  at: MotionValue<number>;
}

interface Line {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A string rings about seven times a second and dies away within one. */
const RING: Transition = { type: "spring", stiffness: 2200, damping: 11, restDelta: 0.1, restSpeed: 4 };
/** The place it was plucked travels back to the middle, where a ringing string swings widest. */
const CENTER: Transition = { type: "spring", stiffness: 300, damping: 35, restDelta: 0.001 };
/** How far the middle of a string can be pulled before it slips off the pointer, in pixels. */
const SLACK = 30;
/** The kick a string gets when its label is pointed at, in pixels a second. */
const KICK = 160;
/** How softly the string bends at the pointer: 0 is a sharp corner. */
const BEND = 0.4;

const describeThreads = (labels: string[]) => `Tied to ${labels.join(", ")}`;
const slackAt = (at: number) => SLACK * Math.sin(Math.PI * at);

/** Whether focus arrived from the keyboard. Browsers without the selector count every focus. */
function isFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** A string between two points that passes exactly through the point it is pulled to. */
function stringPath({ x0, y0, x1, y1 }: Line, at: number, pull: number) {
  const [width, height] = [x1 - x0, y1 - y0];
  const [x, y] = [x0 + width * at, y0 + height * at + pull];
  const before = at * BEND;
  const after = (1 - at) * BEND;
  const point = (px: number, py: number) => `${px.toFixed(2)} ${py.toFixed(2)}`;
  return `M${point(x0, y0)}Q${point(x - width * before, y - height * before)} ${point(x, y)}Q${point(x + width * after, y + height * after)} ${point(x1, y1)}`;
}

export function ThreadIndex({
  from,
  to,
  threads,
  fromLabel,
  toLabel,
  describe = describeThreads,
  ariaLabel = "Index",
  className,
  onPointerMove,
  onPointerLeave,
  ...props
}: ThreadIndexProps) {
  const rootRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const baseId = useId();
  const [active, setActive] = useState<{ side: Side; id: string } | null>(null);

  // Pairs that name a label that isn't there are dropped, and so are repeats.
  const known = (items: ThreadIndexItem[], id: string) => items.some((item) => item.id === id);
  const order = JSON.stringify([
    from.map(({ id }) => id),
    to.map(({ id }) => id),
    threads.filter(([start, end]) => known(from, start) && known(to, end)),
  ]);
  const strings = useMemo<Thread[]>(() => {
    const pairs = new Map((JSON.parse(order)[2] as [string, string][]).map((pair) => [pair.join("→"), pair]));
    return [...pairs].map(([key, [start, end]]) => ({
      key,
      from: start,
      to: end,
      pull: motionValue(0),
      at: motionValue(0.5),
    }));
  }, [order]);

  const lines = useRef<Line[]>([]);
  /** The strings caught on the pointer, and where the pointer was last. */
  const caught = useRef(new Set<Thread>());
  const last = useRef<{ x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

    const paints = strings.map((string, index) => () => {
      const line = lines.current[index];
      if (line) svg.children[index]?.setAttribute("d", stringPath(line, string.at.get(), string.pull.get()));
    });
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const ends = new Map(
        [...root.querySelectorAll<HTMLElement>("[data-thread-end]")].map((end) => {
          const box = end.getBoundingClientRect();
          return [
            end.dataset.threadEnd,
            { x: box.left + box.width / 2 - bounds.left, y: box.top + box.height / 2 - bounds.top },
          ];
        }),
      );
      lines.current = strings.map((string) => {
        const start = ends.get(`from:${string.from}`) ?? { x: 0, y: 0 };
        const end = ends.get(`to:${string.to}`) ?? { x: 0, y: 0 };
        return { x0: start.x, y0: start.y, x1: end.x, y1: end.y };
      });
      paints.forEach((paint) => paint());
      svg.style.opacity = "1";
    };

    measure();
    const stops = strings.flatMap(({ pull, at }, index) =>
      [pull, at].map((value) => value.on("change", () => frame.render(paints[index]))),
    );
    // The lists are watched as well: a font that arrives late moves the ends of the labels.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    [root, ...root.querySelectorAll("[data-thread-label]")].forEach((element) => observer?.observe(element));
    const held = caught.current;
    return () => {
      stops.forEach((stop) => stop());
      paints.forEach(cancelFrame);
      observer?.disconnect();
      held.clear();
    };
  }, [strings]);

  useEffect(
    () => () =>
      strings.forEach(({ pull, at }) => {
        pull.stop();
        at.stop();
      }),
    [strings],
  );

  const letGo = (string: Thread) => {
    caught.current.delete(string);
    animate(string.pull, 0, RING);
    animate(string.at, 0.5, CENTER);
  };

  /** A string the pointer crosses catches on it, follows it, and slips off once it is pulled too far. */
  const strum = (event: PointerEvent) => {
    const box = rootRef.current?.getBoundingClientRect();
    // A second finger would seem to jump from the first one across every string between them.
    if (!box || reducedMotion || !event.isPrimary) return;
    const now = { x: event.clientX - box.left, y: event.clientY - box.top };
    const before = last.current;
    last.current = now;
    strings.forEach((string, index) => {
      const line = lines.current[index];
      const width = line ? line.x1 - line.x0 : 0;
      if (!width) return;
      const along = ({ x }: { x: number }) => (x - line.x0) / width;
      const off = (point: { x: number; y: number }) =>
        point.y - (line.y0 + (line.y1 - line.y0) * along(point));
      const at = along(now);
      const pull = off(now);
      if (!caught.current.has(string)) {
        const crossed = before !== null && off(before) < 0 !== pull < 0;
        if (!crossed || at <= 0 || at >= 1) return;
        caught.current.add(string);
      }
      if (at <= 0 || at >= 1 || Math.abs(pull) > slackAt(at)) {
        // A fast pointer is past the string by now: it was pulled as far as it goes on the way.
        const place = Math.min(0.95, Math.max(0.05, at));
        string.at.jump(place);
        string.pull.jump(Math.sign(pull) * Math.min(Math.abs(pull), slackAt(place)));
        letGo(string);
        return;
      }
      string.at.jump(at);
      string.pull.jump(pull);
    });
  };
  const stopStrumming = () => {
    last.current = null;
    [...caught.current].forEach(letGo);
  };

  const isTied = (string: Thread, side: Side, id: string) => string[side] === id;

  const point = (side: Side, id: string) => {
    setActive({ side, id });
    if (reducedMotion) return;
    strings.forEach((string, index) => {
      if (!isTied(string, side, id) || caught.current.has(string)) return;
      // Neighboring strings start out in opposite directions, so they don't move as one.
      animate(string.pull, 0, { ...RING, velocity: index % 2 ? KICK : -KICK });
    });
  };

  if (from.length === 0 && to.length === 0) return null;

  const renderList = (items: ThreadIndexItem[], side: Side, label?: string) => (
    <ul
      aria-label={label}
      className={[
        "relative m-0 flex min-w-0 list-none flex-col justify-between p-0",
        side === "from" ? "items-start" : "items-end",
      ].join(" ")}
    >
      {items.map(({ id, label: name, href, target, rel }) => {
        const other = side === "from" ? "to" : "from";
        const others = side === "from" ? to : from;
        const tied = others.filter((item) =>
          strings.some((string) => string[side] === id && string[other] === item.id),
        );
        const lit =
          !active || (active.side === side ? active.id === id : tied.some((item) => item.id === active.id));
        const description = tied.length > 0 ? `${baseId}-${side}-${id}` : undefined;
        const Label = href === undefined ? "span" : "a";
        return (
          <li key={id} className="m-0 flex max-w-full min-w-0 p-0">
            <Label
              {...(href === undefined ? {} : { href, target, rel, draggable: false })}
              data-thread-label=""
              aria-describedby={description}
              className={[
                "focus-visible:outline-ring flex h-10 max-w-full min-w-0 items-center gap-2 rounded-sm text-inherit no-underline transition-opacity duration-150 outline-none select-none focus-visible:outline-2 pointer-coarse:h-11",
                side === "from" ? "" : "flex-row-reverse",
                href === undefined ? "cursor-default" : "active:opacity-60",
                lit ? "opacity-100" : "opacity-30",
              ].join(" ")}
              onPointerEnter={() => point(side, id)}
              onPointerLeave={() => setActive(null)}
              onPointerCancel={() => setActive(null)}
              onFocus={(event) => {
                if (isFocusVisible(event.currentTarget)) setActive({ side, id });
              }}
              onBlur={() => setActive(null)}
            >
              <span className="truncate">{name}</span>
              <span
                aria-hidden="true"
                data-thread-end={`${side}:${id}`}
                className={[
                  "size-1.5 shrink-0 rounded-full bg-current",
                  tied.length > 0 ? "" : "opacity-0",
                ].join(" ")}
              />
            </Label>
            {description && (
              <span id={description} hidden>
                {describe(tied.map((item) => item.label))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav
      ref={rootRef}
      aria-label={ariaLabel}
      data-thread-index=""
      className={[
        "text-foreground relative grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-[clamp(3rem,20%,16rem)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        strum(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        stopStrumming();
      }}
      onPointerCancel={stopStrumming}
      {...props}
    >
      {/* Hidden until the ends of the strings have been measured. */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible opacity-0 transition-opacity duration-200"
      >
        {strings.map((string) => (
          <path
            key={string.key}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            className={[
              "transition-opacity duration-150",
              !active ? "opacity-40" : isTied(string, active.side, active.id) ? "opacity-100" : "opacity-10",
            ].join(" ")}
          />
        ))}
      </svg>
      {renderList(from, "from", fromLabel)}
      {renderList(to, "to", toLabel)}
    </nav>
  );
}
