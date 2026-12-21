import { AsciiLens } from "@/registry/blocks/ascii-lens";

const src = "/images/landscapes/mount-starr-king.webp";
const alt = "Sunbeams breaking through clouds over a mountain lake";

export function AsciiLensDemo() {
  return (
    <>
      <div className="not-prose demo-frame mx-auto max-w-3xl overflow-hidden">
        <AsciiLens src={src} alt={alt} cellSize={9} radius={104} />
      </div>
      <p className="demo-caption text-center">Move to reveal. Use arrow keys when focused.</p>
    </>
  );
}
