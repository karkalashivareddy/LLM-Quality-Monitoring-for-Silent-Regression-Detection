import { expect, test } from "@playwright/test";
import { mkdirSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";

const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "../docs/qa/model-phase-12");
const project = { id: "model-project", name: "Optical research synthetic", description: "Synthetic fixture", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
const first = { id: "model-1", name: "Long wavelength reference model", provider: "mock", model: "mock-model-with-a-very-long-identifier-for-layout-check", parameters: { temperature: 0.2, max_tokens: 512 }, createdAt: "2026-01-20T10:00:00Z" };
test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

test("Phase 12 optical model laboratory uses synthetic API fixtures", async ({ page }) => {
  test.setTimeout(150_000);
  let records = [first]; let listError = false; let failSave = false; let failDelete = false; let testSuccess = false; let testPending = false; let testCalls = 0; let postedSecret = "";
  await page.route("**/api/v1/**", async route => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "synthetic-only", user: { id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" } });
    if (path === "/me") return send({ id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) return send(project);
    if (path === `/projects/${project.id}/models` && method === "GET") return listError ? send({ detail: "Unavailable" }, 503) : send({ content: records, number: 0, size: 20, totalElements: records.length, totalPages: 1 });
    if (path === `/projects/${project.id}/models` && method === "POST") {
      const data = route.request().postDataJSON(); postedSecret = data.apiKey;
      if (failSave) { failSave = false; return send({ detail: "Unavailable" }, 503); }
      const created = { id: `model-${records.length + 1}`, name: data.name, provider: data.provider, model: data.model, parameters: data.parameters, createdAt: "2026-02-01T10:00:00Z" };
      records = [...records, created]; return send(created, 201);
    }
    if (path.endsWith("/test") && method === "POST") {
      testCalls++; if (testPending) await new Promise(r => setTimeout(r, 500));
      return send({ success: testSuccess, latencyMs: 14, modelName: "mock-model", error: testSuccess ? null : "Local mock returned unavailable" });
    }
    const record = records.find(item => path === `/projects/${project.id}/models/${item.id}`);
    if (record && method === "GET") return send(record);
    if (record && method === "PATCH") {
      const data = route.request().postDataJSON();
      const updated = { ...record, name: data.name, provider: data.provider, model: data.model, parameters: data.parameters };
      records = records.map(item => item.id === record.id ? updated : item); return send(updated);
    }
    if (record && method === "DELETE") { if (failDelete) { failDelete = false; return send({ detail: "In use" }, 409); } records = records.filter(item => item.id !== record.id); return route.fulfill({ status: 204 }); }
    if (path.startsWith(`/projects/${project.id}/models/`)) return send({ detail: "Missing" }, 404);
    return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login"); await page.getByLabel("Email address").fill("fixture@example.test"); await page.locator("#password").fill("synthetic-only"); await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${project.id}/models`);
  await expect(page.getByRole("heading", { name: "Models", exact: true })).toBeVisible();
  await expect(page.getByText("Connection not verified")).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "models-populated-1440.png") });
  await page.getByRole("button", { name: "Add Model" }).click();
  const dialog = page.getByRole("dialog", { name: "Add Model" });
  await page.screenshot({ path: resolve(evidence, "models-create-1440.png") });
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(dialog.getByText("Name is required")).toBeVisible();
  await dialog.getByRole("combobox", { name: "Provider" }).click(); await page.getByRole("option", { name: "Mock (Testing)" }).click();
  await dialog.getByLabel("Name *").fill("Second local model");
  await dialog.getByRole("combobox", { name: "Model" }).click(); await page.getByRole("option", { name: "mock-model" }).click();
  await expect(dialog.getByLabel("API Key")).toHaveAttribute("placeholder", "Not required for local mock");
  failSave = true; await dialog.getByRole("button", { name: "Create" }).click();
  await expect(dialog.getByRole("alert").last()).toContainText("could not be saved");
  await expect(dialog.getByLabel("Name *")).toHaveValue("Second local model");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(dialog).toBeHidden(); expect(postedSecret).toBe("");
  await page.getByRole("link", { name: /Second local model/ }).click();
  await expect(page.getByRole("heading", { name: "Second local model" })).toBeVisible();
  await expect(page.getByRole("button", { name: /show key|copy masked/i })).toHaveCount(0);
  await expect(page.getByText("The stored key cannot be viewed or copied.")).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "model-detail-1440.png") });
  testPending = true; await page.getByRole("button", { name: "Test connection" }).click();
  await expect(page.getByRole("button", { name: "Testing…" })).toBeDisabled();
  await page.screenshot({ path: resolve(evidence, "model-test-pending-1440.png") });
  await expect(page.getByText("Test failed", { exact: true })).toBeVisible();
  await expect(page.getByText("Local mock returned unavailable")).toHaveCount(0); expect(testCalls).toBe(1);
  testPending = false; testSuccess = true; await page.getByRole("button", { name: "Test connection" }).click(); await expect(page.getByText("Test succeeded", { exact: false })).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "model-test-result-1440.png") });
  await page.getByRole("button", { name: "Edit configuration" }).click();
  const edit = page.getByRole("dialog", { name: "Edit Model" });
  await expect(edit.getByLabel("API Key")).toHaveValue("");
  await edit.getByLabel("Name *").fill("Recalibrated local model");
  await edit.getByLabel("API Key").fill("synthetic-local-only-key");
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(edit).toBeHidden(); await expect(page.getByRole("heading", { name: "Recalibrated local model" })).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain("synthetic-local-only-key");
  await expect(page.getByText("No connection test in this session.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Delete model" }).click();
  const deletion = page.getByRole("dialog", { name: /Delete Recalibrated local model/ });
  await deletion.getByRole("button", { name: "Cancel" }).click(); await expect(deletion).toBeHidden();
  failDelete = true; await page.getByRole("button", { name: "Delete model" }).click(); await deletion.getByRole("button", { name: "Delete model" }).click(); await expect(deletion.getByRole("alert")).toContainText("could not be deleted");
  await deletion.getByRole("button", { name: "Delete model" }).click(); await expect(page).toHaveURL(`/projects/${project.id}/models`);
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(330);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `overflow at ${width}`).toBeTruthy();
    if (width === 390) await page.screenshot({ path: resolve(evidence, "models-mobile-390.png") });
    if (width === 768) await page.screenshot({ path: resolve(evidence, "models-tablet-768.png") });
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.locator(".atlas-optical-scene__glass").evaluate(el => getComputedStyle(el).transitionDuration)).toBe("0s");
  records = []; await page.reload(); await expect(page.getByRole("heading", { name: "No models configured" })).toBeVisible(); await page.screenshot({ path: resolve(evidence, "models-empty-1440.png") });
  listError = true; await page.reload(); await expect(page.getByRole("heading", { name: "Models could not be loaded" })).toBeVisible(); listError = false; await page.getByRole("button", { name: "Retry models" }).click(); await expect(page.getByRole("heading", { name: "No models configured" })).toBeVisible();
  await page.goto(`/projects/${project.id}/models/missing`); await expect(page.getByRole("heading", { name: "Model unavailable" })).toBeVisible();
});
