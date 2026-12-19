import { ImageResponse } from "next/og";

import { siteUrl } from "@/lib/seo";

export const ogImageSize = { width: 1200, height: 630 };

// The image renderer cannot read the woff2 files next/font serves, so it takes the same families as
// TrueType from Google Fonts, which answers a request without a browser's User-Agent with a .ttf.
async function loadGoogleFont(family: string, weight: number) {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}`,
  );
  const url = css.ok ? (await css.text()).match(/src: url\((.+?)\) format\('truetype'\)/)?.[1] : undefined;
  const font = url ? await fetch(url) : undefined;
  if (!font?.ok) throw new Error(`Could not load ${family} ${weight} from Google Fonts for the share images`);
  return font.arrayBuffer();
}

// Inter sets the wordmark, title and description; Geist Mono 500 sets the mono labels. Loaded once, on
// the first image, so importing this file for its brand mark fetches nothing.
let fonts: Promise<[ArrayBuffer, ArrayBuffer]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all([loadGoogleFont("Inter", 400), loadGoogleFont("Geist Mono", 500)]).catch((error) => {
    fonts = undefined;
    throw error;
  }));

// Stipple colours (Paper theme) from docs/stipple/tokens.json.
const paper = "#ece9df";
const ink = "#2a261f";
const inkFaint = "#6a665c";
const cobaltInk = "#3444da";

// The mono-label style: Geist Mono 500, uppercase, tracked 0.12em, in ink-faint.
const monoLabel = {
  fontFamily: "Geist Mono",
  fontWeight: 500,
  fontSize: 20,
  letterSpacing: "0.12em",
  color: inkFaint,
  textTransform: "uppercase",
} as const;

// The brand mark, the same path as public/brand-mark.svg and src/app/icon.svg.
export const brandMarkPath =
  "M108 0c11.046 0 20 8.954 20 20l.007-.517C128.281 8.676 137.127 0 148 0h88c11.046 0 20 8.954 20 20v88c0 11.046-8.954 20-20 20 11.046 0 20 8.954 20 20v88c0 11.046-8.954 20-20 20h-88c-11.046 0-20-8.954-20-20 0 11.046-8.954 20-20 20H20c-11.046 0-20-8.954-20-20v-88c0-10.873 8.676-19.719 19.483-19.993L20 128c-11.046 0-20-8.954-20-20V20C0 8.954 8.954 0 20 0Zm20 64c0 35.346-28.654 64-64 64 35.346 0 64 28.654 64 64 0-35.346 28.654-64 64-64-35.346 0-64-28.654-64-64";

export async function renderOgImage({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  const [inter, mono] = await loadFonts();
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: paper,
        color: ink,
        fontFamily: "Inter",
      }}
    >
      {/* The wordmark: uppercase, tracked 0.14em, in cobalt-ink. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          fontSize: 36,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: cobaltInk,
        }}
      >
        <svg width="44" height="44" viewBox="0 0 256 256" fill={cobaltInk}>
          <path d={brandMarkPath} />
        </svg>
        a1ui
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ ...monoLabel, display: "flex" }}>{eyebrow}</div>
        <div style={{ fontSize: 88, lineHeight: 1.05, letterSpacing: "-0.05em" }}>{title}</div>
        <div
          style={{ fontSize: 32, lineHeight: 1.4, letterSpacing: "-0.04em", color: inkFaint, maxWidth: 960 }}
        >
          {description}
        </div>
      </div>
      <div style={{ ...monoLabel, display: "flex" }}>{new URL(siteUrl).host}</div>
    </div>,
    {
      ...ogImageSize,
      fonts: [
        { name: "Inter", data: inter, weight: 400, style: "normal" },
        { name: "Geist Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
