# Verification and project status

This is the current evidence register. Results apply to the stated local candidate or GitHub commit, not automatically to later changes. The public Vercel site is a frontend showcase with illustrative data; authenticated evaluation requires the local backend and MongoDB.

| Check | Result and scope |
| --- | --- |
| Java 21 backend | `backend/mvnw -B verify`: 299 tests, zero failures/errors/skips; existing JaCoCo gates passed after the 100-item page cap. Backend CI passed on `2339e23`. |
| Frontend | Zero-warning lint, 56 Vitest tests, TypeScript and production build passed locally. `npm audit` found zero vulnerabilities. Frontend CI passed on `501b7c4`. |
| Functional browsers | 29 fixture-backed Chromium functional tests passed with one worker. Three focused public axe tests passed in Chromium and six passed across Firefox/WebKit. Fixtures do not prove backend integration. |
| Reviewed Windows visuals | Ten changed Chromium Windows baselines were inspected; the four-test visual suite passed without snapshot updates on its final run. Linux baselines are absent. |
| Built public pages | Local showcase smoke on `/`, `/login`, a missing page and `/projects` observed zero API requests and page errors. Built public routes had zero serious/critical axe findings under reduced motion. |
| Authenticated accessibility | A real-backend 390px axe scan covered ten route collections. Project, dataset and prompt findings were corrected; all ten then had zero serious/critical findings. Manual screen-reader review remains open. |
| Real local workflow | Isolated MongoDB/API/frontend containers built and passed health checks. A real browser completed two 24-item mock-provider evaluations and a paired comparison. A separate 24-item degraded mock-provider evaluation produced **REGRESSION** for exact match and a persisted **REGRESSION_DETECTED** alert; the browser reopened the comparison after reload and visited the alert route. |
| Deployment | Docker Build passed on `501b7c4`. Vercel deployed the frontend showcase from `e2f010b`; live `/` returned CSP and frame headers, while `/api/v1/me` returned 404 with `private, no-store` when no backend was configured. |

## Open verification

- The full Firefox/WebKit authenticated workspace suites, Linux visual baselines in a matching Playwright image, manual assistive-technology review and controlled Lighthouse acceptance have not been completed on the final candidate.
- A local disposable VIEWER browser session has not been demonstrated in this verification pass. Existing backend integration tests cover selected authorization boundaries.
- The isolated Compose run needed an external network override because the host's default Docker address pools were exhausted. A clean-clone default-network run is not claimed.
- Production provider egress, key rotation, multi-instance operation, cloud backend infrastructure and operational recovery are outside the verified local scope.

Historical screenshots, scan reports, recordings and plans were archived locally outside Git tracking during repository cleanup. Approved visual baselines remain under `frontend/tests/`. Eight curated product and reference images remain in `docs/screenshots/`.
