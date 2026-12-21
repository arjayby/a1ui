"use client";

import { useRouter } from "next/navigation";

import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { PageSlivers, type PageSliversItem } from "@/registry/blocks/page-slivers";

// Each page opens another block's docs. A block keeps the same picture in every demo.
const destinations: { id: string; title: string; scene: DemoScene }[] = [
  { id: "card-vortex", title: "Card Vortex", scene: "isola-bella" },
  { id: "particle-menu", title: "Particle Menu", scene: "from-jerusalem" },
  { id: "letter-wheel", title: "Letter Wheel", scene: "bonneville-peaks" },
  { id: "stretch-rail", title: "Stretch Rail", scene: "newburyport-meadows" },
  { id: "film-reel", title: "Film Reel", scene: "an-incident-of-whaling" },
  { id: "section-rail", title: "Section Rail", scene: "mount-starr-king" },
  { id: "spiral-text", title: "Spiral Text", scene: "bonneville-sunrise" },
  { id: "text-banner", title: "Text Banner", scene: "view-near-newport" },
];

const items: PageSliversItem[] = destinations.map(({ id, title, scene }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  page: (
    <span className="page-slivers-demo-page">
      <DemoPicture scene={scene} sizes="(max-width: 640px) 100vw, 768px" />
      <span>{title}</span>
    </span>
  ),
}));

export function PageSliversDemo() {
  const router = useRouter();
  return (
    <>
      <div className="not-prose demo-frame">
        <PageSlivers
          items={items}
          ariaLabel="More blocks"
          className="page-slivers-demo"
          onNavigate={({ href }) => router.push(href)}
        />
      </div>
      <p className="demo-caption text-center">
        Move or drag across the pages. Choose one to open it: each is a link to another block.
      </p>
    </>
  );
}
