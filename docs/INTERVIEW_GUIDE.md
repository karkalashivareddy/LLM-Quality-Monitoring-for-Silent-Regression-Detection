# LLMQ engineering interview guide

Use these answers as a source map, not as a script. The claims below describe the current implementation and its documented limitations. Read the linked code before presenting design details.

## Product and evaluation

### Why build LLMQ, and what is a silent regression?

LLM behavior can worsen after a model, prompt or configuration changes without a runtime error. LLMQ stores evaluation runs and compares a candidate against a baseline on the same dataset items, so a quality change can be inspected before a release decision. It is a monitoring aid, not a guarantee of model safety. See `backend/src/main/java/com/klef/llmq/backend/service/ComparisonService.java` and `docs/METHODOLOGY.md`.

### Why pair observations instead of comparing two averages?

Pairing holds the dataset item constant. That removes some item-to-item difficulty variation and preserves whether the candidate changed the outcome on each case. The comparison and evidence endpoint use stable dataset-item identifiers. See `ComparisonService.java`, `api/ComparisonController.java`, and `api/ComparisonEvidenceControllerTest.java`.

### How are observations paired, including across pages?

The report evidence endpoint joins run items by dataset-item ID, validates the requested report, runs and project scope, then applies pagination to the matched evidence. It reports missing and invalid evidence separately. The endpoint currently loads the bounded run-item sets before pairing in application memory; it does not use a database-side aggregation. See `backend/src/main/java/com/klef/llmq/backend/api/ComparisonController.java` and `backend/src/main/java/com/klef/llmq/backend/api/ComparisonEvidenceControllerTest.java`.

### How do metric direction and effect size affect interpretation?

The displayed effect is candidate minus baseline. A negative change is adverse for a higher-is-better metric; a positive change is adverse for a lower-is-better metric. The detector combines direction with uncertainty and configured practical tolerance. See `backend/src/main/java/com/klef/llmq/backend/detect/RegressionDetector.java` and `docs/METHODOLOGY.md`.

### How are missing values and low sample sizes handled?

An item without valid scores on both sides cannot form a pair. Missing and invalid evidence is reported; it is not filled from aggregate values. Where the configured evidence is inadequate or uncertainty does not resolve the decision, the result can remain inconclusive. See `ComparisonController.java`, `RegressionDetector.java`, and the paired-evidence tests.

### What statistical methods are implemented?

Binary paired outcomes use the exact conditional McNemar test and a Bonferroni-adjusted Tango paired score interval. Continuous paired differences use a seeded sign-flip permutation test and seeded paired bootstrap interval. Configured multiple metrics use Holm adjustment, and interval alpha is divided across the metric family. The Tango interval is asymptotic and showed small-sample undercoverage in seeded simulation. Continuous `PASS` now needs at least 100 non-degenerate pairs; this is a conservative screening floor, not a universal coverage guarantee. The details and limits are in `docs/METHODOLOGY.md`, `backend/src/main/java/com/klef/llmq/backend/stats/`, and `RegressionDetector.java`.

### How is a quality gate different from statistical significance?

A test result is only one input. The decision also considers metric direction, practical tolerance, uncertainty and evidence adequacy. Statistical non-significance is not proof of equality, and a passing configured gate is not a universal safety guarantee. See `backend/src/main/java/com/klef/llmq/backend/detect/RegressionDetector.java` and `docs/adr/ADR-0003-statistics.md`.

## Architecture and operations

### Why Spring Boot and MongoDB?

Spring Boot provides the HTTP, validation, security, dependency-injection and Spring Data pieces used by this single backend service. MongoDB stores project-scoped documents, run snapshots and item-level results; the supported local Compose configuration uses a replica set for transaction-capable workflows. These are project choices, not claims that either technology is universally best. See `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, and `docs/adr/ADR-0005-mongodb.md`.

### How does a run execute and persist?

An authorized user creates and starts a run. The bounded in-process runner records its snapshot and run items, invokes a provider adapter, persists item outputs and metric scores, and emits progress events. Successful completion can produce trend observations. The current executor is not a distributed queue and does not provide multi-instance job coordination. See `backend/src/main/java/com/klef/llmq/backend/executor/JobRunner.java`, `backend/src/main/java/com/klef/llmq/backend/service/EvalRunService.java`, and `docs/ARCHITECTURE.md`.

### What happens when a provider fails?

The run records execution state and error handling through the executor/service path; provider calls have configured limits and errors are not converted into successful scores. The mock provider is deterministic for local verification. Live provider behavior was not required for the local acceptance workflow. Inspect `backend/src/main/java/com/klef/llmq/backend/provider/`, `executor/JobRunner.java`, and the provider tests before describing a specific retry or timeout policy.

### How does authentication and project authorization work?

The application uses password-based login, short-lived access tokens and an HttpOnly refresh cookie with refresh handling. Project routes check project membership and role; selected BOLA tests exercise cross-project denial. Do not claim every endpoint has had a complete external security audit. See `backend/src/main/java/com/klef/llmq/backend/security/`, API controllers, `docs/API_CONTRACT.md`, and `docs/THREAT_MODEL.md`.

### How are provider credentials protected?

Model configuration accepts a write-only credential and encrypts it before persistence. API response records omit the secret. Do not put secrets into free-form model parameters or snapshots. Key rotation and audit/migration of any legacy persisted credential are documented limitations. See `backend/src/main/java/com/klef/llmq/backend/service/ModelConfigService.java`, crypto configuration and `docs/THREAT_MODEL.md`.

### How does pagination work, and what are its limits?

Collections and selectors use server paging where implemented; paired evidence is paginated after identity matching. Dataset version item requests validate a maximum of 5,000 entries, which also bounds the current in-memory comparison join. The project does not claim distributed-scale query behavior. See the relevant API controllers/repositories and `docs/API_CONTRACT.md`.

## Verification, trade-offs and next steps

### How was correctness verified?

Use the revision-specific results in `docs/VERIFICATION.md`. The latest local Java 21 backend verification completed with 299 tests, zero failures/errors/skips, and JaCoCo checks met. Frontend unit tests, lint/build, fixture-backed Playwright checks and a deterministic local API-backed evaluation workflow have separate evidence. Do not describe fixture-backed checks as backend integration or external-provider measurements. Full Firefox/WebKit workspace coverage and Linux visual baselines remain separate open gates.

### What are the main scaling limitations?

Evaluation work is bounded and runs in-process; rate limiting is process-local; comparison evidence currently reads bounded run-item sets into memory before matching; and Mongo query/index behavior should be profiled with production-like data. A distributed queue and multi-instance coordination are not implemented. See `docs/ARCHITECTURE.md` and `docs/DATABASE.md`.

### What would you improve next?

First complete the final clean-checkout and browser matrix, then profile comparison and trend queries at the supported dataset bounds. If larger datasets become a requirement, move pairing/counting to a carefully tested database query or streaming strategy while retaining pair-before-page semantics. Add broader route-level authorization coverage and complete human accessibility review before making stronger release claims.

### Why the Radar Atlas interface?

The interface uses an observatory and evidence-notebook visual language to make baseline/candidate comparison, uncertainty and monitoring feel connected. The design is intended to explain the workflow, while actual values and statuses come from application data. See `docs/radar-atlas/DESIGN-SPEC.md` and current capture limits in `docs/VERIFICATION.md`.

## Source map

- API and roles: `docs/API_CONTRACT.md`
- Architecture and execution flow: `docs/ARCHITECTURE.md`
- Database: `docs/DATABASE.md`
- Statistical methods: `docs/METHODOLOGY.md`
- Security evidence: `docs/THREAT_MODEL.md` and `docs/THREAT_MODEL.md`
- Current release evidence and limitations: `docs/VERIFICATION.md`
