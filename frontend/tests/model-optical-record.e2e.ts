import { expect, test } from "@playwright/test";

test("Phase 12 optical art close-up synthetic recording", async ({ page }) => {
  await page.route("**/api/v1/**", route => {
    const path = new URL(route.request().url()).pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown) => route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
    const project = { id: "art-project", name: "Synthetic optical project", role: "ADMIN" };
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "fixture-user", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "fixture-user", email: "fixture@example.test" });
    if (path === "/projects") return send([project]);
    if (path === "/projects/art-project") return send(project);
    if (path === "/projects/art-project/models") return send({ content: [{ id: "model-1", name: "Optical mock", provider: "mock", model: "mock-model", parameters: {} }], number: 0, size: 20, totalElements: 1, totalPages: 1 });
    return send({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 1 });
  });
  await page.setViewportSize({ width: 960, height: 430 });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto("/projects/art-project/models");
  await expect(page.getByRole("heading", { name: "Models", exact: true })).toBeVisible();
  await page.mouse.move(750, 150);
  await page.waitForTimeout(1900);
  await page.mouse.move(490, 310);
  await page.waitForTimeout(800);
  await page.mouse.move(720, 165);
  await page.waitForTimeout(2300);
});
