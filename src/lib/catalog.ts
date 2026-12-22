import { groupOf } from "@/lib/registry-item.mjs";

import registry from "../../registry.json";

export type CatalogGroup = "blocks" | "components";

export type CatalogEntry = {
  slug: string;
  title: string;
  description: string;
  group: CatalogGroup;
  /** Where the entry's own page lives. Moving an entry between collections never changes it. */
  href: string;
  /** What a block is in the words people search for, such as "Animated radial menu". */
  kind?: string;
};

/** Every registry item, with the names and descriptions the site, the CLI and the agent index share. */
export const catalog: CatalogEntry[] = registry.items.map((item) => ({
  slug: item.name,
  title: item.title,
  description: item.description,
  group: groupOf(item),
  href: `/${groupOf(item)}/${item.name}`,
  kind: "kind" in item.meta.a1ui ? item.meta.a1ui.kind : undefined,
}));

export function getEntry(group: string, slug: string) {
  return catalog.find((entry) => entry.group === group && entry.slug === slug);
}
