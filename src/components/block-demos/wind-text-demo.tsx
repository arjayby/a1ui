"use client";

import { ArrowClockwiseIcon, PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { WindText } from "@/registry/blocks/wind-text";

const control = "min-h-7 gap-2 px-0 text-[0.6875rem] font-normal [&_svg]:size-3";

export function WindTextDemo() {
  const [blowing, setBlowing] = useState(true);
  const [direction, setDirection] = useState(-12);

  return (
    <>
      <div className="not-prose demo-frame wind-text-demo">
        <WindText text="Hold on to your hat" wind={blowing ? 0.5 : 0} direction={direction} />
      </div>
      <div className="not-prose demo-caption flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center">
        <span className="motion-reduce:hidden">Sweep across the letters to stir them. Press to blow.</span>
        <Button
          variant="ghost"
          size="sm"
          className={control}
          onClick={() => setDirection((current) => current + 90)}
        >
          <ArrowClockwiseIcon aria-hidden="true" />
          Turn the wind
        </Button>
        {/* The wind blows until it is told to stop, so it needs a pause control (WCAG 2.2.2). */}
        <Button
          variant="ghost"
          size="sm"
          className={control}
          onClick={() => setBlowing((current) => !current)}
          aria-pressed={!blowing}
        >
          {blowing ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
          {blowing ? "Still the air" : "Let it blow"}
        </Button>
      </div>
    </>
  );
}
