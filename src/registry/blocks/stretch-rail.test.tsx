import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StretchRail } from "./stretch-rail";

const sections = [
  { id: "brief", label: "Brief" },
  { id: "sketches", label: "Sketches" },
  { id: "launch", label: "Launch" },
];
const HEIGHT = 300;

const heights = () => screen.getAllByRole("listitem").map((item) => parseFloat(item.style.height));

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(48);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(HEIGHT);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("StretchRail", () => {
  it("renders a named list of links", () => {
    render(<StretchRail sections={sections} ariaLabel="Case study" />);
    const links = within(screen.getByRole("navigation", { name: "Case study" })).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#brief", "#sketches", "#launch"]);
    expect(links[1]).toHaveAccessibleName("Sketches");
    expect(links[0]).toHaveAttribute("aria-current", "location");
  });

  it("renders nothing without sections", () => {
    const { container } = render(<StretchRail sections={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("stretches the current section, keeps the rest easy to hit and fills its height", () => {
    render(<StretchRail sections={sections} />);
    const [first, second, third] = heights();
    expect(first).toBeGreaterThan(second);
    expect(second).toBeGreaterThan(third);
    expect(third).toBeGreaterThanOrEqual(24);
    expect(first + second + third).toBeCloseTo(HEIGHT, 1);
  });

  it("gives squashed markers up to 44 pixels where the rail has room", () => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    render(<StretchRail sections={sections} />);
    expect(heights()[2]).toBeGreaterThanOrEqual(44);
  });

  it("draws the shape it is given", () => {
    const { rerender } = render(<StretchRail sections={sections} />);
    const path = () => screen.getAllByRole("link")[0].querySelector("path")?.getAttribute("d");
    const bead = path();
    rerender(<StretchRail sections={[{ ...sections[0], shape: "spool" }, ...sections.slice(1)]} />);
    expect(path()).toBeTruthy();
    expect(path()).not.toBe(bead);
  });

  it("shows a label while the keyboard or the pointer is on the rail", async () => {
    render(<StretchRail sections={sections} />);
    expect(screen.queryByText("Launch")).toBeNull();
    const link = screen.getByRole("link", { name: "Launch" });
    // jsdom does not count a scripted focus as one from the keyboard.
    vi.spyOn(link, "matches").mockReturnValue(true);
    act(() => link.focus());
    expect(screen.getByText("Launch")).toBeInTheDocument();
    act(() => link.blur());
    await vi.waitFor(() => expect(screen.queryByText("Launch")).toBeNull());
    fireEvent.pointerMove(screen.getByRole("list"), { pointerType: "mouse", clientY: 0 });
    expect(screen.getByText("Brief")).toBeInTheDocument();
  });
});
