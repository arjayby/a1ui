"use client";

import { LayoutGroup, motion } from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";

type RowHighlights = {
  id: string;
  /**
   * The row that last held the highlight. Its highlight stays mounted (faded out) while the pointer
   * crosses a label or separator, so the next row's highlight glides from it instead of appearing.
   */
  last: string | null;
  setLast: (row: string | null) => void;
  /**
   * Whether the keyboard moved the highlight last. Arrow keys repeat faster than a glide can finish,
   * so a keyboard move lands on its row at once, and only the pointer gets the glide.
   */
  keyboard: boolean;
  /** Wraps a popup's own handler to also note what moves the highlight. */
  movedBy: <Event>(
    source: "keyboard" | "pointer",
    handler?: (event: Event) => void,
  ) => (event: Event) => void;
};

const RowHighlightContext = createContext<RowHighlights | null>(null);

/**
 * The state of one popup's traveling highlight. Pass it to `RowHighlightProvider`, and give the popup
 * `onKeyDownCapture` and `onPointerMoveCapture` handlers made with `movedBy`.
 */
export function useRowHighlights(): RowHighlights {
  const id = useId();
  const [last, setLast] = useState<string | null>(null);
  const [keyboard, setKeyboard] = useState(false);

  return {
    id,
    last,
    setLast,
    keyboard,
    movedBy: (source, handler) => (event) => {
      handler?.(event);
      setKeyboard(source === "keyboard");
    },
  };
}

/** One layout scope per popup, so each menu level has its own traveling highlight. */
export function RowHighlightProvider({
  highlights,
  children,
}: {
  highlights: RowHighlights;
  children?: ReactNode;
}) {
  return (
    <RowHighlightContext.Provider value={highlights}>
      <LayoutGroup id={highlights.id}>{children}</LayoutGroup>
    </RowHighlightContext.Provider>
  );
}

export interface RowHighlightProps {
  /** Names the highlight, as its `data-slot` and its `layoutId`. */
  name: string;
  highlighted: boolean;
  /** Time to glide from row to row, in seconds. Zero moves it at once. */
  seconds: number;
  /** The highlight's color and corners. */
  className?: string;
  style?: ComponentProps<typeof motion.span>["style"];
}

/**
 * A row's background while it is highlighted. The row is positioned and the popup is isolated, so it
 * stays behind the text of every row it passes.
 */
export function RowHighlight({ name, highlighted, seconds, className = "", style }: RowHighlightProps) {
  const row = useId();
  const highlights = useContext(RowHighlightContext);
  const setLast = highlights?.setLast;

  useEffect(() => {
    if (highlighted) setLast?.(row);
  }, [highlighted, row, setLast]);

  if (!highlighted && highlights?.last !== row) return null;

  return (
    <motion.span
      aria-hidden="true"
      data-slot={name}
      layoutId={name}
      // One highlight travels between rows; crossfading the outgoing and incoming copies would dim
      // it on every hop.
      layoutCrossfade={false}
      initial={false}
      animate={{ opacity: highlighted ? 1 : 0 }}
      transition={
        seconds === 0 || highlights?.keyboard
          ? { duration: 0 }
          : {
              // Time-defined on purpose: it only runs the layout animation between rows, which
              // Motion always starts from rest.
              type: "spring",
              visualDuration: seconds,
              bounce: 0,
              opacity: { duration: 0.15, delay: highlighted ? 0 : 0.1 },
            }
      }
      className={`pointer-events-none absolute inset-0 -z-10 ${className}`}
      style={style}
    />
  );
}
