import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LetterWheel } from "./letter-wheel";

const items = [
  { id: "a", label: "A" },
  { id: "b", label: "B", name: "Letter B" },
  { id: "c", label: "C" },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("LetterWheel", () => {
  it("renders a named list of links with one tab stop", () => {
    render(<LetterWheel items={items} ariaLabel="Artists A to Z" />);
    const links = within(screen.getByRole("navigation", { name: "Artists A to Z" })).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#a", "#b", "#c"]);
    expect(links[1]).toHaveAccessibleName("Letter B");
    expect(links[0]).toHaveAttribute("aria-current", "location");
    expect(links.map((link) => link.tabIndex)).toEqual([0, -1, -1]);
  });

  it("renders nothing without letters", () => {
    const { container } = render(<LetterWheel items={[]}>Middle</LetterWheel>);
    expect(container).toBeEmptyDOMElement();
  });

  it("gives the middle the current letter", () => {
    render(<LetterWheel items={items}>{({ id }) => <span>Now {id}</span>}</LetterWheel>);
    expect(screen.getByText("Now a")).toBeInTheDocument();
  });

  it("moves from the focused letter with the arrow keys, Home and End, and by typing", () => {
    render(<LetterWheel items={items} />);
    const [a, b, c] = screen.getAllByRole("link");
    const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
    a.focus();
    // Two presses in a row move two letters, though the list has not scrolled yet.
    press("ArrowRight");
    press("ArrowDown");
    expect(c).toHaveFocus();
    press("ArrowRight");
    expect(c).toHaveFocus();
    press("ArrowLeft");
    expect(b).toHaveFocus();
    press("Home");
    expect(a).toHaveFocus();
    press("End");
    expect(c).toHaveFocus();
    press("b");
    expect(b).toHaveFocus();
    press("x");
    expect(b).toHaveFocus();
  });

  it("leaves a letter with no section to the browser", () => {
    render(<LetterWheel items={items} />);
    expect(fireEvent.click(screen.getByRole("link", { name: "C" }))).toBe(true);
  });
});
