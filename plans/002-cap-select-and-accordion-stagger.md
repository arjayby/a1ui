# 002: Cap the stagger in Select and Accordion

- **Status**: DONE
- **Commit**: 7e3e0d9
- **Severity**: HIGH for Select, LOW for Accordion
- **Category**: Easing & duration
- **Estimated scope**: 2 files, a few lines each, plus 1 test

## Problem

Select fades its items in one after another, 20ms apart, with no limit on the total. Items start at
opacity 0 and the list opens scrolled to the selected one, so the visible rows wait for every row above
them. Measured with 60 options and the 51st selected, the visible rows (35 to 59) became readable between
875ms and 1,350ms after the click. Until then the list is an empty box.

```tsx
// src/registry/components/select.tsx:316-325 (current)
open: {
  opacity: 1,
  scale: 1,
  transition: {
    scale: seconds === 0 ? { duration: 0 } : criticalSpring(seconds),
    opacity: { duration: seconds * 0.5 },
    staggerChildren: Math.min(0.02, seconds / 15),
    delayChildren: seconds * 0.1,
  },
},
```

Accordion has the same shape with a 50ms step over the panel's direct children. With 10 paragraphs the
last one starts 495ms after the click, long after the 300ms panel has opened.

```tsx
// src/registry/components/accordion.tsx:215-226 (current)
const items = element.children.length > 0 ? Array.from(element.children) : [element];
const controls = animate(
  items,
  { opacity: [0, 1], y: [6, 0] },
  {
    duration: seconds * 0.9,
    ease: [0.22, 1, 0.36, 1],
    delay: stagger(0.05, { startDelay: seconds * 0.15 }),
  },
);
```

## Target

The whole cascade fits in 100ms for Select and 150ms for Accordion, however many children there are.
Select lists of up to 6 items and panels of up to 3 children look the same as today.

```tsx
// src/registry/components/select.tsx (target): replaces staggerChildren and delayChildren
// Items follow one another by 20ms, but the whole cascade fits in 100ms however long the list is.
// Without the cap, a list opened on its 50th item stays blank for a second.
delayChildren: (index: number, total: number) =>
  seconds * 0.1 + index * Math.min(0.02, seconds / 15, 0.1 / Math.max(1, total - 1)),
```

```tsx
// src/registry/components/accordion.tsx (target)
// The whole cascade fits in 150ms however many children there are.
delay: stagger(Math.min(0.05, 0.15 / items.length), { startDelay: seconds * 0.15 }),
```

With the Select change the same 60-option list is readable in 230 to 290ms.

## Repo conventions to follow

- `delayChildren` takes a function of `(index, total)` in the installed `motion` 14.6. It typechecks.
- Both files explain timing choices in a short comment above the line. Keep the comments above.

## Steps

1. In `src/registry/components/select.tsx`, delete the `staggerChildren` and `delayChildren` lines (322
   and 323) and put the target block in their place.
2. In `src/registry/components/accordion.tsx:224`, replace the `delay` line with the target block.
3. Add a test to `src/registry/components/select.test.tsx`. Mount a `Select` with 60 items,
   `defaultValue` set to the 51st, and `defaultOpen`. Wait for the list, then use `waitFor` with
   `{ timeout: 700 }` to expect the 51st option's inline opacity to be 1. If jsdom does not run the
   animation, put the same check in `e2e/select.spec.ts` on a page that has such a list, and do not add a
   page to the site only for the test: leave the test out and say so.
4. Run `pnpm registry:build` and commit the changed files in `public/r` and `public/docs`.

## Boundaries

- Do NOT change `src/registry/components/hover-card.tsx`. Its `stagger` is a public prop, so a cap would
  override what the caller asked for.
- Do NOT change durations, easings, or the item variants.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and
  `E2E_PORT=3105 pnpm test:e2e select accordion` pass.
- **Feel check**:
  - On `/components/select`, open the list. The items still arrive in order, as one quick wave.
  - Temporarily give the demo 60 options with the 51st selected. The list is full by the time it has
    finished scaling. Revert the demo.
  - On `/components/accordion`, open a panel. The content still lifts in turn.
  - At 10% playback in DevTools, the last visible select item starts within 130ms (1.3s at 10%).
  - With `prefers-reduced-motion` on, both still open at once.
- **Done when**: no list length or panel length delays the last item by more than the cap.
