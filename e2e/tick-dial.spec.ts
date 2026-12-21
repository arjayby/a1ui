import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/tick-dial");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-tick-dial]").scrollIntoViewIfNeeded();
});

const currentLink = (page: import("@playwright/test").Page) =>
  page.getByRole("navigation", { name: "More blocks" }).locator('a[aria-current="true"]');

test("scrolling over the dial turns it one item at a time, and the page scrolls on at the end", async ({
  page,
}) => {
  const dial = page.locator("[data-tick-dial] [data-dial]");
  const box = (await dial.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(currentLink(page)).toHaveAccessibleName("Letter Wheel");
  const scrollY = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 100);
  await expect(currentLink(page)).toHaveAccessibleName("Stretch Rail");
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
  // The picture beside it changes with it.
  await expect(page.locator("[data-tick-dial] [data-picture]").nth(4)).toHaveCSS("opacity", "1");
  for (let turn = 0; turn < 6; turn += 1) await page.mouse.wheel(0, 100);
  await expect(currentLink(page)).toHaveAccessibleName("Section Rail");
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollY);
});

test("the arrow keys turn the dial and Enter opens the current item", async ({ page }) => {
  await currentLink(page).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(currentLink(page)).toHaveAccessibleName("Dust Menu");
  await expect(currentLink(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/blocks\/dust-menu$/);
});

test("a press on another label turns to it, and a press on the level one opens it", async ({ page }) => {
  const dial = page.getByRole("navigation", { name: "More blocks" });
  const label = dial.getByRole("link", { name: "Page Slivers" });
  await label.click();
  await expect(currentLink(page)).toHaveAccessibleName("Page Slivers");
  await expect(page).toHaveURL(/\/blocks\/tick-dial$/);
  // Once it has clicked into place, it lies level and opens.
  await expect
    .poll(async () => {
      const box = (await label.boundingBox())!;
      return Math.round(box.height);
    })
    .toBeLessThan(48);
  await label.click();
  await expect(page).toHaveURL(/\/blocks\/page-slivers$/);
});

test("dragging the dial up brings the next items round, without opening a link", async ({ page }) => {
  const dial = page.locator("[data-tick-dial] [data-dial]");
  const box = (await dial.boundingBox())!;
  const [x, y] = [box.x + box.width / 3, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 40, { steps: 4 });
  await page.mouse.move(x, y - 100, { steps: 6 });
  await page.waitForTimeout(100);
  await page.mouse.up();
  await expect(currentLink(page)).not.toHaveAccessibleName("Letter Wheel");
  await expect(page).toHaveURL(/\/blocks\/tick-dial$/);
  const index = await page
    .locator("[data-tick-dial] li")
    .evaluateAll((items) => items.findIndex((item) => item.querySelector('[aria-current="true"]')));
  expect(index).toBeGreaterThan(3);
  // It settles level on the item it stopped on.
  await expect
    .poll(() =>
      page
        .locator("[data-tick-dial] li")
        .nth(index)
        .evaluate((item) => (item as HTMLElement).style.transform),
    )
    .toMatch(/^rotate\(0(\.0+)?deg\)$/);
});
