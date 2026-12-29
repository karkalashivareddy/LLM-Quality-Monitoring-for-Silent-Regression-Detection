import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "./a11y";

test("explains a deterministic paired sample through accessible method controls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Trace every shift in model quality/i })).toBeVisible();
  await expectNoAccessibilityViolations(page, "landing page");
  await expect(page.getByText("Illustrative paired sample", { exact: false }).first()).toBeVisible();
  const method = page.getByRole("navigation", { name: "Observation method stages" });
  await method.getByRole("button", { name: /03 Quantify change/ }).click();
  await expect(method.getByRole("button", { name: /03 Quantify change/ })).toHaveAttribute("aria-current", "step");
  await expect(page.locator(".atlas-stage-detail")).toContainText("Estimate paired change");
  const trigger = page.getByRole("link", { name: "Explore sample analysis" }).first();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Paired sample analysis" });
  await expect(dialog).toContainText("Synthetic, deterministic example");
  await expect(dialog).toContainText("n = 24");
  await dialog.getByText("Explore score distributions and paired observations").click();
  const cases = dialog.locator(".atlas-observatory-cases");
  const caseOne = cases.getByRole("button").first();
  await expect(caseOne).toHaveAttribute("aria-pressed", "true");
  const headerCells = await cases.locator(".atlas-observatory-cases__head > *").all();
  const rowCells = await caseOne.locator("> *").all();
  for (let index = 0; index < headerCells.length; index += 1) {
    const headerBox = await headerCells[index].boundingBox();
    const rowBox = await rowCells[index].boundingBox();
    expect(headerBox).not.toBeNull();
    expect(rowBox).not.toBeNull();
    expect(Math.abs(headerBox!.x - rowBox!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(headerBox!.width - rowBox!.width)).toBeLessThanOrEqual(1);
  }
  const before = await dialog.innerText();
  await dialog.getByRole("button", { name: "Replay sample calculation" }).click();
  expect(await dialog.innerText()).toBe(before);
  await expectNoAccessibilityViolations(page, "paired sample dialog");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("keeps public links and statistical disclosures truthful", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).getAttribute("href")));
  expect(hrefs).not.toContain("#");
  const text = (await page.locator("body").textContent()) ?? "";
  for (const unsupported of ["95%+", "<100ms", "0 False Positives", "webhook"]) expect(text.toLowerCase()).not.toContain(unsupported.toLowerCase());
  const footer = page.getByRole("navigation", { name: "Footer navigation" });
  await footer.getByRole("link", { name: "How it works" }).click();
  await expect(page).toHaveURL(/#method$/);
  await footer.getByRole("link", { name: "Evidence & sample analysis" }).click();
  await expect(page).toHaveURL(/#evidence-field$/);
  await page.getByRole("link", { name: "Explore sample analysis" }).first().click();
  await expect(page.getByRole("dialog", { name: "Paired sample analysis" })).toContainText("No provider request or production alert is made.");
});

test("reflows without document overflow at desktop, tablet and mobile widths", async ({ page }) => {
  for (const [width, height] of [[1920,1080],[1440,900],[1366,768],[1024,768],[768,1024],[390,844],[375,812],[320,720]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Trace every shift in model quality/i })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px overflow`).toBeLessThanOrEqual(width);
    if ([1024, 1366, 1440].includes(width)) {
      const hero = await page.locator(".atlas-landscape").boundingBox();
      const evidence = await page.locator(".atlas-evidence").boundingBox();
      expect(hero).not.toBeNull();
      expect(evidence).not.toBeNull();
      expect(evidence!.x).toBeGreaterThanOrEqual(hero!.x);
      expect(evidence!.x + evidence!.width).toBeLessThanOrEqual(hero!.x + hero!.width);
      expect(evidence!.y).toBeGreaterThanOrEqual(hero!.y);
      expect(evidence!.y + evidence!.height).toBeLessThanOrEqual(hero!.y + hero!.height);
      const copy = await page.locator(".atlas-landscape__content").boundingBox();
      expect(copy).not.toBeNull();
      expect(evidence!.x >= copy!.x + copy!.width || evidence!.x + evidence!.width <= copy!.x).toBe(true);
    }
  }
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open navigation" })).toBeFocused();
});

test("keeps the optical and water responses static under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Ripple lake" }).click();
  await expect(page.locator(".atlas-landscape__water-ripple")).toHaveCount(1);
  expect(await page.locator(".atlas-landscape__water-ripple").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  expect(await page.locator(".atlas-landscape__lens").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
});

test("activates the lake, method and sample dialog without browser errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Ripple lake" }).click();
  await page.getByRole("navigation", { name: "Observation method stages" }).getByRole("button", { name: /04 Quality gate/ }).click();
  await page.getByRole("link", { name: "Explore sample analysis" }).first().click();
  await page.getByRole("dialog", { name: "Paired sample analysis" }).getByRole("button", { name: "Replay sample calculation" }).click();
  expect(errors).toEqual([]);
});
