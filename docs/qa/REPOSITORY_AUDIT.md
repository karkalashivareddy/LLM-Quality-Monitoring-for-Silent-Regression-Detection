# Repository Audit — 2026-12-11

## Scope and baseline

This audit was performed against the existing `main` worktree. At inspection time the worktree contained 61 modified tracked files and numerous untracked implementation/docs files; no changes were reset, stashed, or discarded. Existing staged state was absent. Recent commits were CI/repository setup fixes (`1fab4e1`, `ee2533c`, `289d258`, `249814a`, `c3a3541`). The changes in the worktree predated this audit, so attribution is separated from corrections made during this pass.

The repository is a Spring Boot 3.3.7 / Java 21 backend with MongoDB and a React 19 / TypeScript / Vite frontend. Docker Compose and Testcontainers configuration are present. Root `AGENTS.md` rules and the owner-provided instructions were applied. The attached screenshot was used as the visual reference: dark indigo navigation, lavender-white canvas, purple accent, editorial serif display type, compact policy table, rule builder and evidence-driven readiness panels.

## Prioritized defects and current disposition

| Priority | Finding observed in working tree | Correction made / evidence | Remaining status |
|---|---|---|---|
| P0 | Model provider keys crossed the API boundary as “encrypted” input and could be persisted in clear form; judge path consumed stored value directly. | API request now accepts write-only `apiKey`; service encrypts with `EncryptionService`; response DTO omits key; judge decrypts only at use. | Legacy records are not migrated by this pass; production data migration and key rotation need explicit rollout. |
| P0 | Comparison statistics used aggregate pass counts for McNemar and did not reliably preserve matched samples or metric direction. | Comparison service now requires completed, same-project runs, compatible dataset-version item sets and paired scores; passes row-per-case pairs to the pure detector. Detector applies metric direction and Holm-adjusted paired tests. Mock-backed evaluation/comparison/gate integration test passes. | Scientific validation is improved; broader simulation/property coverage remains desirable. |
| P0 | Run endpoints accepted caller-supplied item results/completion evidence, allowing manufactured evaluation evidence. | Removed direct start/complete/fail evidence injection endpoints; run creation checks project ownership for dataset version, prompt and model. | Exercise the complete asynchronous lifecycle in end-to-end tests. |
| P1 | Missing provider config or credentials could silently switch execution to Mock and produce apparently successful results. | Missing/invalid configuration now fails the run instead of returning mock success. | Provider-specific timeout/retry and failure-injection integration tests remain. |
| P1 | Evaluation items did not carry expected output/rubric; metric exceptions could be swallowed and leave a success-shaped run. | Run items now retain expected output/rubric; metrics are computed from those values; non-finite/no-metric/error cases fail rather than silently disappearing. | Full end-to-end test of prompt/model/output/metric persistence not run. |
| P1 | Dataset identity used weak `String.hashCode()` and did not verify loaded version content. | Dataset hash uses canonical SHA-256 representation and load paths verify count/hash. Stable canonicalization, tampering and BOLA service tests pass. | Continue testing unusual JSON values and migration behavior. |
| P1 | Gate policy toggles and role restrictions were incomplete. | Added explicit enable path and ADMIN/EDITOR controls; frontend exposes functional toggle. Targeted gate/model controller tests pass. | Continue cross-project authorization checks across remaining routes. |
| P1 | The frontend shell lacked full navigation; the Quality Gates page did not resemble the supplied reference. | Persistent responsive navigation and lavender/purple gate workspace with real policy counts, recent linked comparisons and an evidence-derived readiness panel. | Browser, mobile and accessibility audits are not completed; other routes need visual review. |
| P2 | Rate-limit filter wiring was invalid under Spring bean construction and source had a UTF-8 BOM. | Removed BOM and constructed filter through configuration-bound bean parameters. | In-memory rate limit remains single-instance and proxy identity handling needs deployment-specific review. |
| P2 | JaCoCo plugin package filter used invalid XML configuration. | Replaced `<pattern>` with `<includes><include>…`; `verify` now enforces the coverage threshold. | Resolved: final line coverage is 86.59% (2,879/3,325), above the configured 80% minimum. |

## Worktree contents

This audit did not replace the repository. Relevant edited areas include API controllers, security/configuration, detector and comparison services, dataset/run/model services, job runner, DTO/domain entities, frontend shell/API hooks/pages and `docs/PROGRESS.md`. New working-tree files include snapshot/judge/alert/trend implementations, model UI components and reports. See `git status --short` and `git diff --stat` for the full user worktree inventory. One untracked `backend/test-output.txt` contains a failed shell invocation message; it was inspected and left untouched.

## Verification and assessment

The final full backend run executed 219 tests with 0 failures, errors or skips. Maven `verify` passed JaCoCo at 86.59% line coverage. Frontend tests (8), type-check, lint and production build passed; initial JS chunk is 384.73 kB. npm audit reported 0 vulnerabilities. Isolated Compose build/start passed with MongoDB replica-set initialization, healthy backend and frontend, HTTP 200 SPA fallback, and frontend user `nginx`. The mock-provider integration test exercised run execution, snapshot, comparison, gate evaluation, alert and trend persistence.

The worktree is not release-ready. Browser/mobile/accessibility review, production security operations and backend image scanning remain unverified. Docker Scout reports 0 critical and 2 high vulnerabilities for the frontend image after package updates; its policy fails. The API contract and architecture documents were reconciled to source, but every endpoint was not exercised. No claim is made that every route or deployment concern has been verified.
