import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter } from "next/font/google";

import { SiteProvider } from "@/components/site-provider";
import { author, sharedOpenGraph, siteDescription, siteName, siteUrl } from "@/lib/seo";

import "./globals.css";

// Inter sets everything a person wrote, Geist Mono everything a machine wrote. stipple-tokens.css
// reads both variables into --font-sans and --font-mono. globals.css defines the two placeholders, which
// hold each font's layout until its file arrives, in place of the ones next/font generates.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  adjustFontFallback: false,
  fallback: ["Inter Placeholder"],
});
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  adjustFontFallback: false,
  fallback: ["Geist Mono Placeholder"],
});

// Pages set their own title, description, canonical path, and Open Graph URL through
// pageMetadata in lib/seo.tsx. Open Graph and Twitter cards take each page's title and
// description from those fields.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  applicationName: siteName,
  authors: [author],
  creator: author.name,
  keywords: [
    "React components",
    "animated components",
    "Motion",
    "Tailwind CSS",
    "shadcn registry",
    "UI blocks",
    "React animation",
    "copy and paste components",
  ],
  openGraph: sharedOpenGraph,
  twitter: {
    card: "summary_large_image",
  },
};

// The page runs under a phone's notch and home indicator; globals.css pads the content back out of
// them. On Android the keyboard shrinks the page, so dialogs with fields stay above it. The status bar
// colour follows the theme switch, so SiteProvider sets it.
export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <SiteProvider>{children}</SiteProvider>
      </body>
    </html>
  );
}
