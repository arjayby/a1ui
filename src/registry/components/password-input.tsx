"use client";

import { Popover } from "@base-ui/react/popover";
import { CheckIcon, EyeIcon, EyeSlashIcon, InfoIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// A critically damped spring, the one Motion resolves `visualDuration` with no bounce to. Written as
// stiffness and damping because Motion drops velocity on time-defined springs, and a quick tap, a
// second toggle or the next keystroke reverses these while they are still moving.
function criticalSpring(visualDuration: number) {
  const omega = (2 * Math.PI) / (visualDuration * 1.2);
  return { type: "spring", stiffness: omega * omega, damping: 2 * omega } as const;
}

// Motion's useReducedMotion reads the media query on the first client render, which the server
// cannot know. Applying it only after hydration keeps the client's first render identical to the
// server HTML; React re-renders with the real preference right after hydrating.
const subscribeNever = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
}

export interface PasswordRule {
  /** Requirement shown in the checklist, such as "At least 8 characters". */
  label: string;
  test: (value: string) => boolean;
}

export interface PasswordInputProps extends Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange" | "ref" | "children"
> {
  /** Visible label for the field. */
  label: ReactNode;
  /** Requirements the password must meet. Each one passed fills a segment of the meter, and the meter's popup lists them. */
  rules?: PasswordRule[];
  /** Hint shown under the meter. */
  description?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export const defaultPasswordRules: PasswordRule[] = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "Upper and lowercase letters", test: (value) => /\p{Lu}/u.test(value) && /\p{Ll}/u.test(value) },
  { label: "A number", test: (value) => /\d/.test(value) },
  { label: "A symbol", test: (value) => /[^\p{L}\d\s]/u.test(value) },
];

const levels = [
  {
    label: "Weak",
    color: "bg-[var(--status-danger,var(--destructive))]",
    text: "text-[var(--status-danger,var(--destructive))]",
  },
  {
    label: "Fair",
    color: "bg-[var(--status-warning,#b45309)] dark:bg-[var(--status-warning,#fbbf24)]",
    text: "text-[var(--status-warning,#b45309)] dark:text-[var(--status-warning,#fbbf24)]",
  },
  {
    label: "Good",
    color: "bg-[var(--status-warning,#b45309)] dark:bg-[var(--status-warning,#fbbf24)]",
    text: "text-[var(--status-warning,#b45309)] dark:text-[var(--status-warning,#fbbf24)]",
  },
  {
    label: "Strong",
    color: "bg-[var(--status-success,#15803d)] dark:bg-[var(--status-success,#4ade80)]",
    text: "text-[var(--status-success,#15803d)] dark:text-[var(--status-success,#4ade80)]",
  },
] as const;

// Weak covers up to a third of the rules, Fair up to two thirds, Good anything short of all, Strong all.
const levelFor = (passed: number, total: number) =>
  levels[passed === total ? 3 : passed / total > 2 / 3 ? 2 : passed / total > 1 / 3 ? 1 : 0];

export function PasswordInput({
  label,
  rules = defaultPasswordRules,
  description,
  value,
  defaultValue = "",
  onValueChange,
  onBlur,
  onInvalid,
  id: idProp,
  className,
  autoComplete = "new-password",
  disabled,
  "aria-describedby": ariaDescribedBy,
  ...props
}: PasswordInputProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  // Unmet rules turn red only after the field is left following an edit, or its form is submitted.
  const [touched, setTouched] = useState(false);
  const editedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = hydrated && prefersReducedMotion === true;
  const text = value ?? internalValue;
  const results = rules.map((rule) => rule.test(text));
  const passed = results.filter(Boolean).length;
  const strong = passed === rules.length;
  const level = text ? levelFor(passed, rules.length) : undefined;
  const showInvalid = touched && !strong;
  const strengthId = `${id}-strength`;
  const descriptionId = description ? `${id}-description` : undefined;
  const rulesId = `${id}-rules`;

  // Unmet rules double as the native validity, so forms refuse to submit until every rule passes.
  useEffect(() => {
    inputRef.current?.setCustomValidity(strong ? "" : "Choose a password that meets every requirement.");
  }, [strong]);

  return (
    <div
      data-slot="password-input"
      data-strength={level?.label.toLowerCase()}
      data-invalid={showInvalid || undefined}
      className={`w-full ${className ?? ""}`}
    >
      <Label htmlFor={id}>{label}</Label>
      <div ref={scope} className="relative mt-2">
        <Input
          {...props}
          ref={inputRef}
          id={id}
          type={visible ? "text" : "password"}
          value={text}
          disabled={disabled}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={showInvalid || undefined}
          aria-describedby={[strengthId, descriptionId, rulesId, ariaDescribedBy].filter(Boolean).join(" ")}
          className="pr-10"
          onChange={(event) => {
            const next = event.currentTarget.value;
            editedRef.current = true;
            if (value === undefined) setInternalValue(next);
            onValueChange?.(next);
          }}
          onBlur={(event) => {
            if (editedRef.current) setTouched(true);
            onBlur?.(event);
          }}
          onInvalid={(event) => {
            onInvalid?.(event);
            // Leave other constraints, such as required, to the browser's own report.
            if (strong) return;
            event.preventDefault();
            setTouched(true);
            // Shows which requirements are still missing, since the checklist lives in the popup.
            setOpen(true);
            const input = event.currentTarget;
            if (input.form?.querySelector("input:invalid, select:invalid, textarea:invalid") === input)
              input.focus();
            // Starts from where the field is, so a second submit mid-shake does not snap it back.
            if (!reducedMotion) animate(scope.current, { x: [null, -6, 6, -4, 4, 0] }, { duration: 0.36 });
          }}
        />
        <motion.button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={id}
          aria-pressed={visible}
          data-slot="password-input-toggle"
          disabled={disabled}
          className="text-muted-foreground hover:text-foreground absolute inset-y-0 right-1 my-auto grid size-7 place-items-center rounded-sm transition-colors disabled:pointer-events-none"
          // Keeps focus and the caret in the input while toggling.
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => setVisible((current) => !current)}
          // Squashes on press, before the click commits the toggle.
          whileTap={reducedMotion ? undefined : { scale: 0.88 }}
          transition={criticalSpring(0.15)}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={visible ? "hide" : "show"}
              className="grid place-items-center"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.6, filter: "blur(4px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.6 }}
              transition={reducedMotion ? { duration: 0 } : criticalSpring(0.14)}
            >
              {visible ? (
                <EyeSlashIcon aria-hidden="true" className="size-4" />
              ) : (
                <EyeIcon aria-hidden="true" className="size-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
      <Popover.Root open={open} onOpenChange={setOpen}>
        {/* The meter is the trigger: hovering, focusing, or clicking it opens the strength and requirements. */}
        <Popover.Trigger
          openOnHover
          delay={100}
          disabled={disabled}
          aria-label="Password requirements"
          aria-describedby={strengthId}
          data-slot="password-input-meter"
          className="group focus-visible:ring-ring/30 mt-1 flex w-full items-center gap-2 rounded-sm py-1.5 outline-none focus-visible:ring-3 disabled:pointer-events-none"
        >
          <span aria-hidden="true" className="flex flex-1 items-center gap-1">
            {rules.map((rule, index) => (
              <span
                key={rule.label}
                className="bg-muted group-hover:bg-foreground/15 group-data-popup-open:bg-foreground/15 h-1 flex-1 overflow-hidden rounded-full transition-colors"
              >
                <motion.span
                  className={`block h-full origin-left rounded-full transition-colors ${level?.color ?? ""}`}
                  initial={false}
                  animate={{ scaleX: index < passed ? 1 : 0 }}
                  transition={{
                    // Time-defined on purpose: all but the first segment wait out a delay at rest,
                    // so there is no velocity to carry into this spring.
                    type: "spring",
                    duration: reducedMotion ? 0 : 0.35,
                    bounce: 0,
                    // Segments fill left to right as a cascade when several rules pass at once.
                    delay: reducedMotion ? 0 : index * 0.03,
                  }}
                />
              </span>
            ))}
          </span>
          <span
            aria-hidden="true"
            className={`grid size-4 shrink-0 place-items-center transition-colors ${showInvalid ? "text-destructive" : "text-muted-foreground group-hover:text-foreground group-data-popup-open:text-foreground"}`}
          >
            {showInvalid ? <WarningCircleIcon className="size-4" /> : <InfoIcon className="size-4" />}
          </span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="end" sideOffset={6} className="z-60">
            {/* Focus stays in the input, so the popup can open on a failed submit without interrupting typing. */}
            <Popover.Popup
              initialFocus={false}
              finalFocus={false}
              data-slot="password-input-popover"
              className="bg-popover/80 text-popover-foreground ring-foreground/10 [@media(prefers-reduced-transparency:reduce)]:bg-popover w-64 max-w-[calc(100vw-2rem)] origin-(--transform-origin) rounded-md p-3 text-sm shadow-md ring-1 backdrop-blur-xl backdrop-saturate-150 transition-[opacity,scale,filter] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:blur-xs data-starting-style:scale-95 data-starting-style:opacity-0 data-starting-style:blur-xs motion-reduce:transition-none [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
            >
              <div className="flex items-center justify-between gap-3">
                <Popover.Title className="text-muted-foreground text-xs font-medium">Strength</Popover.Title>
                <span
                  data-slot="password-input-strength"
                  className={`text-xs font-medium transition-colors ${level?.text ?? "text-muted-foreground"}`}
                >
                  {level?.label ?? "None"}
                </span>
              </div>
              <ul role="list" aria-label="Requirements" className="mt-2.5 grid gap-1.5 border-t pt-2.5">
                {rules.map((rule, index) => {
                  const met = results[index];
                  return (
                    <li
                      key={rule.label}
                      data-slot="password-input-rule"
                      data-met={met || undefined}
                      className={`flex items-center gap-2 transition-colors ${met ? "text-foreground" : showInvalid ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      <span aria-hidden="true" className="relative grid size-4 shrink-0 place-items-center">
                        <AnimatePresence initial={false} mode="popLayout">
                          <motion.span
                            key={met ? "met" : showInvalid ? "unmet" : "pending"}
                            className="grid place-items-center"
                            initial={reducedMotion ? false : { opacity: 0, scale: 0.5, filter: "blur(4px)" }}
                            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                            exit={
                              reducedMotion
                                ? { opacity: 0, transition: { duration: 0 } }
                                : { opacity: 0, scale: 0.5 }
                            }
                            transition={reducedMotion ? { duration: 0 } : criticalSpring(0.17)}
                          >
                            {met ? (
                              <CheckIcon
                                weight="bold"
                                className="size-3.5 text-[var(--status-success,#15803d)] dark:text-[var(--status-success,#4ade80)]"
                              />
                            ) : showInvalid ? (
                              <XIcon weight="bold" className="size-3.5" />
                            ) : (
                              <span className="size-1.5 rounded-full bg-current opacity-60" />
                            )}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      {rule.label}
                      <span className="sr-only">{met ? " (met)" : " (not met)"}</span>
                    </li>
                  );
                })}
              </ul>
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {/* The popup is unmounted while closed, so the strength and unmet rules are also read from here. */}
      <span id={strengthId} aria-live="polite" className="sr-only">
        {level ? `Password strength: ${level.label}.` : "Password strength: none."}
      </span>
      <span id={rulesId} className="sr-only">
        {strong
          ? "Meets every requirement."
          : `Still needs: ${rules
              .filter((_, index) => !results[index])
              .map((rule) => rule.label)
              .join(", ")}.`}
      </span>
      {description && (
        <p
          id={descriptionId}
          data-slot="password-input-description"
          className="text-muted-foreground mt-1 text-sm"
        >
          {description}
        </p>
      )}
    </div>
  );
}
