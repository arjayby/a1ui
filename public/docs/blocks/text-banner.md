# Text Banner

Animated text marquee for React. Bold text and staggered pixel separators in a seamless, infinitely scrolling banner.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/text-banner)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/text-banner.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/text-banner.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/text-banner.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/text-banner.json --yes
```

## Dependencies

- `clsx`
- `motion`

## Code


### Usage

```tsx
"use client";

import { useState } from "react";
import { TextBanner } from "@/components/blocks/text-banner";

export function BannerExample() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <TextBanner items={["a1ui", "Components"]} speed={80} direction="right" paused={paused} />
      <button type="button" onClick={() => setPaused((current) => !current)} aria-pressed={paused}>
        {paused ? "Resume banner" : "Pause banner"}
      </button>
    </div>
  );
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/text-banner.json). Each file's content is embedded in the registry JSON.



## Behaviour

[Motion](https://motion.dev) moves the banner. The scroll position is one continuous value, and the props only ever change its velocity through a critically damped spring. Pausing, resuming, changing `speed`, and flipping `direction` all continue from the text already on screen: the banner coasts to a stop, picks up again, or slows through a stop and heads back, with no jump and no hard cut. Only the track's `transform` is animated.

The loop stops requesting frames while the banner is paused, at rest, or scrolled off screen.

The root element carries `data-motion` with the current state: `running`, `paused`, or `reduced`.

## Accessibility

- The phrases are read once from visually hidden text. The moving copies are hidden from assistive technology.
- With reduced motion turned on, the banner does not move. It shows each phrase once, centered and wrapped to fit, and it starts or stops as soon as the setting changes.
- Moving text needs a way to stop it. Wire a control to `paused`, as the demo does.

## API reference

| Prop           | Type                | Default     | Description                                                                                                                             |
| -------------- | ------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `items`        | `readonly string[]` | Required    | Words or phrases to repeat. Blank entries are ignored.                                                                                  |
| `speed`        | `number`            | `80`        | Movement in pixels per second. A change eases from the current speed. Zero or negative values pause. Non-finite values use the default. |
| `direction`    | `"left" \| "right"` | `"right"`   | Direction of travel. The default moves left to right. A change slows the text through a stop and continues from where it is.            |
| `paused`       | `boolean`           | `false`     | Eases to a stop and holds the position. Clearing it eases back up to speed from the same place.                                         |
| `pauseOnHover` | `boolean`           | `false`     | Pauses while a mouse or pen pointer is over the banner. Touch does not trigger it.                                                      |
| `separator`    | `string`            | Pixel motif | Replaces the six-pixel motif with text. An empty string removes it.                                                                     |
| `className`    | `string`            | None        | Adds classes to the outer element.                                                                                                      |
| `style`        | `CSSProperties`     | None        | Changes background, color, font size, font family, or padding.                                                                          |
