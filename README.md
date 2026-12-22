# a1ui

**A collection of animated menus for React.** Open source, with real links, keyboard and touch support, and source you own.

[Website](https://ui.arjayby1.xyz) · [Showcase](https://ui.arjayby1.xyz/showcase) · [Basics](https://ui.arjayby1.xyz/basics) · [Extras](https://ui.arjayby1.xyz/extras) · [For agents](https://ui.arjayby1.xyz/agents)

[![The a1ui homepage: a menu of dotted symbols that scatter under the pointer, and a ring of live preview cards that fans out around them](./.github/demo.gif)](https://ui.arjayby1.xyz)

## What's inside

**[Showcase](https://ui.arjayby1.xyz/showcase)**: animated menus for React. The homepage menu above is Particle Menu and Card Vortex together.

- [Particle Menu](https://ui.arjayby1.xyz/blocks/particle-menu): grainy symbols that scatter around the pointer and spring back into place.
- [Letter Wheel](https://ui.arjayby1.xyz/blocks/letter-wheel): a ring of letters that turns with a long list, and scrolls it when you spin it.
- [Stretch Rail](https://ui.arjayby1.xyz/blocks/stretch-rail): a scrollbar of dotted shapes that stretch where you are on the page.
- [Dust Menu](https://ui.arjayby1.xyz/blocks/dust-menu): words made of dust that clear into letters around the pointer.
- [Thread Index](https://ui.arjayby1.xyz/blocks/thread-index): two lists tied together by strings you can strum.
- [Section Rail](https://ui.arjayby1.xyz/blocks/section-rail): a compact rail that tracks progress through a page.
- [Card Vortex](https://ui.arjayby1.xyz/blocks/card-vortex): a ring of link cards that fans out from any element on hover, focus or tap.
- [Tidy Pile](https://ui.arjayby1.xyz/blocks/tidy-pile): a heap of link cards to throw around, and tidy into rows with one press.
- [Film Reel](https://ui.arjayby1.xyz/blocks/film-reel): a strip of frames that curls around a drum under a full-frame stage.
- [Tick Dial](https://ui.arjayby1.xyz/blocks/tick-dial): a dial of links that clicks round one item at a time, with each item's picture beside it.
- [Page Slivers](https://ui.arjayby1.xyz/blocks/page-slivers): a row of pages cut into slivers that widen under the pointer and open when you choose one.
- [Flip Ring](https://ui.arjayby1.xyz/blocks/flip-ring): a ring of link cards that flip over as you spin it, with the one on top open.

**[Basics](https://ui.arjayby1.xyz/basics)**: the everyday pieces, ready for a production app. Tabs, menus, forms, overlays, toasts and more.

**[Extras](https://ui.arjayby1.xyz/extras)**: text effects and ASCII art, for when a page needs decoration.

## Install

Add a piece to a React 19, TypeScript and Tailwind CSS 4 project with the shadcn CLI:

```bash
pnpm dlx shadcn@latest add https://ui.arjayby1.xyz/r/card-vortex.json
```

Replace `card-vortex` with any name in the catalog. Blocks are added to `src/components/blocks` and components to `src/components/animated`, and the source is yours to edit.

```tsx
import { CardVortex } from "@/components/blocks/card-vortex";

const work = [
  { id: "hades", title: "Hades", href: "/work/hades", image: <img src="/work/hades.jpg" alt="" /> },
  { id: "raus", title: "Raus", href: "/work/raus", image: <img src="/work/raus.jpg" alt="" /> },
  { id: "hiro", title: "Hiro", href: "/work/hiro", image: <img src="/work/hiro.jpg" alt="" /> },
];

export function WorkLink() {
  return (
    <CardVortex items={work} ariaLabel="Selected work">
      <a href="/work">Work</a>
    </CardVortex>
  );
}
```

To install with a coding agent, use **Copy prompt for agent** on any page, or point the agent to [llms.txt](https://ui.arjayby1.xyz/llms.txt).

## Run locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The site is styled with the Stipple design system: see [DESIGN.md](./DESIGN.md) for its rules and tokens, and the [Stipple integration reference](./docs/stipple/README.md) for source status and component APIs.

To try a local build of the registry in another project, install from `http://localhost:3000/r/<name>.json`.

## Work on the registry

Source lives in `src/registry`, metadata in `registry.json` and documentation in `content/docs`. To add an item:

1. Write the source in `src/registry/blocks` or `src/registry/components`.
2. Describe it in `registry.json`. Its title and description are used everywhere, including its own page.
3. Write `content/docs/<group>/<name>.mdx`.
4. Add its demo to `src/components/demos.tsx` and its slug to `src/lib/collections.json`.

The pages, the Showcase, share images and tests follow from those. A Showcase piece also needs a line in `src/lib/menu-guide.json` and in the list above; the tests say so if one is missing. Published source may only use Tailwind and shadcn's own colors: give any other variable a fallback, as in `var(--status-success,#15803d)`.

`public/r`, `public/docs` and `public/llms.txt` are generated and not committed.

```bash
pnpm registry:validate
pnpm registry:build
pnpm test
pnpm typecheck
pnpm lint
pnpm build
```

`pnpm dev` and `pnpm build` generate the registry and agent guides. Run `pnpm registry:build` after changing registry content while the dev server is running. Use `pnpm test:e2e` for browser tests and `pnpm test:consumer` to verify installation in a separate Next.js app.

Before deploying, set `NEXT_PUBLIC_SITE_URL` to the site's public origin and run `pnpm build`. This sets the public URLs used in install commands, copied prompts, registry metadata, canonical URLs, the sitemap, and share cards. On Vercel, the project's production domain is used when the variable is unset.

## Credits

Some pieces are inspired by designs found online.

## License

The project source is MIT licensed. Bundled fonts use the SIL Open Font License 1.1. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
