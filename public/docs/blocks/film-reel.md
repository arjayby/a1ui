# Film Reel

The item in the gate fills the stage, and a strip of frames curls around a drum below it.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/film-reel)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/film-reel.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/film-reel.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/film-reel.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/film-reel.json --yes
```

## Dependencies

- `motion`
- `embla-carousel-react@^8.6.0`

## Code


### Usage

```tsx
import { FilmReel } from "@/components/blocks/film-reel";

const plates = [
  {
    id: "orbit",
    title: "Orbit",
    meta: "Plate 01 · Sky",
    href: "/work/orbit",
    image: <img src="/orbit.webp" alt="" />,
  },
  {
    id: "avenue",
    title: "Avenue",
    meta: "Plate 02 · Fog",
    href: "/work/avenue",
    image: <img src="/avenue.webp" alt="" />,
  },
  {
    id: "depths",
    title: "Depths",
    meta: "Plate 03 · Water",
    href: "/work/depths",
    image: <img src="/depths.webp" alt="" />,
  },
  {
    id: "stacks",
    title: "Stacks",
    meta: "Plate 04 · Timber",
    href: "/work/stacks",
    image: <img src="/stacks.webp" alt="" />,
  },
];

export function Work() {
  return <FilmReel items={plates} ariaLabel="Selected work" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/film-reel.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Strip.** [Embla Carousel](https://www.embla-carousel.com) owns the film strip. Frames follow the pointer one to one while you drag. A release carries its momentum to the frame nearest where the flick would land, and you can catch the strip again at any point.
- **Drum.** The strip wraps around a drum seen from outside: the frame in the gate is nearest, and the frames either side turn away, darken and recede as they run off toward the edges. The curve is drawn from Embla's scroll position in the same frame, so the strip never trails the track.
- **Stage.** Every picture sits on the stage, each as opaque as its frame is near the gate, so dragging the strip scrubs from one picture into the next. The incoming picture settles from a slight push-in.
- **Timecode.** The counter reads the item and the frame within it, 24 to an item, so it runs like film while the strip moves and rests on `:00` in the gate.
- **Links.** The frame in the gate, the stage and the title all follow the current item's link. A press on any other frame brings it to the gate instead, and the click that ends a drag is ignored.
- **Arrows.** An arrow gives on pointer-down, or on Enter, and springs back on release without overshooting. Tapping an arrow while the strip is moving shifts the target by one frame and keeps its speed, so repeated taps bend one glide instead of restarting it.
- **Looping.** The strip loops in both directions. A list too short to fill the strip is repeated as often as needed.

## Accessibility

- The reel is a region named by `ariaLabel` with the carousel role description. Each frame is a slide named after its item and position, the one in the gate has `aria-current`, and a status line announces it. Repeated copies of a short list are hidden from assistive technology.
- The title is the current item's link, and the only one in the tab order. With the strip focused, the left and right arrow keys step one frame, Home and End go to the first and last, and Enter opens the item in the gate. The keyboard moves the strip and swaps the title at once, without the glide, so keys pressed in a row are never kept waiting. The same goes for an arrow button pressed with Enter or Space.
- Give images an empty `alt`: the title already names the item.
- Under `prefers-reduced-motion`, the strip cuts to the chosen frame instead of sliding, and the stage cross-fades to its picture. A drag still follows the pointer, and its release cuts to the nearest frame. The title fades in without rising, and the pressed arrow dims instead of giving.

## API reference

| Prop            | Type                      | Default       | Description                                         |
| --------------- | ------------------------- | ------------- | --------------------------------------------------- |
| `items`         | `FilmReelItem[]`          | Required      | Items in order. An empty array renders nothing.     |
| `initialIndex`  | `number`                  | `0`           | Starting item, clamped to the available items.      |
| `onIndexChange` | `(index: number) => void` | None          | Called each time a new frame reaches the gate.      |
| `ariaLabel`     | `string`                  | `"Film Reel"` | Accessible name for the carousel.                   |
| `className`     | `string`                  | None          | Sets layout constraints such as width or placement. |
| `style`         | `CSSProperties`           | None          | Overrides the reel's CSS variables.                 |

The reel is 16:10 with a minimum height of 24rem. Change that with `--film-reel-aspect` and `--film-reel-min-height`, the frame size with `--film-reel-frame-width`, and the colours with `--film-reel-film`, `--film-reel-sprocket` and `--film-reel-shade`.

### FilmReelItem

| Field       | Type        | Description                                                      |
| ----------- | ----------- | ---------------------------------------------------------------- |
| `id`        | `string`    | Unique key.                                                      |
| `title`     | `string`    | The item's name, set large over the stage.                       |
| `href`      | `string`    | Where the item leads. Leave it out for a reel that only browses. |
| `target`    | `string`    | The link's target.                                               |
| `rel`       | `string`    | The link's rel.                                                  |
| `meta`      | `string`    | A short line above the title, such as a year or a kind of work.  |
| `image`     | `ReactNode` | The picture. It fills the stage and its frame on the strip.      |
| `thumbnail` | `ReactNode` | A smaller picture for the strip. Defaults to `image`.            |
