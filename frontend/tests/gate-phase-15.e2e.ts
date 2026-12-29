import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidenceDirectory = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "../docs/qa/gate-phase-15");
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

test("Phase 15 quality-gate policy workflow with synthetic fixtures", async ({ page: browser }) => {
  test.setTimeout(120_000);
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
    if (path.endsWith("/datasets") && method === "GET") return send(page([{ id: "dataset-1", name: "Synthetic support set", description: "Synthetic fixture cases", createdAt: "2026-01-20T10:00:00Z", versionCount: 1 }]));
    if (path.endsWith("/datasets/dataset-1/versions/1/items")) return send(page([{ id: "case-1", input: "Synthetic test prompt", expectedOutput: "Synthetic expected answer", rubric: "Check factual accuracy", tags: ["fixture"], createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/datasets/dataset-1/versions") && method === "POST") return send({ id: "dataset-version-2", version: 2, description: "Browser created version", itemCount: 1, createdAt: "2026-01-25T10:30:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }, 201);
    if (path.endsWith("/datasets/dataset-1/versions") && method === "GET") return send(page([{ id: "dataset-version-1", version: 1, description: "Synthetic fixture", itemCount: 24, createdAt: "2026-01-20T10:00:00Z", datasetId: "dataset-1", datasetName: "Synthetic support set" }]));
    if (path.endsWith("/prompts") && method === "GET") return send(page([{ id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/prompts") && method === "POST") return send({ id: "prompt-2", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "New synthetic version", version: 2, createdAt: "2026-01-25T10:30:00Z" }, 201);
    if (path.endsWith("/models") && method === "GET") return send(page([{ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/models") && method === "POST") return send({ id: "model-created", name: "Browser mock model", provider: "mock", model: "mock-model", parameters: {}, createdAt: "2026-01-25T10:30:00Z" }, 201);
    if (path.endsWith("/models/model-1")) return send({ id: "model-1", name: "Mock model", provider: "mock", model: "mock-v1", parameters: {}, createdAt: "2026-01-20T10:00:00Z" });
    if (path === `/projects/${alternateProject.id}/gates` && method === "GET") return send(page([]));
    if (path.endsWith("/gates/gate-1") && method === "GET") return send({ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/gates/gate-1") && method === "PATCH") return send({ id: "gate-1", name: "No regression", description: "Edited fixture policy", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" });
    if (path.endsWith("/gates") && method === "POST") return send({ id: "gate-created", name: "Created synthetic gate", description: "Fixture only", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "accuracy", tolerance: 0.02, higherIsBetter: true, binary: true }], enabled: true, createdAt: "2026-01-25T10:00:00Z" }, 201);
    if (path.endsWith("/gates/gate-1/disable") && method === "POST") return send({}, 200);
    if (path.endsWith("/gates") && method === "GET") return send(page([{ id: "gate-1", name: "No regression", description: "Synthetic policy fixture", alpha: 0.05, targetPower: 0.8, metrics: [{ name: "Answer quality", tolerance: 0.03, higherIsBetter: true, binary: false }], enabled: true, createdAt: "2026-01-20T10:00:00Z" }]));
    if (path.endsWith("/members")) return send([{ userId: "user-qa", email: "review@example.test", role: "ADMIN" }]);
    return send(page([]));
  });


  await browser.setViewportSize({width:1440,height:900});
  await browser.goto("/login");
  await browser.getByLabel("Email address").fill("review@example.test");
  await browser.locator("#password").fill("local-test-only");
  await browser.getByRole("button", { name: "Sign in", exact: true }).click();
  await browser.goto(`/projects/${projectId}/gates`);
  await expect(browser.getByRole("heading",{name:"Quality gates"})).toBeVisible();
  await browser.screenshot({path:resolve(evidenceDirectory,"phase15-policies-desktop-synthetic.png"),fullPage:true});
  await browser.getByRole("button",{name:"New policy"}).click();
  await expect(browser.getByRole("dialog")).toBeVisible();
  await browser.screenshot({path:resolve(evidenceDirectory,"phase15-creation-synthetic.png"),fullPage:true});
  await browser.getByRole("button",{name:"Cancel"}).click();
  await browser.getByRole("button",{name:"Edit Policy"}).click();
  await expect(browser.getByRole("dialog")).toBeVisible();
  await browser.screenshot({path:resolve(evidenceDirectory,"phase15-rule-builder-synthetic.png"),fullPage:true});
  await browser.getByRole("button",{name:"Save Changes"}).click();
  await expect(browser.getByRole("dialog")).toBeHidden();
  await browser.getByRole("button",{name:"New policy"}).click();
  await browser.getByLabel("Name",{exact:true}).fill("Created synthetic gate");
  await browser.getByLabel("Metric Name").fill("accuracy");
  await browser.getByLabel("Binary metric").click();
  await browser.getByLabel("Tolerance").fill("1.2");
  await browser.getByRole("button",{name:"Create Gate Policy"}).click();
  await expect(browser.getByText("Binary tolerance must be between 0 and 1")).toBeVisible();
  await browser.getByLabel("Tolerance").fill("0.02");
  await browser.getByRole("button",{name:"Create Gate Policy"}).click();
  await expect(browser.getByRole("dialog")).toBeHidden();
  await browser.goto(`/projects/${projectId}/gates/gate-1`);
  await expect(browser.getByRole("heading",{name:"No regression"})).toBeVisible();
  await browser.screenshot({path:resolve(evidenceDirectory,"phase15-detail-desktop-synthetic.png"),fullPage:true});
  for(const width of [1024,768,390,320]){await browser.setViewportSize({width,height:850});await expect.poll(()=>browser.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();if(width===390)await browser.screenshot({path:resolve(evidenceDirectory,"phase15-detail-mobile-synthetic.png"),fullPage:true});}
  await browser.emulateMedia({reducedMotion:"reduce"});
  await expect(browser.getByRole("heading",{name:"No regression"})).toBeVisible();
  await browser.goto(`/projects/${alternateProject.id}/gates`);
  await expect(browser.getByText("No gate policies yet")).toBeVisible();
  await browser.screenshot({path:resolve(evidenceDirectory,"phase15-empty-synthetic.png"),fullPage:true});
});
