# Letter Wheel

Animated alphabet index for React. A ring of letters that turns as you scroll a long list, and scrolls the list when you spin it.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/letter-wheel)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/letter-wheel.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/letter-wheel.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/letter-wheel.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/letter-wheel.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { LetterWheel } from "@/components/blocks/letter-wheel";

const artists = {
  A: ["Albers", "Arp"],
  B: ["Bayer", "Bill"],
  C: ["Calder", "Crouwel"],
};

const letters = Object.keys(artists).map((label) => ({ id: `artists-${label}`, label }));

export function ArtistIndex() {
  return (
    <div className="grid grid-cols-2">
      <div>
        {Object.entries(artists).map(([label, names]) => (
          <section key={label} id={`artists-${label}`}>
            <h2>{label}</h2>
            {names.map((name) => (
              <p key={name}>{name}</p>
            ))}
          </section>
        ))}
      </div>
      <LetterWheel items={letters} ariaLabel="Artists A to Z" className="sticky top-8" />
    </div>
  );
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/letter-wheel.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Scrolling.** The wheel turns with the list. It rests on a letter while you read its section and moves on as the next heading comes up. The wheel can sit inside or outside the scrolling area: it finds the one that holds the sections, or uses the window.
- **Spinning.** Drag the wheel and the list scrolls along. It catches lightly on each letter, carries on when you flick it, and always comes to rest on a letter. Past the first or last one it resists.
- **Picking.** Choosing a letter scrolls to its section and updates the URL hash. The scroll is the browser's own, so the wheel, touch or keyboard can take over at any point.
- **Near the end.** The last sections of a page often can't reach the top, because the page runs out first. They share the last stretch of scrolling, so each still has its own place on the wheel.
- **Shared code.** `use-section-position.ts` is installed next to the component. Stretch Rail uses the same file.

## Accessibility

- The wheel is a `nav` named by `ariaLabel`. Each letter is a link to its section, and the current one has `aria-current="location"`. Use `name` when a letter needs a longer spoken name.
- It is one stop in the tab order. The arrow keys turn it by one letter, Home and End go to either end, and typing a letter goes straight to it. The list jumps along without animation, so it keeps up with a held key.
- At the default size each of 24 letters has about 30 by 46 pixels to hit. Keep the wheel at `w-72` or larger for a full alphabet.
- Under `prefers-reduced-motion`, the wheel steps from letter to letter and picking one jumps to it. Dragging still works, without the coasting.

## API reference

| Prop        | Type                                                     | Default   | Description                                                         |
| ----------- | -------------------------------------------------------- | --------- | ------------------------------------------------------------------- |
| `items`     | `{ id: string; label: string; name?: string }[]`         | Required  | The letters in order. Each `id` matches a section on the page.      |
| `children`  | `ReactNode \| ((current: LetterWheelItem) => ReactNode)` | —         | What to show in the middle. A function is given the current letter. |
| `ariaLabel` | `string`                                                 | `"Index"` | Accessible name for the navigation.                                 |
| `className` | `string`                                                 | —         | Classes for the wheel. Set its width here; the default is `w-72`.   |

The component also accepts the other native `nav` attributes. A section's `scroll-margin-top` is respected, so a sticky header does not cover its heading.
