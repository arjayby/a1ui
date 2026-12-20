import { TickDial, type TickDialItem } from "@/registry/blocks/tick-dial";

// Each label opens another block's docs. The pictures are dotted patterns drawn in CSS.
const destinations = [
  { id: "card-vortex", title: "Card Vortex", meta: "Cards in a whirlpool", pattern: "halftone" },
  { id: "particle-menu", title: "Particle Menu", meta: "Words made of particles", pattern: "dots" },
  { id: "page-slivers", title: "Page Slivers", meta: "Pages as thin slivers", pattern: "stripes" },
  { id: "letter-wheel", title: "Letter Wheel", meta: "An index on a wheel", pattern: "rings" },
  { id: "stretch-rail", title: "Stretch Rail", meta: "A scrollbar that stretches", pattern: "rules" },
  { id: "dust-menu", title: "Dust Menu", meta: "Letters that clear from dust", pattern: "fade" },
  { id: "thread-index", title: "Thread Index", meta: "Lists tied by strings", pattern: "checks" },
  { id: "tidy-pile", title: "Tidy Pile", meta: "Cards to throw and tidy", pattern: "steps" },
  { id: "section-rail", title: "Section Rail", meta: "Progress through a page", pattern: "grain" },
];

const items: TickDialItem[] = destinations.map(({ id, title, meta, pattern }) => ({
  id,
  title,
  meta,
  href: `/blocks/${id}`,
  image: <span className="tick-dial-demo-picture" data-pattern={pattern} />,
}));

export function TickDialDemo() {
  return (
    <>
      <div className="not-prose demo-frame tick-dial-demo">
        <TickDial items={items} defaultIndex={3} ariaLabel="More blocks" className="h-full" />
      </div>
      <p className="demo-caption text-center">
        Scroll, drag or use the arrow keys to turn the dial. Press the level label to open it.
      </p>
    </>
  );
}
