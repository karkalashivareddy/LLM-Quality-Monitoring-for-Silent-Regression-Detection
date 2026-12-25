import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidenceDirectory = resolve(process.cwd(), "../docs/qa/final-visual-review");
const projectId = "project-qa-1";
const runCandidate = { id: "run-candidate", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-25T10:24:00Z" };
const metric = { name: "Answer quality", isBinary: false, baselineValue: 0.86, candidateValue: 0.79, diff: -0.07, pValue: 0.012, adjustedPValue: 0.012, ciLower: -0.11, ciUpper: -0.03, significant: true, practicallySignificant: true, sampleCount: 24, tolerance: 0.03, higherIsBetter: true, testMethod: "paired sign-flip", intervalMethod: "paired bootstrap", correctionMethod: "Holm", decision: "REGRESSION", details: "24 paired fixture cases" };
const latencyMetric = { name: "latency_ms", isBinary: false, baselineValue: 124.2, candidateValue: 123.8, diff: -0.4, pValue: 0.22, adjustedPValue: 0.44, ciLower: -1, ciUpper: 0.2, significant: false, practicallySignificant: false, sampleCount: 24, tolerance: 3, higherIsBetter: false, testMethod: "paired bootstrap", intervalMethod: "paired bootstrap", correctionMethod: "Holm", decision: "PASS", details: "24 paired fixture cases" };
const comparison = { id: "comparison-qa-1", baselineRunId: "run-baseline", candidateRunId: runCandidate.id, datasetVersionId: "dataset-version-1", verdict: "REGRESSION", metrics: [metric, latencyMetric], summary: "Synthetic end-to-end fixture", samplesNeeded: 0, createdAt: "2026-01-25T10:25:00Z" };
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
    if (path.endsWith("/runs") && method === "GET") return send(page([{ ...runCandidate, datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1" }, { id: "run-baseline", datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-22T09:18:00Z" }]));
    if (path.endsWith("/runs/run-baseline/items")) return send(pagedRunItems(pairedRunItems("run-baseline", 0.86, "baseline"), url));
    if (path.endsWith("/runs/run-candidate/items")) return send(pagedRunItems(pairedRunItems("run-candidate", 0.79, "candidate"), url));
    if (path.endsWith("/runs/run-candidate")) return send({ ...runCandidate, dataset_version_id: "dataset-version-1", prompt_version_id: "prompt-1", model_config_id: "model-1", total_items: 24, completed_items: 24, failed_items: 0 });
    if (path === `/projects/${alternateProject.id}/comparisons` && method === "GET") return send(page([]));
    if (path.endsWith("/comparisons") && method === "GET") return send(page([comparison]));
    if (path.endsWith("/comparisons/comparison-qa-1")) return send(comparison);
    if (path.endsWith("/trends") || path.includes("/trends?")) return send(page([
      { id: "trend-1", metricName: "Answer quality", value: 0.86, runId: "run-baseline", recordedAt: "2026-01-10T10:00:00Z" },
      { id: "trend-2", metricName: "Answer quality", value: 0.85, runId: "run-2", recordedAt: "2026-01-13T10:00:00Z" },
      { id: "trend-3", metricName: "Answer quality", value: 0.87, runId: "run-3", recordedAt: "2026-01-19T10:00:00Z" },
      { id: "trend-4", metricName: "Answer quality", value: 0.79, runId: "run-candidate", recordedAt: "2026-01-25T10:24:00Z" },
      { id: "latency-1", metricName: "latency_ms", value: 94, runId: "run-baseline", recordedAt: "2026-01-10T10:00:00Z" },
      { id: "latency-2", metricName: "latency_ms", value: 121, runId: "run-2", recordedAt: "2026-01-13T10:00:00Z" },
      { id: "latency-3", metricName: "latency_ms", value: 88, runId: "run-3", recordedAt: "2026-01-19T10:00:00Z" },
      { id: "latency-4", metricName: "latency_ms", value: 105, runId: "run-candidate", recordedAt: "2026-01-25T10:24:00Z" },
    ]));
    if (path.endsWith("/alerts") && method === "GET") return send(page([{ id: "alert-1", type: "REGRESSION_DETECTED", severity: "CRITICAL", message: "Significant regression detected", acknowledged: false, createdAt: "2026-01-25T10:25:00Z", gatePolicyId: "gate-1", comparisonReportId: comparison.id }]));
    if (path.endsWith("/datasets") && method === "GET") return send(page([{ id: "dataset-1", name: "Synthetic support set", description: "Synthetic fixture cases", createdAt: "2026-01-20T10:00:00Z", versionCount: 1 }]));
    if (path.endsWith("/datasets/dataset-1/versions/1/items")) return send(page([{ id: "case-1", input: "Synthetic test prompt", expectedOutput: "Synthetic expected answer", rubric: "Check factual accuracy", tags: ["fixture"], createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/datasets/dataset-1/versions") && method === "POST") return send({ id: "dataset-version-2", version: 2, description: "Browser created version", itemCount: 1, createdAt: "2026-01-25T10:30:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }, 201);
    if (path.endsWith("/datasets/dataset-1/versions") && method === "GET") return send(page([{ id: "dataset-version-1", version: 1, description: "Synthetic fixture", itemCount: 24, createdAt: "2026-01-20T10:00:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }]));
    if (path.endsWith("/prompts") && method === "GET") return send(page([{ id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/prompts") && method === "POST") return send({ id: "prompt-2", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "New synthetic version", version: 2, createdAt: "2026-01-25T10:30:00Z" }, 201);
    if (path.endsWith("/models") && method === "GET") return send(page([{ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models/model-1")) return send({ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/gates") && method === "GET") return send(page([{ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/members")) return send([{ userId: "user-qa", email: "review@example.test", role: "ADMIN" }]);
    return send(page([]));
  });

  await browser.setViewportSize({ width: 1440, height: 900 });
  await browser.goto("/login");
  await browser.getByLabel("Email address").fill("review@example.test");
  await browser.locator("#password").fill("local-test-only");
  await browser.getByRole("button", { name: "Sign in" }).click();
  await expect(browser).toHaveURL(/\/projects$/);
  await expect(browser.getByRole("heading", { name: "Support AI synthetic" })).toBeVisible();
  await browser.getByRole("button", { name: /^Open/ }).first().click();
  await expect(browser).toHaveURL(`/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Quality overview" })).toBeVisible();
  await expect(browser.getByRole("heading", { name: "Anomaly radar" })).toBeVisible();
  await expect(browser.getByText("Conceptual instrument; not project measurements.", { exact: true })).toBeVisible();
  await browser.getByRole("button", { name: "Replay the conceptual radar sweep" }).click();
  await expect(browser.locator(".radar-sweep-replay")).toBeVisible();
  await expect(browser.getByText("REGRESSION", { exact: true }).first()).toBeVisible();
  await expect(browser.getByRole("heading", { name: "Historical quality" })).toBeVisible();
  await expect(browser.getByRole("img", { name: "Historical quality chart for Answer quality with 4 measured observations" })).toBeVisible();
  const historyTableDisclosure = browser.getByText("View historical data table", { exact: true });
  await historyTableDisclosure.click();
  await expect(browser.getByRole("table", { name: "Data table for historical quality chart" })).toContainText("run-cand");
  await historyTableDisclosure.click();
  await expect(browser.getByRole("table", { name: "Data table for historical quality chart" })).toBeHidden();
  await expect.poll(() => browser.locator("aside[aria-label='Main navigation']").evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(176);
  await browser.setViewportSize({ width: 375, height: 812 });
  await expect(browser.locator(".radar-figure--simplified-mobile .radar-legend")).toBeHidden();
  await expect(browser.locator(".radar-figure--simplified-mobile .radar-example-callout").first()).toBeHidden();
  await expect(browser.locator(".radar-figure--simplified-mobile .radar-example-callout").nth(1)).toBeHidden();
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-375x812.png") });
  const navigationTrigger = browser.getByRole("button", { name: "Open navigation" });
  await navigationTrigger.click();
  await expect(browser.getByRole("dialog", { name: "Workspace navigation" })).toBeVisible();
  await browser.keyboard.press("Escape");
  await expect(navigationTrigger).toBeFocused();
  await browser.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => browser.locator("aside[aria-label='Main navigation']").evaluate((element) =>
    Math.round(element.getBoundingClientRect().left))).toBe(0);
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-desktop-1440x900.png") });
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-full.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("radar-atlas-dashboard-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });
  await browser.setViewportSize({ width: 1672, height: 941 });
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-reference-1672x941.png"), scale: "css" });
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
  await browser.getByRole("link", { name: "Comparisons", exact: true }).click();
  await expect(browser.getByRole("heading", { name: "Comparisons", exact: true })).toBeVisible();
  await expect.poll(() => browser.evaluate(() => window.scrollY)).toBe(0);
  await browser.locator("#route-scroll-test-spacer").evaluate((element) => element.remove());
  await expect(browser.getByText("No paired comparison yet", { exact: true })).toBeVisible();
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
    await expect(browser.locator("main h1").first()).toBeVisible();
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
    `/projects/${projectId}/prompts`, `/projects/${projectId}/prompts/prompt-1`,
    `/projects/${projectId}/models`, `/projects/${projectId}/models/model-1`,
    `/projects/${projectId}/runs`, `/projects/${projectId}/runs/run-candidate`,
    `/projects/${projectId}/comparisons`, `/projects/${projectId}/comparisons/comparison-qa-1`,
    `/projects/${projectId}/gates`, `/projects/${projectId}/gates/gate-1`,
    `/projects/${projectId}/alerts`, `/projects/${projectId}/alerts/alert-1`,
    `/projects/${projectId}/trends`, `/projects/${projectId}/trends/answer-quality`,
    `/projects/${projectId}/settings`,
  ];
  for (const route of routes) {
    await browser.evaluate((nextRoute) => {
      window.history.pushState({}, "", nextRoute);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, route);
    await expect(browser.locator("main h1").first()).toBeVisible();
    await browser.waitForLoadState("networkidle");
    if (route === `/projects/${projectId}/datasets/dataset-1`) {
      await expect(browser.locator("main h1").first()).toHaveText("Dataset dataset-1");
    }
    await expectNoAccessibilityViolations(browser, route);
    if (route.endsWith("/runs/run-candidate")) {
      await browser.setViewportSize({ width: 375, height: 812 });
      await expect(browser.locator("div.lg\\:hidden").getByText("Synthetic test prompt", { exact: true })).toBeVisible();
    }
    const routeKey = route.replace(`/projects/${projectId}/`, "").replaceAll("/", "-").replace(/^-/, "");
    await browser.waitForTimeout(250);
    await browser.screenshot({ path: resolve(evidenceDirectory, `workspace-${routeKey}-desktop-1440x900.png`), fullPage: true });
    await browser.setViewportSize({ width: 375, height: 812 });
    await browser.waitForTimeout(250);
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
      await expect(browser.getByRole("button", { name: "View prompt Support answer" }).getByText(/Updated/)).toBeVisible();
    }
    if (route === `/projects/${projectId}/alerts`) {
      await expect(browser.getByText("Significant regression detected", { exact: true }).last()).toBeVisible();
    }
    await browser.screenshot({ path: resolve(evidenceDirectory, `workspace-${routeKey}-mobile-375x812.png`), fullPage: true });
    for (const width of [320, 390, 768, 1024, 1366, 1920]) {
      await browser.setViewportSize({ width, height: width === 768 ? 1024 : 812 });
      await browser.waitForTimeout(75);
      const responsiveDimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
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
  await expect(browser.getByRole("heading", { name: /Baseline run-base.*Candidate run-cand/ })).toBeVisible();
  await expect(browser.getByText(/Dataset version: dataset-version-1 .* Report: comparison-qa-1/)).toBeVisible();
  const intervals = browser.getByRole("figure", { name: /Answer quality: difference/ });
  await expect(intervals).toHaveCount(1);
  await expect(intervals).toBeVisible();
  await expect(browser.getByRole("img", { name: /Paired Answer quality observations for 10 visible matched items on page 1 of 3; aggregate sample count 24/ })).toBeVisible();
  const metricSelector = browser.getByRole("combobox", { name: "Metric" });
  await expect(metricSelector).toHaveValue("Answer quality");
  await metricSelector.selectOption("latency_ms");
  await expect(browser.getByRole("heading", { name: /Candidate run-cand/ })).toBeVisible();
  await expect(browser.locator("dt").filter({ hasText: /^Decision$/ }).locator("..")).toContainText("PASS");
  await expect(browser.getByText("-0.4 ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByText("[-1.0, 0.2] ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByText("±3.0 ms", { exact: true }).first()).toBeVisible();
  await expect(browser.getByRole("cell", { name: "124.2 ms", exact: true })).toBeVisible();
  await expect(browser.getByRole("cell", { name: "123.8 ms", exact: true })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-latency-small-delta-unit-check.png"), fullPage: true });
  await metricSelector.selectOption("Answer quality");
  await expect(browser.getByText("Showing 10 of 24 matched items", { exact: true })).toBeVisible();
  await expect(browser.getByText("Page 1 of 3", { exact: true })).toBeVisible();
  await browser.getByRole("button", { name: "Next" }).click();
  await expect(browser.getByText("Page 2 of 3", { exact: true })).toBeVisible();
  await expect(browser.getByRole("row", { name: /case-11/ })).toBeVisible();
  await browser.getByRole("button", { name: "Previous" }).click();
  await expect(browser.getByText("Page 1 of 3", { exact: true })).toBeVisible();
  await browser.evaluate(() => window.scrollTo(0, 0));
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-desktop-1440x900.png") });
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-full.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("radar-atlas-comparison-desktop.png", { fullPage: true, animations: "disabled", caret: "hide" });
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
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("radar-atlas-comparison-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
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
  await expect(browser.getByText("Higher is Better", { exact: true }).last()).toBeVisible();
  await expect(browser.getByText("Tolerance", { exact: true }).last()).toBeVisible();
  await expect(browser.getByText("0.03", { exact: true }).last()).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "gate-final-mobile-375x812.png"), fullPage: true });
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Quality overview" })).toBeVisible();
  await expect.poll(() => browser.evaluate(() => Math.round(document.querySelector("aside[aria-label='Main navigation']")?.getBoundingClientRect().left ?? NaN))).toBeLessThanOrEqual(-176);
  const dimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-375x812.png"), fullPage: true });
  if (browserName === "chromium") await expect(browser).toHaveScreenshot("radar-atlas-dashboard-mobile.png", { fullPage: true, animations: "disabled", caret: "hide" });
  expect(errors).toEqual([]);

  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, "/projects");
  await browser.getByRole("button", { name: "New Project" }).click();
  await browser.getByLabel("Project Name").fill("Release monitor");
  await browser.getByLabel("Description").fill("Created in browser workflow test");
  await browser.getByRole("button", { name: "Create Project" }).click();
  await expect(browser).toHaveURL(/\/projects\/project-created$/);
  await expect(browser.getByRole("heading", { name: "Quality overview" })).toBeVisible();
  await expect(browser.getByRole("combobox", { name: "Select project" })).toHaveValue("project-created");
  await expect(browser.locator("main > header")).toContainText("Release monitor");
  expect(errors).toEqual([]);
});
