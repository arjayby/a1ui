import { expect, test } from "./fixtures";

test("panels glide to their height, reverse smoothly mid-open, and keep one item open", async ({ page }) => {
  await page.goto("/components/accordion");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  const frame = page.locator(".demo-frame");
  const about = frame.getByRole("button", { name: "What is a1ui?" });
  const install = frame.getByRole("button", { name: "How do I add a component?" });
  // The demo starts with every item closed.
  await expect(about).toHaveAttribute("aria-expanded", "false");
  await expect(frame.getByRole("region")).toHaveCount(0);

  const opening = await install.evaluate(async (button: HTMLElement) => {
    const item = button.closest('[data-slot="accordion-item"]')!;
    const chevron = () => new DOMMatrix(getComputedStyle(item.querySelector("svg")!).transform);
    button.click();
    const heights: number[] = [];
    const angles: number[] = [];
    const opacities: number[] = [];
    const began = performance.now();
    while (performance.now() - began < 450) {
      const panel = item.querySelector<HTMLElement>('[data-slot="accordion-content"]');
      heights.push(panel?.getBoundingClientRect().height ?? 0);
      const first = panel?.querySelector('[data-slot="accordion-content-inner"] > *');
      opacities.push(first ? Number(getComputedStyle(first).opacity) : 0);
      const { a, b } = chevron();
      angles.push(Math.abs((Math.atan2(b, a) * 180) / Math.PI));
      await new Promise(requestAnimationFrame);
    }
    const panel = item.querySelector<HTMLElement>('[data-slot="accordion-content"]')!;
    return { heights, angles, opacities, final: panel.scrollHeight };
  });
  expect(opening.heights.some((h) => h > 4 && h < opening.final - 4)).toBe(true);
  expect(opening.angles.some((angle) => angle > 20 && angle < 160)).toBe(true);
  expect(opening.opacities.some((opacity) => opacity > 0.05 && opacity < 0.95)).toBe(true);
  await expect(install).toHaveAttribute("aria-expanded", "true");
  await expect(about).toHaveAttribute("aria-expanded", "false");
  await expect(frame.getByRole("region")).toHaveCount(1);
  await expect(frame.getByRole("region")).toContainText("Pass its registry URL to the shadcn CLI");

  // Clicking again mid-open turns the panel around from where it is, without a jump.
  const interrupted = await frame
    .getByRole("button", { name: "Can I change the code?" })
    .evaluate(async (button: HTMLElement) => {
      const item = button.closest('[data-slot="accordion-item"]')!;
      const height = () =>
        item.querySelector('[data-slot="accordion-content"]')?.getBoundingClientRect().height ?? 0;
      button.click();
      const began = performance.now();
      while (performance.now() - began < 110) await new Promise(requestAnimationFrame);
      const before = height();
      button.click();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const after: number[] = [];
      while (performance.now() - began < 700) {
        after.push(height());
        await new Promise(requestAnimationFrame);
      }
      return { before, after };
    });
  expect(interrupted.before).toBeGreaterThan(2);
  expect(interrupted.after[0]).toBeLessThanOrEqual(interrupted.before + 8);
  expect(interrupted.after.at(-1)).toBe(0);

  await about.focus();
  await page.keyboard.press("Enter");
  await expect(about).toHaveAttribute("aria-expanded", "true");
  await expect(install).toHaveAttribute("aria-expanded", "false");
});

test("plus icon and multiple mode open instantly on mobile with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/components/accordion");
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true");
  await page.getByRole("button", { name: /^Icon:/ }).click();
  await page.getByRole("menuitem", { name: "plus", exact: true }).click();
  await page.getByRole("button", { name: /^Mode:/ }).click();
  await page.getByRole("menuitem", { name: "multiple", exact: true }).click();
  const frame = page.locator(".demo-frame");
  await expect(frame.locator('[data-slot="accordion-icon"][data-icon="plus"]')).toHaveCount(3);

  const install = frame.getByRole("button", { name: "How do I add a component?" });
  const height = await install.evaluate(async (button: HTMLElement) => {
    button.click();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const panel = button
      .closest('[data-slot="accordion-item"]')!
      .querySelector<HTMLElement>('[data-slot="accordion-content"]')!;
    return { now: panel.getBoundingClientRect().height, full: panel.scrollHeight };
  });
  expect(height.now).toBeGreaterThan(0);
  expect(Math.abs(height.now - height.full)).toBeLessThanOrEqual(1);
  await expect(frame.getByRole("region")).toHaveCount(1);
  // Multiple mode keeps the first panel open while a second one opens.
  await frame.getByRole("button", { name: "What is a1ui?" }).click();
  await expect(frame.getByRole("region")).toHaveCount(2);

  const bar = install.locator('[data-slot="accordion-plus-vertical"]');
  const angle = await bar.evaluate((element) => {
    const { a, b } = new DOMMatrix(getComputedStyle(element).transform);
    return Math.round((Math.atan2(b, a) * 180) / Math.PI);
  });
  expect(Math.abs(angle)).toBe(90);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("catalog, registry, and agent docs include the accordion", async ({ page, request }) => {
  await page.goto("/components");
  await page.locator('.catalog-row-link[href="/components/accordion"]').click();
  await expect(page.getByRole("heading", { name: "Accordion", exact: true })).toBeVisible();
  const item = await (await request.get("/r/accordion.json")).json();
  expect(item.type).toBe("registry:component");
  expect(item.dependencies).toEqual(expect.arrayContaining(["motion", "@base-ui/react"]));
  expect(item.files[0].target).toBe("components/animated/accordion.tsx");
  expect(item.files[0].content).toContain("export function AccordionTrigger");
  const guide = await request.get("/docs/components/accordion.md");
  expect(guide.ok()).toBe(true);
  expect(await guide.text()).toContain("@/components/animated/accordion");
});

test("an unbreakable word wraps and leaves the chevron in its container", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/break-ui?data=worst&only=accordion");
  const accordion = page.locator('[data-slot="accordion"]');
  const { right, icons, inner } = await accordion.evaluate((element) => ({
    right: element.getBoundingClientRect().right,
    icons: [...element.querySelectorAll('[data-slot="accordion-icon"]')].map(
      (icon) => icon.getBoundingClientRect().right,
    ),
    inner: [...element.querySelectorAll('[data-slot="accordion-content-inner"]')].map(
      (content) => content.scrollWidth - content.clientWidth,
    ),
  }));
  expect(icons).toHaveLength(4);
  for (const icon of icons) expect(icon).toBeLessThanOrEqual(right);
  for (const overflow of inner) expect(overflow).toBe(0);
});
