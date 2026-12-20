import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThreadIndex, type ThreadIndexProps } from "./thread-index";

// Motion's frame loop captures requestAnimationFrame when it loads. Route it through a stand-in
// installed before imports that looks up setTimeout on each call, so fake timers drive it.
vi.hoisted(() => {
  globalThis.requestAnimationFrame = (callback) =>
    setTimeout(() => callback(performance.now()), 16) as unknown as number;
});

const projects = [
  { id: "hades", label: "Hades", href: "/work/hades" },
  { id: "raus", label: "Raus", href: "/work/raus" },
];
const topics = [
  { id: "type", label: "Type", href: "/topics/type" },
  { id: "web", label: "Web" },
];
const threads = [
  ["hades", "type"],
  ["hades", "web"],
  ["raus", "web"],
  ["raus", "missing"],
  ["hades", "type"],
] as const;

const renderIndex = (props: Partial<ThreadIndexProps> = {}) =>
  render(
    <ThreadIndex
      from={projects}
      to={topics}
      threads={threads}
      fromLabel="Projects"
      toLabel="Topics"
      ariaLabel="Work index"
      {...props}
    />,
  );
const strings = () => [...document.querySelectorAll("path")];
/** Where the middle of the first string is, from the second number of its first bend. */
const middle = () => Number(strings()[0].getAttribute("d")?.split("Q")[1].split(" ")[3]);
const move = (clientY: number) =>
  fireEvent.pointerMove(screen.getByRole("navigation"), {
    clientX: 200,
    clientY,
    pointerType: "mouse",
    isPrimary: true,
  });
const settle = () => act(() => vi.advanceTimersByTimeAsync(3000));

// Motion reads the motion preference once and then listens to that same query for changes.
const preference = Object.assign(new EventTarget(), { matches: false });
const setReducedMotion = (reduced: boolean) => {
  preference.matches = reduced;
  preference.dispatchEvent(new Event("change"));
};

describe("ThreadIndex", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "performance"],
    });
    vi.stubGlobal("matchMedia", () => preference);
    // Each list ends in a column of dots 40 pixels apart: the left ones at x 0, the right at x 400.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const end = (this as HTMLElement).dataset?.threadEnd;
      if (!end) return new DOMRect(0, 0, 400, 80);
      const [side, id] = end.split(":");
      const row = (side === "from" ? projects : topics).findIndex((item) => item.id === id);
      return new DOMRect(side === "from" ? 0 : 400, row * 40 + 20, 0, 0);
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

  it("renders two named lists, with links where there is an href", () => {
    renderIndex();
    const nav = screen.getByRole("navigation", { name: "Work index" });
    expect(within(nav).getByRole("list", { name: "Projects" })).toBeInTheDocument();
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/work/hades", "/work/raus", "/topics/type"]);
    expect(within(nav).getByText("Web").closest("a")).toBeNull();
  });

  it("renders nothing without items", () => {
    const { container } = renderIndex({ from: [], to: [] });
    expect(container).toBeEmptyDOMElement();
  });

  it("draws one string per pair, skipping repeats and unknown ids", () => {
    renderIndex();
    expect(strings()).toHaveLength(3);
    expect(strings()[0].getAttribute("d")).toMatch(/^M0\.00 20\.00Q.* 400\.00 20\.00$/);
  });

  it("tells screen readers what each label is tied to", () => {
    renderIndex({ describe: (labels) => `Linked: ${labels.join(" and ")}` });
    expect(screen.getByRole("link", { name: "Hades" })).toHaveAccessibleDescription("Linked: Type and Web");
    expect(screen.getByRole("link", { name: "Type" })).toHaveAccessibleDescription("Linked: Hades");
  });

  it("lights up the strings and labels tied to the label under the pointer", () => {
    renderIndex();
    fireEvent.pointerEnter(screen.getByRole("link", { name: "Raus" }));
    expect(strings().map((path) => path.getAttribute("class"))).toEqual([
      expect.stringContaining("opacity-10"),
      expect.stringContaining("opacity-10"),
      expect.stringContaining("opacity-100"),
    ]);
    expect(screen.getByRole("link", { name: "Hades" })).toHaveClass("opacity-30");
    expect(screen.getByText("Web").closest("[data-thread-label]")).toHaveClass("opacity-100");
    fireEvent.pointerLeave(screen.getByRole("link", { name: "Raus" }));
    expect(screen.getByRole("link", { name: "Hades" })).toHaveClass("opacity-100");
  });

  it("catches a string on the pointer that crosses it and lets it ring when pulled too far", async () => {
    renderIndex();
    move(10);
    move(16);
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(middle()).toBe(20);
    move(26);
    await act(() => vi.advanceTimersByTimeAsync(20));
    expect(middle()).toBe(26);
    move(80);
    await act(() => vi.advanceTimersByTimeAsync(40));
    expect(Math.abs(middle() - 20)).toBeGreaterThan(1);
    await settle();
    expect(middle()).toBeCloseTo(20, 0);
  });

  it("strums with the first finger only", async () => {
    renderIndex();
    const second = (clientY: number) =>
      fireEvent.pointerMove(screen.getByRole("navigation"), { clientX: 200, clientY, isPrimary: false });
    second(10);
    second(30);
    await act(() => vi.advanceTimersByTimeAsync(40));
    expect(middle()).toBe(20);
  });

  it("lets go of every string when the pointer leaves", async () => {
    renderIndex();
    move(10);
    move(30);
    fireEvent.pointerLeave(screen.getByRole("navigation"));
    await settle();
    expect(middle()).toBeCloseTo(20, 0);
  });

  it("keeps the strings still under reduced motion", async () => {
    setReducedMotion(true);
    renderIndex();
    await settle();
    move(10);
    move(30);
    fireEvent.pointerEnter(screen.getByRole("link", { name: "Hades" }));
    await act(() => vi.advanceTimersByTimeAsync(40));
    expect(middle()).toBe(20);
  });
});
