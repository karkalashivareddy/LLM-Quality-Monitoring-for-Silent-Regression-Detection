# Implementation Status — 2026-12-11

Status terms distinguish executed verification from source-level implementation. Passing tests do not imply every route, browser interaction or production concern is verified.

| Area | Status | Evidence / limitation |
|---|---|---|
| Backend compile/package | Verified PASS | Java 21 Maven compile and package phases completed. |
| Backend test suite | Verified PASS | 219 tests, 0 failures/errors/skips. |
| Maven verify / JaCoCo | Verified PASS | 86.59% line coverage (2,879/3,325), minimum 80%. |
| Paired regression/statistical packages | Verified PASS | Holm, paired bootstrap, McNemar, power, Wilson and detector tests pass. |
| Auth and project boundaries | Verified for tested routes | Auth/BOLA/project suites pass; viewer dataset-version write is denied. Complete all-route matrix remains open. |
| Provider credential handling | Implemented; partially verified | Write-only `apiKey`, encryption/decryption and no provider error-body echo. Legacy records and live provider calls not verified. |
| Evaluation/snapshot/comparison/gate/alert/trend | Verified in mock-backed integration path | `EvaluationWorkflowIntegrationTest` passed; does not cover browser UI or live providers. |
| Frontend tests | Verified PASS | 8 tests in 2 files, including navigation and file-upload behavior. |
| Frontend lint | Verified PASS with warnings | 5 warnings remain. |
| Frontend typecheck/build | Verified PASS | TypeScript check and Vite build pass; initial JS chunk 384.73 kB, largest chart chunk 399.19 kB. |
| npm dependency audit | Verified PASS | 0 vulnerabilities reported. |
| Compose | Verified PASS | Mongo replica set, backend health, frontend health and `/quality-gates` SPA fallback verified; frontend runs as unprivileged `nginx`. |
| Frontend image scan | Verified findings | Docker Scout: 0 critical, 2 high; non-root passes; overall policy failed 4/7. |
| Backend image scan | BLOCKED | Docker Scout stalled during image indexing; scan result unavailable. |
| Reference UI/browser/accessibility | NOT TESTED | Purple/lavender direction applied to Quality Gates, but browser host unavailable; no screenshots/responsive/WCAG evidence. |
| API/documentation consistency | Partial | API contract, architecture, implementation plan, test strategy, README and security review reconciled; every endpoint was not exercised. |
| Release readiness | BLOCKED | Image vulnerability findings, browser/accessibility review, backend image scan and production key operations remain. |

## Implemented or corrected in the current worktree

- Route-aware page titles, workspace links and lazy route chunks; frontend bundle reduced from 1,134.06 kB to 384.73 kB initial JS.
- Accessible file upload feedback and keyboard activation, same-file reselection and disabled-drop handling, with component tests.
- Removed simulated model “Test Connection” success; actual model test action remains tied to provider calls.
- Provider credentials use write-only API input, are encrypted for persistence and decrypted only for provider use. Missing configuration fails closed; error response bodies are not echoed.
- SSRF guard rejects selected private/reserved IPv4/IPv6 ranges and unsafe URL forms; redirects disabled and timeout configured.
- Dataset version creation is limited to ADMIN/EDITOR and covered by a VIEWER denial integration test.
- Dataset version identity uses canonical SHA-256 and integrity checks; empty datasets are rejected.
- Paired comparison requires compatible completed same-project runs and matching per-case scores, then applies direction-aware inference and Holm adjustment.
- Run snapshots are created with execution and available through a project-authorized endpoint; idempotency and integrity are checked.
- Completed runs feed trend persistence; comparisons evaluate configured gates and create aggregate alerts.
- MongoDB migration V3 creates unique indexes for snapshots, trends and alerts.
- Compose ports/cookie security are environment-configurable; `.env.example` contains placeholders; frontend image uses Node 22 build stage and unprivileged Nginx runtime with a working healthcheck.
- GitHub frontend CI is aligned to Node 22.

## Remaining engineering work

Resolve frontend image high-severity findings and complete backend image scanning; add browser-driven route/accessibility verification; strengthen DNS rebinding/proxy SSRF and lifecycle race tests; implement legacy-key migration and master-key rotation; complete route-by-route auth and API contract validation; clear remaining lint warnings; validate production secret storage, deployment and monitoring.
