import type { Metadata } from "next";

import { AgentInstall } from "@/components/agent-install";
import { CatalogList } from "@/components/catalog-list";
import { getCollection } from "@/lib/collections";
import { collectionStructuredData, JsonLd, pageMetadata } from "@/lib/seo";

const collection = getCollection("extras");

export const metadata: Metadata = pageMetadata({
  title: "React text effects and ASCII art",
  description: `${collection.entries.length} decorative React blocks, from text effects to interactive ASCII art, installed as editable source.`,
  path: collection.path,
});

export default function ExtrasPage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData(collection)} />
      <header>
        <p className="stipple-eyebrow">a1ui / Decoration</p>
        <h1 className="page-heading">{collection.title}</h1>
        <p className="page-description">{collection.description}</p>
        <AgentInstall />
      </header>
      <CatalogList categories={collection.categories} />
    </div>
  );
}
