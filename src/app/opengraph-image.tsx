import { ogImageSize, renderOgImage } from "@/lib/og-image";
import { siteTagline, siteTitle } from "@/lib/seo";

export const alt = siteTitle;
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: "Open source",
    title: siteTagline,
    description: "Real links, keyboard and touch support, and source you own.",
  });
}
