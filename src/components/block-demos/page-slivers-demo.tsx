"use client";

import { useRouter } from "next/navigation";

import { PageSlivers, type PageSliversItem } from "@/registry/blocks/page-slivers";

// Each page opens another block's docs. The patterns keep neighbors apart in one ink.
const destinations = [
  { id: "card-vortex", title: "Card Vortex", pattern: "solid" },
  { id: "particle-menu", title: "Particle Menu", pattern: "dots" },
  { id: "letter-wheel", title: "Letter Wheel", pattern: "gray" },
  { id: "stretch-rail", title: "Stretch Rail", pattern: "stripes" },
  { id: "film-reel", title: "Film Reel", pattern: "steps" },
  { id: "section-rail", title: "Section Rail", pattern: "rules" },
  { id: "spiral-text", title: "Spiral Text", pattern: "checks" },
  { id: "text-banner", title: "Text Banner", pattern: "paper" },
];

const items: PageSliversItem[] = destinations.map(({ id, title, pattern }) => ({
  id,
  title,
  href: `/blocks/${id}`,
  page: (
    <span className="page-slivers-demo-page" data-pattern={pattern}>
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
