# 003: Show a tooltip at once on keyboard focus and after its neighbour

- **Status**: TODO
- **Commit**: 7e3e0d9
- **Severity**: MEDIUM
- **Category**: Purpose & frequency
- **Estimated scope**: 1 line in 1 file, plus 1 test

## Problem

Base UI marks the cases where a tooltip should not animate: `state.instant` is `"focus"` when the keyboard
opened it, `"delay"` when a neighbour was open a moment ago, and `"dismiss"` when Escape closed it. The
Tooltip only honours `"dismiss"`, so the other two still play the 0.3s spring. Tabbing along a toolbar
replays it at every stop. With `glide={false}`, sweeping across a toolbar replays it on every button even
though the provider has already dropped the hover delay.

Measured at the defaults: 274ms to settle on keyboard focus, with the popup's `data-instant="focus"`
already set. The positioner's own CSS transitions do obey `data-instant`, so half the component is
instant and half is not.

```tsx
// src/registry/components/tooltip.tsx:339-341 (current)
render={(props, state) => {
  const hidden = { opacity: 0, scale: 0.88, ...nudge(state.side) };
  const instant = seconds === 0 || state.instant === "dismiss";
```

## Target

```tsx
// src/registry/components/tooltip.tsx:341 (target)
// Base UI marks the moments a repeat animation would only get in the way: keyboard focus, a
// neighbour that was open a moment ago, and Escape.
const instant = seconds === 0 || state.instant !== undefined;
```

The first tooltip a pointer opens still springs out. With `glide` on, moving between triggers still
glides. Measured after the change: keyboard focus and neighbours settle in 3ms, the first hover still
takes about 250ms.

## Repo conventions to follow

- The same file already turns off CSS transitions with `data-instant:transition-none` (lines 332, 338,
  361). This makes the Motion half match.

## Steps

1. Replace line 341 of `src/registry/components/tooltip.tsx` with the target block.
2. Add an e2e test to `e2e/tooltip.spec.ts`: after `openDemo(page)`, focus the first toolbar button with
   the keyboard (`Tab`), wait two animation frames after `[data-slot="tooltip-content"]` appears, and
   expect its computed opacity to be `1`.
3. In `content/docs/components/tooltip.mdx`, add a sentence where the opening motion is described: "It
   appears at once on keyboard focus, and when the pointer comes from another tooltip that was just open."
4. Run `pnpm registry:build` and commit the changed files in `public/r` and `public/docs`.

## Boundaries

- Do NOT change `delay`, `closeDelay`, `timeout` or `duration` defaults.
- Do NOT change the glide between triggers or the viewport's text transition.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and
  `E2E_PORT=3105 pnpm test:e2e tooltip` pass.
- **Feel check**, on `/components/tooltip`:
  - Rest the pointer on a button. The tooltip springs out of it, as before.
  - In glide mode, move along the toolbar. One tooltip glides, as before.
  - Switch the Mode control to "separate" and sweep across. After the first, each tooltip is simply there.
  - Tab along the toolbar. Each tooltip is there the moment focus lands.
  - With `prefers-reduced-motion` on, nothing differs from before.
- **Done when**: only the first pointer hover plays the opening spring.
