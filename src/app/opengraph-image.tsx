import { ogImageSize, renderOgImage } from "@/lib/og-image";
import { siteTitle } from "@/lib/seo";

export const alt = siteTitle;
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    eyebrow: "Open-source React navigation",
    title: "Menus worth playing with",
    description: "Real links, keyboard and touch support, and source you own.",
  });
}
