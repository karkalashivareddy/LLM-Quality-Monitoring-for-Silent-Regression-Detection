import { expect, test } from "@playwright/test";

test("loads the landscape on landing but not on sign-in", async ({ page }) => {
  const heroRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/art/living-atlas-hero.webp")) heroRequests.push(request.url());
  });

  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
  expect(heroRequests).toHaveLength(0);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Trace every shift in model quality/i })).toBeVisible();
  await expect.poll(() => heroRequests.length).toBeGreaterThan(0);
});
