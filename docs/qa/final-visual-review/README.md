# Final visual review inventory

Capture date: 2026-12-26. Branch: codex/radar-atlas-implementation. Captures are actual Playwright renders using deterministic synthetic API fixtures; they are not approved replacement references.

## Capture environment

- Host: Windows 11 desktop environment.
- Playwright Test: 1.65.2.
- Engines: Chromium, Firefox and WebKit (Playwright Chromium build 1255, Firefox 1572, WebKit 2388).
- Reference-size captures: 1672×941 CSS pixels for landing, login, dashboard and comparison; screenshot scale is CSS pixels, not device pixels.
- Standard full-page captures: 1440×900 desktop and 375×812 mobile. Landing also captured at 1366×900, 1920×1080, 320×720, 360×800, 390×844, 768×1024 and 1024×768.
- Responsive assertions: landing 320, 360, 375, 390, 768, 1024, 1366, 1440 and 1920 CSS px; authenticated route checks include 320, 375, 390, 768, 1024, 1366, 1440 and 1920 CSS px.
- Motion: normal browser preference plus a reduced-motion assertion in E2E.
- These screenshots are browser viewport captures. They do not prove native browser zoom at 200%.

## Screenshot files

This directory currently contains 99 PNG artifacts and 126 total files, including prior review pairs, current reference-size renders, mobile renders, state captures and integrated-container captures. Public pages include landing desktop/mobile/tablet/wide and login desktop/mobile/401 state. Authenticated pages include dashboard, comparison, gates, workspace list/detail pairs for projects, runs, datasets, prompts, models, comparisons, gates and alerts, trends and settings, plus About. Filenames identify page, state and viewport.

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

## Current visual correction � 2026-12-26

- Dashboard root cause: the radar card's wide SVG and explanatory header expanded the analysis row by about 90 CSS pixels at the reference viewport. The activity panels therefore started around y=743 instead of around y=644. A dashboard-only compact SVG composition, shorter header, and moving the existing `n`/paired-evidence link into the page action row brought the activity panels into the first 941-pixel viewport. The link remains connected to the same comparison report; all values remain API-derived. Current render: `dashboard-final-reference-1672x941.png` and `dashboard-final-mobile-375x812.png`.
- Comparison root cause: 240-pixel scatter plots, repeated vertical gaps and table row padding pushed item evidence below the first viewport. A reviewed density adjustment reduced chart height to 224 pixels, tightened headers/gaps and metric-table rows, while retaining labels, axes, methods, pagination and item evidence. Current render: `comparison-final-reference-1672x941.png` and `comparison-final-mobile-375x812.png`. The image now shows the paired-item heading and first actual row at 1672�941.
- Dashboard and comparison Playwright snapshot differences were inspected against prior baselines before updating. The dashboard update reflects its shorter row and moved evidence link. The comparison update reflects the compressed but still labeled chart/evidence hierarchy. Original Radar Atlas references under `docs/radar-atlas/screens/` were not changed.
- The approved comparison reference contains four metrics and 1,379 pairs. Current supported synthetic review data contains two metrics and 24 paired items, with 10 returned per page. The UI reports those actual counts; it does not invent reference-like records. This remains a visible information-density difference and requires owner/design acceptance.
- Landing and login were compared at the same 1672�941 CSS viewport. Their masthead, hero, instrument proportions, workflow and feature rhythm are close; landing retains an additional sample-inspection action and owner/product footer content absent from the supplied reference. No raster reference was used as page content.
- Integrated motion capture: `radar-atlas-motion-navigation-final-2026-12-26.webm` with `motion-navigation-final-2026-12-26.json`. At 1280�800 CSS pixels on Windows 11/Chromium it shows landing, radar replay, sample dialog open/Escape close, synthetic login, project selection, populated dashboard, comparison, latency metric selection and mobile drawer Escape close. Recorded login status 200, 18 API responses and zero page errors.

G4 remains **FAIL** until the owner/design reviewer accepts the remaining data-density and composition differences. These artifacts are review evidence, not approval.


## Direct integrated comparison and motion pass - 2026-12-26, from c65d884

The approved references in `docs/radar-atlas/screens/` were opened beside fresh screenshots captured from the running Compose application at the same 1672x941 CSS viewport. Browser: Chromium, Windows 11 host, device scale 1. Screenshot settings: CSS-pixel output, local synthetic account/data, no reference image used in the rendered page.

| Screen | Reference-to-live measurement | Decision |
|---|---|---|
| Landing | Masthead rule is at y about 68 in both. Hero/workflow divider is at y about 548 in the reference and y about 549 live. Main action is about 392x60 px in both; radar circle radius is about 173-175 px and centers differ by about 4 px. The current page retains the real secondary "Inspect sample" action and owner/product footer details. | Geometry/artwork close; content additions are intentional. No further safe correction identified. |
| Login | The new 1 px inset frame at 6 px now matches the reference frame. Main form/artwork divider, radar circle size and dish location are within roughly 10-12 px; live title begins about 6-9 px above the reference. | Frame defect fixed. Remaining small vertical alignment difference retained pending design acceptance. Before/after are `login-before-frame-1672x941.png` and `login-final-desktop-1672x941.png`. |
| Dashboard | Sidebar is 176 px live vs about 174 px in the reference. KPI strip, historical chart/radar row and three activity groups occupy the same first-viewport positions. The live screenshot has actual 24-item runs, two recorded runs and current gate status; activity/quality point counts differ from the denser reference art. | Composition close. Data counts and current INCONCLUSIVE status come from the API; they are not replaced with reference values. |
| Comparison | Header, five-part result strip, decision basis, paired scatter, uncertainty panel, metric evidence and item evidence keep the reference hierarchy. Current response has 2 metrics and 24 matched observations (10 on page 1); reference artwork shows 4 metrics and 1,379. | The API-backed difference is material but correct. No records or statistics were invented to imitate the reference. Human visual acceptance remains open. |

Direct integrated screenshots: `live-integrated-landing-reference-1672x941.png`, `login-final-desktop-1672x941.png`, `live-integrated-dashboard-reference-1672x941.png`, and `live-integrated-comparison-reference-1672x941.png`. The approved source references were not edited. A 375x812 mobile comparison screenshot is `motion-comparison-mobile-375x812.png`; the Quality Gates mobile capture was taken after the drawer-close transition completed.

The regenerated browser recording `radar-atlas-motion-navigation-final-2026-12-26.webm` is 5,188,964 bytes. Its JSON evidence records 49 API responses, successful login (200), zero JavaScript page errors and one expected pre-login `POST /api/v1/auth/refresh` 401 signed-out probe. Recorded actions include radar replay, sample dialog/Escape, real project switching, chart point hover with tooltip visible, Quality Gates navigation, metric switch from `exact_match` to `latency_ms`, and mobile drawer navigation. With `prefers-reduced-motion: reduce`, the replay animation duration computed to `1e-05s`.

## Current issue disposition

| Requirement | Finding | Action/evidence | Status |
|---|---|---|---|
| Login reference frame | Confirmed absent in the prior login capture. | Added a non-interactive, screen-reader-hidden 1 px frame; inspected same-size before/after and added a unit assertion. | Fixed |
| Comparison metric switch | Recorder had assumed a metric value instead of using the API's available options. | Recorder now reads API-backed select options and switched `exact_match` to `latency_ms`. | Verified |
| Mobile capture timing | Screenshot was captured during the 200 ms drawer close transition. | Recorder now waits for the dialog to close and the transition to settle before capture. | Fixed in evidence workflow |
| CI encryption fixture | A static test-job `CRYPTO_MASTER_KEY` remained in current workflow and matched a historical CI detection. | Removed the literal and generate a per-run value with `openssl rand -base64 32` through `GITHUB_ENV`. | Fixed; backend verify rerun recorded in release ledger |
| Visual acceptance | Remaining data-density difference reflects the actual 2-metric/24-pair report, not an implementation truncation. | Preserve API values and ask owner/design reviewer to accept or provide an approved representative fixture. | FAIL pending owner/design review |
