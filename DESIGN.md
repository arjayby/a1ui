# Stipple design system

Stipple is the design system for a1ui's site chrome and its local UI components: dotted ink on neutral paper. It has three materials. Paper stays flat and nearly empty. One solid brand fill, near-black on light and near-white on dark, marks the action and whatever is on. Mono type marks whatever came from the machine. This file is the reference for people and agents building on it.

The structure comes from the **Stipple** design system in Claude Design ([artifact](https://claude.ai/artifact/UyvMnnHovgDXzJZUY45QoZ)), which was drawn for a landing page; every extension this repository needed is marked **local** below. The colours, typefaces, tracking, edges and shadows come from [brijr/ui](https://ui.bridger.to), in both themes.

## In this repository

| What                                                                 | Where                                                                                                                            |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Token source, edited here                                            | [`docs/stipple/tokens.json`](docs/stipple/tokens.json)                                                                           |
| Token CSS: Stipple's own names, then the shadcn roles mapped to them | [`src/app/stipple-tokens.css`](src/app/stipple-tokens.css)                                                                       |
| Tailwind and Fumadocs mapping, plus local extensions                 | [`src/app/globals.css`](src/app/globals.css)                                                                                     |
| Component styles (`.ui-*`)                                           | [`src/app/stipple-components.css`](src/app/stipple-components.css)                                                               |
| React components                                                     | `src/components/ui/<name>.tsx`                                                                                                   |
| Fonts                                                                | `next/font/google` in [`src/app/layout.tsx`](src/app/layout.tsx); share images in [`src/lib/og-image.tsx`](src/lib/og-image.tsx) |

- Paper (light) is the default theme; the theme toggle switches to Night (`<html class="dark">`).
- Use the Stipple tokens (`var(--paper-100)`, `var(--ink-muted)`) in site CSS, and the shadcn roles (`bg-background`, `text-muted-foreground`) in components. Never use raw hex values.
- Tailwind's `rounded-sm`/`md`/`lg` resolve to Stipple's 4/8/10px radii. `rounded-xs` is 4px and `rounded-xl` and above stop at 10px, so nothing is rounder than a window.
- Tailwind's `text-xl` to `text-4xl` resolve to 22, 32, 48 and 64px (`heading-sm`, `heading-md`, `display-lg`, `display-xl`). `text-xs` to `text-lg` keep Tailwind's defaults so registry demos render as they install; site chrome sets Stipple's 13 and 15px sizes through the `--type-*` tokens.
- Numbers that tick, count or line up take `tabular-nums`; Inter and Geist Mono both have tabular figures. Use `font-mono` as well only where the number is a machine readout.
- `font-medium`, `font-semibold` and `font-bold` keep Tailwind's weights, so registry demos render as they install. Site chrome stays at 400.
- Tailwind's `shadow-xs` and `shadow-sm` resolve to `shadow-control`, `shadow-md` to `shadow-popup` with its edge, `shadow-lg` to `shadow-popup` and `shadow-xl` and above to `shadow-overlay`. Registry layers on `shadow-lg` and above bring their own border.
- Spacing tokens are Stipple's steps: `var(--space-4)` is 16px, not 4px. They do not replace Tailwind's numeric spacing scale.
- Registry blocks and components keep their own styles so they install cleanly into any shadcn theme. On this site they pick up Stipple through the roles above.

To change a token, edit `docs/stipple/tokens.json` (or re-export it from Claude Design) and bring part 1 of `src/app/stipple-tokens.css` in step with it.

## Principles

- **Paper first.** Most of every page is `paper-100` with nothing on it. If a page feels busy, remove something before you shrink anything.
- **One solid fill.** `brand` is the only fill with a job: the primary Button and every control that is on or selected. It is near-black in Paper and near-white in Night. The landing window is the one other filled area. Hue is kept for status.
- **Dots, not drawings.** Pictures are dots in one ink: the landing's particle menu is drawn in `brand`. No gradients outside the window, no 3D.
- **Show the work.** Mono type means "this came from the machine": code, install commands, counts, durations, keyboard shortcuts and the small labels.
- **Regular first.** Site chrome is set in Inter Regular. Hierarchy comes from size, ink and space. Weight 600 is kept for `<strong>` in prose, and nothing is italic.

## Voice

Stipple's source writes as one person talking to another, dry and specific: short sentence-case headings with no closing punctuation, verb phrases on buttons, mono labels of one to three words, no emoji and no exclamation marks. a1ui's existing copy was kept as it was when the system was applied; follow these rules for new copy.

## Colour

Two themes share the same token names: **Paper** (light, the default) and **Night** (dark). Both are neutral greys; colour appears only as status.

- Set pages on `paper-100`. Use `paper-50` for raised things (inputs, cards), `paper-float` for layers above the page (menus, dialogs, toasts) and `paper-200` for quiet fills (the quiet Button, badges, the tabs track, skeletons). `paper-300` is the hover of `paper-200`. In Night each step up is a little lighter.
- Set headings, body copy and links in `ink`, secondary copy and resting navigation in `ink-muted`, and mono labels, durations and fine print in `ink-faint`. Do not set `ink-faint` on `paper-300`.
- Colour does not mark hover or links. A navigation label rests in `ink-muted` and turns `ink` on hover and when current; a link in prose is underlined `ink`; `<strong>` is weight 600.
- `brand` fills an area for the primary Button and the on or selected state of a control: checked checkboxes and radios, switches that are on, pressed chips, the selected segment, page or tab, a slider's filled track and a completed key combo. Use the `primary` role for that fill and `on-primary` for anything on top of it, never `foreground` or a fixed white: the fill is light in Night. `brand` is also the ink of the mark, the wordmark, the particles and the focus ring.
- Mark a selected row in a list or menu with `brand-wash` behind `ink`, not a fill.
- Keep idle and neutral parts on paper and ink: unchecked controls, slider knobs, carets, tooltips and badges.
- The landing window uses the `window` tokens and stays dark in both themes.
- Three faint lines and one strong one. `line` is a decorative hairline, `line-field` edges text fields and outline buttons, and `line-float` edges a layer that also has a shadow. Use `line-strong` where the border is the only sign of a control: an empty checkbox or radio, a switch that is off.
- Use `success`, `warning` and `danger` as text or an icon, always beside a word or a sign. Night lifts them so they read as text. A solid destructive fill is `danger-fill` with `on-danger` text, the same red in both themes; Tailwind's `bg-destructive` resolves to it and `text-destructive` to `danger`.
- `signal-red`, `signal-amber` and `signal-green` are the three window dots and nothing else.

### Roles

Components read shadcn role names. Each one points at a Stipple token. Ratios are Paper, then Night.

| Role                                   | Token                | Notes                                                                                                          |
| -------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `background`, `sidebar`                | `paper-100`          | The page, the sidebar, demo wells.                                                                             |
| `card`, `control`                      | `paper-50`           | Raised ground.                                                                                                 |
| `popover`                              | `paper-float`        | Menus, popovers, tooltips, dialogs, toasts.                                                                    |
| `muted`, `secondary`, `sidebar-accent` | `paper-200`          | Quiet fills and hover rows.                                                                                    |
| `foreground` and the `-foreground` set | `ink`                | 18.8:1 and 19.0:1 on `paper-100`.                                                                              |
| `muted-foreground`                     | `ink-muted`          | 5.5:1 and 7.7:1 on `paper-100`; 5.0:1 and 5.9:1 on `paper-200`.                                                |
| `subtle-foreground`                    | `ink-faint`          | 5.0:1 and 7.7:1 on `paper-100`. Not for `paper-300`.                                                           |
| `accent` / `accent-foreground`         | `brand-wash` / `ink` | A selected or current row.                                                                                     |
| `border`, `hairline`, `sidebar-border` | `line`               | Decorative.                                                                                                    |
| `input`                                | `line-field`         | Text fields and outline buttons. About 1.2:1 in Paper and 1.5:1 in Night, so never the only sign of a control. |
| `ring`, `sidebar-ring`                 | `brand`              | 17.0:1 and 15.7:1 on `paper-100`.                                                                              |
| `primary`, `sidebar-primary`           | `brand`              | Fill only. Hover `brand-hover`, pressed `brand-active`.                                                        |
| `on-primary`, `primary-foreground`     | `on-brand`           | 17.2:1 and 14.2:1 on `brand`.                                                                                  |
| `success`, `warning`, `danger`         | same names           | 5.6, 5.9 and 6.6:1 in Paper, 9.5, 10.4 and 8.0:1 in Night, on `paper-100`.                                     |
| `chart-1` to `chart-5`                 | grey ramp            | Lightest to darkest, the same in both themes.                                                                  |

### Where this differs from brijr/ui

- `paper-200` is `#f0f0f0`, not `#f5f5f5`: the quiet Button, badges and tab tracks have no edge here and need to show on the page.
- `ink-muted` is `#666666`, not `#6c6c6c`, so secondary copy keeps 4.5:1 on `paper-300`.
- `line-strong` is brijr/ui's `control` colour. Night's is the opaque `#6e6e6e`, because `chart-other` also uses it as a fill.

### Local colours

| Token                                               | Paper                                                    | Night              | Why                                                       |
| --------------------------------------------------- | -------------------------------------------------------- | ------------------ | --------------------------------------------------------- |
| `--on-danger`                                       | `#ffffff`                                                | same               | Text on a solid `danger-fill`. 7.0:1 in both themes.      |
| `--overlay`                                         | `rgb(10 10 10 / 0.32)`                                   | `rgb(0 0 0 / 0.6)` | The scrim behind modal dialogs and the mobile sidebar.    |
| `--success-soft`, `--warning-soft`, `--danger-soft` | 12% of the colour                                        | same               | Tints behind state text; `--danger-soft-hover` is 20%.    |
| `--ring-field`                                      | `line-strong`                                            | same               | The quieter focus edge of a text field.                   |
| `--chart-1` to `--chart-5`, `--chart-other`         | five greys, `line-strong`                                | same               | Avatar tones and unread dots need five steps of one ramp. |
| `--float-popup`, `--float-overlay`                  | 1px `line-float` over `shadow-popup` or `shadow-overlay` | same               | The edge and shadow of a floating layer, as one value.    |

## Type

Two families. **Inter** (`font-sans`, and `font-heading`, which is the same family) sets everything a person wrote. **Geist Mono** (`font-mono`) sets everything a machine wrote, plus the small labels. Both are loaded by `next/font`. Inter is tracked tighter as it gets larger; Geist Mono keeps its natural spacing.

| Style        | Size / line | Tracking | Use on this site                                                                           |
| ------------ | ----------- | -------- | ------------------------------------------------------------------------------------------ |
| `display-xl` | 64 / 64     | -0.05em  | Not used yet: a hero line.                                                                 |
| `display-lg` | 48 / 52     | -0.05em  | Page titles (`.page-heading`, docs `h1`).                                                  |
| `heading-lg` | 40 / 44     | -0.045em | Not used yet: section headings on a landing page.                                          |
| `heading-md` | 32 / 36     | -0.04em  | Docs `h2`; page titles on phones.                                                          |
| `heading-sm` | 22 / 28     | -0.034em | Dialog titles, the landing window title.                                                   |
| `body-lg`    | 18 / 28     | -0.028em | Page descriptions.                                                                         |
| `body`       | 15 / 24     | -0.018em | Running text, inputs.                                                                      |
| `body-sm`    | 13 / 20     | -0.014em | Captions, card copy, tables, the contents rail.                                            |
| `label`      | 13 / 16     | -0.014em | Buttons, tabs, menu items, sidebar rows.                                                   |
| `mono-label` | 11 / 16     | 0.12em   | Eyebrows, badges, sidebar group titles, table column titles. Weight 500, always uppercase. |
| `mono-body`  | 13 / 24     | 0        | Code and terminal output.                                                                  |
| `mono-sm`    | 11 / 18     | 0        | Durations, counters, keyboard hints.                                                       |

- Emphasise with size or by stepping from `ink-muted` to `ink`; `<strong>` in docs prose is weight 600. Inter is loaded upright only, and `font-synthesis: none` on `body` stops the browser faking an italic.
- Until the two files arrive, text is set in local fonts sized to match (`Inter Placeholder` and `Geist Mono Placeholder` in `globals.css`), so the swap changes the letters and not the layout. Size columns of text in `em`, not `ch`, which changes with the font.
- Inter is preloaded for Latin; its other subsets load when a page needs them. Typographic quotes and dashes are fine in new copy.
- `mono-label` is the only uppercase style besides the wordmark. Write labels in sentence case and let the style uppercase them.
- Keep running text under 62 characters wide (`--container-reading`).

## Space, shape and depth

- Space on a 4px base: `space-1` to `space-4` (4 to 16px) inside components, `space-6` to `space-12` (24 to 48px) between the parts of a block, `space-16` (64px) between a picture and its words, `space-24` and `space-32` (96 and 128px) between sections.
- Catalog pages open on `space-24` of empty paper and every page closes on `space-32`. A docs article opens on `space-16`, so a component's demo is on screen when the page loads. Docs sections sit `space-32` apart on desktop and `space-24` on small screens.
- The catalog pages lay out in one 1120px column (`--container-content`), wider than Stipple's 960px. A catalog is an index, not a gallery: one row per entry in title order, `space-16` below the page header, with a `line` hairline between rows.
- A catalog row is at least 44px tall and reads left to right: the name in `body`, the description in muted `body` cut to one line, and an arrow that arrives on hover. The name is the link and covers the whole row; no demo is mounted on a catalog page. On a phone the description drops under the name, on two lines at most.
- The docs toolbar and the sidebar header are both `space-16` tall, so the logo and the toolbar share a centre line, also while the page scrolls. Sidebar rows are 34px, with `space-3` around each group. Demo stages keep `space-12` above and below the component.
- On the landing page the window and the menu sit `space-24` apart. From 1256px wide the gap grows with the page, up to 320px at 1480px.
- Corners are small: `radius-sm` 4px for chips, checkboxes and menu rows, `radius-md` 8px for buttons and inputs, `radius-lg` 10px for cards, dialogs and the window. `radius-full` is for dots, radios and switch tracks.
- Cards, wells and the page are flat, set apart by a `line` hairline; catalog rows have a `line` rule between them. Floating layers are lifted by a faint `line-float` edge over a soft shadow: `shadow-popup` for menus, popovers, tooltips and toasts, the deeper `shadow-overlay` for dialogs and sheets. Night adds a 1px highlight along their top edge. Outline buttons take `shadow-control`, which is nothing in Night. The landing window keeps `shadow-window`.
- When the reader asks for more contrast, `line`, `line-field` and `line-float` all become `line-strong`.
- Nothing is translucent and nothing blurs in the site chrome. Registry components keep their own backdrop blur.
- Focus is a solid 2px `brand` outline, offset 2px, on every interactive element but text fields. Inside the landing window it is `on-window`.
- A text field shows focus on every click, not only from the keyboard, so it is quieter: its edge turns `ring-field` (`line-strong`, or `ring` when the reader asks for more contrast), with no ring or halo around it. An invalid field keeps its `danger` edge. This covers Input, Textarea, Select, OTP Input and Tag Input.

## Motion

- Site chrome is limited to 120ms colour changes on hover and toggle (`--motion-fast`). Nothing lifts, scales, slides or fades in on load, and nothing loops except the Spinner.
- Overlays appear with a 120ms opacity change. The Sheet is a **local** exception: a drawer travels from its edge for 200ms so it reads as a drawer.
- The docs sidebar's categories are the other **local** exception: a list opens and closes under its row over 200ms, ease-out, and the row's caret turns with it over 120ms, so the rows below are seen to move rather than jump.
- The registry demos are about motion and keep their own. `--ease-spring`, `--ease-spring-snappy` and `--ease-press` stay in `globals.css` for them.
- `prefers-reduced-motion` removes the remaining transitions.

## Imagery and iconography

- Pictures are dots in one ink with no frame and no background. The dotted grounds behind the Text Banner and Text Scramble demos are square 2px dots (`dot-size`) in `paper-300`.
- **Local:** the block demos that show pictures use the public domain paintings and photos in `public/images/landscapes`, through `DemoPicture`. They stay inside the demo; site chrome keeps to dots.
- Stipple has no icon set and asks for a word in `mono-label` where an icon would go. **Local:** the component library and the docs toolbar use Phosphor icons, 16px in `currentColor`, because the components need them. Do not add icon tiles or emoji, and prefer a mono label in new site chrome.

## Name and logo

The a1ui name is set as a Stipple wordmark (`.wordmark`): Inter, uppercase, tracked 0.14em, in `brand`. The brand mark beside it, the favicon and the Open Graph image use the same colour on paper.

## Components

a1ui implements these in `src/components/ui`, built on Base UI, styled in `src/app/stipple-components.css`.

### From Stipple

| Stipple component                               | On this site                                                                                                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                                          | `Button`. `default` is Stipple's primary (`brand`, hover `brand-hover`, pressed `brand-active`); `secondary` is its quiet (`paper-200`, hover `paper-300`). 36px tall, `sm` 28px. One primary per view. |
| Eyebrow                                         | `.stipple-eyebrow`, and the same `mono-label` style on badges, sidebar group titles and table column titles.                                                                                            |
| WindowCard                                      | The landing card and the 404 card (`.landing-card`): a dark window with three window dots, a `heading-sm` title and `body-sm` copy, floating on `shadow-window`.                                        |
| TopNav                                          | Its wordmark, in the sidebar header.                                                                                                                                                                    |
| RuleLabel, ToolLog, Accordion, Footer, Halftone | Not built into the site chrome. Read them in the Claude Design artifact before adding one.                                                                                                              |

### Local

Stipple has no equivalents for these; each follows its rules.

- **Button** `outline` (`paper-50` in a `line-field` edge with `shadow-control`) and `ghost` (no fill at rest) hover to a paper fill, never to the brand fill. `destructive` is a solid `danger-fill` with `on-danger` text, the same as Swipe Row's destructive action, and darkens toward black on hover and press.
- **Input, Textarea, Select**: `paper-50` inside a 1px `line-field` edge, `radius-md`, 36px tall, `body` text. Hover and focus turn the edge `line-strong`; invalid turns it `danger`.
- **Checkbox, RadioGroup, Switch**: `paper-50` with a `line-strong` edge when off, `primary` with an `on-primary` mark when on.
- **Card**: a `paper-50` sheet inside a `line` hairline. Catalog rows sit on `paper-100` and an `ink` arrow arrives on hover.
- **Badge**: a `mono-label` on a `paper-200` chip; `outline` takes a `line-field` edge, the state variants take their colour as text and edge, and `dot` is an 8px `brand` dot.
- **Tabs**: a `paper-200` track; the current tab is a `paper-50` chip with `ink` text.
- **Dialog, Sheet**: `paper-float` sheets with `--float-overlay`.
- **Popover, Tooltip, DropdownMenu, Toast**: `paper-float` sheets with `--float-popup`. Menu group labels are `mono-label`.
- **Alert**: a `paper-50` sheet inside a `line` hairline; the variant colours its text and always comes with an icon.
- **Skeleton**: a still `paper-200` block.
- **Code blocks**: syntax colours come from the default GitHub Shiki themes (light in Paper, dark in Night), not from Stipple. Besides status, this is the one place where the page is coloured.
