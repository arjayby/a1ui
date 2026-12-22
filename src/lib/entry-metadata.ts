import type { Metadata } from "next";

import type { CatalogEntry } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

// A one-line description leaves most of a search snippet empty, so short ones say what you get.
function snippet(description: string) {
  const full = `${description} Open source for React, installed as code you can edit.`;
  return full.length <= 160 ? full : description;
}

export function entryMetadata({ slug, group, href, title, description, kind }: CatalogEntry): Metadata {
  return pageMetadata({
    title: `${title} — ${kind ? `${kind} for React` : "Animated React component"}`,
    description: snippet(description),
    path: href,
    markdown: `/docs/${group}/${slug}.md`,
    image: {
      url: `/og/${group}/${slug}`,
      alt: kind
        ? `${title}: ${kind} for React, from a1ui`
        : `${title}, an animated React component from a1ui`,
    },
  });
}
