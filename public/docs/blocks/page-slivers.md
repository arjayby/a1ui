# Page Slivers

Expanding image menu for React. A row of pages cut into slivers that widen under the pointer, until the one you choose opens to fill the frame.

See [agent setup instructions](http://localhost:3000/llms.txt) before installation. Import paths in examples assume the @/components/blocks path; adapt them to the target project's components.json.

## Demo

[Interactive preview](http://localhost:3000/blocks/page-slivers)

## Installation

Choose the command for the target project's package manager. Run it from that project's directory.

```text
npm: npx shadcn@latest add http://localhost:3000/r/page-slivers.json --yes
pnpm: pnpm dlx shadcn@latest add http://localhost:3000/r/page-slivers.json --yes
yarn: yarn dlx shadcn@latest add http://localhost:3000/r/page-slivers.json --yes
bun: bunx --bun shadcn@latest add http://localhost:3000/r/page-slivers.json --yes
```

## Dependencies

- `motion`

## Code


### Usage

```tsx
import { PageSlivers } from "@/components/blocks/page-slivers";

const pages = [
  { id: "hades", title: "Hades", href: "/work/hades", page: <img src="/work/hades.jpg" alt="" /> },
  { id: "raus", title: "Raus", href: "/work/raus", page: <img src="/work/raus.jpg" alt="" /> },
  { id: "hiro", title: "Hiro", href: "/work/hiro", page: <img src="/work/hiro.jpg" alt="" /> },
  { id: "dance", title: "Dance", href: "/work/dance", page: <img src="/work/dance.jpg" alt="" /> },
  { id: "about", title: "About", href: "/about", page: <p className="text-8xl">About</p> },
];

export function Work() {
  return <PageSlivers items={pages} ariaLabel="Selected work" className="h-dvh" />;
}
```


### Source
[Complete source and dependencies](http://localhost:3000/r/page-slivers.json). Each file's content is embedded in the registry JSON.



## Behaviour

- **Slivers.** Each page is laid out at the size of the whole frame and shows through its sliver from the middle. Widening a sliver uncovers more of the page; nothing inside it is scaled or laid out again.
- **Lens.** The row widens under the pointer like a fisheye lens. The point under the pointer stays where it is, so the sliver you aim at never moves away. On a touch screen, drag a finger across the row; dragging up or down still scrolls the page.
- **Opening.** Choosing a page opens its sliver to the full frame and then follows the link. Press Escape on the way to take it back, or choose another and the opening slides over to it. A click with a modifier key, or on an item with a `target`, goes to the browser untouched.
- **Client-side routing.** Pass `onNavigate` to use your router, for example `onNavigate={({ href }) => router.push(href)}` in Next.js.

## Accessibility

- The row is a `nav` named by `ariaLabel`, with a list of links named by their titles. The pages inside the slivers are hidden from screen readers.
- Keyboard focus puts the lens on the focused sliver and Enter follows its link, both at once and without animation.
- Keep links, buttons and other controls out of `page`: it sits inside a link.
- Under `prefers-reduced-motion`, the slivers keep their widths, the title under the pointer is highlighted instead, and links open at once.

## API reference

| Prop         | Type                              | Default   | Description                                                                  |
| ------------ | --------------------------------- | --------- | ---------------------------------------------------------------------------- |
| `items`      | `PageSliversItem[]`               | Required  | The pages, in order.                                                         |
| `lens`       | `number`                          | `4`       | How many times wider the row gets right under the pointer. `1` turns it off. |
| `onNavigate` | `(item: PageSliversItem) => void` | —         | Goes to the page instead of the browser, once its sliver fills the frame.    |
| `ariaLabel`  | `string`                          | `"Pages"` | Accessible name for the navigation.                                          |
| `className`  | `string`                          | —         | Classes for the frame. Set its height here; the default is `h-96`.           |

The component also accepts the other native `nav` attributes.

### PageSliversItem

| Field    | Type        | Description                                        |
| -------- | ----------- | -------------------------------------------------- |
| `id`     | `string`    | Unique key.                                        |
| `title`  | `string`    | The link's name, set along the side of the sliver. |
| `href`   | `string`    | Where the link goes.                               |
| `page`   | `ReactNode` | Optional. What shows through the sliver.           |
| `target` | `string`    | Optional link target.                              |
| `rel`    | `string`    | Optional link `rel`.                               |
