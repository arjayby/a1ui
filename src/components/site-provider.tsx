"use client";

import { Analytics } from "@vercel/analytics/next";
import { useTheme } from "fumadocs-ui/provider/base";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { ReactNode } from "react";

/** paper-100 in each theme (src/app/stipple-tokens.css): a meta tag cannot read a CSS variable. */
const themeColors = { light: "#f9f9f9", dark: "#0a0a0a" };

/**
 * Colours a phone's status bar like the top of the page. The theme is the reader's choice, not the
 * system's, so prefers-color-scheme cannot pick the colour. The script corrects the tag before the
 * first paint, after the theme's own script has set the class; React then finds the tag it expects
 * and keeps it in step with the switch.
 */
function ThemeColor() {
  const { resolvedTheme } = useTheme();
  return (
    <>
      <meta name="theme-color" content={resolvedTheme === "dark" ? themeColors.dark : themeColors.light} />
      <script
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: `if(document.documentElement.classList.contains("dark"))document.querySelector('meta[name="theme-color"]')?.setAttribute("content","${themeColors.dark}")`,
        }}
      />
    </>
  );
}

/** Theme, search and analytics for the whole site. */
export function SiteProvider({ children }: { children: ReactNode }) {
  return (
    <>
      <RootProvider
        theme={{ defaultTheme: "light", enableSystem: false, hotKey: false }}
        search={{ enabled: true, options: { api: "/api/search" } }}
      >
        <ThemeColor />
        {children}
      </RootProvider>
      {/* Analytics only reports from production builds; in development it would load a debug
          script from Vercel's CDN that the browser blocks, logging a failed request on every page. */}
      {process.env.NODE_ENV === "production" ? <Analytics /> : null}
    </>
  );
}
