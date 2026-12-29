import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence");
const projectId = "phase17-project";
const points = [
  ...Array.from({ length: 8 }, (_, index) => ({ id: `quality-${index + 1}`, metricName: "quality", value: index === 3 ? null : 0.7 + index * 0.01, runId: `run-quality-${index + 1}`, recordedAt: `2026-01-${String(index + 1).padStart(2, "0")}T10:00:00Z` })),
  { id: "quality-duplicate-time", metricName: "quality", value: 0.81, runId: "run-quality-duplicate", recordedAt: "2026-01-08T10:00:00Z" },
  { id: "quality-invalid-time", metricName: "quality", value: 0.82, runId: "run-quality-undated", recordedAt: "invalid" },
  { id: "latency-1", metricName: "latency_ms", value: 120, runId: "run-latency-1", recordedAt: "2026-01-02T10:00:00Z" },
  { id: "latency-2", metricName: "latency_ms", value: 105, runId: "run-latency-2", recordedAt: "2026-01-09T10:00:00Z" },
  { id: "single-1", metricName: "single_metric", value: 0, runId: "run-single", recordedAt: "2026-01-03T10:00:00Z" },
  { id: "invalid-1", metricName: "invalid_metric", value: null, runId: "run-invalid", recordedAt: "2026-01-04T10:00:00Z" },
];

test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

test("Phase 17 catalog, metric/range selection and sparse evidence stay truthful", async ({ page }) => {
  test.setTimeout(90_000);
  const queries: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "reviewer", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "reviewer", email: "fixture@example.test" });
    if (path === "/projects") return send([{ id: projectId, name: "Synthetic trend survey", role: "ADMIN" }]);
    if (path === `/projects/${projectId}`) return send({ id: projectId, name: "Synthetic trend survey", role: "ADMIN" });
    if (path === `/projects/${projectId}/trends/metrics`) return send([
      { name: "invalid_metric", unit: null, higherIsBetter: null, definition: "Unit and direction are not declared." },
      { name: "latency_ms", unit: "ms", higherIsBetter: false, definition: "Response latency; lower is better." },
      { name: "quality", unit: null, higherIsBetter: null, definition: "Unit and direction are not declared." },
      { name: "single_metric", unit: null, higherIsBetter: null, definition: "Unit and direction are not declared." },
    ]);
    if (path === `/projects/${projectId}/trends`) {
      queries.push(url.search);
      const metric = url.searchParams.get("metricName");
      const from = url.searchParams.get("from");
      const to = url.searchParams.get("to");
      const matched = points.filter((point) => (!metric || point.metricName === metric) && (!from || point.recordedAt.slice(0, 10) >= from) && (!to || point.recordedAt.slice(0, 10) <= to));
      const number = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 50);
      return send({ content: matched.slice(number * size, (number + 1) * size), number, size, totalElements: matched.length, totalPages: Math.max(1, Math.ceil(matched.length / size)) });
    }
    return send({ title: "Not found" }, 404);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${projectId}/trends`);
  await expect(page.getByRole("link", { name: /quality/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /latency_ms/ })).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "metric-catalog-desktop-synthetic.png"), fullPage: true });
  await page.getByRole("link", { name: /quality/ }).click();
  await expect(page.getByRole("heading", { name: "Trend: quality" })).toBeVisible();
  await expect(page.getByText(/Unit not declared · Direction not declared/)).toBeVisible();
  await expect(page.locator(".recharts-scatter-symbol")).toHaveCount(8);
  const plottedSymbols = await page.locator(".recharts-scatter-symbol").evaluateAll((symbols) => symbols.map((symbol) => {
    const bounds = symbol.getBoundingClientRect();
    return { width: bounds.width, height: bounds.height };
  }));
  expect(plottedSymbols.every(({ width, height }) => width > 0 && height > 0)).toBe(true);
  await page.screenshot({ path: resolve(evidence, "quality-timeline-desktop-synthetic.png"), fullPage: true });
  await expectNoAccessibilityViolations(page, "Phase 17 populated trend timeline");
  await page.getByLabel("From date").fill("2026-01-05");
  await expect(page).toHaveURL(/from=2026-01-05/);
  await expect.poll(() => queries.some((query) => query.includes("metricName=quality") && query.includes("from=2026-01-05"))).toBe(true);
  await page.getByRole("tab", { name: "Drill-down" }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("button", { name: "Select" }).first().click();
  await expect(page.getByRole("button", { name: "Select" }).first()).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(evidence, "quality-observations-mobile-synthetic.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("combobox", { name: "Metric", exact: true }).selectOption("latency_ms");
  await expect(page.getByRole("heading", { name: "Trend: latency_ms" })).toBeVisible();
  await page.goto(`/projects/${projectId}/trends/single_metric`);
  await expect(page.getByText(/1 observation/).first()).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "single-observation-synthetic.png"), fullPage: true });
  await page.goto(`/projects/${projectId}/trends/invalid_metric`);
  await expect(page.getByText("No valid numeric observations")).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "invalid-observation-synthetic.png"), fullPage: true });
});
