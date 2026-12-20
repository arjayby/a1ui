"use client";

import { animate, cancelFrame, frame, motionValue, type MotionValue } from "motion";
import { useEffect, useMemo, useRef, useState } from "react";

/** How much of the view the next section crosses, coming up to the top, while the position moves on to it. */
const TURN = 0.4;
/** How much of the view the sections too close to the end to reach the top are spread over. */
const TAIL = 0.5;

function settle(response: number) {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring" as const, stiffness: frequency * frequency, damping: 2 * frequency };
}
const FOLLOW = settle(0.2);
const SNAP = settle(0.4);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Where a release at this speed, in sections a second, would coast to. */
const project = (velocity: number, deceleration = 0.996) =>
  ((velocity / 1000) * deceleration) / (1 - deceleration);

function getScrollContainer(element: HTMLElement) {
  let parent = element.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const canScroll = /auto|scroll|overlay/.test(window.getComputedStyle(parent).overflowY);
    if (canScroll && parent.scrollHeight > parent.clientHeight) return parent;
    parent = parent.parentElement;
  }
  return window;
}

interface Measurement {
  scroll: number;
  max: number;
  view: number;
  /** The scroll offset that belongs to each section. */
  stops: number[];
}

interface Tracker {
  goTo: (index: number, instant: boolean) => void;
  grab: (from: number) => void;
  drag: (to: number) => void;
  release: (velocity: number) => void;
  destroy: () => void;
}

/**
 * Keeps one number, the position, in step with the scroll offset. 2 is the third section at the top
 * of the view and 2.5 is halfway to the fourth. While the reader scrolls, the position follows; while
 * a control is dragged, the position leads and the page follows it.
 */
function createTracker(
  ids: string[],
  position: MotionValue<number>,
  reducedMotion: boolean,
  onActive: (index: number) => void,
): Tracker | null {
  const sections = ids.map((id) => document.getElementById(id));
  const first = sections.find((section) => section !== null);
  if (!first) return null;

  const last = ids.length - 1;
  const container = getScrollContainer(first);
  const scroller = container instanceof HTMLElement ? container : document.documentElement;
  let mode: "follow" | "held" | "settling" = "follow";
  let measured: Measurement;
  let grabbedAt = 0;
  /** The section the page was on when the drag began. */
  let home = 0;
  let drift = 0;
  /** Over how many sections of travel that drift is let go. */
  let letGoOver = 1;

  function measure(): Measurement {
    const inner = container instanceof HTMLElement;
    const view = inner ? scroller.clientHeight : window.innerHeight;
    const scroll = inner ? scroller.scrollTop : window.scrollY;
    const max = Math.max(0, scroller.scrollHeight - view);
    const origin = inner ? scroller.getBoundingClientRect().top + scroller.clientTop : 0;
    const padding = parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0;
    const tops = sections.map((section) => {
      if (!section) return NaN;
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      return Math.max(0, section.getBoundingClientRect().top - origin + scroll - padding - margin);
    });
    // An item whose section is missing shares the place of the one after it.
    for (let index = last; index >= 0; index -= 1) {
      if (Number.isNaN(tops[index])) tops[index] = tops[index + 1] ?? max;
    }
    // Sections near the end can't reach the top, because the page runs out first. Squeezing them into
    // the last stretch of scrolling gives each one its own place, and the last one the very end.
    const tail = Math.max(0, max - view * TAIL);
    const end = tops[last];
    const stops = tops.map((top) =>
      end > max && top > tail ? tail + ((top - tail) * (max - tail)) / (end - tail) : top,
    );
    return { scroll, max, view, stops };
  }

  /** The position the page is scrolled to. It rests on a section until the next one comes near. */
  function read({ scroll, view, stops }: Measurement) {
    for (let index = last; index >= 0; index -= 1) {
      // Browsers may round the offset they were asked for to a whole pixel.
      if (scroll < stops[index] - 1) continue;
      if (index === last) return last;
      const turn = Math.min(stops[index + 1] - stops[index], view * TURN);
      return index + (turn > 0 ? clamp((scroll - stops[index + 1] + turn) / turn, 0, 1) : 0);
    }
    return 0;
  }

  /** The scroll offset of a position, straight from one section to the next. */
  function offsetOf(at: number) {
    const index = clamp(Math.floor(at), 0, last);
    const from = measured.stops[index];
    const to = measured.stops[Math.min(last, index + 1)];
    return from + (to - from) * clamp(at - index, 0, 1);
  }

  function scrollTo(top: number, behavior: ScrollBehavior) {
    container.scrollTo({ top, behavior });
  }

  function lead(at: number) {
    // A drag can start partway through a long section. What was scrolled past its start is let go
    // over the first section of travel, so the page never jumps when it is picked up.
    const kept = drift * Math.max(0, 1 - Math.abs(at - grabbedAt) / letGoOver);
    scrollTo(offsetOf(clamp(at, 0, last)) + kept, "instant");
    onActive(clamp(Math.round(at), 0, last));
  }

  function follow(immediately = false) {
    measured = measure();
    const at = read(measured);
    onActive(Math.round(at));
    if (reducedMotion) position.jump(Math.round(at));
    else if (immediately) position.jump(at);
    else if (Math.abs(at - position.get()) > 0.0005 || position.isAnimating()) animate(position, at, FOLLOW);
  }

  const onFrame = () => {
    if (mode === "follow") follow();
  };
  const onScroll = () => frame.read(onFrame);
  // The reader always wins: scrolling by hand takes the page back from a wheel that is still settling.
  const takeOver = () => {
    if (mode !== "settling") return;
    position.stop();
    mode = "follow";
    onScroll();
  };

  follow(true);
  container.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  scroller.addEventListener("wheel", takeOver, { passive: true });
  scroller.addEventListener("touchstart", takeOver, { passive: true });

  function goTo(index: number, instant = false) {
    position.stop();
    mode = "follow";
    measured = measure();
    const target = clamp(index, 0, last);
    if (measured.max > 0) {
      // The browser's own smooth scroll yields to the wheel, touch and keyboard the moment the
      // reader takes over, which a scripted scroll would have to fight.
      scrollTo(measured.stops[target], instant || reducedMotion ? "instant" : "smooth");
    }
    if (instant) {
      follow(true);
      return;
    }
    // Nothing scrolls when the page is already there, so a position that was dragged off has to be
    // brought back here.
    onScroll();
  }

  return {
    goTo,
    grab(from) {
      position.stop();
      measured = measure();
      mode = "held";
      grabbedAt = from;
      // Picked up while the page was still gliding to a section: that stops here. The position was
      // behind the page, and the farther it was, the more travel it is given to make that up.
      scrollTo(measured.scroll, "instant");
      home = Math.round(read(measured));
      letGoOver = Math.max(1, Math.abs(read(measured) - from));
      drift = measured.scroll - offsetOf(clamp(from, 0, last));
    },
    drag(to) {
      position.set(to);
      lead(to);
    },
    release(velocity) {
      const at = position.get();
      const target = clamp(Math.round(at + project(velocity)), 0, last);
      // Picked up on another section and hardly moved: the page has not caught up with the control yet,
      // so this is a choice of that section rather than a drag to it.
      if (target !== home && Math.abs(target - grabbedAt) < 1) {
        goTo(target);
        return;
      }
      if (reducedMotion) {
        position.jump(target);
        lead(target);
        mode = "follow";
        return;
      }
      mode = "settling";
      void animate(position, target, {
        ...SNAP,
        velocity,
        onUpdate: lead,
        onComplete: () => {
          mode = "follow";
        },
      });
    },
    destroy() {
      position.stop();
      cancelFrame(onFrame);
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      scroller.removeEventListener("wheel", takeOver);
      scroller.removeEventListener("touchstart", takeOver);
    },
  };
}

/** Tracks which of the sections with these ids is in view, and lets a control scroll between them. */
export function useSectionPosition(ids: string[], reducedMotion: boolean) {
  const [position] = useState(() => motionValue(0));
  const [activeIndex, setActiveIndex] = useState(0);
  const tracker = useRef<Tracker | null>(null);
  const key = JSON.stringify(ids);

  useEffect(() => {
    const next = createTracker(JSON.parse(key) as string[], position, reducedMotion, setActiveIndex);
    tracker.current = next;
    return () => {
      next?.destroy();
      tracker.current = null;
    };
  }, [key, position, reducedMotion]);

  const controls = useMemo(
    () => ({
      /** Scrolls to a section, or jumps there. The keyboard jumps, so held keys never outrun the page. */
      goTo: (index: number, instant = false) => tracker.current?.goTo(index, instant),
      /** Starts a drag from this position. */
      grab: (from: number) => tracker.current?.grab(from),
      /** Moves the position, which may run past either end, and scrolls the page along. */
      drag: (to: number) => tracker.current?.drag(to),
      /** Ends a drag at this speed, in sections a second, and settles on a section. */
      release: (velocity = 0) => tracker.current?.release(velocity),
    }),
    [],
  );

  return { position, activeIndex, ...controls };
}
