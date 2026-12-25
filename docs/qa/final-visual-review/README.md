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
