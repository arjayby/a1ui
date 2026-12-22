"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useRender } from "@base-ui/react/use-render";
import { motion, useReducedMotion, type Transition } from "motion/react";
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { Button } from "@/components/ui/button";

// A critically damped spring, the one Motion resolves `visualDuration` with no bounce to. Written as
// stiffness and damping because Motion drops velocity on time-defined springs, and the trigger can
// reopen the dialog while its exit is still running.
function criticalSpring(visualDuration: number) {
  const omega = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring", stiffness: omega * omega, damping: 2 * omega } as const;
}

// A label too long for one line wraps and the button grows with it. One line keeps the usual height.
const WRAPPING_BUTTON = "h-auto min-h-9 max-w-full shrink py-1.5 whitespace-normal [overflow-wrap:anywhere]";

// Scrolls a focused control out from under the pinned title and footer.
function keepInView({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (target !== currentTarget) target.scrollIntoView?.({ block: "nearest" });
}

type DialogContextValue = {
  open: boolean;
  seconds: number;
  reducedMotion: boolean;
  actionsRef: RefObject<DialogPrimitive.Root.Actions | null>;
};

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialog(part: string) {
  const context = useContext(DialogContext);
  if (!context) throw new Error(`${part} must be used within Dialog.`);
  return context;
}

type ButtonVariant = NonNullable<ComponentProps<typeof Button>["variant"]>;

export interface DialogProps {
  /** Whether the dialog is open when controlled by the caller. */
  open?: boolean;
  /** Whether the dialog starts open when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, eventDetails: DialogPrimitive.Root.ChangeEventDetails) => void;
  /** Open and close time in seconds. */
  duration?: number;
  /** Close when the backdrop is clicked. Escape still closes. */
  dismissible?: boolean;
  children?: ReactNode;
}

export function Dialog({
  open,
  defaultOpen = false,
  onOpenChange,
  duration = 0.3,
  dismissible = true,
  children,
}: DialogProps) {
  const reducedMotion = useReducedMotion() ?? false;
  const actionsRef = useRef<DialogPrimitive.Root.Actions>(null);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const current = open ?? internalOpen;
  const seconds = Number.isFinite(duration) ? Math.max(0, duration) : 0.3;

  return (
    <DialogContext.Provider value={{ open: current, seconds, reducedMotion, actionsRef }}>
      <DialogPrimitive.Root
        open={current}
        actionsRef={actionsRef}
        disablePointerDismissal={!dismissible}
        onOpenChange={(next, eventDetails) => {
          onOpenChange?.(next, eventDetails);
          if (eventDetails.isCanceled) return;
          // Hold the popup in the DOM until Motion finishes the exit, then unmount it ourselves. A
          // caller that sets `open` to false skips this handler; there Base UI waits for the popup's
          // running animations, which Motion's exit is among.
          if (!next && seconds > 0) eventDetails.preventUnmountOnClose();
          if (open === undefined) setInternalOpen(next);
        }}
      >
        {children}
      </DialogPrimitive.Root>
    </DialogContext.Provider>
  );
}

export type DialogTriggerProps = ComponentProps<typeof DialogPrimitive.Trigger> & {
  /** Button style when no `render` is given. */
  variant?: ButtonVariant;
};

export function DialogTrigger({ variant = "outline", render, ...props }: DialogTriggerProps) {
  useDialog("DialogTrigger");
  return (
    <DialogPrimitive.Trigger
      data-slot="dialog-trigger"
      render={render ?? <Button variant={variant} />}
      {...props}
    />
  );
}

export type DialogCloseProps = ComponentProps<typeof DialogPrimitive.Close> & {
  /** Button style when no `render` is given. */
  variant?: ButtonVariant;
};

export function DialogClose({ variant = "outline", render, ...props }: DialogCloseProps) {
  useDialog("DialogClose");
  return (
    <DialogPrimitive.Close
      data-slot="dialog-close"
      render={render ?? <Button variant={variant} className={WRAPPING_BUTTON} />}
      {...props}
    />
  );
}

export interface DialogContentProps {
  /** Show the close button in the top-right corner. */
  showCloseButton?: boolean;
  /** Accessible name for the corner close button. */
  closeLabel?: string;
  className?: string;
  children?: ReactNode;
}

export function DialogContent(props: DialogContentProps) {
  const dialog = useDialog("DialogContent");
  return (
    <DialogPrimitive.Portal>
      <DialogLayer {...props} dialog={dialog} />
    </DialogPrimitive.Portal>
  );
}

// The portal mounts this fresh for every opening, so the media query below runs once per open.
function DialogLayer({
  dialog,
  showCloseButton = true,
  closeLabel = "Close",
  className,
  children,
}: DialogContentProps & { dialog: DialogContextValue }) {
  const { open, seconds, reducedMotion, actionsRef } = dialog;
  // Below the sm breakpoint the popup rises from the bottom edge like a sheet.
  const [sheet] = useState(() => window.matchMedia?.("(max-width: 639px)").matches ?? false);
  // Reduced motion keeps a short fade and drops the scale and slide.
  const time = reducedMotion ? Math.min(seconds, 0.15) : seconds;

  const closed = reducedMotion
    ? { opacity: 0 }
    : sheet
      ? { opacity: 0, y: "100%", scale: 1 }
      : { opacity: 0, y: 0, scale: 0.94 };
  const enter: Transition = time === 0 ? { duration: 0 } : criticalSpring(time);
  const exit: Transition = { duration: time * 0.6, ease: [0.23, 1, 0.32, 1] };

  return (
    <>
      <DialogPrimitive.Backdrop
        data-slot="dialog-backdrop"
        // A fading backdrop lets clicks through, so the trigger can reopen the dialog mid-exit.
        style={{ pointerEvents: open ? undefined : "none" }}
        className="bg-background/60 fixed inset-0 z-50 backdrop-blur-[3px]"
        render={
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{ duration: open ? time * 0.8 : time * 0.6, ease: "easeOut" }}
          />
        }
      />
      <DialogPrimitive.Viewport
        data-slot="dialog-viewport"
        className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      >
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          data-sheet={sheet || undefined}
          data-state={open ? "open" : "closed"}
          // While closing, the popup only plays its exit and can no longer be focused or clicked.
          inert={!open}
          onFocus={keepInView}
          // The popup scrolls under its title, footer and corner button, which stay pinned. They paint
          // over the content with the popup's own color, which any element wrapped around them passes
          // on. The scroll margins keep a focused control in between clear of them; `keepInView` applies
          // them in Safari, whose own scroll on focus ignores them.
          className={`bg-background text-foreground border-border relative grid max-h-[calc(100dvh-2rem)] w-full grid-cols-1 gap-4 overflow-y-auto rounded-t-2xl border p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lg outline-none sm:max-w-lg sm:rounded-xl sm:pb-6 [:where(&_:has([data-slot=dialog-title],[data-slot=dialog-footer]))]:bg-inherit [:where(&_:not([data-slot=dialog-footer]_*,[data-slot=dialog-corner-close]))]:scroll-mt-20 [:where(&_:not([data-slot=dialog-footer]_*,[data-slot=dialog-corner-close]))]:scroll-mb-36 ${showCloseButton ? "[&>:first-child]:-mt-4" : ""} ${className ?? ""}`}
          render={
            <motion.div
              initial={closed}
              animate={open ? { opacity: 1, y: 0, scale: 1 } : closed}
              transition={open ? enter : exit}
              onAnimationComplete={() => {
                if (!open) actionsRef.current?.unmount();
              }}
            />
          }
        >
          {children}
          {showCloseButton && (
            // Last in the tab order but first on screen, in an empty row that holds the button in place
            // while the content scrolls. The first child's negative margin takes back the row's gap.
            <div className="sticky top-0 z-20 order-first h-0 bg-inherit">
              <DialogPrimitive.Close
                aria-label={closeLabel}
                data-slot="dialog-corner-close"
                className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/30 absolute -top-3 -right-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-md bg-inherit transition-colors outline-none focus-visible:ring-3"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  className="size-4"
                >
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </DialogPrimitive.Close>
            </div>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </>
  );
}

// Pinned parts let go on very short screens, where they would leave no room to scroll.
const PINNED =
  "sticky z-10 bg-inherit [@media(max-height:20rem)]:relative [@media(max-height:20rem)]:inset-auto!";
const PINNED_COVER = "before:absolute before:-inset-x-6 before:-z-10 before:bg-inherit";

// A sticky title cannot leave its header, so the header scrolls up only until the title is all that
// shows of it and sticks there. How far that is depends on the description under the title.
function pinHeader(header: HTMLDivElement | null) {
  const title = header?.querySelector<HTMLElement>('[data-slot="dialog-title"]');
  if (!header || !title || typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(() => {
    const { paddingBottom, borderBottomWidth } = getComputedStyle(header);
    const below = parseFloat(paddingBottom) + parseFloat(borderBottomWidth);
    header.style.top = `${title.offsetHeight + below - header.offsetHeight}px`;
  });
  observer.observe(header);
  observer.observe(title);
  return () => observer.disconnect();
}

export function DialogHeader({ className, ref, ...props }: ComponentProps<"div">) {
  return useRender({
    defaultTagName: "div",
    ref: [ref ?? null, pinHeader],
    props: {
      ...props,
      "data-slot": "dialog-header",
      className: `${PINNED} grid grid-cols-1 gap-1.5 pr-8 text-left ${className ?? ""}`,
    } as Record<string, unknown>,
  });
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      {...props}
      data-slot="dialog-footer"
      className={`${PINNED} ${PINNED_COVER} bottom-0 flex flex-col-reverse gap-2 before:-top-2 before:-bottom-[max(1.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:flex-wrap sm:justify-end sm:before:-bottom-6 [&>*]:max-w-full [&>[data-size=default]]:h-auto [&>[data-size=default]]:min-h-9 [&>[data-size=default]]:shrink [&>[data-size=default]]:py-1.5 [&>[data-size=default]]:whitespace-normal ${className ?? ""}`}
    />
  );
}

export type DialogTitleProps = Omit<ComponentProps<typeof DialogPrimitive.Title>, "className"> & {
  className?: string;
};

export function DialogTitle({ className, ...props }: DialogTitleProps) {
  return (
    <DialogPrimitive.Title
      {...props}
      data-slot="dialog-title"
      className={`${PINNED} ${PINNED_COVER} top-0 text-lg leading-6 font-semibold tracking-tight [overflow-wrap:anywhere] before:-top-6 before:-bottom-1.5 [[data-slot=dialog-header]_&]:before:-right-14 ${className ?? ""}`}
    />
  );
}

export type DialogDescriptionProps = Omit<ComponentProps<typeof DialogPrimitive.Description>, "className"> & {
  className?: string;
};

export function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description
      {...props}
      data-slot="dialog-description"
      className={`text-muted-foreground text-sm leading-relaxed [overflow-wrap:anywhere] ${className ?? ""}`}
    />
  );
}
