# 006: Remove the password meter's growth and the sidebar caret's turn

- **Status**: DONE
- **Commit**: 7e3e0d9
- **Severity**: LOW
- **Category**: Purpose & frequency, Cohesion
- **Estimated scope**: 2 files, 1 line each

## Problem

Two small transitions do no work.

1. The password meter animates `height` from 4px to 6px on every segment when it is hovered or open. That
   is a layout property, it has no reduced-motion handling, and the same hover already darkens the
   segments and the icon.

   ```tsx
   // src/registry/components/password-input.tsx:218 (current)
   className =
     "bg-muted group-hover:bg-foreground/15 group-data-popup-open:bg-foreground/15 h-1 flex-1 overflow-hidden rounded-full transition-[height,background-color] group-hover:h-1.5 group-data-popup-open:h-1.5";
   ```

2. The docs sidebar's category caret turns over 150ms. `DESIGN.md` limits site chrome to 120ms colour
   changes, and the list it opens appears at once, so the caret finishes after the thing it describes. It
   also ignores `prefers-reduced-motion`.

   ```tsx
   // src/components/app-sidebar.tsx:181 (current)
   <CaretRightIcon aria-hidden="true" className="transition-transform" />
   ```

## Target

```tsx
// src/registry/components/password-input.tsx:218 (target)
className =
  "bg-muted group-hover:bg-foreground/15 group-data-popup-open:bg-foreground/15 h-1 flex-1 overflow-hidden rounded-full transition-colors";
```

```tsx
// src/components/app-sidebar.tsx:181 (target)
<CaretRightIcon aria-hidden="true" />
```

The caret still points down when the category is open. The rule that turns it,
`[&[data-panel-open]>svg]:rotate-90`, is on the button and stays.

## Repo conventions to follow

- `DESIGN.md`, Motion: "Site chrome is limited to 120ms colour changes on hover and toggle".
- The strength label and icon beside the meter already use `transition-colors` alone.

## Steps

1. Replace the `className` at `src/registry/components/password-input.tsx:218` with the target.
2. Replace line 181 of `src/components/app-sidebar.tsx` with the target.
3. Run `pnpm registry:build` and commit the changed files in `public/r` and `public/docs`.

## Boundaries

- Do NOT change the spring that fills the segments (`scaleX`, `password-input.tsx:220-233`).
- Do NOT change the meter's popover.
- Do NOT touch `src/components/ui/sidebar.tsx`.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and
  `E2E_PORT=3105 pnpm test:e2e password-input` pass.
- **Feel check**:
  - On `/components/password-input`, hover the meter. It darkens, keeps its height, and the popover opens.
  - Type a password. The segments still fill from left to right.
  - In the docs sidebar, open and close a category. The caret and the list change together.
- **Done when**: neither element animates anything but colour or the segment fill.
