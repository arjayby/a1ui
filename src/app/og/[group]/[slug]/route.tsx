import { catalog, getEntry } from "@/lib/catalog";
import { renderOgImage } from "@/lib/og-image";

// Share images for block and component pages, linked from each page's metadata in lib/entry-metadata.ts.
// A page-level openGraph.images would override an opengraph-image file, so images live here.
export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.map(({ group, slug }) => ({ group, slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/og/[group]/[slug]">) {
  const { group, slug } = await params;
  const entry = getEntry(group, slug);
  if (!entry) return new Response(null, { status: 404 });
  const { kind, title, description } = entry;
  return renderOgImage({ eyebrow: kind ? `${kind} for React` : "React component", title, description });
}
