import { expect, test } from "@playwright/test";

test("keeps workspace routes project-free and prevents section names becoming project IDs", async ({ page }) => {
  const requestedPaths: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    requestedPaths.push(path);
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ detail: "No active session" }, 401);
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "local-e2e-only", user: { id: "empty-user", email: "empty@example.test" } });
    if (path === "/me") return send({ id: "empty-user", email: "empty@example.test" });
    if (path === "/projects" && method === "GET") return send([]);
    if (path === "/projects/unknown-project") return send({ detail: "Forbidden" }, 403);
    return send({ detail: "Unexpected test request" }, 500);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("empty@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Begin an observatory" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Select project" })).toHaveValue("");
  await expect(page.getByRole("button", { name: "Alerts unavailable until a project is selected" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Alerts", exact: true })).toHaveAttribute("aria-disabled", "true");

  await page.evaluate(() => {
    window.history.pushState({}, "", "/projects/alerts");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page).toHaveURL(/\/projects$/);
  expect(requestedPaths).not.toContain("/projects/alerts");

  await page.setViewportSize({ width: 375, height: 812 });
  const navigation = page.getByRole("button", { name: "Open navigation" });
  await navigation.click();
  await expect(page.getByRole("dialog", { name: "Workspace navigation" })).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("link", { name: "Alerts", exact: true })).toHaveAttribute("aria-disabled", "true");
  const dialog = page.getByRole("dialog", { name: "Workspace navigation" });
  const firstNavigationLink = dialog.getByRole("link").first();
  await expect(firstNavigationLink).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Log out" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(firstNavigationLink).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(navigation).toBeFocused();
});

test("shows a bounded project access error and blocks child requests for an invalid project", async ({ page }) => {
  const requestedPaths: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = route.request().method();
    requestedPaths.push(path);
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ detail: "No active session" }, 401);
    if (path === "/auth/login" && method === "POST") return send({ accessToken: "local-e2e-only", user: { id: "user-qa", email: "review@example.test" } });
    if (path === "/me") return send({ id: "user-qa", email: "review@example.test" });
    if (path === "/projects") return send([]);
    if (path === "/projects/unknown-project") return send({ detail: "Forbidden" }, 403);
    return send({ detail: "Unexpected project child request" }, 500);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("review@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.evaluate(() => {
    window.history.pushState({}, "", "/projects/unknown-project/alerts");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "Project access denied" })).toBeVisible();
  await expect(page.getByText("Loading project", { exact: true })).toHaveCount(0);
  expect(requestedPaths.filter((path) => path === "/projects/unknown-project").length).toBeGreaterThan(0);
  expect(requestedPaths.filter((path) => path.startsWith("/projects/unknown-project/")).length).toBe(0);

  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Project access denied" })).toBeVisible();
  await page.getByRole("button", { name: "Back to projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Begin an observatory" })).toBeVisible();
});

test("keeps the visible project context through rapid navigation and browser history", async ({ page }) => {
  const project = { id: "project-history", name: "History test workspace", description: "Synthetic route fixture", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
  const successfulPaths: string[] = [];
  let releaseInitialRefresh: () => void = () => undefined;
  let initialRefreshFinished = false;
  const loginCompleted = new Promise<void>((resolve) => { releaseInitialRefresh = resolve; });
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") {
      await loginCompleted;
      await new Promise((resolve) => setTimeout(resolve, 300));
      initialRefreshFinished = true;
      return send({ detail: "No active session" }, 401);
    }
    if (path === "/auth/login") {
      releaseInitialRefresh();
      return send({ accessToken: "local-e2e-only", user: { id: "history-user", email: "history@example.test" } });
    }
    if (path === "/me") return send({ id: "history-user", email: "history@example.test" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) return send(project);
    if (path === `/projects/${project.id}/comparisons`) await new Promise((resolve) => setTimeout(resolve, 400));
    if (path === `/projects/${project.id}/comparisons` || path === `/projects/${project.id}/alerts`) {
      successfulPaths.push(path);
      return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
    }
    return send({ detail: "Unexpected request" }, 500);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("history@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole("link", { name: /Open project/ }).click();
  await expect(page).toHaveURL(`/projects/${project.id}`);
  await expect(page.getByRole("heading", { name: "Quality observatory" })).toBeVisible();

  await page.getByRole("link", { name: "Comparisons", exact: true }).click();
  await expect(page).toHaveURL(`/projects/${project.id}/comparisons`);
  await page.getByRole("link", { name: "Alerts", exact: true }).click();
  await expect(page).toHaveURL(`/projects/${project.id}/alerts`);
  await expect(page.locator("main h1")).toHaveText("Alerts");
  await expect(page.getByRole("combobox", { name: "Select project" })).toHaveValue(project.id);
  await expect.poll(() => initialRefreshFinished).toBe(true);
  await expect(page.locator("main h1")).toHaveText("Alerts");
  await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toHaveCount(0);
  expect(successfulPaths).toContain(`/projects/${project.id}/alerts`);

  await page.goBack();
  await expect(page).toHaveURL(`/projects/${project.id}/comparisons`);
  await expect(page.locator("main h1")).toHaveText("Comparisons");
  await page.goForward();
  await expect(page).toHaveURL(`/projects/${project.id}/alerts`);
  await expect(page.locator("main h1")).toHaveText("Alerts");
});

test("shows a bounded unavailable-project state when the backend rejects requests", async ({ page }) => {
  const project = { id: "unavailable-project", name: "Unavailable workspace", description: "Synthetic error fixture", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
  let projectRequests = 0;
  const childRequests: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ detail: "No active session" }, 401);
    if (path === "/auth/login") return send({ accessToken: "local-e2e-only", user: { id: "unavailable-user", email: "unavailable@example.test" } });
    if (path === "/me") return send({ id: "unavailable-user", email: "unavailable@example.test" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) { projectRequests += 1; return send({ detail: "Service unavailable" }, 503); }
    if (path.startsWith(`/projects/${project.id}/`)) childRequests.push(path);
    return send({ detail: "Unexpected request" }, 500);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("unavailable@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole("link", { name: /Open project/ }).click();
  await expect(page.getByRole("heading", { name: "Project could not be loaded" })).toBeVisible();
  expect(projectRequests).toBeGreaterThanOrEqual(2);
  expect(childRequests).toEqual([]);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "Project could not be loaded" })).toBeVisible();
  expect(projectRequests).toBeGreaterThanOrEqual(3);
  expect(childRequests).toEqual([]);
  await expect(page.getByText("Checking project access", { exact: true })).toHaveCount(0);
});

test("offers a sign-in recovery action after an authenticated project request expires", async ({ page }) => {
  const project = { id: "expired-project", name: "Expired workspace", description: "Synthetic session fixture", role: "ADMIN", created_at: "2026-01-20T10:00:00Z" };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/refresh") return send({ detail: "Session expired" }, 401);
    if (path === "/auth/login") return send({ accessToken: "local-e2e-only", user: { id: "expired-user", email: "expired@example.test" } });
    if (path === "/auth/logout") return route.fulfill({ status: 204 });
    if (path === "/me") return send({ id: "expired-user", email: "expired@example.test" });
    if (path === "/projects") return send([project]);
    if (path === `/projects/${project.id}`) return send({ detail: "Session expired" }, 401);
    return send({ detail: "Unexpected request" }, 500);
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("expired@example.test");
  await page.locator("#password").fill("local-test-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole("link", { name: /Open project/ }).click();
  await expect(page.getByRole("heading", { name: "Your session has expired" })).toBeVisible();
  await page.getByRole("button", { name: "Sign in again" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
});
