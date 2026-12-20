# 005: Replace the ease-in exits

- **Status**: DONE
- **Commit**: 7e3e0d9
- **Severity**: MEDIUM
- **Category**: Easing & duration
- **Estimated scope**: 8 files, 9 one-line edits

## Problem

Nine exits use an ease-in curve. It starts slow, so for the first part of the exit nothing seems to
happen, right when the user has pressed Escape or clicked away and is watching for an answer. Tooltip and
Dropdown Menu already leave on a spring or an ease-out, so these nine also feel slower than their
siblings.

| Location                                       | Current                                                              |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| `src/registry/components/dialog.tsx:160`       | `{ duration: time * 0.6, ease: [0.4, 0, 1, 1] }`                     |
| `src/registry/components/alert-dialog.tsx:122` | `{ duration: seconds * 0.6, ease: [0.4, 0, 1, 1] }`                  |
| `src/registry/components/popover.tsx:296`      | `{ duration: seconds * 0.5, ease: [0.4, 0, 1, 1] }`                  |
| `src/registry/components/hover-card.tsx:202`   | `{ duration: Math.min(0.15, seconds * 0.45), ease: [0.4, 0, 1, 1] }` |
| `src/registry/components/breadcrumb.tsx:247`   | `{ duration: seconds * 0.6, ease: "easeIn" }`                        |
| `src/registry/components/popover.tsx:226`      | `{ duration: seconds * 0.35, ease: [0.4, 0, 1, 1] }` (opacity only)  |
| `src/registry/components/select.tsx:313`       | `opacity: { duration: seconds * 0.6, ease: [0.4, 0, 1, 1] }`         |
| `src/registry/components/context-menu.tsx:318` | `opacity: { duration: seconds * 0.6, ease: [0.4, 0, 1, 1] }`         |
| `src/registry/blocks/ascii-morph.tsx:324`      | `ease: "easeIn"` (opacity only)                                      |

## Target

Durations stay the same. Two replacements:

- **Exits that move or scale** (the first five rows) use `[0.23, 1, 0.32, 1]`, a strong ease-out.
- **Exits that only fade** (the last four) use `"linear"`. In Select and Context Menu the scale already
  leaves on its own spring, and a strong ease-out on the fade drops opacity by 0.4 in a single frame when
  the menu is closed while still opening. That fails `e2e/context-menu.spec.ts:100`, which allows 0.2.

## Repo conventions to follow

- Short fades are linear elsewhere: `FADE` in `src/registry/components/lightbox.tsx:30` and
  `src/registry/blocks/task-steps.tsx:262`.
- Curves are written inline as arrays in the registry files. Do not add a shared constant or a CSS token.

## Steps

1. In `dialog.tsx:160`, `alert-dialog.tsx:122`, `popover.tsx:296` and `hover-card.tsx:202`, change
   `[0.4, 0, 1, 1]` to `[0.23, 1, 0.32, 1]`.
2. In `breadcrumb.tsx:247`, change `"easeIn"` to `[0.23, 1, 0.32, 1]`.
3. In `popover.tsx:226`, `select.tsx:313` and `context-menu.tsx:318`, change `[0.4, 0, 1, 1]` to
   `"linear"`.
4. In `src/registry/blocks/ascii-morph.tsx:324`, change `"easeIn"` to `"linear"`.
5. Check that `grep -rnE "0\.4, 0, 1, 1|easeIn\"" src/registry --include=*.tsx` only finds `loader.tsx`.
6. Run `pnpm registry:build` and commit the changed files in `public/r` and `public/docs`.

## Boundaries

- Do NOT touch `src/registry/components/loader.tsx`. Its `"easeIn"` values are halves of a bounce in a
  loop, not exits.
- Do NOT change any duration, scale, or entrance.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and
  `E2E_PORT=3105 pnpm test:e2e dialog popover hover-card breadcrumb select context-menu ascii-morph` pass.
  Also run
  `E2E_PORT=3105 pnpm test:e2e context-menu -g "closing mid-open and right-clicking" --repeat-each=20`.
  All 20 must pass.
- **Feel check**, on each component's page:
  - Close it with Escape. It starts to leave at once, with no pause.
  - On a phone width, close the Dialog. The sheet drops away quickly and settles off the edge.
  - Close it halfway through opening, and reopen halfway through closing. Nothing jumps.
  - At 10% playback in DevTools, the scaled exits cover most of their distance in the first third.
  - With `prefers-reduced-motion` on, Dialog and Context Menu still fade, with no movement.
- **Done when**: no exit in the registry starts slower than it ends.
