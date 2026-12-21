# Flip Ring

A ring of link cards to spin by scrolling, dragging or the arrow keys. Each card flips over as it travels, and the one at 12 o'clock grows and shows its title.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/flip-ring)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/flip-ring.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/flip-ring.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/flip-ring.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/flip-ring.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { FlipRing } from "@/components/blocks/flip-ring";

const work = [
  { id: "hades", title: "Hades", href: "/work/hades", image: <img src="/work/hades.jpg" alt="" /> },
  { id: "raus", title: "Raus", href: "/work/raus", image: <img src="/work/raus.jpg" alt="" /> },
  { id: "hiro", title: "Hiro", href: "/work/hiro", image: <img src="/work/hiro.jpg" alt="" /> },
  { id: "dance", title: "Dance", href: "/work/dance", image: <img src="/work/dance.jpg" alt="" /> },
  { id: "orbit", title: "Orbit", href: "/work/orbit", image: <img src="/work/orbit.jpg" alt="" /> },
  { id: "lumen", title: "Lumen", href: "/work/lumen", image: <img src="/work/lumen.jpg" alt="" /> },
];

export function Work() {
  return <FlipRing items={work} ariaLabel="Selected work" className="h-[36rem]" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/flip-ring.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Ring.** Every card sits on the ring at once, each one leaning a little. The first ring is laid out by the browser, so it is in place before any script runs.
- **Current card.** The card at 12 o'clock is the current one: it stands upright, grows, and shows its title. Pressing it follows its link. Pressing any other card turns the ring until that card is on top.
- **Spinning.** Scroll over the ring, or drag it round its middle, and it turns with you. Let go while it is turning and it carries on as far as its speed takes it, then settles with a card on top. Press the ring while it turns to catch it.
- **Flipping.** Every card turns over once for each place it travels, and faces front again whenever the ring comes to rest.
- **Keyboard.** The arrow keys turn the ring one card at a time, and Home and End go to the first and last card. Focus moves with the ring, and a card reached with Tab turns to the top. The keyboard turns the ring at once, without the spin, so keys pressed in a row are never kept waiting.
- **Touch.** Drag sideways to turn the ring. Dragging up or down still scrolls the page, and a tap works like a press.
- **Following.** `onIndexChange` is called with the index of each card that reaches the top. Start on another card with `defaultIndex`.

## Accessibility

- The ring is a `nav` named by `ariaLabel`, with a list of links in item order. Tab follows that order wherever the cards sit on the ring.
- Every card's title stays in the link, so it names the link while it is hidden. Give images an empty `alt`.
- Spinning is never needed: every card is a link, reached with Tab or the arrow keys.
- The counter in the middle repeats what the ring shows and is hidden from assistive technology.
- Under `prefers-reduced-motion`, the cards do not flip, and the ring jumps to its card instead of turning.

## API reference

| Prop            | Type                      | Default   | Description                                                            |
| --------------- | ------------------------- | --------- | ---------------------------------------------------------------------- |
| `items`         | `FlipRingItem[]`          | Required  | The cards, in order round the ring, clockwise.                         |
| `defaultIndex`  | `number`                  | `0`       | The card that starts at 12 o'clock.                                    |
| `onIndexChange` | `(index: number) => void` | —         | Called with the card's index whenever another card reaches 12 o'clock. |
| `ariaLabel`     | `string`                  | `"Pages"` | Accessible name for the navigation.                                    |
| `className`     | `string`                  | —         | Classes for the block. Set its height here; the default is `h-96`.     |

Set `--flip-ring-card-width` to change the size of a card; the default is `5.5rem`. The ring is as large as the block allows. The component also accepts the other native `nav` attributes.

### FlipRingItem

| Field    | Type        | Description                                     |
| -------- | ----------- | ----------------------------------------------- |
| `id`     | `string`    | Unique key.                                     |
| `title`  | `string`    | The link's name, shown under the card on top.   |
| `href`   | `string`    | Where the link goes.                            |
| `image`  | `ReactNode` | Optional. The picture, which fills a 4:3 frame. |
| `target` | `string`    | Optional link target.                           |
| `rel`    | `string`    | Optional link `rel`.                            |
