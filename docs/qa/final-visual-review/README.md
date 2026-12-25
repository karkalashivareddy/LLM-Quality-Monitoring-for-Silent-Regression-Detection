# Final visual review inventory

Capture date: 2026-12-25. Branch: codex/radar-atlas-implementation. Captures are actual Playwright renders using deterministic synthetic API fixtures; they are not approved replacement references.

## Capture environment

- Host: Windows 11 desktop environment.
- Playwright Test: 1.65.2.
- Engines: Chromium, Firefox and WebKit (Playwright Chromium build 1255, Firefox 1572, WebKit 2388).
- Standard full-page captures: 1440×900 desktop and 375×812 mobile. Landing also captured at 1366×900, 1920×1080, 320×720, 360×800, 390×844, 768×1024 and 1024×768.
- Responsive assertions: landing 320, 360, 375, 390, 768, 1024, 1366, 1440 and 1920 CSS px; authenticated route checks include 320, 375, 390, 768, 1024, 1366, 1440 and 1920 CSS px.
- Motion: normal browser preference plus a reduced-motion assertion in E2E.
- These screenshots are browser viewport captures. They do not prove native browser zoom at 200%.

## Screenshot files

This directory contains 62 PNGs. Public pages: landing desktop/mobile/tablet/wide, login desktop/mobile/401 state. Authenticated pages: dashboard, comparison, gates, workspace list/detail pairs for projects, runs, datasets, prompts, models, comparisons, gates and alerts, trends and settings, plus About. Integrated-container landing/login/dashboard captures are also present. Filenames identify page, state and viewport.

- landing-final-* and landing-observatory-*
- login-final-*
- dashboard-final-*, comparison-final-*, gate-final-*
- workspace-*-desktop-1440x900.png and workspace-*-mobile-375x812.png
- settings-about-*
- container-*

## Review result

The warm paper/forest palette, editorial serif heading, masthead, dish engraving and radar signal make the landing direction recognizable. Its overall vertical proportions still exceed or differ from the approved landing reference. Dashboard has working real-valued summaries and paired interval evidence but its chart/activity grouping and whitespace differ materially from the reference. Comparison uses a correctly labeled paired scatter/equality line and confidence interval, but its one-returned-item versus 24-pair aggregate evidence and overall density/hierarchy do not match the reference composition. These are product-design differences, not invented-data corrections. G4 remains FAIL; captures are evidence of the current state, not an approved visual baseline.

Approved original references stay in docs/radar-atlas/screens/ and docs/radar-atlas/reference.png. Existing prior review artifacts stay in docs/qa/review-evidence/. Current captures are kept here.

## Follow-up implementation pass — 2026-12-25, from 1748cff

After shared component and layout corrections, a Chromium screenshot comparison suite was added. Expected Playwright snapshots live under `frontend/tests/landing.e2e.ts-snapshots/`, `login.e2e.ts-snapshots/`, and `workspace.e2e.ts-snapshots/`. They are checked into source as regression expectations, separate from the approved reference artwork and these actual screenshot captures. Snapshot updates were followed by direct image inspection. The latest full E2E run finished 36/36 across Chromium, Firefox and WebKit, including visible sidebar navigation, project-context failures/recovery, keyboard-operated mobile navigation, route screenshots and responsive checks.

Before/after review pairs are available as `docs/qa/review-evidence/landing-1440x900.png` versus `landing-final-desktop-1440x900.png`, and the prior `dashboard-final-desktop-1440x900.png` / `comparison-final-desktop-1440x900.png` captures versus the current files in this directory. The latest all-route pass refreshed the 62 PNG captures listed above.

The Quality Gates page previously contained literal violet borders, violet selection fill, rounded 2xl panels and shadow styling. These were replaced with shared rule, muted, forest and square geometry tokens. The current gate screenshot was inspected after this correction. Dashboard evidence is compact and data-backed; its radar is labeled conceptual. The deterministic comparison fixture now returns 24 stable paired observations for aggregate n=24, and the page labels the first 10 loaded rows “Showing 10 of 24.” The comparison panels align to their own content so the single-interval panel no longer stretches down beside the paired scatter. This resolves test-fixture and layout defects, not all reference differences. Landing artwork and editorial hierarchy are recognizable; the current page remains taller than the reference because of the real sign-in and deterministic-sample controls and disclosures. Visual acceptance remains FAIL pending human review.

## Final follow-up — 2026-12-25, from b5dec600

- Route scope was corrected so workspace route labels (for example `alerts`) cannot be interpreted as project IDs. Invalid/unauthorized IDs now show bounded access/error states before project-scoped child requests; requests time out after 15 seconds when the caller has not supplied a signal.
- At 240 px the sidebar fits the selector and labels; project switching and visible route links are exercised by browser tests. New empty, forbidden, expired-session and backend-unavailable tests assert no malformed scoped calls and offer recovery.
- Final E2E: 36/36 across Chromium, Firefox and WebKit. Final desktop/mobile captures remain 1440×900 and 375×812 synthetic-fixture browser viewports. Integrated final-container smoke screenshots are also in this folder. `radar-atlas-motion-review.webm` records the user-triggered 800 ms conceptual radar replay; reduced-motion behavior is separately asserted. No continuous scan runs by default.
- Full-reference review still finds material layout and information-density differences on landing, dashboard and comparison. Reference acceptance remains FAIL. Actual screenshots and synthetic fixture data are evidence, not replacement references.
- Native 200% browser zoom remains unverified; viewport screenshots do not count as native zoom evidence.
- The final integrated smoke was rerun against frontend digest `sha256:f7ae325cde77ca8f112c30c4baea747083cec252ca51ce4c19db82bacbd7cda6` and the backend digest listed in `docs/qa/RELEASE_READINESS.md`; synthetic login, project create, Alerts API 200, refresh 200 and logout passed with zero page errors.

The page captures use 1440×900 desktop and 375×812 mobile viewports (full-page screenshots); landing includes additional tablet and narrow/wide captures. This is viewport evidence only, not native 200% browser zoom.
