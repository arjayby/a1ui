"use client";

import { animate, cancelFrame, frame, motionValue } from "motion";
import { useReducedMotion, type Transition } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type HTMLAttributeAnchorTarget,
  type MouseEvent,
  type ReactNode,
} from "react";

export interface PageSliversItem {
  id: string;
  title: string;
  href: string;
  /** The page behind the sliver. It is laid out at the size of the whole frame and stays centered in its sliver. */
  page?: ReactNode;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface PageSliversProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: PageSliversItem[];
  /** How many times wider the row gets right under the pointer. 1 turns the lens off. */
  lens?: number;
  /** Goes to the page once its sliver fills the frame. By default the browser follows the link. */
  onNavigate?: (item: PageSliversItem) => void;
  ariaLabel?: string;
}

// Named by response time and critically damped, so nothing overshoots. Written as stiffness and
// damping because Motion drops velocity on time-defined springs, and every one of these is
// retargeted mid-flight when the pointer turns round or a choice is taken back.
function settle(response: number): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency };
}
const LENS = settle(0.34);
const FOLLOW = settle(0.14);
const OPEN = settle(0.42);
/** How open a sliver is when the page is asked for. The rest of the spring is too small to see. */
const OPENED = 0.985;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * A fisheye lens over a line from 0 to 1. The point under the lens and both ends stay where they are
 * and everything between is pushed outward, so the sliver under the pointer never slips out from under it.
 */
function fisheye(at: number, focus: number, power: number) {
  const room = at < focus ? focus : 1 - focus;
  if (power <= 0 || room <= 0) return at;
  const distance = Math.abs(at - focus) / room;
  const pushed = ((power + 1) * distance) / (power * distance + 1);
  return focus + Math.sign(at - focus) * pushed * room;
}

/** Whether focus arrived from the keyboard. Browsers without the selector count every focus. */
function isFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

export function PageSlivers({
  items,
  lens = 4,
  onNavigate,
  ariaLabel = "Pages",
  className,
  onKeyDown,
  ...props
}: PageSliversProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const count = items.length;
  const order = items.map(({ id }) => id).join();

  /** Where the lens sits, from 0 to 1 across the frame, and how far it is switched on. */
  const [focus] = useState(() => motionValue(0.5));
  const [strength] = useState(() => motionValue(0));
  /** How far the chosen sliver has opened, and which one that is. Between two slivers while the choice changes. */
  const [opened] = useState(() => motionValue(0));
  const [chosen] = useState(() => motionValue(0));
  /** Whether the keyboard put the lens where it is, rather than the pointer. */
  const keyed = useRef(false);
  const target = useRef(0);
  const pending = useRef<PageSliversItem | null>(null);
  const navigate = useRef(onNavigate);
  useEffect(() => {
    navigate.current = onNavigate;
  }, [onNavigate]);

  // Every sliver keeps a real box as wide as it looks, so hit testing, focus rings and screen
  // readers all agree with the eye. Each box is contained, so writing its width lays out nothing else.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const paint = () => {
      const width = list.clientWidth;
      const power = (Math.max(1, lens) - 1) * strength.get();
      const open = opened.get();
      const edge = (index: number) => {
        const at = fisheye(index / count, focus.get(), power);
        const away = clamp(index - chosen.get(), 0, 1);
        return (at + (away - at) * open) * width;
      };
      for (let index = 0; index < list.children.length; index += 1) {
        const sliver = list.children[index];
        if (!(sliver instanceof HTMLElement)) continue;
        const left = edge(index);
        // One pixel of overlap hides the seam between two fractional edges.
        const right = edge(index + 1) + (index < count - 1 ? 1 : 0);
        sliver.style.transform = `translateX(${left.toFixed(2)}px)`;
        sliver.style.width = `${Math.max(0, right - left).toFixed(2)}px`;
      }
    };
    const schedule = () => frame.render(paint);

    paint();
    const stops = [focus, strength, opened, chosen].map((value) => value.on("change", schedule));
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(list);
    return () => {
      cancelFrame(paint);
      stops.forEach((stop) => stop());
      observer?.disconnect();
    };
    // Items that change places get their first-paint styles back from React, so they are painted again.
  }, [order, count, lens, focus, strength, opened, chosen]);

  const pointLens = (at: number) => {
    if (reducedMotion) return;
    keyed.current = false;
    // A lens that is off appears where it is needed; one that is on travels there.
    if (strength.get() < 0.01) focus.jump(at);
    else animate(focus, at, FOLLOW);
    animate(strength, 1, LENS);
  };
  const liftLens = () => {
    if (strength.get() > 0) animate(strength, 0, LENS);
  };
  // Tab is pressed many times in a row, so the keyboard never waits for the lens to travel.
  const keyLens = (at: number) => {
    if (reducedMotion) return;
    keyed.current = true;
    focus.jump(at);
    strength.jump(1);
  };
  const lensToPointer = (clientX: number) => {
    const box = listRef.current?.getBoundingClientRect();
    if (box?.width) pointLens(clamp((clientX - box.left) / box.width, 0, 1));
  };

  const close = () => {
    pending.current = null;
    animate(opened, 0, OPEN);
  };

  // The page is asked for as soon as the sliver fills the frame, not when the spring has fully settled.
  useEffect(() => {
    const proceed = () => {
      const item = pending.current;
      const settled = Math.abs(chosen.get() - target.current) <= 1 - OPENED;
      if (!item || opened.get() < OPENED || !settled) return;
      pending.current = null;
      if (navigate.current) {
        navigate.current(item);
        return;
      }
      const samePage =
        item.href.includes("#") &&
        new URL(item.href, window.location.href).href.split("#")[0] === window.location.href.split("#")[0];
      window.location.assign(item.href);
      // A link within this page loads nothing that would replace the row.
      if (samePage) animate(opened, 0, OPEN);
    };
    const stops = [opened, chosen].map((value) => value.on("change", proceed));
    return () => stops.forEach((stop) => stop());
  }, [opened, chosen]);

  // Coming back to the page finds the row as it was, also when the browser kept the page in memory
  // or the link only changed the hash.
  useEffect(() => {
    const reset = () => {
      pending.current = null;
      opened.stop();
      opened.set(0);
      strength.stop();
      strength.set(0);
    };
    window.addEventListener("pageshow", reset);
    window.addEventListener("hashchange", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("hashchange", reset);
      opened.stop();
      strength.stop();
      focus.stop();
      chosen.stop();
    };
  }, [opened, strength, focus, chosen]);

  const choose = (event: MouseEvent<HTMLAnchorElement>, item: PageSliversItem, index: number) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (item.target && item.target !== "_self")
    )
      return;
    // A click without a press behind it comes from the keyboard or a screen reader.
    if (reducedMotion || event.detail === 0) {
      pending.current = null;
      if (!navigate.current) return;
      event.preventDefault();
      navigate.current(item);
      return;
    }
    event.preventDefault();
    // The last choice counts. Taken while another sliver is opening, the opening slides over to it.
    target.current = index;
    pending.current = item;
    if (opened.get() < 0.01) chosen.jump(index);
    else animate(chosen, index, OPEN);
    animate(opened, 1, OPEN);
  };

  if (count === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      data-page-slivers=""
      className={["relative h-96 w-full overflow-hidden", className].filter(Boolean).join(" ")}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Escape" || opened.get() === 0) return;
        event.stopPropagation();
        close();
      }}
      {...props}
    >
      <ul
        ref={listRef}
        // A finger dragged across the row moves the lens; dragged up or down it scrolls the page.
        className="[container-type:size] absolute inset-0 m-0 touch-pan-y list-none p-0"
        onPointerEnter={(event) => lensToPointer(event.clientX)}
        onPointerMove={(event) => lensToPointer(event.clientX)}
        onPointerLeave={liftLens}
        onPointerCancel={liftLens}
        onBlur={(event) => {
          if (!keyed.current || event.currentTarget.contains(event.relatedTarget)) return;
          keyed.current = false;
          strength.jump(0);
        }}
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            className="absolute inset-y-0 left-0 m-0 overflow-hidden p-0 [contain:strict]"
            // Equal slivers until the first paint. The values never change, so React never writes
            // them again over the ones painted above.
            style={{ width: `${100 / count}%`, transform: `translateX(${index * 100}%)` }}
          >
            <a
              href={item.href}
              target={item.target}
              rel={item.rel}
              draggable={false}
              className="group/sliver text-foreground bg-background absolute inset-0 block no-underline outline-none select-none"
              onClick={(event) => choose(event, item, index)}
              onFocus={(event) => {
                if (isFocusVisible(event.currentTarget)) keyLens((index + 0.5) / count);
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 block h-[100cqh] w-[100cqw] -translate-x-1/2"
              >
                {item.page}
              </span>
              <span
                data-sliver-title=""
                className="bg-background text-foreground motion-reduce:group-hover/sliver:bg-foreground motion-reduce:group-hover/sliver:text-background absolute bottom-1.5 left-1.5 max-h-[calc(100%-0.75rem)] truncate rounded-sm px-0.5 py-2 text-xs leading-4 font-medium transition-colors duration-150 [writing-mode:vertical-rl] group-active/sliver:opacity-70"
              >
                {item.title}
              </span>
              <span
                aria-hidden="true"
                className="ring-background outline-ring pointer-events-none absolute inset-1 rounded-sm opacity-0 ring-4 outline-2 ring-inset group-focus-visible/sliver:opacity-100"
              />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
