import { expect, test } from "@playwright/test";

test("comparison retains selected runs and policy across server pages", async ({ page }) => {
  const projectId = "cross-page-project";
  const runs = Array.from({ length: 101 }, (_, i) => ({ id: i === 0 ? "baseline" : i === 100 ? "candidate" : `run-${i}`, status: "COMPLETED", datasetVersionId: "dataset-v1", totalItems: 12, completedItems: 12, failedItems: 0 }));
  const policies = Array.from({ length: 21 }, (_, i) => ({ id: i === 20 ? "selected-policy" : `policy-${i}`, name: `Policy ${i}`, enabled: true, metrics: [] }));
  let created: Record<string, string> | null = null;
  await page.route("**/api/v1/**", (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "reviewer", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "reviewer", email: "fixture@example.test" });
    if (path === "/projects") return send([{ id: projectId, name: "Cross-page fixture", role: "ADMIN" }]);
    if (path === `/projects/${projectId}`) return send({ id: projectId, name: "Cross-page fixture", role: "ADMIN" });
    if (path === `/projects/${projectId}/runs`) {
      const number = Number(url.searchParams.get("page") ?? 0); const size = Number(url.searchParams.get("size") ?? 100);
      return send({ content: runs.slice(number * size, (number + 1) * size), number, size, totalElements: runs.length, totalPages: Math.ceil(runs.length / size) });
    }
    if (path === `/projects/${projectId}/gates`) {
      const number = Number(url.searchParams.get("page") ?? 0); const size = Number(url.searchParams.get("size") ?? 20);
      return send({ content: policies.slice(number * size, (number + 1) * size), number, size, totalElements: policies.length, totalPages: Math.ceil(policies.length / size) });
    }
    if (path === `/projects/${projectId}/comparisons` && route.request().method() === "POST") {
      created = route.request().postDataJSON() as Record<string, string>;
      return send({ id: "created", baselineRunId: "baseline", candidateRunId: "candidate", datasetVersionId: "dataset-v1", verdict: "INCONCLUSIVE", metrics: [] }, 201);
    }
    if (path === `/projects/${projectId}/comparisons`) return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
    return send({ detail: "Not found" }, 404);
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${projectId}/comparisons`);
  await page.getByRole("button", { name: "Create comparison" }).first().click();
  await page.locator("#comparison-baseline-run").selectOption("baseline");
  await page.getByRole("button", { name: "Next runs" }).click();
  await expect(page.locator("#comparison-baseline-run")).toHaveValue("baseline");
  await page.locator("#comparison-candidate-run").selectOption("candidate");
  await page.getByRole("button", { name: "Next policies" }).click();
  await page.locator("#comparison-gate-policy").selectOption("selected-policy");
  await page.getByRole("button", { name: "Previous runs" }).click();
  await expect(page.locator("#comparison-candidate-run")).toHaveValue("candidate");
  await expect(page.locator("#comparison-gate-policy")).toHaveValue("selected-policy");
  await page.getByRole("button", { name: "Create comparison" }).last().click();
  await expect.poll(() => created).toMatchObject({ baselineRunId: "baseline", candidateRunId: "candidate", gatePolicyId: "selected-policy" });
});
