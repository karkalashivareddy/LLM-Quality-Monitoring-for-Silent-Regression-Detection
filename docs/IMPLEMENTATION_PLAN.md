# Implementation Plan — LLMQ

> **Status notice (2026-12-11):** The phase/status tables and “known blockers” below are a historical planning snapshot and are superseded by the current source tree. They preserve the original implementation sequence and decisions; do not use them as a current feature inventory or test record. For current routes see [API_CONTRACT.md](API_CONTRACT.md); for current verification and blockers see [docs/qa/IMPLEMENTATION_STATUS.md](qa/IMPLEMENTATION_STATUS.md), [TEST_EXECUTION_REPORT.md](qa/TEST_EXECUTION_REPORT.md), and [RELEASE_READINESS.md](qa/RELEASE_READINESS.md).

## Current Implementation Summary

The repository now contains project-scoped APIs for datasets, prompts, models, runs, comparisons, gates, alerts, and trends; an asynchronous evaluation runner; run snapshots; and paired statistical comparison. The frontend includes the corresponding feature routes. These statements describe source presence, not complete verification of every route or user journey. The current release decision and evidence live in the linked QA reports.

The plan and traceability snapshots below retain their earlier statuses. Several entries such as “not started,” “not implemented,” missing frontend tests, and Docker unavailable are stale relative to current source and recent verification; their original context is intentionally retained for history.

## Historical Phase Status (Superseded)

| Phase | Description | Status | Notes |
|-------|-------------|--------|-------|
| 0 | Repository Discovery & Baseline | **In Progress** | Baseline report being created |
| 1 | Repair Build, Tooling, CI | **Partial** | mvnw executable fixed; frontend lint/typecheck/build pass; backend integration tests blocked (no Docker) |
| 2 | Establish API Contract | **Partial** | Auth/me alias added; project list/create fixed; slug auto-generation; some DTO mismatches remain |
| 3 | Auth, Session Restoration, RBAC | **Partial** | Login/refresh/logout work; session restoration implemented; RBAC on projects; need full endpoint audit |
| 4 | Core Data Model & Versioning | **Partial** | Dataset versioning with SHA-256; prompt versioning; model config; run items; missing: comparisons, gates, alerts, trends persistence |
| 5 | Model Provider Management | **Partial** | MockProvider + OpenAICompatibleProvider; credential encryption (AES-GCM); SSRF guard; need connection test, rotation |
| 6 | Evaluation Execution Pipeline | **Partial** | JobRunnerController/JobRunner rewired; loads real dataset items, model config; executes with retries; emits progress; missing: prompt template rendering, full metric coverage, SSE multiplexing, cancellation hardening |
| 7 | Metrics & LLM-as-Judge | **Partial** | 8 metrics (ExactMatch, Latency, TokenF1, Contains, Regex, JsonSchema, LengthBounds, TokenCost); MetricRegistry auto-registers; LLM-as-Judge pipeline: StructuredJudge/PairwiseJudge/LLMJudge/MockJudge with calibration fixtures (partial in this session) |
| 8 | Statistical Engine | **Complete** | McNemar (exact + CC), Paired Bootstrap, Wilson, Holm-Bonferroni, Power Analysis, RegressionDetector — all unit tested |
| 9 | Comparison Reports, Gates, Alerts, Trends | **Not Started** | API hooks exist but no backend controllers/services/persistence |
| 10 | Complete Frontend Product | **Partial** | Login, project list, run detail pages; missing: dataset/prompt/model management, comparisons, gates, alerts, trends, landing |
| 11 | Observability & Operations | **Partial** | Actuator health; structured logging; security headers; missing: correlation IDs, metrics, traces, resource limits |
| 12 | Testing Strategy | **Partial** | Backend unit tests (stats/detect/arch): 61 pass; integration tests blocked (no Docker); frontend: no test files |
| 13 | Docker, Environment, Deployment | **Not Verified** | Dockerfiles exist; compose has replica set; not built/tested in this environment |
| 14 | Documentation & Evidence | **In Progress** | This document + PROGRESS.md; need ARCHITECTURE.md, API_CONTRACT.md, SECURITY_REVIEW.md, TEST_STRATEGY.md, RELEASE_CHECKLIST.md, KNOWN_LIMITATIONS.md |
| 15 | Performance, Accessibility, Quality | **Not Started** | |
| 16 | Execution Order & Priorities | **Tracked Here** | |

## Historical Traceability Snapshot (Superseded)

| Requirement (from Master Prompt) | Module/Files | Status | Test Evidence | Blocker |
|----------------------------------|--------------|--------|---------------|---------|
| P0: mvnw executable in Git | `backend/mvnw` | **DONE** | `git update-index --chmod=+x` | - |
| P0: React useId hook fix | `frontend/src/components/ui/input.tsx` | **DONE** | `npm run lint` PASS | - |
| P0: Frontend lint/typecheck/build | `frontend/` | **DONE** | lint PASS, tsc PASS, build PASS | - |
| P0: Backend compile | `backend/` | **DONE** | `mvn test-compile` PASS | - |
| P0: Backend unit tests (stats/detect) | `backend/stats/`, `backend/detect/` | **DONE** | 61 tests PASS | - |
| P0: Backend integration tests | `backend/*IntegrationTest` | **BLOCKED** | Requires Docker for Testcontainers | No Docker |
| P1: API contract - auth/me | `MeController`, `client.ts`, `auth.tsx` | **DONE** | `/api/v1/me` and `/api/v1/auth/me` both work | - |
| P1: API contract - project list | `ProjectController.list`, `hooks.ts` | **DONE** | Pageable response with role | - |
| P1: API contract - project create slug | `ProjectController.create`, `ProjectService` | **DONE** | Auto-generates unique slug | - |
| P1: API contract - user DTO shape | `MeController`, `UserResponse` | **PARTIAL** | Returns id, email, role (no name) | Frontend expects name? |
| P1: API contract - pagination format | `normalizePage` in `hooks.ts` | **PARTIAL** | Adapts multiple formats | Backend uses Spring Page |
| P2: Dataset version immutability | `DatasetService.lockVersion` | **DONE** | Boolean locked flag | Need hash verification on load |
| P2: SHA-256 content hash | `DatasetService.computeHash` | **DONE** | SHA-256 with field canonicalization | - |
| P2: Prompt versioning | `Prompt` + `PromptVersion` domain | **PARTIAL** | Domain exists; API not fully wired | - |
| P2: Model config encryption | `EncryptionService`, `ModelConfig` | **DONE** | AES-GCM envelope encryption | Key rotation not implemented |
| P2: SSRF guard | `SSRFGuard` | **DONE** | Blocks private/loopback/metadata | - |
| P3: Evaluation run start | `JobRunnerController.execute` | **DONE** | Loads run, enforces project/dataset-version scope, loads immutable dataset-version items, starts execution (202 Accepted; idempotent for running/terminal runs) | - |
| P3: JobRunner execution | `JobRunner.executeRun` | **DONE** | Uses run's model config (project-scoped), mock provider when provider is mock/missing key, validates base URL with SSRF guard, performs bounded retries (exponential backoff), persists item success/failure, emits progress events; prompt template rendering {{input}} {{expected_output}} {{rubric}} implemented | - |
| P3: SSE progress | `JobRunner.emitProgress`, `JobRunnerController.progress` | **PARTIAL** | Multiple clients can subscribe to live progress stream via `JobRunner.getOrCreateProgressEmitter()`; reconnection support with current state replay; proper cleanup on completion/timeout; single-shot emitter enhanced with multiplexing | - |
| P3: Run cancellation | `JobRunner.cancelRun`, `JobRunnerController.cancel` | **PARTIAL** | Sets cancelled flag; cooperative cancellation in executeRun loop; markCancelled() added to EvalRunService | Race conditions not fully hardened |
| P3: Metric computation | `EvalRunService.completeItem`, `MetricRegistry` | **Partial** | 8 metrics registered (ExactMatch, Latency, TokenF1, Contains, Regex, JsonSchema, LengthBounds, TokenCost); MetricRegistry auto-registers all metrics; metrics receive full MetricInput (prompt, expectedOutput, actualOutput, rubric, latency, tokens) | LLM-as-Judge pipeline not wired end-to-end |
| P3: Run snapshots | `EvalRun` domain | **NOT DONE** | No config snapshot persisted | - |
| P4: McNemar exact test | `McNemarTest.exact` | **DONE** | Unit tests with known answers | - |
| P4: McNemar continuity corrected | `McNemarTest.continuityCorrected` | **DONE** | Unit tests | - |
| P4: Wilson interval | `WilsonInterval.wilson` | **DONE** | Unit tests | - |
| P4: Paired bootstrap | `PairedBootstrap.bootstrapCi` | **DONE** | Unit tests | - |
| P4: Holm-Bonferroni | `HolmBonferroni.adjust` | **DONE** | Unit tests | - |
| P4: Power analysis | `PowerAnalysis.mcNemarPower` | **DONE** | Unit tests | - |
| P4: RegressionDetector | `RegressionDetector.detect` | **DONE** | Unit tests (permissive assertions) | Need exact verdict tests |
| P5: Comparison reports | `ComparisonReport` domain, `comparisonsApi` | **PARTIAL** | Backend CRUD created (ComparisonController, ComparisonService); frontend ComparisonPage exists; full pipeline requires dataset comparison with regression detection | - |
| P5: Quality gates | `GatePolicy` domain, `gatesApi` | **PARTIAL** | Backend CRUD with versioning (GatePolicyController, GatePolicyService); frontend GatePage with create/update/disable; persistence not fully verified without Docker | - |
| P5: Alerts | `Alert` domain, `alertsApi` | **PARTIAL** | Backend Alert list/ack endpoints (AlertController) with project scoping; frontend AlertPage with filter/acknowledged filter; ack tracking wired | - |
| P5: Trends | `TrendPoint` domain, `trendsApi` | **PARTIAL** | Backend TrendController with project scoping and time-bucketed aggregation; frontend TrendPage exists; data recording not verified without Docker | - |
| P6: Frontend - landing page | `frontend/src/pages/` | **NOT DONE** | No landing page | - |
| P6: Frontend - login | `login.tsx` | **DONE** | Works with backend | - |
| P6: Frontend - project list | `projects.tsx` | **DONE** | List + create | - |
| P6: Frontend - project overview | - | **NOT DONE** | - | - |
| P6: Frontend - datasets | - | **NOT DONE** | - | - |
| P6: Frontend - prompts | - | **NOT DONE** | - | - |
| P6: Frontend - models | - | **NOT DONE** | - | - |
| P6: Frontend - run wizard | - | **NOT DONE** | - | - |
| P6: Frontend - live run detail | `run.tsx` | **PARTIAL** | Detail + execute/collar/polling refetch | SSE polling implemented (secondary refetches at 1s/3s after execute); real-time SSE stream not yet wired front-to-back |
| P6: Frontend - run items | - | **NOT DONE** | - | - |
| P6: Frontend - comparisons | - | **NOT DONE** | - | - |
| P6: Frontend - gates | - | **NOT DONE** | - | - |
| P6: Frontend - alerts | - | **NOT DONE** | - | - |
| P6: Frontend - trends | `trend.tsx` | **PARTIAL** | Page exists with Recharts AreaChart; data fetching via useTrends hook; no backend data verified without Docker | - |
| P6: Frontend - integrations | - | **NOT DONE** | - | - |
| P6: Frontend - project settings | - | **NOT DONE** | - | - |

## Historical Known Blockers (Superseded; See Current QA Reports)

1. **No Docker in environment** — Backend integration tests (Testcontainers), Docker builds, compose startup, CI verification cannot run.
2. **Frontend test files missing** — `npm run test:run` exits with "No test files found".
3. **JaCoCo/Java version mismatch** — ArchUnit warns about class file major version 69 (Java 25) but JDK 21 is used; likely a toolchain issue.
4. **SSE not multiplexed** — Current progress endpoint returns single event then completes; not a live stream.
5. **Prompt template rendering not implemented** — JobRunner sends raw input to provider without `{{input}}` substitution.
6. **Comparison/Gate/Alert/Trend backend missing** — Only frontend API hooks exist.

## Historical Next Actions (Superseded)

1. **P0**: Complete baseline docs (this file + ARCHITECTURE.md, API_CONTRACT.md, SECURITY_REVIEW.md, TEST_STRATEGY.md, RELEASE_CHECKLIST.md, KNOWN_LIMITATIONS.md)
2. **P1**: Fix remaining API contract mismatches (user DTO, pagination, field naming)
3. **P2**: Implement prompt template rendering in JobRunner
4. **P3**: Implement live SSE progress stream with reconnection support
5. **P3**: Harden cancellation (interrupt provider calls, clean up)
6. **P3**: Add run configuration snapshots for reproducibility
7. **P4**: Strengthen RegressionDetector tests with exact expected verdicts
8. **P5**: Implement Comparison, Gate, Alert, Trend backend controllers/services/repositories
9. **P6**: Build frontend pages for datasets, prompts, models, comparisons, gates, alerts, trends
10. **P7**: Add correlation IDs, structured logging, metrics
11. **P8**: Write frontend tests; enable integration tests when Docker available
12. **P9**: Verify Docker builds and compose startup

## Commit Strategy
- Small, conventional commits: `type(scope): summary`
- Never force-push; never commit secrets
- One phase at a time; run phase gate; update PROGRESS.md
