import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidenceDirectory = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence/final-visual-review");

test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("submits login by click or Enter through one form and presents a safe 401", async ({ page, browserName }) => {
  let requestCount = 0;
  const requestBodies: unknown[] = [];

  // Keep local-only demo credentials out of generic auth screenshots and tests.
  await page.route("**/local-demo.json", (route) => route.fulfill({ status: 404, body: "" }));
  await page.route("**/api/v1/auth/refresh", (route) => route.fulfill({ status: 401, contentType: "application/problem+json", body: '{"detail":"Session expired"}' }));
  await page.route("**/api/v1/auth/login", async (route) => {
    requestCount += 1;
    requestBodies.push(route.request().postDataJSON());
    await new Promise((resolveRequest) => setTimeout(resolveRequest, 250));
    await route.fulfill({
      status: 401,
      contentType: "application/problem+json",
      body: '{"detail":"private account lookup diagnostic"}',
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  const form = page.getByRole("form", { name: "Sign in" });
  const submit = form.getByRole("button", { name: "Sign in", exact: true });
  await expect(form).toBeVisible();
  await expect(form.getByLabel("Email address")).toHaveAttribute("autocomplete", "email");
  await expect(form.locator("#password")).toHaveAttribute("autocomplete", "current-password");
  await form.locator("#password").fill("sensitive-value");
  await form.getByRole("button", { name: "Show password" }).click();
  await expect(form.locator("#password")).toHaveAttribute("type", "text");
  await form.getByRole("button", { name: "Hide password" }).click();
  await expect(form.locator("#password")).toHaveAttribute("type", "password");
  await form.locator("#password").clear();
  await expect(page.getByText("Demo mode: use any email/password")).toHaveCount(0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.screenshot({ path: resolve(evidenceDirectory, "login-final-desktop-1440x900.png"), fullPage: true });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-login-form-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });

  await form.getByLabel("Email address").fill("member@example.com");
  await form.locator("#password").fill("not-a-real-password");
  const loginRequest = page.waitForRequest("**/api/v1/auth/login");
  const firstClick = submit.click();
  await loginRequest;
  await expect(submit).toBeDisabled();
  await page.keyboard.press("Enter");
  await firstClick;

  const alert = page.getByRole("alert");
  await expect(alert).toHaveText("Email or password is incorrect.");
  await expectNoAccessibilityViolations(page, "login error state", [".radar-figure"]);
  await expect(page.getByText("private account lookup diagnostic")).toHaveCount(0);
  expect(requestCount).toBe(1);
  expect(requestBodies).toEqual([{ email: "member@example.com", password: "not-a-real-password" }]);
  await page.screenshot({ path: resolve(evidenceDirectory, "login-final-401-1440x900.png"), fullPage: true });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.reload();
  await expect(form).toBeVisible();
  const mobileWidth = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(mobileWidth.document).toBeLessThanOrEqual(mobileWidth.viewport);
  await expectNoAccessibilityViolations(page, "login at 375px", [".radar-figure"]);
  await page.screenshot({ path: resolve(evidenceDirectory, "login-final-mobile-375x812.png"), fullPage: true });
  if (browserName === "chromium") await expect(page).toHaveScreenshot("living-atlas-login-form-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await form.getByLabel("Email address").fill("member@example.com");
  await form.locator("#password").fill("not-a-real-password");
  await form.locator("#password").press("Enter");
  await expect(form.getByRole("alert")).toHaveText("Email or password is incorrect.");
  expect(requestCount).toBe(2);
});

