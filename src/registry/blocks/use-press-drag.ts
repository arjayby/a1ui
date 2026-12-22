"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

/** Pointer travel in pixels before a press becomes a drag, so a click still follows a link. */
const DRAG_SLOP = 4;

export interface PressDragOptions {
  /** Set when only travel up and down starts a drag. Otherwise any direction does. */
  axis?: "y";
  /** The pointer went down. Return false to leave the press to the browser. */
  onPress?: (event: PointerEvent<HTMLElement>) => boolean | void;
  /** The pointer passed the slop. `onDrag` is called from the next move on. */
  onDragStart: (event: PointerEvent<HTMLElement>) => void;
  onDrag: (event: PointerEvent<HTMLElement>) => void;
  /** The press ended, dragged or not. The event is a `pointercancel` when the browser took it away. */
  onRelease: (event: PointerEvent<HTMLElement>, dragged: boolean) => void;
}

/**
 * Tells a drag from a click on something full of links: one pointer at a time, and the click that ends
 * a drag follows no link. What a drag moves, and where it settles, is up to the callbacks. The element
 * has `data-dragging` while it is dragged.
 */
export function usePressDrag({ axis, onPress, onDragStart, onDrag, onRelease }: PressDragOptions) {
  const press = useRef<{ pointer: number; x: number; y: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);

  const endPress = (event: PointerEvent<HTMLElement>) => {
    const held = press.current;
    if (!held || held.pointer !== event.pointerId) return;
    press.current = null;
    delete event.currentTarget.dataset.dragging;
    onRelease(event, held.dragging);
  };

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      suppressClick.current = false;
      if (event.button !== 0 || press.current || onPress?.(event) === false) return;
      press.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const held = press.current;
      if (!held || held.pointer !== event.pointerId) return;
      if (held.dragging) {
        onDrag(event);
        return;
      }
      const across = axis === "y" ? 0 : event.clientX - held.x;
      if (Math.hypot(across, event.clientY - held.y) < DRAG_SLOP) return;
      // The button may have been let go outside the window.
      if (event.buttons === 0) {
        press.current = null;
        return;
      }
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.dataset.dragging = "";
      held.dragging = true;
      suppressClick.current = true;
      onDragStart(event);
    },
    onPointerUp: endPress,
    onPointerCancel: endPress,
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (!suppressClick.current) return;
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return {
    /** The press under way, or null. */
    press,
    /** Set it in `onPress` for a press that should follow no link even without a drag. */
    suppressClick,
    handlers,
  };
}
