import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence");
const project = { id: "eval-project", name: "Synthetic evaluation project", role: "ADMIN" };
const dataset = { id: "dataset-1", name: "Synthetic cases", description: "Fixture", createdAt: "2026-01-20T10:00:00Z" };
const version = { id: "dataset-version-1", version: 2, itemCount: 2, description: "Two synthetic cases", createdAt: "2026-01-21T10:00:00Z" };
const prompt = { id: "prompt-1", name: "Fixture prompt", template: "Answer {{input}}", description: "Fixture", version: 3, createdAt: "2026-01-22T10:00:00Z" };
const model = { id: "model-1", name: "Local mock", provider: "mock", model: "mock-model", parameters: {}, createdAt: "2026-01-23T10:00:00Z" };
const baseRun = { id: "run-1", datasetVersionId: version.id, promptVersionId: prompt.id, modelConfigId: model.id, status: "PENDING", totalItems: 2, completedItems: 0, failedItems: 0, createdAt: "2026-02-01T10:00:00Z" };
const item = { id: "item-1", datasetItemId: "dataset-item-1", input: "A synthetic input", expectedOutput: "A synthetic answer", rubric: "Be concise", output: "Recorded synthetic output", status: "COMPLETED", latencyMs: 18, tokenCount: 9, scores: [{ name: "answer_quality", value: 0.8 }], createdAt: "2026-02-01T10:01:00Z" };
const pageBody = (content: unknown[]) => ({ content, number: 0, size: 50, totalElements: content.length, totalPages: 1 });
test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

async function fixture(page: Page, state: { runs: typeof baseRun[]; failCreate?: boolean; statusReads?: number; executeCount?: number; listError?: boolean; failedExecution?: boolean }) {
  await page.route("**/api/v1/**", async route => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "synthetic-only", user: { id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" } });
    if (path === "/me") return send({ id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) return send(project);
    if (path === `/projects/${project.id}/datasets`) return send(pageBody([dataset]));
    if (path === `/projects/${project.id}/datasets/${dataset.id}/versions`) return send(pageBody([version]));
    if (path === `/projects/${project.id}/prompts`) return send(pageBody([prompt]));
    if (path === `/projects/${project.id}/models`) return send(pageBody([model]));
    if (path === `/projects/${project.id}/runs` && method === "GET") return state.listError ? send({ detail: "Unavailable" }, 503) : send(pageBody(state.runs));
    if (path === `/projects/${project.id}/runs` && method === "POST") { if (state.failCreate) { state.failCreate = false; return send({ detail: "Unavailable" }, 503); } const body = route.request().postDataJSON(); expect(body).toEqual({ datasetVersionId: version.id, promptVersionId: prompt.id, modelConfigId: model.id }); state.runs = [baseRun]; return send(baseRun, 201); }
    if (path === `/projects/${project.id}/runs/run-1/execute` && method === "POST") { state.executeCount = (state.executeCount ?? 0) + 1; state.runs[0] = { ...state.runs[0], status: "RUNNING" }; return route.fulfill({ status: 202 }); }
    if (path === `/projects/${project.id}/runs/run-1/cancel` && method === "POST") { state.runs[0] = { ...state.runs[0], status: "CANCELLED" }; return send({}); }
    if (path === `/projects/${project.id}/runs/run-1/items`) return send(pageBody(state.runs[0]?.status === "COMPLETED" ? [item, { ...item, id: "item-2", datasetItemId: "dataset-item-2", input: "A second synthetic input", output: "A second recorded output" }] : state.runs[0]?.status === "FAILED" ? [{ ...item, status: "FAILED", output: "", scores: [] }] : []));
    if (path === `/projects/${project.id}/runs/run-1/snapshot`) return send({ modelConfigSnapshot: { provider: "mock", model: "mock-model", parameters: { temperature: 0.2 } }, metricDefinitions: [{ name: "answer_quality" }] });
    if (path === `/projects/${project.id}/runs/run-1` && method === "GET") {
      state.statusReads = (state.statusReads ?? 0) + 1;
      return send(state.runs[0]);
    }
    if (path.startsWith(`/projects/${project.id}/runs/`)) return send({ detail: "Missing" }, 404);
    return send(pageBody([]));
  });
  await page.goto("/login"); await page.getByLabel("Email address").fill("fixture@example.test"); await page.locator("#password").fill("synthetic-only"); await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("Phase 13 wizard creates one run from synthetic selections", async ({ page }) => {
  test.setTimeout(120_000); const state = { runs: [] as typeof baseRun[], failCreate: true, listError: false };
  await page.setViewportSize({ width: 1440, height: 900 }); await fixture(page, state);
  await page.goto(`/projects/${project.id}/runs`); await expect(page.getByRole("heading", { name: "No evaluations recorded" })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "evaluations-empty-1440.png") });
  await page.getByRole("button", { name: "New Evaluation" }).click(); const wizard = page.getByRole("dialog", { name: "New Evaluation" });
  await expect(wizard.getByRole("button", { name: "Next" })).toBeDisabled(); await page.screenshot({ path: resolve(evidence, "wizard-dataset-1440.png") });
  await wizard.getByLabel("Dataset", { exact: true }).selectOption(dataset.id);
  await wizard.getByRole("button", { name: /Synthetic cases.*version 2/ }).click(); await wizard.getByRole("button", { name: "Next" }).click();
  await expect(wizard.getByRole("heading", { name: "Prompt record" })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "wizard-prompt-1440.png") });
  await wizard.getByRole("button", { name: /Fixture prompt.*version 3/ }).click(); await wizard.getByRole("button", { name: "Next" }).click();
  await expect(wizard.getByRole("heading", { name: "Model configuration" })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "wizard-model-1440.png") });
  await wizard.getByRole("button", { name: /Local mock.*mock/ }).click(); await wizard.getByRole("button", { name: "Next" }).click();
  await expect(wizard.getByText("Synthetic cases · version 2 · 2 items")).toBeVisible(); await page.screenshot({ path: resolve(evidence, "wizard-review-1440.png") });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: resolve(evidence, "wizard-mobile-390.png") });
  await page.setViewportSize({ width: 1440, height: 900 });
  await wizard.getByRole("button", { name: "Back" }).click(); await expect(wizard.getByRole("button", { name: /Local mock.*mock/ })).toHaveAttribute("aria-pressed", "true"); await wizard.getByRole("button", { name: "Next" }).click();
  await wizard.getByRole("button", { name: "Create run" }).click(); await expect(wizard.getByRole("alert")).toContainText("could not be created");
  await wizard.getByRole("button", { name: "Create run" }).click(); await expect(page).toHaveURL(`/projects/${project.id}/runs/run-1`); await expect(page.getByRole("heading", { name: "Evaluation record" })).toBeVisible();
});

test("Phase 13 execution status and item evidence use synthetic results", async ({ page }) => {
  test.setTimeout(120_000); const state = { runs: [{ ...baseRun }], statusReads: 0, executeCount: 0, listError: false, failedExecution: false };
  await page.setViewportSize({ width: 1440, height: 900 }); await fixture(page, state);
  await page.goto(`/projects/${project.id}/runs`); await expect(page.getByText("Pending", { exact: true })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "evaluations-populated-1440.png") });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.screenshot({ path: resolve(evidence, "evaluations-mobile-390.png") });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("link", { name: /run-1/ }).click(); await expect(page.getByRole("heading", { name: "Evaluation record" })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "run-detail-pending-1440.png") });
  await page.getByRole("button", { name: "Execute run" }).click(); await expect(page.getByText("Running", { exact: true })).toBeVisible(); expect(state.executeCount).toBe(1); await page.screenshot({ path: resolve(evidence, "run-running-1440.png") });
  state.runs[0] = { ...state.runs[0], status: "COMPLETED", completedItems: 2, failedItems: 0 };
  await expect(page.getByText("Completed", { exact: true }).first()).toBeVisible({ timeout: 12000 }); await expect(page.getByText("2 of 2 processed")).toBeVisible(); await page.screenshot({ path: resolve(evidence, "run-completed-1440.png") });
  await expect(page.getByText("2 available")).toBeVisible();
  await page.getByText("Execution snapshot").click(); await expect(page.getByText("Recorded metrics")).toBeVisible();
  await expect(page.getByRole("button", { name: /dataset-item-1/ })).toBeVisible(); await page.getByRole("button", { name: /dataset-item-1/ }).click(); await expect(page.getByText("Recorded synthetic output")).toBeVisible(); await page.screenshot({ path: resolve(evidence, "run-item-evidence-1440.png") });
  for (const width of [320, 375, 390, 768, 1024, 1440]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(280); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}`).toBeTruthy(); if (width === 390) await page.screenshot({ path: resolve(evidence, "run-mobile-390.png") }); if (width === 768) await page.screenshot({ path: resolve(evidence, "run-tablet-768.png") }); }
  await page.emulateMedia({ reducedMotion: "reduce" }); expect(await page.locator(".atlas-eval-item>button>span:last-child svg").first().evaluate(el => getComputedStyle(el).transitionDuration)).toBe("0s");
  state.runs[0] = { ...state.runs[0], status: "FAILED", failedItems: 1, completedItems: 1 }; await page.reload(); await expect(page.getByText("Execution failed. Review recorded items", { exact: false })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "run-failed-1440.png") });
  await page.getByRole("button", { name: /dataset-item-1/ }).click(); await expect(page.getByText("No metric scores recorded.")).toBeVisible();
  await page.goto(`/projects/${project.id}/runs/missing`); await expect(page.getByRole("heading", { name: "Evaluation unavailable" })).toBeVisible();
  state.listError = true; await page.goto(`/projects/${project.id}/runs`); await expect(page.getByRole("heading", { name: "Evaluations could not be loaded" })).toBeVisible(); state.listError = false; await page.getByRole("button", { name: "Retry evaluations" }).click(); await expect(page.getByRole("heading", { name: "Recorded runs" })).toBeVisible();
});

test("Phase 13 cancellation follows the supported run API with synthetic fixtures", async ({ page }) => {
  const state = { runs: [{ ...baseRun, status: "RUNNING" }], statusReads: 0, executeCount: 0 };
  await fixture(page, state);
  await page.goto(`/projects/${project.id}/runs/run-1`);
  await expect(page.getByText("Running", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Cancel run" }).click();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel run" })).toHaveCount(0);
});
