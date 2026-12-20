import type { Metadata } from "next";

import { AgentInstall } from "@/components/agent-install";

import { CatalogList } from "@/components/catalog-list";
import { blocks } from "@/lib/block-catalog";
import { blocksGroup, collectionStructuredData, JsonLd, pageMetadata } from "@/lib/seo";

const description =
  "Ready-made React compositions: playful navigation first, then text, ASCII and status pieces.";

export const metadata: Metadata = pageMetadata({
  title: "Animated React blocks",
  description: `${blocks.length} ready-made animated React blocks, from playful navigation to text effects and ASCII art, installed as editable source.`,
  path: "/blocks",
});

export default function BlocksPage() {
  return (
    <div className="page-frame">
      <JsonLd data={collectionStructuredData({ group: blocksGroup, description, items: blocks })} />
      <header>
        <p className="stipple-eyebrow">a1ui / Block library</p>
        <h1 className="page-heading">Blocks</h1>
        <p className="page-description">{description}</p>
        <AgentInstall />
      </header>

      <CatalogList group="blocks" items={blocks} />
    </div>
  );
}
