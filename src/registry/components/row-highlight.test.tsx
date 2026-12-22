import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RowHighlight, RowHighlightProvider, useRowHighlights } from "./row-highlight";

function Popup({ current, onKey }: { current?: string; onKey?: () => void }) {
  const highlights = useRowHighlights();
  return (
    <RowHighlightProvider highlights={highlights}>
      <div
        data-testid="popup"
        data-keyboard={highlights.keyboard}
        onKeyDownCapture={highlights.movedBy("keyboard", onKey)}
        onPointerMoveCapture={highlights.movedBy("pointer")}
      >
        {["one", "two"].map((row) => (
          <div key={row} data-testid={row}>
            <RowHighlight name="test-highlight" highlighted={row === current} seconds={0.05} />
          </div>
        ))}
      </div>
    </RowHighlightProvider>
  );
}

const highlightIn = (row: string) => screen.getByTestId(row).querySelector('[data-slot="test-highlight"]');

describe("RowHighlight", () => {
  afterEach(cleanup);

  it("keeps the last row's highlight, faded out, until another row takes it", async () => {
    const { rerender } = render(<Popup />);
    expect(highlightIn("one")).toBeNull();

    rerender(<Popup current="one" />);
    expect(highlightIn("one")).toHaveStyle({ opacity: "1" });

    // The pointer is over a label or separator, so no row is highlighted.
    rerender(<Popup />);
    await waitFor(() => expect(highlightIn("one")).toHaveStyle({ opacity: "0" }));

    rerender(<Popup current="two" />);
    expect(highlightIn("two")).not.toBeNull();
    expect(highlightIn("one")).toBeNull();
  });

  it("notes what moved the highlight and still calls the popup's own handler", () => {
    const onKey = vi.fn();
    render(<Popup onKey={onKey} />);
    const popup = screen.getByTestId("popup");
    fireEvent.keyDown(popup, { key: "ArrowDown" });
    expect(onKey).toHaveBeenCalledTimes(1);
    expect(popup).toHaveAttribute("data-keyboard", "true");
    fireEvent.pointerMove(popup);
    expect(popup).toHaveAttribute("data-keyboard", "false");
  });
});
