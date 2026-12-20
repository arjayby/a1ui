import { blocks } from "@/lib/block-catalog";
import { components } from "@/lib/component-catalog";

const catalog = [
  ...blocks.map((block) => ({ ...block, group: "blocks" as const })),
  ...components.map((component) => ({ ...component, isNew: false, group: "components" as const })),
];

/** The pieces a1ui leads with, strongest first. They live in both catalogs, so each keeps its group. */
const navigationSlugs = [
  "card-vortex",
  "particle-menu",
  "arc-reel",
  "section-rail",
  "command-palette",
  "tabs",
  "breadcrumb",
  "pagination",
  "menu",
  "dropdown-menu",
  "context-menu",
];

export const navigation = navigationSlugs.map((slug) => {
  const entry = catalog.find((item) => item.slug === slug);
  if (!entry) throw new Error(`Missing navigation entry in registry.json: ${slug}`);
  return entry;
});
