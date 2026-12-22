import registry from "../registry.json" with { type: "json" };
import collections from "../src/lib/collections.json" with { type: "json" };
import { expect, test } from "./fixtures";

const menus = collections
  .find(({ id }) => id === "showcase")!
  .categories.flatMap(({ slugs }) => slugs)
  .map((slug) => registry.items.find(({ name }) => name === slug)!.title);

test("the showcase runs every piece live", async ({ page }) => {
  await page.goto("/showcase");
  await expect(page).toHaveTitle(`${menus.length} animated React menus with live demos | a1ui`);
  const pieces = page.locator(".showcase-piece");
  await expect(pieces.getByRole("heading", { level: 2 })).toHaveText(menus);
  await expect(page.locator(".menu-guide dd").getByRole("link")).toHaveCount(menus.length);
  await expect(pieces.locator(".demo-frame")).toHaveCount(menus.length);
  await pieces.getByRole("button", { name: "Blocks", exact: true }).hover();
  await expect(page.locator(".card-vortex-demo-stage [data-card-vortex]")).toHaveAttribute(
    "data-state",
    "open",
  );
  expect(await page.pageErrors()).toEqual([]);
});

for (const width of [1440, 390, 320]) {
  test(`the showcase fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/showcase");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
