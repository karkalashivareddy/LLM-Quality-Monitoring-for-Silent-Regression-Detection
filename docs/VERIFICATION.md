# Verification and project status

This is the current evidence register. Results apply to the stated local candidate or GitHub commit, not automatically to later changes. The public Vercel site is a frontend showcase with illustrative data; authenticated evaluation requires the local backend and MongoDB.

| Check | Result and scope |
| --- | --- |
| Java 21 backend | `backend/mvnw.cmd -B clean verify` with `JAVA_HOME` set to Temurin 21: 299 tests, zero failures/errors/skips; existing JaCoCo gates passed on this local candidate. Backend CI previously passed on `2339e23`. |
| Frontend | `npm run lint`, `npm test -- --run`, `npm run build`, and `npm audit --audit-level=low` passed locally: zero lint warnings, 56 tests, zero reported npm vulnerabilities. Frontend CI previously passed on `501b7c4`. |
| Functional browsers | Chromium/Firefox/WebKit fixture-backed functional matrix: **96 passed** with two workers after the Firefox navigation synchronization fix. A four-worker run had timed out on one Firefox observation click; that case passed alone and in the final two-worker matrix. Fixtures do not prove backend integration. |
| Reviewed Windows visuals | Ten changed Chromium Windows baselines were inspected; the four-test visual suite passed without snapshot updates on its final run. Linux baselines are absent. |
| Built public pages | Local showcase smoke on `/`, `/login`, a missing page and `/projects` observed zero API requests and page errors. Built public routes had zero serious/critical axe findings under reduced motion. |
| Authenticated accessibility | A real-backend 390px axe scan covered ten route collections. Project, dataset and prompt findings were corrected; all ten then had zero serious/critical findings. Manual screen-reader review remains open. |
| Real local workflow | Isolated MongoDB/API/frontend containers built and passed health checks. A real browser completed two 24-item mock-provider evaluations and a paired comparison. A separate 24-item degraded mock-provider evaluation produced **REGRESSION** for exact match and a persisted **REGRESSION_DETECTED** alert; the browser reopened the comparison after reload and visited the alert route. |
| Mobile Lighthouse | One uncontended Lighthouse 13.9.1 run against the local Compose frontend reported performance 65, accessibility 100, best practices 96 and SEO 91. LCP was 6.5 s; the engraved hero background was the LCP image. A later showcase preview with a 219 KB mobile hero image reported LCP 3.3 s, performance 60 and accessibility 100; high main-thread blocking time made the score worse. The 90+ performance target is not met. |
| Deployment | Docker Build passed on `501b7c4`. Vercel deployed the frontend showcase from `e2f010b`; live `/` returned CSP and frame headers, while `/api/v1/me` returned 404 with `private, no-store` when no backend was configured. |

## Open verification

- Linux visual baselines in a matching Playwright image, manual assistive-technology review and the 90+ mobile performance target remain open.
- A local disposable VIEWER browser session has not been demonstrated in this verification pass. Existing backend integration tests cover selected authorization boundaries.
- The isolated Compose run needed an external network override because the host's default Docker address pools were exhausted. A clean-clone default-network run is not claimed.
- Production provider egress, key rotation, multi-instance operation, cloud backend infrastructure and operational recovery are outside the verified local scope.

Historical screenshots, scan reports, recordings and plans were archived locally outside Git tracking during repository cleanup. Approved visual baselines remain under `frontend/tests/`. Eight curated product and reference images remain in `docs/screenshots/`.
