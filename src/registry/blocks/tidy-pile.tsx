"use client";

import { animate, cancelFrame, frame, motionValue, type MotionValue } from "motion";
import { useReducedMotion, type Transition } from "motion/react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type HTMLAttributeAnchorTarget,
  type PointerEvent,
  type ReactNode,
} from "react";

export interface TidyPileItem {
  id: string;
  title: string;
  href: string;
  /** The picture on the card. It fills a 4:3 frame. */
  image?: ReactNode;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
}

export interface TidyPileProps extends Omit<ComponentPropsWithoutRef<"nav">, "aria-label" | "children"> {
  items: TidyPileItem[];
  /** Whether the cards are laid out in rows. Leave it out to let the button decide. */
  tidy?: boolean;
  defaultTidy?: boolean;
  onTidyChange?: (tidy: boolean) => void;
  /** The button's words while the cards are in a pile, and while they are in rows. */
  tidyLabel?: string;
  scatterLabel?: string;
  ariaLabel?: string;
}

interface Card {
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
}

interface Place {
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

/** Where a card lies in the pile: from -1 to 1 across and down the room it has, and its tilt. */
interface Spot {
  across: number;
  down: number;
  rotate: number;
}

/** A spring named by how long it takes and how much it bounces, from 0 for none. */
function spring(response: number, bounce = 0): Transition {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency * (1 - bounce) };
}
/** Cards are thrown and tidied on the same spring: a card in flight that is tidied keeps its speed. */
const MOVE = spring(0.5, 0.12);
const LIFT = spring(0.2);
const GAP = 12;
const DRAG_SLOP = 4;
/** How much of a throw past the edge of the room still moves the card. */
const RUBBER = 0.25;
/** How far apart the cards set off: each one sooner after the last, so the group moves as one. */
const STAGGER = 0.05;
const delayOf = (turn: number) => STAGGER * Math.sqrt(turn);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Seeded noise keeps the server render and the first client render the same.
function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** A loose heap: cards spiral out from the middle, each one turned a little. */
function pileSpot(index: number, count: number, round: number): Spot {
  const angle = index * 2.39996 + round * 1.7;
  const reach = 0.85 * Math.sqrt((index + 0.5) / count);
  return {
    across: Math.cos(angle) * reach,
    down: Math.sin(angle) * reach,
    rotate: (noise(index + round * 13) - 0.5) * 28,
  };
}

/** Where a card goes once tidied: the grid of rows that lets the cards be as large as they can be, up to their size. */
function tidyPlaces(count: number, width: number, height: number, cardWidth: number, cardHeight: number) {
  let best = { columns: 1, scale: 0 };
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const scale = Math.min(
      1,
      (width - GAP * (columns + 1)) / (columns * cardWidth),
      (height - GAP * (rows + 1)) / (rows * cardHeight),
    );
    if (scale > best.scale + 0.001) best = { columns, scale };
  }
  const { columns, scale } = best;
  const rows = Math.ceil(count / columns);
  const [stepX, stepY] = [cardWidth * scale + GAP, cardHeight * scale + GAP];
  return Array.from({ length: count }, (_, index): Place => {
    const row = Math.floor(index / columns);
    // The last row is centered when it is not full.
    const inRow = row === rows - 1 ? count - row * columns : columns;
    return {
      x: (index % columns) * stepX - ((inRow - 1) * stepX) / 2,
      y: row * stepY - ((rows - 1) * stepY) / 2,
      rotate: 0,
      scale: Math.max(0.1, scale),
    };
  });
}

/** Whether a press in the pile should go to the browser instead: modifier keys and other buttons. */
const isPlainPress = (event: {
  button: number;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}) => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

export function TidyPile({
  items,
  tidy: controlledTidy,
  defaultTidy = false,
  onTidyChange,
  tidyLabel = "Tidy up",
  scatterLabel = "Scatter",
  ariaLabel = "Pages",
  className,
  ...props
}: TidyPileProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const [uncontrolledTidy, setUncontrolledTidy] = useState(defaultTidy);
  const tidy = controlledTidy ?? uncontrolledTidy;
  /** Each scatter makes a new heap. */
  const [round, setRound] = useState(0);
  const count = items.length;
  const order = items.map(({ id }) => id).join();

  const cards = useRef(new Map<string, Card>());
  const cardFor = (id: string) => {
    let card = cards.current.get(id);
    if (!card) {
      card = { x: motionValue(0), y: motionValue(0), rotate: motionValue(0), scale: motionValue(1) };
      cards.current.set(id, card);
    }
    return card;
  };
  /** Where the cards have been thrown in this heap, by id. */
  const thrown = useRef(new Map<string, Spot>());
  const room = useRef({ width: 0, height: 0, cardWidth: 0, cardHeight: 0 });
  const stack = useRef(count);
  const press = useRef<{
    id: string;
    pointer: number;
    startX: number;
    startY: number;
    fromX: number;
    fromY: number;
    dragging: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  /** Whether the next placing should travel, rather than jump. */
  const travel = useRef(false);

  const spotOf = (id: string, index: number) => thrown.current.get(id) ?? pileSpot(index, count, round);
  /** How far a card's middle can go from the middle of the room before it leaves it. */
  const reach = (scale: number) => {
    const { width, height, cardWidth, cardHeight } = room.current;
    return {
      x: Math.max(0, (width - cardWidth * scale) / 2),
      y: Math.max(0, (height - cardHeight * scale) / 2),
    };
  };
  const placesNow = () => {
    const { width, height, cardWidth, cardHeight } = room.current;
    if (tidy) return tidyPlaces(count, width, height, cardWidth, cardHeight);
    const edge = reach(1);
    return items.map(({ id }, index): Place => {
      const spot = spotOf(id, index);
      return { x: spot.across * edge.x, y: spot.down * edge.y, rotate: spot.rotate, scale: 1 };
    });
  };

  // Places every card, and travels there when the layout was changed by the button.
  const place = () => {
    const places = placesNow();
    const moving = travel.current && !reducedMotion;
    travel.current = false;
    items.forEach(({ id }, index) => {
      const card = cardFor(id);
      if (press.current?.id === id && press.current.dragging) return;
      const target = places[index];
      if (!moving) {
        card.x.jump(target.x);
        card.y.jump(target.y);
        card.rotate.jump(target.rotate);
        card.scale.jump(target.scale);
        return;
      }
      // Cards at rest set off one after another; one that is already moving turns at once.
      const atRest = !card.x.isAnimating() && !card.y.isAnimating();
      const turn = tidy ? index : count - 1 - index;
      const transition = { ...MOVE, delay: atRest ? delayOf(turn) : 0 };
      animate(card.x, target.x, transition);
      animate(card.y, target.y, transition);
      animate(card.rotate, target.rotate, transition);
      animate(card.scale, target.scale, transition);
    });
  };
  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
  });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const elements = [...list.children] as HTMLElement[];
    const paints = items.map(({ id }, index) => () => {
      const { x, y, rotate, scale } = cardFor(id);
      elements[index].style.transform =
        `translate(-50%,-50%) translate3d(${x.get().toFixed(2)}px,${y.get().toFixed(2)}px,0) rotate(${rotate.get().toFixed(2)}deg) scale(${scale.get().toFixed(4)})`;
    });
    const stops = items.flatMap(({ id }, index) => {
      const card = cardFor(id);
      return [card.x, card.y, card.rotate, card.scale].map((value) =>
        value.on("change", () => frame.render(paints[index])),
      );
    });
    const measure = () => {
      room.current = {
        width: list.clientWidth,
        height: list.clientHeight,
        cardWidth: elements[0]?.offsetWidth ?? 0,
        cardHeight: elements[0]?.offsetHeight ?? 0,
      };
      placeRef.current();
      paints.forEach((paint) => paint());
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    [list, ...elements].forEach((element) => observer?.observe(element));
    return () => {
      stops.forEach((stop) => stop());
      paints.forEach(cancelFrame);
      observer?.disconnect();
    };
    // Cards that change places get their first-paint styles back from React, so they are painted again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  // A new heap or a change of layout moves the cards.
  useLayoutEffect(() => {
    placeRef.current();
  }, [tidy, round, reducedMotion]);

  useEffect(() => {
    const all = cards.current;
    return () =>
      all.forEach((card) => Object.values(card).forEach((value: MotionValue<number>) => value.stop()));
  }, []);

  const setTidy = (next: boolean) => {
    travel.current = true;
    if (!next) {
      thrown.current.clear();
      setRound((value) => value + 1);
    }
    if (controlledTidy === undefined) setUncontrolledTidy(next);
    onTidyChange?.(next);
  };

  const raise = (element: HTMLElement) => {
    stack.current += 1;
    element.style.zIndex = String(stack.current);
  };

  const endPress = (event: PointerEvent<HTMLLIElement>, index: number) => {
    const held = press.current;
    if (!held || held.pointer !== event.pointerId) return;
    press.current = null;
    delete event.currentTarget.dataset.dragging;
    if (!held.dragging) return;
    const card = cardFor(held.id);
    const lifted = tidy ? placesNow()[index].scale : 1;
    animate(card.scale, lifted, LIFT);
    if (tidy) {
      // In rows, a card that is let go returns to its place.
      const target = placesNow()[index];
      animate(card.x, target.x, MOVE);
      animate(card.y, target.y, MOVE);
      return;
    }
    // A thrown card glides on, as far as its speed carries it and no further than the edge.
    const edge = reach(lifted);
    const glide = (value: MotionValue<number>, limit: number) => {
      const coast = reducedMotion ? 0 : (value.getVelocity() * 0.998) / 1000 / (1 - 0.998);
      return clamp(value.get() + coast, -limit, limit);
    };
    const [toX, toY] = [glide(card.x, edge.x), glide(card.y, edge.y)];
    thrown.current.set(held.id, {
      across: edge.x ? toX / edge.x : 0,
      down: edge.y ? toY / edge.y : 0,
      rotate: card.rotate.get(),
    });
    if (reducedMotion) {
      card.x.jump(toX);
      card.y.jump(toY);
      return;
    }
    animate(card.x, toX, MOVE);
    animate(card.y, toY, MOVE);
  };

  if (count === 0) return null;

  return (
    <nav
      aria-label={ariaLabel}
      data-tidy-pile=""
      data-state={tidy ? "tidy" : "pile"}
      className={["text-foreground relative flex h-96 w-full flex-col", className].filter(Boolean).join(" ")}
      {...props}
    >
      <ul
        ref={listRef}
        className="[container-type:size] relative m-0 min-h-0 flex-1 list-none p-0"
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {items.map(({ id, title, href, image, target, rel }, index) => {
          const spot = pileSpot(index, count, 0);
          return (
            <li
              key={id}
              // A finger dragged sideways moves the card; up or down it scrolls the page.
              className="group/card absolute top-1/2 left-1/2 m-0 w-[var(--tidy-pile-card-width,9rem)] touch-pan-y p-0 select-none focus-within:z-[999]! hover:z-[999]!"
              // The first heap, laid out by the browser until the first paint. The values never change,
              // so React never writes them again over the ones painted after it.
              style={{
                zIndex: index + 1,
                transform: `translate(-50%,-50%) translate(calc(${spot.across.toFixed(3)} * (50cqw - 50%)), calc(${spot.down.toFixed(3)} * (50cqh - 50%))) rotate(${spot.rotate.toFixed(2)}deg)`,
              }}
              onPointerDown={(event) => {
                suppressClick.current = false;
                if (!isPlainPress(event) || press.current) return;
                const card = cardFor(id);
                press.current = {
                  id,
                  pointer: event.pointerId,
                  startX: event.clientX,
                  startY: event.clientY,
                  fromX: card.x.get(),
                  fromY: card.y.get(),
                  dragging: false,
                };
              }}
              onPointerMove={(event) => {
                const held = press.current;
                if (!held || held.pointer !== event.pointerId) return;
                const [dx, dy] = [event.clientX - held.startX, event.clientY - held.startY];
                const card = cardFor(id);
                if (!held.dragging) {
                  if (Math.hypot(dx, dy) < DRAG_SLOP) return;
                  // The button may have been let go outside the window.
                  if (event.buttons === 0) {
                    press.current = null;
                    return;
                  }
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                  held.dragging = true;
                  suppressClick.current = true;
                  // It is picked up from where it is, even mid-flight.
                  [card.x, card.y].forEach((value) => value.stop());
                  held.fromX = card.x.get() - dx;
                  held.fromY = card.y.get() - dy;
                  raise(event.currentTarget);
                  event.currentTarget.dataset.dragging = "";
                  if (!reducedMotion) animate(card.scale, card.scale.get() * 1.06, LIFT);
                }
                // Past the edge of the room the card follows the pointer less and less.
                const edge = reach(card.scale.get());
                const rubber = (value: number, limit: number) =>
                  Math.abs(value) <= limit
                    ? value
                    : Math.sign(value) * (limit + (Math.abs(value) - limit) * RUBBER);
                card.x.set(rubber(held.fromX + dx, edge.x));
                card.y.set(rubber(held.fromY + dy, edge.y));
              }}
              onPointerUp={(event) => endPress(event, index)}
              onPointerCancel={(event) => endPress(event, index)}
              onFocus={(event) => raise(event.currentTarget)}
            >
              <a
                href={href}
                target={target}
                rel={rel}
                draggable={false}
                className="focus-visible:outline-ring block rounded-md text-inherit no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <span className="bg-card border-border block rounded-md border p-1 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_8px_20px_-8px_rgb(0_0_0/0.25)] transition-[scale,box-shadow] duration-150 ease-out group-hover/card:shadow-[0_1px_2px_rgb(0_0_0/0.06),0_14px_28px_-10px_rgb(0_0_0/0.32)] group-active/card:scale-[0.98] group-data-[dragging]/card:scale-100 motion-reduce:transition-none">
                  <span className="bg-muted relative block aspect-[4/3] overflow-hidden rounded-sm [&>*]:pointer-events-none [&>*]:size-full [&>*]:object-cover">
                    {image}
                  </span>
                  <span className="block truncate px-1 pt-1.5 pb-0.5 text-xs leading-4 font-medium">
                    {title}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <div className="flex justify-center pt-3">
        <button
          type="button"
          className="border-input bg-background hover:bg-muted focus-visible:outline-ring h-9 rounded-md border px-3 text-sm transition-[background-color,scale] duration-150 ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.97] motion-reduce:active:scale-100"
          onClick={() => setTidy(!tidy)}
        >
          {tidy ? scatterLabel : tidyLabel}
        </button>
      </div>
    </nav>
  );
}
