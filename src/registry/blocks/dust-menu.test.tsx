import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DustMenu, type DustMenuProps } from "./dust-menu";

// Motion's frame loop captures requestAnimationFrame when it loads. Route it through a stand-in
// installed before imports that looks up setTimeout on each call, so fake timers drive it.
vi.hoisted(() => {
  globalThis.requestAnimationFrame = (callback) =>
    setTimeout(() => callback(performance.now()), 16) as unknown as number;
});

const items = [
  { id: "work", label: "Work", href: "/work" },
  { id: "studio", label: "Studio", href: "/studio" },
  { id: "press", label: "Press", href: "https://example.com", target: "_blank", rel: "noreferrer" },
  { id: "contact", label: "Contact", href: "/contact" },
];
const ROW = 50;

const renderMenu = (props: Partial<DustMenuProps> = {}) =>
  render(<DustMenu items={items} ariaLabel="Main menu" style={{ fontSize: 40 }} {...props} />);
const link = (name: string) => screen.getByRole("link", { name });
/** How dusty every word is: 0 is clear and 20 is loose. */
const dust = () =>
  screen.getAllByRole("link").map((element) => {
    const { filter } = element.querySelector<HTMLElement>("[data-dust-word]")!.style;
    return filter === "none" ? 0 : Number(/-(\d+)"?\)$/.exec(filter)?.[1]);
  });
const point = (clientY: number) =>
  fireEvent.pointerMove(screen.getByRole("list"), { clientX: 20, clientY, pointerType: "mouse" });
const settle = () => act(() => vi.advanceTimersByTimeAsync(2000));
const oneFrame = () => act(() => vi.advanceTimersByTimeAsync(20));

// Motion reads the motion preference once and then listens to that same query for changes,
// so every test shares one.
const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

describe("DustMenu", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    // Rows of 100 by 50 pixels, one under the other.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(ROW);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return [...document.querySelectorAll("a")].indexOf(this as HTMLAnchorElement) * ROW;
    });
  });

  afterEach(() => {
    cleanup();
    setReducedMotion(false);
    act(() => void vi.advanceTimersByTime(100));
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders a named list of links", () => {
    renderMenu();
    const links = within(screen.getByRole("navigation", { name: "Main menu" })).getAllByRole("link");
    expect(links.map((element) => element.getAttribute("href"))).toEqual(items.map(({ href }) => href));
    expect(link("Press")).toHaveAttribute("target", "_blank");
    expect(link("Press")).toHaveAttribute("rel", "noreferrer");
  });

  it("renders nothing without items", () => {
    const { container } = renderMenu({ items: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("points every word at a filter that exists", () => {
    const { container } = renderMenu();
    for (const word of container.querySelectorAll<HTMLElement>("[data-dust-word]")) {
      const id = /#([^"]+)/.exec(word.style.filter)?.[1];
      expect(container.querySelector(`filter[id="${id}"]`)).not.toBeNull();
    }
  });

  it("clears the word under the pointer, and the others by distance", async () => {
    renderMenu();
    expect(dust()).toEqual([20, 20, 20, 20]);
    point(ROW * 0.5);
    await settle();
    const [first, second, third, last] = dust();
    expect(first).toBe(0);
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
    expect(last).toBe(20);
    fireEvent.pointerLeave(screen.getByRole("list"));
    await settle();
    expect(dust()).toEqual([20, 20, 20, 20]);
  });

  it("keeps the current page clear", () => {
    renderMenu({ items: items.map((item) => ({ ...item, current: item.id === "studio" })) });
    expect(dust()).toEqual([20, 0, 20, 20]);
    expect(link("Studio")).toHaveAttribute("aria-current", "page");
  });

  it("has no dust when grain is 0", () => {
    renderMenu({ grain: 0 });
    expect(dust()).toEqual([0, 0, 0, 0]);
  });

  it("clears the focused word at once for the keyboard", async () => {
    renderMenu();
    // jsdom does not count a scripted focus as one from the keyboard.
    const studio = link("Studio");
    const matches = vi.spyOn(studio, "matches").mockReturnValue(true);
    act(() => studio.focus());
    matches.mockRestore();
    await oneFrame();
    const landed = dust();
    expect(landed[1]).toBe(0);
    await settle();
    expect(dust()).toEqual(landed);
    act(() => studio.blur());
    await oneFrame();
    expect(dust()).toEqual([20, 20, 20, 20]);
  });

  it("switches without steps in between under reduced motion", async () => {
    setReducedMotion(true);
    renderMenu();
    await settle();
    point(ROW * 2.5);
    await oneFrame();
    const landed = dust();
    expect(landed[2]).toBe(0);
    await settle();
    expect(dust()).toEqual(landed);
  });
});
