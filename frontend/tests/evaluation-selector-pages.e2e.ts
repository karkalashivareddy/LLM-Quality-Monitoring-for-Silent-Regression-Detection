import { expect, test } from "@playwright/test";

test("evaluation wizard selects records beyond initial server pages", async ({ page }) => {
  const projectId = "selector-project";
  let created: Record<string, string> | null = null;
  const paged = (url: URL, first: unknown[], second: unknown[]) => {
    const number = Number(url.searchParams.get("page") ?? 0); const content = number === 0 ? first : second;
    return { content, number, size: Number(url.searchParams.get("size") ?? 20), totalElements: first.length + second.length, totalPages: 2 };
  };
  await page.route("**/api/v1/**", (route) => {
    const url = new URL(route.request().url()); const path = url.pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "reviewer", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "reviewer", email: "fixture@example.test" });
    if (path === "/projects") return send([{ id: projectId, name: "Selector fixture", role: "ADMIN" }]);
    if (path === `/projects/${projectId}`) return send({ id: projectId, name: "Selector fixture", role: "ADMIN" });
    if (path === `/projects/${projectId}/runs` && route.request().method() === "POST") { created = route.request().postDataJSON() as Record<string, string>; return send({ id: "created-run", ...created, status: "PENDING" }, 201); }
    if (path === `/projects/${projectId}/runs`) return send(paged(url, [], []));
    if (path === `/projects/${projectId}/datasets`) return send(paged(url, [{ id: "dataset-old", name: "Older dataset" }], [{ id: "dataset-new", name: "Newer dataset" }]));
    if (path === `/projects/${projectId}/datasets/dataset-new/versions`) return send(paged(url, [{ id: "version-old", version: 1, itemCount: 2 }], [{ id: "version-new", version: 2, itemCount: 3 }]));
    if (path === `/projects/${projectId}/prompts`) return send(paged(url, [{ id: "prompt-old", name: "Older prompt", version: 1 }], [{ id: "prompt-new", name: "Newer prompt", version: 2 }]));
    if (path === `/projects/${projectId}/models`) return send(paged(url, [{ id: "model-old", name: "Older model", provider: "mock", model: "mock-model" }], [{ id: "model-new", name: "Newer model", provider: "mock", model: "mock-model" }]));
    return send({ detail: "Not found" }, 404);
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${projectId}/runs`);
  await page.getByRole("button", { name: "New Evaluation" }).click();
  const wizard = page.getByRole("dialog", { name: "New Evaluation" });
  await wizard.getByRole("button", { name: "Next datasets" }).click();
  await wizard.getByLabel("Dataset", { exact: true }).selectOption("dataset-new");
  await wizard.getByRole("button", { name: "Next page" }).click();
  await wizard.getByRole("button", { name: /Newer dataset.*version 2/ }).click();
  await wizard.getByRole("button", { name: "Next", exact: true }).click();
  await wizard.getByRole("button", { name: "Next page" }).click();
  await wizard.getByRole("button", { name: /Newer prompt.*version 2/ }).click();
  await wizard.getByRole("button", { name: "Next", exact: true }).click();
  await wizard.getByRole("button", { name: "Next page" }).click();
  await wizard.getByRole("button", { name: /Newer model.*mock/ }).click();
  await wizard.getByRole("button", { name: "Next", exact: true }).click();
  await expect(wizard).toContainText("Newer dataset");
  await expect(wizard).toContainText("Newer prompt");
  await expect(wizard).toContainText("Newer model");
  await wizard.getByRole("button", { name: "Create run" }).click();
  await expect.poll(() => created).toMatchObject({ datasetVersionId: "version-new", promptVersionId: "prompt-new", modelConfigId: "model-new" });
});
