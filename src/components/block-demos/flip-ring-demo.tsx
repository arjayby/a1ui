import { FlipRing, type FlipRingItem } from "@/registry/blocks/flip-ring";

// Each card opens another block's docs. The patterns are the ones Page Slivers shows.
const destinations = [
  { id: "card-vortex", title: "Card Vortex", pattern: "solid" },
  { id: "particle-menu", title: "Particle Menu", pattern: "dots" },
  { id: "page-slivers", title: "Page Slivers", pattern: "stripes" },
  { id: "letter-wheel", title: "Letter Wheel", pattern: "gray" },
  { id: "stretch-rail", title: "Stretch Rail", pattern: "paper" },
  { id: "dust-menu", title: "Dust Menu", pattern: "checks" },
  { id: "thread-index", title: "Thread Index", pattern: "rules" },
  { id: "tidy-pile", title: "Tidy Pile", pattern: "steps" },
  { id: "section-rail", title: "Section Rail", pattern: "dots" },
  { id: "spiral-text", title: "Spiral Text", pattern: "stripes" },
];

const items: FlipRingItem[] = destinations.map(({ id, title, pattern }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  image: <span className="page-slivers-demo-page" data-pattern={pattern} />,
}));

export function FlipRingDemo() {
  return (
    <>
      <div className="not-prose demo-frame flip-ring-demo">
        <FlipRing items={items} ariaLabel="More blocks" className="h-full" />
      </div>
      <p className="demo-caption text-center">
        Scroll over the ring or drag it round. The card at the top opens another block.
      </p>
    </>
  );
}
