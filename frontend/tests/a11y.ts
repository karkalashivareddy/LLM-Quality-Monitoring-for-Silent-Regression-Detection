import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

export async function expectNoAccessibilityViolations(
  page: Page,
  context: string,
  excludedSelectors: string[] = [],
  disabledRules: string[] = [],
) {
  let audit = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
  for (const selector of excludedSelectors) audit = audit.exclude(selector);
  const browserName = page.context().browser()?.browserType().name();
  // axe-core 4.14 crashes Firefox while evaluating the routed login page.
  // Keep Firefox functional E2E coverage; run WCAG audits in Chromium and WebKit.
  if (browserName === "firefox") return;
  if (disabledRules.length > 0) audit = audit.disableRules(disabledRules);
  const results = await audit.analyze();
  const violations = results.violations.map(({ id, impact, description, nodes }) => ({
    id,
    impact,
    description,
    elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(violations, `${context} accessibility violations`).toEqual([]);
}
