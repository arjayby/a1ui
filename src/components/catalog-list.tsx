import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { Collection } from "@/lib/collections";

/**
 * A collection page's index: one list per category, one row per entry, in the order given.
 * The name is the link and it covers the whole row, so the row is one target with a short name.
 */
export function CatalogList({ categories }: { categories: Collection["categories"] }) {
  return categories.map(({ title, entries }) => {
    const id = `category-${title.toLowerCase().replace(/\W+/g, "-")}`;
    return (
      <section key={title} className="catalog-category" aria-labelledby={id}>
        <h2 id={id} className="stipple-eyebrow">
          {title}
        </h2>
        <ul className="catalog-list">
          {entries.map((entry) => (
            <li key={entry.slug} className="catalog-row">
              <h3 className="catalog-row-title">
                <Link
                  href={entry.href}
                  aria-description={entry.isNew ? "Newly shipped" : undefined}
                  className="catalog-row-link"
                >
                  {entry.title}
                </Link>
                {entry.isNew ? <Badge variant="dot" aria-hidden="true" /> : null}
              </h3>
              <p className="catalog-row-description">{entry.description}</p>
              <ArrowUpRightIcon aria-hidden="true" className="catalog-row-arrow" />
            </li>
          ))}
        </ul>
      </section>
    );
  });
}
