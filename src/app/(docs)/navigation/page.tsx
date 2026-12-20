import type { Metadata } from "next";
import Link from "next/link";

import { CardVortexDemo } from "@/components/block-demos/card-vortex-demo";
import { ParticleMenuDemo } from "@/components/block-demos/particle-menu-demo";
import { CatalogList } from "@/components/catalog-list";
import { navigation } from "@/lib/navigation-catalog";
import { collectionStructuredData, JsonLd, navigationGroup, pageMetadata } from "@/lib/seo";

const description = "Menus, reels and rails that are fun to use and still work as plain links and buttons.";

export const metadata: Metadata = pageMetadata({
  title: "Playful React navigation",
  description: `${navigation.length} navigation pieces for React, from Card Vortex and Particle Menu to tabs and breadcrumbs. Keyboard and touch support, installed as editable source.`,
  path: "/navigation",
});

export default function NavigationPage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData({ group: navigationGroup, description, items: navigation })} />
      <header>
        <p className="stipple-eyebrow">a1ui / Navigation</p>
        <h1 className="page-heading">Navigation</h1>
        <p className="page-description">{description}</p>
      </header>

      {/* Particle Menu first: a closed Card Vortex is one small button on an empty stage. */}
      <section className="navigation-feature" aria-labelledby="feature-particle-menu">
        <h2 id="feature-particle-menu">
          <Link href="/blocks/particle-menu">Particle Menu</Link>
        </h2>
        <ParticleMenuDemo />
      </section>
      <section className="navigation-feature" aria-labelledby="feature-card-vortex">
        <h2 id="feature-card-vortex">
          <Link href="/blocks/card-vortex">Card Vortex</Link>
        </h2>
        <CardVortexDemo />
      </section>

      <CatalogList items={navigation} />
    </div>
  );
}
