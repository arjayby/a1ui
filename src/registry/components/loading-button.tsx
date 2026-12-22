"use client";

import { ArrowRightIcon, CheckIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

import { pressClasses, Swap, type SwapAnimation } from "./swap";

export interface LoadingButtonProps {
  onClick: () => void | Promise<unknown>;
  label?: string;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  icon?: ReactNode;
  animation?: SwapAnimation;
  /** Transition duration in seconds. The confirmation resets after two seconds. */
  duration?: number;
  disabled?: boolean;
  className?: string;
}

export function LoadingButton({
  onClick,
  label = "Submit",
  loadingLabel = "Loading...",
  successLabel = "Done",
  errorLabel = "Try again",
  icon = <ArrowRightIcon size={14} className="size-3.5" />,
  animation = "slide",
  duration = 0.2,
  disabled = false,
  className,
}: LoadingButtonProps) {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const locked = useRef(false);
  const statusId = useId();
  const loading = state === "loading";
  const succeeded = state === "success";
  const showIcon = loading || succeeded || Boolean(icon);
  const currentLabel = loading
    ? loadingLabel
    : succeeded
      ? successLabel
      : state === "error"
        ? errorLabel
        : label;

  useEffect(() => {
    if (state !== "success") return;
    const timeout = window.setTimeout(() => {
      locked.current = false;
      setState("idle");
    }, 2000);
    return () => window.clearTimeout(timeout);
  }, [state]);

  async function run() {
    if (disabled || locked.current) return;
    locked.current = true;
    setState("loading");
    try {
      await onClick();
      setState("success");
    } catch {
      locked.current = false;
      setState("error");
    }
  }

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-2">
      <Button
        variant="outline"
        data-slot="loading-button"
        data-state={state}
        data-animation={animation}
        aria-label={currentLabel}
        aria-busy={loading}
        aria-describedby={state === "error" ? statusId : undefined}
        title={currentLabel}
        disabled={disabled || loading || succeeded}
        onClick={run}
        className={`max-w-full min-w-32 ${pressClasses} ${className ?? ""}`}
      >
        <span className="grid min-w-0 grid-cols-[minmax(0,1fr)] [gap:inherit]">
          {/* Every label takes up its width from the start, so the button fits the longest one and
              never resizes between states. Drawn as generated content, so it is not found as text. */}
          {[label, loadingLabel, successLabel, errorLabel].map((text, index) => (
            <span
              key={index}
              className="invisible col-start-1 row-start-1 flex h-0 [gap:inherit] overflow-hidden"
            >
              {(icon || index === 1 || index === 2) && <span className="w-4 shrink-0" />}
              <span data-label={text} className="whitespace-nowrap before:content-[attr(data-label)]" />
            </span>
          ))}
          <span className="col-start-1 row-start-1 flex min-w-0 items-center justify-center [gap:inherit]">
            {showIcon && (
              <span aria-hidden="true" className="relative grid size-4 shrink-0 place-items-center">
                <Swap
                  id={loading ? "spinner" : succeeded ? "check" : "idle"}
                  part="icon"
                  animation={animation}
                  duration={duration}
                  animateFirst={!icon}
                  className="inline-flex"
                >
                  {loading ? (
                    <SpinnerGapIcon size={14} className="size-3.5 motion-safe:animate-spin" />
                  ) : succeeded ? (
                    <CheckIcon size={14} className="size-3.5" weight="bold" />
                  ) : (
                    icon
                  )}
                </Swap>
              </span>
            )}
            <span aria-hidden="true" className="relative grid h-5 min-w-0 overflow-hidden text-center">
              <Swap
                id={currentLabel}
                part="label"
                animation={animation}
                duration={duration}
                mode="popLayout"
                className="truncate"
              >
                {currentLabel}
              </Swap>
            </span>
          </span>
        </span>
      </Button>
      <span id={statusId} role="status" aria-atomic="true" className="sr-only">
        {state === "error" ? errorLabel : loading ? loadingLabel : succeeded ? successLabel : ""}
      </span>
    </span>
  );
}
