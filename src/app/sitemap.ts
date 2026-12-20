import type { MetadataRoute } from "next";

import { collections } from "@/lib/collections";
import { absoluteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    ...collections.map(({ path }) => path),
    "/agents",
    ...collections.flatMap(({ entries }) => entries.map(({ href }) => href)),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
