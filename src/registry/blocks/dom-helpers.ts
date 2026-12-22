/** What scrolls an element: the closest ancestor that does, or the window. */
export function getScrollContainer(element: HTMLElement): HTMLElement | Window {
  const { body, documentElement: root } = document;
  for (let parent = element.parentElement; parent && parent !== root; parent = parent.parentElement) {
    // Unless the html element has overflow of its own, the browser gives the body's to the window.
    // The body still says "auto" then, but it never scrolls.
    if (parent === body && window.getComputedStyle(root).overflowY === "visible") break;
    const canScroll = /auto|scroll|overlay/.test(window.getComputedStyle(parent).overflowY);
    if (canScroll && parent.scrollHeight > parent.clientHeight) return parent;
  }
  return window;
}

/** Whether focus arrived from the keyboard. Browsers without the selector count every focus. */
export function isFocusVisible(element: Element) {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** Whether a press or a click is ours to handle. Other buttons and modifier keys belong to the browser. */
export const isPlainPress = (event: {
  button: number;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
}) => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
