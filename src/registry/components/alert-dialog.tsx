"use client";

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { motion, useAnimate, useReducedMotion, type Transition } from "motion/react";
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
// stiffness and damping because Motion drops velocity on time-defined springs, and the dialog can
// reopen while its exit is still running.
function criticalSpring(visualDuration: number) {
  const omega = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring", stiffness: omega * omega, damping: 2 * omega } as const;
}

// A damped side-to-side shake, in pixels, played when the backdrop is clicked. It starts from
// wherever the popup is, so clicking again mid-shake does not snap it back to the middle first.
const SHAKE = [null, -10, 9, -6, 4, -2, 0];

// A label too long for one line wraps and the button grows with it. One line keeps the usual height.
const WRAPPING_BUTTON = "h-auto min-h-9 max-w-full shrink py-1.5 whitespace-normal [overflow-wrap:anywhere]";

// Scrolls a focused control out from under the pinned title and footer.
function keepInView({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (target !== currentTarget) target.scrollIntoView?.({ block: "nearest" });
}

type AlertDialogContextValue = {
  open: boolean;
  /** Open/close time in seconds; zero when motion is off. */
  seconds: number;
  actionsRef: RefObject<AlertDialogPrimitive.Root.Actions | null>;
};

const AlertDialogContext = createContext<AlertDialogContextValue | null>(null);

function useAlertDialog(part: string) {
  const context = useContext(AlertDialogContext);
  if (!context) throw new Error(`${part} must be used within AlertDialog.`);
  return context;
}

export interface AlertDialogProps {
  /** Whether the dialog is open when controlled by the caller. */
  open?: boolean;
  /** Whether the dialog starts open when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, eventDetails: AlertDialogPrimitive.Root.ChangeEventDetails) => void;
  /** Open and close time in seconds. */
  duration?: number;
  children?: ReactNode;
}

export function AlertDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  duration = 0.3,
  children,
}: AlertDialogProps) {
  const reducedMotion = useReducedMotion();
  const actionsRef = useRef<AlertDialogPrimitive.Root.Actions>(null);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const current = open ?? internalOpen;
  const seconds = reducedMotion ? 0 : Number.isFinite(duration) ? Math.max(0, duration) : 0.3;

  return (
    <AlertDialogContext.Provider value={{ open: current, seconds, actionsRef }}>
      <AlertDialogPrimitive.Root
        open={current}
        actionsRef={actionsRef}
        onOpenChange={(next, eventDetails) => {
          onOpenChange?.(next, eventDetails);
          if (eventDetails.isCanceled) return;
          // Hold the popup in the DOM until Motion finishes the exit, then unmount it ourselves.
          if (!next && seconds > 0) eventDetails.preventUnmountOnClose();
          if (open === undefined) setInternalOpen(next);
        }}
      >
        {children}
      </AlertDialogPrimitive.Root>
    </AlertDialogContext.Provider>
  );
}

export type AlertDialogTriggerProps = ComponentProps<typeof AlertDialogPrimitive.Trigger> & {
  /** Button style when no `render` is given. */
  variant?: NonNullable<ComponentProps<typeof Button>["variant"]>;
};

export function AlertDialogTrigger({ variant = "outline", render, ...props }: AlertDialogTriggerProps) {
  return (
    <AlertDialogPrimitive.Trigger
      data-slot="alert-dialog-trigger"
      render={render ?? <Button variant={variant} />}
      {...props}
    />
  );
}

export interface AlertDialogContentProps {
  /** Element to focus when the dialog opens. Defaults to the first focusable element. */
  initialFocus?: ComponentProps<typeof AlertDialogPrimitive.Popup>["initialFocus"];
  /** Element to focus when the dialog closes. Defaults to the trigger. */
  finalFocus?: ComponentProps<typeof AlertDialogPrimitive.Popup>["finalFocus"];
  className?: string;
  children?: ReactNode;
}

export function AlertDialogContent({
  initialFocus,
  finalFocus,
  className,
  children,
}: AlertDialogContentProps) {
  const dialog = useAlertDialog("AlertDialogContent");
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [shaking, setShaking] = useState(false);
  const shakes = useRef(0);
  const { seconds } = dialog;
  const enter: Transition = seconds === 0 ? { duration: 0 } : criticalSpring(seconds);
  const exit: Transition = { duration: seconds * 0.6, ease: [0.23, 1, 0.32, 1] };
  const transition = dialog.open ? enter : exit;

  // Alert dialogs ignore outside clicks, so the popup shakes to say "answer me first".
  const shake = () => {
    if (seconds === 0 || !dialog.open || !scope.current) return;
    setShaking(true);
    const turn = ++shakes.current;
    animate(scope.current, { x: SHAKE }, { duration: 0.4, ease: "easeOut" }).then(() => {
      // A shake cut short by a newer one must not end that one early.
      if (turn === shakes.current) setShaking(false);
    });
  };

  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop
        data-slot="alert-dialog-backdrop"
        onClick={shake}
        // Clicks reach the page as soon as the dialog starts closing.
        style={{ pointerEvents: dialog.open ? undefined : "none" }}
        className="bg-background/60 fixed inset-0 z-50 backdrop-blur-[3px]"
        render={
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: dialog.open ? 1 : 0 }}
            transition={{ duration: dialog.open ? seconds * 0.8 : seconds * 0.6, ease: "easeOut" }}
          />
        }
      />
      <AlertDialogPrimitive.Popup
        ref={scope}
        data-slot="alert-dialog-content"
        data-shaking={shaking || undefined}
        initialFocus={initialFocus}
        finalFocus={finalFocus}
        onFocus={keepInView}
        style={{ pointerEvents: dialog.open ? undefined : "none" }}
        // The popup scrolls under its title and footer, which stay pinned. They paint over the text
        // with the popup's own color, which any element wrapped around them passes on. The scroll
        // margins keep a focused control in between clear of them; `keepInView` applies them in
        // Safari, whose own scroll on focus ignores them.
        className={`bg-background text-foreground border-border fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border p-6 shadow-xl outline-none [:where(&_:has([data-slot=alert-dialog-title],[data-slot=alert-dialog-footer]))]:bg-inherit [:where(&_:not([data-slot=alert-dialog-footer]_*))]:scroll-mt-20 [:where(&_:not([data-slot=alert-dialog-footer]_*))]:scroll-mb-36 ${className ?? ""}`}
        render={
          <motion.div
            variants={{ open: { opacity: 1, scale: 1 }, closed: { opacity: 0, scale: 0.94 } }}
            initial="closed"
            animate={dialog.open ? "open" : "closed"}
            transition={transition}
            onAnimationComplete={(definition) => {
              if (definition === "closed") dialog.actionsRef.current?.unmount();
            }}
          />
        }
      >
        {children}
      </AlertDialogPrimitive.Popup>
    </AlertDialogPrimitive.Portal>
  );
}

// Pinned parts let go on very short screens, where they would leave no room to scroll.
const PINNED =
  "sticky z-10 bg-inherit before:absolute before:-inset-x-6 before:-z-10 before:bg-inherit [@media(max-height:20rem)]:relative [@media(max-height:20rem)]:inset-auto!";

export interface AlertDialogTitleProps {
  className?: string;
  children?: ReactNode;
}

export function AlertDialogTitle({ className, children }: AlertDialogTitleProps) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={`${PINNED} top-0 text-lg leading-snug font-semibold [overflow-wrap:anywhere] before:-top-6 before:-bottom-2 ${className ?? ""}`}
    >
      {children}
    </AlertDialogPrimitive.Title>
  );
}

export interface AlertDialogDescriptionProps {
  className?: string;
  children?: ReactNode;
}

export function AlertDialogDescription({ className, children }: AlertDialogDescriptionProps) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={`text-muted-foreground mt-2 text-sm leading-relaxed [overflow-wrap:anywhere] ${className ?? ""}`}
    >
      {children}
    </AlertDialogPrimitive.Description>
  );
}

export interface AlertDialogFooterProps {
  className?: string;
  children?: ReactNode;
}

export function AlertDialogFooter({ className, children }: AlertDialogFooterProps) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={`${PINNED} bottom-0 mt-6 flex flex-col-reverse gap-2 before:-top-4 before:-bottom-6 sm:flex-row sm:flex-wrap sm:justify-end ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

export type AlertDialogCancelProps = ComponentProps<typeof AlertDialogPrimitive.Close>;

export function AlertDialogCancel(props: AlertDialogCancelProps) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      render={<Button variant="outline" className={WRAPPING_BUTTON} />}
      {...props}
    />
  );
}

export type AlertDialogActionProps = ComponentProps<typeof AlertDialogPrimitive.Close> & {
  /** `destructive` paints the action in a solid danger fill for irreversible choices. */
  variant?: "default" | "destructive";
};

export function AlertDialogAction({ variant = "default", ...props }: AlertDialogActionProps) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-action"
      render={<Button variant={variant} className={WRAPPING_BUTTON} />}
      {...props}
    />
  );
}
