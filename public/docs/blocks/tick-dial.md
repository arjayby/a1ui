# Tick Dial

Animated dial menu for React. Links on the rim of a large dial that clicks round one item at a time, with the current item's picture beside it.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/tick-dial)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/tick-dial.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/tick-dial.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/tick-dial.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/tick-dial.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { TickDial } from "@/components/blocks/tick-dial";

const work = [
  {
    id: "low-tide",
    title: "Low Tide",
    meta: "Field recordings, 2026",
    href: "/work/low-tide",
    image: <img src="/work/low-tide.jpg" alt="" />,
  },
  {
    id: "night-ferry",
    title: "Night Ferry",
    meta: "Title sequence, 2025",
    href: "/work/night-ferry",
    image: <img src="/work/night-ferry.jpg" alt="" />,
  },
  {
    id: "paper-moon",
    title: "Paper Moon",
    meta: "Print series, 2025",
    href: "/work/paper-moon",
    image: <img src="/work/paper-moon.jpg" alt="" />,
  },
  {
    id: "orchard",
    title: "Orchard",
    meta: "Book design, 2024",
    href: "/work/orchard",
    image: <img src="/work/orchard.jpg" alt="" />,
  },
];

export function Work() {
  return <TickDial items={work} ariaLabel="Selected work" className="h-[32rem]" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/tick-dial.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Dial.** The labels sit on the rim of a large wheel whose middle is off the left edge. The current label lies level, and the others tilt along the rim and fade the further they are from it.
- **Turning.** Scroll over the dial or drag it up or down. Each turn moves one item and clicks into place on a stiff spring. A quick flick carries it a little further. A turn can be caught mid-way. The arrow keys turn it at once, with no spring, so keys pressed in a row are never kept waiting.
- **Opening.** The level label opens on press. Pressing another label turns the dial to it first.
- **Pictures.** The current item's picture fades in on the stage beside the dial. On a narrow block the stage sits above the dial.
- **Ends.** Scrolling past the first or last item scrolls the page on. Dragged past an end, the dial follows less and less and springs back.
- **Touch.** The dial takes vertical drags, so the page scrolls from the picture beside it.

## Accessibility

- The dial is a `nav` named by `ariaLabel`, with a list of links in item order. Tab reaches the current link, marked with `aria-current`, and the arrow keys, Home and End move between links and turn the dial with them. Typing a letter moves to the next title that starts with it.
- Enter opens the focused link. From the keyboard or a screen reader every link opens at once, and a screen reader that moves to another link turns the dial to it.
- The stage is decoration and hidden from screen readers; give images an empty `alt`, since the title already names the link.
- Under `prefers-reduced-motion`, the dial jumps from item to item and the pictures cross-fade.

## API reference

| Prop            | Type                      | Default      | Description                                                        |
| --------------- | ------------------------- | ------------ | ------------------------------------------------------------------ |
| `items`         | `TickDialItem[]`          | Required     | The items, in order around the rim.                                |
| `defaultIndex`  | `number`                  | `0`          | The item the dial starts on.                                       |
| `onIndexChange` | `(index: number) => void` | —            | Called when the dial is turned to another item.                    |
| `ariaLabel`     | `string`                  | `"Projects"` | Accessible name for the navigation.                                |
| `className`     | `string`                  | —            | Classes for the block. Set its height here; the default is `h-96`. |

Set `--tick-dial-radius` to change the size of the wheel; the default is `max(9rem, 56cqh)`, which follows the block's height. The component also accepts the other native `nav` attributes.

### TickDialItem

| Field    | Type        | Description                                                                          |
| -------- | ----------- | ------------------------------------------------------------------------------------ |
| `id`     | `string`    | Unique key.                                                                          |
| `title`  | `string`    | The link's name, on the rim.                                                         |
| `href`   | `string`    | Where the link goes.                                                                 |
| `meta`   | `string`    | Optional. A short line under the title.                                              |
| `image`  | `ReactNode` | Optional. The picture, which fills the stage. Without any, the dial fills the block. |
| `target` | `string`    | Optional link target.                                                                |
| `rel`    | `string`    | Optional link `rel`.                                                                 |
