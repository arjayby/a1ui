import Image from "next/image";

/** The public domain paintings and photos the demos share. THIRD_PARTY_NOTICES.md credits each one. */
export type DemoScene =
  | "an-incident-of-whaling"
  | "bonneville-peaks"
  | "bonneville-sunrise"
  | "chickadee-and-thistle"
  | "from-jerusalem"
  | "haverstraw-bay"
  | "hudson-river-scene"
  | "isola-bella"
  | "mount-starr-king"
  | "newburyport-meadows"
  | "view-near-newport"
  | "view-over-hallingdal";

/** Fills its positioned parent. Decorative, because the title beside it already names the link. */
export function DemoPicture({
  scene,
  sizes,
  eager = false,
}: {
  scene: DemoScene;
  sizes: string;
  eager?: boolean;
}) {
  return (
    <Image
      src={`/images/landscapes/${scene}.webp`}
      alt=""
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className="object-cover"
      draggable={false}
    />
  );
}
