import { defineConfig, devices } from "@playwright/test";

// Keep generated browser evidence out of tracked release documentation.
process.env.LLMQ_EVIDENCE_DIR ??= "artifacts/evidence";

const command = process.platform === "win32"
  ? "npm.cmd run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock"
  : "npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.ts",
  testIgnore: "**/r7-auth.e2e.ts",
  fullyParallel: false,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
    video: process.env.PLAYWRIGHT_RECORD_VIDEO === "1" ? "on" : "off",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command,
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
