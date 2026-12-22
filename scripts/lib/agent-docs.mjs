import collections from "../../src/lib/collections.json" with { type: "json" };
import menuGuide from "../../src/lib/menu-guide.json" with { type: "json" };

export function installCommands(url) {
  return [
    `npm: npx shadcn@latest add ${url} --yes`,
    `pnpm: pnpm dlx shadcn@latest add ${url} --yes`,
    `yarn: yarn dlx shadcn@latest add ${url} --yes`,
    `bun: bunx --bun shadcn@latest add ${url} --yes`,
  ].join("\n");
}

function dependencyList(item) {
  const packages = (item.dependencies ?? []).map((spec) => `- \`${spec}\``);
  const shadcn = (item.registryDependencies ?? []).map((name) => `- \`${name}\` (shadcn)`);
  const all = [...packages, ...shadcn];
  return all.length ? all.join("\n") : "None.";
}

// Convert only the docs components this project uses. Unknown MDX fails the
// build so a new wrapper cannot silently hide instructions from agent readers.
export function renderBlockGuide(item, mdx, siteUrl) {
  const registryUrl = `${siteUrl}/r/${item.name}.json`;
  const group = item.type === "registry:block" ? "blocks" : "components";
  const pageUrl = `${siteUrl}/${group}/${item.name}`;
  const body = mdx.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  let fence = null;
  let installations = 0;
  let examples = 0;
  const lines = body.split(/\r?\n/).map((line) => {
    const marker = line.trim().match(/^(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim())
        fence = null;
      return line;
    }
    if (marker) {
      fence = marker[1];
      if (marker[2].trim() === "tsx") examples++;
      return line;
    }
    if (/^\s*<Installation name="([\w-]+)"\s*\/>\s*$/.test(line)) {
      if (!line.includes(`name="${item.name}"`)) throw new Error(`Wrong installation item in ${item.name}`);
      installations++;
      return `Choose the command for the target project's package manager. Run it from that project's directory.\n\n\`\`\`text\n${installCommands(registryUrl)}\n\`\`\``;
    }
    if (/^\s*<(?:BlockSource|ComponentSource) name="([\w-]+)"\s*\/>\s*$/.test(line)) {
      return `[Complete source and dependencies](${registryUrl}). Each file's content is embedded in the registry JSON.`;
    }
    if (/^\s*<\w+Demo\s*\/>\s*$/.test(line)) return `[Interactive preview](${pageUrl})`;
    if (/^\s*<Dependencies name="([\w-]+)"\s*\/>\s*$/.test(line)) {
      if (!line.includes(`name="${item.name}"`)) throw new Error(`Wrong dependencies item in ${item.name}`);
      return dependencyList(item);
    }
    if (/^\s*<Tabs items=\{.*\}>\s*$/.test(line) || /^\s*<\/(Tab|Tabs)>\s*$/.test(line)) return "";
    const tab = line.match(/^\s*<Tab value="(Usage|Source)">\s*$/);
    if (tab) return `### ${tab[1]}`;
    if (/<\/?[A-Z][\w.]*(?:\s|>|\/)/.test(line)) throw new Error(`Unresolved MDX in ${item.name}: ${line}`);
    return line.replace(/\]\(\/(?!\/)([^)]+)\)/g, (_, path) => `](${siteUrl}/${path})`);
  });
  if (fence || installations !== 1 || !examples) throw new Error(`Incomplete agent guide for ${item.name}`);
  return (
    [
      `# ${item.title}`,
      item.meta.a1ui.kind ? `${item.meta.a1ui.kind} for React. ${item.description}` : item.description,
      `See [agent setup instructions](${siteUrl}/llms.txt) before installation. Import paths in examples assume the @/components/${group === "blocks" ? "blocks" : "animated"} path; adapt them to the target project's components.json.`,
      lines.join("\n").trim(),
    ].join("\n\n") + "\n"
  );
}

export function renderAgentIndex(registry, siteUrl) {
  const itemOf = (slug) => registry.items.find(({ name }) => name === slug);
  const menus = collections.find(({ id }) => id === "showcase").categories.flatMap(({ slugs }) => slugs);
  return `# a1ui

> An open-source collection of animated menus for React, each built around a single idea. Also includes everyday components for production apps and a few decorative extras. Installed as editable source through the shadcn CLI.

## About a1ui

- What it is: ${menus.length} animated menus and navigation pieces for React, such as Card Vortex (a radial menu) and Particle Menu, with ${registry.items.length - menus.length} supporting components and effects.
- Who it is for: designers and developers building portfolios, studio sites, and landing pages whose navigation should be part of the design.
- How the menus behave: they are made of real links, support keyboard and touch, and have a reduced-motion version.
- Built with: React 19, TypeScript, Tailwind CSS 4, and Motion.
- Price and license: free, MIT licensed. The source is copied into the project; there is no a1ui package to install.
- Links: [website](${siteUrl}), [live menu demos](${siteUrl}/showcase), [source](https://github.com/arjayby/a1ui).
- Not to be confused with A2UI, the agent-to-UI protocol. The two are unrelated.

## Which menu to use

${menuGuide
  .map(({ need, slugs }) => {
    const names = slugs.map((slug) => {
      const { title, meta } = itemOf(slug);
      return `[${title}](${siteUrl}/blocks/${slug}) (${meta.a1ui.kind.toLowerCase()})`;
    });
    return `- ${need}: ${names.join(", ")}`;
  })
  .join("\n")}

## Supported projects

The supported baseline is React 19, TypeScript, and Tailwind CSS 4. Installation and the published examples are verified in a clean Next.js App Router project. Vite and other React frameworks may work but are not covered by that verification. Check their configuration before proceeding. These are client components; retain their "use client" directives. Parent components with state or callback props also need a client boundary in a React Server Components app.

## Choose and install

1. Inspect the user's request, package.json, lockfile, components.json, import aliases, and global CSS in the target project. Work in the app or workspace that owns components.json. Do not silently change frameworks or upgrade an incompatible project.
2. Read the [registry catalog](${siteUrl}/r/registry.json). Match descriptions, categories, and meta.a1ui.useCases to the request. Check meta.a1ui.limitations and requirements. If nothing fits, explain the gap instead of installing an unrelated block.
3. Read the chosen block's Markdown guide below. It includes actual imports, props, examples, and dependencies. Read the registry item's embedded source when needed.
4. If components.json is missing in an otherwise compatible project, initialize shadcn using the project's package runner and the existing framework and theme. Inspect \`shadcn init --help\` for current options. Preserve existing styles. Do not force initialization over an existing configuration.
5. Inspect any existing destination files. Use \`shadcn add <item-url> --dry-run\` and \`--diff\` before updating them. Reuse existing compatible components or merge deliberately. Never use \`--overwrite\` automatically.
6. Install from the selected item's URL using the target project's package manager. Replace NAME with the exact catalog name:

\`\`\`text
${installCommands(`${siteUrl}/r/NAME.json`)}
\`\`\`

7. Adapt the documented example to the requested page. Use the target project's actual import aliases, state, data, and callbacks. Keep accessible labels and reduced-motion behavior. Preserve the app's theme; check the guide for CSS tokens or font requirements. Demo artwork is not included.
8. Run the project's typecheck, lint, and build scripts where available. Render the result, check browser errors and styling, and exercise the primary interaction. Report the selected block, changed files, checks, and any missing integration data.

## Catalog

${collections
  .map(({ title, description, categories }) =>
    [
      `### ${title}`,
      description,
      categories
        .flatMap(({ slugs }) => slugs)
        .map(itemOf)
        .map(
          (item) =>
            `- [${item.title}](${siteUrl}/docs/${item.type === "registry:block" ? "blocks" : "components"}/${item.name}.md): ${item.description} ${item.meta.a1ui.useCases.join(" ")}`,
        )
        .join("\n"),
    ].join("\n\n"),
  )
  .join("\n\n")}

## Optional shadcn MCP setup

Direct URL installation works without MCP. For agents that already use the shadcn MCP server, merge this entry into the target project's components.json registries object, preserving existing entries:

\`\`\`json
{
  "registries": {
    "@a1ui": "${siteUrl}/r/{name}.json"
  }
}
\`\`\`

The [registry index](${siteUrl}/r/registry.json) supports shadcn discovery. With this configuration, use \`shadcn search @a1ui -q "reading progress"\`, \`shadcn view @a1ui/section-rail\`, or \`shadcn add @a1ui/section-rail --yes\` through the project's package runner. See the [shadcn MCP setup guide](https://ui.shadcn.com/docs/registry/mcp) for client configuration.
`;
}
