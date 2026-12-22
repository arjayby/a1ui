import type { Metadata } from "next";

import { getBlock } from "@/lib/block-catalog";
import { pageMetadata } from "@/lib/seo";
import { source } from "@/lib/source";

// A component page's title and description come from its MDX front matter, the same text the
// page shows under its heading, so the search snippet always starts with what is on the page.
export function getComponentDoc(slug: string) {
  const page = source.getPage(["components", slug]);
  if (!page) throw new Error(`Missing component docs: content/docs/components/${slug}.mdx`);
  return { title: page.data.title, description: page.data.description ?? "" };
}

// A one-line description leaves most of a search snippet empty, so short ones say what you get.
function snippet(description: string) {
  const full = `${description} Open source for React, installed as code you can edit.`;
  return full.length <= 160 ? full : description;
}

export function componentMetadata(slug: string): Metadata {
  const { title, description } = getComponentDoc(slug);
  return pageMetadata({
    title: `${title} — Animated React component`,
    description: snippet(description),
    path: `/components/${slug}`,
    markdown: `/docs/components/${slug}.md`,
    image: { url: `/og/components/${slug}`, alt: `${title}, an animated React component from a1ui` },
  });
}

export function blockMetadata(slug: string): Metadata | undefined {
  const block = getBlock(slug);
  if (!block) return undefined;
  return pageMetadata({
    title: `${block.title} — ${block.kind} for React`,
    description: snippet(block.description),
    path: `/blocks/${block.slug}`,
    markdown: `/docs/blocks/${block.slug}.md`,
    image: { url: `/og/blocks/${block.slug}`, alt: `${block.title}: ${block.kind} for React, from a1ui` },
  });
}
