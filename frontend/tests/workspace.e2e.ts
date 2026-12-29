import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidenceDirectory = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "../docs/qa/final-visual-review");
const projectId = "project-qa-1";
const runCandidate = { id: "run-candidate", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-25T10:24:00Z" };
const metric = { name: "Answer quality", isBinary: false, baselineValue: 0.86, candidateValue: 0.79, diff: -0.07, pValue: 0.012, adjustedPValue: 0.012, ciLower: -0.11, ciUpper: -0.03, significant: true, practicallySignificant: true, sampleCount: 24, tolerance: 0.03, higherIsBetter: true, testMethod: "paired sign-flip", intervalMethod: "paired bootstrap", correctionMethod: "Holm", decision: "REGRESSION", details: "24 paired fixture cases" };
const latencyMetric = { name: "latency_ms", isBinary: false, baselineValue: 124.2, candidateValue: 123.8, diff: -0.4, pValue: 0.22, adjustedPValue: 0.44, ciLower: -1, ciUpper: 0.2, significant: false, practicallySignificant: false, sampleCount: 24, tolerance: 3, higherIsBetter: false, testMethod: "paired bootstrap", intervalMethod: "paired bootstrap", correctionMethod: "Holm", decision: "PASS", details: "24 paired fixture cases" };
const comparison = { id: "comparison-qa-1", baselineRunId: "run-baseline", candidateRunId: runCandidate.id, datasetVersionId: "dataset-version-1", verdict: "REGRESSION", metrics: [metric, latencyMetric], summary: "Synthetic end-to-end fixture", samplesNeeded: 0, createdAt: "2026-01-25T10:25:00Z" };
const createdComparison = { ...comparison, id: "comparison-created" };
const pairedRunItems = (runId: string, score: number, status: string) => Array.from({ length: 24 }, (_, index) => ({
  id: `${runId}-item-${index + 1}`,
  datasetItemId: `case-${String(index + 1).padStart(2, "0")}`,
  input: index === 0 ? "Synthetic test prompt" : `Synthetic comparison case ${index + 1}`,
  expectedOutput: "Synthetic expected answer",
  output: `Synthetic ${status.toLowerCase()} answer ${index + 1}`,
  status: "COMPLETED",
  latencyMs: 390 + index,
  scores: [
    { name: "Answer quality", value: score + ((index % 12) - 5.5) * 0.006 + (status === "candidate" ? ((index % 8) - 3.5) * 0.005 : 0) },
    { name: "latency_ms", value: 124.2 + ((index % 12) - 5.5) * 1.2 + (status === "candidate" ? -0.4 + ((index % 8) - 3.5) * 0.35 : 0) },
  ],
}));
const project = { id: projectId, name: "Support AI synthetic", description: "Disposable, synthetic browser review data", created_at: "2026-01-20T10:00:00Z", role: "ADMIN" };
const alternateProject = { id: "project-qa-2", name: "Alternate synthetic workspace", description: "Second synthetic project for switching tests", created_at: "2026-01-21T10:00:00Z", role: "EDITOR" };
const createdProject = { id: "project-created", name: "Release monitor", description: "Created in browser workflow test", createdAt: "2026-01-25T10:30:00Z", role: "ADMIN" };
const page = <T,>(content: T[], size = 20) => ({ content, number: 0, size, totalElements: content.length, totalPages: Math.max(1, Math.ceil(content.length / size)) });
const pagedRunItems = (items: ReturnType<typeof pairedRunItems>, url: URL) => {
  const number = Number(url.searchParams.get("page") ?? 0);
  const size = Number(url.searchParams.get("size") ?? 10);
  return { content: items.slice(number * size, (number + 1) * size), number, size, totalElements: items.length, totalPages: Math.max(1, Math.ceil(items.length / size)) };
};

test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("authenticates, renders dashboard evidence, and opens every project screen without browser errors", async ({ page: browser, browserName }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  const apiResponses: Array<{ path: string; status: number }> = [];
  browser.on("pageerror", (error) => errors.push(error.name));
  browser.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/v1/")) apiResponses.push({ path: url.pathname, status: response.status() });
  });
  browser.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await browser.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "local-e2e-only", user: { id: "user-qa", email: "review@example.test", name: "Review account" } });
    if (path === "/auth/refresh") return send({ accessToken: "local-e2e-only" });
    if (path === "/auth/logout") return route.fulfill({ status: 204 });
    if (path === "/me") return send({ id: "user-qa", email: "review@example.test", name: "Review account" });
    if (path === "/projects" && method === "GET") return send([project, alternateProject]);
    if (path === "/projects" && method === "POST") return send(createdProject, 201);
    if (path === "/projects/project-created" && method === "GET") return send(createdProject);
    if (path === `/projects/${projectId}` && method === "GET") return send(project);
    if (path === `/projects/${alternateProject.id}` && method === "GET") return send(alternateProject);
    if (path === `/projects/${projectId}/datasets/dataset-1` && method === "GET") return send({ id: "dataset-1", name: "Synthetic support set", description: "Synthetic fixture cases", createdAt: "2026-01-20T10:00:00Z", versionCount: 1 });
    if (/^\/projects\/[^/]+\/datasets\/[^/]+$/.test(path) && method === "GET") return send({ title: "Not found", status: 404 }, 404);
    if (path.endsWith("/runs") && method === "GET") return send(page([{ ...runCandidate, datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1" }, { id: "run-baseline", datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-22T09:18:00Z" }]));
    if (path.endsWith("/runs/run-baseline/items")) return send(pagedRunItems(pairedRunItems("run-baseline", 0.86, "baseline"), url));
    if (path.endsWith("/runs/run-candidate/items")) return send(pagedRunItems(pairedRunItems("run-candidate", 0.79, "candidate"), url));
    if (path.endsWith("/runs/run-candidate")) return send({ ...runCandidate, dataset_version_id: "dataset-version-1", prompt_version_id: "prompt-1", model_config_id: "model-1", total_items: 24, completed_items: 24, failed_items: 0 });
    if (path.endsWith("/runs/run-missing")) return send({ title: "Not found", status: 404 }, 404);
    if (path === `/projects/${alternateProject.id}/comparisons` && method === "GET") return send(page([]));
    if (path.endsWith("/comparisons") && method === "POST") return send(createdComparison, 201);
    if (path.endsWith("/comparisons") && method === "GET") return send(page([comparison]));
    if (path.endsWith("/comparisons/comparison-qa-1")) return send(comparison);
    if (path.endsWith("/comparisons/comparison-created")) return send(createdComparison);
    if (path.endsWith("/comparisons/comparison-missing")) return send({ title: "Not found", status: 404 }, 404);
    if (path.endsWith("/comparisons/comparison-qa-1/evidence")) {
      const metricName = url.searchParams.get("metricName") ?? "Answer quality";
      const number = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 10);
      const baseline = pairedRunItems("run-baseline", 0.86, "baseline");
      const candidate = pairedRunItems("run-candidate", 0.79, "candidate");
      const items = baseline.map((item, index) => ({ datasetItemId: item.datasetItemId, input: item.input, baseline: item.scores.find((score) => score.name === metricName)?.value, candidate: candidate[index].scores.find((score) => score.name === metricName)?.value })).filter((item) => Number.isFinite(item.baseline) && Number.isFinite(item.candidate));
      return send({ metricName, totalMatched: items.length, missingBaseline: 0, missingCandidate: 0, invalidValues: 0, number, page: number, size, items: items.slice(number * size, (number + 1) * size) });
    }
    if (path.endsWith("/trends/metrics")) return send([{ name: "Answer quality", unit: "score", higherIsBetter: true }, { name: "latency_ms", unit: "ms", higherIsBetter: false }]);
    if (path.endsWith("/trends")) {
      const trendFixtures = [
      { id: "trend-1", metricName: "Answer quality", value: 0.86, runId: "run-baseline", recordedAt: "2026-01-10T10:00:00Z" },
      { id: "trend-2", metricName: "Answer quality", value: 0.85, runId: "run-2", recordedAt: "2026-01-13T10:00:00Z" },
      { id: "trend-3", metricName: "Answer quality", value: 0.87, runId: "run-3", recordedAt: "2026-01-19T10:00:00Z" },
      { id: "trend-4", metricName: "Answer quality", value: 0.79, runId: "run-candidate", recordedAt: "2026-01-25T10:24:00Z" },
      { id: "latency-1", metricName: "latency_ms", value: 94, runId: "run-baseline", recordedAt: "2026-01-10T10:00:00Z" },
      { id: "latency-2", metricName: "latency_ms", value: 121, runId: "run-2", recordedAt: "2026-01-13T10:00:00Z" },
      { id: "latency-3", metricName: "latency_ms", value: 88, runId: "run-3", recordedAt: "2026-01-19T10:00:00Z" },
      { id: "latency-4", metricName: "latency_ms", value: 105, runId: "run-candidate", recordedAt: "2026-01-25T10:24:00Z" },
      ];
      const metricName = url.searchParams.get("metricName");
      return send(page(metricName ? trendFixtures.filter((point) => point.metricName === metricName) : trendFixtures));
    }
    if (path.endsWith("/alerts") && method === "GET") return send(page([{ id: "alert-1", type: "REGRESSION_DETECTED", severity: "CRITICAL", message: "Significant regression detected", acknowledged: false, createdAt: "2026-01-25T10:25:00Z", gatePolicyId: "gate-1", comparisonReportId: comparison.id }]));
    if (path.endsWith("/alerts/alert-1")) return send({ id: "alert-1", type: "REGRESSION_DETECTED", severity: "CRITICAL", message: "Significant regression detected", acknowledged: false, createdAt: "2026-01-25T10:25:00Z", gatePolicyId: "gate-1", comparisonReportId: comparison.id });
    if (path.endsWith("/datasets") && method === "GET") return send(page([{ id: "dataset-1", name: "Synthetic support set", description: "Synthetic fixture cases", createdAt: "2026-01-20T10:00:00Z", versionCount: 1 }]));
    if (path.endsWith("/datasets/dataset-1/versions/1/items")) return send(page([{ id: "case-1", input: "Synthetic test prompt", expectedOutput: "Synthetic expected answer", rubric: "Check factual accuracy", tags: ["fixture"], createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/datasets/dataset-1/versions") && method === "POST") return send({ id: "dataset-version-2", version: 2, description: "Browser created version", itemCount: 1, createdAt: "2026-01-25T10:30:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }, 201);
    if (path.endsWith("/datasets/dataset-1/versions") && method === "GET") return send(page([{ id: "dataset-version-1", version: 1, description: "Synthetic fixture", itemCount: 24, createdAt: "2026-01-20T10:00:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }]));
    if (path.endsWith("/prompts") && method === "GET") return send(page([{ id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/prompts") && method === "POST") return send({ id: "prompt-2", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "New synthetic version", version: 2, createdAt: "2026-01-25T10:30:00Z" }, 201);
    if (/\/prompts\/prompt-[12]$/.test(path)) { const id = path.split("/").at(-1)!; return send({ id, name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: id === "prompt-1" ? "Synthetic fixture" : "New synthetic version", version: id === "prompt-1" ? 1 : 2, createdAt: id === "prompt-1" ? "2026-01-20T10:00:00Z" : "2026-01-25T10:30:00Z" }); }
    if (/\/prompts\/prompt-[12]\/versions$/.test(path)) return send(page([{ id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models") && method === "GET") return send(page([{ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models") && method === "POST") return send({ id: "model-created", name: "Browser mock model", provider: "mock", model: "mock-model", parameters: {}, createdAt: "2026-01-25T10:30:00Z" }, 201);
    if (path.endsWith("/models/model-1")) return send({ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/gates") && method === "GET") return send(page([{ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/gates/gate-1")) return send({ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/members")) return send([{ userId: "user-qa", email: "review@example.test", role: "ADMIN" }]);
    return send(page([]));
  });

  await browser.setViewportSize({ width: 1440, height: 900 });
  await browser.goto("/login");
  await browser.getByLabel("Email address").fill("review@example.test");
  await browser.locator("#password").fill("local-test-only");
  await browser.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(browser).toHaveURL(/\/projects$/);
  await expect(browser.getByRole("heading", { name: "Support AI synthetic" })).toBeVisible();
  await browser.getByRole("link", { name: /Support AI synthetic.*Open project/ }).click();
  await expect(browser).toHaveURL(`/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Quality observatory" })).toBeVisible();
  await expect(browser.getByRole("heading", { name: "Comparison report" })).toBeVisible();
  await expect(browser.getByRole("link", { name: "Inspect paired evidence" })).toBeVisible();
  await expect(browser.getByText("REGRESSION", { exact: true }).first()).toBeVisible();
  await expect(browser.getByText("OPEN", { exact: true }).first()).toHaveClass(/text-regression/);
  await expect(browser.getByRole("heading", { name: "Historical quality" })).toBeVisible();
  await expect(browser.getByRole("img", { name: "Historical quality chart for Answer quality with 4 measured observations" })).toBeVisible();
  const historyTableDisclosure = browser.getByText("View historical data table", { exact: true });
  await historyTableDisclosure.click();
  await expect(browser.getByRole("table", { name: "Data table for historical quality chart" })).toContainText("run-cand");
  await historyTableDisclosure.click();
  await expect(browser.getByRole("table", { name: "Data table for historical quality chart" })).toBeHidden();
  await expect.poll(() => browser.locator("aside[aria-label='Main navigation']").evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(228);
  await browser.setViewportSize({ width: 375, height: 812 });
  await expect(browser.getByRole("img", { name: "Historical quality chart for Answer quality with 4 measured observations" })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-375x812.png") });
  await browser.setViewportSize({ width: 320, height: 740 });
  await expect.poll(() => browser.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-320x740.png") });
  await browser.setViewportSize({ width: 375, height: 812 });
  const navigationTrigger = browser.getByRole("button", { name: "Open navigation" });
  await navigationTrigger.click();
  await expect(browser.getByRole("dialog", { name: "Workspace navigation" })).toBeVisible();
  await browser.keyboard.press("Escape");
  await expect(navigationTrigger).toBeFocused();
  await browser.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => browser.locator("aside[aria-label='Main navigation']").evaluate((element) =>
    Math.round(element.getBoundingClientRect().left))).toBe(0);
  await browser.evaluate(() => window.scrollTo({ left: 0, top: 0, behavior: "instant" }));
  await browser.waitForTimeout(600); // Let the 420 ms chart entrance settle after resizing.
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-desktop-1440x900.png") });
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-full.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("living-atlas-dashboard-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await browser.setViewportSize({ width: 1672, height: 941 });
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-reference-1672x941.png"), scale: "css" });
  await browser.setViewportSize({ width: 768, height: 1024 });
  await browser.waitForTimeout(250);
  await browser.evaluate(() => window.scrollTo({ left: 0, top: 0, behavior: "instant" }));
  const dashboardTabletDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(dashboardTabletDimensions.document).toBeLessThanOrEqual(dashboardTabletDimensions.viewport);
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-tablet-768x1024.png"), fullPage: true });
  await browser.setViewportSize({ width: 1440, height: 900 });

  const projectSelector = browser.getByRole("combobox", { name: "Select project" });
  await expect(projectSelector).toHaveValue(projectId);
  await projectSelector.selectOption(alternateProject.id);
  await expect(browser).toHaveURL(`/projects/${alternateProject.id}`);
  await expect(browser.locator("main > header")).toContainText(alternateProject.name);
  await browser.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.id = "route-scroll-test-spacer";
    spacer.style.height = "1200px";
    document.body.appendChild(spacer);
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 900);
    document.documentElement.style.scrollBehavior = "";
  });
  await expect.poll(() => browser.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await browser.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Comparisons", exact: true }).click();
  await expect(browser.getByRole("heading", { name: "Comparisons", exact: true })).toBeVisible();
  await expect.poll(() => browser.evaluate(() => window.scrollY)).toBe(0);
  await browser.locator("#route-scroll-test-spacer").evaluate((element) => element.remove());
  await expect(browser.getByText("No paired comparison yet", { exact: true })).toBeVisible();
  await browser.getByRole("button", { name: "Create comparison" }).click();
  const createComparisonDialog = browser.getByRole("dialog", { name: "Create paired comparison" });
  await expect(createComparisonDialog).toBeVisible();
  await createComparisonDialog.getByLabel("Baseline run").selectOption("run-baseline");
  await createComparisonDialog.getByLabel("Candidate run").selectOption("run-candidate");
  await createComparisonDialog.getByRole("button", { name: "Create comparison" }).click();
  await expect(browser).toHaveURL(`/projects/${alternateProject.id}/comparisons/comparison-created`);
  await expect(browser.getByText(/Decision basis for Answer quality/)).toBeVisible();
  await browser.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Comparisons", exact: true }).click();
  await expect(browser.getByRole("heading", { name: "Comparisons", exact: true })).toBeVisible();
  await browser.getByRole("link", { name: "Prepare a dataset" }).click();
  await expect(browser).toHaveURL(`/projects/${alternateProject.id}/datasets`);
  await projectSelector.selectOption(projectId);
  await expect(browser).toHaveURL(`/projects/${projectId}`);
  await expect(browser.locator("main > header")).toContainText(project.name);

  for (const section of [
    { label: "Overview", slug: "", api: null },
    { label: "Evaluations", slug: "runs", api: "runs" },
    { label: "Comparisons", slug: "comparisons", api: "comparisons" },
    { label: "Datasets", slug: "datasets", api: "datasets" },
    { label: "Prompts", slug: "prompts", api: "prompts" },
    { label: "Models", slug: "models", api: "models" },
    { label: "Quality Gates", slug: "gates", api: "gates" },
    { label: "Alerts", slug: "alerts", api: "alerts" },
    { label: "Trends", slug: "trends", api: "trends" },
    { label: "Settings", slug: "settings", api: null },
  ]) {
    await browser.getByRole("link", { name: section.label, exact: true }).click();
    const expectedUrl = section.slug ? `/projects/${projectId}/${section.slug}` : `/projects/${projectId}`;
    await expect(browser).toHaveURL(expectedUrl);
    await expect(browser.locator("main h1").first(), `${section.label} should render a page heading`).toBeVisible();
    await expect(browser.getByRole("link", { name: section.label, exact: true })).toHaveAttribute("aria-current", "page");
    await expect(browser.getByRole("combobox", { name: "Select project" })).toHaveValue(projectId);
    if (section.api) {
      await expect.poll(
        () => apiResponses.some((response) => response.path === `/api/v1/projects/${projectId}/${section.api}` && response.status === 200),
        { message: `${section.label} navigation has a successful scoped API response` },
      ).toBe(true);
    }
  }

  const routes = [
    "/projects",
    `/projects/${projectId}/datasets`, `/projects/${projectId}/datasets/dataset-1`,
    `/projects/${projectId}/datasets/dataset-missing`,
    `/projects/${projectId}/prompts`, `/projects/${projectId}/prompts/prompt-1`,
    `/projects/${projectId}/models`, `/projects/${projectId}/models/model-1`,
    `/projects/${projectId}/runs`, `/projects/${projectId}/runs/run-candidate`,
    `/projects/${projectId}/runs/run-missing`,
    `/projects/${projectId}/comparisons`, `/projects/${projectId}/comparisons/comparison-qa-1`,
    `/projects/${projectId}/comparisons/comparison-missing`,
    `/projects/${projectId}/gates`, `/projects/${projectId}/gates/gate-1`,
    `/projects/${projectId}/alerts`, `/projects/${projectId}/alerts/alert-1`,
    `/projects/${projectId}/trends`, `/projects/${projectId}/trends/${encodeURIComponent("Answer quality")}`,
    `/projects/${projectId}/settings`,
  ];
  for (const route of routes) {
    await browser.evaluate((nextRoute) => {
      window.history.pushState({}, "", nextRoute);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, route);
    await expect(browser.locator("main h1").first(), `${route} should render a page heading`).toBeVisible();
    await browser.waitForLoadState("networkidle");
    await expect(browser.locator("nav[aria-label='Workspace'] a[aria-current='page']"), `${route} should have one active workspace destination`).toHaveCount(1);
    if (route === `/projects/${projectId}/datasets/dataset-1`) {
      await expect(browser.locator("main h1").first()).toHaveText("Synthetic support set");
    }
    if (route === `/projects/${projectId}/runs`) {
      const candidate = browser.getByRole("link", { name: /run-candidate/ }).first();
      await expect(candidate).toContainText("dataset-version-1");
      await expect(candidate).toContainText("prompt-1");
      await expect(candidate).toContainText("model-1");
    }
    if (route.endsWith("/runs/run-missing")) {
      await expect(browser.getByRole("heading", { name: "Evaluation unavailable" })).toBeVisible();
      await expect(browser.getByRole("link", { name: "Back to evaluations" })).toBeVisible();
    }
    if (route.endsWith("/datasets/dataset-missing")) {
      await expect(browser.getByRole("heading", { name: "Dataset unavailable" })).toBeVisible();
      await expect(browser.getByRole("button", { name: "Back to datasets" })).toBeVisible();
    }
    if (route === `/projects/${projectId}/trends`) {
      await expect(browser.getByRole("link", { name: /Answer quality/ })).toBeVisible();
      await expect(browser.getByRole("link", { name: /latency_ms/ })).toBeVisible();
    }
    if (route === `/projects/${projectId}/trends/${encodeURIComponent("Answer quality")}`) {
      await expect(browser.locator("main h1").first()).toHaveText("Trend: Answer quality");
      await browser.getByRole("tab", { name: "Timeline" }).click();
      await expect(browser.getByRole("img", { name: "Time-positioned observation plot with 4 plotted values and 0 unavailable values" })).toBeVisible();
    }
    if (route.endsWith("/comparisons/comparison-missing")) {
      await expect(browser.getByRole("heading", { name: "Comparison unavailable" })).toBeVisible();
      await expect(browser.getByRole("link", { name: "Back to comparisons" })).toBeVisible();
    }
    await expectNoAccessibilityViolations(browser, route);
    if (route.endsWith("/runs/run-candidate")) {
      await browser.setViewportSize({ width: 375, height: 812 });
      await browser.getByRole("button", { name: /case-01/ }).click();
      await expect(browser.getByText("Synthetic test prompt", { exact: true })).toBeVisible();
    }
    const routeKey = route.replace(`/projects/${projectId}/`, "").replaceAll("/", "-").replace(/^-/, "");
    await browser.waitForTimeout(250);
    await browser.mouse.move(-1, -1);
    await browser.screenshot({ path: resolve(evidenceDirectory, `workspace-${routeKey}-desktop-1440x900.png`), fullPage: true });
    await browser.setViewportSize({ width: 375, height: 812 });
    await browser.waitForTimeout(250);
    if (route.endsWith("/comparisons/comparison-qa-1")) {
      const table = browser.getByRole("region", { name: "Scrollable metric evidence table" });
      await expect(browser.getByText("Swipe or focus the table and use the arrow keys to view all columns.").first()).toBeVisible();
      const scrollExtent = await table.evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(scrollExtent).toBeGreaterThan(0);
      await table.evaluate((element) => { element.scrollLeft = element.scrollWidth; });
      expect(await table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
      await table.evaluate((element) => { element.scrollLeft = 0; });
    }
    const routeDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
    if (routeDimensions.document > routeDimensions.viewport) {
      const offenders = await browser.evaluate(() => [document.documentElement, document.body, ...Array.from(document.querySelectorAll("body *"))]
        .map((element) => ({ tag: element.tagName, className: typeof element.className === "string" ? element.className : "", text: element.textContent?.slice(0, 48), left: Math.round(element.getBoundingClientRect().left), right: Math.round(element.getBoundingClientRect().right), width: Math.round(element.getBoundingClientRect().width), scroll: element.scrollWidth, client: element.clientWidth }))
        .filter((element) => element.right > innerWidth + 1 || element.left < -1)
        .sort((a, b) => b.right - a.right).slice(0, 30));
      throw new Error(`${route} horizontal overflow ${routeDimensions.document}/${routeDimensions.viewport}: ${JSON.stringify(offenders)}`);
    }
    expect(routeDimensions.document, `${route} horizontal overflow at 375px`).toBeLessThanOrEqual(routeDimensions.viewport);
    if (route === `/projects/${projectId}/datasets`) {
      await expect(browser.getByRole("button", { name: "Open dataset Synthetic support set" }).getByText("Created")).toBeVisible();
    }
    if (route === `/projects/${projectId}/prompts`) {
      await expect(browser.getByRole("button", { name: "View prompt Support answer" }).getByText("Synthetic fixture", { exact: true })).toBeVisible();
    }
    if (route === `/projects/${projectId}/alerts`) {
      await expect(browser.getByText("Significant regression detected", { exact: true }).last()).toBeVisible();
    }
    await browser.mouse.move(-1, -1);
    await browser.screenshot({ path: resolve(evidenceDirectory, `workspace-${routeKey}-mobile-375x812.png`), fullPage: true });
    await browser.setViewportSize({ width: 768, height: 1024 });
    await browser.waitForTimeout(250);
    await browser.evaluate(() => window.scrollTo({ left: 0, top: 0, behavior: "instant" }));
    const tabletDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
    expect(tabletDimensions.document, `${route} horizontal overflow at tablet width`).toBeLessThanOrEqual(tabletDimensions.viewport);
    await browser.mouse.move(-1, -1);
    await browser.screenshot({ path: resolve(evidenceDirectory, `workspace-${routeKey}-tablet-768x1024.png`), fullPage: true });
    for (const width of [320, 390, 768, 1024, 1366, 1920]) {
      await browser.setViewportSize({ width, height: width === 768 ? 1024 : 812 });
      await browser.waitForTimeout(75);
      const responsiveDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      if (responsiveDimensions.document > responsiveDimensions.viewport) {
        const offenders = await browser.evaluate(() => Array.from(document.querySelectorAll("body *"))
          .map((element) => ({ tag: element.tagName, className: typeof element.className === "string" ? element.className : "", text: element.textContent?.trim().slice(0, 48), left: Math.round(element.getBoundingClientRect().left), right: Math.round(element.getBoundingClientRect().right), width: Math.round(element.getBoundingClientRect().width), scroll: element.scrollWidth, client: element.clientWidth }))
          .filter((element) => element.right > innerWidth + 1 || element.left < -1)
          .sort((a, b) => b.right - a.right).slice(0, 16));
        throw new Error(`${route} horizontal overflow ${responsiveDimensions.document}/${responsiveDimensions.viewport}: ${JSON.stringify(offenders)}`);
      }
      expect(responsiveDimensions.document, `${route} horizontal overflow at ${width}px`).toBeLessThanOrEqual(responsiveDimensions.viewport);
    }
    await browser.setViewportSize({ width: 1440, height: 900 });
    await browser.waitForTimeout(250);
  }
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/datasets/dataset-1`);
  await browser.setViewportSize({ width: 375, height: 812 });
  await browser.getByRole("tab", { name: "Versions (1)" }).click();
  await expect(browser.getByText("Synthetic fixture", { exact: true }).last()).toBeVisible();
  await browser.getByRole("button").filter({ hasText: "Synthetic fixture" }).click();
  await expect(browser.getByRole("heading", { name: "Items (Version 1)" })).toBeVisible();
  await expect(browser.locator("div.lg\\:hidden").getByText("Synthetic test prompt", { exact: true })).toBeVisible();
  await browser.getByRole("tab", { name: "Versions (1)" }).click();
  await browser.getByRole("button", { name: "Create Version" }).click();
  await browser.getByRole("textbox", { name: "Version Description" }).fill("Browser created version");
  await browser.getByRole("textbox", { name: "Input *" }).fill("Synthetic version test case");
  await browser.getByRole("dialog").getByRole("button", { name: "Create Version" }).click();
  await expect(browser.getByText("Dataset version created successfully", { exact: true })).toBeVisible();

  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/prompts/prompt-1`);
  const promptEditor = browser.locator("textarea").first();
  await promptEditor.fill("Use {{unknown}} to answer.");
  await browser.getByRole("button", { name: "Save New Version" }).click();
  await expect(browser.getByRole("alert").getByText(/Unknown placeholder/)).toBeVisible();
  await promptEditor.fill("Answer the synthetic support request: {{input}}");
  await browser.getByRole("button", { name: "Save New Version" }).click();
  await expect(browser.getByText("New prompt version saved", { exact: true })).toBeVisible();

  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/settings`);
  await expect(browser.getByText("ADMIN", { exact: true })).toBeVisible();
  await browser.getByRole("tab", { name: "About" }).click();
  await expect(browser.getByText("Karkala Shiva Reddy", { exact: true })).toBeVisible();
  await browser.locator("[toast-close]").evaluateAll((buttons) => buttons.forEach((button) => (button as HTMLButtonElement).click()));
  await browser.screenshot({ path: resolve(evidenceDirectory, "settings-about-desktop-1440x900.png"), fullPage: true });
  await browser.setViewportSize({ width: 375, height: 812 });
  await browser.waitForTimeout(250);
  await expectNoAccessibilityViolations(browser, "settings About at 375px");
  const aboutDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(aboutDimensions.document).toBeLessThanOrEqual(aboutDimensions.viewport);
  const settingsTabRows = await browser.getByRole("tab").evaluateAll((tabs) => {
    const rows = new Set(tabs.map((tab) => Math.round(tab.getBoundingClientRect().top)));
    return rows.size;
  });
  expect(settingsTabRows).toBe(2);
  await browser.screenshot({ path: resolve(evidenceDirectory, "settings-about-mobile-375x812.png"), fullPage: true });
  await browser.setViewportSize({ width: 1440, height: 900 });
  await browser.waitForTimeout(250);

  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/comparisons/comparison-qa-1`);
  await expect(browser.getByRole("heading", { name: "Baseline vs candidate" })).toBeVisible();
  await expect(browser.getByText(/Dataset version: dataset-version-1 .* Report: comparison-qa-1/)).toBeVisible();
  const intervals = browser.getByRole("figure", { name: /Answer quality: difference/ });
  await expect(intervals).toHaveCount(1);
  await expect(intervals).toBeVisible();
  await expect(browser.getByRole("img", { name: /Paired Answer quality observations for 10 visible matched items on page 1 of 3; aggregate sample count 24/ })).toBeVisible();
  const metricSelector = browser.getByRole("combobox", { name: "Metric" });
  await expect(metricSelector).toHaveValue("Answer quality");
  await metricSelector.selectOption("latency_ms");
  await expect(browser.getByRole("heading", { name: "Baseline vs candidate" })).toBeVisible();
  await expect(browser.locator("dt").filter({ hasText: /^Decision$/ }).locator("..")).toContainText("PASS");
  await expect(browser.getByText("-0.4 ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByText("[-1.0, 0.2] ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByText("±3.0 ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByRole("cell", { name: "124.2 ms", exact: true })).toBeVisible();
  await expect(browser.getByRole("cell", { name: "123.8 ms", exact: true })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-latency-small-delta-unit-check.png"), fullPage: true });
  await metricSelector.selectOption("Answer quality");
  await expect(browser.getByText(/10 visible of 24 matched pairs/)).toBeVisible();
  await expect(browser.getByText("Page 1 of 3", { exact: true })).toBeVisible();
  await browser.getByRole("button", { name: "Next" }).click();
  await expect(browser.getByText("Page 2 of 3", { exact: true })).toBeVisible();
  await expect(browser.getByRole("row", { name: /case-11/ })).toBeVisible();
  await browser.getByRole("button", { name: "Previous" }).click();
  await expect(browser.getByText("Page 1 of 3", { exact: true })).toBeVisible();
  await browser.evaluate(() => window.scrollTo(0, 0));
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-desktop-1440x900.png") });
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-full.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("living-atlas-comparison-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await browser.setViewportSize({ width: 1672, height: 941 });
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-reference-1672x941.png"), scale: "css" });
  await browser.setViewportSize({ width: 375, height: 812 });
  await browser.waitForTimeout(250);
  await browser.evaluate(() => window.scrollTo(0, 0));
  await browser.waitForTimeout(250);
  const sidebarLeft = await browser.locator("aside[aria-label='Main navigation']").evaluate((element) => element.getBoundingClientRect().left);
  expect(sidebarLeft).toBeLessThanOrEqual(-176);
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-mobile-375x812.png") });
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-mobile-full.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("living-atlas-comparison-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await browser.setViewportSize({ width: 1440, height: 900 });
  await browser.waitForTimeout(250);
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/gates/gate-1`);
  await expect(browser.getByRole("heading", { name: "No regression" })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "gate-final-desktop-1440x900.png"), fullPage: true });
  await browser.setViewportSize({ width: 375, height: 812 });
  await browser.waitForTimeout(250);
  await expect(browser.getByText(/Higher is better/).last()).toBeVisible();
  await expect(browser.getByText(/Tolerance 0\.03/).last()).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "gate-final-mobile-375x812.png"), fullPage: true });
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Quality observatory" })).toBeVisible();
  await expect.poll(() => browser.evaluate(() => Math.round(document.querySelector("aside[aria-label='Main navigation']")?.getBoundingClientRect().left ?? NaN))).toBeLessThanOrEqual(-176);
  const dimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  const mobileNavigationDialog = browser.getByRole("dialog", { name: "Workspace navigation" });
  if (await mobileNavigationDialog.count()) await browser.getByRole("button", { name: "Close menu" }).click();
  await expect(mobileNavigationDialog).toHaveCount(0);
  await expect(browser.getByRole("button", { name: "Open navigation" })).toHaveAttribute("aria-expanded", "false");
  await browser.evaluate(() => window.scrollTo({ left: 0, top: 0, behavior: "instant" }));
  await expect.poll(() => browser.evaluate(() => window.scrollX)).toBe(0);
  await browser.evaluate(async () => {
    const image = new Image();
    image.src = "/radar-atlas-dish-engraving.png";
    await image.decode();
  });
  await browser.mouse.move(-1, -1);
  await browser.waitForTimeout(600); // Capture the measured series at its final axis positions.
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-375x812.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("living-atlas-dashboard-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
  const expectedNotFoundResponses = apiResponses.filter((response) => response.status === 404);
  const expectedNotFoundMessages = errors.filter((message) => /status of 404 \(Not Found\)/.test(message));
  expect(expectedNotFoundResponses).toHaveLength(3);
  // Chromium exposes rejected fetches as console errors; Firefox/WebKit do not. Any exposed
  // console failures must still be limited to these intentionally exercised missing resources.
  expect(expectedNotFoundMessages.length).toBeLessThanOrEqual(expectedNotFoundResponses.length);
  expect(errors.filter((message) => !/status of 404 \(Not Found\)/.test(message))).toEqual([]);
  errors.splice(0);

  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, "/projects");
  await browser.getByRole("button", { name: "New Project" }).click();
  await browser.getByLabel("Project Name").fill("Release monitor");
  await browser.getByLabel("Description").fill("Created in browser workflow test");
  await browser.getByRole("button", { name: "Create Project" }).click();
  await expect(browser).toHaveURL(/\/projects\/project-created$/);
  await expect(browser.getByRole("heading", { name: "Quality observatory" })).toBeVisible();
  await expect(browser.getByRole("combobox", { name: "Select project" })).toHaveValue("project-created");
  await expect(browser.locator("main > header")).toContainText("Release monitor");
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/models`);
  await browser.getByRole("button", { name: "Add Model" }).click();
  const modelDialog = browser.getByRole("dialog", { name: "Add Model" });
  await modelDialog.getByLabel("Name *").fill("Browser mock model");
  await modelDialog.getByRole("combobox", { name: "Provider" }).click();
  await browser.getByRole("option", { name: "Mock (Testing)" }).click();
  await modelDialog.getByRole("combobox", { name: "Model" }).click();
  await browser.getByRole("option", { name: "mock-model" }).click();
  await expect(modelDialog.getByLabel("API Key")).toHaveAttribute("placeholder", "Not required for local mock");
  const modelResponse = browser.waitForResponse((response) => new URL(response.url()).pathname === `/api/v1/projects/${projectId}/models` && response.request().method() === "POST");
  await modelDialog.getByRole("button", { name: "Create" }).click();
  expect((await modelResponse).status()).toBe(201);
  await expect(modelDialog).toBeHidden();
  expect(errors).toEqual([]);
});
