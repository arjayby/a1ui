import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/flip-ring");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-flip-ring]").scrollIntoViewIfNeeded();
});

const currentTitle = (page: import("@playwright/test").Page) =>
  page.locator("[data-flip-ring] li[data-current] a");

test("the wheel turns the ring instead of the page, and it settles on a card", async ({ page }) => {
  const ring = page.locator("[data-flip-ring] ul");
  const box = (await ring.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const scrolled = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await expect(currentTitle(page)).toHaveText("Letter Wheel");
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
  // At rest every card faces front again.
  await expect(ring).not.toHaveAttribute("data-flipped");
});

test("a drag round the middle turns the ring, and carries on when let go", async ({ page }) => {
  const ring = page.locator("[data-flip-ring] ul");
  const box = (await ring.boundingBox())!;
  const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
  const radius = Math.min(box.width, box.height) / 3;
  // From 3 o'clock to 6 o'clock, clockwise, quickly at the end.
  await page.mouse.move(cx + radius, cy);
  await page.mouse.down();
  for (let step = 1; step <= 8; step += 1) {
    const angle = (step / 8) * (Math.PI / 2);
    await page.mouse.move(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
  }
  await page.mouse.up();
  // A quarter of ten cards is two and a half; with its speed it goes further.
  await expect.poll(async () => currentTitle(page).textContent()).not.toBe("Card Vortex");
  await expect(ring).not.toHaveAttribute("data-flipped");
  await expect(page).toHaveURL(/\/blocks\/flip-ring$/);
});

test("the arrow keys step the ring and focus follows the card on top", async ({ page }) => {
  const nav = page.getByRole("navigation", { name: "More blocks" });
  await nav.getByRole("link", { name: "Card Vortex" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(nav.getByRole("link", { name: "Page Slivers" })).toBeFocused();
  await expect(currentTitle(page)).toHaveText("Page Slivers");
  await page.keyboard.press("End");
  await expect(currentTitle(page)).toHaveText("Spiral Text");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/blocks\/spiral-text$/);
});

test("a press on a card turns it to the top, and a press on the top card follows its link", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "More blocks" });
  await nav.getByRole("link", { name: "Letter Wheel" }).click();
  await expect(currentTitle(page)).toHaveText("Letter Wheel");
  await expect(page).toHaveURL(/\/blocks\/flip-ring$/);
  // Wait for the ring to come to rest, so the press is not a catch.
  await page.waitForTimeout(1200);
  await nav.getByRole("link", { name: "Letter Wheel" }).click();
  await expect(page).toHaveURL(/\/blocks\/letter-wheel$/);
});
