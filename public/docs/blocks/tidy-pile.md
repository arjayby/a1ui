# Tidy Pile

Draggable card menu for React. A heap of link cards to pick up and throw around, that tidy into rows with one press and scatter again.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/tidy-pile)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/tidy-pile.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/tidy-pile.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/tidy-pile.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/tidy-pile.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { TidyPile } from "@/components/blocks/tidy-pile";

const work = [
  { id: "hades", title: "Hades", href: "/work/hades", image: <img src="/work/hades.jpg" alt="" /> },
  { id: "raus", title: "Raus", href: "/work/raus", image: <img src="/work/raus.jpg" alt="" /> },
  { id: "hiro", title: "Hiro", href: "/work/hiro", image: <img src="/work/hiro.jpg" alt="" /> },
  { id: "dance", title: "Dance", href: "/work/dance", image: <img src="/work/dance.jpg" alt="" /> },
];

export function Work() {
  return <TidyPile items={work} ariaLabel="Selected work" className="h-[36rem]" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/tidy-pile.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Pile.** The cards start in a loose heap, each one turned a little. The first heap is laid out by the browser, so it is in place before any script runs.
- **Throwing.** Pick a card up and it comes to the top. Let go while it is moving and it glides on as far as its speed carries it, stopping at the edge. A card can be caught mid-flight.
- **Tidying.** The button lays the cards out in rows, as large as they fit, one after another. Pressed again, they scatter into a new heap. A card dragged out of its row springs back when let go.
- **Pointing.** The card under the pointer or keyboard focus comes to the top, so a covered title can always be read.
- **Touch.** Drag a card sideways to pick it up. Dragging up or down still scrolls the page, and a tap follows the link.
- **Controlled.** Pass `tidy` and `onTidyChange` to keep the layout in your own state, or `defaultTidy` to start in rows.

## Accessibility

- The pile is a `nav` named by `ariaLabel`, with a list of links in item order. That order is kept whatever the heap looks like, and Tab follows it.
- The button says what it will do: "Tidy up" in a heap and "Scatter" in rows. Change the words with `tidyLabel` and `scatterLabel`.
- Dragging is never needed: every card is a link, and the button gives an orderly view.
- Give images an empty `alt`: the title already names the link.
- Under `prefers-reduced-motion`, the cards jump to their places, and a thrown card stops where it is let go.

## API reference

| Prop           | Type                      | Default     | Description                                                        |
| -------------- | ------------------------- | ----------- | ------------------------------------------------------------------ |
| `items`        | `TidyPileItem[]`          | Required    | The cards, in order.                                               |
| `tidy`         | `boolean`                 | —           | Whether the cards are in rows. Use with `onTidyChange`.            |
| `defaultTidy`  | `boolean`                 | `false`     | Whether the cards start in rows when `tidy` is not set.            |
| `onTidyChange` | `(tidy: boolean) => void` | —           | Called when the button is pressed.                                 |
| `tidyLabel`    | `string`                  | `"Tidy up"` | The button's words while the cards are in a heap.                  |
| `scatterLabel` | `string`                  | `"Scatter"` | The button's words while the cards are in rows.                    |
| `ariaLabel`    | `string`                  | `"Pages"`   | Accessible name for the navigation.                                |
| `className`    | `string`                  | —           | Classes for the block. Set its height here; the default is `h-96`. |

Set `--tidy-pile-card-width` to change the size of a card; the default is `9rem`. The component also accepts the other native `nav` attributes.

### TidyPileItem

| Field    | Type        | Description                                     |
| -------- | ----------- | ----------------------------------------------- |
| `id`     | `string`    | Unique key.                                     |
| `title`  | `string`    | The link's name, under the picture.             |
| `href`   | `string`    | Where the link goes.                            |
| `image`  | `ReactNode` | Optional. The picture, which fills a 4:3 frame. |
| `target` | `string`    | Optional link target.                           |
| `rel`    | `string`    | Optional link `rel`.                            |
