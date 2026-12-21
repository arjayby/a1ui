"use client";

import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, motion, useReducedMotion, type Transition, type Variants } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributeAnchorTarget,
  type MouseEvent,
  type ReactNode,
} from "react";

export interface FilmReelItem {
  id: string;
  title: string;
  /** Where the item leads. The frame in the gate, the stage and the title follow it. */
  href?: string;
  target?: HTMLAttributeAnchorTarget;
  rel?: string;
  /** A short line under the title, such as a year or a kind of work. */
  meta?: string;
  /** The picture. It fills the stage while the item is in the gate, and its frame on the strip. */
  image?: ReactNode;
  /** A smaller picture for the strip. Defaults to `image`. */
  thumbnail?: ReactNode;
}

export interface FilmReelProps {
  items: FilmReelItem[];
  initialIndex?: number;
  ariaLabel?: string;
  /** Called with the item's index each time a new frame reaches the gate. */
  onIndexChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
}

// Embla owns the strip: 1:1 dragging, release momentum and the settle onto a frame. It watches this
// query itself and jumps instead of sliding while it matches, so the strip follows a change of
// preference straight away. Motion animates the title and the arrows.
const motionQuery = "(prefers-reduced-motion: reduce)";

// The timecode counts this many frames between two items, like film running at 24 frames a second.
const FRAMES = 24;

// Critically damped with about a 0.2s response, so a pressed arrow gives and returns without
// overshooting. Written as stiffness and damping because Motion drops velocity on duration-based
// springs, and a quick second tap catches the button while it is still moving.
const PRESS: Transition = { type: "spring", stiffness: 900, damping: 60 };
const PRESSED: Variants = { pressed: { scale: 0.96 } };
// Reduced motion: the arrow dims under the pointer instead of the button giving.
const PRESSED_DIM: Variants = { pressed: { opacity: 0.5 } };
const DIM: Transition = { duration: 0.1, ease: "easeOut" };

// The title rises into place as its frame reaches the gate, and the old one fades where it stood.
const TITLE_IN: Transition = { duration: 0.32, ease: [0.23, 1, 0.32, 1] };
const TITLE_OUT: Transition = { duration: 0.12, ease: "easeOut" };
// A frame the keyboard brought to the gate swaps its title at once, since keys are pressed many
// times in a row. The leaving title reads this through AnimatePresence, which keeps it mounted.
const TITLE_EXIT: Variants = {
  exit: (keyed: boolean) => ({ opacity: 0, transition: keyed ? { duration: 0 } : TITLE_OUT }),
};

const filmReelTheme = {
  "--film-reel-background": "var(--background)",
  "--film-reel-foreground": "var(--foreground)",
  "--film-reel-muted": "var(--muted-foreground)",
  "--film-reel-border": "var(--border)",
  "--film-reel-image": "color-mix(in oklab, var(--background) 92%, var(--foreground))",
  "--film-reel-film": "var(--foreground)",
  "--film-reel-sprocket": "var(--background)",
  "--film-reel-shade": "#000",
  "--film-reel-accent": "var(--foreground)",
} as CSSProperties;

const pad = (value: number) => String(value).padStart(2, "0");

export function FilmReel({
  items,
  initialIndex = 0,
  ariaLabel = "Film Reel",
  onIndexChange,
  className,
  style,
}: FilmReelProps) {
  const viewportId = useId();
  const [copies, setCopies] = useState(1);
  const copyCount = items.length > 1 ? copies : 1;
  const slideCount = items.length * copyCount;
  const startIndex = Math.max(0, Math.min(items.length - 1, Math.floor(initialIndex) || 0));
  const [viewportRef, api] = useEmblaCarousel({
    align: "center",
    containScroll: false,
    loop: items.length > 1,
    startIndex,
    dragFree: true,
    duration: 40,
    breakpoints: { [motionQuery]: { duration: 0 } },
  });
  const stageRef = useRef<HTMLDivElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState(startIndex);
  const currentIndex = items.length ? position % items.length : 0;
  const reducedMotion = useReducedMotion() ?? false;
  const onIndexChangeRef = useRef(onIndexChange);
  const reportedIndex = useRef(startIndex);
  /** Whether the keyboard made the last move, so it lands at once instead of gliding. */
  const [keyed, setKeyed] = useState(false);

  useEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  }, [onIndexChange]);

  useEffect(() => {
    if (reportedIndex.current === currentIndex) return;
    reportedIndex.current = currentIndex;
    onIndexChangeRef.current?.(currentIndex);
  }, [currentIndex]);

  useEffect(() => {
    if (!api) return;

    // Refresh immediately when React adds or removes repeated frames. Keep the
    // same item when a resize changes the number of copies needed to loop.
    if (api.slideNodes().length !== slideCount) {
      api.reInit({ startIndex: api.selectedScrollSnap() % Math.max(1, items.length) });
    }
    let frames: (HTMLElement | null)[] = [];
    let shades: (HTMLElement | null)[] = [];
    let backdrops: HTMLElement[] = [];
    let engine = api.internalEngine();
    let radius = 1;
    let perspective = 1;
    let spacing = 1;
    let previousIndex = -1;
    const count = Math.max(1, items.length);

    const draw = () => {
      const location = engine.offsetLocation.get();
      const distances = engine.scrollSnaps.map((snap) => location - snap);
      if (engine.options.loop) {
        engine.slideLooper.loopPoints.forEach(({ index, target }) => {
          distances[index] += target();
        });
      }
      const index = distances.reduce(
        (nearest, distance, candidate) =>
          Math.abs(distance) < Math.abs(distances[nearest]) ? candidate : nearest,
        0,
      );

      // Embla emits scroll updates inside its own animation frame, right after it moves the track.
      // Write everything here, in that same frame: a motion value would hand it to Motion's frame
      // loop, which renders one frame later, and the strip would trail the track it rides on.
      // React only renders again when a new frame reaches the gate.
      frames.forEach((frame, frameIndex) => {
        if (!frame) return;
        // Wrap the strip around a drum seen from outside: the frame in the gate is nearest, and the
        // frames either side turn away and recede as they run off toward the edges.
        const distance = distances[frameIndex];
        const angle = distance / radius;
        const edge = Math.max(0, Math.min(1, (1.5 - Math.abs(angle)) / 0.25));
        frame.style.visibility = edge > 0 ? "visible" : "hidden";
        if (edge === 0) return;
        const depth = radius * (1 - Math.cos(angle));
        const x = radius * Math.sin(angle);
        frame.style.transform = `translate3d(${-distance}px,0,0) perspective(${perspective}px) translate3d(${x}px,0,${-depth}px) rotateY(${(angle * 180) / Math.PI}deg)`;
        frame.style.opacity = String(edge * edge * (3 - 2 * edge));
        const shade = shades[frameIndex];
        if (shade) shade.style.opacity = String(Math.min(0.7, (1 - Math.cos(angle)) * 1.6));
      });

      // The stage follows the strip one to one: each picture is as opaque as its frame is near the
      // gate, so dragging the strip scrubs from one picture into the next. Reduced motion swaps the
      // picture at the halfway point instead, and a CSS fade softens the swap.
      const nearest = new Array<number>(count).fill(Number.POSITIVE_INFINITY);
      distances.forEach((distance, slideIndex) => {
        const logical = slideIndex % count;
        nearest[logical] = Math.min(nearest[logical], Math.abs(distance) / spacing);
      });
      const cut = engine.options.duration === 0;
      backdrops.forEach((backdrop, logical) => {
        // Snap the last thousandth of Embla's settle, so a picture at rest is fully in or out.
        const away = nearest[logical] < 1e-3 ? 0 : nearest[logical] > 0.999 ? 1 : nearest[logical];
        const opacity = cut ? (logical === index % count ? 1 : 0) : Math.max(0, 1 - away);
        backdrop.style.opacity = String(opacity);
        backdrop.style.visibility = opacity > 0 ? "visible" : "hidden";
        // The incoming picture settles from a slight push-in, like a camera finding its mark.
        backdrop.style.transform = cut ? "" : `scale(${1 + Math.min(1, away) * 0.06})`;
      });

      if (timecodeRef.current) {
        const playhead = (((index - distances[index] / spacing) % count) + count) % count;
        // Round off float error first, so a frame resting in the gate reads :00 and not :23.
        const item = Math.floor(playhead + 1e-4);
        const frame = Math.min(FRAMES - 1, Math.max(0, Math.floor((playhead - item) * FRAMES + 1e-4)));
        timecodeRef.current.textContent = `${pad((item % count) + 1)}:${pad(frame)}`;
      }

      if (index !== previousIndex) {
        previousIndex = index;
        setPosition(index);
      }
    };

    const measure = () => {
      const slides = api.slideNodes();
      engine = api.internalEngine();
      frames = slides.map((slide) => slide.querySelector<HTMLElement>("[data-film-reel-frame]"));
      shades = slides.map((slide) => slide.querySelector<HTMLElement>("[data-film-reel-shade]"));
      backdrops = Array.from(
        stageRef.current?.querySelectorAll<HTMLElement>("[data-film-reel-backdrop]") ?? [],
      );
      spacing = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : slides[0]?.offsetWidth || 1;
      if (spacing <= 0) spacing = 1;
      if (items.length > 1 && spacing > 1) {
        // Embla needs more than a viewport of frames to loop. Repeat short lists only as much as
        // needed, including room for frames entering at the sides.
        const needed = Math.max(
          1,
          Math.ceil((api.rootNode().clientWidth + spacing * 2) / (spacing * items.length)),
        );
        setCopies((current) => (current === needed ? current : needed));
      }
      const width = api.rootNode().clientWidth;
      radius = Math.max(width * 0.5, (slides[0]?.offsetWidth ?? 1) * 2.4);
      perspective = radius * 2.6;
      draw();
    };

    const finishDrag = () => {
      if (engine.options.duration === 0) {
        // Reduced motion: no glide after the release. Cut to the frame nearest the projected
        // landing point.
        api.scrollTo(api.selectedScrollSnap());
        return;
      }
      // Free dragging has already projected the release momentum into the scroll target. Settle on
      // the frame nearest that projected landing point so a flick chooses its frame without
      // stopping between two of them. The scroll body keeps the release velocity through the
      // re-target.
      engine.scrollTo.distance(0, true);
    };

    measure();
    api.on("scroll", draw).on("settle", draw).on("reInit", measure).on("pointerUp", finishDrag);

    return () => {
      api.off("scroll", draw).off("settle", draw).off("reInit", measure).off("pointerUp", finishDrag);
    };
  }, [api, items, copyCount, slideCount]);

  const goTo = (index: number, jump = false) => {
    if (!api) return;
    const selected = api.selectedScrollSnap();
    const delta = index - (selected % items.length);
    const shortest =
      delta > items.length / 2
        ? delta - items.length
        : delta < -items.length / 2
          ? delta + items.length
          : delta;
    api.scrollTo(selected + shortest, jump);
  };

  // Embla moves its target by one frame and keeps the strip's velocity, so a tap during a glide
  // bends the motion toward the new frame instead of restarting it. The keyboard jumps instead.
  const step = (direction: "previous" | "next", jump = false) => {
    setKeyed(jump);
    if (direction === "previous") api?.scrollPrev(jump);
    else api?.scrollNext(jump);
  };

  // A press on a frame outside the gate brings it to the gate instead of following its link. Embla
  // already swallows the click that ends a drag.
  const pressFrame = (event: MouseEvent<HTMLAnchorElement>, slideIndex: number) => {
    if (slideIndex === position) return;
    event.preventDefault();
    setKeyed(false);
    goTo(slideIndex % items.length);
  };

  if (items.length === 0) return null;

  const current = items[currentIndex];
  const disabled = items.length < 2;

  return (
    <section
      aria-label={ariaLabel}
      aria-roledescription="carousel"
      data-film-reel=""
      className={[
        "[container-type:inline-size] relative isolate flex aspect-[var(--film-reel-aspect,16/10)] min-h-[var(--film-reel-min-height,24rem)] w-full flex-col overflow-hidden bg-[var(--film-reel-background)] text-[var(--film-reel-foreground)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ ...filmReelTheme, ...style }}
      onPointerDown={() => setKeyed(false)}
    >
      {/* The stage: every item's picture stacked, each as opaque as its frame is near the gate. */}
      <div ref={stageRef} aria-hidden="true" className="absolute inset-0 -z-10 bg-[var(--film-reel-image)]">
        {items.map((item, index) => (
          <div
            key={item.id}
            data-film-reel-backdrop=""
            className="absolute inset-0 will-change-[opacity,transform] motion-reduce:transition-opacity motion-reduce:duration-300 motion-reduce:ease-in-out [&>*]:pointer-events-none [&>*]:size-full [&>*]:object-cover"
            style={{
              opacity: index === startIndex ? 1 : 0,
              visibility: index === startIndex ? "visible" : "hidden",
            }}
          >
            {item.image}
          </div>
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--film-reel-background)_92%,transparent)_0%,color-mix(in_oklab,var(--film-reel-background)_55%,transparent)_38%,transparent_62%)]" />
        {current.href ? (
          <a
            href={current.href}
            target={current.target}
            rel={current.rel}
            tabIndex={-1}
            draggable={false}
            className="pointer-events-auto absolute inset-0"
          />
        ) : null}
      </div>

      <div className="pointer-events-none relative flex items-start justify-between gap-4 p-[var(--film-reel-inset,1rem)]">
        <p
          aria-hidden="true"
          data-film-reel-bar=""
          className="m-0 font-mono text-[0.6875rem] leading-none tracking-wide text-[var(--film-reel-foreground)] tabular-nums"
        >
          <span className="rounded-[2px] bg-[var(--film-reel-background)] px-1.5 py-1">
            <span ref={timecodeRef}>{pad(startIndex + 1)}:00</span>
            <span className="text-[var(--film-reel-muted)]"> / {pad(items.length)}</span>
          </span>
        </p>
        <div data-film-reel-bar="" className="pointer-events-auto flex gap-1">
          <ReelButton
            direction="previous"
            controls={viewportId}
            disabled={disabled}
            reducedMotion={reducedMotion}
            onClick={(event) => step("previous", event.detail === 0)}
          />
          <ReelButton
            direction="next"
            controls={viewportId}
            disabled={disabled}
            reducedMotion={reducedMotion}
            onClick={(event) => step("next", event.detail === 0)}
          />
        </div>
      </div>

      <div className="pointer-events-none flex-1" />

      <div
        data-film-reel-caption=""
        className="relative grid min-h-[var(--film-reel-caption-height,3.75rem)] px-[var(--film-reel-inset,1rem)] pb-3"
      >
        <AnimatePresence initial={false} mode="popLayout" custom={keyed}>
          <motion.div
            key={current.id}
            className="col-start-1 row-start-1 flex min-w-0 flex-col justify-end gap-1 self-end"
            initial={keyed ? false : reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: TITLE_IN }}
            variants={TITLE_EXIT}
            exit="exit"
          >
            {current.meta ? (
              <span className="truncate font-mono text-[0.6875rem] leading-none tracking-wide text-[var(--film-reel-muted)] uppercase">
                {current.meta}
              </span>
            ) : null}
            {current.href ? (
              <a
                data-film-reel-title={current.id}
                href={current.href}
                target={current.target}
                rel={current.rel}
                className="group/title w-fit max-w-full truncate rounded-[2px] text-[length:var(--film-reel-title-size,clamp(1.25rem,4cqw,2rem))] leading-tight font-medium tracking-tight text-inherit no-underline outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--film-reel-accent)]"
              >
                {current.title}
                <span
                  aria-hidden="true"
                  className="ml-2 inline-block text-[0.6em] text-[var(--film-reel-muted)] transition-transform duration-150 ease-out group-hover/title:translate-x-1 motion-reduce:transition-none"
                >
                  →
                </span>
              </a>
            ) : (
              <span className="truncate text-[length:var(--film-reel-title-size,clamp(1.25rem,4cqw,2rem))] leading-tight font-medium tracking-tight">
                {current.title}
              </span>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative">
        <div
          ref={viewportRef}
          id={viewportId}
          role="group"
          aria-label="Film strip. Use the left and right arrow keys to browse, and Enter to open."
          tabIndex={0}
          className="relative cursor-grab touch-pan-y overflow-hidden pt-[var(--film-reel-strip-padding,0.75rem)] pb-[calc(var(--film-reel-strip-padding,0.75rem)*1.5)] outline-none select-none [perspective-origin:center] focus-visible:ring-1 focus-visible:ring-[var(--film-reel-accent)] focus-visible:ring-inset active:cursor-grabbing"
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || !api) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              step(event.key === "ArrowLeft" ? "previous" : "next", true);
              return;
            }
            if (event.key === "Enter") {
              // The outgoing title can still be fading out, so find the current item's own link.
              const link = Array.from(
                event.currentTarget
                  .closest("[data-film-reel]")
                  ?.querySelectorAll<HTMLAnchorElement>("a[data-film-reel-title]") ?? [],
              ).find((candidate) => candidate.dataset.filmReelTitle === current.id);
              if (!link) return;
              event.preventDefault();
              link.click();
              return;
            }
            const destinations: Record<string, number> = { Home: 0, End: items.length - 1 };
            if (!(event.key in destinations)) return;
            event.preventDefault();
            setKeyed(true);
            goTo(destinations[event.key], true);
          }}
        >
          <div className="flex items-center will-change-transform">
            {Array.from({ length: slideCount }, (_, slideIndex) => {
              const index = slideIndex % items.length;
              const item = items[index];
              const offset =
                ((index - currentIndex + items.length + Math.floor(items.length / 2)) % items.length) -
                Math.floor(items.length / 2);
              const accessibleSlide = (position + offset + slideCount) % slideCount;
              const duplicate = slideIndex !== accessibleSlide;
              const inGate = position === slideIndex;
              const picture = item.thumbnail ?? item.image;
              const contents = (
                <>
                  <Sprockets />
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-[1px] bg-[var(--film-reel-image)] [&>*]:pointer-events-none [&>*]:size-full [&>*]:object-cover">
                    {picture ?? (
                      <span className="grid size-full place-items-center px-1 text-center font-mono text-[0.5625rem] leading-tight text-[var(--film-reel-muted)] uppercase">
                        {item.title}
                      </span>
                    )}
                  </span>
                  <Sprockets />
                  <span
                    data-film-reel-shade=""
                    className="pointer-events-none absolute inset-0 bg-[var(--film-reel-shade)] opacity-0"
                  />
                </>
              );
              return (
                <div
                  key={`${Math.floor(slideIndex / items.length)}:${item.id}`}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${item.title}, ${index + 1} of ${items.length}`}
                  aria-current={inGate ? "true" : undefined}
                  aria-hidden={duplicate ? true : undefined}
                  inert={duplicate ? true : undefined}
                  className="min-w-0 flex-[0_0_var(--film-reel-frame-width,clamp(4.75rem,13cqw,7.5rem))]"
                >
                  <div
                    data-film-reel-frame=""
                    className="relative bg-[var(--film-reel-film)] px-[3px] will-change-transform backface-hidden"
                    onDragStart={(event) => event.preventDefault()}
                  >
                    {item.href ? (
                      <a
                        href={item.href}
                        target={item.target}
                        rel={item.rel}
                        tabIndex={-1}
                        aria-hidden="true"
                        draggable={false}
                        onClick={(event) => pressFrame(event, slideIndex)}
                        className="block cursor-[inherit] text-inherit no-underline"
                      >
                        {contents}
                      </a>
                    ) : (
                      <div
                        aria-hidden="true"
                        onClick={() => {
                          if (inGate) return;
                          setKeyed(false);
                          goTo(index);
                        }}
                      >
                        {contents}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {/* The gate: a fixed mark at the middle of the strip that the current frame sits in. */}
        <span
          aria-hidden="true"
          data-film-reel-gate=""
          className="pointer-events-none absolute top-[calc(var(--film-reel-strip-padding,0.75rem)-0.3125rem)] bottom-[calc(var(--film-reel-strip-padding,0.75rem)*1.5-0.3125rem)] left-1/2 w-[calc(var(--film-reel-frame-width,clamp(4.75rem,13cqw,7.5rem))+0.625rem)] -translate-x-1/2 rounded-[3px] border border-[var(--film-reel-accent)]"
        />
      </div>

      <span role="status" className="sr-only">
        {current.title}, {currentIndex + 1} of {items.length}
      </span>
    </section>
  );
}

/** A row of sprocket holes along one edge of a frame. */
function Sprockets() {
  return (
    <span aria-hidden="true" className="flex h-[9px] items-center justify-around px-[2px]">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className="block h-[3px] w-[4px] rounded-[1px] bg-[var(--film-reel-sprocket)]" />
      ))}
    </span>
  );
}

function ReelButton({
  direction,
  controls,
  disabled,
  reducedMotion,
  onClick,
}: {
  direction: "previous" | "next";
  controls: string;
  disabled: boolean;
  reducedMotion: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <motion.button
      type="button"
      aria-label={direction === "previous" ? "Previous frame" : "Next frame"}
      aria-controls={controls}
      disabled={disabled}
      onClick={onClick}
      // Feedback lands on pointer-down, or on Enter, and springs back from wherever the button is
      // on release. The click still commits on release over the button.
      whileTap={disabled ? undefined : "pressed"}
      variants={reducedMotion ? undefined : PRESSED}
      transition={PRESS}
      className="grid size-9 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-sm bg-[var(--film-reel-background)] transition-[background-color] duration-150 ease-out hover:bg-[var(--film-reel-image)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--film-reel-accent)] disabled:cursor-default disabled:opacity-25 motion-reduce:transition-none"
    >
      <motion.svg
        aria-hidden="true"
        variants={reducedMotion ? PRESSED_DIM : undefined}
        transition={DIM}
        className="size-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <path d={direction === "previous" ? "M20 12H4m7-7-7 7 7 7" : "M4 12h16m-7-7 7 7-7 7"} />
      </motion.svg>
    </motion.button>
  );
}
