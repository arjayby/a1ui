import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { Button } from "@/components/ui/button";
import { CardVortex, type CardVortexItem } from "@/registry/blocks/card-vortex";

// Each card opens another block's page.
const destinations: { id: string; title: string; scene: DemoScene }[] = [
  { id: "film-reel", title: "Film Reel", scene: "an-incident-of-whaling" },
  { id: "ascii-lens", title: "ASCII Lens", scene: "chickadee-and-thistle" },
  { id: "particle-menu", title: "Particle Menu", scene: "from-jerusalem" },
  { id: "section-rail", title: "Section Rail", scene: "mount-starr-king" },
  { id: "shape-flow", title: "Shape Flow", scene: "isola-bella" },
  { id: "spiral-text", title: "Spiral Text", scene: "bonneville-sunrise" },
  { id: "task-steps", title: "Task Steps", scene: "bonneville-peaks" },
  { id: "text-banner", title: "Text Banner", scene: "view-near-newport" },
];

const items: CardVortexItem[] = destinations.map(({ id, title, scene }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  image: <DemoPicture scene={scene} sizes="200px" />,
}));

export function CardVortexDemo() {
  return (
    <>
      <div className="not-prose demo-frame card-vortex-demo-stage" data-card-vortex-boundary="">
        <CardVortex items={items} ariaLabel="More blocks">
          <Button variant="outline">Blocks</Button>
        </CardVortex>
      </div>
      <p className="demo-caption text-center">
        Hover, focus or tap the button. Each card is a link to another block.
      </p>
    </>
  );
}
