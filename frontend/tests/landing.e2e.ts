import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidenceDirectory = resolve(process.cwd(), "../docs/qa/final-visual-review");

test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("shows an accessible, clearly labelled deterministic statistical sample", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(400);
  await expectNoAccessibilityViolations(page, "landing page", [".radar-figure"]);
  await expect(page.getByRole("heading", { name: /Catch silent quality regressions/ })).toBeVisible();

  const artwork = page.getByRole("img", { name: "Conceptual radar illustration" });
  await expect(artwork).toBeVisible();
  await expect(artwork.locator("title")).toHaveText("Conceptual radar illustration");
  await expect(artwork.locator("desc")).toContainText("engraved satellite dish");

  await page.screenshot({ path: resolve(evidenceDirectory, "landing-final-desktop-1440x900.png"), fullPage: true });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("radar-atlas-landing-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await artwork.screenshot({ path: resolve(evidenceDirectory, "landing-observatory-1440x900.png") });

  const sampleTrigger = page.getByRole("link", { name: "Inspect sample" });
  await sampleTrigger.click();
  const result = page.getByRole("dialog", { name: "Paired sample analysis" });
  await expect(page.getByText("Illustrative sample result").first()).toBeVisible();
  await page.screenshot({ path: resolve(evidenceDirectory, "landing-sample-expanded-dialog-1440x900.png") });
  await expectNoAccessibilityViolations(page, "paired sample dialog", [".radar-figure"]);
  await expect(result.getByRole("heading", { name: "REGRESSION" })).toBeVisible();
  await expect(result).toContainText("No provider request or production alert is made.");
  const before = await result.innerText();
  await result.getByRole("button", { name: "Re-run sample calculation" }).click();
  await expect(result).toContainText("n = 24");
  expect(await result.innerText()).toBe(before);
  await page.keyboard.press("Escape");
  await expect(result).toBeHidden();
  await expect(sampleTrigger).toBeFocused();
  await page.waitForTimeout(400);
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
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Statistics" }).click();
  await expect(page.getByRole("dialog", { name: "Paired sample analysis" })).toContainText("No provider request or production alert is made.");
  await page.keyboard.press("Escape");

  const footerLinks = page.getByRole("navigation", { name: "Footer links" });
  await footerLinks.getByRole("link", { name: "Method" }).click();
  await expect(page).toHaveURL(/#method$/);
  await footerLinks.getByRole("link", { name: "Sample analysis" }).click();
  await expect(page).toHaveURL(/#sample-analysis$/);
  await expect(page.getByRole("dialog", { name: "Paired sample analysis" })).toBeVisible();
});

test("keeps the landing page within desktop, tablet and mobile viewports", async ({ page, browserName }) => {
  test.setTimeout(90_000);
  const viewports = [
    { name: "desktop-1440x900", width: 1440, height: 900 },
    { name: "desktop-1366x900", width: 1366, height: 900 },
    { name: "desktop-1920x1080", width: 1920, height: 1080 },
    { name: "tablet-1024x768", width: 1024, height: 768 },
    { name: "tablet-768x1024", width: 768, height: 1024 },
    { name: "mobile-375x812", width: 375, height: 812 },
    { name: "mobile-390x844", width: 390, height: 844 },
    { name: "mobile-360x800", width: 360, height: 800 },
    { name: "mobile-320x720", width: 320, height: 720 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Catch silent quality regressions/ })).toBeVisible();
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
    if (browserName === "chromium" && viewport.name === "mobile-375x812") {
      await expect(page).toHaveScreenshot("radar-atlas-landing-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
    }
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator('button[aria-controls="landing-menu"]')).toHaveAttribute("aria-expanded", "false");
});

test("reduces the user-triggered artwork transition when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  const duration = await page.locator(".radar-sweep-replay").evaluate((element) => getComputedStyle(element).animationDuration);
  const durationSeconds = Number.parseFloat(duration) * (duration.trim().endsWith("ms") ? 0.001 : 1);
  expect(Number.isFinite(durationSeconds)).toBe(true);
  expect(durationSeconds).toBeLessThanOrEqual(0.00001);
});

test("renders and replays the public landing without uncaught page errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await page.getByRole("link", { name: "Inspect sample" }).click();
  await page.getByRole("dialog", { name: "Paired sample analysis" }).getByRole("button", { name: "Re-run sample calculation" }).click();
  await expect(page.getByRole("heading", { name: "REGRESSION", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
