# Dust Menu

Animated text menu for React. A menu of words made of dust that clear into letters around the pointer and drift apart when it leaves.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/dust-menu)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/dust-menu.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/dust-menu.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/dust-menu.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/dust-menu.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { DustMenu } from "@/components/blocks/dust-menu";

const items = [
  { id: "work", label: "Work", href: "/work", current: true },
  { id: "studio", label: "Studio", href: "/studio" },
  { id: "journal", label: "Journal", href: "/journal" },
  { id: "contact", label: "Contact", href: "/contact" },
];

export function SiteMenu() {
  return <DustMenu items={items} ariaLabel="Main menu" className="text-7xl" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/dust-menu.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Dust.** Every word is real text. An SVG filter moves each of its pixels a little way off, so the letters look like loose grains. How far they drift follows the text size.
- **Clearing.** The dust clears in a circle around the pointer. The word under it is sharp, its neighbors are half clear, and the far ones stay loose. When the pointer leaves, the grains drift apart again.
- **Current page.** An item with `current` is always clear.
- **Touch.** A finger on the menu clears the words around it. Dragging up or down still scrolls the page.
- **Performance.** A word is only drawn again when its dust changes. Nothing runs while the pointer is still.

## Accessibility

- The menu is a `nav` named by `ariaLabel`, with a list of links. The current one has `aria-current="page"`.
- Keyboard focus clears the focused word at once.
- The dust is off for readers who ask for more contrast and in forced colors.
- Under `prefers-reduced-motion`, words switch between dust and letters without the steps in between.
- Keep the text at 32px or larger. Lower `grain` if your typeface is thin.

## API reference

| Prop        | Type             | Default  | Description                                                                      |
| ----------- | ---------------- | -------- | -------------------------------------------------------------------------------- |
| `items`     | `DustMenuItem[]` | Required | The links, in order.                                                             |
| `grain`     | `number`         | `0.5`    | How far the grains drift, in multiples of the text size. `0` turns the dust off. |
| `reach`     | `number`         | `1.75`   | How far around the pointer the words clear, in multiples of the text size.       |
| `ariaLabel` | `string`         | `"Menu"` | Accessible name for the navigation.                                              |
| `className` | `string`         | —        | Classes for the menu. Set its text size here; the default is `text-5xl`.         |

The component also accepts the other native `nav` attributes.

### DustMenuItem

| Field     | Type      | Description                                                   |
| --------- | --------- | ------------------------------------------------------------- |
| `id`      | `string`  | Unique key.                                                   |
| `label`   | `string`  | The word.                                                     |
| `href`    | `string`  | Where the link goes.                                          |
| `current` | `boolean` | Optional. Marks the page the reader is on and keeps it clear. |
| `target`  | `string`  | Optional link target.                                         |
| `rel`     | `string`  | Optional link `rel`.                                          |
