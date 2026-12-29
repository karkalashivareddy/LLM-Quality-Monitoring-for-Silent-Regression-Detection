import { expect, test } from "@playwright/test";

test("Phase 18 URL tabs, authorized saves and recoverable failures", async ({ page }) => {
  const projectId = "phase18-project";
  let name = "Observatory project";
  let failSave = true;
  let saved = 0;
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const send = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (path === "/auth/login") return send({ accessToken: "synthetic-only", user: { id: "reviewer", email: "fixture@example.test" } });
    if (path === "/auth/refresh") return send({ accessToken: "synthetic-only" });
    if (path === "/me") return send({ id: "reviewer", email: "fixture@example.test" });
    if (path === "/projects") return send([{ id: projectId, name, role: "ADMIN" }]);
    if (path === `/projects/${projectId}` && route.request().method() === "PATCH") {
      if (failSave) { failSave = false; return send({ detail: "Synthetic save failure" }, 503); }
      name = (route.request().postDataJSON() as { name: string }).name;
      saved++;
    }
    if (path === `/projects/${projectId}`) return send({ id: projectId, name, description: "Recorded trials", role: "ADMIN", createdAt: "2026-01-01T00:00:00Z" });
    if (path === `/projects/${projectId}/members`) return send([{ userId: "reviewer", email: "fixture@example.test", role: "ADMIN" }, { userId: "colleague", email: "colleague@example.test", role: "VIEWER" }]);
    return send({ detail: "Not found" }, 404);
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill("fixture@example.test");
  await page.locator("#password").fill("synthetic-only");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByRole("tab", { name: "Danger Zone" }).click();
  await expect(page).toHaveURL(/section=danger/);
  await expect(page.getByRole("tab", { name: "Danger Zone" })).toHaveAttribute("data-state", "active");
  await expect(page.getByText(/current backend does not purge/)).toBeVisible();
  await page.getByRole("tab", { name: "Members" }).click();
  await expect(page).toHaveURL(/section=members/);
  await expect(page.getByText("colleague@example.test")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/section=danger/);
  await expect(page.getByRole("tab", { name: "Danger Zone" })).toHaveAttribute("data-state", "active");
  await page.getByRole("tab", { name: "General" }).click();
  await page.getByRole("button", { name: "Edit Settings" }).click();
  await page.getByLabel("Project Name").fill("Revised observatory");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByText("Failed to update project", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Project Name")).toHaveValue("Revised observatory");
  await expect(page.getByRole("button", { name: "Save Changes" })).toBeEnabled();
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("heading", { name: "Settings for Revised observatory" })).toBeVisible();
  expect(saved).toBe(1);
  await page.getByRole("tab", { name: "Members" }).click();
  await page.getByRole("button", { name: "Add Member" }).click();
  await expect(page.getByText(/No invitation email is sent/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Manage colleague@example.test" }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("colleague@example.test");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("alertdialog")).not.toBeVisible();
});
