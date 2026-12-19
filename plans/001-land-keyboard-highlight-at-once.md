# 001: Land the menu highlight at once when the keyboard moves it

- **Status**: DONE
- **Commit**: 7e3e0d9
- **Severity**: HIGH
- **Category**: Purpose & frequency
- **Estimated scope**: 3 component files, about 20 lines each, plus 2 doc sentences and 1 e2e test

## Problem

Select, Dropdown Menu and Context Menu draw one highlight that glides between rows with Motion's
`layoutId`. The glide is right for a pointer. It also runs on every arrow key, and a layout animation
always starts from rest, so each key press restarts it. While an arrow key is held the highlight never
catches up, and the row Enter would pick is not the row that looks picked.

Measured in Chromium, 6 presses about 33ms apart (a normal key repeat):

| Component     | Farthest the highlight trailed | Caught up after the first press |
| ------------- | ------------------------------ | ------------------------------- |
| Select        | 168px, over 5 rows             | 478ms                           |
| Dropdown Menu | 117px, over 4 rows             | 440ms                           |
| Context Menu  | 169px, 6 rows                  | 565ms                           |

One single press takes about 250ms to land.

```tsx
// src/registry/components/select.tsx:401-424 (current)
{(highlighted || lastHighlight === itemId) && (
  <motion.span
    aria-hidden="true"
    data-slot="select-highlight"
    layoutId="select-highlight"
    // One highlight travels between items; crossfading the outgoing and incoming copies
    // would dim it on every hop.
    layoutCrossfade={false}
    initial={false}
    animate={{ opacity: highlighted ? 1 : 0 }}
    transition={
      seconds === 0
        ? { duration: 0 }
        : {
            // Time-defined on purpose: it only runs the layout animation between items,
            // which Motion always starts from rest.
            type: "spring",
            visualDuration: seconds,
            bounce: 0,
            opacity: { duration: 0.15, delay: highlighted ? 0 : 0.1 },
          }
    }
```

```tsx
// src/registry/components/dropdown-menu.tsx:96-105 (current)
transition={
  reducedMotion
    ? { duration: 0 }
    : {
        type: "spring",
        visualDuration: 0.3,
        bounce: 0,
        opacity: { duration: 0.15, delay: highlighted ? 0 : 0.1 },
      }
}
```

```tsx
// src/registry/components/context-menu.tsx:443-447 (current)
transition={
  reducedMotion
    ? { duration: 0 }
    : { ...travel, opacity: { duration: 0.15, delay: highlighted ? 0 : 0.1 } }
}
```

## Target

- A highlight moved by the keyboard (arrows, Home, End, type-ahead) uses `{ duration: 0 }`.
- A highlight moved by the pointer keeps exactly the glide it has today.
- The next pointer move after a key press glides again.

Each popup remembers which input came last in state, and hands it to its rows through a context.

## Repo conventions to follow

- Registry files are copied into other projects, so each one is self-contained. Add the context to each
  of the three files. Do not create a shared module.
- `LastHighlightContext` in the same three files (`select.tsx:54`, `dropdown-menu.tsx:34`,
  `context-menu.tsx:66`) is the pattern to copy: state in the popup, context, read in the row.
- Reduced motion already lands the highlight with `{ duration: 0 }`. Reuse that branch.
- Use state, not a ref. The lint rules forbid reading a ref while rendering.

## Steps

1. In `src/registry/components/select.tsx`, directly above `function useSelect(part: string) {`
   (line 58), add:

   ```tsx
   // Whether the keyboard moved the highlight last. Arrow keys repeat faster than a glide can finish, so a
   // keyboard move lands on its row at once, and only the pointer gets the glide.
   const KeyboardContext = createContext(false);
   ```

2. In `SelectContent`, below `const lastHighlight = useState<string | null>(null);` (line 299), add:

   ```tsx
   const [keyboard, setKeyboard] = useState(false);
   ```

3. On `<SelectPrimitive.Popup`, directly after `{...props}` (line 339), add:

   ```tsx
   onKeyDownCapture={() => setKeyboard(true)}
   onPointerMoveCapture={() => setKeyboard(false)}
   ```

4. In the same popup's `render`, wrap `<LayoutGroup id={id}> … </LayoutGroup>` (line 345) in
   `<KeyboardContext.Provider value={keyboard}> … </KeyboardContext.Provider>`. It stays inside
   `LastHighlightContext.Provider`.

5. In `ItemRow`, below the `useContext(LastHighlightContext)` line (384), add
   `const keyboard = useContext(KeyboardContext);`. In the highlight's `transition` (line 412) change
   `seconds === 0` to `seconds === 0 || keyboard`. Change nothing else in that object.

6. In `src/registry/components/dropdown-menu.tsx`, add the same context above
   `export type DropdownMenuContentProps` (line 38) and the same state below line 44. Wrap the
   `<LayoutGroup id={id}>` at line 50 in the provider. On `<BaseContent`, directly after `{...props}`, add
   handlers that keep the caller's own:

   ```tsx
   onKeyDownCapture={(event) => {
     props.onKeyDownCapture?.(event);
     setKeyboard(true);
   }}
   onPointerMoveCapture={(event) => {
     props.onPointerMoveCapture?.(event);
     setKeyboard(false);
   }}
   ```

   In `ItemElement`, read the context below line 73 and change the condition at line 97 from
   `reducedMotion` to `reducedMotion || keyboard`.

7. In `src/registry/components/context-menu.tsx`, add the context above `function Surface({` (line 290),
   the state below line 304, and the two handlers from step 6 on `<Primitive.Popup`, after
   `data-slot={slot}` (line 333). Wrap the `<LayoutGroup id={id}>` at line 345 in the provider. In `Row`,
   read the context below line 420 and change the highlight condition at line 444 from `reducedMotion` to
   `reducedMotion || keyboard`. Leave the other `reducedMotion` conditions in `Row` alone.

8. Update the docs:
   - `content/docs/components/select.mdx:69`: replace "One highlight travels between the hovered or
     keyboard-highlighted items" with "One highlight travels between the hovered items and lands at once
     when the keyboard moves it".
   - `content/docs/components/context-menu.mdx:103`: replace "One highlight travels between the hovered or
     focused rows." with "One highlight travels between the hovered rows and lands at once when the
     keyboard moves it."

9. Add an e2e test to `e2e/select.spec.ts`, using that file's `open(page)` helper. Open the list, wait
   for its opacity to reach 1, and press Home. Wait 500ms, press ArrowDown, wait two animation frames, and
   expect the last `[data-slot="select-highlight"]` to be within 1px of the `[data-highlighted]` option's
   top. Without this change it is still about 30px away at that point.

10. Run `pnpm registry:build`. It rewrites the tracked files in `public/r` and `public/docs`. Commit the
    ones that changed.

## Boundaries

- Do NOT touch `src/registry/blocks/command-palette.tsx`. Its keyboard glide is documented in its source
  and asserted by `e2e/command-palette.spec.ts:311` and `:374`.
- Do NOT touch `menu.tsx`, `tabs.tsx`, `radio-group.tsx`, `pagination.tsx` or `segmented-control.tsx`.
- Do NOT remove `layoutId`, `LastHighlightContext`, or the pointer glide, and do not change its timing.
- Do NOT add dependencies.
- If a step does not match the code you find, STOP and report instead of improvising.

## Verification

- **Mechanical**: `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and `pnpm test` pass. With a free
  port, `E2E_PORT=3105 pnpm test:e2e select dropdown-menu context-menu` passes. `e2e/context-menu.spec.ts`
  "reduced motion fades the menu" can miss its opening frames on a busy machine, so rerun it alone before
  treating a failure as real.
- **Feel check**, on `/components/select`, `/components/dropdown-menu` and `/components/context-menu`:
  - Hold ArrowDown. The highlight sits on the active row the whole way and stops dead when you let go.
  - Move the pointer down the rows. The highlight still glides.
  - Press an arrow, then move the pointer. The first pointer move glides from the keyboard's row.
  - Open a submenu with ArrowRight and arrow through it. Its highlight lands at once too.
  - With `prefers-reduced-motion` on, nothing differs from before.
- **Done when**: holding an arrow key never leaves the highlight behind for more than a frame, and the
  pointer glide looks the same as before.
