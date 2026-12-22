# Wind Text

Interactive text effect for React. Letters made of short threads that hang, stream and swing in a wind you can stir with the pointer.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/wind-text)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/wind-text.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/wind-text.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/wind-text.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/wind-text.json --yes
```

## Dependencies

- `clsx`
- `motion`

## Code


### Usage

```tsx
"use client";

import { useState } from "react";
import { WindText } from "@/components/blocks/wind-text";

export function Headline() {
  const [blowing, setBlowing] = useState(true);

  return (
    <div className="flex flex-col items-center gap-4">
      <h1 className="text-center text-8xl font-semibold">
        <WindText text="Hold on to your hat" wind={blowing ? 0.5 : 0} direction={-12} />
      </h1>
      <button type="button" onClick={() => setBlowing((current) => !current)} aria-pressed={!blowing}>
        {blowing ? "Still the air" : "Let it blow"}
      </button>
    </div>
  );
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/wind-text.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Threads.** The letters are read from the text as the browser set it, in whatever font it uses, and a thread is tied wherever a letter has ink. Each thread is two small pendulums end to end, so a gust runs down it and the tip swings past before it settles.
- **Wind.** Gusts travel across the words the way the wind blows. A new `wind` or `direction` starts from the air as it is: the wind drops, turns, and picks up again. At `wind={0}` the threads swing to rest and hang.
- **Pointer.** Moving across the letters drags the threads along, harder the faster you go. A press sends a ring of air outward from that point. Neither waits for the last one to finish.
- **Touch.** A finger stirs the threads too. Dragging up or down still scrolls the page.
- **New text.** Changed text starts as dots and lets its threads out, in the wind that was already blowing.
- **Size.** Set the type at 48px or larger and keep it to a few words. Text under about 32px, or too long to draw in 8,000 threads, stays solid type.
- **Performance.** All the threads are one shape on a canvas, drawn once a frame. Nothing runs offscreen, or once the threads have come to rest in still air.

## Accessibility

- The real text stays on the page under the threads, so it can be read out, searched, selected and copied. It is also what shows before the script loads.
- The wind blows for longer than five seconds, so give it a visible pause control that sets `wind` to `0` (WCAG 2.2.2).
- Under `prefers-reduced-motion`, the threads are bent by the wind but hold still, and the pointer does not move them.
- Readers who ask for more contrast, and forced colors, get solid letters.

## API reference

| Prop          | Type      | Default  | Description                                                                                      |
| ------------- | --------- | -------- | ------------------------------------------------------------------------------------------------ |
| `text`        | `string`  | Required | The words. They wrap like any other text.                                                        |
| `wind`        | `number`  | `0.5`    | How hard it blows, from `0` to `1`. At `0` the air is still.                                     |
| `direction`   | `number`  | `0`      | Where the wind blows to, in degrees clockwise. `0` is right, `90` is down.                       |
| `length`      | `number`  | `0.24`   | Length of a thread, in multiples of the text size. The block keeps this much room on every side. |
| `spacing`     | `number`  | `0.05`   | Distance between threads, in multiples of the text size. Lower is finer.                         |
| `interactive` | `boolean` | `true`   | Lets the pointer stir the threads and a press blow them outward.                                 |
| `className`   | `string`  | —        | Classes for the block. Font, size, weight and color come from here or from its parent.           |

The component also accepts the other native `span` attributes.
