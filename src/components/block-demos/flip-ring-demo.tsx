import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { FlipRing, type FlipRingItem } from "@/registry/blocks/flip-ring";

// Each card opens another block's docs. A block keeps the same picture in every demo.
const destinations: { id: string; title: string; scene: DemoScene }[] = [
  { id: "card-vortex", title: "Card Vortex", scene: "isola-bella" },
  { id: "particle-menu", title: "Particle Menu", scene: "from-jerusalem" },
  { id: "page-slivers", title: "Page Slivers", scene: "hudson-river-scene" },
  { id: "letter-wheel", title: "Letter Wheel", scene: "bonneville-peaks" },
  { id: "stretch-rail", title: "Stretch Rail", scene: "newburyport-meadows" },
  { id: "dust-menu", title: "Dust Menu", scene: "view-over-hallingdal" },
  { id: "thread-index", title: "Thread Index", scene: "haverstraw-bay" },
  { id: "tidy-pile", title: "Tidy Pile", scene: "chickadee-and-thistle" },
  { id: "section-rail", title: "Section Rail", scene: "mount-starr-king" },
  { id: "spiral-text", title: "Spiral Text", scene: "bonneville-sunrise" },
];

const items: FlipRingItem[] = destinations.map(({ id, title, scene }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  image: <DemoPicture scene={scene} sizes="200px" />,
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
