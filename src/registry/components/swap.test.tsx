import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Swap, swapSeconds, swapTransition } from "./swap";

describe("Swap", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("moves on a spring that keeps its velocity when a swap is interrupted", () => {
    const transition = swapTransition(0.2);
    // Motion drops velocity on a spring defined by time.
    expect(transition).not.toHaveProperty("visualDuration");
    expect(transition).toMatchObject({ type: "spring", opacity: { duration: 0.2 } });
    // Critically damped, so it settles without overshoot.
    const { stiffness = 0, damping } = transition;
    expect(stiffness).toBeGreaterThan(0);
    expect(damping).toBeCloseTo(2 * Math.sqrt(stiffness));
    expect(swapTransition(0)).toEqual({ duration: 0 });
  });

  it("falls back to 0.2 seconds for an invalid duration and to none with reduced motion", () => {
    expect(swapSeconds(0.5, false)).toBe(0.5);
    expect(swapSeconds(NaN, false)).toBe(0.2);
    expect(swapSeconds(-1, false)).toBe(0);
    expect(swapSeconds(0.5, true)).toBe(0);
  });

  it("keeps the old content on screen while the new content arrives", async () => {
    const shown = (id: string) => (
      <Swap id={id} part="label" animation="slide" duration={0.1}>
        {id}
      </Swap>
    );
    const { rerender } = render(shown("Save"));
    rerender(shown("Saved"));
    expect(screen.getByText("Save")).toBeInTheDocument();
    expect(screen.getByText("Saved")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Save")).toBeNull());
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });
});
