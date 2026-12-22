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
import menuGuide from "@/lib/menu-guide.json";
import { collectionStructuredData, JsonLd, pageMetadata } from "@/lib/seo";

const showcase = getCollection("showcase");

// In the same order as the Showcase list in collections.json.
const demos = [
  { slug: "particle-menu", Demo: ParticleMenuDemo },
  { slug: "letter-wheel", Demo: LetterWheelDemo },
  { slug: "stretch-rail", Demo: StretchRailDemo },
  { slug: "dust-menu", Demo: DustMenuDemo },
  { slug: "thread-index", Demo: ThreadIndexDemo },
  { slug: "section-rail", Demo: SectionRailDemo },
  { slug: "card-vortex", Demo: CardVortexDemo },
  { slug: "tidy-pile", Demo: TidyPileDemo },
  { slug: "film-reel", Demo: FilmReelDemo },
  { slug: "tick-dial", Demo: TickDialDemo },
  { slug: "page-slivers", Demo: PageSliversDemo },
  { slug: "flip-ring", Demo: FlipRingDemo },
];

export const metadata: Metadata = pageMetadata({
  title: `${showcase.entries.length} animated React menus with live demos`,
  description:
    "Try radial, circular, carousel and scroll navigation for React, each built around a single idea. Keyboard and touch support, and source you can edit.",
  path: showcase.path,
});

export default function ShowcasePage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData(showcase)} />
      <header>
        <p className="stipple-eyebrow">a1ui / Showcase</p>
        <h1 className="page-heading">Animated menus for React</h1>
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
      <section className="menu-guide" aria-labelledby="menu-guide">
        <h2 id="menu-guide">Which menu fits your page</h2>
        <dl>
          {menuGuide.map(({ need, slugs }) => (
            <div key={need}>
              <dt>{need}</dt>
              <dd>
                {slugs.map((slug) => {
                  const entry = showcase.entries.find((item) => item.slug === slug)!;
                  return (
                    <Link key={slug} href={entry.href}>
                      {entry.title}
                    </Link>
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="menu-guide" aria-labelledby="menu-basis">
        <h2 id="menu-basis">What sits under the motion</h2>
        <p>
          Every menu is made of real links, so it works with a keyboard, a screen reader and a touch screen.
          Under <code>prefers-reduced-motion</code> each one swaps its movement for a quieter version.
        </p>
        <p>
          The menus are written in TypeScript for React 19, Tailwind CSS 4 and Motion. The shadcn CLI copies
          the source into your project, where it is yours to edit under the MIT license. You can also{" "}
          <Link href="/agents">install one with your agent</Link>.
        </p>
      </section>
    </div>
  );
}
