import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { TidyPile, type TidyPileItem } from "@/registry/blocks/tidy-pile";

// Each card opens another block's docs. A block keeps the same picture in every demo.
const destinations: { id: string; title: string; scene: DemoScene }[] = [
  { id: "card-vortex", title: "Card Vortex", scene: "isola-bella" },
  { id: "particle-menu", title: "Particle Menu", scene: "from-jerusalem" },
  { id: "page-slivers", title: "Page Slivers", scene: "hudson-river-scene" },
  { id: "letter-wheel", title: "Letter Wheel", scene: "bonneville-peaks" },
  { id: "dust-menu", title: "Dust Menu", scene: "view-over-hallingdal" },
  { id: "thread-index", title: "Thread Index", scene: "haverstraw-bay" },
  { id: "film-reel", title: "Film Reel", scene: "an-incident-of-whaling" },
  { id: "stretch-rail", title: "Stretch Rail", scene: "newburyport-meadows" },
];

const items: TidyPileItem[] = destinations.map(({ id, title, scene }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  image: <DemoPicture scene={scene} sizes="200px" />,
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
