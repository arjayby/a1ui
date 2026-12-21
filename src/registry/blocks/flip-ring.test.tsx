import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FlipRing, type FlipRingProps } from "./flip-ring";

// Motion's frame loop captures requestAnimationFrame when it loads. Route it through a stand-in
// installed before imports that looks up setTimeout on each call, so fake timers drive it.
vi.hoisted(() => {
  globalThis.requestAnimationFrame = (callback) =>
    setTimeout(() => callback(performance.now()), 16) as unknown as number;
});

const items = [
  { id: "hades", title: "Hades", href: "/work/hades", image: <span data-testid="hades-picture" /> },
  { id: "raus", title: "Raus", href: "/work/raus" },
  { id: "hiro", title: "Hiro", href: "/work/hiro", target: "_blank", rel: "noreferrer" },
  { id: "dance", title: "Dance", href: "/work/dance" },
  { id: "orbit", title: "Orbit", href: "/work/orbit" },
  { id: "lumen", title: "Lumen", href: "/work/lumen" },
];

const renderRing = (props: Partial<FlipRingProps> = {}) =>
  render(<FlipRing items={items} ariaLabel="Selected work" {...props} />);
const ring = () => screen.getByRole("list");
const cards = () => within(ring()).getAllByRole("listitem");
const link = (name: string) => screen.getByRole("link", { name });
const current = () => cards().findIndex((card) => card.hasAttribute("data-current"));
/** Each card's offset from the middle, lean, size and turn on its own axis, as painted. */
const poses = () =>
  cards().map((card) => {
    const match =
      /translate3d\(([-\d.]+)px,([-\d.]+)px,0\) rotate\(([-\d.]+)deg\) scale\(([-\d.]+)\) perspective\(400px\) rotateY\(([-\d.]+)deg\)/.exec(
        card.style.transform,
      );
    return match ? match.slice(1).map(Number) : null;
  });
/** Whether a click on the card's link would follow it. jsdom cannot navigate, so the click is stopped after. */
const follows = (name: string, init: MouseEventInit = { detail: 1 }) => {
  let followed = false;
  const record = (event: Event) => {
    followed = !event.defaultPrevented;
    event.preventDefault();
  };
  document.addEventListener("click", record);
  fireEvent.click(link(name), init);
  document.removeEventListener("click", record);
  return followed;
};
const settle = () => act(() => vi.advanceTimersByTimeAsync(3000));
const tick = (ms = 16) => act(() => vi.advanceTimersByTimeAsync(ms));

const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

// A room of 600 by 400 pixels and cards 100 pixels wide: the ring's radius is 200 - 65 - 4.
const RADIUS = 131;

describe("FlipRing", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
  });

  afterEach(() => {
    cleanup();
    setReducedMotion(false);
    act(() => void vi.advanceTimersByTime(100));
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders a named list of links in item order", () => {
    renderRing();
    const nav = screen.getByRole("navigation", { name: "Selected work" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((anchor) => anchor.getAttribute("href"))).toEqual(items.map(({ href }) => href));
    expect(links[0]).toHaveAccessibleName("Hades");
    expect(links[2]).toHaveAttribute("target", "_blank");
    expect(links[2]).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByTestId("hades-picture")).toBeInTheDocument();
  });

  it("renders nothing without items", () => {
    const { container } = renderRing({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("sets every card on the ring, with the first one upright, larger and at 12 o'clock", () => {
    renderRing();
    const [top, ...rest] = poses().map((pose) => pose!);
    expect(top[0]).toBeCloseTo(0);
    expect(top[1]).toBeCloseTo(-RADIUS);
    expect(top[2]).toBeCloseTo(0);
    expect(top[3]).toBeCloseTo(1.6);
    for (const [x, y, , scale, flip] of rest) {
      expect(Math.hypot(x, y)).toBeCloseTo(RADIUS);
      expect(scale).toBe(1);
      expect(flip).toBe(0);
    }
    // The next card sits clockwise of 12 o'clock, at 2 o'clock for six cards.
    expect(rest[0][0]).toBeCloseTo(RADIUS * Math.sin(Math.PI / 3));
    expect(new Set(rest.map(([, , lean]) => lean)).size).toBeGreaterThan(1);
    expect(current()).toBe(0);
    expect(cards()[0]).toHaveStyle({ "--flip-ring-near": "1.000" });
    expect(screen.getByText("01 / 06")).toHaveAttribute("aria-hidden", "true");
  });

  it("starts on the card given by defaultIndex", () => {
    renderRing({ defaultIndex: 3 });
    expect(current()).toBe(3);
    expect(poses()[3]![1]).toBeCloseTo(-RADIUS);
    expect(screen.getByText("04 / 06")).toBeInTheDocument();
  });

  it("steps one card at a time with the arrow keys, and focus follows", async () => {
    const onIndexChange = vi.fn();
    renderRing({ onIndexChange });
    link("Hades").focus();
    fireEvent.keyDown(link("Hades"), { key: "ArrowRight" });
    expect(link("Raus")).toHaveFocus();
    fireEvent.keyDown(link("Raus"), { key: "ArrowDown" });
    expect(link("Hiro")).toHaveFocus();
    await settle();
    expect(current()).toBe(2);
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    expect(poses()[2]![1]).toBeCloseTo(-RADIUS);
    fireEvent.keyDown(link("Hiro"), { key: "ArrowLeft" });
    await settle();
    expect(current()).toBe(1);
    // Stepping back past the first card goes round to the last.
    fireEvent.keyDown(link("Raus"), { key: "ArrowUp" });
    fireEvent.keyDown(link("Hades"), { key: "ArrowUp" });
    expect(link("Lumen")).toHaveFocus();
    await settle();
    expect(current()).toBe(5);
    fireEvent.keyDown(link("Lumen"), { key: "Home" });
    await settle();
    expect(current()).toBe(0);
    fireEvent.keyDown(link("Hades"), { key: "End" });
    await settle();
    expect(current()).toBe(5);
  });

  it("turns a card reached with Tab to 12 o'clock, the short way round", async () => {
    renderRing();
    act(() => link("Lumen").focus());
    await tick(100);
    // Lumen is one card counter-clockwise, so the cards move clockwise.
    expect(poses()[0]![0]).toBeGreaterThan(0);
    await settle();
    expect(current()).toBe(5);
  });

  it("turns a pressed card to the top first, and follows the link of the card on top", async () => {
    renderRing();
    expect(follows("Dance")).toBe(false);
    await settle();
    expect(current()).toBe(3);
    expect(follows("Dance")).toBe(true);
    // A click from the keyboard, or with a modifier key, follows any card's link.
    expect(follows("Raus", { detail: 0 })).toBe(true);
    expect(follows("Raus", { detail: 1, metaKey: true })).toBe(true);
  });

  it("turns with the wheel instead of scrolling the page, and settles on a card", async () => {
    const onIndexChange = vi.fn();
    renderRing({ onIndexChange });
    const wheel = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
    ring().dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    ring().dispatchEvent(new WheelEvent("wheel", { deltaY: 140, bubbles: true, cancelable: true }));
    await settle();
    expect(current()).toBe(2);
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    expect(poses()[2]![1]).toBeCloseTo(-RADIUS);
    // A pinch on a trackpad is left to the browser.
    const pinch = new WheelEvent("wheel", { deltaY: 100, ctrlKey: true, bubbles: true, cancelable: true });
    ring().dispatchEvent(pinch);
    expect(pinch.defaultPrevented).toBe(false);
  });

  it("turns at once from the keyboard, with no spin", async () => {
    renderRing();
    fireEvent.keyDown(ring(), { key: "ArrowRight" });
    // One frame paints it, with nothing left to settle.
    await tick();
    expect(current()).toBe(1);
    expect(ring()).not.toHaveAttribute("data-flipped");
    expect(poses()[1]![1]).toBeCloseTo(-RADIUS);
  });

  it("turns each card over as it travels, and faces them front at rest", async () => {
    renderRing();
    fireEvent.click(cards()[1].querySelector("a")!, { detail: 1 });
    let flipped = false;
    for (let step = 0; step < 40; step += 1) {
      await tick();
      flipped ||= ring().hasAttribute("data-flipped");
    }
    expect(flipped).toBe(true);
    await settle();
    expect(ring()).not.toHaveAttribute("data-flipped");
    expect(poses().every((pose) => pose![4] === 0)).toBe(true);
  });

  it("turns as it is dragged round its middle, and keeps the drag from following a link", async () => {
    renderRing();
    // The ring's middle is at 0, 0. Drag a quarter turn clockwise, from 3 o'clock to 6 o'clock.
    fireEvent.pointerDown(ring(), { pointerId: 1, button: 0, clientX: 100, clientY: 0 });
    for (let step = 1; step <= 6; step += 1) {
      const angle = (step / 6) * (Math.PI / 2);
      fireEvent.pointerMove(ring(), {
        pointerId: 1,
        buttons: 1,
        clientX: 100 * Math.cos(angle),
        clientY: 100 * Math.sin(angle),
      });
    }
    await tick();
    // A quarter of six cards: the ring is a card and a half round, clockwise.
    expect(poses()[0]![0]).toBeCloseTo(RADIUS);
    expect(poses()[0]![1]).toBeCloseTo(0);
    fireEvent.pointerUp(ring(), { pointerId: 1 });
    expect(follows("Hades")).toBe(false);
    await settle();
    expect([4, 5]).toContain(current());
    expect(poses()[current()]![1]).toBeCloseTo(-RADIUS);
  });

  it("can be caught while it turns", async () => {
    renderRing();
    ring().dispatchEvent(new WheelEvent("wheel", { deltaY: 400, bubbles: true, cancelable: true }));
    await tick(48);
    fireEvent.pointerDown(ring(), { pointerId: 1, button: 0, clientX: 100, clientY: 0 });
    fireEvent.pointerUp(ring(), { pointerId: 1 });
    // The press that caught it does not follow a link.
    expect(follows("Hades")).toBe(false);
    await settle();
    expect(current()).toBeLessThan(4);
    expect(poses()[current()]![1]).toBeCloseTo(-RADIUS);
  });

  it("jumps to the next card without turning the cards over under reduced motion", async () => {
    setReducedMotion(true);
    renderRing();
    await tick();
    fireEvent.keyDown(ring(), { key: "ArrowRight" });
    await tick(20);
    expect(current()).toBe(1);
    expect(poses()[1]!.map((value) => Math.round(value))).toEqual([0, -RADIUS, 0, 2, 0]);
    expect(ring()).not.toHaveAttribute("data-flipped");
  });
});
