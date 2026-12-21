import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { TickDial, type TickDialItem } from "@/registry/blocks/tick-dial";

// Each label opens another block's docs. A block keeps the same picture in every demo.
const destinations: { id: string; title: string; meta: string; scene: DemoScene }[] = [
  { id: "card-vortex", title: "Card Vortex", meta: "Cards in a whirlpool", scene: "isola-bella" },
  { id: "particle-menu", title: "Particle Menu", meta: "Words made of particles", scene: "from-jerusalem" },
  { id: "page-slivers", title: "Page Slivers", meta: "Pages as thin slivers", scene: "hudson-river-scene" },
  { id: "letter-wheel", title: "Letter Wheel", meta: "An index on a wheel", scene: "bonneville-peaks" },
  {
    id: "stretch-rail",
    title: "Stretch Rail",
    meta: "A scrollbar that stretches",
    scene: "newburyport-meadows",
  },
  {
    id: "dust-menu",
    title: "Dust Menu",
    meta: "Letters that clear from dust",
    scene: "view-over-hallingdal",
  },
  { id: "thread-index", title: "Thread Index", meta: "Lists tied by strings", scene: "haverstraw-bay" },
  { id: "tidy-pile", title: "Tidy Pile", meta: "Cards to throw and tidy", scene: "chickadee-and-thistle" },
  { id: "section-rail", title: "Section Rail", meta: "Progress through a page", scene: "mount-starr-king" },
];

const items: TickDialItem[] = destinations.map(({ id, title, meta, scene }) => ({
  id,
  title,
  meta,
  href: `/blocks/${id}`,
  image: <DemoPicture scene={scene} sizes="(max-width: 640px) 100vw, 400px" />,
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
