import { chromium } from "playwright";

const baseUrl = process.env.LLMQ_SMOKE_URL ?? "http://127.0.0.1:5180";
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!email || !password) throw new Error("Synthetic local credentials are required through environment variables.");

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("response", (response) => { if (response.status() >= 400) errors.push({ path: new URL(response.url()).pathname, status: response.status() }); });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Open workspace/ }).click();
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: "Sign in" }).click();
  const login = await loginResponse;
  const token = (await login.json()).accessToken;
  const inventory = await page.evaluate(async (token) => {
    const headers = { Authorization: `Bearer ${token}` };
    const projectsResponse = await fetch("/api/v1/projects?page=0&size=50", { headers });
    const projectsPage = await projectsResponse.json();
    const projects = Array.isArray(projectsPage) ? projectsPage : projectsPage.content ?? projectsPage.items ?? [];
    return Promise.all(projects.map(async (project) => {
      const response = await fetch(`/api/v1/projects/${project.id}/comparisons?page=0&size=20`, { headers });
      const data = await response.json();
      return { id: project.id, name: project.name, total: data.totalElements ?? data.total ?? 0 };
    }));
  }, token);
  console.log(JSON.stringify({ projectInventory: inventory }));
  await page.waitForURL(/\/projects$/);
  await page.getByRole("heading", { name: "Radar Atlas Motion Review", exact: true }).click();
  await page.waitForURL(/\/projects\/[^/]+$/);
  const projectId = new URL(page.url()).pathname.split("/")[2];
  await page.getByRole("link", { name: "Comparisons", exact: true }).click();
  await page.getByRole("heading", { name: "Comparisons", exact: true }).waitFor();
  await page.waitForTimeout(1000);
  const reportButtons = await page.locator("button").allTextContents();
  const body = (await page.locator("body").innerText()).slice(-1300);
  console.log(JSON.stringify({ projectId, reportButtons, body, errors }));
} finally {
  await browser.close();
}
