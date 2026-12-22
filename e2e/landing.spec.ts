import { expect, test } from "./fixtures";

test("home introduces the library and its menu opens each section", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("A collection of animated menus for React | a1ui");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A collection of animated menus for React",
  );
  await expect(page.locator('[data-sidebar="sidebar"]')).toHaveCount(0);
  const menu = page.getByRole("navigation", { name: "Main navigation" });
  await expect(menu.getByRole("link")).toHaveText(["Showcase", "Basics", "Extras", "GitHub"], {
    ignoreCase: true,
  });
  await expect(page.getByRole("link", { name: "install it with your agent" })).toHaveAttribute(
    "href",
    "/agents",
  );
  await expect(menu.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/arjayby/a1ui",
  );

  await menu.getByRole("link", { name: "Basics", exact: true }).click();
  await expect(page).toHaveURL(/\/basics$/);
  await expect(page.getByRole("heading", { name: "Basics", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "a1ui", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A collection of animated menus for React",
  );
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Extras", exact: true })
    .click();
  await expect(page).toHaveURL(/\/extras$/);
  await expect(page.getByRole("heading", { name: "Extras", exact: true })).toBeVisible();
});

test("the monogram morphs when clicked", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const art = page.locator('.landing-card [data-slot="ascii-morph"]');
  await expect(art).toHaveAttribute("data-shape", "a1");
  await page.getByRole("button", { name: "Morph the a1ui monogram" }).click();
  await expect(art).toHaveAttribute("data-shape", "logo");
  await page.getByRole("button", { name: "Morph the a1ui monogram" }).click();
  await expect(art).toHaveAttribute("data-shape", "a1");
});

for (const width of [1440, 390, 320]) {
  test(`landing fits ${width}px in both themes with reduced motion`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    for (const theme of ["light", "dark"]) {
      await expect(page.locator("html")).toHaveClass(new RegExp(theme));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const menu = page.getByRole("navigation", { name: "Main navigation" });
      for (const name of ["Showcase", "Basics", "Extras", "GitHub"]) {
        const link = menu.getByRole("link", { name, exact: true });
        await link.scrollIntoViewIfNeeded();
        await expect(link).toBeVisible();
      }
      await page.getByRole("switch", { name: "Dark theme" }).click();
    }
  });
}

const menuItems = ["Showcase", "Basics", "Extras", "GitHub"];

for (const [width, height] of [
  [1340, 800],
  [1440, 900],
  [1920, 1080],
]) {
  test(`an open ring covers no other menu item at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    const menu = page.getByRole("navigation", { name: "Main navigation" });
    for (const name of ["Showcase", "Basics", "Extras"]) {
      await menu.getByRole("link", { name, exact: true }).hover();
      const ring = page.locator('.landing-menu [data-card-vortex][data-state="open"]');
      await expect(ring).toHaveCount(1);
      await expect(ring.locator("[data-card-vortex-card]").last()).toHaveCSS("opacity", "1");
      for (const other of menuItems.filter((item) => item !== name)) {
        const covered = await menu.getByRole("link", { name: other, exact: true }).evaluate((link) => {
          const cards = [
            ...document.querySelectorAll('[data-card-vortex][data-state="open"] [data-card-vortex-card]'),
          ].map((card) => card.getBoundingClientRect());
          return [...link.querySelectorAll("svg, span")].some((part) => {
            const box = part.getBoundingClientRect();
            return cards.some(
              (card) =>
                card.left < box.right &&
                card.right > box.left &&
                card.top < box.bottom &&
                card.bottom > box.top,
            );
          });
        });
        expect(covered, `${name}'s ring covers ${other}`).toBe(false);
      }
      await page.mouse.move(2, 2);
      await expect(ring).toHaveCount(0);
    }
  });
}

for (const name of ["Showcase", "Basics", "Extras"]) {
  test(`${name}'s eight previews show with their cards and stop once the ring closes`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
    const cards = page.getByRole("navigation", { name: `${name} previews`, includeHidden: true });
    // React hides a preview that is not running with display: none on its outermost elements.
    const built = cards.locator(".landing-preview:has(> *)");
    const shown = cards.locator(".landing-preview:has(> *:visible)");
    await expect(built).toHaveCount(8);
    await expect(shown).toHaveCount(0);
    await page.getByRole("link", { name, exact: true }).hover();
    await expect(shown).toHaveCount(8);
    await page.mouse.move(2, 2);
    await expect(shown).toHaveCount(0);
  });
}

test("on a compact screen the other menu items step back while a ring is open", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const items = page.locator(".landing-menu > ul > li");
  await page.getByRole("link", { name: "Showcase", exact: true }).hover();
  await expect(items.nth(0)).toHaveCSS("opacity", "1");
  for (const index of [1, 2, 3]) await expect(items.nth(index)).toHaveCSS("opacity", "0");
  await page.mouse.move(2, 2);
  for (const index of [1, 2, 3]) await expect(items.nth(index)).toHaveCSS("opacity", "1");
});
