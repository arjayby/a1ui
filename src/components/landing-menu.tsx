"use client";

import { Activity, useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { basicsPreviews, extrasPreviews, showcasePreviews } from "@/components/landing-previews";
import { collections, type Collection, type CollectionId } from "@/lib/collections";
import { CardVortex, type CardVortexItem } from "@/registry/blocks/card-vortex";
import { ParticleMenu, type ParticleMenuItem } from "@/registry/blocks/particle-menu";

/** The gap between one card setting off and the next, as in Card Vortex. */
const STAGGER = 20;
/** How long a preview keeps running after the ring closes, so it doesn't vanish mid-exit. */
const HIDE_DELAY = 600;

const previews: Record<CollectionId, Record<string, () => ReactNode>> = {
  showcase: showcasePreviews,
  basics: basicsPreviews,
  extras: extrasPreviews,
};

// The block sets its theme inline, so overrides go through its style prop. The page background
// behind each preview lets muted surfaces, such as chips and key caps, stand out from it.
const vortexStyle = { "--card-vortex-image": "var(--background)" } as CSSProperties;

function PreviewStage({ open, index, children }: { open: boolean; index: number; children: ReactNode }) {
  const [running, setRunning] = useState(false);

  // React builds a hidden Activity while the page is idle, and starts its effects when it is shown.
  // So each card flies out with its content already in it, and a closed ring runs nothing. The
  // previews start one at a time, as their cards set off: all eight in one frame would stall it.
  useEffect(() => {
    const timer = setTimeout(() => setRunning(open), open ? index * STAGGER : HIDE_DELAY);
    return () => clearTimeout(timer);
  }, [open, index]);

  // A live render of the component, for looking at only: the card itself is the link.
  return (
    <span className="landing-preview" inert aria-hidden="true">
      <Activity mode={running ? "visible" : "hidden"}>{children}</Activity>
    </span>
  );
}

function CollectionVortex({ collection, control }: { collection: Collection; control: ReactNode }) {
  const [open, setOpen] = useState(false);

  const items: CardVortexItem[] = Object.entries(previews[collection.id]).flatMap(
    ([slug, Preview], index) => {
      const entry = collection.entries.find((item) => item.slug === slug);
      if (!entry) return [];
      return [
        {
          id: slug,
          title: entry.title,
          href: entry.href,
          image: (
            <PreviewStage open={open} index={index}>
              <Preview />
            </PreviewStage>
          ),
        },
      ];
    },
  );

  return (
    <CardVortex
      items={items}
      open={open}
      onOpenChange={setOpen}
      ariaLabel={`${collection.title} previews`}
      className="landing-vortex"
      style={vortexStyle}
    >
      {control}
    </CardVortex>
  );
}

export function LandingMenu({ githubUrl }: { githubUrl: string }) {
  const menu: ParticleMenuItem[] = [
    { id: "showcase", label: "Showcase", shape: "spiral", href: "/showcase" },
    { id: "basics", label: "Basics", shape: "ring", href: "/basics" },
    { id: "extras", label: "Extras", shape: "lattice", href: "/extras" },
    { id: "github", label: "GitHub", shape: "halo", href: githubUrl },
  ];

  return (
    <ParticleMenu
      items={menu}
      ariaLabel="Main navigation"
      className="landing-menu"
      renderItem={(item, control) => {
        const collection = collections.find(({ id }) => id === item.id);
        return collection ? <CollectionVortex collection={collection} control={control} /> : control;
      }}
    />
  );
}
