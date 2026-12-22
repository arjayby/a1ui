"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  animate,
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Transition,
  type Variants,
} from "motion/react";
import {
  createContext,
  useEffect,
  useEffectEvent,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";

export interface CommandPaletteItem {
  /** Stable and unique among its siblings. Rows keep their identity through it while results reorder. */
  id: string;
  label: string;
  description?: string;
  /** Extra search terms that match without being shown. */
  keywords?: string[];
  icon?: ReactNode;
  /** Keys shown as a hint, such as `["⌘", "N"]`. The palette does not bind them. */
  shortcut?: string[];
  /** Heading the item is listed under. Items without one come first. */
  group?: string;
  disabled?: boolean;
  /** Opens a nested page of items instead of running. */
  children?: CommandPaletteItem[];
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  items: CommandPaletteItem[];
  /** Called with the item that ran, after the item's own `onSelect`. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Whether the palette is open when controlled by the caller. */
  open?: boolean;
  /** Whether the palette starts open when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Key that toggles the palette together with ⌘ or Ctrl. `false` turns the shortcut off. */
  shortcut?: string | false;
  /** Render the built-in trigger button. Turn it off to open the palette from your own control. */
  trigger?: boolean;
  placeholder?: string;
  /** Shown when nothing matches. Defaults to a line that quotes the query. */
  emptyMessage?: ReactNode;
  /** Accessible name of the dialog and its list. */
  label?: string;
  /** Classes for the trigger button. */
  className?: string;
  /** Trigger content. Defaults to a search label with the shortcut hint. */
  children?: ReactNode;
}

export interface CommandMatch {
  /** Higher is a better match. */
  score: number;
  /** Positions in the text of the matched characters, in order. */
  indices: number[];
}

const NO_MATCH = Number.NEGATIVE_INFINITY;
const GAP_OUTER = -0.005;
const GAP_INNER = -0.01;
const RUN = 1;

/** How much a match at each position is worth: word starts and camelCase humps beat mid-word letters. */
function positionBonus(text: string, index: number) {
  if (index === 0) return 0.9;
  const before = text[index - 1];
  if (/[\s\-_/.:]/.test(before)) return 0.8;
  const here = text[index];
  if (before === before.toLowerCase() && here !== here.toLowerCase()) return 0.7;
  return 0;
}

// Letters that are a variant of another one without carrying a separate accent to take off.
const LETTERS: Record<string, string> = {
  ı: "i",
  ł: "l",
  đ: "d",
  ð: "d",
  ħ: "h",
  ø: "o",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  þ: "th",
  ς: "σ",
};

/**
 * Lowercases text and takes its accents off, one written character at a time, so "wisniewska" finds
 * "Wiśniewska". `sources[i]` is where in the text the character behind `folded[i]` starts and ends.
 * Only the accents of Latin, Greek and Cyrillic go: marks in other scripts make different letters.
 */
function fold(text: string) {
  let folded = "";
  const sources: [start: number, end: number][] = [];
  for (const { 0: character, index } of text.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    let plain = character.toLowerCase();
    // Plain English letters have nothing to take off, and a long list folds thousands of them.
    if (plain.length > 1 || plain > "\x7f") {
      plain = plain
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .normalize("NFC")
        .replace(/[ıłđðħøßæœþς]/g, (letter) => LETTERS[letter]);
    }
    folded += plain;
    for (let unit = 0; unit < plain.length; unit++) sources.push([index, index + character.length]);
  }
  return { folded, sources };
}

/**
 * Matches the query's characters in order anywhere in the text, ignoring case and accents, and picks
 * the alignment that favors word starts and unbroken runs. Returns `null` when a character is missing.
 */
export function matchCommand(query: string, text: string): CommandMatch | null {
  const needle = fold(query).folded.replace(/\s+/g, "");
  if (!needle) return { score: 0, indices: [] };
  const { folded: hay, sources } = fold(text);
  const rows = needle.length;
  const columns = hay.length;
  if (rows > columns) return null;

  // ending[i][j]: best score with needle[i] matched exactly at hay[j].
  // within[i][j]: best score for needle[0..i] matched anywhere in hay[0..j].
  const ending: number[][] = [];
  const within: number[][] = [];
  for (let i = 0; i < rows; i++) {
    const endingRow = new Array<number>(columns).fill(NO_MATCH);
    const withinRow = new Array<number>(columns).fill(NO_MATCH);
    const gap = i === rows - 1 ? GAP_OUTER : GAP_INNER;
    let best = NO_MATCH;
    for (let j = 0; j < columns; j++) {
      if (needle[i] === hay[j]) {
        let score = NO_MATCH;
        if (i === 0) score = j * GAP_OUTER + positionBonus(text, sources[j][0]);
        else if (j > 0) {
          score = Math.max(
            within[i - 1][j - 1] + positionBonus(text, sources[j][0]),
            ending[i - 1][j - 1] + RUN,
          );
        }
        endingRow[j] = score;
        best = Math.max(score, best + gap);
      } else {
        best += gap;
      }
      withinRow[j] = best;
    }
    ending.push(endingRow);
    within.push(withinRow);
  }

  const score = within[rows - 1][columns - 1];
  if (score === NO_MATCH) return null;

  // Walk back from the end to recover which characters the best alignment used.
  const used = new Array<number>(rows);
  let inRun = false;
  for (let i = rows - 1, j = columns - 1; i >= 0; i--) {
    for (; j >= 0; j--) {
      if (ending[i][j] !== NO_MATCH && (inRun || ending[i][j] === within[i][j])) {
        inRun = i > 0 && j > 0 && within[i][j] === ending[i - 1][j - 1] + RUN;
        used[i] = j--;
        break;
      }
    }
  }
  // The whole character is marked, with its accent, even when only part of it was typed.
  const indices: number[] = [];
  for (const position of used) {
    const [start, end] = sources[position];
    for (let index = start; index < end; index++) {
      if (index > (indices.at(-1) ?? -1)) indices.push(index);
    }
  }
  return { score, indices };
}

type Row = { item: CommandPaletteItem; domId: string; indices: number[]; score: number; order: number };
type Section = { key: string; heading?: string; rows: Row[]; best: number; order: number };

/** Filters and ranks one page of items, keeping them under their headings. */
function buildSections(items: CommandPaletteItem[], query: string, idPrefix: string) {
  const searching = query.trim() !== "";
  const sections = new Map<string, Section>();
  items.forEach((item, order) => {
    let match: CommandMatch | null = { score: 0, indices: [] };
    if (searching) {
      match = matchCommand(query, item.label);
      for (const keyword of item.keywords ?? []) {
        // A keyword hit ranks slightly below the same hit in the label, and marks nothing.
        const hit = matchCommand(query, keyword);
        if (hit && (!match || hit.score * 0.9 > match.score)) {
          match = { score: hit.score * 0.9, indices: match?.indices ?? [] };
        }
      }
    }
    if (!match) return;
    const key = item.group ?? "";
    let section = sections.get(key);
    if (!section) {
      section = { key, heading: item.group, rows: [], best: NO_MATCH, order };
      sections.set(key, section);
    }
    section.rows.push({ item, domId: `${idPrefix}-${order}`, order, ...match });
    section.best = Math.max(section.best, match.score);
  });

  const ordered = [...sections.values()];
  if (searching) {
    for (const section of ordered) section.rows.sort((a, b) => b.score - a.score || a.order - b.order);
    ordered.sort((a, b) => b.best - a.best || a.order - b.order);
  } else {
    ordered.sort((a, b) => Number(a.key !== "") - Number(b.key !== "") || a.order - b.order);
  }
  return ordered;
}

/** The label with each run of matched characters wrapped in a `mark`. */
function Marked({ text, indices }: { text: string; indices: number[] }) {
  if (!indices.length) return text;
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (let i = 0; i < indices.length;) {
    let end = i;
    while (indices[end + 1] === indices[end] + 1) end++;
    if (indices[i] > cursor) parts.push(text.slice(cursor, indices[i]));
    parts.push(
      <mark
        key={indices[i]}
        className="text-foreground bg-transparent font-semibold contrast-more:underline contrast-more:underline-offset-2"
      >
        {text.slice(indices[i], indices[end] + 1)}
      </mark>,
    );
    cursor = indices[end] + 1;
    i = end + 1;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
}

/**
 * A critically damped spring, named by how long it takes to respond in seconds. It settles without
 * a bounce. It is given as stiffness and damping because Motion only carries the live velocity into a
 * retarget for springs defined by their physics, and that is what lets a move be redirected mid-flight
 * without stalling.
 */
function settle(response: number) {
  const frequency = (2 * Math.PI) / response;
  return { type: "spring", stiffness: frequency * frequency, damping: 2 * frequency, mass: 1 } as const;
}

// The surface, its scrim, the list's height, and rows and pages changing places.
const MOVE = settle(0.35);
// The highlight and the back button, which answer the keyboard and the pointer directly.
const GLIDE = settle(0.22);
// Rows, groups, pages, and the empty message appearing and leaving.
const FADE = settle(0.15);
// Reduced motion keeps opacity only, as a short cross-fade.
const CROSS_FADE = { duration: 0.15, ease: "easeOut" } as const;

/** An element's resting top inside an ancestor. Offsets ignore transforms, so motion in flight does not count. */
function restingTop(element: HTMLElement, ancestor: HTMLElement | null) {
  let top = 0;
  for (let node: HTMLElement | null = element; node && node !== ancestor;) {
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return top;
}

const noopSubscribe = () => () => {};

/** Apple keyboards label the modifier ⌘, the rest Ctrl. Assumes ⌘ until the browser can say. */
function useAppleKeyboard() {
  return useSyncExternalStore(
    noopSubscribe,
    () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent),
    () => true,
  );
}

const keyClass =
  "border-border bg-background/60 text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] border px-1 font-sans text-[0.6875rem] leading-none font-medium";

// A translucent material over the scrim. It turns solid when the system asks for less transparency
// or more contrast, and takes a full-strength border for the latter.
const surfaceClass =
  "bg-popover/75 text-popover-foreground border-border backdrop-blur-2xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-popover [@media(prefers-reduced-transparency:reduce)]:backdrop-filter-none contrast-more:bg-popover contrast-more:border-foreground contrast-more:backdrop-filter-none";

// The trigger is a button drawn like a text field, so it reads as a search box, and taller on touch
// and narrow screens. It stands on the usual theme tokens. The variables with a fallback are optional
// and match it to a site's own fields. Unlike a field it takes no typing, so keyboard focus gets a full ring.
const triggerClass =
  "border-input text-muted-foreground inline-flex h-9 w-auto min-w-56 cursor-pointer items-center gap-2 rounded-md border bg-[var(--control-background,transparent)] py-1 pr-1.5 pl-3 text-left font-sans text-[length:var(--type-body-size,0.875rem)] leading-6 tracking-normal transition-[border-color] duration-120 ease-[ease] select-none hover:border-[var(--line-strong,var(--ring))] hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/30 focus-visible:ring-3 focus-visible:outline-hidden motion-reduce:transition-none max-md:min-h-11 pointer-coarse:min-h-11";

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      className={className}
    >
      <circle cx="7" cy="7" r="4.25" />
      <path d="M10.25 10.25 13.5 13.5" />
    </svg>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  );
}

export function CommandPalette({
  items,
  onSelect,
  open,
  defaultOpen = false,
  onOpenChange,
  shortcut = "k",
  trigger = true,
  placeholder = "Search commands…",
  emptyMessage,
  label = "Command palette",
  className,
  children,
}: CommandPaletteProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const apple = useAppleKeyboard();
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const current = open ?? internalOpen;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  // The element that had focus when the palette opened. Focus returns to it on close.
  const [opener, setOpener] = useState<HTMLElement | null>(null);

  // Keep the popup rendered after closing until its exit animation reports that it finished.
  const [present, setPresent] = useState(current);
  if (current && !present) {
    setPresent(true);
    const focused = document.activeElement;
    setOpener(focused instanceof HTMLElement && focused !== document.body ? focused : null);
  }

  const setOpen = (next: boolean) => {
    if (open === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };

  const key = shortcut ? shortcut.toLowerCase() : null;
  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== key || !(event.metaKey || event.ctrlKey)) return;
    if (event.altKey || event.shiftKey || event.repeat || event.isComposing) return;
    event.preventDefault();
    setOpen(!current);
  });
  useEffect(() => {
    if (!key) return;
    const listener = (event: KeyboardEvent) => onShortcut(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [key]);

  const hint = key ? [apple ? "⌘" : "Ctrl", key.toUpperCase()] : null;

  return (
    <DialogPrimitive.Root open={current} onOpenChange={setOpen}>
      {trigger && (
        <DialogPrimitive.Trigger
          ref={triggerRef}
          data-slot="command-palette-trigger"
          aria-keyshortcuts={key ? `Meta+${key.toUpperCase()} Control+${key.toUpperCase()}` : undefined}
          className={`${triggerClass} ${className ?? ""}`}
        >
          {children ?? (
            <>
              <SearchIcon className="size-4 shrink-0" />
              <span className="flex-1 text-left">Search</span>
              {hint && (
                <span aria-hidden="true" className="flex items-center gap-1.5">
                  {hint.map((keyLabel) => (
                    <kbd key={keyLabel} className={keyClass}>
                      {keyLabel}
                    </kbd>
                  ))}
                </span>
              )}
            </>
          )}
        </DialogPrimitive.Trigger>
      )}
      {(present || current) && (
        <PaletteLayer
          open={current}
          reducedMotion={reducedMotion}
          label={label}
          finalFocus={() => (opener?.isConnected ? opener : triggerRef.current) ?? true}
          onExited={() => setPresent(false)}
        >
          <PalettePanel
            items={items}
            label={label}
            placeholder={placeholder}
            emptyMessage={emptyMessage}
            reducedMotion={reducedMotion}
            onRun={(item) => {
              item.onSelect?.();
              onSelect?.(item);
              setOpen(false);
            }}
          />
        </PaletteLayer>
      )}
    </DialogPrimitive.Root>
  );
}

interface PaletteLayerProps {
  open: boolean;
  reducedMotion: boolean;
  label: string;
  finalFocus: () => HTMLElement | boolean;
  onExited: () => void;
  children: ReactNode;
}

// Mounted fresh for every opening, so the panel's state starts over each time.
function PaletteLayer({ open, reducedMotion, label, finalFocus, onExited, children }: PaletteLayerProps) {
  // How far open the palette is drawn, from 0 to 1. The docs search dialog's motion hangs off this one
  // value: the scrim and the surface fade with it, and the surface settles in from slightly larger.
  // One spring moves it, so closing mid-open (or reopening mid-close) turns everything around from
  // where it is drawn, at the speed it has, and the way out is always the way in. Reduced motion keeps
  // the fade only.
  //
  // It is drawn through inline styles on purpose. Base UI waits for the popup's own animations to end
  // before it unlocks the page and hands focus back, and a motion value is not one of them, so both
  // happen the moment closing starts instead of after the fade.
  const presence = useMotionValue(0);
  const scale = useTransform(presence, [0, 1], [1.06, 1]);
  const exited = useEffectEvent(onExited);
  useLayoutEffect(() => {
    // A spring's tail runs on after the eye stops seeing it. On the way out it counts as done once the
    // surface is invisible, so the layer unmounts without waiting for the rest.
    const spring = open ? MOVE : { ...MOVE, restDelta: 0.01, restSpeed: 0.5 };
    const controls = animate(presence, open ? 1 : 0, {
      ...(reducedMotion ? CROSS_FADE : spring),
      onComplete: () => {
        if (!open) exited();
      },
    });
    return () => controls.stop();
  }, [open, reducedMotion, presence]);

  return (
    <DialogPrimitive.Portal keepMounted>
      <DialogPrimitive.Backdrop
        data-slot="command-palette-scrim"
        hidden={false}
        // A fading scrim lets clicks through, so the trigger can reopen the palette mid-exit.
        style={{ pointerEvents: open ? undefined : "none" }}
        className="bg-foreground/25 dark:bg-background/70 fixed inset-0 z-50 backdrop-blur-xs"
        render={<motion.div style={{ opacity: presence }} />}
      />
      <DialogPrimitive.Viewport
        data-slot="command-palette-viewport"
        hidden={false}
        className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[max(1rem,12vh)]"
      >
        <DialogPrimitive.Popup
          aria-label={label}
          data-slot="command-palette"
          data-state={open ? "open" : "closed"}
          hidden={false}
          // While closing, the popup only plays its exit and can no longer be focused or clicked.
          inert={!open}
          finalFocus={finalFocus}
          // Focus stays in the input: a press on a row or the back button must not take it.
          onMouseDown={(event) => {
            if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
          }}
          className={`${surfaceClass} relative isolate flex w-full max-w-xl flex-col overflow-hidden rounded-xl border shadow-2xl outline-none`}
          render={<motion.div style={{ opacity: presence, scale: reducedMotion ? 1 : scale }} />}
        >
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  );
}

interface PalettePanelProps {
  items: CommandPaletteItem[];
  label: string;
  placeholder: string;
  emptyMessage?: ReactNode;
  reducedMotion: boolean;
  onRun: (item: CommandPaletteItem) => void;
}

// Whatever is on its way out stops taking the pointer at once, so a row that has already left the
// results can neither be run nor pull the highlight while it fades.
const pageVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 16 }),
  rest: { opacity: 1, x: 0, pointerEvents: "auto" },
  exit: (direction: number) => ({ opacity: 0, x: direction * -16, pointerEvents: "none" }),
};
const fadeVariants: Variants = {
  enter: { opacity: 0 },
  rest: { opacity: 1, pointerEvents: "auto" },
  exit: { opacity: 0, pointerEvents: "none" },
};

// The order the panel's rows are in. It is a context so that rows on their way out hear about a change
// too, although they no longer get new props.
const Arrangement = createContext("");

/**
 * Glides an element from where it is drawn to its new resting place whenever the arrangement changes.
 * The offset rides one spring, retargeted from its live position and velocity, so results that change
 * again mid-flight bend the path instead of restarting it. Nothing waits on it: the layout is already
 * final, and only the drawing catches up.
 */
function useGlide(elementId: string, enabled: boolean) {
  const arrangement = useContext(Arrangement);
  const present = useIsPresent();
  const y = useMotionValue(0);
  // Where the layout puts the element, and where on screen it is heading. The two differ only for a row
  // on its way out, which is lifted out of the flow and finishes the move it was making while it fades.
  const place = useRef<{ base: number; goal: number } | null>(null);
  useLayoutEffect(() => {
    const element = document.getElementById(elementId);
    if (!element) return;
    const base = restingTop(element, element.closest<HTMLElement>('[role="listbox"]'));
    const last = place.current;
    const goal = present || !last ? base : last.goal;
    place.current = { base, goal };
    if (!last || (last.base === base && last.goal === goal)) return;
    if (!enabled) {
      y.jump(goal - base);
      return;
    }
    const velocity = y.getVelocity();
    y.jump(last.base + y.get() - base);
    animate(y, goal - base, { ...MOVE, velocity });
  }, [elementId, arrangement, present, enabled, y]);
  return y;
}

function PalettePanel({ items, label, placeholder, emptyMessage, reducedMotion, onRun }: PalettePanelProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  // Ids of the items whose nested pages are open, outermost first.
  const [path, setPath] = useState<string[]>([]);
  // 1 while going deeper and -1 while coming back, so a page leaves the way it came in.
  const [direction, setDirection] = useState(1);
  // The row the highlight sits on. `id: null` means the first row. `reveal` scrolls it into view, which
  // only keyboard moves and new results ask for: the pointer is already where it points.
  const [cursor, setCursor] = useState<{ id: string | null; reveal: boolean }>({ id: null, reveal: false });
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const height = useMotionValue<number | string>("auto");
  // One highlight for the whole list, moved to the active row. Where it last went, so it is only retargeted
  // when the row actually sits somewhere else.
  const highlightY = useMotionValue(0);
  const highlightHeight = useMotionValue(0);
  const highlightOpacity = useMotionValue(0);
  const highlightTarget = useRef<{ top: number; height: number } | null>(null);

  // Resolve the open pages against the latest items, dropping any that no longer exist.
  const trail: CommandPaletteItem[] = [];
  let pageItems = items;
  for (const step of path) {
    const parent = pageItems.find((item) => item.id === step);
    if (!parent?.children?.length) break;
    trail.push(parent);
    pageItems = parent.children;
  }
  const parent = trail.at(-1);
  const pageKey = trail.map((item) => item.id).join("/");

  const sections = buildSections(pageItems, query, `${id}-${trail.length}`);
  const rows = sections.flatMap((section) => section.rows);
  const enabled = rows.filter((row) => !row.item.disabled);
  const active = enabled.find((row) => row.item.id === cursor.id) ?? enabled[0];
  const activeIndex = active ? enabled.indexOf(active) : -1;

  const fade: Transition = reducedMotion ? { duration: 0.1 } : FADE;
  const activeId = active?.domId;
  // Changes whenever a row could have moved: a different page, set of rows, or order.
  const arrangement = rows.map((row) => row.domId).join(" ");

  // Glide the highlight to the active row's resting place. It springs from wherever it is, at whatever
  // speed it has, so held arrow keys and a moving pointer keep redirecting one motion instead of
  // queueing new ones. It appears in place instead of flying in, and reduced motion moves it without
  // travel.
  const placeHighlight = useEffectEvent(() => {
    const list = listRef.current;
    const row = activeId ? document.getElementById(activeId) : null;
    if (!list || !row) {
      highlightOpacity.set(0);
      highlightTarget.current = null;
      return;
    }
    const last = highlightTarget.current;
    const next = { top: restingTop(row, list), height: row.offsetHeight };
    highlightTarget.current = next;
    highlightOpacity.set(1);
    if (!last || reducedMotion) {
      highlightY.jump(next.top);
      highlightHeight.jump(next.height);
      return;
    }
    if (last.top !== next.top) animate(highlightY, next.top, GLIDE);
    if (last.height !== next.height) animate(highlightHeight, next.height, GLIDE);
  });
  useLayoutEffect(() => {
    placeHighlight();
  }, [activeId, arrangement]);

  // The list's height follows its content on a spring, so the surface resizes with the results
  // instead of snapping. Retargeting mid-flight continues from the live height and velocity.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    let first = true;
    const measure = () => {
      const applied = scroller.style.height;
      scroller.style.height = "auto";
      const natural = scroller.offsetHeight;
      scroller.style.height = applied;
      if (first || reducedMotion) height.jump(natural);
      else animate(height, natural, MOVE);
      first = false;
      // Rows can change height without changing order, such as when a font finishes loading.
      placeHighlight();
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [height, reducedMotion]);

  // Keep the highlighted row in view. Offsets describe the resting layout, so a row still gliding to
  // its new place is revealed where it will land.
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!cursor.reveal || !scroller) return;
    if (activeIndex <= 0) {
      scroller.scrollTop = 0;
      return;
    }
    if (activeIndex === enabled.length - 1) {
      scroller.scrollTop = scroller.scrollHeight;
      return;
    }
    const row = active && document.getElementById(active.domId);
    if (!row) return;
    const top = restingTop(row, scroller);
    const margin = 6;
    if (top - margin < scroller.scrollTop) scroller.scrollTop = top - margin;
    else if (top + row.offsetHeight + margin > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = top + row.offsetHeight + margin - scroller.clientHeight;
    }
    // `cursor` changes identity on every move, including ones that land on the same row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  const run = (item: CommandPaletteItem) => {
    if (item.disabled) return;
    if (!item.children?.length) {
      onRun(item);
      return;
    }
    setPath([...trail.map((step) => step.id), item.id]);
    setDirection(1);
    setQuery("");
    setCursor({ id: null, reveal: true });
  };

  const back = () => {
    if (!parent) return;
    setPath(trail.slice(0, -1).map((step) => step.id));
    setDirection(-1);
    setQuery("");
    // Land on the item this page was opened from.
    setCursor({ id: parent.id, reveal: true });
  };

  const moveTo = (index: number) => {
    const row = enabled[Math.max(0, Math.min(enabled.length - 1, index))];
    if (row) setCursor({ id: row.item.id, reveal: true });
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveTo(activeIndex + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveTo(activeIndex - 1);
        break;
      case "Home":
        event.preventDefault();
        moveTo(0);
        break;
      case "End":
        event.preventDefault();
        moveTo(enabled.length - 1);
        break;
      case "Enter":
        event.preventDefault();
        if (active) run(active.item);
        break;
      case "Tab":
        // The input is the palette's only stop, so Tab has nowhere to go.
        event.preventDefault();
        break;
      case "Backspace":
        if (query === "" && parent) {
          event.preventDefault();
          back();
        }
        break;
    }
  };

  // Rows that glide or scroll under a resting pointer fire moves too. Only a pointer that actually
  // travelled takes the highlight, so it never pulls it back from the keyboard.
  const pointAt = (event: ReactPointerEvent, item: CommandPaletteItem) => {
    const last = pointer.current;
    pointer.current = { x: event.clientX, y: event.clientY };
    if (!last || (last.x === event.clientX && last.y === event.clientY)) return;
    if (!item.disabled && item.id !== active?.item.id) setCursor({ id: item.id, reveal: false });
  };

  const listId = `${id}-list`;
  const count = rows.length;

  return (
    <>
      <div className="border-border flex h-12 shrink-0 items-center gap-2.5 border-b px-3.5">
        <SearchIcon className="text-muted-foreground size-4 shrink-0" />
        <AnimatePresence initial={false} mode="popLayout">
          {parent && (
            <motion.button
              key={pageKey}
              type="button"
              tabIndex={-1}
              data-slot="command-palette-back"
              aria-label={`Back from ${parent.label}`}
              onClick={back}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
              whileTap={reducedMotion ? undefined : { scale: 0.95 }}
              transition={reducedMotion ? { duration: 0.1 } : GLIDE}
              className="bg-foreground/8 text-foreground contrast-more:border-foreground inline-flex h-6 max-w-40 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-transparent pr-2 pl-1 text-xs font-medium"
            >
              <Chevron className="size-3 shrink-0 rotate-180" />
              <span className="truncate">{parent.label}</span>
            </motion.button>
          )}
        </AnimatePresence>
        <input
          role="combobox"
          aria-label={parent ? `Search ${parent.label}` : placeholder}
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active?.domId}
          data-slot="command-palette-input"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder={parent ? `Search ${parent.label.toLowerCase()}…` : placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setCursor({ id: null, reveal: true });
          }}
          onKeyDown={onKeyDown}
          className="placeholder:text-muted-foreground h-full min-w-0 flex-1 bg-transparent text-base outline-none"
        />
      </div>

      <motion.div
        ref={scrollerRef}
        // Browsers put a scrollable box in the tab order. Focus belongs to the input.
        tabIndex={-1}
        data-slot="command-palette-list"
        style={{ height }}
        className="relative max-h-[min(22rem,55dvh)] overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div ref={contentRef} className="relative p-1.5">
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={parent?.label ?? label}
            className="relative isolate"
          >
            <motion.div
              aria-hidden="true"
              data-slot="command-palette-highlight"
              style={{ y: highlightY, height: highlightHeight, opacity: highlightOpacity }}
              className="bg-foreground/8 contrast-more:ring-foreground [[role=listbox]:has([role=option]:not([aria-disabled]):active)>&]:bg-foreground/12 pointer-events-none absolute inset-x-0 top-0 -z-10 rounded-lg contrast-more:ring-1 contrast-more:ring-inset"
            />
            <Arrangement value={arrangement}>
              <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                <motion.div
                  key={pageKey}
                  role="presentation"
                  custom={direction}
                  variants={reducedMotion ? fadeVariants : pageVariants}
                  initial="enter"
                  animate="rest"
                  exit="exit"
                  transition={reducedMotion ? { duration: 0.1 } : { x: MOVE, opacity: FADE }}
                  className="relative"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {sections.map((section) => (
                      <motion.div
                        key={section.key}
                        role={section.heading ? "group" : "presentation"}
                        aria-labelledby={
                          section.heading ? `${id}-${trail.length}-${section.order}-heading` : undefined
                        }
                        variants={fadeVariants}
                        initial="enter"
                        animate="rest"
                        exit="exit"
                        transition={fade}
                        className="relative"
                      >
                        {section.heading && (
                          <PaletteHeading
                            id={`${id}-${trail.length}-${section.order}-heading`}
                            reducedMotion={reducedMotion}
                          >
                            {section.heading}
                          </PaletteHeading>
                        )}
                        <AnimatePresence initial={false} mode="popLayout">
                          {section.rows.map((row) => (
                            <PaletteRow
                              key={row.item.id}
                              row={row}
                              active={row === active}
                              reducedMotion={reducedMotion}
                              transition={fade}
                              onPoint={pointAt}
                              onPress={(item) => {
                                if (!item.disabled) setCursor({ id: item.id, reveal: false });
                              }}
                              onRun={run}
                            />
                          ))}
                        </AnimatePresence>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              </AnimatePresence>
            </Arrangement>
          </div>
          {count === 0 && (
            <motion.p
              data-slot="command-palette-empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reducedMotion ? CROSS_FADE : FADE}
              className="text-muted-foreground px-4 py-8 text-center text-sm text-balance"
            >
              {emptyMessage ?? (query.trim() ? <>No results for “{query.trim()}”</> : "Nothing here yet")}
            </motion.p>
          )}
        </div>
      </motion.div>

      <div
        aria-hidden="true"
        data-slot="command-palette-hints"
        className="border-border text-muted-foreground flex shrink-0 items-center gap-4 border-t px-3.5 py-2 text-xs [@media(pointer:coarse)]:hidden"
      >
        <span className="flex items-center gap-1.5">
          <kbd className={keyClass}>↑</kbd>
          <kbd className={keyClass}>↓</kbd>
          Navigate
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className={keyClass}>↵</kbd>
          {active?.item.children?.length ? "Open" : "Run"}
        </span>
        {parent && (
          <span className="flex items-center gap-1.5">
            <kbd className={keyClass}>⌫</kbd>
            Back
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          <kbd className={keyClass}>Esc</kbd>
          Close
        </span>
      </div>

      <div role="status" aria-live="polite" className="sr-only">
        {count === 0 ? "No results" : `${count} ${count === 1 ? "result" : "results"}`}
      </div>
    </>
  );
}

interface PaletteHeadingProps {
  id: string;
  reducedMotion: boolean;
  children: ReactNode;
}

// A heading travels with its rows when the groups reorder.
function PaletteHeading({ id, reducedMotion, children }: PaletteHeadingProps) {
  const y = useGlide(id, !reducedMotion);
  return (
    <motion.div
      id={id}
      style={{ y }}
      className="text-muted-foreground px-2.5 pt-2.5 pb-1 text-xs font-medium"
    >
      {children}
    </motion.div>
  );
}

interface PaletteRowProps {
  row: Row;
  active: boolean;
  reducedMotion: boolean;
  transition: Transition;
  onPoint: (event: ReactPointerEvent, item: CommandPaletteItem) => void;
  onPress: (item: CommandPaletteItem) => void;
  onRun: (item: CommandPaletteItem) => void;
  /** Passed by AnimatePresence to lift a leaving row out of the flow. */
  ref?: Ref<HTMLDivElement>;
}

function PaletteRow({
  row,
  active,
  reducedMotion,
  transition,
  onPoint,
  onPress,
  onRun,
  ref,
}: PaletteRowProps) {
  const { item, domId, indices } = row;
  const nested = Boolean(item.children?.length);
  // The row takes its new place in the layout at once and glides to it when the results reorder.
  const y = useGlide(domId, !reducedMotion);

  return (
    <motion.div
      ref={ref}
      style={{ y }}
      variants={fadeVariants}
      initial="enter"
      animate="rest"
      exit="exit"
      transition={transition}
      id={domId}
      role="option"
      aria-selected={active}
      aria-disabled={item.disabled || undefined}
      aria-labelledby={`${domId}-label`}
      aria-describedby={
        [item.description && `${domId}-description`, nested && `${domId}-nested`].filter(Boolean).join(" ") ||
        undefined
      }
      data-slot="command-palette-item"
      data-value={item.id}
      data-active={active || undefined}
      onPointerMove={(event) => onPoint(event, item)}
      // The highlight lands on press, before the click commits, and deepens while the row is held.
      onPointerDown={() => onPress(item)}
      onClick={() => onRun(item)}
      className="group relative flex min-h-11 cursor-default items-center gap-3 rounded-lg px-2.5 py-1.5 text-sm select-none"
    >
      {/* The icon only changes color, between two theme tokens. There is nothing to redirect, so it is
          the one transition left to CSS. */}
      {item.icon && (
        <span
          aria-hidden="true"
          className="text-muted-foreground group-data-active:text-foreground flex size-5 shrink-0 items-center justify-center transition-colors duration-100 group-aria-disabled:opacity-50 [&_svg]:size-4"
        >
          {item.icon}
        </span>
      )}
      {/* The row fades itself in and out, so a disabled row dims its contents instead. */}
      <span className="min-w-0 flex-1 group-aria-disabled:opacity-50">
        <span id={`${domId}-label`} className="block truncate">
          <Marked text={item.label} indices={indices} />
        </span>
        {item.description && (
          <span id={`${domId}-description`} className="text-muted-foreground block truncate text-xs">
            {item.description}
          </span>
        )}
      </span>
      {item.shortcut?.length ? (
        <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
          {item.shortcut.map((keyLabel, index) => (
            <kbd key={index} className={keyClass}>
              {keyLabel}
            </kbd>
          ))}
        </span>
      ) : null}
      {nested && (
        <>
          <span id={`${domId}-nested`} className="sr-only">
            Opens a list
          </span>
          <Chevron className="text-muted-foreground size-3.5 shrink-0" />
        </>
      )}
    </motion.div>
  );
}
