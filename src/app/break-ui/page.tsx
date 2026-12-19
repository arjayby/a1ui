import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Break UI",
  robots: { index: false, follow: false },
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * Dev-only prototype: the registry rendered with worst-case content. The stage is imported inside
 * the NODE_ENV branch so a production build drops it and the route answers 404.
 */
export default async function BreakUiPage({ searchParams }: PageProps<"/break-ui">) {
  if (process.env.NODE_ENV !== "production") {
    const { BreakStage } = await import("./stage");
    const query = await searchParams;
    return (
      <BreakStage
        data={first(query.data)}
        only={first(query.only)}
        width={first(query.w)}
        direction={first(query.dir)}
      />
    );
  }
  notFound();
}
