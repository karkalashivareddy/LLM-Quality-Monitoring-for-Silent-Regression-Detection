import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const baseUrl = process.env.LLMQ_SMOKE_URL ?? "http://127.0.0.1:5180";
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!email || !password) throw new Error("Synthetic local credentials are required through environment variables.");

const output = path.resolve(import.meta.dirname, "../../docs/qa/final-visual-review");
mkdirSync(output, { recursive: true });
const errors = [];
const apiResponses = [];
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  recordVideo: { dir: output, size: { width: 1280, height: 800 } },
  reducedMotion: "no-preference",
});

try {
  const page = await context.newPage();
  const video = page.video();
  page.on("pageerror", (error) => errors.push(error.name));
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/v1/")) apiResponses.push({ method: response.request().method(), path: url.pathname, status: response.status() });
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Catch silent quality regressions/ }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await page.waitForTimeout(900);
  await page.getByRole("link", { name: "Inspect sample" }).click();
  await page.getByRole("dialog", { name: "Paired sample analysis" }).waitFor();
  await page.waitForTimeout(350);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Paired sample analysis" }).waitFor({ state: "hidden" });
  await page.getByRole("link", { name: /Open workspace/ }).click();
  await page.getByRole("heading", { name: /Sign in to LLMQ/ }).waitFor();
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: "Sign in" }).click();
  const login = await loginResponse;
  if (login.status() !== 200) throw new Error(`Synthetic local login returned ${login.status()}.`);
  const authToken = (await login.json()).accessToken;
  const populatedProject = await page.evaluate(async (token) => {
    const headers = { Authorization: `Bearer ${token}` };
    const projectsResponse = await fetch("/api/v1/projects", { headers });
    const projects = await projectsResponse.json();
    for (const project of projects) {
      const response = await fetch(`/api/v1/projects/${project.id}/comparisons?page=0&size=20`, { headers });
      if (!response.ok) continue;
      const data = await response.json();
      const reports = data.content ?? data.items ?? [];
      if (reports.length) return { projectId: project.id, comparisonId: reports[0].id };
    }
    return null;
  }, authToken);
  if (!populatedProject) throw new Error("No real local comparison is available for the motion recording.");
  await page.waitForURL(/\/projects$/);
  await page.goto(`${baseUrl}/projects/${populatedProject.projectId}`);
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(output, "motion-dashboard-final-1280x800.png") });
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await page.waitForTimeout(900);
  await page.getByRole("link", { name: "Comparisons", exact: true }).click();
  await page.getByRole("heading", { name: "Comparisons", exact: true }).waitFor();
  await page.getByText(populatedProject.comparisonId, { exact: true }).click();
  await page.getByRole("heading", { name: /Baseline .* Candidate/ }).waitFor();
  await page.locator("select").nth(1).selectOption("latency_ms");
  await page.locator("header").getByText(/latency_ms/).waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(output, "motion-comparison-detail-final-1280x800.png") });
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("dialog", { name: "Workspace navigation" }).waitFor();
  await page.waitForTimeout(250);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Workspace navigation" }).waitFor({ state: "hidden" });
  await page.waitForTimeout(300);

  await context.close();
  await video.saveAs(path.join(output, "radar-atlas-motion-navigation-final-2026-12-26.webm"));
  writeFileSync(path.join(output, "motion-navigation-final-2026-12-26.json"), JSON.stringify({
    baseUrl,
    viewport: "1280x800 CSS px; scale 1; Chromium; Windows 11 host",
    loginStatus: login.status(),
    apiResponses,
    pageErrors: errors,
    comparisonId: populatedProject.comparisonId,
    scenario: ["landing", "radar replay", "sample dialog open/escape close", "synthetic login", "real project selection", "populated dashboard", "comparison detail", "latency metric selector", "mobile drawer open/escape close"],
  }, null, 2));
  console.log(JSON.stringify({ loginStatus: login.status(), apiResponses: apiResponses.length, pageErrors: errors.length, video: "radar-atlas-motion-navigation-final-2026-12-26.webm" }));
} finally {
  await context.close();
  await browser.close();
}
