import { type Locator } from "@playwright/test";
import { expect, test } from "./fixtures";
import registry from "../registry.json" with { type: "json" };
import collections from "../src/lib/collections.json" with { type: "json" };

const titlesOf = (id: string) =>
  collections
    .find((collection) => collection.id === id)!
    .categories.flatMap(({ slugs }) => slugs)
    .map((slug) => registry.items.find(({ name }) => name === slug)!.title);

// Categories start closed, except the one holding the current page.
async function entryLinks(nav: Locator) {
  const closed = nav.locator('button[aria-expanded="false"]');
  while ((await closed.count()) > 0) await closed.first().click();
  return nav.locator('a[href^="/components/"], a[href^="/blocks/"]').allTextContents();
}

test("the sidebar lists each collection in full on desktop and mobile", async ({ page }) => {
  await page.goto("/basics");
  const sidebar = page.locator('[data-sidebar="content"]');
  // The showcase needs no opening: it is what the site leads with.
  await expect(
    sidebar
      .getByRole("navigation", { name: "Showcase" })
      .getByRole("link", { name: "Card Vortex", exact: true }),
  ).toBeVisible();
  for (const { id, title } of collections) {
    expect(await entryLinks(sidebar.getByRole("navigation", { name: title, exact: true }))).toEqual(
      titlesOf(id),
    );
  }
  await sidebar.getByRole("link", { name: "All extras", exact: true }).click();
  await expect(page).toHaveURL(/\/extras$/);
  await expect(page.getByRole("heading", { name: "Extras", exact: true })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Documentation", exact: true });
  for (const { id, title } of collections) {
    expect(await entryLinks(dialog.getByRole("navigation", { name: title, exact: true }))).toEqual(
      titlesOf(id),
    );
  }
  await dialog.getByRole("link", { name: "All basics", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Basics", exact: true })).toBeVisible();
});

test("a page names its collection, wherever its address puts it", async ({ page }) => {
  for (const [path, collection] of [
    ["/blocks/command-palette", "Basics"],
    ["/blocks/card-vortex", "Showcase"],
    ["/blocks/ascii-lens", "Extras"],
    ["/components/tabs", "Basics"],
  ]) {
    await page.goto(path);
    await expect(
      page
        .getByRole("navigation", { name: "breadcrumb", exact: true })
        .getByRole("link", { name: collection, exact: true }),
    ).toBeVisible();
  }
});

test("the old catalog pages redirect to the collections", async ({ request }) => {
  for (const [from, to] of [
    ["/components", "/basics"],
    ["/blocks", "/showcase"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(to);
  }
});

test("the retired design system page is not served", async ({ request }) => {
  const response = await request.get("/design-system");
  expect(response.status()).toBe(404);
});

test("existing page and Markdown links redirect to the migrated blocks", async ({ request }) => {
  for (const { name } of registry.items.filter((item) => item.type === "registry:block")) {
    for (const [oldPath, newPath] of [
      [`/components/${name}`, `/blocks/${name}`],
      [`/docs/components/${name}.md`, `/docs/blocks/${name}.md`],
    ]) {
      const response = await request.get(oldPath, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe(newPath);
      expect((await request.get(newPath)).ok()).toBeTruthy();
    }
  }
});

test("retired entries are absent from the site and generated install artifacts", async ({ request }) => {
  for (const name of [
    "toast-queue",
    "status-capsule",
    "select-menu",
    "orbit-dial",
    "multichain-swap",
    "crypto-wallet",
    "command-deck",
    "ascii-signal",
    "ascii-cloth",
  ]) {
    for (const url of [
      `/components/${name}`,
      `/blocks/${name}`,
      `/r/${name}.json`,
      `/docs/components/${name}.md`,
      `/docs/blocks/${name}.md`,
    ]) {
      expect((await request.get(url)).status(), url).toBe(404);
    }
  }
});
