import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PageSlivers, type PageSliversProps } from "./page-slivers";

// Motion's frame loop captures requestAnimationFrame when it loads. Route it through a stand-in
// installed before imports that looks up setTimeout on each call, so fake timers drive it.
vi.hoisted(() => {
  globalThis.requestAnimationFrame = (callback) =>
    setTimeout(() => callback(performance.now()), 16) as unknown as number;
});

const items = [
  { id: "hades", title: "Hades", href: "/work/hades", page: <p>Hades page</p> },
  { id: "raus", title: "Raus", href: "/work/raus" },
  { id: "hiro", title: "Hiro", href: "/work/hiro", target: "_blank", rel: "noreferrer" },
  { id: "dance", title: "Dance", href: "/work/dance" },
];
const WIDTH = 400;

const renderSlivers = (props: Partial<PageSliversProps> = {}) =>
  render(<PageSlivers items={items} ariaLabel="Selected work" {...props} />);
const list = () => screen.getByRole("list");
const widths = () =>
  within(list())
    .getAllByRole("listitem")
    .map((item) => parseFloat(item.style.width));
/** A click with a press behind it. Without `detail` it would count as one from the keyboard. */
const press = (element: Element) => fireEvent.click(element, { detail: 1 });
const settle = () => act(() => vi.advanceTimersByTimeAsync(1500));
/** Moves a pointer over the row, at a fraction of its width. */
const point = (at: number) => fireEvent.pointerMove(list(), { clientX: at * WIDTH, pointerType: "mouse" });

// Motion reads the motion preference once and then listens to that same query for changes,
// so every test shares one.
const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

describe("PageSlivers", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, WIDTH, 300));
  });

  afterEach(() => {
    cleanup();
    setReducedMotion(false);
    act(() => void vi.advanceTimersByTime(100));
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders every page as a link named by its title", () => {
    renderSlivers();
    const links = within(screen.getByRole("navigation", { name: "Selected work" })).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(items.map(({ href }) => href));
    expect(links[0]).toHaveAccessibleName("Hades");
    expect(links[2]).toHaveAttribute("target", "_blank");
    expect(links[2]).toHaveAttribute("rel", "noreferrer");
  });

  it("renders nothing without pages", () => {
    const { container } = renderSlivers({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("starts with equal slivers and widens the one under the pointer", async () => {
    renderSlivers();
    // Every sliver but the last overlaps the next one by a pixel.
    expect(widths()).toEqual([101, 101, 101, 100]);

    point(0.4);
    await settle();
    const [, second, third, fourth] = widths();
    expect(second).toBeGreaterThan(180);
    expect(second).toBeGreaterThan(third);
    expect(third).toBeGreaterThan(fourth);

    fireEvent.pointerLeave(list());
    await settle();
    expect(widths()).toEqual([101, 101, 101, 100]);
  });

  it("keeps the same sliver under the pointer while the row widens", async () => {
    renderSlivers();
    const under = (x: number) =>
      within(list())
        .getAllByRole("listitem")
        .findIndex((item) => {
          const left = parseFloat(item.style.transform.slice("translateX(".length));
          return x >= left && x < left + parseFloat(item.style.width) - 1;
        });
    for (const at of [0.03, 0.27, 0.48, 0.52, 0.97]) {
      const before = Math.floor(at * items.length);
      point(at);
      await settle();
      expect(under(at * WIDTH)).toBe(before);
    }
  });

  it("keeps the slivers equal when the lens is off", async () => {
    renderSlivers({ lens: 1 });
    point(0.4);
    await settle();
    expect(widths()).toEqual([101, 101, 101, 100]);
  });

  it("opens the chosen sliver to the full frame, then navigates once", async () => {
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    press(screen.getByRole("link", { name: "Raus" }));
    expect(onNavigate).not.toHaveBeenCalled();
    await settle();
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(items[1]);
    expect(widths()[1]).toBeCloseTo(WIDTH + 1, 0);
  });

  it("takes the choice back on Escape", async () => {
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    const link = screen.getByRole("link", { name: "Raus" });
    press(link);
    await act(() => vi.advanceTimersByTimeAsync(80));
    expect(widths()[1]).toBeGreaterThan(101);
    fireEvent.keyDown(link, { key: "Escape" });
    await settle();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(widths()[1]).toBeCloseTo(101, 0);
  });

  it("goes to the last sliver chosen when the choice changes halfway", async () => {
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    press(screen.getByRole("link", { name: "Raus" }));
    await act(() => vi.advanceTimersByTimeAsync(80));
    const halfway = widths();
    press(screen.getByRole("link", { name: "Dance" }));
    // It carries on from where the slivers are.
    expect(widths()).toEqual(halfway);
    await settle();
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(items[3]);
    expect(widths()[3]).toBeCloseTo(WIDTH, 0);
  });

  it("puts the lens on the focused sliver and opens it without animating for the keyboard", async () => {
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    const link = screen.getByRole("link", { name: "Raus" });
    // jsdom does not count a scripted focus as one from the keyboard.
    vi.spyOn(link, "matches").mockReturnValue(true);
    act(() => link.focus());
    await act(() => vi.advanceTimersByTimeAsync(20));
    const landed = widths();
    expect(landed[1]).toBeGreaterThan(180);
    await settle();
    expect(widths()).toEqual(landed);
    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(items[1]);
    act(() => link.blur());
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(widths()).toEqual([101, 101, 101, 100]);
  });

  it("leaves modified clicks and links with a target to the browser", async () => {
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    // fireEvent returns false once something has prevented the default.
    const stop = (event: Event) => {
      expect(event.defaultPrevented).toBe(false);
      event.preventDefault();
    };
    document.addEventListener("click", stop);
    fireEvent.click(screen.getByRole("link", { name: "Raus" }), { metaKey: true });
    fireEvent.click(screen.getByRole("link", { name: "Hiro" }));
    document.removeEventListener("click", stop);
    await settle();
    expect(onNavigate).not.toHaveBeenCalled();
    expect.assertions(3);
  });

  it("holds still and navigates at once under reduced motion", async () => {
    setReducedMotion(true);
    const onNavigate = vi.fn();
    renderSlivers({ onNavigate });
    await settle();
    point(0.4);
    await settle();
    expect(widths()).toEqual([101, 101, 101, 100]);
    fireEvent.click(screen.getByRole("link", { name: "Dance" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith(items[3]);
  });
});
