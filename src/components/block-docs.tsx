import { readFile } from "node:fs/promises";
import path from "node:path";
import { Fragment } from "react";

import { DocsTab, InstallationTabs } from "@/components/docs-tabs";
import { HighlightedCode } from "@/components/highlighted-code";

import { groupOf, installCommands } from "@/lib/registry-item.mjs";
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

/** Every file the item installs. One that shares code with another item ships that file too. */
export async function Source({ name }: { name: string }) {
  const item = getItem(name);
  const directory = path.join(process.cwd(), "src", "registry", groupOf(item));
  const files = await Promise.all(
    item.files.map(async (file) => {
      const fileName = path.basename(file.path);
      return { fileName, code: await readFile(path.join(directory, fileName), "utf8") };
    }),
  );

  return files.map(({ fileName, code }) => (
    <Fragment key={fileName}>
      {files.length > 1 && (
        <p>
          <code>{fileName}</code>
        </p>
      )}
      <HighlightedCode lang="tsx" code={code} />
    </Fragment>
  ));
}
