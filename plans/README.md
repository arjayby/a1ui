# Motion audit and plans

Audited at 7e3e0d9 with the `improve-animations` skill: 38 components, 14 blocks, the landing page and the
docs site. The motion is in good shape. Springs keep their velocity, canvas loops stop when hidden or at
rest, and reduced motion is handled almost everywhere. What follows is what is left.

## Plans

| #                                              | Title                                                            | Severity | Status |
| ---------------------------------------------- | ---------------------------------------------------------------- | -------- | ------ |
| [001](001-land-keyboard-highlight-at-once.md)  | Land the menu highlight at once when the keyboard moves it       | HIGH     | DONE   |
| [002](002-cap-select-and-accordion-stagger.md) | Cap the stagger in Select and Accordion                          | HIGH     | DONE   |
| [003](003-skip-repeat-tooltip-animation.md)    | Show a tooltip at once on keyboard focus and after its neighbour | MEDIUM   | DONE   |
| [004](004-halve-ascii-terrain-idle-cost.md)    | Draw the idle ASCII Terrain at 30fps                             | MEDIUM   | DONE   |
| [005](005-replace-ease-in-exits.md)            | Replace the ease-in exits                                        | MEDIUM   | DONE   |
| [006](006-remove-two-stray-transitions.md)     | Remove the password meter's growth and the sidebar caret's turn  | LOW      | DONE   |

Run them in number order. No plan needs another one's result, but 001, 002 and 005 all edit `select.tsx`,
and 001 and 005 both edit `context-menu.tsx`. Run those three one after another, and match on the quoted
code, since line numbers move. 003, 004 and 006 can run at any time. Every plan rebuilds the generated
files in `public/r` and `public/docs`, so after merging parallel branches run `pnpm registry:build` again
instead of merging those files by hand.

## Findings

| #   | Severity | Category            | Location                                                                                                                                                                     | Finding                                                                                                      | Fix                                                       |
| --- | -------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| 1   | HIGH     | Purpose & frequency | `select.tsx:401`, `dropdown-menu.tsx:86`, `context-menu.tsx:433`                                                                                                             | Every arrow key restarts the highlight's glide. With a key held it trails by 4 to 6 rows.                    | Land at once for the keyboard, glide for the pointer. 001 |
| 2   | HIGH     | Easing & duration   | `select.tsx:322`                                                                                                                                                             | 20ms per item with no limit. A 60-item list opened on item 51 is blank for 0.9 to 1.35s.                     | Cap the cascade at 100ms. 002                             |
| 3   | MEDIUM   | Purpose & frequency | `tooltip.tsx:341`                                                                                                                                                            | Ignores Base UI's `focus` and `delay` instant states, so the spring replays at every Tab stop.               | Honour every instant state. 003                           |
| 4   | MEDIUM   | Performance         | `ascii-terrain.tsx:248`                                                                                                                                                      | Redraws up to 7,680 glyphs every frame while idle. 0.4 to 0.9s of main thread a second in headless Chromium. | Draw idle drift at 30fps. 004                             |
| 5   | MEDIUM   | Easing & duration   | `dialog.tsx:160`, `alert-dialog.tsx:122`, `popover.tsx:226,296`, `hover-card.tsx:202`, `select.tsx:313`, `context-menu.tsx:318`, `breadcrumb.tsx:247`, `ascii-morph.tsx:324` | Exits ease in, so they hesitate after Escape.                                                                | Ease-out for movement, linear for fades. 005              |
| 6   | LOW      | Easing & duration   | `accordion.tsx:224`                                                                                                                                                          | 50ms per child with no limit. The 10th child starts at 495ms.                                                | Cap the cascade at 150ms. 002                             |
| 7   | LOW      | Performance         | `password-input.tsx:218`                                                                                                                                                     | Animates `height` on hover, with no reduced-motion handling.                                                 | Remove it. The colour change is enough. 006               |
| 8   | LOW      | Cohesion            | `app-sidebar.tsx:181`                                                                                                                                                        | The caret turns over 150ms in site chrome that `DESIGN.md` limits to colour changes.                         | Remove it. 006                                            |
| 9   | LOW      | Performance         | `particle-menu.tsx:898`                                                                                                                                                      | Rebuilds a path of up to 2,200 dots from numbers every frame. 5.9ms of script a frame at 4x throttle.        | Build each dot's arc text once and only format x and y.   |
| 10  | LOW      | Physicality         | `radio-group.tsx:155`                                                                                                                                                        | The first dot appears from `scale: 0`.                                                                       | Start from `scale: 0.5, opacity: 0`.                      |
| 11  | LOW      | Performance         | `kbd.tsx:266`                                                                                                                                                                | Animates `top` on every key press. The element is tiny, so the cost is too.                                  | `clipPath: inset(3px 0 0 round 6px)`.                     |

Component files are in `src/registry/components`, blocks in `src/registry/blocks`. 9 to 11 have no plan.

## Needs the owner's decision

- **Reduced motion is instant in six overlays and a short fade in the others.** Alert Dialog, Popover,
  Select, Hover Card, Tooltip and Dropdown Menu appear with no transition. Dialog, Context Menu, Sheet and
  Command Palette keep a fade of up to 0.15s. The fade is the better rule, since it drops the movement and
  keeps the cue. The e2e tests of all six and the docs of three assert the instant version, so it reads as a choice and is not planned here.
- **Command Palette glides its highlight for the keyboard too.** Its source and two e2e tests say so on
  purpose. It keeps its velocity, so it does better than finding 1, but with a key held it still trails by
  up to 3 rows (about 146px) and lands about 490ms after the first press. If 001 feels right, do the same here.

## Missed opportunities

1. `src/registry/components/confirm-button.tsx:266`: the held fill is hidden the moment the hold
   completes. A 150ms opacity fade would carry it into the confirmed state.

## Considered and rejected

- Tooltip's glide on `top`, `left`, `width` and `height`: Base UI writes those values and the source
  documents it. One small fixed element, 0.3s.
- Hover Card's `openDelay` of 0: a deliberate change (ba674da).
- Hover Card's stagger: a public prop, and cards have few children.
- Tabs' 525ms panel, Segmented Control's CSS variables, Sheet's inset, Wheel Picker's own loop, Loader's
  curves: each is explained in its source.
- Height and width springs in Skeleton, Tabs, Task Steps, Activity Pill and Command Palette: the content
  around them has to reflow.
- `transition-[width]` and `transition-all` in `src/components/ui/sidebar.tsx`: unused shadcn code. The
  desktop sidebar cannot collapse, and the CSS for its menu buttons overrides the rest.
- The landing previews' 180ms fade and the spiral's slow turn: both are commented as intended, and the turn
  stops under reduced motion.
- The catalog arrow's 4px slide: a 120ms hover detail, gated for touch and off under reduced motion.
- ASCII Lens, ASCII Morph, Spiral Text, Text Banner, Film Reel, Card Vortex, Shape Flow, Section Rail, Text
  Scramble, Lightbox, Activity Pill, Task Steps: nothing to change.
- Segmented Control ignoring a quick click under the moving thumb: already with the owner.
