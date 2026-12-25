import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidenceDirectory = resolve(process.cwd(), "../docs/qa/final-visual-review");
test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("landing and login match stable visual captures at desktop and mobile sizes", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.goto("/");
  await page.getByRole("heading", { name: /Catch silent quality regressions/ }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("Project owner · Karkala Shiva Reddy");
  expect(await footer.evaluate((element) => element.getBoundingClientRect().height)).toBeLessThanOrEqual(56);
  await page.screenshot({ path: resolve(evidenceDirectory, "landing-final-desktop-1672x941.png"), scale: "css" });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("radar-atlas-landing-desktop.png", { animations: "disabled", caret: "hide" });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidenceDirectory, "landing-final-mobile-375x812.png"), fullPage: true, scale: "css" });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("radar-atlas-landing-mobile.png", { animations: "disabled", caret: "hide" });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Statistics" }).click();
  await expect(page).toHaveURL(/#sample-analysis$/);
  const sampleDialog = page.getByRole("dialog", { name: "Paired sample analysis" });
  await expect(sampleDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sampleDialog).toBeHidden();
  const menuButton = page.locator('button[aria-controls="landing-menu"]');
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menuButton).toBeFocused();

  await page.getByRole("link", { name: /Open workspace/ }).click();
  await expect(page.getByRole("heading", { name: "Sign in to LLMQ" })).toBeVisible();
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(evidenceDirectory, "login-final-desktop-1672x941.png"), scale: "css" });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("radar-atlas-login-desktop.png", { animations: "disabled", caret: "hide" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidenceDirectory, "login-final-mobile-375x812.png"), fullPage: true, scale: "css" });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("radar-atlas-login-mobile.png", { animations: "disabled", caret: "hide" });
});

test("radar replay runs at 800 ms and collapses under reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const sweep = page.locator(".radar-sweep");
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await expect(sweep).toHaveClass(/radar-sweep-replay/);
  const standardDuration = await sweep.evaluate((element) => getComputedStyle(element).animationDuration);
  expect(Number.parseFloat(standardDuration)).toBeCloseTo(0.8, 2);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  const reducedDuration = await sweep.evaluate((element) => getComputedStyle(element).animationDuration);
  expect(Number.parseFloat(reducedDuration)).toBeLessThan(0.001);
});
