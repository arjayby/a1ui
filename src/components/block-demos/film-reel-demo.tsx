import type { CSSProperties } from "react";

import { DemoPicture, type DemoScene } from "@/components/block-demos/demo-picture";
import { FilmReel, type FilmReelItem } from "@/registry/blocks/film-reel";

// Nineteenth and early twentieth century landscapes. Each frame links to its own plate on the page.
const plates: { scene: DemoScene; title: string; meta: string }[] = [
  { scene: "isola-bella", title: "Isola Bella", meta: "Gifford, 1871" },
  { scene: "view-over-hallingdal", title: "Hallingdal", meta: "Dahl, 1844" },
  { scene: "from-jerusalem", title: "From Jerusalem", meta: "Sargent, 1905–6" },
  { scene: "hudson-river-scene", title: "Hudson River", meta: "Kensett, 1857" },
  { scene: "mount-starr-king", title: "Mount Starr King", meta: "Bierstadt, 1866" },
  { scene: "haverstraw-bay", title: "Haverstraw Bay", meta: "Gifford, 1868" },
  { scene: "an-incident-of-whaling", title: "Whaling", meta: "Bradford, 1880s" },
  { scene: "newburyport-meadows", title: "Newburyport", meta: "Heade, c. 1876–81" },
  { scene: "view-near-newport", title: "Near Newport", meta: "Kensett, 1860s" },
];

const startIndex = 3;

// On the block's own page the stage is above the fold and the first picture is the largest paint,
// so it loads eagerly. The rest wait until they are needed.
const items: FilmReelItem[] = plates.map(({ scene, title, meta }, index) => ({
  id: scene,
  title,
  meta,
  href: `#plate-${scene}`,
  image: <DemoPicture scene={scene} eager={index === startIndex} sizes="(max-width: 640px) 100vw, 768px" />,
  thumbnail: <DemoPicture scene={scene} sizes="120px" />,
}));

// The paintings are dark where the artist and year sit, so that line takes the full ink.
const theme = { "--film-reel-muted": "var(--foreground)" } as CSSProperties;

export function FilmReelDemo() {
  return (
    <>
      <div className="not-prose demo-frame overflow-hidden">
        <FilmReel items={items} initialIndex={startIndex} ariaLabel="Landscape paintings" style={theme} />
      </div>
      <p className="demo-caption text-center">
        Drag the film strip, or use the arrows. Press the frame in the gate, or the title, to open it.
      </p>
    </>
  );
}
