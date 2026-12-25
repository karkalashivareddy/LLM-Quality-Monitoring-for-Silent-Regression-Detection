# Implementation progress

Baseline revision 7beb27f376ec4bdd11b2d68bf031e09ee6012c5e.

The packaged application is the original source snapshot. Radar Atlas is a target design. The separate preview is a static-data interaction prototype.

| Phase | Status | Evidence |
|---|---|---|
| 0 Baseline | Complete | `npm ci`; `npm run test:run` (7 files / 36 tests); `npm run lint` (exit 0, five baseline warnings); `npm run build`; `npx playwright test --workers=1 --timeout=60000` (6 passed); JDK 21 `mvnw verify` (220 tests, BUILD SUCCESS). Docker MongoDB 7 Testcontainers ran. Audit repro harness matched Holm, McNemar, power and single-pair findings. Details in this file and TOOLING-AND-LICENSE-REVIEW.md. |
| 1 Statistical correctness | Complete | G1 methods and API evidence implemented; 71 targeted tests and full Java 21 `mvnw verify` pass (243 tests, JaCoCo checks pass). |
| 2 Execution and security | Complete | Temurin Java 21 `mvnw -B verify`: 255 tests passed, JaCoCo checks passed; frontend 37 tests, lint exit 0 (five known warnings), production build passed. |
| 3 Design foundation | Complete | Paper/forest palette, editorial serif/sans/mono type, textured surface tokens, forest sidebar, responsive workspace shell and keyboard-contained mobile navigation. `npm run test:run` 37 passed; `npm run lint` exit 0 with five established warnings; `npm run build` passed; Playwright 6 passed. | |
| 4 Public and authentication | Complete | Rebuilt reference-matching landing and login, added original accessible SVG radar/dish artwork, keyboard mobile menu and show/hide password. Playwright 6 passed; captured and inspected desktop/tablet/mobile screens down to 320 px. | |
| 5 Authenticated workspace | In progress | Improve overview and all project pages, charts/tables, responsive behavior and end-to-end authenticated workflows. | |
| 6 Cross-system validation | Pending | |
| 7 Handoff | Pending | |

Append dated entries with commands, results, relevant changed paths and unresolved blockers. Never mark unexecuted tests as passed.

## 2026-12-24 â€” Phase 0 isolated baseline

- Created worktree `C:\Users\karka\LLMQ-Radar-Atlas-Implementation` on branch `codex/radar-atlas-implementation` at `7beb27f376ec4bdd11b2d68bf031e09ee6012c5e`, the baseline named by the kit. The original `main` worktree and its four untracked backend artifacts were left untouched.
- Applied the kit's authored `AGENTS.md`, project skills and `docs/radar-atlas/` overlay after verifying that all non-AGENTS targets were absent. Preserved the original repository guidance as `docs/radar-atlas-upstream-AGENTS.md`.
- Opened `reference.png` and all four generated screen references at native size. Read the kit's AGENTS and MASTER-PROMPT, design specification, screen guide, implementation plan, quality gates, backend remediation, research/tools and risk-focused audit. Preview is explicitly illustrative; its synthetic results are not production evidence.
- Toolchain: Temurin Java 21.0.13.1; Node 24.19.0; npm 11.17.0; Spring Boot 3.3.7; React 19.3.1; TypeScript 7.0.2 range; Vite 8.4.1; Playwright 1.65.2; Docker Desktop 4.101.0 / Engine 29.10.1. Ran `npm ci` from the lockfile (zero reported vulnerabilities) and installed Playwright's Chromium through its local CLI.
- Frontend baseline: `npm run test:run` PASS (7 files / 36 tests); `npm run lint` exit 0 with five pre-existing warnings; `npm run build` PASS; `npx playwright test --workers=1 --timeout=60000` PASS (6 tests). Existing integration tests changed tracked screenshots during execution; restored all baseline screenshot files before continuing.
- Backend baseline: with JDK 21, `backend\\mvnw.cmd -B verify` PASS, 220 tests, zero failures/errors/skips, including MongoDB 7 Testcontainers integration tests; JaCoCo checks passed.
- Compiled and ran the kit's local audit harness against current `stats/` and `detect/` sources. It reproduced the Holm result `[0.04, 0.04, 0.06]` instead of `[0.06, 0.003, 0.06]`, McNemar `0.0` for `(550,550)`, null-effect power `0.841887...`, bootstrap singleton exception, and a PASS verdict for one identical binary pair. These are confirmed Phase 1 targets, not production-safe evidence.
- Reviewed the pinned Anthropic skill at `719bc4d770751e89b8937629f83a2f87bcdef070`; Git blob hashes for SKILL.md and its Apache 2.0 license match the kit files. Added a Claude Code project-local copy under `.claude/skills/frontend-design/`; the kit's `.agents/skills/frontend-design/` remains available to this agent. Reviewed Amplicode at `bf19b3c41423a81dd5c2870c407110df846b56b7`; no license file was found and multiple workflows presume JPA/JDBC or Spring MCP, so nothing was copied or installed. The included LLMQ backend skill is retained.
- User requested unused Docker image cleanup. After Testcontainers finished, `docker image prune --all --force` reclaimed 9.188 GB. Images still referenced by containers and volumes were retained.
- Phase 0 gate: PASS. Phase 1 begins with independent known-answer and boundary tests for the reproduced statistical defects. No production source code has yet been changed.

## 2026-12-24 â€” Phase 1 statistical correctness

- Corrected Holm step-down adjustment and input validation, exact two-sided McNemar calculations at large and near-balanced counts, paired binary power and normal-approximation tail handling, and paired bootstrap alpha/order-statistic validation.
- Reworked detector decisions to require paired evidence, Holm-adjusted significance, practical tolerance, and familywise intervals. Underpowered and degenerate evidence remains `INCONCLUSIVE`; binary intervals use a distribution-free Hoeffding bound. Added explicit statistical method, sample count, direction, tolerance, correction and decision fields to metric comparison responses, with nullable defaults for old stored reports.
- Added independent known-answer, boundary, property, and comparison pipeline tests. Targeted backend suite: 71 tests passed. Full backend `mvnw -B verify` on Temurin Java 21: 243 tests passed, zero failures/errors/skips; Docker MongoDB 7 integration and JaCoCo checks passed. Frontend `npm run test:run`: 36 passed; lint exited 0 with the same five warnings seen at baseline; production build passed.
- A first targeted Maven invocation inherited `JAVA_HOME` pointing to Java 25 and failed because JaCoCo 0.8.12 cannot instrument Java 25 classes. Re-running with the installed Temurin Java 21 succeeded. Java 21 is the supported project toolchain; no source workaround was needed.
- Full backend verification regenerated committed visual-review screenshots in `docs/qa/review-evidence`; restored those generated files to the baseline afterwards. No screenshot is claimed as new design evidence.
- Statistical contract: `STATISTICAL-DECISION-RULE.md`. Phase 1 gate: PASS. No unresolved statistical blocker recorded.

## 2026-12-24 â€” Continuous implementation directive

- Owner instruction overrides the earlier stop-after-phase rule: continue through all remaining phases autonomously, run and fix phase gates, record evidence, commit locally, then continue. Stop only after complete verification or a genuine external blocker; continue all independent work while blocked. Do not push or deploy.

## 2026-12-24 â€” Phase 2 execution and security

- Pinned run snapshots to canonical, ordered JSON and schema-versioned HMAC-SHA256 integrity checks. Legacy SHA-256 snapshots retain exact-format verification. Concurrent snapshot creation uses unique insert and validates the winning record.
- Reworked run materialization for concurrent requests with deterministic run-item identifiers and a versioned compare-and-set transition. Added an integration test proving concurrent requests materialize one set. Queue saturation persists FAILED; cancellation checks role and project ownership before touching active jobs; restart recovery verifies snapshots and resumes pending work with at-least-once provider-call semantics.
- Evaluation execution now uses frozen snapshot prompts, provider, model and non-secret parameters. Credential lookup stays project scoped. Added resolved-address checks at socket connection, disabled redirects, removed raw model response persistence, and made latency measurement monotonic.
- Added bounded project-aware request inputs, finite gate policy validation, model parameter allowlists, stable average rank ties, batched comparison scores and default-policy regression alerts. Rate limiting ignores spoofed forwarding headers and bounds process-local buckets. Authentication logout and account switches clear cached project data.
- Updated BOLA test request fixture to be valid under new input limits. Full gate: Temurin Java 21 `backend\\mvnw.cmd -B verify` PASS, 255 tests, zero failures/errors/skips; JaCoCo checks passed. Frontend `npm run test:run` PASS (8 files / 37 tests), `npm run lint` exit 0 (five established warnings), `npm run build` PASS. Docker MongoDB 7 Testcontainers integration tests ran.
- Operational limitations are documented in `EXECUTION-SECURITY-CONTRACT.md`: rate limits are per process, trusted reverse-proxy identity is not configured, key rotation requires snapshot re-signing, and crash recovery may repeat an in-flight provider call. These remain explicit deployment considerations.

## 2026-12-24 â€” Phase 3 design foundation

- Added the supplied paper, surface, ink, forest, emerald, vermilion, slate and rule palette; Georgia display, system sans and monospace roles; subtle noninteractive paper texture and reusable editorial labels/data utilities. Light mode is now the initial theme while explicit dark mode remains supported.
- Rebuilt the authenticated shell around the reference's 248 px deep-forest navigation, project scope label, serif wordmark, ruled top bar and textured paper content canvas. Mobile navigation now has dialog semantics, Escape handling and a contained keyboard focus loop.
- Compared the target composition against the native-size `reference.png` and `screens/03-dashboard.png` during implementation.
- Verification: `npm run build` PASS; `npm run test:run` PASS (8 files / 37 tests); `npm run lint` exit 0 (five established warnings); `npm run test:e2e -- --workers=1 --timeout=60000` PASS (6 tests, including desktop/tablet/mobile landing and reduced-motion checks).

## 2026-12-24 â€” Phase 4 public and authentication

- Replaced the generic public hero with the Radar Atlas masthead, editorial two-column hierarchy, original conceptual SVG radar instrument and engraved dish, anomaly label, replay affordance, numbered four-step evaluation workflow, three product capabilities and owner attribution. Retained the deterministic paired statistical sample with explicit synthetic-data and method limitations.
- Rebuilt login with the same visual identity, return-to-product navigation, accessible labelled email/password fields, password visibility control, safe error copy, secure-access cue and the matching signal-instrument figure. No demo credentials or live provider data are shown.
- Expanded Playwright checks for menu keyboard handling, reduced-motion artwork replay, safe login failures, password visibility, and no horizontal overflow at 320, 360, 375, 390, 768, 1024 and 1440 px. Captured screenshots in `docs/qa/review-evidence/` and inspected desktop and mobile results against the native references.
- Verification: frontend `npm run build` PASS; `npm run test:run` PASS (8 files / 37 tests); `npm run lint` exit 0 with five established warnings; `npm run test:e2e -- --workers=1 --timeout=60000` PASS (6 tests).
## 2026-12-25 — final visual/container evidence checkpoint

Landing spacing and responsive summary were tightened; shared actual-value interval evidence now drives dashboard and comparison rather than a decorative index-based radar. The landing, login, dashboard, comparison, gate and workspace route captures were reviewed in their actual desktop/mobile renders. 62 current screenshots are inventoried in `docs/qa/final-visual-review/README.md`.

Observed residual visual gaps are recorded as FAIL: dashboard layout/chart/activity density and comparison hierarchy/sample density do not closely match their approved references. Synthetic comparison shows only the one item the API returns, while its aggregate reports 24 pairs; it does not invent the missing 23 pairs.

The real built frontend/backend/Mongo local stack and browser login/project/logout passed. Runtime Nginx DNS re-resolution and restart recovery passed on session-owned disposable networks. Backend 272/272, frontend 37/37, Playwright 21/21 and current image scans pass. Native browser zoom/manual accessibility and production-only operational checks remain blocked. Overall release remains BLOCKED.
