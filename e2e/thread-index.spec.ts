import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/thread-index");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-thread-index]").scrollIntoViewIfNeeded();
});

test("a string ties each pair of labels together", async ({ page }) => {
  const index = page.getByRole("navigation", { name: "Find a piece" });
  const strings = index.locator("path");
  await expect(strings).toHaveCount(14);
  // Each string runs from the dot beside a label on the left to one on the right.
  const dot = await index.locator("[data-thread-end='from:menu']").boundingBox();
  const box = (await index.boundingBox())!;
  const [, x, y] = /^M([\d.]+) ([\d.]+)Q/.exec((await strings.first().getAttribute("d"))!)!.map(Number);
  expect(box.x + x).toBeCloseTo(dot!.x + dot!.width / 2, 0);
  expect(box.y + y).toBeCloseTo(dot!.y + dot!.height / 2, 0);
});

test("pointing at a piece lights up what it suits, and the link works", async ({ page }) => {
  const index = page.getByRole("navigation", { name: "Find a piece" });
  const link = index.getByRole("link", { name: "Letter Wheel" });
  await expect(link).toHaveAccessibleDescription("Tied to Directory, Documentation");
  await link.hover();
  await expect(index.getByText("Directory", { exact: true }).locator("..")).toHaveCSS("opacity", "1");
  await expect(index.getByText("Gallery", { exact: true }).locator("..")).toHaveCSS("opacity", "0.3");
  await link.click();
  await expect(page).toHaveURL(/\/blocks\/letter-wheel$/);
});

test("a string bends with the pointer that crosses it", async ({ page }) => {
  const index = page.locator("[data-thread-index]");
  const box = (await index.boundingBox())!;
  const first = index.locator("path").first();
  const straight = await first.getAttribute("d");
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 4);
  await page.mouse.move(x, box.y + 50, { steps: 12 });
  await expect.poll(() => first.getAttribute("d")).not.toBe(straight);
});
