import { chromium } from "playwright";

const baseUrl = process.env.LLMQ_SMOKE_URL ?? "http://127.0.0.1:5180";
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!email || !password) throw new Error("Synthetic local credentials are required through environment variables.");

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Open workspace/ }).click();
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: "Sign in" }).click();
  const login = await loginResponse;
  if (!login.ok()) throw new Error(`Synthetic local login returned ${login.status()}.`);
  const authToken = (await login.json()).accessToken;
  if (!authToken) throw new Error("Local login did not return an access token.");
  await page.waitForURL(/\/projects$/);
  await page.getByRole("button", { name: /^Open/ }).first().click();
  await page.waitForURL(/\/projects\/[^/]+$/);
  const projectId = new URL(page.url()).pathname.split("/")[2];
  const api = async (method, path, body) => page.evaluate(async ({ method, path, body, authToken }) => {
    const response = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: { Authorization: `Bearer ${authToken}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}: ${typeof data === "string" ? data : JSON.stringify(data)}`);
    return { status: response.status, data };
  }, { method, path: `/api/v1/projects/${projectId}${path}`, body, authToken });

  const created = await api("POST", "/datasets", {
    name: "Synthetic paired review set",
    description: "Disposable local demonstration data; evaluated by the real mock-provider workflow.",
  });
  const expected = "The answer is 42. This is a deterministic response from the mock provider.";
  const items = Array.from({ length: 24 }, (_, index) => ({
    input: `Synthetic review item ${String(index + 1).padStart(2, "0")}: answer the sample question.`,
    expectedOutput: expected,
    rubric: "Compare the completed response with this synthetic expected answer.",
    tags: ["synthetic", "local-review"],
  }));
  const version = await api("POST", `/datasets/${created.data.id}/versions`, {
    description: "24 synthetic paired examples for local UI review.",
    items,
  });
  const prompt = await api("POST", "/prompts", {
    name: "Synthetic review prompt",
    template: "Answer the synthetic review question: {{input}}",
    description: "Local-only demonstration prompt.",
  });
  const model = await api("POST", "/models", {
    name: "Deterministic local mock",
    provider: "mock",
    model: "mock-model",
    parameters: {},
  });

  const run = async () => {
    const createdRun = await api("POST", "/runs", {
      datasetVersionId: version.data.id,
      promptVersionId: prompt.data.id,
      modelConfigId: model.data.id,
    });
    await api("POST", `/runs/${createdRun.data.id}/execute`);
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const current = await api("GET", `/runs/${createdRun.data.id}`);
      if (current.data.status === "COMPLETED") return current.data;
      if (["FAILED", "CANCELLED"].includes(current.data.status)) throw new Error(`Synthetic run ended ${current.data.status}.`);
      await page.waitForTimeout(500);
    }
    throw new Error("Synthetic run did not complete within 45 seconds.");
  };
  const baseline = await run();
  const candidate = await run();
  const comparison = await api("POST", "/comparisons", {
    baselineRunId: baseline.id,
    candidateRunId: candidate.id,
    datasetVersionId: version.data.id,
  });
  if (comparison.data.metrics?.length !== 2) throw new Error(`Expected the two currently registered default metrics, received ${comparison.data.metrics?.length ?? 0}.`);
  console.log(JSON.stringify({
    projectId,
    datasetVersionId: version.data.id,
    pairedItems: items.length,
    baseline: { id: baseline.id, status: baseline.status, completedItems: baseline.completedItems },
    candidate: { id: candidate.id, status: candidate.status, completedItems: candidate.completedItems },
    comparisonId: comparison.data.id,
    metrics: comparison.data.metrics.map(({ name, sampleCount, decision }) => ({ name, sampleCount, decision })),
    synthetic: true,
  }));
} finally {
  await browser.close();
}
