import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";

const baseUrl = process.env.LLMQ_SMOKE_URL;
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!baseUrl || !email || !password) throw new Error("Set LLMQ_SMOKE_URL, LLMQ_SMOKE_EMAIL and the one-time synthetic LLMQ_SMOKE_PASSWORD.");
const evidence = resolve(process.cwd(), "../docs/qa/final-visual-review");
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on("pageerror", error => pageErrors.push(error.message));
try {
  const landing = await page.goto(baseUrl, { waitUntil: "networkidle" });
  assert.equal(landing?.status(), 200, "frontend container landing response");
  await page.getByRole("heading", { name: /Catch silent quality regressions/ }).waitFor();
  await page.screenshot({ path: resolve(evidence, "container-landing-desktop-1440x900.png"), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidence, "container-landing-mobile-375x812.png"), fullPage: true });
  await page.getByRole("link", { name: /Open workspace/ }).click();
  await page.getByRole("heading", { name: /Sign in to LLMQ/ }).waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: resolve(evidence, "container-login-desktop-1440x900.png"), fullPage: true });
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  const loginResponsePromise = page.waitForResponse(response => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: /^Sign in/ }).click();
  const loginResponse = await loginResponsePromise;
  assert.equal(loginResponse.status(), 200, "synthetic account login through frontend proxy");
  await page.waitForURL(/\/projects$/);
  await page.getByRole("heading", { name: "Projects", exact: true }).waitFor();
  let projectStatus;
  if (await page.getByText("Radar Atlas Container Review", { exact: true }).count()) {
    await page.getByRole("button", { name: "Open" }).first().click();
    projectStatus = "existing synthetic project opened";
  } else {
    await page.getByRole("button", { name: /New Project/ }).click();
    await page.getByLabel("Project Name").fill("Radar Atlas Container Review");
    await page.getByLabel("Description").fill("Disposable synthetic release verification project");
    const projectResponsePromise = page.waitForResponse(response => response.url().endsWith("/api/v1/projects") && response.request().method() === "POST");
    await page.getByRole("button", { name: /Create Project/ }).click();
    const projectResponse = await projectResponsePromise;
    assert.equal(projectResponse.status(), 201, "synthetic project creation");
    projectStatus = "created (HTTP " + projectResponse.status() + ")";
  }
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.screenshot({ path: resolve(evidence, "container-dashboard-desktop-1440x900.png"), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidence, "container-dashboard-mobile-375x812.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL(/\/login$/);
  assert.deepEqual(pageErrors, [], "no uncaught browser errors");
  console.log(JSON.stringify({ result: "PASS", browser: browser.version(), landing: landing.status(), login: loginResponse.status(), project: projectStatus, logout: "PASS", pageErrors: pageErrors.length, screenshots: ["container-landing-desktop-1440x900.png", "container-landing-mobile-375x812.png", "container-login-desktop-1440x900.png", "container-dashboard-desktop-1440x900.png", "container-dashboard-mobile-375x812.png"] }));
} finally {
  await browser.close();
}


