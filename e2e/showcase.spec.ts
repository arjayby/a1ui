import { expect, test } from "./fixtures";

test("the showcase runs all twelve pieces live", async ({ page }) => {
  await page.goto("/showcase");
  await expect(page).toHaveTitle("Playful React navigation | a1ui");
  const pieces = page.locator(".showcase-piece");
  await expect(pieces.getByRole("heading", { level: 2 })).toHaveText([
    "Particle Menu",
    "Card Vortex",
    "Page Slivers",
    "Letter Wheel",
    "Stretch Rail",
    "Dust Menu",
    "Thread Index",
    "Tidy Pile",
    "Film Reel",
    "Tick Dial",
    "Flip Ring",
    "Section Rail",
  ]);
  await expect(pieces.locator(".demo-frame")).toHaveCount(12);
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
