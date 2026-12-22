import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogProps,
} from "./dialog";

function Example(props: DialogProps) {
  return (
    <Dialog duration={0} {...props}>
      <DialogTrigger>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Update how others see you.</DialogDescription>
        </DialogHeader>
        <input aria-label="Name" defaultValue="Ada" />
        <DialogFooter>
          <DialogClose>Cancel</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => Object.assign(new EventTarget(), { matches: false }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
  });

  it("opens from its trigger with a labelled popup and closes from the corner button", async () => {
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit profile" });
    expect(dialog).toHaveAccessibleDescription("Update how others see you.");
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(document.querySelector('[data-slot="dialog-backdrop"]')).not.toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: "trigger-press" }));

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector('[data-slot="dialog-backdrop"]')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: "close-press" }));
  });

  it("closes with Escape and from a DialogClose in the footer", async () => {
    render(<Example defaultOpen />);
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("waits for the caller to update controlled state", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example open={false} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit profile" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true, expect.anything());
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(<Example open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps the popup through its exit animation, then unmounts it", async () => {
    // Nothing asks Base UI to hold the popup when the caller closes it, so Base UI waits for the
    // popup's running animations. jsdom reports none, so this stands in for the exit a browser runs.
    const finished = new Promise((resolve) => setTimeout(resolve, 200));
    Object.assign(HTMLElement.prototype, { getAnimations: () => [{ finished, playState: "running" }] });
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button onClick={() => setOpen(false)}>Dismiss</button>
          <Dialog open={open} onOpenChange={setOpen} duration={0.2}>
            <DialogContent showCloseButton={false}>
              <DialogTitle>Saved</DialogTitle>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    render(<Controlled />);
    expect(await screen.findByRole("dialog", { name: "Saved" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss", hidden: true }));
    const closing = document.querySelector('[data-slot="dialog-content"]');
    expect(closing).toHaveAttribute("data-state", "closed");
    expect(closing).toHaveAttribute("inert");
    await waitFor(() => expect(document.querySelector('[data-slot="dialog-content"]')).toBeNull());
    expect(document.querySelectorAll('[data-slot="dialog-viewport"]')).toHaveLength(0);
  });

  it("reopens the same popup while its exit is still playing", async () => {
    // Without this Base UI skips the frame it waits in a browser, and unmounts as the reopen commits.
    Object.assign(HTMLElement.prototype, { getAnimations: () => [] });
    render(<Example defaultOpen duration={0.2} />);
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(dialog).toHaveAttribute("data-state", "closed");
    expect(dialog).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit profile", hidden: true }));
    expect(dialog).toHaveAttribute("data-state", "open");
    // Longer than the interrupted exit would have taken.
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.getByRole("dialog")).toBe(dialog);

    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it("stays open when the caller cancels the change", async () => {
    render(<Example defaultOpen onOpenChange={(_open, eventDetails) => eventDetails.cancel()} />);
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(dialog).toHaveAttribute("data-state", "open");
  });

  it("gives DialogHeader's ref to the caller and keeps the corner button last in the tab order", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Dialog defaultOpen duration={0}>
        <DialogContent>
          <DialogHeader ref={ref}>
            <DialogTitle>Saved</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <DialogClose>Done</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const dialog = await screen.findByRole("dialog", { name: "Saved" });
    expect(ref.current).toHaveAttribute("data-slot", "dialog-header");
    const buttons = [...dialog.querySelectorAll("button")].map(
      (button) => button.getAttribute("aria-label") ?? button.textContent,
    );
    expect(buttons).toEqual(["Done", "Close"]);
  });

  it("requires the Dialog root", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<DialogTrigger>Orphan</DialogTrigger>)).toThrow(
      "DialogTrigger must be used within Dialog.",
    );
  });
});
