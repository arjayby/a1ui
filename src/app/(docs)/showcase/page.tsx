import type { Metadata } from "next";
import Link from "next/link";

import { SectionRailDemo } from "@/components/block-demos";
import { FilmReelDemo } from "@/components/block-demos/film-reel-demo";
import { CardVortexDemo } from "@/components/block-demos/card-vortex-demo";
import { LetterWheelDemo } from "@/components/block-demos/letter-wheel-demo";
import { PageSliversDemo } from "@/components/block-demos/page-slivers-demo";
import { ParticleMenuDemo } from "@/components/block-demos/particle-menu-demo";
import { StretchRailDemo } from "@/components/block-demos/stretch-rail-demo";
import { DustMenuDemo } from "@/components/block-demos/dust-menu-demo";
import { ThreadIndexDemo } from "@/components/block-demos/thread-index-demo";
import { TidyPileDemo } from "@/components/block-demos/tidy-pile-demo";
import { TickDialDemo } from "@/components/block-demos/tick-dial-demo";
import { FlipRingDemo } from "@/components/block-demos/flip-ring-demo";
import { getCollection } from "@/lib/collections";
import { collectionStructuredData, JsonLd, pageMetadata } from "@/lib/seo";

const showcase = getCollection("showcase");

// Particle Menu comes first: a closed Card Vortex is one small button on an empty stage.
const demos = [
  { slug: "particle-menu", Demo: ParticleMenuDemo },
  { slug: "card-vortex", Demo: CardVortexDemo },
  { slug: "page-slivers", Demo: PageSliversDemo },
  { slug: "letter-wheel", Demo: LetterWheelDemo },
  { slug: "stretch-rail", Demo: StretchRailDemo },
  { slug: "dust-menu", Demo: DustMenuDemo },
  { slug: "thread-index", Demo: ThreadIndexDemo },
  { slug: "tidy-pile", Demo: TidyPileDemo },
  { slug: "film-reel", Demo: FilmReelDemo },
  { slug: "tick-dial", Demo: TickDialDemo },
  { slug: "flip-ring", Demo: FlipRingDemo },
  { slug: "section-rail", Demo: SectionRailDemo },
];

export const metadata: Metadata = pageMetadata({
  title: "Playful React navigation",
  description:
    "Card Vortex, Particle Menu and more navigation for React that people want to play with. Keyboard and touch support, installed as editable source.",
  path: showcase.path,
});

export default function ShowcasePage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData(showcase)} />
      <header>
        <p className="stipple-eyebrow">a1ui / Navigation</p>
        <h1 className="page-heading">{showcase.title}</h1>
        <p className="page-description">{showcase.description}</p>
      </header>
      {demos.map(({ slug, Demo }) => {
        const entry = showcase.entries.find((item) => item.slug === slug)!;
        return (
          <section key={slug} className="showcase-piece" aria-labelledby={`showcase-${slug}`}>
            <h2 id={`showcase-${slug}`}>
              <Link href={entry.href}>{entry.title}</Link>
            </h2>
            <p>{entry.description}</p>
            <Demo />
          </section>
        );
      })}
    </div>
  );
}
