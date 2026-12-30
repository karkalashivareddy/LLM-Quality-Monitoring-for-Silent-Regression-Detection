import { chromium } from "playwright";
import { resolve } from "node:path";

const evidenceDirectory = resolve(process.cwd(), process.env.LLMQ_EVIDENCE_DIR ?? "artifacts/evidence/final-visual-review");
const baseUrl = process.env.LLMQ_SMOKE_URL ?? "http://127.0.0.1:5180";
const email = process.env.LLMQ_SMOKE_EMAIL;
const password = process.env.LLMQ_SMOKE_PASSWORD;
if (!email || !password) throw new Error("Synthetic local credentials are required through environment variables.");
const reviewLabel = Date.now().toString(36);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${baseUrl}/login`, { waitUntil: "networkidle" });
  await page.getByLabel("Email address").fill(email);
  await page.locator("#password").fill(password);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/auth/login"));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const login = await loginResponse;
  if (!login.ok()) throw new Error(`Synthetic local login returned ${login.status()}.`);
  const authToken = (await login.json()).accessToken;
  if (!authToken) throw new Error("Local login did not return an access token.");
  await page.waitForURL(/\/projects$/);
  const projectsResponse = await page.request.get(`${baseUrl}/api/v1/projects`, { headers: { Authorization: `Bearer ${authToken}` } });
  if (!projectsResponse.ok()) throw new Error(`Project lookup returned ${projectsResponse.status()}.`);
  const availableProjects = await projectsResponse.json();
  const existingProject = availableProjects.find((project) => project.name === "Synthetic paired review workspace");
  if (existingProject) {
    await page.goto(`${baseUrl}/projects/${existingProject.id}`, { waitUntil: "networkidle" });
  } else {
    await page.getByRole("button", { name: /New Project/ }).waitFor();
    await page.getByRole("button", { name: /New Project/ }).click();
    await page.getByLabel("Project Name").fill("Synthetic paired review workspace");
    await page.getByLabel("Description").fill("Disposable local workspace for the real mock-provider review workflow.");
    const projectResponse = page.waitForResponse((response) => response.url().endsWith("/api/v1/projects") && response.request().method() === "POST");
    await page.getByRole("button", { name: "Create Project" }).click();
    const createdProject = await projectResponse;
    if (createdProject.status() !== 201) throw new Error(`Synthetic local project creation returned ${createdProject.status()}.`);
  }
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

  await page.goto(`${baseUrl}/projects/${projectId}/datasets`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Create Dataset" }).click();
  await page.getByLabel("Name").fill(`Synthetic paired review set ${reviewLabel}`);
  await page.getByLabel("Description").fill("Disposable local demonstration data; evaluated by the real mock-provider workflow.");
  const createDatasetResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/datasets`) && response.request().method() === "POST");
  await page.getByRole("button", { name: "Create Dataset" }).last().click();
  const createdDatasetResponse = await createDatasetResponse;
  if (createdDatasetResponse.status() !== 201) throw new Error(`UI dataset creation returned ${createdDatasetResponse.status()}.`);
  const createdDataset = await createdDatasetResponse.json();
  console.log(JSON.stringify({ checkpoint: "dataset-created", keys: Object.keys(createdDataset), idPresent: Boolean(createdDataset.id) }));
  const expected = "The answer is 42. This is a deterministic response from the mock provider.";
  const items = Array.from({ length: 24 }, (_, index) => ({
    input: `Synthetic review item ${String(index + 1).padStart(2, "0")}: answer the sample question.`,
    expectedOutput: expected,
    rubric: "Compare the completed response with this synthetic expected answer.",
    tags: "synthetic, local-review",
  }));
  page.on("response", (response) => { if (/\/api\/v1\/projects\/[^/]+\/datasets\/[^/]+$/.test(new URL(response.url()).pathname)) console.log(JSON.stringify({ checkpoint: "dataset-detail-response", status: response.status() })); });
  await page.goto(`${baseUrl}/projects/${projectId}/datasets/${createdDataset.id}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-dataset-desktop-1440x900.png"), fullPage: true });
  console.log(JSON.stringify({ checkpoint: "dataset-detail-ui", route: new URL(page.url()).pathname, headingLabels: await page.getByRole("heading").allTextContents(), tabLabels: await page.getByRole("tab").allTextContents() }));
  await page.getByRole("tab", { name: /Versions/ }).click();
  await page.getByRole("button", { name: "Create Version" }).click();
  const versionDialog = page.getByRole("dialog", { name: "Create Dataset Version" });
  await versionDialog.getByLabel("Version Description").fill("24 synthetic paired examples created in the UI.");
  for (let index = 1; index < items.length; index += 1) await versionDialog.getByRole("button", { name: "Add Item" }).click();
  for (const [index, item] of items.entries()) {
    await versionDialog.getByLabel("Input *").nth(index).fill(item.input);
    await versionDialog.getByLabel("Expected Output").nth(index).fill(item.expectedOutput);
    await versionDialog.getByLabel("Rubric").nth(index).fill(item.rubric);
    await versionDialog.getByLabel("Tags (comma-separated)").nth(index).fill(item.tags);
  }
  const createVersionResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/datasets/${createdDataset.id}/versions`) && response.request().method() === "POST");
  await versionDialog.getByRole("button", { name: "Create Version" }).click();
  const createdVersionResponse = await createVersionResponse;
  if (createdVersionResponse.status() !== 201) throw new Error(`UI dataset-version creation returned ${createdVersionResponse.status()}.`);
  const version = await createdVersionResponse.json();

  await page.goto(`${baseUrl}/projects/${projectId}/prompts`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Create Prompt" }).click();
  const promptDialog = page.getByRole("dialog", { name: "Create Prompt" });
  await promptDialog.getByLabel("Name").fill(`Synthetic review prompt ${reviewLabel}`);
  await promptDialog.getByLabel("Template").fill("Answer the synthetic review question: {{input}}");
  await promptDialog.getByLabel("Description (optional)").fill("Local-only demonstration prompt.");
  const promptRequests = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname.includes(`/projects/${projectId}/prompts`)) promptRequests.push({ method: request.method(), path: new URL(request.url()).pathname }); });
  await promptDialog.locator("button[type=submit]").evaluate((button) => {
    window.__promptSubmitEvents = [];
    button.addEventListener("click", () => window.__promptSubmitEvents.push("button-click"));
    button.form?.addEventListener("submit", () => window.__promptSubmitEvents.push("form-submit"));
  });
  const createPromptResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/prompts`) && response.request().method() === "POST", { timeout: 10000 }).catch(() => null);
  await promptDialog.getByRole("button", { name: "Create Prompt" }).click();
  const createdPromptResponse = await createPromptResponse;
  if (!createdPromptResponse) {
    console.log(JSON.stringify({ checkpoint: "prompt-submit-diagnosis", formValid: await promptDialog.locator("form").evaluate((form) => form.checkValidity()), values: await promptDialog.locator("input,textarea,button[type=submit]").evaluateAll((fields) => fields.map((field) => ({ tag: field.tagName, name: field.getAttribute("name"), value: field.value, type: field.type, disabled: field.disabled, form: field.form === fields[0]?.closest("form") }))), events: await page.evaluate(() => window.__promptSubmitEvents), requests: promptRequests, messages: await promptDialog.locator("form").innerText(), toast: await page.locator("[data-sonner-toast], [role=alert]").allTextContents() }));
    throw new Error("Prompt form did not send a create request; see its rendered validation state above.");
  }
  if (createdPromptResponse.status() !== 201) throw new Error(`UI prompt creation returned ${createdPromptResponse.status()}.`);

  await page.goto(`${baseUrl}/projects/${projectId}/models`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Add Model" }).click();
  const modelDialog = page.getByRole("dialog", { name: "Add Model" });
  await modelDialog.getByLabel("Name *").fill(`Deterministic local mock ${reviewLabel}`);
  await modelDialog.getByRole("combobox", { name: "Provider" }).click();
  await page.getByRole("option", { name: "Mock (Testing)" }).click();
  await modelDialog.getByRole("combobox", { name: "Model" }).click();
  await page.getByRole("option", { name: "mock-model" }).click();
  const createModelResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/models`) && response.request().method() === "POST");
  await modelDialog.getByRole("button", { name: "Create" }).click();
  const createdModelResponse = await createModelResponse;
  if (createdModelResponse.status() !== 201) throw new Error(`UI model creation returned ${createdModelResponse.status()}.`);
  await modelDialog.waitFor({ state: "hidden" });
  for (let index = 1; index <= 20; index += 1) {
    await api("POST", "/models", {
      name: `Pagination fixture ${reviewLabel} ${String(index).padStart(2, "0")}`,
      provider: "mock",
      model: "mock-model",
      parameters: {},
    });
  }

  const run = async () => {
    await page.goto(`${baseUrl}/projects/${projectId}/runs`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "New Evaluation" }).click();
    const wizard = page.getByRole("dialog", { name: "New Evaluation" });
    await wizard.getByLabel("Dataset", { exact: true }).selectOption(createdDataset.id);
    await wizard.getByRole("button", { name: new RegExp(`Synthetic paired review set ${reviewLabel}.*version 1`) }).click();
    await wizard.getByRole("button", { name: "Next" }).click();
    await wizard.getByRole("button", { name: new RegExp(`Synthetic review prompt ${reviewLabel}.*version 1`) }).click();
    await wizard.getByRole("button", { name: "Next" }).click();
    await wizard.getByRole("button", { name: new RegExp(`Deterministic local mock ${reviewLabel}.*mock`) }).click();
    const createRunResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/runs`) && response.request().method() === "POST");
    await wizard.getByRole("button", { name: "Next", exact: true }).click();
    await wizard.getByRole("button", { name: "Create run" }).click();
    const createdRunResponse = await createRunResponse;
    if (createdRunResponse.status() !== 201) throw new Error(`UI run creation returned ${createdRunResponse.status()}.`);
    const createdRun = await createdRunResponse.json();
    await page.waitForURL(new RegExp(`/projects/${projectId}/runs/${createdRun.id}$`));
    const executeResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/runs/${createdRun.id}/execute`) && response.request().method() === "POST");
    await page.getByRole("button", { name: "Execute Run" }).click();
    const execution = await executeResponse;
    if (!execution.ok()) throw new Error(`UI run execution returned ${execution.status()}.`);
    for (let attempt = 0; attempt < 90; attempt += 1) {
      const current = await api("GET", `/runs/${createdRun.id}`);
      if (current.data.status === "COMPLETED") return current.data;
      if (["FAILED", "CANCELLED"].includes(current.data.status)) throw new Error(`Synthetic run ended ${current.data.status}.`);
      await page.waitForTimeout(500);
    }
    throw new Error("Synthetic run did not complete within 45 seconds.");
  };
  const baseline = await run();
  const candidate = await run();
  await page.goto(`${baseUrl}/projects/${projectId}/gates`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "New policy" }).click();
  const gateDialog = page.getByRole("dialog");
  const gateName = `Synthetic paired gate ${reviewLabel}`;
  await gateDialog.getByLabel("Name", { exact: true }).fill(gateName);
  await gateDialog.getByLabel("Description").fill("Local paired-evidence gate for the synthetic UI workflow.");
  await gateDialog.getByLabel("Metric Name").fill("exact_match");
  await gateDialog.getByLabel("Binary metric").check();
  await gateDialog.getByLabel("Tolerance").fill("0.05");
  const createGateResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/gates`) && response.request().method() === "POST");
  await gateDialog.getByRole("button", { name: "Create Gate Policy" }).click();
  const createdGateResponse = await createGateResponse;
  if (createdGateResponse.status() !== 201) throw new Error(`UI gate-policy creation returned ${createdGateResponse.status()}.`);
  const gate = await createdGateResponse.json();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/projects/${projectId}/comparisons`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Create comparison" }).click();
  const dialog = page.getByRole("dialog", { name: "Create paired comparison" });
  await dialog.getByLabel("Baseline run").selectOption(baseline.id);
  await dialog.getByLabel("Candidate run").selectOption(candidate.id);
  await dialog.getByLabel("Quality gate policy").selectOption(gate.id);
  const comparisonResponse = page.waitForResponse((response) => response.url().endsWith(`/api/v1/projects/${projectId}/comparisons`) && response.request().method() === "POST");
  await dialog.getByRole("button", { name: "Create comparison" }).click();
  const comparisonResult = await comparisonResponse;
  if (comparisonResult.status() !== 201) throw new Error(`UI comparison creation returned ${comparisonResult.status()}.`);
  const comparison = await comparisonResult.json();
  if (!comparison.metrics?.length) throw new Error("The UI-created comparison returned no metrics.");
  const metricNames = comparison.metrics.map(({ name }) => name);
  const primaryMetric = metricNames[0];
  await page.waitForURL(new RegExp(`/projects/${projectId}/comparisons/${comparison.id}$`));
  await page.getByRole("heading", { name: "Baseline vs candidate" }).waitFor();
  await page.getByRole("heading", { name: "Paired observations" }).waitFor();
  await page.getByRole("img", { name: new RegExp(`Paired ${primaryMetric} observations for 10 visible matched items on page 1 of 3; aggregate sample count 24`) }).waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Baseline vs candidate" }).waitFor();
  await page.getByRole("img", { name: new RegExp(`Paired ${primaryMetric} observations for 10 visible matched items on page 1 of 3; aggregate sample count 24`) }).waitFor();
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-comparison-desktop-1440x900.png"), fullPage: true });
  await page.goto(`${baseUrl}/projects/${projectId}/gates/${gate.id}`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: gateName }).waitFor();
  await page.getByText(gateName, { exact: true }).waitFor();
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-gate-desktop-1440x900.png"), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-gate-mobile-375x812.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/projects/${projectId}/alerts`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Alerts" }).waitFor();
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-alerts-desktop-1440x900.png"), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-alerts-mobile-375x812.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/projects/${projectId}/trends`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /trend/i }).waitFor();
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-trends-desktop-1440x900.png"), fullPage: true });
  await page.goto(`${baseUrl}/projects/${projectId}/comparisons/${comparison.id}`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Paired observations" }).waitFor();
  const metricSelect = page.locator("main select").first();
  const metricOptions = await metricSelect.locator("option").evaluateAll((options) => options.map((option) => option.value));
  const selectedMetric = metricOptions.includes("latency_ms") ? "latency_ms" : primaryMetric;
  if (selectedMetric !== primaryMetric) await metricSelect.selectOption(selectedMetric);
  await page.getByRole("img", { name: new RegExp(`Paired ${selectedMetric} observations for 10 visible matched items on page 1 of 3; aggregate sample count 24`) }).waitFor();
  const metricCaptureName = selectedMetric === "latency_ms" ? "latency" : selectedMetric.replace(/[^a-z0-9_-]/gi, "-");
  await page.screenshot({ path: resolve(evidenceDirectory, `integrated-real-workflow-${metricCaptureName}-desktop-1440x900.png`), fullPage: true });
  if (selectedMetric === "latency_ms") {
    const latencyDeltas = await page.locator("section[aria-labelledby='item-evidence-heading'] tbody tr td:nth-child(4)").evaluateAll((cells) => cells.map((cell) => ({ text: cell.textContent?.trim() ?? "", className: cell.className })));
    if (!latencyDeltas.some(({ text, className }) => text.startsWith("-") && className.includes("text-ok"))) throw new Error("Lower-is-better negative latency deltas were not shown as improvements.");
    if (!latencyDeltas.some(({ text, className }) => text.startsWith("+") && className.includes("text-regression"))) throw new Error("Lower-is-better positive latency deltas were not shown as regressions.");
  }
  await page.getByRole("navigation", { name: "Item evidence pages" }).getByRole("button", { name: "Next" }).click();
  await page.getByText("Page 2 of 3", { exact: true }).waitFor();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  const mobileDimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  if (mobileDimensions.document > mobileDimensions.viewport) {
    const offenders = await page.locator("body *").evaluateAll((nodes) => nodes.flatMap((node) => {
      const element = node;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.right > innerWidth + 1
        ? [`${element.tagName}.${String(element.className).slice(0, 64)} left=${Math.round(rect.left)} right=${Math.round(rect.right)} width=${Math.round(rect.width)}`]
        : [];
    }).slice(0, 12));
    throw new Error(`Mobile comparison overflows by ${mobileDimensions.document - mobileDimensions.viewport} CSS pixels: ${offenders.join("; ")}`);
  }
  await page.screenshot({ path: resolve(evidenceDirectory, "integrated-real-workflow-comparison-mobile-375x812.png"), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/projects/${projectId}/models`, { waitUntil: "networkidle" });
  await page.getByText("Page 1 of 2", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next model page" }).click();
  await page.getByText("Page 2 of 2", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Previous model page" }).click();
  await page.getByText("Page 1 of 2", { exact: true }).waitFor();
  const captureRoutes = [
    ["projects", `/projects/${projectId}`],
    ["datasets", `/projects/${projectId}/datasets`],
    ["dataset-detail", `/projects/${projectId}/datasets/${createdDataset.id}`],
    ["prompts", `/projects/${projectId}/prompts`],
    ["models", `/projects/${projectId}/models`],
    ["runs", `/projects/${projectId}/runs`],
    ["run-detail", `/projects/${projectId}/runs/${candidate.id}`],
    ["comparisons", `/projects/${projectId}/comparisons`],
    ["comparison-detail", `/projects/${projectId}/comparisons/${comparison.id}`],
    ["gates", `/projects/${projectId}/gates`],
    ["gate-detail", `/projects/${projectId}/gates/${gate.id}`],
    ["alerts", `/projects/${projectId}/alerts`],
    ["trends", `/projects/${projectId}/trends`],
    ["settings", `/projects/${projectId}/settings`],
  ];
  for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [375, 812]]) {
    await page.setViewportSize({ width, height });
    for (const [routeName, routePath] of captureRoutes) {
      await page.evaluate((nextPath) => {
        window.history.pushState({}, "", nextPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
      }, routePath);
      await page.waitForURL(`${baseUrl}${routePath}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(180);
      if (new URL(page.url()).pathname !== routePath) throw new Error(`${routeName} redirected away from its authenticated route at ${width}px.`);
      if (await page.getByRole("heading", { name: "Sign in to LLMQ" }).count()) throw new Error(`${routeName} rendered the sign-in screen at ${width}px.`);
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      if (dimensions.document > dimensions.viewport && width <= 768) throw new Error(`${routeName} overflows at ${width}px by ${dimensions.document - dimensions.viewport}px.`);
      await page.screenshot({ path: resolve(evidenceDirectory, `route-${routeName}-${width}x${height}.png`), fullPage: true });
    }
  }
  console.log(JSON.stringify({
    projectId,
    datasetVersionId: version.id,
    pairedItems: items.length,
    baseline: { id: baseline.id, status: baseline.status, completedItems: baseline.completedItems },
    candidate: { id: candidate.id, status: candidate.status, completedItems: candidate.completedItems },
    comparisonId: comparison.id,
    gateId: gate.id,
    gateName,
    metrics: comparison.metrics.map(({ name, sampleCount, decision }) => ({ name, sampleCount, decision })),
    selectedMetric,
    synthetic: true,
  }));
} finally {
  await browser.close();
}
