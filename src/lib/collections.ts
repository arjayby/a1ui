import { blocks } from "@/lib/block-catalog";
import { components } from "@/lib/component-catalog";
import data from "@/lib/collections.json";

export type CollectionEntry = {
  slug: string;
  title: string;
  description: string;
  /** Where the entry's own page lives. Moving an entry between collections never changes it. */
  href: string;
  isNew: boolean;
};

export type CollectionId = "showcase" | "basics" | "extras";

export type Collection = {
  id: CollectionId;
  title: string;
  description: string;
  path: `/${CollectionId}`;
  categories: { title: string; entries: CollectionEntry[] }[];
  entries: CollectionEntry[];
};

const catalog: CollectionEntry[] = [
  ...blocks.map((block) => ({ ...block, href: `/blocks/${block.slug}` })),
  ...components.map((component) => ({ ...component, href: `/components/${component.slug}`, isNew: false })),
];

function findEntry(slug: string) {
  const entry = catalog.find((item) => item.slug === slug);
  if (!entry) throw new Error(`collections.json lists "${slug}", which is not in registry.json`);
  return entry;
}

/** How the site sorts the registry. collections.json holds the order, shared with the agent index. */
export const collections: Collection[] = data.map(({ id, title, description, categories }) => {
  const filled = categories.map((category) => ({
    title: category.title,
    entries: category.slugs.map(findEntry),
  }));
  return {
    id: id as CollectionId,
    title,
    description,
    path: `/${id as CollectionId}`,
    categories: filled,
    entries: filled.flatMap(({ entries }) => entries),
  };
});

export function getCollection(id: CollectionId) {
  return collections.find((collection) => collection.id === id)!;
}

/** The collection that holds the page at `path`, or undefined for a page outside all of them. */
export function getCollectionOf(path: string) {
  return collections.find(({ entries }) => entries.some(({ href }) => href === path));
}
