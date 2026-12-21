import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TickDial, type TickDialProps } from "./tick-dial";

// Motion's frame loop captures requestAnimationFrame when it loads. Route it through a stand-in
// installed before imports that looks up setTimeout on each call, so fake timers drive it.
vi.hoisted(() => {
  globalThis.requestAnimationFrame = (callback) =>
    setTimeout(() => callback(performance.now()), 16) as unknown as number;
});

const items = [
  { id: "low-tide", title: "Low Tide", meta: "Field recordings", href: "/work/low-tide", image: <span /> },
  { id: "night-ferry", title: "Night Ferry", href: "/work/night-ferry", image: <span /> },
  {
    id: "paper-moon",
    title: "Paper Moon",
    href: "/work/paper-moon",
    target: "_blank",
    rel: "noreferrer",
    image: <span />,
  },
  { id: "orchard", title: "Orchard", href: "/work/orchard", image: <span /> },
  { id: "hinterland", title: "Hinterland", href: "/work/hinterland", image: <span /> },
];

const renderDial = (props: Partial<TickDialProps> = {}) =>
  render(<TickDial items={items} ariaLabel="Selected work" {...props} />);
const links = () => within(screen.getByRole("navigation")).getAllByRole("link");
const labels = () => within(screen.getByRole("navigation")).getAllByRole("listitem");
const current = () => links().find((link) => link.getAttribute("aria-current") === "true");
/** Each label's turn on the rim in degrees, as painted. */
const turns = () =>
  labels().map((label) => Number(/rotate\(([-\d.]+)deg\)/.exec(label.style.transform)?.[1]));
const pictures = () =>
  [...document.querySelectorAll<HTMLElement>("[data-picture]")].map((picture) =>
    Number(picture.style.opacity),
  );
const settle = () => act(() => vi.advanceTimersByTimeAsync(1500));
const dial = () => document.querySelector<HTMLElement>("[data-dial]")!;
const wheel = (deltaY: number) => {
  const event = new WheelEvent("wheel", { deltaY, bubbles: true, cancelable: true });
  act(() => void dial().dispatchEvent(event));
  return event;
};

const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

describe("TickDial", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    // A rim of 200 pixels' radius: about 42 pixels from one item to the next.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
  });

  afterEach(() => {
    cleanup();
    setReducedMotion(false);
    act(() => void vi.advanceTimersByTime(100));
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders a named list of links in item order, with the current one in the tab order", () => {
    renderDial();
    const nav = screen.getByRole("navigation", { name: "Selected work" });
    expect(within(nav).getAllByRole("list")).toHaveLength(1);
    expect(links().map((link) => link.getAttribute("href"))).toEqual(items.map(({ href }) => href));
    expect(links()[0]).toHaveAccessibleName("Low Tide");
    expect(links()[0]).toHaveAccessibleDescription("Field recordings");
    expect(links()[2]).toHaveAttribute("target", "_blank");
    expect(current()).toBe(links()[0]);
    expect(links().map((link) => link.tabIndex)).toEqual([0, -1, -1, -1, -1]);
  });

  it("renders nothing without items", () => {
    const { container } = renderDial({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("lays the current label level, and tilts and fades the others along the rim", () => {
    renderDial({ defaultIndex: 2 });
    expect(turns()).toEqual([-24, -12, 0, 12, 24]);
    const fades = labels().map((label) => Number(label.style.opacity));
    expect(fades[2]).toBe(1);
    expect(fades[1]).toBe(fades[3]);
    expect(fades[0]).toBeLessThan(fades[1]);
    expect(fades[1]).toBeLessThan(1);
    expect(pictures()).toEqual([0, 0, 1, 0, 0]);
  });

  it("turns one item per arrow key, and moves focus along", async () => {
    const onIndexChange = vi.fn();
    renderDial({ onIndexChange });
    links()[0].focus();
    fireEvent.keyDown(links()[0], { key: "ArrowDown" });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(links()[1]).toHaveFocus();
    expect(current()).toBe(links()[1]);
    // Pressed again before the first turn lands, it still counts.
    fireEvent.keyDown(links()[1], { key: "ArrowDown" });
    expect(links()[2]).toHaveFocus();
    await settle();
    expect(turns()).toEqual([-24, -12, 0, 12, 24]);
    fireEvent.keyDown(links()[2], { key: "End" });
    expect(links()[4]).toHaveFocus();
    fireEvent.keyDown(links()[4], { key: "ArrowDown" });
    expect(links()[4]).toHaveFocus();
    fireEvent.keyDown(links()[4], { key: "Home" });
    expect(links()[0]).toHaveFocus();
    fireEvent.keyDown(links()[0], { key: "ArrowUp" });
    expect(current()).toBe(links()[0]);
  });

  it("moves to the next title that starts with a typed letter", () => {
    renderDial();
    links()[0].focus();
    fireEvent.keyDown(links()[0], { key: "o" });
    expect(links()[3]).toHaveFocus();
    fireEvent.keyDown(links()[3], { key: "l" });
    expect(links()[0]).toHaveFocus();
  });

  it("turns at once from the keyboard, with no spring", async () => {
    renderDial();
    const frame = () => act(() => vi.advanceTimersByTimeAsync(16));
    // One frame paints each turn, with nothing left to settle.
    fireEvent.keyDown(links()[0], { key: "ArrowDown" });
    await frame();
    expect(turns()[0]).toBe(-12);
    fireEvent.keyDown(links()[1], { key: "End" });
    await frame();
    expect(turns()[0]).toBe(-12 * (links().length - 1));
  });

  it("clicks into place with an overshoot, rather than gliding", async () => {
    renderDial();
    fireEvent.click(links()[1], { detail: 1 });
    let furthest = 0;
    for (let step = 0; step < 40; step += 1) {
      await act(() => vi.advanceTimersByTimeAsync(16));
      furthest = Math.min(furthest, turns()[0]);
    }
    expect(furthest).toBeLessThan(-12.2);
    await settle();
    expect(turns()[0]).toBe(-12);
  });

  it("turns to another label when it is pressed, and opens the current one", () => {
    renderDial();
    const turn = fireEvent.click(links()[2], { detail: 1 });
    expect(turn).toBe(false);
    expect(current()).toBe(links()[2]);
    const follow = vi.fn((event: Event) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    });
    document.addEventListener("click", follow);
    fireEvent.click(links()[2], { detail: 1 });
    // From the keyboard or a screen reader, any link opens.
    fireEvent.click(links()[4], { detail: 0 });
    document.removeEventListener("click", follow);
    expect(follow).toHaveBeenCalledTimes(2);
  });

  it("turns to a label a screen reader moves to", () => {
    const onIndexChange = vi.fn();
    renderDial({ onIndexChange });
    act(() => links()[3].focus());
    expect(onIndexChange).toHaveBeenLastCalledWith(3);
    expect(current()).toBe(links()[3]);
  });

  it("turns one item per scroll, and lets the page scroll on at either end", async () => {
    renderDial();
    expect(wheel(-100).defaultPrevented).toBe(false);
    expect(wheel(100).defaultPrevented).toBe(true);
    expect(current()).toBe(links()[1]);
    // A trackpad's small steps add up to one turn.
    expect(wheel(15).defaultPrevented).toBe(true);
    expect(current()).toBe(links()[1]);
    wheel(15);
    wheel(15);
    expect(current()).toBe(links()[2]);
    wheel(100);
    wheel(100);
    expect(current()).toBe(links()[4]);
    expect(wheel(100).defaultPrevented).toBe(false);
    await settle();
    expect(turns()[4]).toBe(0);
  });

  it("follows a drag, keeps the click from opening a link, and settles on a notch", async () => {
    const onIndexChange = vi.fn();
    renderDial({ onIndexChange });
    const press = { pointerId: 1, button: 0, buttons: 1, clientX: 50 };
    fireEvent.pointerDown(links()[0], { ...press, clientY: 300 });
    fireEvent.pointerMove(links()[0], { ...press, clientY: 290 });
    // Pulled up by about two items.
    fireEvent.pointerMove(links()[0], { ...press, clientY: 200 });
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(turns()[0]).toBeLessThan(-12);
    expect(current()).toBe(links()[2]);
    await act(() => vi.advanceTimersByTimeAsync(200));
    fireEvent.pointerUp(links()[0], { pointerId: 1 });
    expect(fireEvent.click(links()[0], { detail: 1 })).toBe(false);
    await settle();
    expect(turns()[2]).toBe(0);
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("jumps from item to item under reduced motion", async () => {
    setReducedMotion(true);
    renderDial();
    await settle();
    fireEvent.keyDown(links()[0], { key: "ArrowDown" });
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(turns()[1]).toBe(0);
    expect(pictures()).toEqual([0, 1, 0, 0, 0]);
  });

  it("fills the block with the dial when no item has a picture", () => {
    renderDial({ items: items.map((item) => ({ ...item, image: undefined })) });
    expect(document.querySelector("[data-picture]")).toBeNull();
    expect(links()).toHaveLength(5);
  });
});
