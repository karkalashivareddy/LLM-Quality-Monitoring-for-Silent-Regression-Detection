# Release Readiness — historical record

The dated sections below document earlier candidates and are not a release certificate for the current canonical `main`. Current hardening results and unresolved gates are recorded in [Radar Atlas progress](../radar-atlas/PROGRESS.md) and [known limitations](../KNOWN_LIMITATIONS.md). The latest local Compose build required an isolated network override because Docker's default address pools were exhausted; the first build also failed during an unrelated Maven `go-offline` download. After removing that prefetch step, both images built and the isolated MongoDB, backend and frontend passed health checks. A real browser flow created 24 paired cases, completed baseline and candidate runs and produced an INCONCLUSIVE comparison; this does not demonstrate alert generation.

## Current local candidate addendum — 2026-12-27

This is the current verification record for the isolated worktree on `codex/radar-atlas-implementation`, now at local checkpoint `eb871ad`. Earlier sections contain historical evidence; this addendum records fresh 2026-12-27 results and remaining release limits. No push or deployment was performed.

| Gate | Status | Current evidence and limits |
|---|---|---|
| G0 Repository/environment | PARTIAL | Isolated branch `codex/radar-atlas-implementation` at `eb871ad`; local MongoDB 7, Spring API and production frontend are healthy. Original checkout is untouched. 121 tracked paths modified and 132 untracked paths remain; untracked paths include 120 visual evidence files. The pre-existing mixed worktree still needs full provenance review. |
| G1 Backend correctness | PASS | Fresh `backend\\mvnw.cmd -B verify` under Temurin Java 21.0.13.1 on 2026-12-27: 282 tests, 0 failures/errors/skips; MongoDB 7 Testcontainers replica-set tests and actual browser-auth review passed; JaCoCo check met. Browser-auth test now selects a free local frontend port; full suite passed while preview remained on 4174. |
| G2 Frontend functionality | PASS | Fresh `npm run lint`; `npm test -- --run`: 46/46; TypeScript/Vite production build passed. No package added. |
| G3 Browser/navigation | PASS for tested cases | Focused authenticated workspace E2E rerun after inspecting and refreshing only comparison interval visual baselines: 3/3 passed across Chromium, Firefox and WebKit in 5.2 minutes. Persisted synthetic API project capture: 14 routes x 4 viewports, authenticated, zero browser errors or horizontal overflow. This is local synthetic-data integration evidence, not a production deployment. |
| G4 Visual fidelity | FAIL pending owner/design acceptance | Matching 1672×941 CSS-pixel landing, login, dashboard and comparison captures are in `final-visual-review/`. Dashboard activity now returns to the first viewport; comparison item evidence starts within the first viewport. Landing composition is close. The reference depicts 4 metrics and 1,379 items while the supported synthetic review scenario has 2 metrics and 24 verified pairs; production data is not fabricated. Remaining reference composition/data-density differences and subjective owner approval remain. |
| G5 Security | BLOCKED for complete secret assurance | Current candidate-tree Gitleaks v8.30.1 scan: no findings (26,161,937 bytes). Full history scan via a temporary read-only mirror covered 60 commits / 18,764,005 bytes and found 4 `generic-api-key` detections across 3 historical files: test `master-key`, CI `CRYPTO_MASTER_KEY`, and local-profile `master-key` values in commits `10de9e6`, `1fab4e1`, and `0ade865` (the test line also triggered a base64 decode finding). Raw values are omitted from `docs/qa/security-evidence/gitleaks-history-final-20261226.redacted.json`. They appear to be test/local master-key configuration, but their provenance and whether any were ever used outside disposable environments cannot be established from this workspace. Current tree has no matching findings. The project owner/operator must confirm provenance and rotate any potentially used key; removing them from history would require a separately authorized history rewrite, which was not performed. Final Docker Scout v1.28.0 scans: backend 238 packages/0 findings at `sha256:74574e4ed2349d96f01dff7ec2988b07741faade4b16245888f9139f5c546318`; frontend 22 packages/0 findings at `sha256:a77c3196b5bbf8ef3a00f8acb80dfe70b875707ad6bb3601e1ca51d4d0c61936`. Reports and SPDX SBOMs: `docs/qa/security-evidence/*release-candidate-20261226*`. |
| G6 Accessibility | BLOCKED for full manual acceptance | Automated axe-backed Playwright checks, tested keyboard flows, mobile drawer Escape/focus restoration, reduced-motion behavior and responsive reflow are covered. Native 200% browser zoom, human screen-reader review and complete rendered-state contrast/focus review remain operator checks in `MANUAL-RELEASE-CHECKLIST.md`. |
| G7 Containers and database persistence | PASS locally | Current Docker frontend at `127.0.0.1:4174` returns HTTP 200; Spring readiness at `127.0.0.1:8080/actuator/health` is UP; MongoDB 7 replica set runs at `127.0.0.1:27017`. Persisted synthetic local API workflow and authenticated 14-route capture were exercised. Production persistence is not verified. |
| G8 Operations | BLOCKED for production acceptance | Synthetic local Compose evidence only. Target ingress/proxy trust, vault/KMS, distributed production topology, real backup retention/restore and rollback need authorized staging/operator evidence. |
| G9 Documentation/delivery | PARTIAL | This ledger and `docs/PROGRESS.md` record current evidence; statistical correctness passed within the 282-test backend suite. Historical evidence and operator deployment details remain across existing docs; the full dirty worktree and evidence inventory still require final provenance review. |

**Overall local release verdict: BLOCKED.** G4 owner/design acceptance, G5 historical key provenance/rotation, G6 human/native accessibility evidence, and G8 production operations evidence remain open. This is not production approval.

### Current local entry points and commands

- Live integrated UI: `http://127.0.0.1:4174` (isolated local Docker preview).
- Backend readiness: `http://127.0.0.1:8080/actuator/health`.
- MongoDB 7 replica-set: `127.0.0.1:27017` (owned local Docker volume).
- Frontend dev server: from `frontend`, run `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 4173` when the production container is not in use.
- Backend verification: from `backend`, set `JAVA_HOME` to a Java 21 installation and run `.\mvnw.cmd -B verify`.

## Historical handoff record

## Authoritative final handoff — 2026-12-25, after navigation and container follow-up

This section supersedes earlier gate counts and digests in this file for the current local worktree. Branch: `codex/radar-atlas-implementation`; baseline commit `b5dec60020271ccf390f959f0b1a6edda84233a3`; final commit is recorded in the post-commit addendum below. No push or deployment was performed.

| Gate | Status | Evidence and limits |
|---|---|---|
| G1 Backend correctness | PASS | Java 21.0.13.1; `backend\\mvnw.cmd -B verify`; 272 tests, 0 failures/errors/skips; JaCoCo checks met. Disposable MongoDB replica-set integration tests. |
| G2 Frontend functionality | PASS | `npm run lint`; `npm test -- --run` (38/38); `npm run build` (TypeScript + Vite); `npm audit --audit-level=low` (0 findings). |
| G3 Navigation and project context | PASS for tested cases | `npm run test:e2e -- --workers=3`: 36 passed across Chromium, Firefox and WebKit. Added visible-link route tests with selected-project/API-success assertions, empty workspace, reserved route names, forbidden IDs, 401/503, mobile keyboard drawer, browser history and project switching. The post-build integrated browser smoke exercised the real Alerts API successfully. |
| G4 Visual fidelity | FAIL | Current reviewed captures are in `docs/qa/final-visual-review/`. Radar Atlas identity and original artwork are present, and dashboard/comparison now show correct populated paired evidence in deterministic E2E fixtures. Material composition/density/spacing differences remain against approved references; human design acceptance is still required. |
| G5 Security | PASS for final local artifacts | Docker Scout v1.28.0 full scans: backend 238 packages, frontend 22 packages, no vulnerable packages detected. Reports and SPDX SBOMs are in `docs/qa/security-evidence/`; backend image digest `sha256:ee873662301b5240d84f55877a50e3e1a152f780b14490b504a19508fdffa379`; final frontend image digest `sha256:f7ae325cde77ca8f112c30c4baea747083cec252ca51ce4c19db82bacbd7cda6`. Gitleaks v8.30.1 source and Git-history result are recorded in the post-commit addendum below. No findings suppressed. |
| G6 Accessibility | BLOCKED for full manual acceptance | Cross-browser keyboard/responsive tests, automated accessibility assertions and reduced-motion checks pass in Playwright. Native 200% zoom and complete human screen-reader, focus-return and rendered-state contrast review remain unverified in this headless session; use `docs/qa/MANUAL-RELEASE-CHECKLIST.md`. |
| G7 Containers and database persistence | PASS locally | Current Docker frontend at `127.0.0.1:4174` returns HTTP 200; Spring readiness at `127.0.0.1:8080/actuator/health` is UP; MongoDB 7 replica set runs at `127.0.0.1:27017`. Persisted synthetic local API workflow and authenticated 14-route capture were exercised. Production persistence is not verified. |
| G8 Operations | BLOCKED for production acceptance | Local synthetic bootstrap was disabled after use. Production vault/KMS, ingress/proxy, deployed DNS/egress, real backup retention/restore and rollback remain target-environment/operator checks. Local tests do not substitute for production evidence. |
| G9 Statistical integrity | PASS for covered checks | Backend known-answer tests and deterministic fixtures pass; frontend comparison fixture now returns 24 stable matched observations for aggregate n=24, with 10 loaded rows explicitly labeled “Showing 10 of 24.” This corrected an inconsistent test fixture; production API data remains authoritative. |
| G10 Documentation/reproducibility | PASS for local handoff | This ledger, issue register and visual inventory record current commands, artifacts and remaining limitations. Reproduction commands follow. |

**Overall release verdict: BLOCKED.** Local implementation, tested navigation, backend/frontend verification and isolated Compose integration are evidenced. Visual acceptance (G4), full manual/native-zoom accessibility (G6), and production operational acceptance (G8) remain mandatory open gates.

### Current reproduction commands

```powershell
Set-Location backend
.\mvnw.cmd -B verify # run with JAVA_HOME set to a Java 21 installation
Set-Location ..\frontend
npm ci
npm run lint
npm test -- --run
npm run build
npm audit --audit-level=low
npm run test:e2e -- --workers=3
```

Integrated local smoke used the committed Compose files plus an ignored, session-only override/env file under `%LOCALAPPDATA%\Temp\llmq-local-auth-20261225`; it used synthetic credentials and a disposable database. No production secrets were used.

---

## Historical handoff — 2026-12-25, before final navigation follow-up

This dated section is authoritative for the local state reviewed on 2026-12-25; earlier gate counts and image digests below are historical. Branch: `codex/radar-atlas-implementation`. Final local commit is recorded after this evidence update. No push or deployment was performed.

| Gate | Status | Evidence and limits |
|---|---|---|
| G1 Backend | PASS | `backend\\mvnw.cmd -B verify`, Java 21.0.13.1: 272 tests, 0 failures/errors/skips; JaCoCo checks pass; disposable MongoDB 7 replica-set Testcontainers. Resolved Boot 4.2.1, Framework 7.1.1, Security 7.2.1, Data MongoDB 5.2.1, sync driver 5.13.0, Jackson 3.1.9; no JJWT. |
| G2 Frontend | PASS | From `frontend`: `npm run lint`; `npm test -- --run` (37/37); `npm run build` (TypeScript and Vite); `npm audit --audit-level=low` (0 findings). |
| G3 Browser | PASS for tested workflows | `npm run test:e2e -- --workers=2 --reporter=line`: 21/21 Chromium, Firefox, WebKit. Landing widths 320, 360, 375, 390, 768, 1024, 1366, 1440, 1920; workspace workflows include 320, 375, 390, 768, 1024, 1366, 1440, 1920. Integrated container Chromium smoke: synthetic login, project create/open, logout; zero page errors. |
| G4 Visual | FAIL | Actual desktop/mobile captures are in `docs/qa/final-visual-review/`. Landing has the intended palette, editorial type, engraved dish and radar, but page height/proportions still differ. Dashboard and comparison remain materially different in grouping, chart density and hierarchy from the approved generated references. Comparison fixture returns one item while aggregate n=24 and is truthfully labeled incomplete. No pixel-perfect claim. |
| G5 Security | PASS for local code and scanned artifacts | Gitleaks v8.30.1 source-tree scan: no leaks; full Git-history scan is recorded after final commit below. Backend authorization, token, SSRF, rate-limit and key tests are within G1. Docker Scout 1.28.0 final backend image: 238 packages, zero findings, digest `sha256:d2dc2dad4fa3c120461d69df5d690897ed050dac64664572745e9ae5036e0997`; frontend: 22 packages, zero findings, digest `sha256:66db058c1115361a3fc6155229c2e8086ed3f6eb80db30846919f4d3229b359a`. SPDX SBOMs and reports are `docs/qa/llmq-{backend,frontend}-final.spdx.json` and `docs/qa/docker-scout-{backend,frontend}-final-20261225.md`. No suppressions. |
| G6 Accessibility | BLOCKED | Automated axe and browser workflows are covered by the E2E suite; native 200% browser zoom and complete human screen-reader, contrast and focus-return review were not available in this headless run. See `MANUAL-RELEASE-CHECKLIST.md`. Viewport changes are not native zoom evidence. |
| G7 Containers | PASS locally | Built images run with backend `appuser`, frontend `nginx`; Mongo replica set, health/readiness, integrated browser workflow and restart recovery passed. Nginx started without backend DNS and re-resolved after alias attachment and backend restart. Host default network allocation is exhausted; tests used only owned, route-checked disposable subnets. |
| G8 Operations | BLOCKED for production acceptance | Synthetic config/key-rotation tests are included in G1; disposable Mongo backup/restore reproduced 1 user and 1 project. Production vault/KMS, trusted ingress, production DNS, real backup retention/restore and rollout/rollback remain unverified and require the target environment/operator. |
| G9 Documentation | PASS for local handoff | README and DEV_SETUP include verified local commands and synthetic bootstrap. Screenshot inventory, issue register, migration and release evidence are updated. |

**Overall release verdict: BLOCKED.** Local implementation and container verification are substantially improved. Visual acceptance (G4), manual/native-zoom accessibility (G6), and production operational acceptance (G8) are mandatory open gates. This does not claim production readiness.

### Reproduction commands

```powershell
Set-Location backend
.\\mvnw.cmd -B verify
Set-Location ..\\frontend
npm ci
npm run lint
npm test -- --run
npm run build
npm audit --audit-level=low
npm run test:e2e -- --workers=2 --reporter=line
```

Container integration used the committed Compose configuration plus a session-only ignored override for a fixed local port and isolated networks. See the evidence notes in `docs/qa/final-visual-review/README.md`; do not reuse test credentials.

## Visual and browser follow-up — 2026-12-25, starting from 1748cff

This follow-up records the local frontend design pass committed as `865b9d1` (`fix(frontend): refine Radar Atlas visual system`). It does not supersede historical backend/Compose evidence and does not clear the visual or manual acceptance blockers. The implementation review reused already installed, licensed project-local skills and existing pinned browser tooling; no dependencies or upstream skill files were imported.

| Gate | Result | Current evidence |
|---|---|---|
| G1 Backend | PASS, unchanged | No backend sources or dependencies changed in this follow-up. Retain the current Boot 4.2.1 / Java 21 `mvnw -B verify` result of 272 passing tests and JaCoCo checks from this worktree's prior handoff. |
| G2 Frontend | PASS | `npm run lint` exit 0; `npm test -- --run` 37/37; `npm run build` TypeScript + Vite exit 0; `npm audit --audit-level=low` 0 findings. |
| G3 Browser | PASS for covered workflows | Final `npm run test:e2e -- --workers=1`: 21/21 across Chromium, Firefox and WebKit. The workspace case visits all listed route patterns and captures desktop/mobile evidence. Axe audits run in Chromium and WebKit; Firefox's axe invocation is skipped because axe-core 4.14 crashes during evaluation of the routed login page, while Firefox functional/browser workflows pass. Mobile navigation Escape/focus return is tested. Chromium screenshot expectations cover landing, login, dashboard, comparison and mobile variants. |
| G4 Visual | FAIL | Reviewed references alongside current screenshots. Landing identity/artwork is recognizable, but the implementation is taller and includes additional real sign-in and sample-disclosure content. Dashboard composition/density remains different; comparison chart has a single returned matched item while the report aggregate is n=24, explicitly labeled incomplete. The Quality Gates page's hard-coded violet/rounded/shadowed theme was corrected to the forest/paper/rule system. Human visual acceptance is still required. |
| G5 Security | PASS for scanned local artifacts | Gitleaks 8.30.1 current source-tree scan: no leaks (6.35 MB); full history scan after implementation commit `865b9d1` covered 54 commits / 5.29 MB and found no leaks. A documentation-only handoff commit follows; the current tree was scanned again after it. Docker Scout 1.28.0 scanned frontend `sha256:f4c0f0dcc2b5fbb5c5e9ec7a4193c4c5650007ef7606ee64d9d4a00739cdb3d2`, linux/amd64, 22 packages, 0 findings. Report and SPDX SBOM: `docs/qa/docker-scout-frontend-radar-review-20261225.md`, `docs/qa/llmq-frontend-radar-review-20261225.spdx.json`. Backend source was unchanged; retain its prior final Boot 4 scan evidence and digest above. |
| G6 Accessibility | BLOCKED for full manual acceptance | Axe checks, route and keyboard workflows pass in the final browser suite; reduced-motion behavior is asserted. Native browser 200% zoom and complete human screen-reader, focus, and rendered-state contrast review are not evidenced here. Use the operator checklist. |
| G7 Containers | PASS locally, with scope noted | Prior integrated Compose/browser, Mongo replica-set, health, DNS recovery/restart and backup/restore rehearsal evidence remains applicable; this pass did not repeat the whole Compose workflow. The final frontend image was rebuilt and separately smoke-tested as non-root `nginx`, HTTP 200 on an isolated `--network none` container, then scanned as above. |
| G8 Operations | BLOCKED for production | No production secrets, data, ingress, KMS/vault, backup store or deployment were accessed. Synthetic/local operational evidence remains distinct from staging/production acceptance. |
| G9 Documentation | PASS for local evidence | This ledger, progress, screenshot inventory and issue register include the latest visual review and exact remaining limits. |

**Release verdict remains BLOCKED.** The code-level frontend/browser/security checks pass, but G4 visual acceptance and G6 manual/native-zoom acceptance remain open, as does production-only G8. No push or deployment occurred.

The screenshot directory contains 62 latest actual desktop/mobile/tablet PNG captures. Reproducible Playwright comparison baselines are kept separately under `frontend/tests/*-snapshots/`; they are regression baselines, not replacements for the approved source images. Earlier captures in `docs/qa/review-evidence/` and current captures in `docs/qa/final-visual-review/` provide before/after review material.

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

## 2026-12-25 — Final release blocker review from 5fcc9f5

**Decision: BLOCKED.** This review supersedes earlier gate tables in this file. No push, deployment, production secret access, or destructive cleanup occurred.

| Gate | Result and current evidence |
|---|---|
| Boot 3 compatibility | Retained Boot 3.5.16, the final official OSS 3.5 release. Official Spring announcements say 3.5.16 is the last OSS 3.5 release. Boot 3.5.18 is Enterprise Support only for CVE-2026-59414; Boot 4.0.10 is the OSS fix and is outside the required Boot 3 stack. No paid support or migration was assumed. |
| Backend container CVEs | BLOCKED: exact image scan remains 7 critical and 4 high artifact findings (9 distinct CVEs) across 7 packages. Findings are not suppressed. See the advisory matrix and exact image report below. |
| Frontend container CVEs | PASS: exact final frontend image digest `sha256:b9520e4f5da5afc7b6e291b71c3aa0ecf3cca075b40f439c3225090c4318226d`, 0 findings. |
| 200% native browser zoom | BLOCKED / UNVERIFIED. Browser keyboard shortcuts did not change actual zoom, and the installed CDP interface has no `Browser.setZoomSettings`. No scale emulation is represented as native zoom. |
| Provider DNS rebinding | PASS in isolated connection-time resolver tests: every result is validated and the validated resolved address is used for the connection; redirects are disabled. Production DNS, resolver and egress policy are not available for verification. |
| Proxy trust and client IP | Application ignores forwarded headers in the rate limiter; prod now explicitly sets `server.forward-headers-strategy: none`. A synthetic secret-tree integration test asserts that setting. Real ingress/load-balancer topology is unavailable. Behind a proxy, per-client limits require a specifically trusted ingress integration; do not enable blanket forwarding-header trust. |
| Distributed limits | PASS in isolated MongoDB 7 Testcontainers: two counter instances share atomic storage and the TTL migration is covered. This does not verify the real deployment's edge-derived client identity. |
| Key migration / rotation | PASS in isolated tests with synthetic keys and disposable Mongo: old/legacy decrypt, new current key, project-scoped CAS rewrite, and optional migration runner. No production database/key rotation or backup restore was run. |
| Secret store | PASS in isolated config-tree tests with a temporary directory and synthetic secret values; production profile guard accepts valid and rejects unsafe/missing settings. No external vault/KMS or production mount was available. |
| UI and accessibility | Existing final evidence: 21/21 Playwright across Chromium/Firefox/WebKit, 18 authenticated route patterns at 320/375/768/1024/1440 CSS px, inspected desktop/mobile reference screenshots; Chromium/WebKit axe WCAG 2.0/2.1/2.2 A/AA, reviewed contrast pairs 5.43:1–17.65:1. Firefox axe evaluation crashes on routed login; functional Firefox tests pass. Drawer Escape focus return and chart confidence-interval text alternative are asserted. This is not a complete screen-reader audit. |

### Current high and critical advisory disposition

Docker Scout reports 11 artifact findings, corresponding to nine CVEs because CVE-2026-59414 is reported in two Boot artifacts. Spring advisories confirm public fixes are Framework 7.0.9 / Boot 4.0.10; Spring Framework 6.2.20 and Boot 3.5.18 fixes are Enterprise Support only. The current Boot 3 requirement prevents importing the OSS major-version fix. Application-specific absence or disabled paths reduce applicability but do not clear any image finding. JJWT CVE-2026-142242 has no patched version through 0.13.0; this application only accepts HMAC signed JWTs and disables compression, but Scout remains open.

Final rebuilt backend image: `sha256:65161ed0246d112eb3f8a4c4c02f7e2060f15a31346193778a8f1e7ab1f6731e`, linux/amd64, 192 packages; Scout 1.28.0 reports 7 critical and 4 high across 7 packages (9 distinct vulnerabilities). Exact report: `docs/qa/docker-scout-backend-20261225-final.md`. Frontend image: `sha256:b9520e4f5da5afc7b6e291b71c3aa0ecf3cca075b40f439c3225090c4318226d`, 22 packages, 0 findings; exact report: `docs/qa/docker-scout-frontend-20261225-final.md`.

## Final superseding verification — 2026-12-25

**Release verdict: BLOCKED.** This section supersedes all earlier gate counts and frontend image digests in this file. No findings were suppressed, and no production operation was performed.

| Gate | Final result |
|---|---|
| Backend | PASS — Temurin 21, `mvnw -B verify`: 264 tests, 0 failures/errors/skips, all JaCoCo checks met; isolated MongoDB 7 Testcontainers. Production profile explicitly disables forwarded-header processing and its synthetic config-tree test asserts the setting. |
| Frontend | PASS — 37/37 unit tests; TypeScript/Vite build; oxlint; npm audit 0 findings. |
| Browser and responsive | PASS — 21/21 full Playwright tests across Chromium, Firefox and WebKit; focused authenticated workspace workflow 3/3. Eighteen authenticated routes captured and checked at 320, 375, 768, 1024 and 1440 CSS px. Latest mobile captures for datasets, prompts, runs, alerts and gates were visually inspected after responsive card fixes. |
| Automated accessibility | PASS WITH LIMIT — axe WCAG 2.0/2.1/2.2 A/AA passed in Chromium and WebKit. Firefox axe evaluation crashes on its routed login page; Firefox functional E2E passes. Reviewed contrast pairs remain 5.43:1–17.65:1; keyboard Escape focus return and chart text alternative are covered. No complete screen-reader audit is claimed. |
| Native 200% zoom | BLOCKED / UNVERIFIED — installed Playwright browser does not expose native UI zoom control and the available CDP interface lacks `Browser.setZoomSettings`. Browser shortcut attempts did not alter real zoom. No emulation is claimed as native verification. |
| Frontend image | PASS — rebuilt final digest `sha256:e8f1af14115e50923314c296a7fd46945920126ce32b9de4217c0af4f1639ba5`, linux/amd64, 22 packages, Scout 1.28.0: no vulnerable packages. Exact scan: `docs/qa/docker-scout-frontend-20261225-final.md`. |
| Backend image | FAIL RELEASE POLICY — digest `sha256:65161ed0246d112eb3f8a4c4c02f7e2060f15a31346193778a8f1e7ab1f6731e`, linux/amd64, 192 packages; Scout: 7 critical / 4 high artifact findings across 7 packages and 9 distinct CVEs (11 artifact rows). Exact scan: `docs/qa/docker-scout-backend-20261225-final.md`. |
| Isolated security behavior | PASS IN TEST INFRASTRUCTURE — connection-time DNS validation/connect-to-validated-address with redirects disabled; atomic Mongo distributed counters plus TTL index; legacy/current key reads and project-scoped CAS rotation; config-tree secret validation; forwarded-header ignore policy. |
| Deployment operations | BLOCKED / UNVERIFIED — production DNS/egress and trusted ingress topology, external vault/KMS integration, production key rotation, DB backup/restore, and actual proxy-derived client identity are unavailable. Tests used only disposable Mongo and synthetic secrets. |

### Current official advisory disposition

The final Scout inventory remains 11 artifact rows / 9 distinct CVEs. Scanner and vendor severity metadata disagree for several Spring Framework advisories; both the scanner's CRITICAL/HIGH image results and Spring's contextual LOW/MEDIUM ratings are preserved, with no downgrade or suppression. Source path absence only describes exploit preconditions; it is not a dependency fix.

- Spring Framework 6.2.19 findings: CVE-2026-59313, CVE-2026-47890, CVE-2026-47884, CVE-2026-47892, CVE-2026-47893, CVE-2026-47889 and CVE-2026-59282. The official advisories describe SSE, XsltView/catch-all view mapping, WebFlux functional/preflight, WebSocket error details, Jetty reactive adapter, or self-populating List data-binding preconditions. Those paths are not configured in this MVC/Tomcat project; `spring-webflux` remains required for provider WebClient. Matching Framework 6.2.20 patches are Enterprise Support only; public 7.0.9 fixes require a major framework line incompatible with the required Boot 3 baseline for this release. See the linked per-CVE matrix in `docs/radar-atlas/TOOLING-AND-LICENSE-REVIEW.md`.
- Newer official HIGH CVE-2026-123897 affects Framework 6.2.0–6.2.21, including 6.2.19, when untrusted input is bound through `DataBinder` direct-field access into arrays/Lists. Search found no `DataBinder`, `initDirectFieldAccess`, `@InitBinder`, or such binding configuration in backend source. The public fix is Framework 7.0.11; 6.2.22 is Enterprise Support only. This advisory was not listed in Scout's current image output and is recorded separately, not hidden.
- CVE-2026-59414 is the official CRITICAL Boot matcher issue and is present in Scout's report. It affects Boot 3.5.0–3.5.17 when `EndpointRequest`/`PathRequest` rules use the vulnerable trailing-slash matching path. The source uses explicit string matchers. Boot 3.5.18 is Enterprise Support only; Boot 4.0.10 is the public fix and violates the required Boot 3 constraint.
- Official CRITICAL CVE-2026-59411 affects Boot 3.5.0–3.5.17 only on Cloud Foundry when the app relies on Boot's default security chain. The source defines its own `SecurityFilterChain` and no Cloud Foundry deployment is configured. This conditional non-applicability does not clear other Boot findings.
- HIGH JJWT CVE-2026-142242 applies through 0.13.0 to JWE decompression. The app parses HMAC signed JWTs only and disables compression; the rejected compressed-token test passes. GitHub lists no patched version through 0.13.0, so the image finding remains.
- Other official critical/high advisories checked include Spring LDAP/Spring Integration and IDE-only Spring Tools findings; those dependencies/tools are absent from this image/runtime. Current medium CVE-2026-59496 matches Framework 6.2.19 by version but requires wildcard `DataBinder` field patterns, absent from the source. Details and links are in the tooling review.

Boot 3.5.16 remains in place as the final OSS Boot 3.5 release; no commercial support or Boot 4 migration was assumed. This is a release support risk in addition to the remaining dependency findings.

### Final screenshot evidence

The complete refreshed desktop/mobile route captures are in `docs/qa/review-evidence/`. Representative final captures: [landing desktop](docs/qa/review-evidence/landing-final-desktop-1440x900.png), [datasets mobile](docs/qa/review-evidence/workspace-datasets-mobile-375x812.png), [prompts mobile](docs/qa/review-evidence/workspace-prompts-mobile-375x812.png), [run detail mobile](docs/qa/review-evidence/workspace-runs-run-candidate-mobile-375x812.png), [alerts mobile](docs/qa/review-evidence/workspace-alerts-mobile-375x812.png), and [quality gates mobile](docs/qa/review-evidence/workspace-gates-mobile-375x812.png). The latest browser artifacts were saved under `frontend/artifacts-release-full-final-20261225c/` (gitignored).

After the 21/21 complete suite, the last visual inspection fixed a narrow dashboard header collision. The final workspace suite was rerun across all engines (**3/3 passed**) and captures were refreshed in `docs/qa/review-evidence/`, including [dashboard mobile](docs/qa/review-evidence/dashboard-final-mobile-375x812.png). Typecheck/build, lint and audit were rerun after this final UI adjustment; all passed. The complete 21-test suite was run immediately before the header-only change, and its affected authenticated workspace suite was rerun in full after it.

## Release handoff — 2026-12-25

### Mandatory gate ledger

| Mandatory gate | Status | Evidence / remaining action |
|---|---|---|
| Backend compile, tests, coverage | **PASS** | Temurin 21; 264 tests, 0 failures/errors/skips; all JaCoCo checks met; isolated MongoDB 7. |
| Frontend unit, typecheck, build, lint and audit | **PASS** | 37/37 Vitest; TypeScript/Vite build; oxlint; npm audit 0 vulnerabilities. |
| Browser workflows | **PASS** | 21/21 Playwright across Chromium/Firefox/WebKit; final affected workspace suite 3/3 after last mobile-header fix. |
| Desktop/mobile responsive layout | **PASS** | Eighteen authenticated route families plus landing/login/dashboard; 1440×900 desktop and 375×812 mobile screenshot set. Automated width checks at 320/375/768/1024/1440 CSS px. Final captures curated in `docs/qa/final-visual-review/`. |
| Reference visual fidelity | **FAIL** | Direct review of all four supplied desktop references found material composition/density differences on dashboard and comparison. Landing has substantially more vertical content and whitespace; login retains the two-column instrument composition. The product UI is coherent, but it does not match every supplied reference closely enough to pass this gate. Evidence is in `final-visual-review/README.md`. |
| Automated accessibility | **PASS** | axe WCAG 2.0/2.1/2.2 A/AA in Chromium and WebKit. Firefox axe evaluation crashes on routed login; functional Firefox suite passes. |
| Manual keyboard, contrast, screen-reader and chart review | **BLOCKED** | Browser focus return and chart text alternative are automated; a complete human review remains. Follow `docs/qa/MANUAL-RELEASE-CHECKLIST.md`. |
| Native browser 200% zoom | **BLOCKED** | Real UI zoom was not available in the current automation host. No emulation is represented as native zoom. Complete and attach the checklist evidence. |
| Frontend container policy | **PASS** | Final image `sha256:e8f1af14115e50923314c296a7fd46945920126ce32b9de4217c0af4f1639ba5`; Scout 1.28.0, 22 packages, 0 vulnerabilities. |
| Backend container policy | **FAIL** | Image `sha256:65161ed0246d112eb3f8a4c4c02f7e2060f15a31346193778a8f1e7ab1f6731e`; 7 critical/4 high findings across 7 packages. See exact scan and advisory matrix. |
| Isolated provider DNS rebinding and SSRF | **PASS** | Resolver validates every answer at connection time, connects to the validated address and disables redirects. Production resolver/egress remains separate. |
| Isolated distributed rate limiting | **PASS** | Shared atomic Mongo counters and TTL migration tested with disposable MongoDB 7. |
| Isolated key migration/rotation and secret configuration | **PASS** | Synthetic legacy/current envelopes, project-scoped CAS rotation, config-tree validation and unsafe/missing config checks. |
| Production ingress, DNS/egress, vault/KMS, key rotation and backup/restore | **BLOCKED** | No staging infrastructure or production credentials were used. Complete infrastructure checklist with staging evidence before release. |
| Spring support and patched dependency policy | **FAIL** | Required Boot 3.5.16 is the last OSS 3.5 release. Backend findings remain, and Enterprise access has not been authorized. |

**Overall release status: BLOCKED.** Backend container policy fails, reference visual fidelity fails, and manual/staging gates remain incomplete. No release-ready claim is made.

### Dependency options — current official information, no policy change made

| Option | Version and compatibility | Security outcome | Cost / decision |
|---|---|---|---|
| Keep Spring Boot 3 with documented mitigations | Keep Boot 3.5.16, Spring Framework 6.2.19 and the existing Java 21/Maven application. Current source omits several Spring exploit preconditions; those checks reduce app-specific reachability but do not fix the packages. | No new public Boot 3.5 OSS patches: Spring calls 3.5.16 the last OSS 3.5 release. Current Scout fail remains. The Spring advisories list Boot 3.5.18 and 3.5.19 fixes as Enterprise-only, and Framework 6.2.20/6.2.22 fixes as Enterprise-only. JJWT still has no upstream patched version through 0.13.0. | No new subscription cost. Carries the documented support and scanner risk; cannot satisfy the current container policy. [Spring Boot 3.5.16 announcement](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/) |
| Obtain supported Enterprise patches | Preserve Boot 3. Confirm with Spring/Broadcom the currently supported Boot 3.5 enterprise BOM that includes the needed Boot and Framework fixes (official advisories list Boot 3.5.18/3.5.19 Enterprise and Framework 6.2.20/6.2.22 Enterprise fixes). Do not mix patch artifacts without vendor compatibility confirmation. | Can address the Spring Boot/Framework CVEs while staying on Boot 3. It will not by itself clear JJWT CVE-2026-142242, which still has no upstream fix. A new image scan and all gates would remain required. | Commercial subscription/entitlement required. Spring’s official page offers a sales contact and describes patches/support, but publishes no list price; request a quote and written entitlement/compatibility confirmation. [Spring Enterprise](https://enterprise.spring.io/) |
| Migrate to supported Spring Boot 4 | Current release checked: Boot 4.2.1 from Maven Central. Java 21 meets Boot 4.2’s Java 17+ range; Boot 4.2 requires Framework 7.1 and Maven 3.6.3+. This repo’s Maven wrapper/Java target are compatible at the toolchain level, but application compatibility is not verified. `springdoc-openapi` 2.10.2 targets Boot 3; official springdoc guidance pairs Boot 4.2 with springdoc 3.2.x. The app directly imports Jackson 2 APIs in multiple classes; Boot 4 prefers Jackson 3 and documents a Jackson 2 bridge as a temporary migration aid. Expect dependency/API/configuration and serialization tests, not just a parent-version edit. | Moves to a current OSS line and avoids the Boot 3.5-only CVE-2026-59414 range; Boot 4.2.1 release notes include recent Boot CVE fixes. Framework 7.1 includes the newer Spring fixes. JJWT remains a separate unresolved image finding until upstream fixes or a separately reviewed library replacement. Rebuild/Scout and full gates are still necessary. | No Spring license fee for OSS artifacts; engineering and compatibility work has a project cost that is not estimated here. This changes the required Spring Boot 3 policy and needs your explicit approval before implementation. [Boot 4.2.1 release](https://spring.io/blog/2026/12/17/spring-boot-4-2-1-available-now/), [Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html), [Boot 4 migration guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide), [springdoc compatibility matrix](https://springdoc.org/index.html). |

The official Spring security advisories list the fixed versions and support class per CVE. [CVE-2026-59414](https://spring.io/security/cve-2026-59414/) lists Boot 3.5.18 as Enterprise-only and Boot 4.0.10 as OSS; [CVE-2026-123897](https://spring.io/security/cve-2026-123897/) lists Framework 6.2.22 as Enterprise-only and 7.0.11 as OSS. Spring does not publish Enterprise prices on the product page; a quote is required. The three options above are comparisons only. No dependency policy was changed.

### Manual evidence and visual handoff

Use [`MANUAL-RELEASE-CHECKLIST.md`](MANUAL-RELEASE-CHECKLIST.md) for real 200% browser zoom and staging ingress, egress, distributed rate-limit, vault/KMS, key-rotation and restore checks. The curated desktop/mobile image set and inventory are in [`final-visual-review/`](final-visual-review/README.md). The detailed route evidence remains in `docs/qa/review-evidence/`.

## 2026-12-25 — Spring Boot 4 final implementation verification (supersedes prior evidence where changed)

Implementation branch: codex/radar-atlas-implementation. Source baseline was a19bdad; final local commit is recorded in the handoff after verification. Java 21.0.13.1, Windows 11, Docker Desktop Linux/amd64, Docker Scout 1.28.0, Chromium/Firefox/WebKit through Playwright. No push, deployment, production credential, or customer data access occurred.

| Gate | Status | Current evidence and limits |
|---|---|---|
| G1 Backend | PASS | backend\mvnw.cmd -B verify; Boot 4.2.1, 269 tests, 0 failures/errors/skips; JaCoCo checks met. Testcontainers used disposable MongoDB replica-set. Resolved stack recorded in generated backend/target/dependency-tree-final.txt: Framework 7.1.1, Security 7.2.1, Data MongoDB 5.2.1, driver 5.13.0, Jackson 3.1.9; no JJWT entry. |
| G2 Frontend | PASS | npm test -- --run: 37/37; npm run build: pass; npm run lint: pass; npm audit --audit-level=moderate: 0 findings. |
| G3 Browser | PASS | npm run test:e2e -- --workers=3: 21/21 in Chromium, Firefox and WebKit, including authentication error flow, public routes, reduced motion and authenticated navigation through project screens. |
| G4 Visual | FAIL | Actual desktop/mobile captures for landing, login, dashboard, comparison, gate, and authenticated list/detail routes are in docs/qa/final-visual-review/. The landing remains materially taller than its compact reference. Dashboard grouping, artwork and chart density differ from the reference. Comparison hierarchy and density differ; the synthetic fixture has one observed item pair and correctly reports incomplete item evidence rather than fabricating the reference's large sample. Keep visual acceptance FAIL. |
| G5 Security | BLOCKED — local dependency/container and code security checks pass; dedicated secret scan not run; staged pattern search for common cloud/API/private-key formats returned no matches | Boot 4.2.1 backend image Scout: 238 packages, zero findings; digest sha256:5e2072b57c9c466fd45cbb1e7082e29141ea7bb3e3f0e8dfaea796bae564b671. Frontend image Scout: 22 packages, zero findings; digest sha256:b38648de6fef237c27c57aac13363eb3ae10c74e2de9a06a0924d69c59b9a7b2. Reports and SPDX SBOMs are under docs/qa/. Backend and frontend runtime users inspect as appuser and nginx. This scan does not prove absence of undisclosed or newly published vulnerabilities. JWT, BOLA, SSRF, rate-limit and encryption-rotation tests are included in the 269 backend tests. |
| G6 Accessibility | BLOCKED | Automated axe/Playwright checks and tested keyboard/form interactions remain available in existing evidence. This session did not complete a human keyboard/focus-return, screen-reader, full contrast or native browser 200% zoom review. Viewport resizing is not claimed as zoom evidence. Use MANUAL-RELEASE-CHECKLIST.md. |
| G7 Operations | BLOCKED | The scanned backend image started with Boot 4.2.1 under prod against disposable MongoDB 7 replica-set using synthetic keys: /actuator/health returned 200/UP, /v3/api-docs 404, Swagger UI 404, runtime user appuser; migrations V1–V4 applied. Frontend image is non-root (nginx) but isolated startup failed because nginx could not resolve required backend upstream. Creating an isolated Docker network was blocked by daemon error “all predefined address pools have been fully subnetted”; no shared networks were changed. Production ingress/proxy trust, multi-instance rate limiting, vault/KMS rotation, backup/restore and rollback remain unverified. |

### Advisory and dependency disposition

The prior Boot 3 backend findings and JJWT finding belong to the superseded Boot 3 image. The Boot 4.2.1 image report contains no Scout findings across 238 indexed packages; the frontend report contains none across 22. JJWT was removed in favor of Nimbus JOSE through Spring Security. The reviewed JJWT advisory GHSA-j78m-9g88-c867/CVE-2026-142242 had no patched JJWT release through 0.13.0, so removal closes that affected dependency path. Do not call the old image findings “suppressed”: the image was replaced by the authorized Boot 4 migration and the new digest was independently scanned. Full reports: docker-scout-backend-boot4-20261225.md and docker-scout-frontend-boot4-20261225.md; migration/version sources: BOOT4-MIGRATION-REVIEW.md.

### Release verdict

**BLOCKED.** Backend, frontend, browser and performed image-scanning gates pass. Visual reference acceptance fails. Manual accessibility/native zoom and production-like integrated container/ingress/secret-store/backup checks remain blocked or incomplete. No claim of production readiness is made.
### Final dedicated secret scan — 2026-12-25

Gitleaks v8.30.1 (container image digest sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f) scanned the 70ccf23 committed source tree: 6,188,052 bytes, no leaks. A  history scan over all 51 commits through 70ccf23 scanned 5,109,971 bytes in 58.2 seconds: no leaks. The follow-up release ledger text contains only scan metadata and test evidence; the post-commit source tree was independently clean-scanned. No secret values were printed.
Final post-release-ledger scan rerun (after commit ac8b16ad7089b66cb3e4dc9609c959afe5b9a61b): current source tree, 6,189,398 bytes, no leaks; complete history through that commit, 52 commits / 5,111,314 bytes, no leaks. The scanner output was redacted. This supersedes the earlier 51-commit checkpoint above; the subsequent documentation-only scan note contains no credentials or token material.

## Final navigation/security handoff — 2026-12-25

- Verified local commits: `c9238a4` (project-context/navigation guards, evidence correction, cross-browser regressions) and `6e0c45d` (scanner artifact formatting). Current HEAD at this record: `6e0c45d`; branch `codex/radar-atlas-implementation`.
- Gitleaks v8.30.1 pinned image `ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:b109bc5f8f76a38196a3e413704fc5b9e3c32360bce4e4b603bd6f45b3721dbb`: current-tree scan after implementation commit scanned approximately 8.25 MB and found no leaks; complete branch-history scan after evidence-format commit scanned 58 commits / approximately 6.24 MB and found no leaks. Redacted output only. No production secrets were accessed.
- Final frontend image digest: `sha256:f7ae325cde77ca8f112c30c4baea747083cec252ca51ce4c19db82bacbd7cda6`; backend digest: `sha256:ee873662301b5240d84f55877a50e3e1a152f780b14490b504a19508fdffa379`. Docker Scout full scans found zero vulnerabilities in 22 frontend and 238 backend packages. SBOMs and scan evidence are in `docs/qa/security-evidence/`.
- Final verification status remains G1 PASS (272 backend tests and coverage), G2 PASS (lint, 38 frontend tests, build, audit), G3 PASS for 36 tested cross-browser workflows, G4 FAIL (material reference composition differences), G5 PASS for local scans and tested controls, G6 BLOCKED (native 200% zoom and full manual assistive-technology review), G7 PASS for isolated local integration, G8 BLOCKED (production-only infrastructure checks), G9 PASS for covered statistical checks, G10 PASS for the local handoff. Overall release verdict: **BLOCKED**.
- Working tree was clean after these commits; no push or deployment was performed.

## Final pre-push verification - 2026-12-26

Branch under test: `codex/radar-atlas-implementation`, based on the fetched `main` tip `7beb27f376ec4bdd11b2d68bf031e09ee6012c5e` (fast-forward ancestry; implementation HEAD was 28 commits ahead before this handoff commit). The full cross-browser suite completed after the login-frame snapshots were reviewed and corrected.

| Gate | Result | Final evidence |
|---|---|---|
| G1 Backend | PASS | `backend\\mvnw.cmd -B verify --no-transfer-progress`: 272/272, no failures/errors/skips, Java 21.0.13.1, JaCoCo checks passed. The only CI change creates an ephemeral per-run encryption key and removes the injected JWT override; it does not change backend source. |
| G2 Frontend | PASS | 41/41 unit tests; lint, TypeScript/Vite build, and `npm audit --audit-level=low` passed. |
| G3 Browser | PASS | `npx playwright test --workers=2 --trace=off --reporter=line`: 42/42 in 5.3 minutes across Chromium, Firefox and WebKit. Initial failures were stale mobile login frame snapshots; inspected diffs showed only the reference perimeter. Focused Chromium 3/3 and final full suite 42/42 passed after updating those two snapshots. |
| G4 Visual | FAIL | Same-size references and live captures are inventoried in `final-visual-review/README.md`. Landing/dashboard geometry is close; login frame is corrected. Comparison data is genuinely two metrics / 24 pairs versus four / 1,379 in the reference. Owner/design acceptance is still required; no data was fabricated. |
| G5 Security | BLOCKED | Current source Gitleaks v8.30.1 scanned 30,512,451 bytes, 6.23 seconds, zero findings; empty report `security-evidence/gitleaks-source-final-20261226.json`. Final local image scans: backend `sha256:74574e4ed2349d96f01dff7ec2988b07741faade4b16245888f9139f5c546318` (238 packages, zero findings); frontend `sha256:aaf7945231ffe245adb332b6d69efeedc1055bafae2ddb049896c7a5b33121a6` (22 packages, zero findings). Four historical Gitleaks detections (two unique values, three locations) remain in history and already exist in the fetched `main` ancestry. Local-profile key use with any non-disposable data cannot be ruled out from repo evidence; operator provenance confirmation/rotation decision is still required. |
| G6 Accessibility | BLOCKED | Automated and browser checks passed as recorded; native browser 200% zoom and human screen-reader/rendered contrast/focus-return review need an operator. Checklist is `MANUAL-RELEASE-CHECKLIST.md`. |
| G7 Local integration | PASS | Compose stack healthy; frontend `http://127.0.0.1:5180/` returns HTTP 200. Integrated synthetic journey evidence remains in the motion JSON/WebM. |
| G8 Production operations | BLOCKED | No production access. Target ingress/proxy trust, distributed limiter, secret-store/key rotation, production backup/restore and rollback remain operator checks. |
| G9 Statistical integrity | PASS | Covered by the final 272 backend tests; no statistical implementation changed in this handoff. API-backed 24-pair evidence remains intact. |
| G10 Documentation | PASS | This ledger, `docs/PROGRESS.md`, visual inventory and manual operator checklist are updated. |

Overall release verdict: **BLOCKED**. Push authorization does not turn the unresolved visual, key-provenance, manual-accessibility or production-operation gates into PASS.

## Dedicated frontend creative pass — 2026-12-26 (interim; release not ready)

| Gate | Current result | Evidence and remaining scope |
|---|---|---|
| G1 Backend | Previously PASS; not rerun in this frontend-only pass | The latest recorded Java 21 Maven/JaCoCo evidence is retained. No backend or statistical implementation changed in this pass. |
| G2 Frontend | IN PROGRESS | Final oxlint pass; 43/43 unit tests; TypeScript/Vite production build. `npm audit` was not rerun in this pass. |
| G3 Browser/workflows | IN PROGRESS | 21/21 landing/login tests across Chromium, Firefox and WebKit; mobile overflow, sample dialog, public nav, animation and reduced-motion checks pass. The complete authenticated route/workflow suite was not rerun. |
| G4 Visual | FAIL | Hero/login artwork, full-page desktop/mobile screenshots and video evidence were inspected. Authenticated designs were not freshly rendered after dashboard/sidebar source edits; route-wide design acceptance is incomplete. |
| G5 Security | PENDING final-tree scan | No security source change was made in this visual pass. Existing recorded source/history scans remain prior evidence and need a post-change current-tree scan. |
| G6 Accessibility | BLOCKED | Public axe checks pass across Chromium/WebKit after fixing the entrance contrast failure; Firefox functional check passes (axe skipped by existing documented engine incompatibility). Native 200% zoom and human assistive-technology checks remain missing. |
| G7 Local integration | BLOCKED for current candidate runtime | Docker engine pipe is unavailable, Docker Desktop is absent at the standard install path, MongoDB 8.3 is stopped, and app ports 18081/5181 are closed. Previous integration evidence is retained but does not verify the latest shared/dashboard source. |
| G8 Production operations | BLOCKED | No target production infrastructure or owner credentials are available. |
| G9 Statistical integrity | Previously PASS; not rerun | The paired algorithms and backend code were not changed. Existing statistical known-answer, property and JaCoCo evidence is retained. |
| G10 Documentation/evidence | PASS for this checkpoint | `PROGRESS.md`, the remediation register, artwork inventory, motion review and visual evidence index were updated. |

Overall release verdict: **BLOCKED**. The 21 browser checks prove the public portion only, not every real authenticated workflow or visual route.

### Public responsive evidence update — 2026-12-26

The complete public-page browser run passed **21/21** after the responsive sign-in plate change (7 each in Chromium, Firefox and WebKit). It asserts the login artwork is visible at 1672, 768 and 375 CSS pixels, the frame only appears at the wide breakpoint, and public landing/login documents do not overflow horizontally. Full-page desktop and tablet captures are now present; the mobile recording includes the sign-in/art transition. G3 is still IN PROGRESS for the complete product because authenticated workflows were not run against this unavailable runtime. G4 remains FAIL. No overall readiness change.

### Production preview measurements — 2026-12-26

The actual production bundle has a six-run local Chromium sample at desktop/mobile sizes: median FCP/LCP 812ms/724ms and CLS 0, with raw results in the visual-review JSON. Lighthouse is not installed and no CPU/frame-time profile exists. This adds evidence but does not close formal performance/accessibility gates.

### Authenticated visual checkpoint — 2026-12-26

| Gate | Latest result | Evidence and remaining scope |
|---|---|---|
| G1 Backend correctness | **Prior PASS; not rerun** | Last recorded Java 21/MongoDB 7 verify was 272/272 with JaCoCo thresholds met. No backend code changed in this visual follow-up. |
| G2 Frontend functionality | **PASS for current frontend** | oxlint PASS, Vitest 43/43, TypeScript/Vite build PASS. Latest Chromium workspace route run is 1/1 after the dashboard tablet capture addition. |
| G3 Browser/navigation | **PASS for tested UI cases** | Public E2E remains 21/21 in Chromium/Firefox/WebKit. The authenticated synthetic route suite passed 3/3 across the engines, with desktop/tablet/mobile captures and 320–1920px overflow checks; a final Chromium-only run verifies the separately captured dashboard tablet page. This is not live API evidence. |
| G4 Visual fidelity | **FAIL pending owner/design acceptance** | Authenticated routes now have desktop/tablet/mobile renders and reviewed dashboard, comparison and gate compositions. Approved-reference differences remain; synthetic data density is not replaced with invented production data. |
| G5 Security | **BLOCKED for complete secret assurance** | Prior current-tree scan found no leak; the historical scan still has unresolved key provenance. Current-tree scan after the latest UI/test edits is still due. |
| G6 Accessibility | **PARTIAL; human acceptance blocked** | Automated axe checks, keyboard navigation, drawer Escape/focus return, responsive overflow and reduced-motion checks pass in tested routes. Native 200% zoom and human screen-reader/contrast review remain. |
| G7 Containers and database persistence | PASS locally | Current Docker frontend at `127.0.0.1:4174` returns HTTP 200; Spring readiness at `127.0.0.1:8080/actuator/health` is UP; MongoDB 7 replica set runs at `127.0.0.1:27017`. Persisted synthetic local API workflow and authenticated 14-route capture were exercised. Production persistence is not verified. |
| G8 Operations | **BLOCKED for production acceptance** | Target ingress, vault/KMS, backup retention/restore and rollback require authorized production/staging infrastructure. |
| G9 Statistical integrity | **Prior PASS; not rerun** | Last backend known-answer/statistical verification and the synthetic comparison UI values remain recorded; no statistical code changed in this visual follow-up. |
| G10 Documentation/reproducibility | **PASS for this checkpoint** | PROGRESS, issue register, remediation register and visual inventory now identify current evidence and the local API limitation. |

The workspace recording `final-visual-review/radar-atlas-workspace-walkthrough-2026-12-26.webm` is an 85-second browser recording from synthetic Playwright API routes. It demonstrates UI navigation and comparison evidence behavior, not authenticated persistence against the backend. Fresh landing, mobile and reduced-motion recordings were also recaptured on the current frontend. The local UI is serving at `http://127.0.0.1:4173/`; there is no local API service, `.env`, or account to provide. The overall release verdict remains **BLOCKED**.

### Current owner transition — 2026-12-26

| Gate | Current status | Direct evidence / scope |
|---|---|---|
| G0 Preflight/worktree | PASS | Isolated candidate at `d8d10d7`; original main checkout and user artifacts preserved. Candidate diff remains broad and uncommitted. |
| G1 Backend/statistics | PENDING current rerun | Previously recorded backend verification is historical. No backend code changed in this visual pass; local Mongo/Docker is unavailable. |
| G2 Frontend checks | PASS | Latest lint, 10 files/44 Vitest tests, and TypeScript/Vite production build all pass. |
| G3 Routes/API workflows | IN PROGRESS | Public route checks and responsive matrix pass. Login/refresh proxy fails `ECONNREFUSED` because port 8080 has no backend listener; authenticated workflow is not currently verifiable. |
| G4 Visual acceptance | FAIL | Fresh screenshots/videos are under `final-visual-review/urgent-correction-2026-12-26/`. Reference and owner acceptance, plus authenticated current-runtime review, remain. |
| G5 Security | PENDING full current candidate scan | Auth behavior preserved; no fallback or credentials added. Prior source/backend evidence is not represented as a new full scan. |
| G6 Accessibility | IN PROGRESS | Axe spot checks on landing/login/sample had zero violations; responsive/reduced-motion checks passed. Native 200% zoom, authenticated routes and human screen-reader review remain. |
| G7 Integrated runtime | BLOCKED locally | Vite is at `http://127.0.0.1:4174/`; Spring/Mongo/Docker unavailable. No successful sign-in is claimed. |
| G8 Deployment operations | BLOCKED | Vercel URL was unreachable. Authorized staging ingress, production secrets/KMS, backup, rollout and rollback access unavailable; no deploy attempted. |
| G9 Evidence/handoff | IN PROGRESS | Progress, remediation and this gate table updated. Diff provenance/staging and complete authenticated evidence remain. |

Fresh focused frontend verification: lint PASS; 44/44 tests PASS; production build PASS. At 320, 375, 390, 768, 1024, 1280, 1440 and 1920 CSS px, Chromium/Firefox/WebKit checks found no horizontal document overflow; reduced-motion reports no animation on tested public routes. These checks do not establish full-product release readiness.

Cross-browser regression follow-up (2026-12-26): corrected test locators now match “Inspect a sample” and “Replay sample calculation”; targeted route/dialog checks passed 6/6 across Chromium/Firefox/WebKit. The earlier full 21-case run had 13 pass / 8 fail. Three still-relevant visual baseline mismatches are recorded under Playwright `test-results/`: desktop landing, mobile landing, and the same baseline assertion in the sample test (roughly 7–11% pixel difference, small full-page height changes). Baselines remain unchanged pending a human review. Do not treat the targeted 6/6 as full-suite pass.

The full public suite was subsequently rerun with snapshot update disabled and passed **21/21**: Chromium 7/7, Firefox 7/7, WebKit 7/7. Landing/login visual comparisons, sample dialog, mobile navigation/anchors, responsive overflow, replay/reduced-motion and uncaught-page-error checks passed. Snapshot files were refreshed after native-resolution review of the expected/current diff. This closes the public-page regression only; authenticated API integration, owner visual acceptance and production gates remain open.

### One-hour owner update — 2026-12-26

- Current front-end gates: G2 PASS (lint, 44 unit tests, TypeScript/Vite build); G3 public 21/21 across three browsers and fixture-backed workspace 18/18, with the post-change comparison route 3/3. These are UI fixture checks; actual API integration is blocked. G4 remains FAIL pending full reference/owner acceptance. G6 is partial: tested axe/public routes and keyboard/focus cases pass, but native 200% zoom/human assistive-tech coverage is missing.
- G1/G5 are historical or pending a new whole-repo run; this pass did not change statistical/backend source. G7 is blocked in this host due unavailable Docker/backend. G8 remains blocked for staging/production credentials and operations. G9 docs are updated; broad diff provenance and safe commits remain.
- Latest front-end build passes; no Lighthouse or animation frame-time trace was collected this hour. Do not use transfer/build size as a runtime performance claim.
- Vercel rewrite/configuration is not present in the repo; Vercel dashboard configuration is unknown and the host could not be reached. Existing container Nginx /api/ reverse proxy is not a Vercel/Render deployment. Deployment readiness is not claimed.

## Final local convergence addendum � 2026-12-28

| Gate | Status | Current evidence and limitation |
|---|---|---|
| Frontend build, lint, unit | PASS | Final `npm.cmd run build`, `npm.cmd run lint`, and `npm.cmd run test:run`; 46/46 unit tests. |
| Cross-browser frontend | PARTIAL / targeted retries passed | Full 42-case Playwright matrix was 40/42. Both failures were Firefox/WebKit 768px landing overflow; after root fix, the targeted landing visual case passed in all three engines. No complete matrix rerun was performed. Authenticated workspace routes use synthetic fixtures. |
| Visual fidelity | OWNER ACCEPTANCE OPEN | Four current 1672x941 reference pairs are in `docs/qa/final-visual-review/approved-reference-comparison-2026-12-28.png`. Landing callout no longer overlaps telescope; dashboard masthead is shorter; comparison order matches. Proportions and data density still differ from references. |
| Accessibility | AUTOMATED CHECKS PASS; HUMAN REVIEW OPEN | Lighthouse mobile accessibility 1.00 in provided-throttling run; axe-backed landing/login/workspace checks and keyboard/reduced-motion cases passed. Native zoom and human screen-reader acceptance remain outstanding. |
| Performance and motion | ENVIRONMENT-LIMITED | Lighthouse mobile provided run: .99 performance, 1.5s LCP, 0ms TBT, CLS 0. Simulated mobile and desktop scores varied heavily while shared host CPU measured 37-73%. Frame sample p95 was 350ms in that load; no quiet-host motion profile is claimed. |
| Live integration | BLOCKED | API unavailable at 127.0.0.1:8080; authentication/live workflow is unverified. No credentials were bypassed. |
| Preservation/checkpoint | PRESERVED IN WORKTREE | Mixed provenance prevents safe scoped staging. No commit, push or deploy was performed; source and evidence remain in the existing branch/worktree. |

## Current candidate verification addendum — 2026-12-29

Scope: current local implementation worktree on `codex/radar-atlas-implementation`, HEAD `3c490bffd3fd16e7021a6096d5c76dfc0628ebd3`; no publication. Frontend `npm.cmd test` passed 50/50, lint and TypeScript/Vite build exited 0. Backend `backend\mvnw.cmd -B verify` passed 295 tests, no failures/errors/skips, JaCoCo checks met; MongoDB 7 Testcontainers integration and browser-auth tests ran. Runtime JDK was Java 25 while the project targets Java 21. ArchUnit 1.3 produced unsupported class-file major version 69 warnings; its test still passed, so verify once with Java 21. Lint has existing warnings. The genuine deterministic-provider browser journey is incomplete: it stopped at a report-heading locator after policy/comparison creation; no complete workflow or generated-alert/trend claim. Clean-checkout, full Chromium/Firefox/WebKit, current security scans, public-demo isolation, and owner visual review remain open. Worktree has 423 mixed-provenance dirty paths and nothing staged; no safe publication candidate was prepared. Local release verdict remains BLOCKED/PARTIAL; no push occurred.


## Fresh acceptance status — 2026-12-29

Current worktree source is not a release candidate yet. Full Playwright: 63/93 pass and 30 fail (three-engine run, 29 min). Focused Chromium: landing sample/a11y 1/1, cross-page selector 1/1 and Settings 1/1 pass. Workspace walkthrough still requires rerun after route-level accessibility fixes. Full backend Maven verify: 298 tests, no failures/errors/skips, JaCoCo passed; executed using Java 25 while project target is Java 21. Do not report full browser, clean-checkout, Java-21, security-scanner, public-demo, or publication gates as passed. Mixed-provenance worktree remains unstaged; no commit/push.



## 2026-12-29 source-gate update

Frontend unit tests 51/51 PASS; lint PASS (15 warnings); TypeScript/Vite build PASS. Full Playwright is FAIL at 63/93; focused fixture checks include Chromium landing/reduced motion 2/2, Settings 1/1, cross-page selection 1/1 and Firefox/WebKit responsive smoke 2/2. The long workspace fixture remains unresolved and the latest gate-text correction has not been rerun. Backend Maven 298 tests pass under Java 25 rather than target Java 21. Local release remains BLOCKED/PARTIAL by the browser suite, Java 21 verification, complete real workflow gates, security/clean-checkout/provenance work. No publication.


## 2026-12-29 — Corrected Radar Atlas publication

- Published the current observatory frontend and integration source to `origin/main` at `0db299ef3aa4c1d7ae1cd847212c4a60c07cae84` (114 scoped application files plus 10 reviewed visual baselines). This replaced the older hybrid preview on the public frontend.
- Verified a detached clean checkout: `npm ci`, `npm run build`, and the focused Chromium landing/sign-in and reduced-motion checks (2 passed). The local API was unavailable during those public-page checks.
- Fetched remote source independently: the landing heading is `Trace every shift in model quality.`; the new sign-in, dashboard, styles and 16 art assets are present.
- Opened the Vercel production domain in Chromium and confirmed the same heading and observatory scene. Screenshot: `docs/qa/vercel-live-check.png`. This public deployment remains frontend-only; private login requires the local backend.
- Frontend CI passed for `0db299e`. Docker Build was still running at this checkpoint. Backend CI failed before creating jobs; the unsupported service `healthcheck` field has been removed for the next verification run.
- The worktree still contains unpublished documentation, evidence and other mixed-provenance changes. Preserve and classify them before any broader publication. Owner visual acceptance and full local workflow acceptance remain open.

## 2026-12-29 — Final publication correction and verification

- Remote application source is published on `origin/main`: the new landing heading, entrance sign-in, dashboard, comparison API hooks and 16 Radar Atlas art assets were fetched back from GitHub. The publication correction changed 139 unique paths since `ff58fbf`, including application source, documentation and CI.
- A detached clean checkout of the application commit completed `npm ci`, `npm run build` and two focused Chromium landing/sign-in/motion checks. The later HTML metadata update built locally and passed Frontend CI.
- GitHub Frontend CI passed on `17ef9ab`; Backend CI passed on `1b1d161` with Java 21 tests, browser integration, coverage upload and Gitleaks; Docker Build passed on `99f734f` for both images. Later documentation does not change application source.
- GitHub reported Vercel success on `99f734f`. The production domain rendered title `LLMQ Radar Atlas — Model Quality Evidence` and heading `Trace every shift in model quality.` in Chromium. Final live capture: `docs/qa/vercel-live-final-99f.png`.
- The public Vercel site provides illustrative frontend analysis. A remote private-workspace backend and public demo account were not provisioned. Owner visual acceptance and a new complete local data-to-alert run remain open.
- The remaining local paths are mostly review media and working evidence. Browser trace archives were excluded pending privacy review. Do not stage or delete the remaining mixed-provenance worktree wholesale.
