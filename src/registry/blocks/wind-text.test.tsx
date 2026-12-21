import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { WindText } from "./wind-text";

// Motion's frame loop captures requestAnimationFrame when it loads, so route it through a
// stand-in installed before imports that each test points at its own manual queue.
const frames = vi.hoisted(() => {
  const target = {
    request: (callback: FrameRequestCallback) => setTimeout(callback, 16) as unknown as number,
  };
  globalThis.requestAnimationFrame = (callback) => target.request(callback);
  return target;
});

let pending: FrameRequestCallback[];
let now: number;
let media: Record<"motion" | "contrast", boolean>;
let changed: EventTarget;
let fill: Mock<() => void>;
let tips: number[][];

function advance(milliseconds: number) {
  act(() => {
    const until = now + milliseconds;
    while (now < until) {
      now += 17;
      pending.splice(0).forEach((callback) => callback(now));
    }
  });
}
function prefer(next: Partial<typeof media>) {
  act(() => {
    Object.assign(media, next);
    changed.dispatchEvent(new Event("change"));
  });
}
const block = () => document.querySelector<HTMLElement>("[data-slot='wind-text']")!;
/** How far to the right the last drawn threads reach from their roots, on average. */
const lean = () => tips.reduce((sum, [root, tip]) => sum + tip - root, 0) / tips.length;

beforeEach(() => {
  pending = [];
  now = 0;
  media = { motion: false, contrast: false };
  changed = new EventTarget();
  tips = [];
  frames.request = (callback) => pending.push(callback);
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query.includes("reduced-motion") ? media.motion : media.contrast;
    },
    addEventListener: changed.addEventListener.bind(changed),
    removeEventListener: changed.removeEventListener.bind(changed),
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  const box = { x: 0, y: 0, left: 0, top: 0, right: 300, bottom: 100, width: 300, height: 100, toJSON() {} };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(box);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
  Range.prototype.getBoundingClientRect = () => ({ ...box, left: 20, right: 120, width: 100 });
  fill = vi.fn<() => void>();
  let root = 0;
  let curve = 0;
  let drawn: number[][] = [];
  const context = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: () => {
      drawn = [];
      curve = 0;
    },
    moveTo: vi.fn(),
    // The first of a thread's two curves ends at its tip.
    quadraticCurveTo: (_: number, __: number, x: number) => {
      if (curve++ % 2 === 0) root = x;
    },
    arc: (x: number) => drawn.push([x, root]),
    fill: () => {
      tips = drawn;
      fill();
    },
    fillText: vi.fn(),
    measureText: () => ({ fontBoundingBoxAscent: 75, fontBoundingBoxDescent: 25 }),
    // Solid ink wherever it is asked.
    getImageData: (_: number, __: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(width * height * 4).fill(255),
    }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return Object.assign(Object.create(context), { canvas: this });
  } as never);
});

afterEach(() => {
  cleanup();
  // Motion keeps one frame loop for the whole file. A frame left in the queue would stall it.
  advance(100);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("WindText", () => {
  it("is ordinary text on the server", () => {
    const html = renderToString(<WindText text="Gale" />);
    expect(html).toContain("Gale");
    expect(html).toContain('data-state="text"');
  });

  it("keeps the real text under the threads", () => {
    render(<WindText text="Gale" style={{ fontSize: 100 }} id="gale" className="mine" />);
    expect(block()).toHaveAttribute("data-state", "threads");
    expect(block()).toHaveAttribute("id", "gale");
    expect(block()).toHaveClass("mine");
    expect(screen.getByText("Gale")).toBeInTheDocument();
    expect(block().querySelector("canvas")).toHaveAttribute("aria-hidden", "true");
  });

  it("leans the way the wind blows and turns from where it is", () => {
    const { rerender } = render(<WindText text="Gale" wind={0.8} style={{ fontSize: 100 }} />);
    advance(1500);
    const blown = lean();
    expect(blown).toBeGreaterThan(8);
    rerender(<WindText text="Gale" wind={0.8} direction={180} style={{ fontSize: 100 }} />);
    advance(17);
    expect(Math.abs(lean() - blown)).toBeLessThan(5);
    advance(1500);
    expect(lean()).toBeLessThan(-8);
  });

  it("comes to rest in still air and then stops drawing", () => {
    const { rerender } = render(<WindText text="Gale" style={{ fontSize: 100 }} />);
    advance(1500);
    expect(lean()).toBeGreaterThan(5);
    rerender(<WindText text="Gale" wind={0} style={{ fontSize: 100 }} />);
    advance(10_000);
    expect(Math.abs(lean())).toBeLessThan(0.5);
    fill.mockClear();
    advance(1000);
    expect(fill).not.toHaveBeenCalled();
  });

  it("holds still under reduced motion and answers a change at once", () => {
    media.motion = true;
    const { rerender } = render(<WindText text="Gale" wind={0.8} style={{ fontSize: 100 }} />);
    expect(lean()).toBeGreaterThan(8);
    fill.mockClear();
    advance(1000);
    expect(fill).not.toHaveBeenCalled();
    rerender(<WindText text="Gale" wind={0.8} direction={180} style={{ fontSize: 100 }} />);
    expect(lean()).toBeLessThan(-8);
    prefer({ motion: false });
    advance(100);
    expect(fill.mock.calls.length).toBeGreaterThan(3);
  });

  it("stays solid type for small text, empty text and higher contrast", () => {
    const { rerender } = render(<WindText text="Gale" style={{ fontSize: 16 }} />);
    expect(block()).toHaveAttribute("data-state", "text");
    rerender(<WindText text="" style={{ fontSize: 100 }} />);
    expect(block()).toHaveAttribute("data-state", "text");
    rerender(<WindText text="Gust" style={{ fontSize: 100 }} />);
    expect(block()).toHaveAttribute("data-state", "threads");
    prefer({ contrast: true });
    expect(block()).toHaveAttribute("data-state", "text");
    prefer({ contrast: false });
    expect(block()).toHaveAttribute("data-state", "threads");
  });

  it("survives numbers that are not finite", () => {
    render(<WindText text="Gale" wind={NaN} direction={Infinity} length={NaN} spacing={NaN} />);
    expect(block().style.padding).toBe("0.24em");
  });
});
