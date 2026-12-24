import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidenceDirectory = resolve(process.cwd(), "../docs/qa/review-evidence");

test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("shows an accessible, clearly labelled deterministic statistical sample", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Your AI changed.*Did its quality/ })).toBeVisible();
  await expect(page.getByText("Illustrative sample data").first()).toBeVisible();

  const artwork = page.getByRole("img", { name: "Paired baseline and candidate quality observations" });
  await expect(artwork).toBeVisible();
  await expect(artwork.locator("title")).toHaveText("Paired baseline and candidate quality observations");
  await expect(artwork.locator("desc")).toContainText("24 illustrative baseline and candidate scores");

  const result = page.locator("#sample-analysis");
  await expect(result.getByRole("heading", { name: "REGRESSION" })).toBeVisible();
  const before = await result.innerText();
  await result.getByRole("button", { name: "Re-run sample calculation" }).click();
  await expect(result).toContainText("n = 24");
  expect(await result.innerText()).toBe(before);
  await page.waitForTimeout(400);

  await page.screenshot({ path: resolve(evidenceDirectory, "landing-final-desktop-1440x900.png"), fullPage: true });
  await artwork.screenshot({ path: resolve(evidenceDirectory, "landing-observatory-1440x900.png") });
});

test("has no placeholder footer links or unsupported numeric and webhook claims", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).getAttribute("href")));
  expect(hrefs).not.toContain("#");
  for (const href of hrefs) {
    if (href?.startsWith("#")) await expect(page.locator(href)).toHaveCount(1);
  }

  const bodyText = (await page.locator("body").textContent()) ?? "";
  expect(bodyText).not.toContain("95%+");
  expect(bodyText).not.toContain("<100ms");
  expect(bodyText).not.toContain("0 False Positives");
  expect(bodyText.toLowerCase()).not.toContain("webhook");
  await expect(page.locator("#sample-analysis")).toContainText("No provider request or production alert is made.");

  const footerLinks = page.getByRole("navigation", { name: "Product links" });
  await footerLinks.getByRole("link", { name: "Method" }).click();
  await expect(page).toHaveURL(/#method$/);
  await footerLinks.getByRole("link", { name: "Sample analysis" }).click();
  await expect(page).toHaveURL(/#sample-analysis$/);
});

test("keeps the landing page within desktop, tablet and mobile viewports", async ({ page }) => {
  const viewports = [
    { name: "desktop-1440x900", width: 1440, height: 900 },
    { name: "tablet-1024x768", width: 1024, height: 768 },
    { name: "tablet-768x1024", width: 768, height: 1024 },
    { name: "mobile-390x844", width: 390, height: 844 },
    { name: "mobile-360x800", width: 360, height: 800 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Your AI changed.*Did its quality/ })).toBeVisible();
    await page.waitForTimeout(400);
    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `${viewport.name} horizontal overflow`).toBeLessThanOrEqual(dimensions.viewport);
    await page.screenshot({
      path: resolve(evidenceDirectory, `landing-final-${viewport.name}.png`),
      fullPage: true,
      style: "header { position: static !important; }",
    });
  }
});

test("reduces the user-triggered artwork transition when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#sample-analysis").getByRole("button", { name: "Re-run sample calculation" }).click();
  const duration = await page.locator("#sample-analysis > div").first().evaluate((element) => getComputedStyle(element).animationDuration);
  expect(duration).toBe("1e-05s");
});

test("renders and replays the public landing without uncaught page errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Re-run sample calculation" }).click();
  await expect(page.getByRole("heading", { name: "REGRESSION" })).toBeVisible();
  expect(errors).toEqual([]);
});
