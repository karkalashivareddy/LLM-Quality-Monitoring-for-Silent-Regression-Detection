import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidenceDirectory = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence/final-visual-review");
test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("landing and sign-in keep their reviewed desktop and mobile compositions", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Trace every shift in model quality/i })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(evidenceDirectory, "living-atlas-landing-desktop.png") });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-landing-desktop.png", { animations: "disabled", caret: "hide" });
  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: resolve(evidenceDirectory, "living-atlas-landing-mobile.png") });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-landing-mobile.png", { animations: "disabled", caret: "hide" });
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(evidenceDirectory, "living-atlas-login-desktop.png") });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-login-desktop.png", { animations: "disabled", caret: "hide" });
  for (const label of ["Email address", "Password"]) expect(await page.getByLabel(label, { exact: true, selector: "input" }).evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: resolve(evidenceDirectory, "living-atlas-login-mobile.png") });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-login-mobile.png", { animations: "disabled", caret: "hide" });
});

test("lake response runs at a bounded duration and stops under reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Ripple lake" }).click();
  const ripple = page.locator(".atlas-landscape__water-ripple");
  await expect(ripple).toHaveCount(1);
  expect(Number.parseFloat(await ripple.evaluate((element) => getComputedStyle(element).animationDuration))).toBeCloseTo(1.4, 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await ripple.evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
});
