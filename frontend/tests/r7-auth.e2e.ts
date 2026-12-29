import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const email = process.env.R7_EMAIL;
const password = process.env.R7_PASSWORD;
const evidenceDir = resolve(process.env.R7_EVIDENCE_DIR ?? "test-results/r7-auth");
mkdirSync(evidenceDir, { recursive: true });
const screenshotPath = (name: string) => resolve(evidenceDir, name);
test.use({ trace: "off" });

test("real login, HttpOnly refresh recovery, and logout", async ({ page, context }) => {
  test.setTimeout(180_000);
  expect(email, "isolated test fixture email").toBeTruthy();
  expect(password, "isolated test fixture password").toBeTruthy();
  const refreshResponses: number[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith("/auth/refresh")) refreshResponses.push(response.status());
  });

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  const loginResponsePromise = page.waitForResponse((response) => response.url().endsWith("/auth/login"));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status(), "real backend login status").toBe(200);
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();

  const initialCookies = await context.cookies();
  const initialRefresh = initialCookies.find((cookie) => cookie.name === "llmq_refresh");
  expect(initialRefresh).toBeTruthy();
  expect(initialRefresh?.httpOnly).toBe(true);
  expect(initialRefresh?.sameSite).toBe("Strict");
  expect(initialRefresh?.secure).toBe(false); // application-test profile is HTTP-only and isolated
  const persistedKeys = await page.evaluate(() => [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
  ].map((key) => key.toLowerCase()));
  expect(persistedKeys.some((key) => /token|auth|access/.test(key))).toBe(false);
  await page.screenshot({ path: screenshotPath("r7-auth-projects-desktop.png"), fullPage: true });

  // The initial unauthenticated app load makes an expected refresh 401; isolate reload recovery here.
  refreshResponses.length = 0;
  await page.reload();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect.poll(() => refreshResponses.length).toBeGreaterThan(0);
  expect(refreshResponses[0]).toBe(200);
  const rotated = (await context.cookies()).find((cookie) => cookie.name === "llmq_refresh");
  expect(rotated).toBeTruthy();
  expect(rotated?.value).not.toBe(initialRefresh?.value);

  // Create review-only content in the disposable Testcontainers database through the actual UI.
  await page.getByRole("button", { name: "New Project" }).click();
  await page.getByLabel("Project Name").fill("R7 route review workspace");
  await page.getByLabel("Description").fill("Disposable browser review data");
  await page.getByRole("button", { name: "Create Project" }).click();
  await expect(page).toHaveURL(/\/projects\/[a-f0-9-]+$/i);
  const projectId = new URL(page.url()).pathname.split("/").at(-1)!;

  const routes = [
    ["project", `/projects/${projectId}`],
    ["datasets", `/projects/${projectId}/datasets`],
    ["dataset-detail", `/projects/${projectId}/datasets/${crypto.randomUUID()}`],
    ["prompts", `/projects/${projectId}/prompts`],
    ["prompt-detail", `/projects/${projectId}/prompts/${crypto.randomUUID()}`],
    ["models", `/projects/${projectId}/models`],
    ["model-detail", `/projects/${projectId}/models/${crypto.randomUUID()}`],
    ["runs", `/projects/${projectId}/runs`],
    ["run-detail", `/projects/${projectId}/runs/${crypto.randomUUID()}`],
    ["comparisons", `/projects/${projectId}/comparisons`],
    ["comparison-detail", `/projects/${projectId}/comparisons/${crypto.randomUUID()}`],
    ["gates", `/projects/${projectId}/gates`],
    ["gate-detail", `/projects/${projectId}/gates/${crypto.randomUUID()}`],
    ["alerts", `/projects/${projectId}/alerts`],
    ["alert-detail", `/projects/${projectId}/alerts/${crypto.randomUUID()}`],
    ["trends", `/projects/${projectId}/trends`],
    ["trend-detail", `/projects/${projectId}/trends/${crypto.randomUUID()}`],
    ["settings", `/projects/${projectId}/settings`],
  ] as const;
  const routeErrors: string[] = [];
  page.on("pageerror", (error) => routeErrors.push(error.name));
  for (const [name, route] of routes) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route);
    await page.locator("body").waitFor({ state: "visible" });
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await page.screenshot({ path: screenshotPath(`r7-route-${name}-desktop.png`), fullPage: true });
    if (name === "trends") {
      await expect(page.getByRole("heading", { name: "No observations available" })).toBeVisible();
      await expect(page.getByText(/Infinity/)).toHaveCount(0);
      await page.screenshot({ path: screenshotPath("r7-phase1-trends-empty-desktop.png"), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await page.locator("body").waitFor({ state: "visible" });
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await page.screenshot({ path: screenshotPath(`r7-route-${name}-mobile.png`), fullPage: true });
    if (name === "trends") {
      await expect(page.getByRole("heading", { name: "No observations available" })).toBeVisible();
      await page.screenshot({ path: screenshotPath("r7-phase1-trends-empty-mobile.png"), fullPage: true });
    }
  }
  expect(routeErrors, "uncaught browser exceptions across authenticated route patterns").toEqual([]);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).some((cookie) => cookie.name === "llmq_refresh")).toBe(false);
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/login$/);
  await page.screenshot({ path: screenshotPath("r7-auth-login-after-logout.png"), fullPage: true });
});
