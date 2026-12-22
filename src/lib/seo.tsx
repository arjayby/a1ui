import type { Metadata } from "next";

import { getCollectionOf, type Collection } from "@/lib/collections";
import { getSiteUrl } from "@/lib/site-url.mjs";

export const siteName = "a1ui";
export const siteTagline = "A collection of animated menus for React";
export const siteTitle = `${siteTagline} | ${siteName}`;
export const siteDescription =
  "An open-source collection of animated menus for React, each built around a single idea. Real links, keyboard and touch support, and source you own.";
export const siteKeywords = [
  "animated menu",
  "React menu component",
  "animated navigation",
  "radial menu",
  "circular menu",
  "portfolio navigation",
  "Motion for React",
  "Tailwind CSS",
  "shadcn registry",
];
export const siteUrl = getSiteUrl();
export const repositoryUrl = "https://github.com/arjayby/a1ui";
export const author = { name: "Arjay Bayona", url: "https://github.com/arjayby" };

export function absoluteUrl(path: string) {
  return new URL(path, siteUrl).toString();
}

// Setting openGraph on a page replaces the layout's openGraph object instead of merging with it,
// so every page builds the whole object here, including the site-wide share image from
// app/opengraph-image.tsx. Open Graph and Twitter titles and descriptions are filled in by
// Next.js from the page's own title and description.
export const sharedOpenGraph = { type: "website", siteName, locale: "en_US" } as const;
const defaultImage = { url: "/opengraph-image", alt: siteTitle };

export function pageMetadata({
  title,
  description,
  path,
  image,
  markdown,
}: {
  title: Metadata["title"];
  description: string;
  path: string;
  image?: { url: string; alt: string };
  /** The page's plain Markdown version, linked from its head so agents can find it. */
  markdown?: string;
}): Metadata {
  const { url, alt } = image ?? defaultImage;
  return {
    title,
    description,
    alternates: { canonical: path, ...(markdown && { types: { "text/markdown": markdown } }) },
    openGraph: {
      ...sharedOpenGraph,
      url: path,
      images: [{ url, alt, width: 1200, height: 630, type: "image/png" }],
    },
  };
}

function breadcrumbs(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: siteName, path: "/" }, ...trail].map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}

// One @id ties the pages' data to the same site, so crawlers read them as one entity.
const website = {
  "@type": "WebSite",
  "@id": absoluteUrl("/#website"),
  name: siteName,
  url: absoluteUrl("/"),
};

export const siteStructuredData = [
  {
    "@context": "https://schema.org",
    ...website,
    description: siteDescription,
    inLanguage: "en",
    publisher: { "@type": "Person", ...author },
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: siteName,
    description: siteDescription,
    url: absoluteUrl("/"),
    codeRepository: repositoryUrl,
    sameAs: repositoryUrl,
    programmingLanguage: ["TypeScript", "React"],
    runtimePlatform: "React 19",
    keywords: siteKeywords,
    license: "https://opensource.org/licenses/MIT",
    author: { "@type": "Person", ...author },
    isPartOf: website,
  },
];

// Describes a component or block page as a breadcrumb trail and a piece of source code.
export function docStructuredData({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}) {
  const collection = getCollectionOf(path);
  return [
    breadcrumbs([
      ...(collection ? [{ name: collection.title, path: collection.path }] : []),
      { name: title, path },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: title,
      description,
      url: absoluteUrl(path),
      codeRepository: repositoryUrl,
      programmingLanguage: ["TypeScript", "React"],
      runtimePlatform: "React 19",
      license: "https://opensource.org/licenses/MIT",
      author: { "@type": "Person", ...author },
      isPartOf: website,
    },
  ];
}

// Describes a collection page as a breadcrumb trail and the list of pages it links to.
export function collectionStructuredData({ title, description, path, entries }: Collection) {
  return [
    breadcrumbs([{ name: title, path }]),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title,
      description,
      url: absoluteUrl(path),
      isPartOf: website,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: entries.length,
        itemListElement: entries.map((entry, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: entry.title,
          description: entry.description,
          url: absoluteUrl(entry.href),
        })),
      },
    },
  ];
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Escape "<" so description text can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
