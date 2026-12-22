// Shared by the site and the scripts that build and verify the registry.

/**
 * The part of the site an item belongs to: its page, its Markdown guide and its MDX all sit under this name.
 * @param {{ type: string }} item
 * @returns {"blocks" | "components"}
 */
export function groupOf(item) {
  return item.type === "registry:block" ? "blocks" : "components";
}

/**
 * How each package manager installs the item at `url`.
 * @param {string} url
 */
export function installCommands(url) {
  return [
    { name: "npm", command: `npx shadcn@latest add ${url}` },
    { name: "pnpm", command: `pnpm dlx shadcn@latest add ${url}` },
    { name: "yarn", command: `yarn dlx shadcn@latest add ${url}` },
    { name: "bun", command: `bunx --bun shadcn@latest add ${url}` },
  ];
}
