import { expect, test } from "@playwright/test";

test("observation stages remain discoverable and selectable across viewport widths", async ({ page }) => {
  for (const width of [320, 375, 390, 640, 768, 800, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const stages = page.getByRole("navigation", { name: "Observation method stages" });
    const buttons = stages.getByRole("button");
    await expect(buttons).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `document overflow at ${width}px`).toBe(true);
    if (width < 640) {
      await expect(stages.locator(".atlas-observation-nav__stages")).toHaveCSS("display", "grid");
      await stages.scrollIntoViewIfNeeded();
      for (const button of await buttons.all()) await expect(button).toBeInViewport();
    }
    await buttons.nth(3).click();
    await expect(buttons.nth(3)).toHaveAttribute("aria-current", "step");
  }
});
