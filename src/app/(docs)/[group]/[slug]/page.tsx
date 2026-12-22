import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AgentInstall } from "@/components/agent-install";
import { DocsToc } from "@/components/docs-toc";
import { getMDXComponents } from "@/components/mdx";
import { Badge } from "@/components/ui/badge";
import { catalog, getEntry, type CatalogEntry } from "@/lib/catalog";
import { entryMetadata } from "@/lib/entry-metadata";
import { docStructuredData, JsonLd } from "@/lib/seo";
import { source } from "@/lib/source";

import registry from "../../../../../registry.json";

// Blocks and components share this route. Next's dev server can corrupt its own manifest, and then fail on
// every page, when two dynamic routes are first opened at once.
export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.map(({ group, slug }) => ({ group, slug }));
}

export async function generateMetadata({ params }: PageProps<"/[group]/[slug]">): Promise<Metadata> {
  const { group, slug } = await params;
  const entry = getEntry(group, slug);
  if (!entry) notFound();
  return entryMetadata(entry);
}

// A block says what it is. A component's name already does, so it says what it is built with.
function badgesFor({ slug, kind }: CatalogEntry) {
  if (kind) return [kind, "React"];
  const item = registry.items.find(({ name }) => name === slug)!;
  const uses = (name: string) => item.dependencies?.some((spec) => spec.replace(/(.)@.*$/, "$1") === name);
  return ["React", uses("motion") && "Motion", uses("zod") && "Zod"].filter((badge) => badge !== false);
}

/** The documentation page of one registry item, whichever group it is in. */
export default async function Page({ params }: PageProps<"/[group]/[slug]">) {
  const { group, slug } = await params;
  const entry = getEntry(group, slug);
  const page = source.getPage([group, slug]);
  if (!entry || !page) notFound();

  const { title, description, href } = entry;
  const MDX = page.data.body;

  return (
    <article className="docs-article">
      <JsonLd data={docStructuredData({ title, description, path: href })} />
      <header>
        <div className="docs-page-meta">
          {badgesFor(entry).map((badge) => (
            <Badge key={badge} variant="outline">
              {badge}
            </Badge>
          ))}
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
        <AgentInstall name={slug} />
      </header>
      <DocsToc items={page.data.toc} />
      <div className="docs-article-body prose">
        <MDX components={getMDXComponents()} />
      </div>
    </article>
  );
}
