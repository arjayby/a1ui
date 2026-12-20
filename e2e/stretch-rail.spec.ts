import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/stretch-rail");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator(".stretch-rail-demo").scrollIntoViewIfNeeded();
});

const parts = (page: Page) => ({
  copy: page.getByRole("region", { name: "Scrollable Stretch Rail demo" }),
  rail: page.getByRole("navigation", { name: "Demo sections" }),
});
/** The name of the tallest marker. */
const tallest = (page: Page) =>
  parts(page)
    .rail.getByRole("link")
    .evaluateAll((links) =>
      links
        .reduce((tall, link) =>
          link.getBoundingClientRect().height > tall.getBoundingClientRect().height ? link : tall,
        )
        .getAttribute("aria-label"),
    );

test("scrolling moves the stretch through every section to the last", async ({ page }) => {
  const { copy, rail } = parts(page);
  expect(await tallest(page)).toBe("Brief");
  const { max } = await copy.evaluate((element) => ({ max: element.scrollHeight - element.clientHeight }));
  const seen = new Set<string>();
  for (let step = 0; step <= 40; step += 1) {
    await copy.evaluate((element, top) => element.scrollTo({ top }), (max * step) / 40);
    await page.waitForTimeout(30);
    seen.add((await rail.locator("[aria-current]").getAttribute("aria-label")) ?? "");
  }
  expect([...seen]).toEqual(["Brief", "Shapes", "Scrolling", "Peeking", "Dragging", "Links", "Stillness"]);
  await expect.poll(() => tallest(page)).toBe("Stillness");
});

test("the pointer peeks without scrolling and the stretch returns after it", async ({ page }) => {
  const { copy, rail } = parts(page);
  const box = await rail.boundingBox();
  if (!box) throw new Error("The rail is missing");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 10);
  await expect.poll(() => tallest(page)).toBe("Stillness");
  await expect(rail.getByText("Stillness")).toBeVisible();
  expect(await copy.evaluate((element) => element.scrollTop)).toBe(0);
  await page.mouse.move(box.x - 200, box.y);
  await expect.poll(() => tallest(page)).toBe("Brief");
  await expect(rail.getByText("Stillness")).toHaveCount(0);
});

test("a click scrolls to the section and updates the URL", async ({ page }) => {
  const { rail } = parts(page);
  const marker = rail.getByRole("link", { name: "Peeking" });
  await marker.click();
  await expect(marker).toHaveAttribute("aria-current", "location");
  await expect(page).toHaveURL(/#stretch-demo-peeking$/);
});

test("dragging scrolls the page, however short the drag", async ({ page }) => {
  const { copy, rail } = parts(page);
  const box = await rail.boundingBox();
  if (!box) throw new Error("The rail is missing");
  const top = () => copy.evaluate((element) => element.scrollTop);
  const max = await copy.evaluate((element) => element.scrollHeight - element.clientHeight);
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(x, box.y + box.height - 5, { steps: 12 });
  await page.mouse.up();
  await expect.poll(top).toBeGreaterThanOrEqual(max - 1);

  // Pressed near the start and moved a few pixels: that is where the page should go.
  await page.mouse.move(x, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(x, box.y + 22, { steps: 4 });
  await page.mouse.up();
  await expect(rail.getByRole("link", { name: "Brief" })).toHaveAttribute("aria-current", "location");
  await expect.poll(top).toBeLessThanOrEqual(1);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 412, height: 840 } });

  // The stretch moves under the finger, so how long it rests must not change where the tap goes.
  for (const hold of [0, 90, 300]) {
    test(`a tap held for ${hold}ms goes to the marker it touched`, async ({ page }) => {
      const { rail } = parts(page);
      const marker = rail.getByRole("link", { name: "Dragging" });
      const box = await marker.boundingBox();
      if (!box) throw new Error("The marker is missing");
      const touch = await page.context().newCDPSession(page);
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
      await expect(rail.getByText("Dragging")).toBeVisible();
      await page.waitForTimeout(hold);
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect(page).toHaveURL(/#stretch-demo-dragging$/);
      await expect(marker).toHaveAttribute("aria-current", "location");
    });
  }
});
