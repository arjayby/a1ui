import { type Locator, type Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const reel = (page: Page) => page.getByRole("region", { name: "Landscape paintings" });
const strip = (page: Page) => reel(page).getByRole("group", { name: "Film strip.", exact: false });
const status = (page: Page) => reel(page).getByRole("status");

async function expectInGate(page: Page, name: string) {
  await expect(status(page)).toHaveText(name);
  await expect
    .poll(async () => {
      const frame = (await strip(page).getByRole("group", { name, exact: true }).boundingBox())!;
      const bounds = (await strip(page).boundingBox())!;
      return Math.abs(frame.x + frame.width / 2 - bounds.x - bounds.width / 2);
    })
    .toBeLessThan(2);
}

async function opacities(stage: Locator) {
  return stage.evaluateAll((backdrops) =>
    backdrops.map((backdrop) => Number((backdrop as HTMLElement).style.opacity)),
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/blocks/film-reel");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await expect(page).toHaveTitle("Film Reel — Animated carousel menu for React | a1ui");
  await strip(page).scrollIntoViewIfNeeded();
  await expect(status(page)).toHaveText("Hudson River, 4 of 9");
});

test("dragging the strip scrubs the stage, then settles in the gate", async ({ page }) => {
  const backdrops = reel(page).locator("[data-film-reel-backdrop]");
  const bounds = (await strip(page).boundingBox())!;
  const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  // Half a frame or so: two pictures share the stage.
  await page.mouse.move(center.x - 50, center.y, { steps: 10 });
  const midway = await opacities(backdrops);
  expect(midway[3]).toBeGreaterThan(0);
  expect(midway[3]).toBeLessThan(1);
  expect(midway[4]).toBeGreaterThan(0);
  await page.mouse.up();
  await expect
    .poll(async () => (await opacities(backdrops)).filter((opacity) => opacity === 1).length)
    .toBe(1);
  await expect(page).toHaveURL(/\/blocks\/film-reel$/);
});

test("the frames either side of the gate curl away around the drum", async ({ page }) => {
  const width = async (name: string) =>
    (await strip(page)
      .getByRole("group", { name, exact: true })
      .locator("[data-film-reel-frame]")
      .boundingBox())!.width;
  const gate = await width("Hudson River, 4 of 9");
  const near = await width("Mount Starr King, 5 of 9");
  const far = await width("Haverstraw Bay, 6 of 9");
  expect(near).toBeLessThan(gate);
  expect(far).toBeLessThan(near);
});

test("arrows and keys step the gate across the loop seam", async ({ page }) => {
  await reel(page).getByRole("button", { name: "Previous frame" }).click();
  await expectInGate(page, "From Jerusalem, 3 of 9");
  await strip(page).focus();
  await page.keyboard.press("Home");
  await expectInGate(page, "Isola Bella, 1 of 9");
  await page.keyboard.press("ArrowLeft");
  await expectInGate(page, "Near Newport, 9 of 9");
  await reel(page).getByRole("button", { name: "Next frame" }).click();
  await expectInGate(page, "Isola Bella, 1 of 9");
  await expect(reel(page).getByRole("link", { name: "Isola Bella" })).toHaveAttribute(
    "href",
    "#plate-isola-bella",
  );
});

test("a side frame comes to the gate, and the frame in the gate opens its link", async ({ page }) => {
  const side = strip(page).getByRole("group", { name: "Mount Starr King, 5 of 9", exact: true });
  await side.locator("[data-film-reel-frame]").click();
  await expectInGate(page, "Mount Starr King, 5 of 9");
  await expect(page).toHaveURL(/\/blocks\/film-reel$/);
  await side.locator("[data-film-reel-frame]").click();
  await expect(page).toHaveURL(/#plate-mount-starr-king$/);
});

test("Enter on the strip opens the item in the gate", async ({ page }) => {
  await strip(page).focus();
  await page.keyboard.press("ArrowRight");
  await expectInGate(page, "Mount Starr King, 5 of 9");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#plate-mount-starr-king$/);
});

test("reduced motion cuts the strip and swaps the picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await reel(page).getByRole("button", { name: "Next frame" }).click();
  await expect(status(page)).toHaveText("Mount Starr King, 5 of 9");
  const opacity = await opacities(reel(page).locator("[data-film-reel-backdrop]"));
  expect(opacity).toEqual([0, 0, 0, 0, 1, 0, 0, 0, 0]);
  const frame = (await reel(page).locator('[aria-current="true"]').boundingBox())!;
  const bounds = (await strip(page).boundingBox())!;
  expect(Math.abs(frame.x + frame.width / 2 - bounds.x - bounds.width / 2)).toBeLessThan(2);
});

test("touch swipes work on narrow screens without overflowing the page", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  await page.goto("/blocks/film-reel");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await strip(page).scrollIntoViewIfNeeded();
  const bounds = (await strip(page).boundingBox())!;
  const session = await context.newCDPSession(page);
  const x = bounds.x + bounds.width - 40;
  const y = bounds.y + bounds.height / 2;
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let step = 1; step <= 12; step += 1) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - step * 20, y }],
    });
  }
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(status(page)).not.toHaveText("Hudson River, 4 of 9");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await context.close();
});

test("the registry includes installable source and its Motion and carousel dependencies", async ({
  request,
}) => {
  const response = await request.get("/r/film-reel.json");
  expect(response.ok()).toBeTruthy();
  const item = await response.json();
  expect(item.name).toBe("film-reel");
  expect(item.title).toBe("Film Reel");
  expect(item.files[0].path).toBe("src/registry/blocks/film-reel.tsx");
  expect(item.dependencies).toContain("embla-carousel-react@^8.6.0");
  expect(item.dependencies).toContain("motion");
  expect(item.files[0].content).toContain("export function FilmReel");
});

test("the strip never shows flat while the page loads", async ({ page }) => {
  // Sample every painted frame from the server markup on: a visible frame must already be curled.
  await page.addInitScript(() => {
    const samples: { visible: number; flat: number }[] = [];
    Object.assign(window, { reelSamples: samples });
    const sample = () => {
      const frames = Array.from(document.querySelectorAll<HTMLElement>("[data-film-reel-frame]"));
      const visible = frames.filter((frame) => getComputedStyle(frame).visibility === "visible");
      if (frames.length) {
        samples.push({
          visible: visible.length,
          flat: visible.filter((frame) => getComputedStyle(frame).transform === "none").length,
        });
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.reload();
  await expectInGate(page, "Hudson River, 4 of 9");
  const samples = await page.evaluate(
    () => (window as unknown as { reelSamples: { visible: number; flat: number }[] }).reelSamples,
  );
  expect(samples.at(-1)!.visible).toBeGreaterThan(3);
  expect(Math.max(...samples.map(({ flat }) => flat))).toBe(0);
});
