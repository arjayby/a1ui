import type { Metadata } from "next";
import Link from "next/link";

import { HydrationMarker } from "@/components/hydration-marker";
import { LandingMenu } from "@/components/landing-menu";
import { ThemeSwitch } from "@/components/site-navigation";
import { collections } from "@/lib/collections";
import {
  JsonLd,
  pageMetadata,
  repositoryUrl,
  siteDescription,
  siteStructuredData,
  siteTagline,
  siteTitle,
} from "@/lib/seo";
import { AsciiMorph } from "@/registry/blocks/ascii-morph";

import "./landing.css";

export const metadata: Metadata = pageMetadata({
  title: { absolute: siteTitle },
  description: siteDescription,
  path: "/",
});

export default function HomePage() {
  return (
    <main className="landing">
      <JsonLd data={siteStructuredData} />
      <HydrationMarker />

      <article className="landing-card">
        <div className="landing-card-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="landing-card-art">
          <AsciiMorph defaultShape="a1" shapes={["a1", "logo"]} ariaLabel="Morph the a1ui monogram" />
        </div>
        <h1>{siteTagline}</h1>
        <p>
          Open source, with real links, keyboard and touch support.{" "}
          <Link href="/showcase">See them live</Link>, copy the source, or{" "}
          <Link href="/agents">install it with your agent</Link>.
        </p>
        <footer className="landing-card-footer">
          <span>
            {collections.reduce((total, { entries }) => total + entries.length, 0)} pieces · MIT licensed
          </span>
          <ThemeSwitch />
        </footer>
      </article>

      <LandingMenu githubUrl={repositoryUrl} />
    </main>
  );
}
