"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

import { pressClasses, Swap, type SwapAnimation } from "./swap";

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  onCopy?: () => void;
  onCopyError?: () => void;
  animation?: SwapAnimation;
  /** Transition duration in seconds. The confirmation resets after two seconds. */
  duration?: number;
  disabled?: boolean;
  className?: string;
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  onCopy,
  onCopyError,
  animation = "blur",
  duration = 0.2,
  disabled = false,
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copying" | "copied" | "error">("idle");
  const copied = state === "copied";
  const buttonLabel = copied ? copiedLabel : label;

  useEffect(() => {
    if (state !== "copied") return;
    const timeout = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timeout);
  }, [state]);

  async function copy() {
    setState("copying");
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setState("error");
      onCopyError?.();
      return;
    }
    setState("copied");
    onCopy?.();
  }

  return (
    <span className="inline-flex flex-col items-start gap-2">
      <Button
        variant="outline"
        data-slot="copy-button"
        data-state={state}
        data-animation={animation}
        aria-label={buttonLabel}
        aria-busy={state === "copying"}
        disabled={disabled || state === "copying" || copied}
        onClick={copy}
        className={`${pressClasses} ${className ?? ""}`}
      >
        <span aria-hidden="true" className="relative grid size-4 shrink-0 place-items-center">
          <Swap
            id={copied ? "check" : "copy"}
            part="icon"
            animation={animation}
            duration={duration}
            className="inline-flex"
          >
            {copied ? (
              <CheckIcon size={14} className="size-3.5" weight="bold" />
            ) : (
              <CopyIcon size={14} className="size-3.5" />
            )}
          </Swap>
        </span>
        <span
          aria-hidden="true"
          data-label={label}
          data-copied-label={copiedLabel}
          className="relative grid h-5 overflow-hidden text-center before:invisible before:col-start-1 before:row-start-1 before:content-[attr(data-label)] after:invisible after:col-start-1 after:row-start-1 after:content-[attr(data-copied-label)]"
        >
          <Swap
            id={buttonLabel}
            part="label"
            animation={animation}
            duration={duration}
            className="whitespace-nowrap"
          >
            {buttonLabel}
          </Swap>
        </span>
      </Button>
      <span
        role="status"
        aria-atomic="true"
        className={state === "error" ? "text-destructive text-sm" : "sr-only"}
      >
        {state === "error" ? "Couldn't copy. Try again." : copied ? "Copied to clipboard." : ""}
      </span>
    </span>
  );
}
