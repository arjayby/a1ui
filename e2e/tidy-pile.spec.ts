import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/tidy-pile");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator("[data-tidy-pile]").scrollIntoViewIfNeeded();
});

test("the cards tidy into rows and scatter again", async ({ page }) => {
  const pile = page.getByRole("navigation", { name: "More blocks" });
  await pile.getByRole("button", { name: "Tidy up" }).click();
  await expect(pile).toHaveAttribute("data-state", "tidy");
  const tops = async () =>
    Promise.all(
      (await pile.getByRole("listitem").all())
        .slice(0, 4)
        .map(async (card) => Math.round((await card.boundingBox())!.y)),
    );
  // The first row lines up once the cards have landed.
  await expect.poll(async () => new Set(await tops()).size).toBe(1);
  await pile.getByRole("button", { name: "Scatter" }).click();
  await expect(pile).toHaveAttribute("data-state", "pile");
  await expect.poll(async () => new Set(await tops()).size).toBeGreaterThan(1);
});

test("a thrown card glides on and stays inside the pile", async ({ page }) => {
  const pile = page.locator("[data-tidy-pile] ul");
  const room = (await pile.boundingBox())!;
  const card = page
    .getByRole("navigation", { name: "More blocks" })
    .getByRole("listitem")
    .filter({ hasText: "Film Reel" });
  const start = (await card.boundingBox())!;
  const [x, y] = [start.x + start.width / 2, start.y + start.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 4 });
  await page.mouse.move(x + 160, y, { steps: 2 });
  await page.mouse.up();
  // Let go at speed, it carries on past where the pointer stopped.
  await expect.poll(async () => (await card.boundingBox())!.x).toBeGreaterThan(start.x + 170);
  await page.waitForTimeout(1200);
  const end = (await card.boundingBox())!;
  expect(end.x + end.width).toBeLessThanOrEqual(room.x + room.width + 30);
  // The drag did not follow the link.
  await expect(page).toHaveURL(/\/blocks\/tidy-pile$/);
});

test("a tap on a card follows its link", async ({ page }) => {
  const pile = page.getByRole("navigation", { name: "More blocks" });
  await pile.getByRole("button", { name: "Tidy up" }).click();
  await pile.getByRole("link", { name: "Letter Wheel" }).click();
  await expect(page).toHaveURL(/\/blocks\/letter-wheel$/);
});
