# Release Readiness — 2026-12-11

## Decision: BLOCKED

The backend coverage gate now passes and the mock-backed workflow and isolated Compose deployment are verified. The repository is still not ready for production: the frontend image scan reports two high-severity vulnerabilities, the backend image scan did not complete, and browser/accessibility review plus production key migration/rotation remain unverified.

## Gate summary

| Gate | Status | Evidence |
|---|---|---|
| Preserve existing work | PASS | Existing modifications/untracked files retained; no reset, clean, stash, commit or push. |
| Backend compile/package | PASS | `mvn -B verify` completed compile and package phases. |
| Backend tests | PASS | 219 tests, 0 failures/errors/skips. |
| JaCoCo | PASS | 86.59% line coverage (2,879/3,325), configured minimum 80%. |
| Frontend tests | PASS | `npm.cmd run test:run`: 2 files, 8 tests. |
| Frontend lint | PASS WITH WARNINGS | Exit 0; 5 warnings. |
| Frontend typecheck/build | PASS | `npx.cmd tsc --noEmit` and `npm.cmd run build`; initial JS 384.73 kB, largest chart chunk 399.19 kB. |
| npm dependency audit | PASS | `npm.cmd audit --audit-level=moderate`: 0 vulnerabilities. |
| Compose deployment | PASS | Mongo, backend and frontend healthy; replica set initialized; frontend SPA route and backend health returned 200/UP; frontend ran non-root. |
| Auth/resource isolation | PASS FOR TESTED BOUNDARIES | Auth/BOLA suites and viewer dataset-write denial passed. Full matrix across every changed endpoint remains untested. |
| Evaluation-to-trend integration | PASS WITH MOCK PROVIDER | Persisted run, snapshot, comparison, gate, alert and trend path passed. No browser workflow. |
| Frontend image scan | FAIL POLICY | Docker Scout found 0 critical, 2 high; non-root policy passes, but vulnerabilities/licenses/attestations leave 4/7 policies met. |
| Backend image scan | BLOCKED | Docker Scout stalled during indexing; no clean result claimed. |
| UI visual/accessibility review | NOT TESTED | Computer-use browser host unavailable; no screenshot/mobile/WCAG evidence. |
| Production secrets/key operations | NOT TESTED | No production secrets/database; legacy key migration and rotation are not implemented. |

## Required before production release

1. Resolve or formally risk-accept the two high-severity frontend image findings and complete a backend image scan.
2. Complete browser checks at desktop/tablet/mobile sizes, keyboard and reduced-motion review, WCAG AA evaluation, and capture genuine screenshots.
3. Implement and rehearse legacy provider credential migration, master-key rotation, backup and recovery procedures.
4. Verify SSRF behavior against DNS rebinding and the production DNS/proxy topology.
5. Complete authorization and failure/cancellation race coverage across every changed endpoint.
6. Review the five remaining frontend lint warnings.
7. Run production secret-store, deployment and operational monitoring validation.

No commit or push was made. Final status is **BLOCKED**, not release-ready.

## 2026-12-25 verification update

Worktree verification after the earlier review has advanced the implementation and browser evidence. The release decision remains **BLOCKED** because production security operations and complete manual accessibility evidence are still absent.

| Gate | Current status | Current evidence |
|---|---|---|
| Backend full gate | PASS | Temurin 21.0.13.1; `backend\\mvnw.cmd -B verify`; Docker Desktop 29.10.1 and MongoDB 7 Testcontainers; 255 tests, 0 failures/errors/skips; JaCoCo checks met. |
| Frontend unit/build | PASS | `npm run test:run`: 8 files / 37 tests; `npm run build`: PASS. |
| Frontend lint | PASS WITH WARNINGS | `npm run lint`: exit 0, five warnings (four Fast Refresh export boundaries and one state update in effect). |
| Dependency audit | PASS | `npm audit --audit-level=moderate`: 0 vulnerabilities. |
| Current source secret scan | PASS | Gitleaks v8.24.2 directory scan: no leaks. The history scan reports three static values limited to backend test/CI and local-development master-key configuration; the current local profile now reads the key from `CRYPTO_MASTER_KEY`. No provider credential was found. |
| Browser and responsive | PASS FOR TESTED FLOWS | Clean `npm run test:e2e -- --workers=1 --timeout=180000`: **21/21 tests** across Chromium, Firefox and WebKit. Authenticated route workflow checks widths 320, 375, 768, 1024 and 1440px. Actual screenshots are under `docs/qa/review-evidence/`. |
| Automated WCAG | PASS IN CHROMIUM AND WEBKIT; FIREFOX AXE BLOCKED | axe-core WCAG 2.0/2.1/2.2 A/AA scans cover landing/login, 18 authenticated desktop routes and Settings About mobile in Chromium and WebKit. axe evaluation crashes Firefox on the routed login page; Firefox functional E2E remains green. |
| Screenshot inspection | PASS FOR CAPTURED SCREENS | Native-size landing, login, dashboard, comparison, gate, route and Settings About evidence reviewed. Settings mobile tabs were corrected after an overlap was found. |
| Full manual WCAG AA and 200% zoom | NOT TESTED | Automated axe checks and Playwright keyboard/form actions do not replace a full manual contrast, keyboard/focus-return, chart alternative and 200% browser zoom review. |
| Container image policy | BLOCKED | Frontend image Scout scan has 0 vulnerabilities at all severities. Backend image digest `b171b6b88aed` has 7 critical and 4 high findings across 7 packages (Spring Framework 6.2.19, Spring Boot 3.5.16, JJWT 0.12.6); 192 packages scanned. Netty findings cleared at 4.1.142.Final. See PROGRESS and the tooling/license review for scope and mitigation notes. |
| Production security operations | NOT TESTED | Provider-key migration/rotation, production DNS rebinding and connection-time egress enforcement, distributed rate limits, secret-store and deployment validation require production-like infrastructure. |

No production credentials were accessed and nothing was pushed or deployed. Continue from the latest local worktree commit and resolve remaining release evidence before changing the blocked decision.

## 2026-12-25 — Current release gate status (supersedes earlier table)

| Gate | Current status | Evidence |
|---|---|---|
| Backend compile, tests and coverage | PASS | Temurin 21.0.13.1; `backend\\mvnw.cmd -B verify`; 264 tests, 0 failures/errors/skips; all JaCoCo checks met. Disposable MongoDB 7 Testcontainers only. |
| Frontend unit, typecheck, build, lint, audit | PASS | 37/37 unit tests; `npm run build`; `npm run lint` exit 0 with no warnings; `npm audit --audit-level=low` 0 vulnerabilities. |
| Playwright | PASS | Final UI run: 21/21 across Chromium, Firefox and WebKit after the responsive gate fix. Focused workspace recapture also passed 3/3; dashboard screenshot waits for the sidebar transition and the 375px gate view displays all metric fields. |
| Responsive / route evidence | PASS FOR TESTED VIEWPORTS | Authenticated route patterns and workflows at 320, 375, 768, 1024 and 1440 CSS pixels; refreshed genuine screenshots in `docs/qa/review-evidence/`. |
| Automated accessibility and reviewed contrast | PASS WITH LIMITS | axe WCAG 2.0/2.1/2.2 A/AA passes Chromium and WebKit. Reviewed token contrast pairs range 5.43:1 to 17.65:1. Firefox axe crashes during routed login evaluation. |
| Keyboard focus return | PASS IN BROWSER WORKFLOW | Mobile workspace navigation closes on Escape and returns focus to its trigger in Playwright. A complete screen-reader audit was not performed. |
| Real 200% browser zoom | BLOCKED / UNVERIFIED | Playwright shortcut left zoom unchanged; installed Chrome CDP does not expose `Browser.setZoomSettings`. Emulation was not substituted. |
| Frontend image Scout | PASS | Digest `sha256:b9520e4f5da5afc7b6e291b71c3aa0ecf3cca075b40f439c3225090c4318226d`; zero findings. |
| Backend image Scout | FAIL RELEASE POLICY | Digest `sha256:0b76a0ba8b9f8e14fc976e3dc2119a5c1374bcefa3394370b958cb8be7ea9a49`; 7 critical, 4 high across 7 packages. See the current advisory disposition in `docs/radar-atlas/TOOLING-AND-LICENSE-REVIEW.md` and full scan in `docs/qa/docker-scout-backend-20261225.md`. |
| DNS rebinding / provider SSRF | PASS IN ISOLATED CODE TESTS; DEPLOYMENT UNVERIFIED | Resolver validates every DNS result and connects to the validated resolved address; redirects disabled. Production DNS and proxy topology not available. |
| Distributed rate limit | PASS IN TEST INFRASTRUCTURE | Atomic Mongo-backed counters and TTL migration tested with disposable MongoDB. No local permissive fallback. Production edge client-address behavior remains to verify. |
| Key migration / secret store | PASS IN SYNTHETIC TESTS; PRODUCTION OPERATIONS UNVERIFIED | Legacy decryption, versioned key rotation, config-tree mounts and startup validation tested with synthetic values. No production credentials/database accessed. |

**Decision: BLOCKED.** Do not represent the backend image, native 200% zoom, or production-only operational checks as release-ready. No production secret was accessed; no push or deploy occurred.

The focused dashboard/gate recapture and full Playwright rerun both passed after the mobile table fix. The current mobile gate screenshot shows Name, Type, Higher is Better and Tolerance without clipping. Release decision remains BLOCKED by the fresh backend Scout findings, unavailable real-browser 200% zoom evidence, and production-only DNS/proxy and secret/key operations.
