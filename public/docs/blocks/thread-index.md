# Thread Index

Animated link index for React. Two lists tied together by strings that ring when the pointer runs across them and show what belongs to what.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/thread-index)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/thread-index.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/thread-index.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/thread-index.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/thread-index.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { ThreadIndex } from "@/components/blocks/thread-index";

const projects = [
  { id: "hades", label: "Hades", href: "/work/hades" },
  { id: "raus", label: "Raus", href: "/work/raus" },
  { id: "hiro", label: "Hiro", href: "/work/hiro" },
];

const topics = [
  { id: "identity", label: "Identity", href: "/topics/identity" },
  { id: "type", label: "Type", href: "/topics/type" },
  { id: "web", label: "Web", href: "/topics/web" },
];

export function WorkIndex() {
  return (
    <ThreadIndex
      from={projects}
      to={topics}
      threads={[
        ["hades", "identity"],
        ["hades", "web"],
        ["raus", "type"],
        ["hiro", "type"],
        ["hiro", "web"],
      ]}
      fromLabel="Projects"
      toLabel="Topics"
      ariaLabel="Work index"
    />
  );
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/thread-index.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Strumming.** A string catches on the pointer that crosses it and stretches with it. Pulled too far it slips off and rings until it is still. Strings give more in the middle than near their ends.
- **Pointing.** Point at a label and its strings darken and ring, along with the labels at the other end. Everything else steps back.
- **Layout.** Both lists are as tall as the longer one, and the shorter one spreads out to match. The strings start and end at the labels themselves and follow them when the size changes.
- **Touch.** Holding a finger on a label lights up its strings. A tap follows the link.

## Accessibility

- The index is a `nav` named by `ariaLabel`, with two lists named by `fromLabel` and `toLabel`.
- Each label is described by what it is tied to, for example "Tied to Type, Web". Pass `describe` to change or translate the sentence. The strings are hidden from screen readers.
- Keyboard focus on a link lights up its strings at once, without ringing them.
- A label without an `href` is plain text and can't take focus. Give both sides links if each should be reachable by keyboard.
- Under `prefers-reduced-motion`, the strings stay straight and still. Pointing at a label still shows what it is tied to.

## API reference

| Prop        | Type                           | Default               | Description                                                                    |
| ----------- | ------------------------------ | --------------------- | ------------------------------------------------------------------------------ |
| `from`      | `ThreadIndexItem[]`            | Required              | The list on the left.                                                          |
| `to`        | `ThreadIndexItem[]`            | Required              | The list on the right.                                                         |
| `threads`   | `[from: string, to: string][]` | Required              | Pairs of a left `id` and a right `id`. Pairs with an unknown `id` are skipped. |
| `fromLabel` | `string`                       | —                     | Accessible name for the left list.                                             |
| `toLabel`   | `string`                       | —                     | Accessible name for the right list.                                            |
| `describe`  | `(labels: string[]) => string` | `"Tied to " + labels` | What a screen reader hears about the threads of a label.                       |
| `ariaLabel` | `string`                       | `"Index"`             | Accessible name for the navigation.                                            |
| `className` | `string`                       | —                     | Classes for the index. Set its text size and width here.                       |

The component also accepts the other native `nav` attributes.

### ThreadIndexItem

| Field    | Type     | Description                         |
| -------- | -------- | ----------------------------------- |
| `id`     | `string` | Unique within its list.             |
| `label`  | `string` | The name at the end of the strings. |
| `href`   | `string` | Optional. Where the label links to. |
| `target` | `string` | Optional link target.               |
| `rel`    | `string` | Optional link `rel`.                |
