import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { usePressDrag, type PressDragOptions } from "./use-press-drag";

function setup(options: Partial<PressDragOptions> = {}) {
  const calls = { onDragStart: vi.fn(), onDrag: vi.fn(), onRelease: vi.fn(), onClick: vi.fn() };
  function Surface() {
    const { handlers, suppressClick } = usePressDrag({
      ...calls,
      ...options,
      onPress: (event) => {
        if (event.shiftKey) return false;
        if (event.altKey) suppressClick.current = true;
      },
    });
    return (
      <div data-testid="surface" {...handlers}>
        <button onClick={calls.onClick}>Item</button>
      </div>
    );
  }
  render(<Surface />);
  const surface = screen.getByTestId("surface");
  const at = (clientX: number, clientY: number, pointerId = 1) => ({
    clientX,
    clientY,
    pointerId,
    buttons: 1,
  });
  return {
    ...calls,
    surface,
    down: (init: object = {}) => fireEvent.pointerDown(surface, { ...at(100, 100), button: 0, ...init }),
    move: (x: number, y: number, init: object = {}) =>
      fireEvent.pointerMove(surface, { ...at(x, y), ...init }),
    up: (init: object = {}) => fireEvent.pointerUp(surface, { ...at(0, 0), buttons: 0, ...init }),
    click: () => fireEvent.click(screen.getByRole("button")),
  };
}

describe("usePressDrag", () => {
  it("leaves a press that hardly moves as a click", () => {
    const { down, move, up, click, onDragStart, onRelease, onClick } = setup();
    down();
    move(102, 102);
    up();
    click();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onRelease).toHaveBeenCalledExactlyOnceWith(expect.anything(), false);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("drags past the slop, and ignores only the click that ends the drag", () => {
    const { surface, down, move, up, click, onDragStart, onDrag, onRelease, onClick } = setup();
    down();
    move(104, 100);
    expect(onDragStart).toHaveBeenCalledOnce();
    expect(onDrag).not.toHaveBeenCalled();
    expect(surface).toHaveAttribute("data-dragging");
    move(110, 100);
    expect(onDrag).toHaveBeenCalledOnce();
    up();
    expect(surface).not.toHaveAttribute("data-dragging");
    expect(onRelease).toHaveBeenCalledExactlyOnceWith(expect.anything(), true);
    click();
    expect(onClick).not.toHaveBeenCalled();
    click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("starts only on travel up and down with the y axis", () => {
    const { down, move, onDragStart } = setup({ axis: "y" });
    down();
    move(140, 103);
    expect(onDragStart).not.toHaveBeenCalled();
    move(140, 104);
    expect(onDragStart).toHaveBeenCalledOnce();
  });

  it("forgets a press whose button was let go out of sight", () => {
    const { down, move, onDragStart } = setup();
    down();
    move(140, 100, { buttons: 0 });
    move(150, 100);
    expect(onDragStart).not.toHaveBeenCalled();
  });

  it("follows one pointer at a time", () => {
    const { down, move, up, onDragStart, onRelease } = setup();
    down();
    down({ pointerId: 2 });
    move(140, 100, { pointerId: 2 });
    up({ pointerId: 2 });
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onRelease).not.toHaveBeenCalled();
    move(140, 100);
    expect(onDragStart).toHaveBeenCalledOnce();
  });

  it("leaves other buttons and refused presses to the browser", () => {
    const { down, move, click, onDragStart, onClick } = setup();
    for (const init of [{ button: 2 }, { shiftKey: true }]) {
      down(init);
      move(140, 100);
    }
    click();
    expect(onDragStart).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("can ignore the click of a press that never became a drag", () => {
    const { down, up, click, onClick } = setup();
    down({ altKey: true });
    up();
    click();
    expect(onClick).not.toHaveBeenCalled();
  });
});
