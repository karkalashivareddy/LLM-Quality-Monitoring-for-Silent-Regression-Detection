import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidenceDirectory = resolve(process.cwd(), "../docs/qa/review-evidence");
const projectId = "project-qa-1";
const runCandidate = { id: "run-candidate", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-25T10:24:00Z" };
const metric = { name: "Answer quality", isBinary: false, baselineValue: 0.86, candidateValue: 0.79, diff: -0.07, pValue: 0.012, adjustedPValue: 0.012, ciLower: -0.11, ciUpper: -0.03, significant: true, practicallySignificant: true, sampleCount: 24, tolerance: 0.03, higherIsBetter: true, testMethod: "paired sign-flip", intervalMethod: "paired bootstrap", correctionMethod: "Holm", decision: "REGRESSION", details: "24 paired fixture cases" };
const comparison = { id: "comparison-qa-1", baselineRunId: "run-baseline", candidateRunId: runCandidate.id, verdict: "REGRESSION", metrics: [metric], summary: "Synthetic end-to-end fixture", samplesNeeded: 0, createdAt: "2026-01-25T10:25:00Z" };
const project = { id: projectId, name: "Support AI synthetic", description: "Disposable, synthetic browser review data", createdAt: "2026-01-20T10:00:00Z", role: "ADMIN" };
const page = <T,>(content: T[]) => ({ content, number: 0, size: 20, totalElements: content.length, totalPages: 1 });

test.beforeAll(() => mkdirSync(evidenceDirectory, { recursive: true }));

test("authenticates, renders dashboard evidence, and opens every project screen without browser errors", async ({ page: browser }) => {
  const errors: string[] = [];
  browser.on("pageerror", (error) => errors.push(error.name));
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
    if (path === "/projects" && method === "GET") return send(page([project]));
    if (path === `/projects/${projectId}` && method === "GET") return send(project);
    if (path.endsWith("/runs") && method === "GET") return send(page([{ ...runCandidate, datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1" }, { id: "run-baseline", datasetVersionId: "dataset-version-1", promptVersionId: "prompt-1", modelConfigId: "model-1", status: "COMPLETED", totalItems: 24, completedItems: 24, failedItems: 0, createdAt: "2026-01-22T09:18:00Z" }]));
    if (path.endsWith("/runs/run-candidate/items")) return send(page([{ id: "item-1", datasetItemId: "case-1", input: "Synthetic test prompt", expectedOutput: "Synthetic expected answer", output: "Synthetic model answer", status: "COMPLETED", latencyMs: 412, scores: [{ name: "Answer quality", value: 0.79 }] }]));
    if (path.endsWith("/runs/run-candidate")) return send({ ...runCandidate, dataset_version_id: "dataset-version-1", prompt_version_id: "prompt-1", model_config_id: "model-1", total_items: 24, completed_items: 24, failed_items: 0 });
    if (path.endsWith("/comparisons") && method === "GET") return send(page([comparison]));
    if (path.endsWith("/comparisons/comparison-qa-1")) return send(comparison);
    if (path.endsWith("/trends") || path.includes("/trends?")) return send(page([
      { id: "trend-1", metricName: "Answer quality", value: 0.86, runId: "run-baseline", recordedAt: "2026-01-10T10:00:00Z" },
      { id: "trend-2", metricName: "Answer quality", value: 0.85, runId: "run-2", recordedAt: "2026-01-13T10:00:00Z" },
      { id: "trend-3", metricName: "Answer quality", value: 0.87, runId: "run-3", recordedAt: "2026-01-19T10:00:00Z" },
      { id: "trend-4", metricName: "Answer quality", value: 0.79, runId: "run-candidate", recordedAt: "2026-01-25T10:24:00Z" },
    ]));
    if (path.endsWith("/alerts") && method === "GET") return send(page([{ id: "alert-1", type: "REGRESSION_DETECTED", severity: "CRITICAL", message: "Significant regression detected", acknowledged: false, createdAt: "2026-01-25T10:25:00Z", comparisonReportId: comparison.id }]));
    if (path.endsWith("/datasets") && method === "GET") return send(page([{ id: "dataset-1", name: "Synthetic support set", description: "Synthetic fixture cases", createdAt: "2026-01-20T10:00:00Z", versionCount: 1 }]));
    if (path.endsWith("/datasets/dataset-1/versions/1/items")) return send(page([{ id: "case-1", input: "Synthetic test prompt", expectedOutput: "Synthetic expected answer", rubric: "Check factual accuracy", tags: ["fixture"], createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/datasets/dataset-1/versions")) return send(page([{ id: "dataset-version-1", version: 1, description: "Synthetic fixture", itemCount: 24, createdAt: "2026-01-20T10:00:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }]));
    if (path.endsWith("/prompts") && method === "GET") return send(page([{ id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models") && method === "GET") return send(page([{ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models/model-1")) return send({ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/gates") && method === "GET") return send(page([{ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/members")) return send(page([{ userId: "user-qa", email: "review@example.test", role: "ADMIN" }]));
    return send(page([]));
  });

  await browser.setViewportSize({ width: 1440, height: 900 });
  await browser.goto("/login");
  await browser.getByLabel("Email address").fill("review@example.test");
  await browser.locator("#password").fill("local-test-only");
  await browser.getByRole("button", { name: "Sign in" }).click();
  await expect(browser).toHaveURL(/\/projects$/);
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Support AI synthetic" })).toBeVisible();
  await expect(browser.getByText("REGRESSION", { exact: true }).first()).toBeVisible();
  await expect(browser.getByRole("heading", { name: "Historical quality" })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-desktop-1440x900.png"), fullPage: true });

  const routes = [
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
    await browser.setViewportSize({ width: 1440, height: 900 });
  }
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}/comparisons/comparison-qa-1`);
  await expect(browser.getByRole("heading", { name: "Comparison comparison-qa-1" })).toBeVisible();
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-desktop-1440x900.png"), fullPage: true });
  await browser.setViewportSize({ width: 375, height: 812 });
  await browser.waitForTimeout(250);
  const sidebarLeft = await browser.locator("aside[aria-label='Main navigation']").evaluate((element) => element.getBoundingClientRect().left);
  expect(sidebarLeft).toBeLessThanOrEqual(-247);
  await browser.screenshot({ path: resolve(evidenceDirectory, "comparison-final-mobile-375x812.png"), fullPage: true });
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
  await browser.screenshot({ path: resolve(evidenceDirectory, "gate-final-mobile-375x812.png"), fullPage: true });
  await browser.evaluate((route) => {
    window.history.pushState({}, "", route);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, `/projects/${projectId}`);
  await expect(browser.getByRole("heading", { name: "Support AI synthetic" })).toBeVisible();
  const dimensions = await browser.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  await browser.screenshot({ path: resolve(evidenceDirectory, "dashboard-final-mobile-375x812.png"), fullPage: true });
  expect(errors).toEqual([]);
});
