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
  type HTMLAttributeAnchorTarget,
  type PointerEvent,
} from "react";

export interface DustMenuItem {
  id: string;
  label: string;
  href: string;
  /** Marks the page the reader is on. Its word is always clear. */
  current?: boolean;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface DustMenuProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: DustMenuItem[];
  /** How far the grains of a resting word drift, in multiples of the text size. 0 turns the dust off. */
  grain?: number;
  /** How far around the pointer the words clear, in multiples of the text size. */
  reach?: number;
  ariaLabel?: string;
}

// Named by response time and critically damped. Written as stiffness and damping because Motion
// drops velocity on time-defined springs, and these are retargeted every time the pointer moves.
function settle(response: number): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency };
}
const FOLLOW = settle(0.16);
const CLEAR = settle(0.28);
const SETTLE = settle(0.45);

/**
 * How many strengths of dust there are. A word moves between ready-made filters instead of changing
 * one of its own, because Safari does not redraw an element when its filter changes.
 */
const LEVELS = 20;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Whether focus arrived from the keyboard. Browsers without the selector count every focus. */
function isFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

export function DustMenu({
  items,
  grain = 0.5,
  reach = 1.75,
  ariaLabel = "Menu",
  className,
  ...props
}: DustMenuProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const filterId = `dust${useId().replace(/[^\w-]/g, "")}`;
  /** The text size in pixels, which the filters are cut to. */
  const [size, setSize] = useState(48);

  /** Where the clearing sits inside the list, and how far it has opened. */
  const [x] = useState(() => motionValue(0));
  const [y] = useState(() => motionValue(0));
  const [open] = useState(() => motionValue(0));
  /** Whether the keyboard put the clearing where it is, rather than the pointer. */
  const keyed = useRef(false);

  const order = items.map(({ id, current }) => `${id}${current ? "*" : ""}`).join();

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const words = [...list.querySelectorAll<HTMLElement>("[data-dust-word]")];
    let boxes: Box[] = [];

    const paint = () => {
      words.forEach((word, index) => {
        const box = boxes[index];
        const away = Math.hypot(
          Math.max(box.left - x.get(), 0, x.get() - box.right),
          Math.max(box.top - y.get(), 0, y.get() - box.bottom),
        );
        const far = reach > 0 ? clamp(away / (reach * size), 0, 1) : Number(away > 0);
        const dust =
          word.dataset.dustWord === "current" ? 0 : 1 - open.get() * (1 - far * far * (3 - 2 * far));
        const level = grain > 0 ? Math.round(clamp(dust, 0, 1) * LEVELS) : 0;
        const filter = level ? `url("#${filterId}-${size}-${level}")` : "none";
        if (word.style.filter !== filter) word.style.filter = filter;
      });
    };
    const schedule = () => frame.render(paint);
    const measure = () => {
      setSize(Math.round(parseFloat(window.getComputedStyle(list).fontSize)) || 48);
      boxes = words.map((word) => {
        const link = word.parentElement!;
        const { offsetLeft: left, offsetTop: top } = link;
        return { left, top, right: left + link.offsetWidth, bottom: top + link.offsetHeight };
      });
      paint();
    };

    measure();
    const stops = [x, y, open].map((value) => value.on("change", schedule));
    // A font that arrives late changes the width of a word and not always that of the list.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    [list, ...words].forEach((element) => observer?.observe(element));
    return () => {
      cancelFrame(paint);
      stops.forEach((stop) => stop());
      observer?.disconnect();
    };
  }, [order, size, grain, reach, filterId, x, y, open]);

  useEffect(
    () => () => {
      [x, y, open].forEach((value) => value.stop());
    },
    [x, y, open],
  );

  const clearAt = (event: PointerEvent) => {
    const box = listRef.current?.getBoundingClientRect();
    if (!box) return;
    keyed.current = false;
    const [toX, toY] = [event.clientX - box.left, event.clientY - box.top];
    // A clearing that has closed opens where it is needed; one that is open travels there.
    if (reducedMotion || open.get() < 0.01) {
      x.jump(toX);
      y.jump(toY);
    } else {
      animate(x, toX, FOLLOW);
      animate(y, toY, FOLLOW);
    }
    if (reducedMotion) open.jump(1);
    else animate(open, 1, CLEAR);
  };
  const settleDust = () => {
    if (reducedMotion) open.jump(0);
    else if (open.get() > 0) animate(open, 0, SETTLE);
  };
  // Tab is pressed many times in a row, so the keyboard never waits for the dust to clear.
  const clearFor = (link: HTMLElement) => {
    keyed.current = true;
    x.jump(link.offsetLeft + link.offsetWidth / 2);
    y.jump(link.offsetTop + link.offsetHeight / 2);
    open.jump(1);
  };

  if (items.length === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      data-dust-menu=""
      className={["text-foreground relative text-5xl leading-none tracking-tight", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <svg aria-hidden="true" className="absolute size-0" focusable="false">
        {Array.from({ length: LEVELS }, (_, index) => (
          <filter
            key={index}
            id={`${filterId}-${size}-${index + 1}`}
            x="0"
            y="0"
            width="1"
            height="1"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" result="noise" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale={((size * grain * (index + 1)) / LEVELS).toFixed(2)}
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        ))}
      </svg>
      <ul
        ref={listRef}
        className="relative m-0 flex list-none flex-col items-start p-0"
        onPointerEnter={clearAt}
        onPointerDown={clearAt}
        onPointerMove={clearAt}
        onPointerLeave={settleDust}
        onPointerCancel={settleDust}
        onBlur={(event) => {
          if (!keyed.current || event.currentTarget.contains(event.relatedTarget)) return;
          keyed.current = false;
          open.jump(0);
        }}
      >
        {items.map(({ id, label, href, current, target, rel }) => (
          <li key={id} className="m-0 max-w-full p-0">
            <a
              href={href}
              target={target}
              rel={rel}
              aria-current={current ? "page" : undefined}
              draggable={false}
              className="focus-visible:outline-ring block rounded-sm py-[0.12em] text-inherit no-underline transition-[opacity,scale] duration-150 ease-out outline-none select-none focus-visible:outline-2 active:scale-[0.98] active:opacity-60 motion-reduce:active:scale-100"
              onFocus={(event) => {
                if (isFocusVisible(event.currentTarget)) clearFor(event.currentTarget);
              }}
            >
              {/* The padding is room for the grains to drift into: a filter stops at the edge of its box. */}
              <span
                data-dust-word={current ? "current" : ""}
                className="-m-[0.3em] block p-[0.3em] break-words contrast-more:filter-none! forced-colors:filter-none!"
              >
                {label}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
