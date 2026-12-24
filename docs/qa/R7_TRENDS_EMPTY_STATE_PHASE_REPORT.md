# R7 Phase 1 — Trends Empty-State Reliability

Date: 2026-12-24  
Phase result: **PASS for R7-001 only**

## Scope

Resolve the Trends empty-data defect without changing backend code or taking on the later metric-direction, detail-route, comparison, or project-selector findings. The overall R7 product gate remains **FAIL / PARTIAL**.

## Root cause and correction

The API mapping previously converted a missing trend value to `0`, making unavailable data look like a measured zero. The page also calculated chart bounds with `Math.min` and `Math.max` over an empty set, which yielded positive and negative infinity; formatting happened too late to replace those values. The page did not distinguish API errors from an empty result.

`frontend/src/lib/trend-data.ts` now maps only finite numeric observations to values and keeps absent or invalid values unavailable. It derives finite chart bounds only from valid observations, handles single-point and extreme finite values, and formats missing values safely. `frontend/src/pages/trend.tsx` now separates loading, retryable error, no-observation, and invalid-only states; identifies partial data; and keeps chart/table tooltips safe for missing observations. The API mapper uses the shared normalization. Backend source and API contracts were not changed.

## Verification evidence

- `frontend/src/lib/trend-data.test.ts`: empty arrays, single observation, all-null data, mixed valid/missing values, zero, invalid numeric forms, very large finite values, populated values, ordering, and invalid timestamps.
- `frontend/src/pages/trend.test.tsx`: loading, retryable API error, empty result, partial result with a genuine zero, and paginated partial data.
- `npm.cmd run test:run`: **PASS — 7 files, 36 tests**.
- `npm.cmd run build`: **PASS** (`tsc -b` and Vite production build).
- `npm.cmd run lint`: **exit 0 with five warnings**. They remain unsuppressed and are classified in `docs/qa/LANDING_PHASE_REPORT.md`: four existing Fast Refresh export-boundary warnings and one model-dialog set-state-in-effect warning; no new Trends warning was emitted.
- `AuthBrowserReviewTest`: **PASS — 1 test** against the real Spring test server and disposable Testcontainers MongoDB. Its authenticated empty-project Trends visit confirmed the explicit empty message and absence of “Infinity”; it captured desktop and mobile evidence. This does not verify the separate Trends detail-route contract.
- Captured screenshots: `docs/qa/review-evidence/r7-phase1-trends-empty-desktop.png` and `r7-phase1-trends-empty-mobile.png`. The desktop screenshot was opened and visually inspected; the page shows `0 observations` and a clear no-observations explanation, without non-finite values.
- `frontend/src/pages/trend.test.tsx` and `frontend/src/lib/trend-data.test.ts` contain the repeatable unit/component verification for data cases. No live trend record was fabricated.

## Gate status

| Gate | Result | Evidence |
|---|---|---|
| Empty chart bounds are finite | PASS | Pure helper tests and actual empty-route browser assertion |
| Missing data is not converted into zero | PASS | Normalization and partial-data tests; a real zero remains visible |
| Empty, partial, loading, and error states differ | PASS | Component tests and actual empty-route screenshot |
| Desktop/mobile empty state is usable | PASS | Authenticated screenshots at 1440×900 and 390×844 |
| Existing frontend tests and production build | PASS | 36 tests and production build |
| No backend source change | PASS | Phase diff contains frontend and documentation changes only |

## Remaining findings and limits

R7-002 through R7-013 remain open or unverified. In particular, R7-004's trend detail route/API mismatch was intentionally not changed in this phase. The broader R7 product gate remains failed/partial; this report is not product acceptance. No Firefox/WebKit, axe, Lighthouse, or full populated live-trend browser run is claimed.
