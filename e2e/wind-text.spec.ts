import type { Locator } from "@playwright/test";

import { expect, test } from "./fixtures";

const pixels = (canvas: Locator) => canvas.evaluate((element: HTMLCanvasElement) => element.toDataURL());
const still = async (canvas: Locator) => {
  const before = await pixels(canvas);
  await canvas.page().waitForTimeout(150);
  return (await pixels(canvas)) === before;
};

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/wind-text");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator('[data-slot="wind-text"]').scrollIntoViewIfNeeded();
});

test("blows, hangs still when the air stops, and answers a press", async ({ page }) => {
  const block = page.locator('[data-slot="wind-text"]');
  const canvas = block.locator("canvas");
  await expect(block).toHaveAttribute("data-state", "threads");
  await expect(block).toHaveText("Hold on to your hat");
  expect(await still(canvas)).toBe(false);

  await page.getByRole("button", { name: "Still the air" }).click();
  await expect.poll(() => still(canvas), { timeout: 10_000 }).toBe(true);
  const hanging = await pixels(canvas);
  await block.click();
  await expect.poll(async () => (await pixels(canvas)) === hanging, { intervals: [30] }).toBe(false);
  // The puff passes and every thread hangs again.
  await expect.poll(() => still(canvas), { timeout: 10_000 }).toBe(true);

  await page.getByRole("button", { name: "Let it blow" }).click();
  await expect.poll(() => still(canvas)).toBe(false);
});

test("reduced motion holds the threads still, and more contrast shows solid letters", async ({ page }) => {
  const block = page.locator('[data-slot="wind-text"]');
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => still(block.locator("canvas"))).toBe(true);
  await block.hover();
  expect(await still(block.locator("canvas"))).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce", contrast: "more" });
  await expect(block).toHaveAttribute("data-state", "text");
});

for (const width of [1440, 390, 320]) {
  test(`stays inside the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('[data-slot="wind-text"]')).toHaveAttribute("data-state", "threads");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
