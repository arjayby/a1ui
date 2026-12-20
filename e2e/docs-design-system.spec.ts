import { expect, test } from "./fixtures";
import registry from "../registry.json" with { type: "json" };

for (const { name, title, type } of registry.items) {
  test(`${title} documentation supports installation and source tabs`, async ({ page }) => {
    await page.goto(`/${type === "registry:block" ? "blocks" : "components"}/${name}`);
    await expect(page.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    // Every page keeps the standard sections in order. A page may add its own, such as
    // Behaviour or Accessibility, between the code and the API reference.
    const sections = page.getByRole("navigation", { name: "On this page" }).getByRole("link");
    await expect(sections.last()).toHaveText("API reference");
    expect((await sections.allTextContents()).slice(0, 4)).toEqual([
      "Demo",
      "Installation",
      "Dependencies",
      "Code",
    ]);

    const install = page.getByRole("tablist", { name: "Package manager" });
    await expect(install.getByRole("tab", { name: "pnpm", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await install.getByRole("tab", { name: "npm", exact: true }).click();
    await expect(page.getByRole("tabpanel").filter({ hasText: "npx shadcn@latest add" })).toContainText(
      `/r/${name}.json`,
    );

    const source = page.getByRole("tab", { name: "Source", exact: true });
    await page.getByRole("tab", { name: "Usage", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(source).toBeFocused();
    await expect(source).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel").filter({ hasText: "export function" })).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    const toc = page.getByRole("navigation", { name: "On this page" });
    await toc.getByRole("link", { name: "API reference" }).click();
    await expect(page.getByRole("region", { name: "Reference table" }).first()).toBeVisible();
    await expect(toc.getByRole("link", { name: "API reference" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    await expect(toc).toBeInViewport();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(toc).toBeHidden();
    // The API reference is the final section. It may close with notes on its tables or a
    // part that has no table of its own.
    await expect(page.locator(".docs-article-body h2").last()).toHaveText("API reference");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("package manager preference survives navigation and reloads", async ({ page }) => {
  await page.goto("/blocks/section-rail");
  await page.getByRole("tab", { name: "yarn", exact: true }).click();
  await page.goto("/blocks/spiral-text");
  await expect(page.getByRole("tab", { name: "yarn", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByRole("tab", { name: "yarn", exact: true })).toHaveAttribute("aria-selected", "true");
});

test("invalid package manager preferences fall back to pnpm", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("package-manager", "unknown-manager"));
  await page.goto("/blocks/section-rail");
  await expect(page.getByRole("tab", { name: "pnpm", exact: true })).toHaveAttribute("aria-selected", "true");
});

for (const access of ["read", "write"]) {
  test(`blocked storage ${access} keeps tabs usable`, async ({ page }) => {
    await page.addInitScript((access) => {
      localStorage.setItem("package-manager", "pnpm");
      if (access === "read") {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("Storage blocked");
          },
        });
      } else {
        Storage.prototype.setItem = () => {
          throw new Error("Storage full");
        };
      }
    }, access);
    await page.goto("/blocks/section-rail");
    const bun = page.getByRole("tab", { name: "bun", exact: true });
    await bun.click();
    await expect(bun).toHaveAttribute("aria-selected", "true");
    await expect(bun).toBeFocused();
    await expect(
      page.getByRole("tabpanel").filter({ hasText: "bunx --bun shadcn@latest add" }),
    ).toBeVisible();
  });
}

test("documentation shares the component geometry in both themes", async ({ page }) => {
  await page.goto("/blocks/section-rail");
  for (const theme of ["light", "dark"]) {
    await expect(page.locator("html")).toHaveClass(new RegExp(theme));
    await expect(page.getByRole("button", { name: "Copy prompt for agent" })).toHaveCSS(
      "border-radius",
      "8px",
    );
    await expect(page.getByRole("button", { name: "Copy prompt for agent" })).toHaveCSS(
      "font-family",
      /^Inter/,
    );
    await expect(page.locator(".demo-frame")).toHaveCSS("border-radius", "10px");
    await expect(page.getByRole("tab", { name: "Usage", exact: true })).toHaveCSS("font-family", /^Inter/);
    await expect(
      page
        .getByRole("navigation", { name: "Components", exact: true })
        .getByRole("button", { name: "Buttons & Actions", exact: true }),
    ).toHaveCSS("font-family", /^Inter/);
    await page.getByRole("switch", { name: "Dark theme" }).click();
  }
});

test("the status bar colour follows the theme switch, reloads and navigation", async ({ page }) => {
  await page.goto("/components");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const themeColor = page.locator('meta[name="theme-color"]');
  await expect(themeColor).toHaveAttribute("content", "#f9f9f9");
  await page.getByRole("switch", { name: "Dark theme" }).click();
  await expect(themeColor).toHaveAttribute("content", "#0a0a0a");
  // One tag only: a second would win or lose by order and go stale.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(themeColor).toHaveCount(1);
  await expect(themeColor).toHaveAttribute("content", "#0a0a0a");
  await page.getByRole("link", { name: "Accordion", exact: true }).click();
  await expect(page).toHaveURL(/\/accordion$/);
  await expect(themeColor).toHaveCount(1);
  await expect(themeColor).toHaveAttribute("content", "#0a0a0a");
});

for (const width of [390, 1440]) {
  test(`at ${width}px the first screen keeps its layout when the web fonts arrive`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    // Where things sit on a page with two badges above a description that nearly fills its line.
    const layout = async () => {
      await page.goto("/components/popover");
      await page.evaluate(() => document.fonts.ready);
      const boxes = await Promise.all(
        [
          page.locator(".docs-article > header p"),
          page.locator(".docs-page-meta > :last-child"),
          page.getByRole("button", { name: "Copy prompt for agent" }),
          page.locator("#demo"),
        ].map((locator) => locator.boundingBox()),
      );
      return boxes.map((box) => box!);
    };

    const loaded = await layout();
    await page.route("**/*.woff2", (route) => route.abort());
    const waiting = await layout();
    // The placeholders are made from fonts that come with macOS and Windows.
    const placeholders = await page.evaluate(() =>
      [...document.fonts]
        .filter(({ family }) => family.includes("Placeholder"))
        .every(({ status }) => status === "loaded"),
    );
    test.skip(!placeholders, "Arial or a monospace font is not installed");

    for (const [index, box] of waiting.entries()) {
      expect(Math.abs(box.y - loaded[index].y)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.x - loaded[index].x)).toBeLessThanOrEqual(1);
    }
    // The description's column is as wide either way, so it wraps in the same places.
    expect(waiting[0].width).toBeCloseTo(loaded[0].width, 0);
  });
}

test("switching tabs never moves what is below them", async ({ page }) => {
  await page.goto("/blocks/section-rail");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  // Both panels are in the page for a moment, so look at every frame and not only the last one.
  await page.evaluate(() => {
    const heading = document.querySelector("#dependencies")!;
    const tops = new Set<number>();
    Object.assign(window, { tops });
    const sample = () => {
      tops.add(Math.round(heading.getBoundingClientRect().top + scrollY));
      requestAnimationFrame(sample);
    };
    sample();
  });
  for (const name of ["npm", "bun", "yarn", "pnpm"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tabpanel").first()).toBeVisible();
    await page.waitForTimeout(150);
  }
  expect(await page.evaluate(() => (window as unknown as { tops: Set<number> }).tops.size)).toBe(1);
});

test("the Breadcrumb demo's trail stays put while folders change", async ({ page }) => {
  await page.goto("/components/breadcrumb");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const trail = page.locator(".component-demo-stage nav");
  const top = (await trail.boundingBox())!.y;
  for (let level = 0; level < 5; level++) {
    await page.getByRole("button", { name: "Up one level" }).click();
    expect((await trail.boundingBox())!.y).toBe(top);
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("text fields are 16px, so iOS does not zoom into them", async ({ page }) => {
    await page.goto("/components/validated-input");
    await expect(page.getByRole("textbox").first()).toHaveCSS("font-size", "16px");
    await page.goto("/components/dialog");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    await page.locator('[data-slot="dialog-trigger"]').first().tap();
    await expect(page.getByRole("textbox", { name: "Project name" })).toHaveCSS("font-size", "16px");
  });

  test("the site's own hover styles wait for a pointer that can hover", async ({ page }) => {
    for (const path of ["/", "/components"]) {
      await page.goto(path);
      const ungated = await page.evaluate(() => {
        const found: string[] = [];
        const walk = (rules: CSSRuleList, gated: boolean) => {
          for (const rule of rules) {
            const query = rule instanceof CSSMediaRule ? rule.conditionText : "";
            const inside = gated || /hover:\s*hover/.test(query);
            if (
              rule instanceof CSSStyleRule &&
              !inside &&
              /\.(ui|landing|docs|catalog)-|data-sidebar/.test(rule.selectorText) &&
              rule.selectorText.includes(":hover")
            )
              found.push(rule.selectorText);
            if ("cssRules" in rule) walk(rule.cssRules as CSSRuleList, inside);
          }
        };
        for (const sheet of document.styleSheets) walk(sheet.cssRules, false);
        return found;
      });
      expect(ungated).toEqual([]);
    }
  });
});

test.describe("on a phone in landscape", () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test("the page, sidebar and search stay clear of the notch", async ({ page }) => {
    const inset = 47;
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setSafeAreaInsetsOverride", {
      insets: { top: 0, left: inset, right: inset, bottom: 21 },
    });
    await page.goto("/components/segmented-control");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
    expect((await box('[data-slot="sidebar-container"]')).x).toBe(inset);
    const header = await box(".docs-header");
    expect(header.x + header.width).toBeLessThanOrEqual(844 - inset);
    // The page's name ends before the search button starts.
    const name = await box('.docs-header [aria-current="page"]');
    expect(name.x + name.width).toBeLessThan((await box(".docs-search")).x);

    await page.getByRole("button", { name: "Search documentation" }).tap();
    const search = page.getByRole("dialog");
    await search.getByRole("textbox").fill("button");
    // The first search on a fresh dev server waits for the search index to be built.
    await expect(search.getByRole("button", { name: /Confirm Button/ }).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect
      .poll(async () => {
        const { y, height } = (await search.boundingBox())!;
        return y >= 0 && y + height <= 390;
      })
      .toBe(true);
  });
});

test("the logo and the toolbar share a centre line, also while the page scrolls", async ({ page }) => {
  await page.goto("/components");
  const centre = async (selector: string) => {
    const { y, height } = (await page.locator(selector).first().boundingBox())!;
    return y + height / 2;
  };
  const expectAligned = async () => {
    const toolbar = await centre('.docs-header [data-slot="breadcrumb"]');
    expect(Math.abs((await centre(".brand-mark")) - toolbar)).toBeLessThan(1);
    expect(Math.abs((await centre(".wordmark")) - toolbar)).toBeLessThan(1);
  };
  await expectAligned();
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expectAligned();
});

test("the sidebar's group titles and rows start on the logo's left edge", async ({ page }) => {
  await page.goto("/components");
  const textStart = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((node) => node.getBoundingClientRect().x + parseFloat(getComputedStyle(node).paddingLeft));
  const logo = await textStart(".brand-mark");
  expect(await textStart('[data-sidebar="group-label"]')).toBe(logo);
  expect(await textStart('[data-sidebar="menu-button"]')).toBe(logo);
});
