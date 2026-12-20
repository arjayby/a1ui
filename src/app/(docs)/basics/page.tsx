import type { Metadata } from "next";

import { AgentInstall } from "@/components/agent-install";
import { CatalogList } from "@/components/catalog-list";
import { getCollection } from "@/lib/collections";
import { collectionStructuredData, JsonLd, pageMetadata } from "@/lib/seo";

const collection = getCollection("basics");

export const metadata: Metadata = pageMetadata({
  title: "React components for production apps",
  description: `${collection.entries.length} animated React components for production apps, from forms and overlays to tabs and toasts. Built with Motion and Tailwind CSS, installed as editable source.`,
  path: collection.path,
});

export default function BasicsPage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData(collection)} />
      <header>
        <p className="stipple-eyebrow">a1ui / Everyday components</p>
        <h1 className="page-heading">{collection.title}</h1>
        <p className="page-description">{collection.description}</p>
        <AgentInstall kind="component" />
      </header>
      <CatalogList categories={collection.categories} />
    </div>
  );
}
