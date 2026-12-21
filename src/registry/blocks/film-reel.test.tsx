import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FilmReel, type FilmReelProps } from "./film-reel";

// Motion keeps the requestAnimationFrame it finds when it loads, which is before the fake timers
// exist. Hand it one that looks up the current implementation, so its springs advance with them.
vi.hoisted(() => {
  const real = globalThis.requestAnimationFrame;
  const current = (callback: FrameRequestCallback) =>
    (globalThis.requestAnimationFrame === current ? real : globalThis.requestAnimationFrame)(callback);
  globalThis.requestAnimationFrame = current;
});

// Motion reads the reduced-motion query once per page, so tests flip the hook directly. Embla
// watches the query itself, through the matchMedia stub below.
const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => motionPreference.reduced,
}));

const items = [
  { id: "orbit", title: "Orbit", meta: "Plate 01", href: "#orbit" },
  { id: "resonance", title: "Resonance", href: "#resonance" },
  { id: "garage", title: "Garage", href: "#garage" },
  { id: "avenue", title: "Avenue", href: "#avenue" },
  { id: "platform", title: "Platform", href: "#platform" },
  { id: "depths", title: "Depths", href: "#depths" },
  { id: "runway", title: "Runway", href: "#runway" },
  { id: "stacks", title: "Stacks", href: "#stacks" },
  { id: "listening", title: "Listening", href: "#listening" },
];

// Keep the real Embla hook and physics. jsdom needs browser observers and
// layout dimensions because it doesn't lay out the component's CSS.
class ResizeObserverStub {
  static instances: ResizeObserverStub[] = [];
  targets = new Set<Element>();
  observe = vi.fn((target: Element) => this.targets.add(target));
  unobserve = vi.fn((target: Element) => this.targets.delete(target));
  disconnect = vi.fn(() => this.targets.clear());

  constructor(public callback: ResizeObserverCallback) {
    ResizeObserverStub.instances.push(this);
  }

  notify() {
    const entries = Array.from(this.targets, (target) => ({ target }) as ResizeObserverEntry);
    this.callback(entries, this as unknown as ResizeObserver);
  }
}

class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor() {
    IntersectionObserverStub.instances.push(this);
  }
}

function advance(milliseconds = 4000) {
  act(() => vi.advanceTimersByTime(milliseconds));
}

/**
 * Advances one frame at a time with a microtask in between. Motion holds its clock still until a
 * microtask runs, so its springs and fades only move when the frames are stepped this way.
 */
async function animateFor(milliseconds = 800) {
  for (let elapsed = 0; elapsed < milliseconds; elapsed += 16) {
    await act(async () => void vi.advanceTimersByTime(16));
  }
}

function renderReel(props: Partial<FilmReelProps> = {}) {
  const result = render(<FilmReel items={items} {...props} />);
  advance(32);
  return result;
}

function getViewport() {
  return screen.getByRole("group", { name: /Film strip\. Use/ });
}

function getSlide(name: string) {
  return screen.getByRole("group", { name });
}

function getFrame(name: string) {
  return getSlide(name).querySelector<HTMLElement>("[data-film-reel-frame]")!;
}

function getTrack() {
  return getViewport().firstElementChild as HTMLElement;
}

function trackOffset() {
  const translation = getTrack().style.transform.match(/translate3d\(([^,]+)px/);
  if (!translation) throw new Error("Track is missing its scroll transform");
  return Number(translation[1]);
}

/** How far a frame sits behind the gate, as a positive number. */
function recession(frame: HTMLElement) {
  const translation = frame.style.transform.match(/translate3d\([^,]+px,0,([^)]*)px\)/);
  if (!translation) throw new Error("Frame is missing its depth transform");
  return -Number(translation[1]);
}

function yaw(frame: HTMLElement) {
  const rotation = frame.style.transform.match(/rotateY\(([^)]+)deg\)/);
  if (!rotation) throw new Error("Frame is missing its orientation");
  return Number(rotation[1]);
}

function backdrops() {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-film-reel-backdrop]"));
}

function timecode() {
  return document.querySelector("[data-film-reel] p")!.textContent;
}

function next() {
  return screen.getByRole("button", { name: "Next frame" });
}

function previous() {
  return screen.getByRole("button", { name: "Previous frame" });
}

describe("FilmReel", () => {
  let viewportWidth: number;
  let layoutStyles: HTMLStyleElement;
  let preference: EventTarget & { matches: boolean; media: string };

  beforeEach(() => {
    vi.useFakeTimers();
    motionPreference.reduced = false;
    viewportWidth = 800;
    layoutStyles = document.createElement("style");
    layoutStyles.textContent = '[aria-roledescription="slide"] { margin-right: 28px; }';
    document.head.appendChild(layoutStyles);
    ResizeObserverStub.instances = [];
    IntersectionObserverStub.instances = [];
    preference = Object.assign(new EventTarget(), {
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
    });
    vi.stubGlobal("matchMedia", () => preference);
    vi.stubGlobal("ResizeObserver", ResizeObserverStub);
    vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("aria-roledescription") === "slide" ? 180 : viewportWidth;
    });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => viewportWidth);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(224);
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute("aria-roledescription") !== "slide") return 0;
      return Array.from(this.parentElement!.children).indexOf(this) * 208;
    });
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(function (this: HTMLElement) {
      return this.parentElement;
    });
  });

  afterEach(() => {
    cleanup();
    // Let Motion run the frame it has pending on this clock. Its loop would otherwise wait on a
    // clock that no longer exists and never start again.
    advance(32);
    layoutStyles.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("renders nothing for an empty list", () => {
    const { container } = renderReel({ items: [] });
    expect(container).toBeEmptyDOMElement();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("puts a single item in the gate with the arrows disabled", () => {
    renderReel({ items: items.slice(0, 1), initialIndex: 99 });
    expect(screen.getByRole("status")).toHaveTextContent("Orbit, 1 of 1");
    expect(previous()).toBeDisabled();
    expect(next()).toBeDisabled();
    const frame = getFrame("Orbit, 1 of 1");
    expect(frame).toBeVisible();
    expect(recession(frame)).toBeCloseTo(0);
    expect(yaw(frame)).toBeCloseTo(0);
    expect(timecode()).toBe("01:00 / 01");
  });

  it.each([
    [-10, 0],
    [99, 8],
    [2.9, 2],
    [Number.NaN, 0],
  ])("clamps initialIndex %s to item %s", (initialIndex, index) => {
    renderReel({ initialIndex });
    const name = `${items[index].title}, ${index + 1} of 9`;
    expect(screen.getByRole("status")).toHaveTextContent(name);
    expect(getSlide(name)).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: items[index].title })).toHaveAttribute("href", items[index].href);
  });

  it("curls the frames either side of the gate away around the drum", () => {
    renderReel({ initialIndex: 4 });
    const left = getFrame("Avenue, 4 of 9");
    const center = getFrame("Platform, 5 of 9");
    const right = getFrame("Depths, 6 of 9");
    const far = getFrame("Runway, 7 of 9");
    expect(recession(center)).toBeCloseTo(0);
    expect(recession(left)).toBeGreaterThan(0);
    expect(recession(right)).toBeCloseTo(recession(left));
    expect(yaw(left)).toBeLessThan(0);
    expect(yaw(right)).toBeCloseTo(-yaw(left));
    const shade = (frame: HTMLElement) =>
      Number(frame.querySelector<HTMLElement>("[data-film-reel-shade]")!.style.opacity);
    expect(shade(center)).toBeCloseTo(0);
    expect(shade(right)).toBeGreaterThan(0);
    expect(recession(far)).toBeGreaterThan(recession(right));
  });

  it("shows the picture of the item in the gate, and scrubs to the next while the strip moves", () => {
    renderReel({ initialIndex: 2 });
    const opacities = () => backdrops().map((backdrop) => Number(backdrop.style.opacity));
    expect(opacities()).toEqual([0, 0, 1, 0, 0, 0, 0, 0, 0]);
    fireEvent.click(next(), { detail: 1 });
    advance(160);
    const [from, to] = [opacities()[2], opacities()[3]];
    expect(from).toBeGreaterThan(0);
    expect(from).toBeLessThan(1);
    expect(from + to).toBeCloseTo(1);
    expect(timecode()).toMatch(/^03:(0[1-9]|1\d|2[0-3]) \/ 09$/);
    advance();
    expect(opacities()).toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
    expect(timecode()).toBe("04:00 / 09");
  });

  it("keeps the arrows, the keys and the title in step with the gate", () => {
    const onIndexChange = vi.fn();
    renderReel({ onIndexChange });
    fireEvent.click(next(), { detail: 1 });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Resonance, 2 of 9");
    fireEvent.keyDown(getViewport(), { key: "ArrowRight" });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Garage, 3 of 9");
    fireEvent.click(previous(), { detail: 1 });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Resonance, 2 of 9");
    fireEvent.keyDown(getViewport(), { key: "End" });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Listening, 9 of 9");
    expect(screen.getByRole("link", { name: "Listening" })).toHaveAttribute("href", "#listening");
    fireEvent.keyDown(getViewport(), { key: "Home" });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Orbit, 1 of 9");
    expect(onIndexChange.mock.calls.map(([index]) => index)).toEqual([1, 2, 1, 8, 0]);
  });

  it("lands at once from the keyboard, with no glide and no rising title", () => {
    renderReel({ initialIndex: 2 });
    const opacities = () => backdrops().map((backdrop) => Number(backdrop.style.opacity));
    fireEvent.keyDown(getViewport(), { key: "ArrowRight" });
    advance(16);
    expect(opacities()).toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
    expect(timecode()).toBe("04:00 / 09");
    expect(screen.getByRole("status")).toHaveTextContent("Avenue, 4 of 9");
    expect(screen.getByRole("link", { name: "Avenue" }).closest("[data-film-reel-caption] > *")).toHaveStyle({
      opacity: "1",
    });
    // An arrow button pressed with Enter or Space is the keyboard too.
    fireEvent.click(next());
    advance(16);
    expect(opacities()).toEqual([0, 0, 0, 0, 1, 0, 0, 0, 0]);
  });

  it.each(["Next frame", "Previous frame"])("loops past the seam using %s", (buttonName) => {
    renderReel();
    const direction = buttonName === "Next frame" ? 1 : -1;
    const button = screen.getByRole("button", { name: buttonName });
    for (let step = 1; step <= items.length + 2; step += 1) {
      fireEvent.click(button);
      advance();
      const index = (((direction * step) % items.length) + items.length) % items.length;
      const name = `${items[index].title}, ${index + 1} of 9`;
      expect(screen.getByRole("status")).toHaveTextContent(name);
      expect(recession(getFrame(name))).toBeCloseTo(0);
      expect(timecode()).toBe(`${String(index + 1).padStart(2, "0")}:00 / 09`);
    }
  });

  it("opens the item in the gate on Enter, and leaves other keys from inside a frame alone", () => {
    renderReel({ initialIndex: 2 });
    // Step first: the outgoing title's link is still fading out when the new one is asked for.
    fireEvent.keyDown(getViewport(), { key: "ArrowRight" });
    advance();
    const opened = vi.fn((event: MouseEvent) => event.preventDefault());
    const link = screen.getByRole("link", { name: "Avenue" });
    link.addEventListener("click", opened);
    fireEvent.keyDown(getViewport(), { key: "Enter" });
    expect(opened).toHaveBeenCalledTimes(1);
    expect(fireEvent.keyDown(getViewport(), { key: "Tab" })).toBe(true);
    const inner = getFrame("Avenue, 4 of 9").querySelector("a")!;
    expect(fireEvent.keyDown(inner, { key: "ArrowRight" })).toBe(true);
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Avenue, 4 of 9");
  });

  it("brings a pressed frame to the gate, and follows the link of the one already there", () => {
    renderReel({ initialIndex: 3 });
    const side = getFrame("Depths, 6 of 9").querySelector("a")!;
    expect(fireEvent.click(side)).toBe(false);
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Depths, 6 of 9");
    const gated = getFrame("Depths, 6 of 9").querySelector("a")!;
    expect(gated).toHaveAttribute("href", "#depths");
    // Not prevented: the browser follows the link.
    expect(fireEvent.click(gated)).toBe(true);
  });

  it("keeps the frames' own links out of the tab order and the accessibility tree", () => {
    renderReel();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    getViewport()
      .querySelectorAll("a")
      .forEach((link) => {
        expect(link).toHaveAttribute("tabindex", "-1");
        expect(link).toHaveAttribute("aria-hidden", "true");
      });
  });

  it("browses without links when items have no href", () => {
    renderReel({ items: items.map((item) => ({ ...item, href: undefined })) });
    expect(screen.queryAllByRole("link", { hidden: true })).toHaveLength(0);
    fireEvent.click(getFrame("Resonance, 2 of 9").firstElementChild!);
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Resonance, 2 of 9");
  });

  it("keeps instances independent", () => {
    render(
      <>
        <FilmReel items={items.slice(0, 1)} ariaLabel="One" />
        <FilmReel items={items} ariaLabel="All" />
      </>,
    );
    advance(32);
    const one = within(screen.getByRole("region", { name: "One" }));
    const all = within(screen.getByRole("region", { name: "All" }));
    expect(one.getByRole("button", { name: "Next frame" }).getAttribute("aria-controls")).not.toBe(
      all.getByRole("button", { name: "Next frame" }).getAttribute("aria-controls"),
    );
    fireEvent.click(all.getByRole("button", { name: "Next frame" }));
    advance();
    expect(all.getByRole("status")).toHaveTextContent("Resonance, 2 of 9");
    expect(one.getByRole("status")).toHaveTextContent("Orbit, 1 of 1");
  });

  it("repeats short lists to fill the strip while exposing each item only once", () => {
    renderReel({ items: items.slice(0, 2) });
    expect(getViewport().querySelectorAll('[aria-roledescription="slide"]')).toHaveLength(6);
    expect(screen.getAllByRole("group", { name: /, [12] of 2$/ })).toHaveLength(2);
    expect(getViewport().querySelectorAll('[aria-roledescription="slide"][inert]')).toHaveLength(4);
    for (let step = 1; step <= 6; step += 1) {
      fireEvent.click(next(), { detail: 1 });
      advance();
      const index = step % 2;
      const name = `${items[index].title}, ${index + 1} of 2`;
      expect(screen.getByRole("status")).toHaveTextContent(name);
      expect(recession(getFrame(name))).toBeCloseTo(0);
    }
  });

  it("adds and removes looping copies on resize without changing the item in the gate", () => {
    renderReel({ initialIndex: 8 });
    act(() => {
      viewportWidth = 2400;
      [...ResizeObserverStub.instances].forEach((observer) => observer.notify());
    });
    advance();
    expect(getViewport().querySelectorAll('[aria-roledescription="slide"]')).toHaveLength(18);
    expect(screen.getByRole("status")).toHaveTextContent("Listening, 9 of 9");
    fireEvent.click(next(), { detail: 1 });
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Orbit, 1 of 9");
    act(() => {
      viewportWidth = 800;
      [...ResizeObserverStub.instances].forEach((observer) => observer.notify());
    });
    advance();
    expect(getViewport().querySelectorAll('[aria-roledescription="slide"]')).toHaveLength(9);
    expect(screen.getByRole("status")).toHaveTextContent("Orbit, 1 of 9");
  });

  it("handles the item list shrinking, becoming empty, and being populated again", () => {
    const { rerender } = renderReel({ initialIndex: 6 });
    rerender(<FilmReel items={items.slice(0, 3)} initialIndex={6} />);
    advance();
    expect(screen.getAllByRole("group", { name: /of 3$/ })).toHaveLength(3);
    rerender(<FilmReel items={[]} />);
    advance(32);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    rerender(<FilmReel items={items} initialIndex={2} />);
    advance(32);
    expect(screen.getByRole("status")).toHaveTextContent("Garage, 3 of 9");
  });

  it("bends a moving strip toward the new frame when an arrow is tapped mid-glide", () => {
    renderReel();
    fireEvent.click(next(), { detail: 1 });
    advance(96);
    const moving = trackOffset();
    fireEvent.click(next(), { detail: 1 });
    advance(16);
    // Still travelling the same way: the second tap extends the glide instead of restarting it.
    expect(trackOffset()).toBeLessThan(moving);
    advance();
    expect(screen.getByRole("status")).toHaveTextContent("Garage, 3 of 9");
  });

  it("cuts straight to the frame and swaps the picture under reduced motion", () => {
    renderReel();
    act(() => {
      preference.matches = true;
      preference.dispatchEvent(new Event("change"));
    });
    advance(32);
    fireEvent.keyDown(getViewport(), { key: "End" });
    expect(screen.getByRole("status")).toHaveTextContent("Listening, 9 of 9");
    expect(backdrops().map((backdrop) => backdrop.style.opacity)).toEqual([
      "0",
      "0",
      "0",
      "0",
      "0",
      "0",
      "0",
      "0",
      "1",
    ]);
    expect(backdrops()[8].style.transform).toBe("");
    const resting = getTrack().style.transform;
    advance();
    expect(getTrack().style.transform).toBe(resting);
  });

  it("presses an arrow on pointer-down and springs it back on release", async () => {
    renderReel();
    const button = next();
    const scale = () => Number(button.style.transform.match(/scale\(([^)]+)\)/)?.[1] ?? 1);
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    await animateFor();
    expect(scale()).toBe(0.96);
    expect(previous().style.transform).toBe("");
    fireEvent.pointerUp(button, { isPrimary: true, button: 0 });
    await animateFor();
    expect(scale()).toBe(1);
  });

  it("dims the pressed arrow instead of scaling it with reduced motion", async () => {
    motionPreference.reduced = true;
    preference.matches = true;
    renderReel();
    const button = next();
    const arrow = button.querySelector("svg")!;
    fireEvent.pointerDown(button, { isPrimary: true, button: 0 });
    await animateFor(400);
    expect(arrow.style.opacity).toBe("0.5");
    expect(button.style.transform).toBe("");
    fireEvent.pointerUp(button, { isPrimary: true, button: 0 });
    await animateFor(400);
    expect(arrow.style.opacity).toBe("1");
  });

  it("disconnects observers and cancels animation when unmounted during a glide", () => {
    const { unmount } = renderReel();
    fireEvent.click(next(), { detail: 1 });
    advance(48);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    // Motion runs one last frame to clean up after its elements. Nothing asks for another.
    advance(16);
    expect(vi.getTimerCount()).toBe(0);
    ResizeObserverStub.instances.forEach((observer) => expect(observer.disconnect).toHaveBeenCalled());
    IntersectionObserverStub.instances.forEach((observer) => expect(observer.disconnect).toHaveBeenCalled());
  });
});
