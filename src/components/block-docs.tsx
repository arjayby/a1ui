import { readFile } from "node:fs/promises";
import path from "node:path";
import { Fragment } from "react";

import { DocsTab, InstallationTabs } from "@/components/docs-tabs";
import { HighlightedCode } from "@/components/highlighted-code";

import { installCommands } from "@/lib/registry-item.mjs";
import { getSiteUrl } from "@/lib/site-url.mjs";

import registry from "../../registry.json";

function getItem(name: string) {
  const item = registry.items.find((entry) => entry.name === name);
  if (!item) throw new Error(`Unknown registry item: ${name}`);
  return item;
}

export function Installation({ name }: { name: string }) {
  return (
    <InstallationTabs>
      {installCommands(`${getSiteUrl()}/r/${name}.json`).map(({ name: manager, command }) => (
        <DocsTab key={manager} value={manager}>
          <HighlightedCode lang="bash" code={command} />
        </DocsTab>
      ))}
    </InstallationTabs>
  );
}

// Strip version ranges such as "@chenglou/pretext@^0.0.8" down to the package name.
const packageName = (spec: string) => spec.replace(/(.)@.*$/, "$1");

export function Dependencies({ name }: { name: string }) {
  const { dependencies: packages = [], registryDependencies: shadcn = [] } = getItem(name);
  if (!packages.length && !shadcn.length) return <p>None.</p>;

  return (
    <ul>
      {packages.map((spec) => (
        <li key={spec}>
          <code>{packageName(spec)}</code>
        </li>
      ))}
      {shadcn.map((component) => (
        <li key={component}>
          <code>{component}</code> (shadcn)
        </li>
      ))}
    </ul>
  );
}

export async function BlockSource({ name }: { name: string }) {
  const read = (file: string) =>
    readFile(path.join(process.cwd(), "src", "registry", "blocks", path.basename(file)), "utf8");
  // A block that shares code with another one installs that file too, so it is shown as well.
  const files = registry.items.find((item) => item.name === name)?.files ?? [];
  const sources = await Promise.all(files.map(({ path: file }) => read(file)));

  return sources.map((source, index) => (
    <Fragment key={files[index].path}>
      {sources.length > 1 && (
        <p>
          <code>{path.basename(files[index].path)}</code>
        </p>
      )}
      <HighlightedCode lang="tsx" code={source} />
    </Fragment>
  ));
}

export async function ComponentSource({
  name,
}: {
  name:
    | "copy-button"
    | "loading-button"
    | "confirm-button"
    | "menu"
    | "dropdown-menu"
    | "context-menu"
    | "slider"
    | "wheel-picker"
    | "otp-input"
    | "validated-input"
    | "tag-input"
    | "password-input"
    | "swipe-row";
}) {
  const source = await readFile(
    path.join(process.cwd(), "src", "registry", "components", `${name}.tsx`),
    "utf8",
  );

  return <HighlightedCode lang="tsx" code={source} />;
}
