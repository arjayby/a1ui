"use client";

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useIsPresent,
  useReducedMotion,
  type Transition,
} from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from "react";

// A critically damped spring, the one Motion resolves `visualDuration` with no bounce to. Written as
// stiffness and damping because Motion drops velocity on time-defined springs, and paging quickly
// sends a number back while it is still sliding out.
function spring(visualDuration: number) {
  const omega = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring", stiffness: omega * omega, damping: 2 * omega } as const;
}

export type PaginationItem = number | "start-ellipsis" | "end-ellipsis";

const range = (start: number, end: number) =>
  Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);

/**
 * Lists the page numbers and gaps to show. Once there are enough pages the list keeps the
 * same number of slots, so the bar stays the same width while the window moves.
 */
export function getPaginationItems({
  page,
  pageCount,
  siblingCount = 1,
  boundaryCount = 1,
}: {
  page: number;
  pageCount: number;
  siblingCount?: number;
  boundaryCount?: number;
}): PaginationItem[] {
  const count = Math.max(1, Math.floor(pageCount));
  const current = Math.min(count, Math.max(1, Math.round(page)));
  const siblings = Math.max(0, Math.floor(siblingCount));
  const boundary = Math.max(0, Math.floor(boundaryCount));

  // Short lists show every page.
  if (count <= 2 * boundary + 2 * siblings + 3) return range(1, count);

  const startPages = range(1, boundary);
  const endPages = range(count - boundary + 1, count);
  const siblingsStart = Math.max(
    Math.min(current - siblings, count - boundary - 2 * siblings - 1),
    boundary + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(current + siblings, boundary + 2 * siblings + 2),
    count - boundary - 1,
  );

  return [
    ...startPages,
    siblingsStart > boundary + 2 ? "start-ellipsis" : boundary + 1,
    ...range(siblingsStart, siblingsEnd),
    siblingsEnd < count - boundary - 1 ? "end-ellipsis" : count - boundary,
    ...endPages,
  ];
}

/** What the bar has to fit into, measured in pixels. */
type Room = {
  width: number;
  /** Both edge controls and the gaps beside them. */
  edges: number;
  gap: number;
  ellipsis: number;
  digit: number;
  /** Padding around a number, and the least a number takes up. */
  padding: number;
  min: number;
  /** Whether the full bar was already too wide when first measured. */
  narrow: boolean;
};

// Numbers may stand out of the container by this much in total before any are dropped. Ten pages
// need it in the 288 pixels a 320-pixel phone leaves.
const SLACK = 8;

function widthOf(items: PaginationItem[], room: Omit<Room, "narrow">) {
  const numbers = items.map((item) =>
    typeof item === "number"
      ? Math.max(room.min, room.padding + `${item}`.length * room.digit)
      : room.ellipsis,
  );
  return numbers.reduce((total, width) => total + width + room.gap, room.edges);
}

const fits = (items: PaginationItem[], room: Omit<Room, "narrow">) =>
  widthOf(items, room) <= room.width + SLACK;

/** The items for the current page, dropping siblings and then the outer pages until they fit. */
function fitItems(options: Parameters<typeof getPaginationItems>[0], room: Omit<Room, "narrow"> | null) {
  const full = getPaginationItems(options);
  if (!room || fits(full, room)) return full;
  const { siblingCount = 1, boundaryCount = 1 } = options;
  for (let siblings = Math.floor(siblingCount) - 1; siblings >= 0; siblings--) {
    const items = getPaginationItems({ ...options, siblingCount: siblings });
    if (fits(items, room)) return items;
  }
  for (let boundary = Math.floor(boundaryCount) - 1; boundary > 0; boundary--) {
    const items = getPaginationItems({ ...options, siblingCount: 0, boundaryCount: boundary });
    if (fits(items, room)) return items;
  }
  return getPaginationItems({ ...options, siblingCount: 0, boundaryCount: 0 });
}

export interface PaginationLinkProps {
  href?: string;
  className: string;
  children: ReactNode;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  "aria-label": string;
  "aria-current"?: "page";
  "data-slot": string;
}

export interface PaginationProps {
  /** The current page, starting at 1, when controlled by the caller. */
  page?: number;
  /** The initial page when uncontrolled. */
  defaultPage?: number;
  /** Total number of pages. */
  pageCount: number;
  /** Called with the page the user picked. Controlled usage requires the caller to update `page`. */
  onPageChange?: (page: number) => void;
  /** Pages shown on each side of the current page. Fewer are shown when the bar would not fit. */
  siblingCount?: number;
  /** Pages shown at the start and end, for as long as they fit once the siblings are gone. */
  boundaryCount?: number;
  /** Renders every control as a link to this URL instead of a button. */
  getHref?: (page: number) => string;
  /**
   * Renders an enabled control as a link element, such as a router `Link`, from the given props.
   * Implies link mode. Disabled previous and next controls stay plain anchors without an href.
   */
  renderLink?: (props: PaginationLinkProps, page: number) => ReactElement;
  /** Visible text of the previous control. Hidden below the `sm` breakpoint. */
  previousLabel?: ReactNode;
  /** Visible text of the next control. Hidden below the `sm` breakpoint. */
  nextLabel?: ReactNode;
  /** Names the navigation landmark. */
  "aria-label"?: string;
  /** Travel time of the active surface and the number reflow, in seconds. */
  duration?: number;
  className?: string;
}

const controlClass =
  "focus-visible:ring-ring/30 relative inline-flex h-8 min-w-8 cursor-pointer touch-manipulation items-center justify-center gap-1 rounded-md px-1.5 text-sm font-medium tabular-nums whitespace-nowrap outline-none transition-[color,background-color,scale] duration-100 ease-out select-none focus-visible:ring-3 motion-safe:active:scale-[0.96] sm:h-9 sm:min-w-9 sm:px-2";

const ellipsisClass = "inline-flex h-8 w-8 items-center justify-center select-none sm:h-9 sm:w-9";

const surfaceClass =
  "bg-primary pointer-events-none absolute inset-y-0 rounded-md forced-colors:bg-[Highlight]";

const enterVariants = {
  hidden: (direction: number) => ({ opacity: 0, x: direction * 12, scale: 0.8 }),
  shown: { opacity: 1, x: 0, scale: 1 },
  gone: (direction: number) => ({ opacity: 0, x: direction * -12, scale: 0.8 }),
};
const fadeVariants = { hidden: { opacity: 0 }, shown: { opacity: 1 }, gone: { opacity: 0 } };

function Chevron({ flip }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 shrink-0 ${flip ? "rotate-180" : ""}`}
    >
      <path d="M10 3.5 5.5 8l4.5 4.5" />
    </svg>
  );
}

export function Pagination({
  page,
  defaultPage = 1,
  pageCount,
  onPageChange,
  siblingCount = 1,
  boundaryCount = 1,
  getHref,
  renderLink,
  previousLabel = "Previous",
  nextLabel = "Next",
  "aria-label": ariaLabel = "Pagination",
  duration = 0.35,
  className,
}: PaginationProps) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const refocus = useRef(false);
  const reducedMotion = useReducedMotion() ?? false;
  const [internalPage, setInternalPage] = useState(defaultPage);
  const count = Math.max(1, Math.floor(Number.isFinite(pageCount) ? pageCount : 1));
  const raw = page ?? internalPage;
  const current = Math.min(count, Math.max(1, Math.round(Number.isFinite(raw) ? raw : 1)));

  // Remember which way the page moved so entering numbers slide in from that side.
  const [shown, setShown] = useState({ page: current, direction: 0 });
  if (shown.page !== current) setShown({ page: current, direction: Math.sign(current - shown.page) });
  const direction = shown.page === current ? shown.direction : Math.sign(current - shown.page);

  const seconds = reducedMotion ? 0 : Number.isFinite(duration) ? Math.max(0, duration) : 0.35;
  const transition: Transition = seconds === 0 ? { duration: 0 } : spring(seconds);
  const fade: Transition = seconds === 0 ? { duration: 0 } : { duration: seconds * 0.6, ease: "easeOut" };

  // A disabled previous or next control drops focus, so hand it to the current page instead.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    listRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
  }, [current]);

  const asLink = Boolean(getHref || renderLink);
  const select = (target: number, event: MouseEvent<HTMLElement>, edge: boolean) => {
    // Let the browser open links in a new tab or window without moving the page here.
    if (asLink && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0))
      return;
    const next = Math.min(count, Math.max(1, target));
    if (next === current) return;
    if (edge && (next === 1 || next === count)) refocus.current = true;
    if (page === undefined) setInternalPage(next);
    onPageChange?.(next);
  };
  const link: LinkOptions = { asLink, getHref, renderLink, onSelect: select };

  const options = { page: current, pageCount: count, siblingCount, boundaryCount };
  const [room, setRoom] = useState<Room | null>(null);
  const items = fitItems(options, room);
  const narrow = room?.narrow ?? false;
  // With numbers left out, the column still asks for the width of the full bar, so a container
  // that shrinks to fit grows again as soon as it can and the numbers come back.
  const wanted = room ? widthOf(getPaginationItems(options), room) : 0;
  const reduced = room !== null && wanted > room.width + SLACK;
  const measureRef = useRef<HTMLSpanElement>(null);

  // How wide every set of numbers would be follows from a few measurements, so the right one is
  // known without drawing it first. Taken again whenever the container, the edge controls or the
  // font change size.
  const measure = useEffectEvent(() => {
    const list = listRef.current;
    const nav = list?.closest("nav");
    const number = measureRef.current?.firstElementChild;
    const ellipsis = measureRef.current?.lastElementChild;
    if (!list || !nav?.clientWidth || !number || !ellipsis) return;
    const style = getComputedStyle(number);
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const edges = [...list.querySelectorAll<HTMLElement>("[data-edge]")];
    const next = {
      width: nav.clientWidth,
      edges: edges.reduce((total, edge) => total + edge.offsetWidth, gap),
      gap,
      ellipsis: ellipsis.getBoundingClientRect().width,
      digit: (number.getBoundingClientRect().width - padding) / 10,
      padding,
      min: parseFloat(style.minWidth) || 0,
    };
    setRoom((previous) =>
      previous && Object.entries(next).every(([key, value]) => previous[key as keyof Room] === value)
        ? previous
        : { ...next, narrow: previous?.narrow ?? !fits(getPaginationItems(options), next) },
    );
  });

  // One surface marks the current page and is moved to it with a transform, which the browser can run
  // by itself. It then stays smooth while the page is busy loading the results that were asked for.
  // Null until there is something to measure. The current page draws the surface itself until then, so
  // it is there in server-rendered HTML.
  const [surface, setSurface] = useState<{ x: number; width: number; travels: boolean } | null>(null);
  const placeSurface = useEffectEvent((travels: boolean) => {
    const list = listRef.current;
    const control = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!room || !list || !control?.offsetWidth) return;
    // Offsets leave out transforms, so a number that is still sliding counts as where it will land. A
    // sliding number is also the offset parent of what is in it.
    let x = 0;
    for (let element: Element | null = control; element instanceof HTMLElement && element !== list;) {
      x += element.offsetLeft;
      element = element.offsetParent;
    }
    const width = control.offsetWidth;
    setSurface((last) => (last?.x === x && last.width === width ? last : { x, width, travels }));
  });

  useLayoutEffect(() => {
    measure();
    const list = listRef.current;
    const nav = list?.closest("nav");
    if (!list || !nav || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      measure();
      placeSurface(false);
    });
    observer.observe(nav);
    if (measureRef.current) observer.observe(measureRef.current);
    for (const edge of list.querySelectorAll("[data-edge]")) observer.observe(edge);
    return () => observer.disconnect();
  }, [narrow]);

  // The numbers slide whenever the list changes, so the surface goes with them.
  const listed = items.join();
  const measured = room !== null;
  useLayoutEffect(() => placeSurface(true), [current, listed, narrow, measured]);

  const prevDisabled = current <= 1;
  const nextDisabled = current >= count;
  const edgeClass =
    "text-muted-foreground hover:text-foreground hover:bg-muted data-disabled:text-muted-foreground aria-disabled:text-muted-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

  return (
    <nav
      aria-label={ariaLabel}
      data-slot="pagination"
      data-page={current}
      // The column may be narrower than the list, so a container that shrinks to fit is measured at
      // the room it has instead of being held open by the numbers.
      className={`relative grid w-full grid-cols-[minmax(0,max-content)] justify-center justify-items-center ${className ?? ""}`}
      style={reduced ? { gridTemplateColumns: `minmax(0, ${wanted}px)` } : undefined}
    >
      {/* A bar that was too wide on load starts over with fewer numbers, so nothing is seen moving. */}
      <LayoutGroup key={narrow ? "narrow" : "full"} id={narrow ? `${id}-narrow` : id}>
        <div className="group/list relative isolate">
          {surface && (
            <motion.span
              aria-hidden="true"
              data-slot="pagination-active"
              initial={false}
              animate={{ x: surface.x, width: surface.width }}
              transition={surface.travels ? transition : { duration: 0 }}
              // Pressing the current page presses the surface with it.
              className={`${surfaceClass} left-0 transition-[scale] duration-100 ease-out motion-safe:group-has-[[aria-current=page]:active]/list:scale-[0.96]`}
            />
          )}
          <ul
            ref={listRef}
            data-slot="pagination-list"
            className="relative flex items-center gap-0.5 sm:gap-1"
          >
            <motion.li layout="position" transition={transition} data-slot="pagination-item" data-edge="">
              <Control
                {...link}
                target={current - 1}
                slot="pagination-previous"
                label="Previous page"
                disabled={prevDisabled}
                className={`${edgeClass} sm:pr-3`}
              >
                <Chevron />
                {previousLabel && <span className="hidden sm:inline">{previousLabel}</span>}
              </Control>
            </motion.li>
            <PaginationContext.Provider value={{ current, placed: surface !== null, link }}>
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                {items.map((item) => {
                  if (typeof item === "string")
                    return (
                      <motion.li
                        key={item}
                        layout="position"
                        aria-hidden="true"
                        data-slot="pagination-ellipsis"
                        custom={direction}
                        variants={fadeVariants}
                        initial="hidden"
                        animate="shown"
                        exit="gone"
                        transition={{ ...fade, layout: transition }}
                        className={`text-muted-foreground ${ellipsisClass}`}
                      >
                        …
                      </motion.li>
                    );
                  return (
                    <motion.li
                      key={item}
                      layout="position"
                      data-slot="pagination-item"
                      custom={direction}
                      variants={enterVariants}
                      initial="hidden"
                      animate="shown"
                      exit="gone"
                      transition={{ ...transition, opacity: fade, layout: transition }}
                    >
                      <PageNumber page={item} />
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </PaginationContext.Provider>
            <motion.li layout="position" transition={transition} data-slot="pagination-item" data-edge="">
              <Control
                {...link}
                target={current + 1}
                slot="pagination-next"
                label="Next page"
                disabled={nextDisabled}
                className={`${edgeClass} sm:pl-3`}
              >
                {nextLabel && <span className="hidden sm:inline">{nextLabel}</span>}
                <Chevron flip />
              </Control>
            </motion.li>
          </ul>
        </div>
      </LayoutGroup>
      {/* Ten digits and a gap, only ever measured. Generated content, so they are not found as text. */}
      <span ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute flex">
        <span className={`${controlClass} before:content-['0000000000']`} />
        <span className={ellipsisClass} />
      </span>
    </nav>
  );
}

type LinkOptions = {
  asLink: boolean;
  getHref?: (page: number) => string;
  renderLink?: (props: PaginationLinkProps, page: number) => ReactElement;
  onSelect: (target: number, event: MouseEvent<HTMLElement>, edge: boolean) => void;
};

const PaginationContext = createContext<{
  current: number;
  /** Whether the list's own surface is up. */
  placed: boolean;
  link: LinkOptions;
} | null>(null);

// Reads the current page from context so a number that is animating out of the window
// re-renders as inactive instead of keeping the props it had when it left.
function PageNumber({ page }: { page: number }) {
  const context = useContext(PaginationContext)!;
  const present = useIsPresent();
  const active = present && page === context.current;
  if (!present)
    return (
      <span aria-hidden="true" className={`${controlClass} text-muted-foreground`}>
        {page}
      </span>
    );

  return (
    <Control
      {...context.link}
      target={page}
      slot="pagination-link"
      label={`Page ${page}`}
      active={active}
      className={
        active
          ? "text-primary-foreground forced-colors:text-[HighlightText]"
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
      }
    >
      {active && !context.placed && (
        <span
          aria-hidden="true"
          data-slot="pagination-active"
          className={`${surfaceClass} inset-x-0 -z-10`}
        />
      )}
      {page}
    </Control>
  );
}

function Control({
  target,
  slot,
  label,
  disabled = false,
  active = false,
  className,
  children,
  asLink,
  getHref,
  renderLink,
  onSelect,
}: {
  target: number;
  slot: string;
  label: string;
  disabled?: boolean;
  active?: boolean;
  className: string;
  children: ReactNode;
} & LinkOptions) {
  const shared = {
    className: `${controlClass} ${className}`,
    children,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (disabled) event.preventDefault();
      else onSelect(target, event, slot !== "pagination-link");
    },
    "aria-label": label,
    "aria-current": active ? ("page" as const) : undefined,
    "data-slot": slot,
  };
  if (!asLink)
    return <button {...shared} type="button" disabled={disabled} data-disabled={disabled || undefined} />;
  // A disabled link has nowhere to go, so it drops its href and stays a plain anchor.
  if (disabled) return <a {...shared} role="link" aria-disabled="true" />;
  const props: PaginationLinkProps = { ...shared, href: getHref?.(target) };
  return renderLink ? renderLink(props, target) : <a {...props} />;
}
