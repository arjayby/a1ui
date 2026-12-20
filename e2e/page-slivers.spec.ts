import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/page-slivers");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-page-slivers]").scrollIntoViewIfNeeded();
});

test("the sliver under the pointer widens and opens its page", async ({ page }) => {
  const row = page.getByRole("navigation", { name: "More blocks" });
  const sliver = row.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Film Reel" }) });
  const width = async () => (await sliver.boundingBox())?.width ?? 0;
  const rest = await width();
  await sliver.hover();
  await expect.poll(width).toBeGreaterThan(rest * 2);
  await sliver.getByRole("link").click();
  await expect(page).toHaveURL(/\/blocks\/film-reel$/);
});

test("keyboard focus moves the lens and Enter opens the page", async ({ page }) => {
  const row = page.getByRole("navigation", { name: "More blocks" });
  const last = row.getByRole("link", { name: "Text Banner" });
  const width = async () => (await last.boundingBox())?.width ?? 0;
  const rest = await width();
  await row.getByRole("link", { name: "Spiral Text" }).focus();
  await page.keyboard.press("Tab");
  await expect(last).toBeFocused();
  // At once: there is nothing to wait for between one Tab and the next.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await width()).toBeGreaterThan(rest * 1.5);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/blocks\/text-banner$/);
});
