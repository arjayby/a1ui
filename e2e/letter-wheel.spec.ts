import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/letter-wheel");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.locator(".letter-wheel-demo").scrollIntoViewIfNeeded();
});

const parts = (page: Page) => ({
  list: page.getByRole("region", { name: "Typefaces", exact: true }),
  wheel: page.getByRole("navigation", { name: "Typefaces A to Z" }),
});
/** How far a letter's section sits below the top of the list. */
const offset = (page: Page, letter: string) =>
  page.locator(`#typefaces-${letter}`).evaluate((section) => {
    const list = section.parentElement as HTMLElement;
    return Math.abs(section.getBoundingClientRect().top - list.getBoundingClientRect().top);
  });

test("a letter scrolls the list to its section and turns to the top", async ({ page }) => {
  const { wheel } = parts(page);
  const outer = await page.evaluate(() => window.scrollY);
  const letter = wheel.getByRole("link", { name: "M", exact: true });
  await letter.click();
  await expect(letter).toHaveAttribute("aria-current", "location");
  await expect.poll(() => offset(page, "M")).toBeLessThanOrEqual(2);
  await expect(page).toHaveURL(/#typefaces-M$/);
  await expect
    .poll(async () => {
      const ring = await wheel.boundingBox();
      const glyph = await letter.boundingBox();
      if (!ring || !glyph) return Infinity;
      return Math.abs(glyph.x + glyph.width / 2 - (ring.x + ring.width / 2)) + Math.abs(glyph.y - ring.y);
    })
    .toBeLessThan(2);
  expect(await page.evaluate(() => window.scrollY)).toBe(outer);
});

test("scrolling the list turns the wheel, through to the last letter", async ({ page }) => {
  const { list, wheel } = parts(page);
  await list.evaluate((element) => {
    element.scrollTop = (element.querySelector("#typefaces-G") as HTMLElement).offsetTop;
  });
  await expect(wheel.locator("[aria-current]")).toHaveText("G");
  await list.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
  await expect(wheel.locator("[aria-current]")).toHaveText("Z");
});

test("every letter can be picked, also those near the end of the list", async ({ page }) => {
  const { wheel } = parts(page);
  for (const name of ["Z", "W", "V", "U", "T"]) {
    const letter = wheel.getByRole("link", { name, exact: true });
    await letter.focus();
    await page.keyboard.press("Enter");
    await expect(letter).toHaveAttribute("aria-current", "location");
  }
});

test("spinning the wheel scrolls the list and settles on a letter", async ({ page }) => {
  const { list, wheel } = parts(page);
  const box = await wheel.boundingBox();
  if (!box) throw new Error("The wheel is missing");
  const [x, y, radius] = [box.x + box.width / 2, box.y + box.height / 2, box.width * 0.42];
  const at = (degrees: number): [number, number] => {
    const angle = (degrees * Math.PI) / 180;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
  };
  await page.mouse.move(...at(60));
  await page.mouse.down();
  for (let degrees = 60; degrees >= 0; degrees -= 4) await page.mouse.move(...at(degrees));
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  // Held still first, so letting go is not a flick.
  await page.waitForTimeout(200);
  await page.mouse.up();
  await expect
    .poll(async () => offset(page, (await wheel.locator("[aria-current]").textContent()) ?? "A"))
    .toBeLessThanOrEqual(2);
  // A drag is not a click on the letter it ends on.
  await expect(page).not.toHaveURL(/#/);
});

test("the wheel is one tab stop, and typing or arrow keys turn it", async ({ page }) => {
  const { list, wheel } = parts(page);
  await list.focus();
  await page.keyboard.press("Tab");
  await expect(wheel.getByRole("link", { name: "A", exact: true })).toBeFocused();
  for (let press = 0; press < 3; press += 1) await page.keyboard.press("ArrowRight");
  await expect(wheel.locator("[aria-current]")).toHaveText("D");
  await page.keyboard.press("p");
  await expect(wheel.getByRole("link", { name: "P", exact: true })).toBeFocused();
  await expect(wheel.locator("[aria-current]")).toHaveText("P");
});

test("the arrow keys jump, so held keys never outrun the list", async ({ page }) => {
  const { wheel } = parts(page);
  await wheel.getByRole("link", { name: "A", exact: true }).focus();
  for (const letter of ["B", "C", "D"]) {
    await page.keyboard.press("ArrowRight");
    expect(await offset(page, letter)).toBeLessThanOrEqual(2);
  }
});

test("grabbing the wheel while the list glides never throws the list back", async ({ page }) => {
  const { list, wheel } = parts(page);
  const box = await wheel.boundingBox();
  if (!box) throw new Error("The wheel is missing");
  const at = (degrees: number): [number, number] => {
    const angle = (degrees * Math.PI) / 180;
    const radius = box.width * 0.42;
    return [
      box.x + box.width / 2 + Math.cos(angle) * radius,
      box.y + box.height / 2 + Math.sin(angle) * radius,
    ];
  };
  const top = () => list.evaluate((element) => element.scrollTop);
  await page.mouse.move(...at(60));
  // A click on a far letter, without moving the pointer off the place it will grab.
  await wheel.getByRole("link", { name: "P", exact: true }).dispatchEvent("click", { detail: 1 });
  await expect.poll(top).toBeGreaterThan(200);
  await page.mouse.down();
  await page.mouse.move(...at(57));
  let before = await top();
  // Turned forward, so the list may wait for the wheel but not run the other way.
  for (let degrees = 56; degrees >= 40; degrees -= 2) {
    await page.mouse.move(...at(degrees));
    const now = await top();
    expect(now).toBeGreaterThanOrEqual(before - 15);
    before = now;
  }
  await page.mouse.up();
});

test("reduced motion jumps straight to a letter", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const { wheel } = parts(page);
  await wheel.getByRole("link", { name: "H", exact: true }).click();
  expect(await offset(page, "H")).toBeLessThanOrEqual(2);
  await expect(wheel.locator("[aria-current]")).toHaveText("H");
});
