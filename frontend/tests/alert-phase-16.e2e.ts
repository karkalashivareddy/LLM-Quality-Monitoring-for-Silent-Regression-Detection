import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expectNoAccessibilityViolations } from "./a11y";

const projectId = "phase16-project";
const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence/alert-phase-16");
const records = Array.from({ length: 23 }, (_, index) => ({
  id: `alert-${index + 1}`,
  gatePolicyId: "policy-1",
  comparisonReportId: "report-1",
  type: index % 2 ? "INCONCLUSIVE" : "REGRESSION_DETECTED",
  severity: index % 2 ? "WARNING" : "CRITICAL",
  message: `Synthetic alert evidence ${index + 1}`,
  acknowledged: false,
  acknowledgedAt: null as string | null,
  acknowledgedBy: null as string | null,
  createdAt: "2026-01-25T10:25:00Z",
}));

test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

test("Phase 16 alert filters, pages, direct detail and acknowledgement use API state", async ({ page }) => {
  test.setTimeout(90_000);
  let failedOnce = false;
  let listFailure = false;
  const listQueries: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "reviewer", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "reviewer", email: "fixture@example.test" });
    if (path === "/projects") return send([{ id: projectId, name: "Synthetic signal review", role: "ADMIN" }]);
    if (path === `/projects/${projectId}`) return send({ id: projectId, name: "Synthetic signal review", role: "ADMIN" });
    if (path === `/projects/${projectId}/alerts` && request.method() === "GET") {
      if (listFailure) return send({ title: "Synthetic collection failure" }, 500);
      listQueries.push(url.search);
      const acknowledged = url.searchParams.get("acknowledged");
      const severity = url.searchParams.get("severity")?.split(",");
      const matching = records.filter((alert) => (!acknowledged || String(alert.acknowledged) === acknowledged) && (!severity || severity.includes(alert.severity)));
      const number = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 20);
      return send({ content: matching.slice(number * size, (number + 1) * size), number, size, totalElements: matching.length, totalPages: Math.max(1, Math.ceil(matching.length / size)) });
    }
    if (path === `/projects/${projectId}/alerts/alert-1` && request.method() === "GET") return send(records[0]);
    if (path === `/projects/${projectId}/alerts/alert-1/acknowledge` && request.method() === "POST") {
      if (!failedOnce) { failedOnce = true; return send({ title: "Synthetic failure" }, 500); }
      records[0].acknowledged = true;
      records[0].acknowledgedAt = "2026-01-25T11:00:00Z";
      records[0].acknowledgedBy = "reviewer";
      return route.fulfill({ status: 204 });
    }
    if (path.endsWith("/gates") || path.endsWith("/comparisons")) return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
    return send({ title: "Not found" }, 404);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${projectId}/alerts`);
  await expect(page.getByRole("heading", { name: "Alerts", exact: true })).toBeVisible();
  await expect(page.getByText("23 matching alerts").first()).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "alerts-populated-desktop-synthetic.png"), fullPage: true });
  await expectNoAccessibilityViolations(page, "Phase 16 populated alert collection");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(evidence, "alerts-populated-mobile-synthetic.png"), fullPage: true });
  await page.getByRole("navigation", { name: "Mobile alert pages" }).getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("navigation", { name: "Mobile alert pages" }).getByRole("button", { name: "Previous" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.getByRole("button", { name: "Next alerts page" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Synthetic alert evidence 21").first()).toBeVisible();
  await page.getByRole("button", { name: /Filters/ }).click();
  await page.getByRole("button", { name: "Severity", exact: true }).click();
  await page.getByText("Critical", { exact: true }).click();
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/page=1/);
  await expect(page.getByText("12 matching alerts").first()).toBeVisible();
  expect(listQueries.some((query) => query.includes("severity=CRITICAL"))).toBe(true);

  await page.goto(`/projects/${projectId}/alerts/alert-1`);
  await expect(page.getByText("Synthetic alert evidence 1")).toBeVisible();
  await page.getByRole("button", { name: "Acknowledge Alert" }).click();
  await expect(page.getByRole("alert")).toContainText("could not be acknowledged");
  await expect(page.getByText("Unacknowledged", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Acknowledge Alert" }).click();
  await expect(page.getByText("Acknowledged", { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "alert-detail-acknowledged-desktop-synthetic.png"), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(evidence, "alert-detail-mobile-synthetic.png"), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.goto(`/projects/${projectId}/alerts/missing`);
  await expect(page.getByRole("heading", { name: "Alert not found" })).toBeVisible();
  records.length = 0;
  await page.goto(`/projects/${projectId}/alerts`);
  await expect(page.getByText("No alerts have been generated for this project.")).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "alerts-empty-synthetic.png"), fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByText("No alerts have been generated for this project.")).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "alerts-empty-reduced-motion-synthetic.png"), fullPage: true });
  listFailure = true;
  await page.goto(`/projects/${projectId}/alerts?page=2`);
  await expect(page.getByText("Failed to load alerts")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});
