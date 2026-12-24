# Independent Frontend Review

**Review date:** 2026-12-24  
**Reviewed commit:** `24007e4785d10564c1a976d4a98ebc37c7f4c404`  
**Scope:** Read-only review of the available running frontend, route definitions, frontend source, and selected API contracts. No application implementation was changed.

## Executive result

**Status: FAIL / REVIEW INCOMPLETE FOR AUTHENTICATED ROUTES.** The public landing and login routes render, but the rendered background is pure yellow (`rgb(255, 255, 0)`) with weak text contrast. The landing page has no Regression Observatory artwork, the “Live Demo” is a scripted timer that asserts a regression without doing statistical work, and several visible links are dead anchors. The login page says any credentials work, while an attempted sign-in returned HTTP 401.

All protected routes redirect to `/login` in the available browser session. This prevented visual or interaction verification of authenticated pages, real charts, project-scoped authorization and application workflows. The supplied 55-second walkthrough was not present in the repository or otherwise available in this session, so this review cannot make a direct before/after comparison against it.

## Evidence captured

- [Landing, 1440 × 900](../qa/review-evidence/landing-1440x900.png)
- [Landing, 390 × 844](../qa/review-evidence/landing-390x844.png)
- [Login, 1440 × 900](../qa/review-evidence/login-1440x900.png)

Browser checks used Chromium against the running Vite app at `http://localhost:5173`. The screenshots are current-state evidence, not comparison screenshots. No browser source maps, backend data or credentials were fabricated.

## Severity-ranked issue register

| ID | Severity | Route / component | Finding and evidence | Reproduction |
|---|---|---|---|---|
| R1 | **Critical** | `/`, `/login`; `src/index.css` design tokens | The page canvas computes to pure yellow (`rgb(255, 255, 0)`), making large areas and important text difficult to read. Token declarations pass values such as `238 241 248` to `hsl()` (line 7 with values at lines 60–61); these are RGB-like values, not valid HSL saturation/lightness components. The captured landing and login screenshots show the defect. | Open `/` or `/login` in Chromium at 1440 × 900. Inspect `getComputedStyle(document.body).backgroundColor`. |
| R2 | **Critical** | `/`; `LandingPage` | “Watch Live Demo” and “Run Live Demo” only iterate through four hard-coded steps with 2-second timers (`landing.tsx` lines 22–36). The last state says “Gate Fails & Alert” and the page claims a regression was detected, without data, a statistical test or an API request. It is not labelled as deterministic sample data and can mislead visitors into believing live detection occurred. | Open `/`, click “Watch Live Demo”, wait about 8 seconds. Observe the scripted “Regression Detected” and “Gate Fails & Alert” states. |
| R3 | **High** | `/login`; `LoginPage` | The visible instruction “Demo mode: use any email/password” is false in the tested environment: submitting `review@example.com` returned HTTP 401 and displayed “Invalid credentials”. It gives users an invalid route into the product. | Open `/login`, enter any syntactically valid email and password, submit. Network response was `POST /api/v1/auth/login → 401`. |
| R4 | **High** | `/`; `LandingPage` | No signature Regression Observatory visualization or other hero artwork is rendered. The hero is a centered heading and copy with a large vacant region beneath it. The required baseline → candidate drift → statistical evidence → verdict story is absent. | Open `/` and inspect the complete landing screenshot. |
| R5 | **High** | `/`; `LandingPage` | The footer advertises Pricing, API Reference, Guides, Blog, Changelog, About, Careers, Security and Contact with `href="#"`. These anchors point nowhere and do not provide the real destinations required by the product rules. | Scroll to the footer and activate any of those links. |
| R6 | **High** | `/`; `LandingPage` | The page displays “95%+ Detection Accuracy”, “<100ms API Latency P99” and “0 False Positives” with no linked report or reproducible benchmark evidence. These are unsupported product claims; the small “On synthetic benchmarks” note does not substantiate a result. | Scroll to the stats section. No source, benchmark details, sample size or report is available from the UI. |
| R7 | **High** | Protected routes listed below; `ProtectedRoute` / `AuthProvider` | Authenticated application review is blocked: first-load `/me`/refresh had no valid session, protected routes redirected to `/login`, and no test account or authenticated browser session was provided. Consequently, no internal page state, real chart, interaction, permission boundary, or project-scoped query could be confirmed from the running UI. This is a verification blocker, not proof that every protected feature is broken. | Navigate to `/projects` or any listed protected path in a fresh browser session. It resolves to `/login`. |
| R8 | **Medium** | `/login`; `LoginPage` | The submit button is rendered outside the `<form>` (form closes at line 84; button is at lines 87–90). Its click handler submits, but the button is not associated with the form, so keyboard Enter-based implicit submission is unreliable and should be tested/fixed. | On `/login`, focus either input and press Enter; compare with clicking “Sign in”. |
| R9 | **Medium** | `/`; `LandingPage` | Capability copy claims automated webhook alerts, although the master directive explicitly says not to claim unsupported webhook functionality. Backend/API support was not verified as a real UI workflow in this review. | Inspect the Quality Gates feature card in the landing page. |
| R10 | **Medium** | `/projects/:projectId/trends`; `TrendPage` | Source inspection finds unsafe empty-state calculations: `Math.min(...[])` and `Math.max(...[])` render `Infinity`/`-Infinity` for zero trend points; the page also lacks a visible query error branch. This is source-verified but could not be exercised because authentication blocked the route. | With an authenticated project that has no trend points, open `/projects/{id}/trends`; confirm the Overview min/max cards and API failure UI. |
| R11 | **Medium** | `/projects/:projectId/comparisons`; `ComparisonsListPage` | Pagination state is intentionally unused (`_setPage`); the list query is fixed to page 1 and no pagination action is exposed. This is an incomplete interaction against paginated data. | With more than one page of comparisons, inspect list controls and attempt to reach later pages. |
| R12 | **Medium** | `/projects/:projectId` and child routes; `Layout` | The sidebar includes an “Overview” item and maps it to `/projects/{projectId}`; this route definition exists and is plausible. However, no project selector behavior is wired to the displayed project context card (it is a non-interactive `div` with a chevron), so changing project from the shell is unavailable. | In an authenticated project route, activate the project context card and attempt to select another project. |
| R13 | **Low** | All pages; `index.html` | Google Fonts are remote and failed with `ERR_NETWORK_ACCESS_DENIED` in this environment. Fallback fonts rendered; page layout still loaded. This is an environment-sensitive dependency and can cause typography changes when offline or blocked. | Load the app with external network blocked and inspect console/font request. |

## Route coverage

The router source defines these paths. `/` and `/login` were opened; representative protected paths (`/projects` and the project datasets, prompts, models, runs, comparisons, gates, alerts, trends and settings list paths) redirected to `/login` (HTTP navigation returned 200 after SPA redirect). Detail routes and the project overview route were inspected in source but could not be visually or functionally reviewed without a valid session.

- Public: `/`, `/login`, `*` (not-found route; not opened in this pass).
- Protected: `/projects`, `/projects/:projectId`, `/projects/:projectId/datasets`, `/projects/:projectId/datasets/:datasetId`, `/projects/:projectId/prompts`, `/projects/:projectId/prompts/:promptId`, `/projects/:projectId/models`, `/projects/:projectId/models/:modelId`, `/projects/:projectId/runs`, `/projects/:projectId/runs/:runId`, `/projects/:projectId/comparisons`, `/projects/:projectId/comparisons/:comparisonId`, `/projects/:projectId/gates`, `/projects/:projectId/gates/:gateId`, `/projects/:projectId/alerts`, `/projects/:projectId/alerts/:alertId`, `/projects/:projectId/trends`, `/projects/:projectId/trends/:trendId`, `/projects/:projectId/settings`.

The sidebar’s Overview entry resolves to `/projects/:projectId`; there is no separate `/overview` route. `getPageTitle()` labels that project route “Overview”.

## Browser interaction and responsive checks

- Landing and login opened at 1440 × 900; landing also opened at 390 × 844.
- Public page document width equalled viewport width at both sampled widths (no horizontal overflow observed).
- The demo modal opened and advanced to its final scripted stage. The test confirmed its content and false live-detection implication; a close-button locator was ambiguous because both “Close demo” and “Close Demo” matched, so that scripted check did not independently establish the close interaction.
- Sign-in submission was exercised and returned 401 as described above.
- One external font stylesheet request failed due the sandbox network restriction.
- No 1024/768/tablet, 360-mobile, zoom, Firefox/WebKit, reduced-motion, axe, Lighthouse, performance profile or authenticated workflow run was completed.

## Statistical and data-integrity review limits

The landing demo has no actual observations or statistical computation and therefore does not demonstrate McNemar, paired bootstrap, confidence intervals or Holm correction. Its declared detection/latency/false-positive numbers lack evidence. Protected comparison, trend, quality-gate and alert screens could not be checked against backend results. No conclusion is made here about correctness of the backend statistical engine.

## Handoff and next gate

This review is ready to hand off for correction. The repository session has no separately connected implementation agent, so the findings are recorded here for the responsible implementation owner. Per the requested review boundary, no frontend or backend correction was made. Re-review should begin after R1–R6 are corrected and a valid test account/session plus the original walkthrough are available; then repeat all protected-route journeys and the full viewport/accessibility/performance matrix.
