import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { Collection } from "@/lib/collections";

/**
 * A collection page's index: one list per category, one numbered row per entry, in the order
 * given. The name is the link and it covers the whole row, so the row is one target with a short
 * name. Numbers run on from one category to the next.
 */
export function CatalogList({ categories }: { categories: Collection["categories"] }) {
  return categories.map(({ title, entries }, position) => {
    const before = categories.slice(0, position).reduce((total, { entries }) => total + entries.length, 0);
    const id = `category-${title.toLowerCase().replace(/\W+/g, "-")}`;
    return (
      <section key={title} className="catalog-category" aria-labelledby={id}>
        <h2 id={id} className="stipple-eyebrow">
          {title}
        </h2>
        <ol className="catalog-list" start={before + 1}>
          {entries.map((entry, index) => (
            <li key={entry.slug} className="catalog-row">
              <span aria-hidden="true" className="catalog-row-number">
                {String(before + index + 1).padStart(2, "0")}
              </span>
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
        </ol>
      </section>
    );
  });
}
