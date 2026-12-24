# Radar Atlas design specification

## Source of truth

View reference.png at native resolution. Its left half shows the landing page and its right half shows a separate authenticated dashboard. Do not implement the split-screen presentation as a single website. The image establishes art direction and hierarchy. It is generated artwork with imperfect small text and chart annotations. Use the data and behavior contracts below for factual content.

The separate kit preview demonstrates a responsive interpretation. It is a prototype and is not a replacement for the React application.

## Visual identity

| Token | Value | Use |
|---|---|---|
| paper | #F6F1E6 | Main background |
| surface | #FCF8EF | Raised panels and forms |
| ink | #17231E | Primary text and headings |
| forest | #173E2B | Primary action and navigation |
| deep forest | #102C20 | Sidebar |
| emerald | #286345 | Analytical series and healthy states |
| vermilion | #B42E20 | Regression and failed decisions |
| slate | #376B8A | Secondary comparison series |
| muted | #526158 | Secondary text |
| rule | #A9AD99 | Decorative rules only |

Verify actual foreground/background contrast. Never use color alone for status. Use text and icons with accessible names. Paper texture, if used, must be subtle, noninteractive and avoid text contrast loss.

Typography uses an editorial serif for display headings, a readable sans for controls and body, and a monospace for units, IDs and technical annotations. Start with Georgia, system sans and system monospace. Any added fonts require a license review, local fallback and a performance check. Avoid hard-coded SVG text that becomes illegible at mobile sizes.

## Layout

Desktop landing uses a thin ruled masthead, LLMQ wordmark and product descriptor, then navigation and a primary workspace action. Hero uses a two-column grid, approximately 46 percent copy and 54 percent artwork. Use a large serif headline and concise explanation. The figure combines a circular instrument grid, sparse marks, one labeled anomaly and an original engraved radar dish. Caption it Fig. 01 / Regression signal. The radar is conceptual and its angle must never imply measured data.

Below the hero, use numbered sections, fine rules and an ordered Dataset → Evaluate → Compare → Gate workflow. Follow with quality gates, alerts, historical trends and architecture. Include real links and footer navigation. Use whitespace and editorial columns, avoiding an endless grid of identical cards.

At 1024 px reduce gaps and heading size. At 768 px stack hero content and artwork, then workflow. At 375 px use a single column, a compact navigation menu with keyboard support and no page-level horizontal overflow. Keep table scrolling local and provide accessible labels. Test at 320, 375, 768, 1024 and 1440 px.

## Workspace

Separate authenticated layout with a 220–248 px forest sidebar, project selector and navigation for Overview, Runs, Comparisons, Datasets, Prompts, Models, Gates, Alerts, Trends and Settings. On mobile use an accessible drawer with focus trapping and Escape to close.

Overview has project title and scope, five metrics for baseline, candidate, delta, 95 percent CI and verdict, followed by a confidence interval plot, quality history, gate status and recent alerts and run activity. Show missing values as unavailable. Display project, run IDs, units, sample count, timestamps and metric direction where relevant. Do not infer quality from a decorative radar.

Comparison view includes paired case differences, metric-level raw and adjusted p-values, effect size, interval, threshold, sample count and a drill-down to item evidence. Explicitly distinguish PASS, REGRESSION, IMPROVEMENT and INCONCLUSIVE. Explain the decision rule. Keep chart axes and table values consistent.

Every route needs loading, empty, error, denied and successful states. Forms require validation, meaningful labels and confirmation for destructive actions. Never render untrusted output as HTML.

## Original artwork and data encoding

Build the radar as an SVG with concentric circles, radial rules and a limited scan wedge. Draw the dish using vector contours and crosshatching. Use a deterministic geometry generator for decorative marks. Keep the decorative figure labeled conceptual.

Use an interval plot with a numeric x scale in percentage points, zero reference, point estimate and endpoints. A sample of 86% versus 79% gives −7 pp. An illustrative interval is [−11, −3] pp. These are synthetic values. A 5 pp maximum-drop rule fails on the point estimate in the preview. Production decisions must use the approved statistical rule.

Use paired scatter plots with equality lines and one point per case. Use time series with chronological timestamps and explicit score units. Break lines across missing values. Do not invent a zero. Use a histogram with defined bin edges. Provide a data table or accessible textual summary for every chart.

## Motion

- Intro artwork may reveal its grid and marks once over 400 ms. Keep text immediately available.
- Radar sweep may rotate once over 800 ms on an explicit replay action. No continuous scan by default.
- Button and navigation transitions use 120–180 ms opacity or transform changes.
- Chart changes may interpolate over 200 ms when the same series remains comparable. Respect reduced motion and keep axes stable.
- Drawers and dialogs use 180 ms transitions, focus containment and Escape handling.
- Disable nonessential animation under prefers-reduced-motion. Avoid layout shifts, flashes and hidden information.

## Implementation review

Capture landing and dashboard at 1440 × 900 and 375 × 812, plus comparison and gate states. Inspect screenshots against the reference and record deviations. Verify focus, contrast, labels, zoom to 200 percent and keyboard-only workflows. Automated checks cannot establish complete WCAG conformance.

## Attribution

Use “Project owner · Karkala Shiva Reddy” in the footer and About view, with a repository link. The upstream license identifies the copyright holder. Preserve the legal notice and avoid invented biographical details.
