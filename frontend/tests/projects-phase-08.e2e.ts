import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const evidence = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence/projects-phase-08");
const first = { id: "research-one", name: "Support AI synthetic", description: "Synthetic fixture project for paired quality review.", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
const second = { id: "research-two", name: "A very long research notebook name that tests natural wrapping across several lines without hiding the opening action", description: "A second synthetic collection member with a longer description. The data is fixture-only and has no performance claims.", role: "EDITOR", created_at: "2026-02-02T10:00:00Z" };
const third = { id: "research-three", name: "Language review", description: "", role: "VIEWER", created_at: "2026-02-12T10:00:00Z" };

test.beforeAll(() => mkdirSync(evidence, { recursive: true }));

test("Phase 08 Projects collection and creation use synthetic fixtures", async ({ page }) => {
  test.setTimeout(120_000);
  let collection = [first, second, third];
  let duplicateNext = true;
  let createRequests = 0;
  let listUnavailable = false;
  let delayList = false;
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "synthetic-only", user: { id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" } });
    if (path === "/me") return send({ id: "fixture-user", email: "fixture@example.test", name: "Fixture researcher" });
    if (path === "/projects" && method === "GET") { if (delayList) await new Promise((resolve) => setTimeout(resolve, 500)); return listUnavailable ? send({ detail: "Unavailable" }, 503) : send(collection); }
    if (path === "/projects" && method === "POST") {
      createRequests++;
      if (duplicateNext) { duplicateNext = false; return send({ detail: "Already exists" }, 409); }
      const request = route.request().postDataJSON();
      const created = { id: "created-fixture", name: request.name, description: request.description, role: "ADMIN", created_at: "2026-03-01T10:00:00Z" };
      collection = [...collection, created];
      return send(created, 201);
    }
    if (path.startsWith("/projects/") && method === "GET") {
      const item = collection.find((project) => path === `/projects/${project.id}`);
      if (item) return send(item);
    }
    return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  const cards = page.getByRole("region", { name: "Project collection" }).getByRole("link");
  await expect(cards).toHaveCount(3);
  await page.screenshot({ path: resolve(evidence, "projects-populated-1440.png") });
  const overlap = await page.evaluate(() => { const button = document.querySelector(".atlas-projects-header button")!.getBoundingClientRect(); const art = document.querySelector(".atlas-projects-header__art")!.getBoundingClientRect(); return button.right > art.left && button.left < art.right && button.bottom > art.top && button.top < art.bottom; });
  expect(overlap).toBe(false);

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: width <= 390 ? 812 : 900 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(350);
  const mobileOverlap = await page.evaluate(() => { const button = document.querySelector(".atlas-projects-header button")!.getBoundingClientRect(); const art = document.querySelector(".atlas-projects-header__art")!.getBoundingClientRect(); return button.right > art.left && button.left < art.right && button.bottom > art.top && button.top < art.bottom; });
  expect(mobileOverlap).toBe(false);
  await page.screenshot({ path: resolve(evidence, "projects-mobile-390.png") });
  await page.setViewportSize({ width: 1440, height: 900 });
  await cards.first().click();
  await expect(page).toHaveURL(`/projects/${first.id}`);
  await page.goBack();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goForward();
  await expect(page).toHaveURL(`/projects/${first.id}`);
  await page.goto("/projects");
  await expect(cards).toHaveCount(3);

  collection = [first];
  await page.reload();
  await expect(cards).toHaveCount(1);
  await page.screenshot({ path: resolve(evidence, "projects-single-1440.png") });
  collection = [];
  await page.reload();
  await expect(page.getByRole("heading", { name: "Begin an observatory" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New Project" })).toHaveCount(1);
  await page.screenshot({ path: resolve(evidence, "projects-empty-1440.png") });
  await page.getByRole("button", { name: "New Project" }).click();
  const dialog = page.getByRole("dialog", { name: "Create New Project" });
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: resolve(evidence, "projects-create-1440.png") });
  await expect(dialog.getByLabel("Project Name")).toBeFocused();
  await dialog.getByLabel("Project Name").fill("Cancelled notebook");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(createRequests).toBe(0);

  await page.getByRole("button", { name: "New Project" }).click();
  await dialog.getByLabel("Project Name").fill("  New synthetic notebook  ");
  await dialog.getByLabel("Description").fill("Synthetic description");
  await dialog.getByRole("button", { name: "Create Project" }).click();
  await expect(dialog.getByRole("alert")).toContainText("already exists");
  await expect(dialog.getByLabel("Project Name")).toHaveValue("  New synthetic notebook  ");
  await dialog.getByRole("button", { name: "Create Project" }).click();
  await expect(page).toHaveURL("/projects/created-fixture");
  expect(createRequests).toBe(2);
  await page.goto("/projects");
  await expect(page.getByRole("link", { name: /New synthetic notebook.*Open project/ })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "New Project" }).click();
  await expect(page.getByRole("dialog", { name: "Create New Project" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Create New Project" })).toHaveCount(0);
  listUnavailable = true;
  delayList = true;
  await page.reload();
  await expect(page.getByText("Loading projects…")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Projects could not be loaded" })).toBeVisible();
  listUnavailable = false;
  delayList = true;
  await page.getByRole("button", { name: "Retry projects" }).click();
  await expect(page.getByRole("link", { name: /New synthetic notebook.*Open project/ })).toBeVisible();
  await page.close();
  if (page.video()) await page.video()!.saveAs(resolve(evidence, "projects-interaction-synthetic.webm"));
});
