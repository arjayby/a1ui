import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TidyPile, type TidyPileProps } from "./tidy-pile";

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
];

const renderPile = (props: Partial<TidyPileProps> = {}) =>
  render(<TidyPile items={items} ariaLabel="Selected work" {...props} />);
const cards = () => within(screen.getByRole("list")).getAllByRole("listitem");
/** Each card's offset from the middle, its turn and its size, as painted. */
const places = () =>
  cards().map((card) => {
    const match = /translate3d\(([-\d.]+)px,([-\d.]+)px,0\) rotate\(([-\d.]+)deg\) scale\(([-\d.]+)\)/.exec(
      card.style.transform,
    );
    return match ? match.slice(1).map(Number) : null;
  });
const settle = () => act(() => vi.advanceTimersByTimeAsync(2000));

const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

describe("TidyPile", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    // A room of 600 by 400 pixels and cards of 100 by 100.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(100);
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
    renderPile();
    const nav = screen.getByRole("navigation", { name: "Selected work" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(items.map(({ href }) => href));
    expect(links[0]).toHaveAccessibleName("Hades");
    expect(links[2]).toHaveAttribute("target", "_blank");
  });

  it("renders nothing without items", () => {
    const { container } = renderPile({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("starts in a heap of turned cards that stay inside the room", () => {
    renderPile();
    for (const place of places()) {
      const [x, y, rotate, scale] = place!;
      expect(Math.abs(x)).toBeLessThanOrEqual(250);
      expect(Math.abs(y)).toBeLessThanOrEqual(150);
      expect(Math.abs(rotate)).toBeLessThanOrEqual(14);
      expect(scale).toBe(1);
    }
    expect(new Set(places().map((place) => place![2])).size).toBeGreaterThan(1);
  });

  it("tidies into straight rows, and scatters into a new heap", async () => {
    const onTidyChange = vi.fn();
    renderPile({ onTidyChange });
    const heap = places();
    fireEvent.click(screen.getByRole("button", { name: "Tidy up" }));
    expect(onTidyChange).toHaveBeenLastCalledWith(true);
    await settle();
    const rows = places().map((place) => place!.map((value) => Math.round(value)));
    // Four cards make two rows of two at full size, 112 pixels apart.
    expect(rows).toEqual([
      [-56, -56, 0, 1],
      [56, -56, 0, 1],
      [-56, 56, 0, 1],
      [56, 56, 0, 1],
    ]);
    expect(screen.getByRole("navigation")).toHaveAttribute("data-state", "tidy");
    fireEvent.click(screen.getByRole("button", { name: "Scatter" }));
    expect(onTidyChange).toHaveBeenLastCalledWith(false);
    await settle();
    expect(places()).not.toEqual(heap);
    expect(screen.getByRole("button", { name: "Tidy up" })).toBeInTheDocument();
  });

  it("shrinks the cards to fit the rows when the room is small", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
    renderPile({ defaultTidy: true });
    await settle();
    const [, , , scale] = places()[0]!;
    expect(scale).toBeLessThan(1);
    expect(screen.getByRole("button", { name: "Scatter" })).toBeInTheDocument();
  });

  it("follows the tidy prop when it is given", async () => {
    const { rerender } = renderPile({ tidy: false });
    fireEvent.click(screen.getByRole("button", { name: "Tidy up" }));
    expect(screen.getByRole("button", { name: "Tidy up" })).toBeInTheDocument();
    rerender(<TidyPile items={items} tidy />);
    await settle();
    expect(places()[0]![2]).toBe(0);
  });

  it("picks a card up, brings it to the top and keeps the click from following the link", async () => {
    renderPile();
    const card = cards()[0];
    const before = places()[0]!;
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    // Picked up where it lies, without a jump, then it follows the pointer.
    fireEvent.pointerMove(card, { pointerId: 1, buttons: 1, clientX: 110, clientY: 100 });
    fireEvent.pointerMove(card, { pointerId: 1, buttons: 1, clientX: 140, clientY: 120 });
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(places()[0]![0]).toBeCloseTo(before[0] + 30, 1);
    expect(places()[0]![1]).toBeCloseTo(before[1] + 20, 1);
    expect(Number(card.style.zIndex)).toBeGreaterThan(items.length);
    fireEvent.pointerUp(card, { pointerId: 1 });
    const click = fireEvent.click(screen.getByRole("link", { name: "Hades" }));
    expect(click).toBe(false);
    await settle();
    // Thrown slowly, it stays about where it was let go, and inside the room.
    expect(Math.abs(places()[0]![0])).toBeLessThanOrEqual(250);
  });

  it("lets go of the card it picked up when the press began on the edge of another", async () => {
    renderPile();
    const [pressed, picked] = cards();
    fireEvent.pointerDown(pressed, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(picked, { pointerId: 1, buttons: 1, clientX: 110, clientY: 100 });
    await settle();
    expect(places()[1]![3]).toBeGreaterThan(1);
    fireEvent.pointerUp(picked, { pointerId: 1 });
    await settle();
    expect(places()[1]![3]).toBe(1);
  });

  it("follows a plain tap to the link", () => {
    renderPile();
    const card = cards()[1];
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(card, { pointerId: 1 });
    const stop = vi.fn((event: Event) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    });
    document.addEventListener("click", stop);
    fireEvent.click(screen.getByRole("link", { name: "Raus" }));
    document.removeEventListener("click", stop);
    expect(stop).toHaveBeenCalled();
  });

  it("jumps straight to rows under reduced motion", async () => {
    setReducedMotion(true);
    renderPile();
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Tidy up" }));
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(places()[0]!.map(Math.round)).toEqual([-56, -56, 0, 1]);
  });
});
