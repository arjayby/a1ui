import Image from "next/image";

import { FilmReel, type FilmReelItem } from "@/registry/blocks/film-reel";

function ReelImage({ scene, eager = false, sizes }: { scene: string; eager?: boolean; sizes: string }) {
  return (
    <Image
      src={`/images/film-reel/${scene}.webp`}
      alt=""
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className="object-cover"
      draggable={false}
    />
  );
}

// A made-up photo series. Each frame links to its own plate on the page.
const plates = [
  { scene: "astral", title: "Orbit", meta: "Sky" },
  { scene: "sound-wave", title: "Resonance", meta: "Studio" },
  { scene: "porsche-garage", title: "Garage", meta: "Concrete" },
  { scene: "city", title: "Avenue", meta: "Fog" },
  { scene: "railway", title: "Platform", meta: "Steel" },
  { scene: "deep-ocean", title: "Depths", meta: "Water" },
  { scene: "airport-runway", title: "Runway", meta: "Morning" },
  { scene: "library", title: "Stacks", meta: "Timber" },
  { scene: "radio-telescope", title: "Listening", meta: "Desert" },
];

const startIndex = 3;

// On the block's own page the stage is above the fold and the first picture is the largest paint,
// so it loads eagerly. The rest wait until they are needed.
const items: FilmReelItem[] = plates.map(({ scene, title, meta }, index) => ({
  id: scene,
  title,
  meta,
  href: `#plate-${scene}`,
  image: <ReelImage scene={scene} eager={index === startIndex} sizes="(max-width: 640px) 100vw, 768px" />,
  thumbnail: <ReelImage scene={scene} sizes="120px" />,
}));

export function FilmReelDemo() {
  return (
    <>
      <div className="not-prose demo-frame overflow-hidden">
        <FilmReel items={items} initialIndex={startIndex} ariaLabel="Photo series" />
      </div>
      <p className="demo-caption text-center">
        Drag the film strip, or use the arrows. Press the frame in the gate, or the title, to open it.
      </p>
    </>
  );
}
