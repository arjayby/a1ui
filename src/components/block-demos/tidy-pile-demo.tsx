import { TidyPile, type TidyPileItem } from "@/registry/blocks/tidy-pile";

// Each card opens another block's docs. The patterns are the ones Page Slivers shows.
const destinations = [
  { id: "card-vortex", title: "Card Vortex", pattern: "solid" },
  { id: "particle-menu", title: "Particle Menu", pattern: "dots" },
  { id: "page-slivers", title: "Page Slivers", pattern: "stripes" },
  { id: "letter-wheel", title: "Letter Wheel", pattern: "gray" },
  { id: "dust-menu", title: "Dust Menu", pattern: "checks" },
  { id: "thread-index", title: "Thread Index", pattern: "rules" },
  { id: "film-reel", title: "Film Reel", pattern: "steps" },
  { id: "stretch-rail", title: "Stretch Rail", pattern: "paper" },
];

const items: TidyPileItem[] = destinations.map(({ id, title, pattern }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  image: <span className="page-slivers-demo-page" data-pattern={pattern} />,
}));

export function TidyPileDemo() {
  return (
    <>
      <div className="not-prose demo-frame tidy-pile-demo">
        <TidyPile items={items} ariaLabel="More blocks" className="h-full" />
      </div>
      <p className="demo-caption text-center">
        Throw the cards around, or tidy them into rows. Each card is a link to another block.
      </p>
    </>
  );
}
