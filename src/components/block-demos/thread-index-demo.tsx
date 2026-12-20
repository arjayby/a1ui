import { ThreadIndex, type ThreadIndexItem } from "@/registry/blocks/thread-index";

const needs: ThreadIndexItem[] = [
  { id: "menu", label: "Main menu" },
  { id: "portfolio", label: "Portfolio" },
  { id: "gallery", label: "Gallery" },
  { id: "directory", label: "Directory" },
  { id: "essay", label: "Essay" },
  { id: "docs", label: "Documentation" },
];

const pieces: ThreadIndexItem[] = [
  { id: "particle-menu", label: "Particle Menu" },
  { id: "dust-menu", label: "Dust Menu" },
  { id: "card-vortex", label: "Card Vortex" },
  { id: "page-slivers", label: "Page Slivers" },
  { id: "film-reel", label: "Film Reel" },
  { id: "letter-wheel", label: "Letter Wheel" },
  { id: "stretch-rail", label: "Stretch Rail" },
  { id: "section-rail", label: "Section Rail" },
].map((piece) => ({ ...piece, href: `/blocks/${piece.id}` }));

const threads = [
  ["menu", "particle-menu"],
  ["menu", "dust-menu"],
  ["menu", "card-vortex"],
  ["portfolio", "dust-menu"],
  ["portfolio", "card-vortex"],
  ["portfolio", "page-slivers"],
  ["gallery", "page-slivers"],
  ["gallery", "film-reel"],
  ["directory", "letter-wheel"],
  ["directory", "film-reel"],
  ["essay", "stretch-rail"],
  ["essay", "section-rail"],
  ["docs", "letter-wheel"],
  ["docs", "section-rail"],
] as const;

export function ThreadIndexDemo() {
  return (
    <>
      <div className="not-prose demo-frame thread-index-demo">
        <ThreadIndex
          from={needs}
          to={pieces}
          threads={threads}
          fromLabel="What you are building"
          toLabel="Pieces that suit it"
          ariaLabel="Find a piece"
        />
      </div>
      <p className="demo-caption text-center">
        Run the pointer across the strings. Point at a name to see what it is tied to.
      </p>
    </>
  );
}
