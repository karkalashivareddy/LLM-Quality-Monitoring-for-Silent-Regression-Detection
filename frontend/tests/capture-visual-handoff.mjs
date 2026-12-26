import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const baseUrl = process.env.LLMQ_SMOKE_URL ?? "http://127.0.0.1:5180";
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!email || !password) throw new Error("Synthetic local credentials are required through environment variables.");

const output = path.resolve(import.meta.dirname, "../../docs/qa/final-visual-review");
mkdirSync(output, { recursive: true });
const pageErrors = [];
const consoleErrors = [];
const apiResponses = [];
const interactions = [];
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
  page.on("pageerror", (error) => pageErrors.push({ name: error.name }));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text().slice(0, 240));
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/v1/")) {
      apiResponses.push({ method: response.request().method(), path: url.pathname, status: response.status() });
    }
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Catch silent quality regressions/ }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(output, "live-integrated-landing-reference-1672x941.png"), scale: "css" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await page.waitForTimeout(900);
  interactions.push("landing: replayed the user-triggered conceptual radar sweep");
  await page.getByRole("link", { name: "Inspect sample" }).click();
  await page.getByRole("dialog", { name: "Paired sample analysis" }).waitFor();
  await page.waitForTimeout(250);
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Paired sample analysis" }).waitFor({ state: "hidden" });
  interactions.push("landing: opened the sample analysis dialog and closed it with Escape");

  await page.getByRole("link", { name: /Open workspace/ }).click();
  await page.getByRole("heading", { name: /Sign in to LLMQ/ }).waitFor();
  await page.setViewportSize({ width: 1672, height: 941 });
  const loginFrame = page.getByTestId("login-reference-frame");
  await loginFrame.waitFor();
  await loginFrame.evaluate((element) => { element.style.visibility = "hidden"; });
  await page.screenshot({ path: path.join(output, "login-before-frame-1672x941.png"), scale: "css" });
  await loginFrame.evaluate((element) => { element.style.removeProperty("visibility"); });
  await page.screenshot({ path: path.join(output, "login-final-desktop-1672x941.png"), scale: "css" });
  await page.setViewportSize({ width: 1280, height: 800 });
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  const login = await loginResponse;
  if (login.status() !== 200) throw new Error(`Synthetic local login returned ${login.status()}.`);
  const authToken = (await login.json()).accessToken;
  await page.waitForURL(/\/projects$/);
  interactions.push("login: authenticated with the local synthetic account; response 200");

  const projects = await page.evaluate(async (token) => {
    const response = await fetch("/api/v1/projects", { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error(`Project list returned ${response.status()}.`);
    return response.json();
  }, authToken);
  let populatedProject = null;
  for (const project of projects) {
    const response = await page.evaluate(async ({ token, id }) => fetch(`/api/v1/projects/${id}/comparisons?page=0&size=20`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(async (result) => ({ ok: result.ok, data: result.ok ? await result.json() : null })), { token: authToken, id: project.id });
    if (!response.ok) continue;
    const reports = response.data.content ?? response.data.items ?? [];
    if (reports.length) {
      populatedProject = { id: project.id, comparisonId: reports[0].id, name: project.name };
      break;
    }
  }
  if (!populatedProject) throw new Error("No real local comparison is available for the motion recording.");

  await page.goto(`${baseUrl}/projects/${populatedProject.id}`);
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(output, "live-integrated-dashboard-reference-1672x941.png"), scale: "css" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseUrl}/projects/${populatedProject.id}/comparisons/${populatedProject.comparisonId}`);
  await page.getByRole("heading", { name: /Baseline .* Candidate/ }).waitFor();
  await page.setViewportSize({ width: 1672, height: 941 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(output, "live-integrated-comparison-reference-1672x941.png"), scale: "css" });
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.goto(`${baseUrl}/projects`);
  await page.getByRole("heading", { name: "Projects", exact: true }).waitFor();
  let alternateProject = projects.find((project) => project.id !== populatedProject.id);
  if (!alternateProject) {
    await page.getByRole("button", { name: "New Project" }).click();
    await page.getByLabel("Project Name").fill("Motion review synthetic workspace");
    await page.getByLabel("Description").fill("Disposable synthetic workspace used to demonstrate project switching.");
    await page.getByRole("button", { name: "Create Project" }).click();
    await page.waitForURL(/\/projects\/[^/]+$/);
    const alternateId = new URL(page.url()).pathname.split("/").at(-1);
    alternateProject = { id: alternateId, name: "Motion review synthetic workspace" };
    interactions.push("projects: created a second disposable synthetic workspace using the UI");
  }

  await page.goto(`${baseUrl}/projects/${populatedProject.id}`);
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await page.waitForTimeout(900);
  interactions.push("dashboard: replayed the conceptual radar instrument");

  const chartDot = page.locator(".recharts-dot").first();
  if (await chartDot.count()) {
    await chartDot.hover();
    await page.waitForTimeout(350);
    const tooltipVisible = await page.locator(".recharts-tooltip-wrapper").evaluate((element) => {
      const style = getComputedStyle(element);
      return style.visibility !== "hidden" && style.opacity !== "0";
    }).catch(() => false);
    interactions.push(`dashboard: hovered a historical quality point; tooltip visible=${tooltipVisible}`);
  } else {
    interactions.push("dashboard: chart point interaction unavailable in this API state");
  }
  await page.screenshot({ path: path.join(output, "motion-dashboard-chart-final-1280x800.png") });

  const projectSelector = page.getByRole("combobox", { name: "Select project" });
  await projectSelector.selectOption(alternateProject.id);
  await page.waitForURL(new RegExp(`/projects/${alternateProject.id}$`));
  await page.locator("main > header").getByText(alternateProject.name).waitFor();
  interactions.push("dashboard: switched project through the visible project selector");
  await projectSelector.selectOption(populatedProject.id);
  await page.waitForURL(new RegExp(`/projects/${populatedProject.id}$`));
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();

  await page.getByRole("link", { name: "Quality Gates", exact: true }).click();
  await page.getByRole("heading", { name: "Quality Gates", exact: true }).waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(output, "motion-quality-gates-final-1280x800.png") });
  interactions.push("navigation: opened the project Quality Gates page from the sidebar");

  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.getByRole("link", { name: "Comparisons", exact: true }).click();
  await page.getByRole("heading", { name: "Comparisons", exact: true }).waitFor();
  await page.getByText(populatedProject.comparisonId, { exact: true }).click();
  await page.getByRole("heading", { name: /Baseline .* Candidate/ }).waitFor();
  const metricSelector = page.locator("main select").last();
  const metricOptions = await metricSelector.locator("option").evaluateAll((options) => options.map((option) => ({ value: option.value, label: option.textContent?.trim() ?? "" })));
  const selectedMetric = await metricSelector.inputValue();
  const alternateMetric = metricOptions.find((option) => option.value !== selectedMetric);
  if (alternateMetric) {
    await metricSelector.selectOption(alternateMetric.value);
    await page.getByText(`Decision basis for ${alternateMetric.label}`, { exact: false }).waitFor();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(output, "motion-comparison-metric-final-1280x800.png") });
    interactions.push(`comparison: switched API-backed metric from ${selectedMetric} to ${alternateMetric.value}`);
    await metricSelector.selectOption(selectedMetric);
  } else {
    interactions.push(`comparison: only one API-backed metric is available (${selectedMetric}); switching is unavailable without inventing data`);
  }

  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(output, "motion-comparison-mobile-375x812.png") });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Workspace navigation" });
  await drawer.waitFor();
  await page.waitForTimeout(250);
  await page.getByRole("link", { name: "Quality Gates", exact: true }).click();
  await page.getByRole("heading", { name: "Quality Gates", exact: true }).waitFor();
  interactions.push("mobile: opened the navigation drawer and followed its Quality Gates link");
  await drawer.waitFor({ state: "hidden" });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(output, "motion-quality-gates-mobile-375x812.png") });

  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("dialog", { name: "Workspace navigation" }).waitFor();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await page.getByRole("dialog", { name: "Workspace navigation" }).waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Quality overview" }).waitFor();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  const reducedDuration = await page.locator(".radar-sweep-replay").evaluate((element) => getComputedStyle(element).animationDuration).catch(() => "not present");
  interactions.push(`motion: reduced-motion replay animation duration=${reducedDuration}`);

  await context.close();
  await video.saveAs(path.join(output, "radar-atlas-motion-navigation-final-2026-12-26.webm"));
  writeFileSync(path.join(output, "motion-navigation-final-2026-12-26.json"), JSON.stringify({
    baseUrl,
    viewport: "1280x800 CSS px; scale 1; Chromium; Windows 11 host",
    loginStatus: login.status(),
    projectCountAtLogin: projects.length,
    switchedProject: alternateProject.name,
    comparisonMetricOptions: metricOptions,
    apiResponses,
    pageErrors,
    consoleErrors,
    unexpectedApiFailures: apiResponses.filter((response) => response.status >= 400 && !(response.path === "/api/v1/auth/refresh" && response.status === 401)),
    interactions,
    comparisonId: populatedProject.comparisonId,
    scenario: ["landing and radar replay", "sample dialog and Escape", "synthetic login", "project creation if required", "real visible project switch", "dashboard chart hover", "quality gates navigation", "comparison metric change", "mobile drawer navigation", "reduced-motion replay"],
  }, null, 2));
  console.log(JSON.stringify({ loginStatus: login.status(), apiResponses: apiResponses.length, pageErrors: pageErrors.length, consoleErrors: consoleErrors.length, interactionCount: interactions.length, video: "radar-atlas-motion-navigation-final-2026-12-26.webm" }));
} finally {
  await context.close();
  await browser.close();
}
