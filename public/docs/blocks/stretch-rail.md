# Stretch Rail

Animated scroll navigation for React. A scrollbar made of dotted shapes, one for each section, that stretch where you are and squash where you are not.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/stretch-rail)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/stretch-rail.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/stretch-rail.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/stretch-rail.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/stretch-rail.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { StretchRail } from "@/components/blocks/stretch-rail";

const sections = [
  { id: "brief", label: "Brief" },
  { id: "sketches", label: "Sketches" },
  { id: "prototype", label: "Prototype" },
  { id: "launch", label: "Launch" },
];

export function CaseStudy() {
  return (
    <>
      <StretchRail sections={sections} className="fixed inset-y-8 right-4 h-auto" />
      <article>{/* Sections with matching IDs */}</article>
    </>
  );
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/stretch-rail.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Scrolling.** The stretch moves along the rail with the page. It rests on a section while you read it and passes on as the next heading comes up. The rail keeps its length: what one shape gains, the others give up.
- **Dots.** Each shape is the same few rows of dots. Squashed, they close up into a solid mark. Stretched, each dot is drawn out into a stroke, so the outline holds at any height.
- **Peeking.** Moving the pointer along the rail moves the stretch to it and shows the section's label. Move away and it returns to where you are on the page.
- **Dragging.** Press and drag, or use one finger, to scroll through the page. Letting go settles on the nearest section.
- **Choosing.** A click or a tap scrolls to the section and updates the URL hash. The scroll is the browser's own, so the wheel, touch or keyboard can take over at any point.
- **Shared code.** `use-section-position.ts` is installed next to the component. Letter Wheel uses the same file.

## Accessibility

- The rail is a `nav` named by `ariaLabel`. Each shape is a link named after its section, and the current one has `aria-current="location"`.
- Keyboard focus puts the stretch on the focused shape at once and shows its label. Enter jumps to the section without animation.
- Squashed shapes share half of the rail, at 24 to 44 pixels each. Give the rail at least 48 pixels of height for each section, or 88 for shapes that are easy to hit with a thumb.
- Under `prefers-reduced-motion`, the stretch steps from section to section and choosing one jumps to it.

## API reference

| Prop        | Type                                                        | Default           | Description                                                     |
| ----------- | ----------------------------------------------------------- | ----------------- | --------------------------------------------------------------- |
| `sections`  | `{ id: string; label: string; shape?: StretchRailShape }[]` | Required          | The sections in order. Each `id` matches a section on the page. |
| `labelSide` | `"left" \| "right"`                                         | `"left"`          | The side of the rail the label appears on.                      |
| `ariaLabel` | `string`                                                    | `"Page sections"` | Accessible name for the navigation.                             |
| `className` | `string`                                                    | —                 | Classes for the rail. The default size is `h-96 w-12`.          |

`StretchRailShape` is `"bead"`, `"ring"`, `"spool"` or `"leaf"`. Sections without a `shape` take turns through all four.

The component also accepts the other native `nav` attributes. A section's `scroll-margin-top` is respected, so a sticky header does not cover its heading.
