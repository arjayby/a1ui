import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

import { compile } from "tailwindcss";
import { beforeAll, describe, expect, test } from "vitest";

import registry from "../../registry.json";

// Registry items install into projects that have Tailwind and shadcn's theme, not this site's CSS. A class
// or variable that only exists here looks right on this site and draws nothing in the reader's project.

const shadcnColors =
  "background foreground card card-foreground popover popover-foreground primary primary-foreground secondary secondary-foreground muted muted-foreground accent accent-foreground destructive border input ring chart-1 chart-2 chart-3 chart-4 chart-5".split(
    " ",
  );
const shadcnTheme = `@theme inline { ${shadcnColors.map((name) => `--color-${name}: var(--${name});`).join(" ")} }`;

// Set by Base UI on the popups, panels and toasts it renders.
const baseUiVariables =
  /^--(transform-origin|(available|anchor|popup|positioner)-(width|height)|accordion-panel-(width|height)|toast-[a-z-]+)$/;

const require = createRequire(import.meta.url);
const tailwindCss = await readFile(require.resolve("tailwindcss/index.css"), "utf8");
const tailwindVariables = new Set(tailwindCss.match(/--[a-z][\w-]*(?=:)/g));

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Every class Tailwind makes for `candidates` under this theme. */
async function classesFor(theme: string, candidates: string[]) {
  const compiler = await compile(`@import "tailwindcss"; ${theme}`, {
    loadStylesheet: async () => ({ path: "tailwindcss", base: "/", content: tailwindCss }),
  });
  return new Set(compiler.build(candidates).match(/\.(?:\\.|[\w-])+/g));
}

const appDirectory = path.join(process.cwd(), "src/app");
let siteTheme = "";
let siteClasses = new Set<string>();

beforeAll(async () => {
  const names = (await readdir(appDirectory)).filter((name) => name.endsWith(".css"));
  const css = withoutComments(
    (await Promise.all(names.map((name) => readFile(path.join(appDirectory, name), "utf8")))).join("\n"),
  );
  siteTheme = (css.match(/@theme[^{]*\{[^}]*\}/g) ?? []).join("\n");
  siteClasses = new Set((css.match(/\.[a-z][\w-]*/g) ?? []).map((name) => name.slice(1)));
});

/** What `source` uses that a stock shadcn project does not have. */
async function siteOnlyStyles(source: string) {
  const candidates = [...new Set(source.split(/[\s"'`]+/))];
  const [here, installed] = await Promise.all([
    classesFor(siteTheme, candidates),
    classesFor(shadcnTheme, candidates),
  ]);
  const classes = [
    ...[...here].filter((name) => !installed.has(name)),
    // Written as a class in this site's own stylesheets, and as a word in a string here.
    ...candidates.filter((name) => siteClasses.has(name) && !installed.has(`.${name}`) && name.includes("-")),
  ];

  const declared = new Set(source.match(/--[a-z][\w-]*(?=["'\]]?\s*:|["'],)/g));
  const variables = [...source.matchAll(/(?:var|-)\(\s*(--[a-z][\w-]*)\s*\)/g)]
    .map(([, name]) => name)
    .filter(
      (name) =>
        !declared.has(name) &&
        !tailwindVariables.has(name) &&
        !baseUiVariables.test(name) &&
        !shadcnColors.includes(name.replace(/^--(color-)?/, "")) &&
        name !== "--radius",
    );
  return [...new Set([...classes, ...variables])];
}

describe("published styles", () => {
  test("the check notices a class and a variable that only this site has", async () => {
    expect(
      await siteOnlyStyles(
        '"ui-input bg-success bg-primary text-(--status-danger) text-[var(--status-danger,red)] p-2"',
      ),
    ).toEqual([".bg-success", "ui-input", "--status-danger"]);
  });

  test.each(registry.items.map(({ name, files }) => ({ name, files })))(
    "$name only uses styles a shadcn project has",
    async ({ files }) => {
      const sources = await Promise.all(files.map((file) => readFile(file.path, "utf8")));
      expect(await siteOnlyStyles(sources.join("\n"))).toEqual([]);
    },
  );
});
