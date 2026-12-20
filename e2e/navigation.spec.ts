import { expect, test } from "./fixtures";

test("navigation leads with the two signature pieces, then lists every navigation entry", async ({
  page,
}) => {
  await page.goto("/navigation");
  await expect(page).toHaveTitle("Playful React navigation | a1ui");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Navigation");
  await expect(page.getByRole("navigation", { name: "Particle menu demo" })).toBeVisible();
  await page.getByRole("button", { name: "Blocks", exact: true }).hover();
  await expect(page.locator(".card-vortex-demo-stage [data-card-vortex]")).toHaveAttribute(
    "data-state",
    "open",
  );

  const links = page.locator(".catalog-row-link");
  await expect(links).toHaveCount(11);
  await expect(links.first()).toHaveAttribute("href", "/blocks/card-vortex");
  await expect(page.getByRole("link", { name: "Tabs", exact: true })).toHaveAttribute(
    "href",
    "/components/tabs",
  );
});

test("every navigation entry opens a page that exists", async ({ page, request }) => {
  await page.goto("/navigation");
  const paths = await page
    .locator(".catalog-row-link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  for (const path of paths) expect((await request.get(path)).status(), path).toBe(200);
});

for (const width of [1440, 390, 320]) {
  test(`navigation fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/navigation");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
