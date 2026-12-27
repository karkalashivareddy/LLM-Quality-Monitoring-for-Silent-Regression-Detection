import { defineConfig, devices } from "@playwright/test";

const frontendPort = process.env.R7_FRONTEND_PORT ?? "4174";
const command = process.platform === "win32"
  ? `npm.cmd run dev -- --host 127.0.0.1 --port ${frontendPort} --strictPort --bypass-lock`
  : `npm run dev -- --host 127.0.0.1 --port ${frontendPort} --strictPort --bypass-lock`;

export default defineConfig({
  testDir: "./tests",
  testMatch: "r7-auth.e2e.ts",
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${frontendPort}`,
    trace: "off",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command,
    url: `http://127.0.0.1:${frontendPort}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
