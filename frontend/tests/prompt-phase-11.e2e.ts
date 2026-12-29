import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence");
const project = { id: "prompt-project", name: "Prompt research synthetic", description: "Synthetic fixture", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
const original = { id: "prompt-1", name: "Support answer", template: "Answer the synthetic support request: {{input}}", description: "Synthetic fixture", version: 1, lineageId: "prompt-1", parentVersionId: null as string | null, createdAt: "2026-01-20T10:00:00Z" };
test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

test("Phase 11 prompt collection, editor, and record navigation use synthetic fixtures", async ({ page }) => {
  test.setTimeout(120_000);
  let records = [original];
  let failNextSave = false;
  let createRequests = 0;
  let listError = false;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "synthetic-only", user: { id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" } });
    if (path === "/me") return send({ id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) return send(project);
    if (path === `/projects/${project.id}/prompts` && method === "GET") return listError ? send({ detail: "Unavailable" }, 503) : send({ content: records, number: 0, size: 20, totalElements: records.length, totalPages: 1 });
    if (path === `/projects/${project.id}/prompts` && method === "POST") {
      createRequests++;
      if (failNextSave) { failNextSave = false; return send({ detail: "Unavailable" }, 503); }
      const request = route.request().postDataJSON();
      const id = `prompt-${records.length + 1}`;
      const created = { id, name: request.name, template: request.template, description: request.description, version: 1, lineageId: id, parentVersionId: null, createdAt: "2026-02-01T10:00:00Z" };
      records = [...records, created];
      return send(created, 201);
    }
    if (path === `/projects/${project.id}/prompts/prompt-1/versions` && method === "POST") {
      if (failNextSave) { failNextSave = false; return send({ detail: "Unavailable" }, 503); }
      const request = route.request().postDataJSON();
      const created = { id: "prompt-3", name: original.name, template: request.template, description: request.description, version: 2, lineageId: "prompt-1", parentVersionId: "prompt-1", createdAt: "2026-02-02T10:00:00Z" };
      records = [...records, created]; return send(created, 201);
    }
    if (/\/versions$/.test(path) && method === "GET") {
      const id = path.split("/").at(-2);
      const base = records.find((item) => item.id === id);
      const linked = base ? records.filter((item) => item.lineageId === base.lineageId) : [];
      return send({ content: linked, number: 0, size: 20, totalElements: linked.length, totalPages: 1 });
    }
    if (path.startsWith(`/projects/${project.id}/prompts/`) && method === "GET") {
      const record = records.find((item) => path.endsWith(`/${item.id}`));
      return record ? send(record) : send({ detail: "Missing" }, 404);
    }
    return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${project.id}/prompts`);
  await expect(page.getByRole("heading", { name: "Prompts", exact: true })).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "prompts-populated-1440.png") });
  await page.getByRole("button", { name: "Create Prompt" }).click();
  const dialog = page.getByRole("dialog", { name: "Create Prompt" });
  await expect(dialog.getByLabel("Name")).toBeFocused();
  await page.screenshot({ path: resolve(evidence, "prompts-create-1440.png") });
  await dialog.getByLabel("Name").fill("New manuscript");
  await dialog.getByLabel("Template").fill("Use {{unknown}}.");
  await dialog.getByRole("button", { name: "Create Prompt" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Unknown placeholder");
  expect(createRequests).toBe(0);
  await dialog.getByLabel("Template").fill("Answer {{input}}");
  await dialog.getByRole("button", { name: "Create Prompt" }).click();
  await expect(dialog).toHaveCount(0);
  expect(createRequests).toBe(1);
  await page.goto(`/projects/${project.id}/prompts/prompt-1`);
  await expect(page.getByRole("heading", { name: "Support answer" })).toBeVisible();
  await expect(page.getByLabel("Prompt template")).toHaveValue(original.template);
  await page.screenshot({ path: resolve(evidence, "prompt-editor-1440.png") });
  await page.getByLabel("Sample Input").fill("A changed synthetic case");
  await expect(page.getByText("Answer the synthetic support request: A changed synthetic case")).toBeVisible();
  await page.getByLabel("Prompt template").fill("Use {{unknown}}.");
  await page.getByRole("button", { name: "Save New Version" }).click();
  await expect(page.getByRole("alert")).toContainText("Unknown placeholder");
  expect(createRequests).toBe(1);
  await page.getByLabel("Prompt template").fill("Answer {{input}}");
  await expect(page.getByRole("alert")).toHaveCount(0);
  failNextSave = true;
  await page.getByRole("button", { name: "Save New Version" }).click();
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  await expect(page.getByLabel("Prompt template")).toHaveValue("Answer {{input}}");
  await page.getByRole("button", { name: "Save New Version" }).click();
  await expect(page).toHaveURL(`/projects/${project.id}/prompts/prompt-3`);
  await expect(page.getByLabel("Prompt template")).toHaveValue("Answer {{input}}");
  await page.getByRole("tab", { name: "Versions", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Linked prompt versions" })).toBeVisible();
  await expect(page.getByText(/explicit prompt lineage/)).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "prompt-records-1440.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Support answer" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(evidence, "prompt-editor-mobile-390.png"), fullPage: true });
  records = [];
  await page.goto(`/projects/${project.id}/prompts`);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Prepare your first prompt" })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: resolve(evidence, "prompts-empty-1440.png") });
  await page.goto(`/projects/${project.id}/prompts/missing`);
  await expect(page.getByRole("heading", { name: "Prompt unavailable" })).toBeVisible();
  await page.close();
  if (page.video()) await page.video()!.saveAs(resolve(evidence, "prompt-interaction-synthetic.webm"));
});
