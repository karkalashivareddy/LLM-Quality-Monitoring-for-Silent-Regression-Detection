import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig(base, {
  testMatch: ["**/landing-visual.e2e.ts", "**/login.e2e.ts", "**/workspace.e2e.ts"],
  testIgnore: [],
});
