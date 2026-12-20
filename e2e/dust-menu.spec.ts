import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/dust-menu");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-dust-menu]").scrollIntoViewIfNeeded();
});

test("the word under the pointer clears and its link works", async ({ page }) => {
  const menu = page.getByRole("navigation", { name: "Dust Menu demo" });
  const basics = menu.getByRole("link", { name: "Basics" });
  const word = basics.locator("[data-dust-word]");
  await expect(word).toHaveCSS("filter", /url/);
  await basics.hover();
  await expect(word).toHaveCSS("filter", "none");
  await expect(menu.getByRole("link", { name: "For agents" }).locator("[data-dust-word]")).toHaveCSS(
    "filter",
    /url/,
  );
  await page.mouse.move(2, 2);
  await expect(word).toHaveCSS("filter", /url/);
  await basics.click();
  await expect(page).toHaveURL(/\/basics$/);
});

test("the dust is off for readers who ask for more contrast", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  for (const word of await page.locator("[data-dust-word]").all()) {
    await expect(word).toHaveCSS("filter", "none");
  }
});
