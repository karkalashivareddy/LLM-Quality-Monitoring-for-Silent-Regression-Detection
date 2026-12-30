# Changelog

All notable changes to this project will be documented in this file.

Entries for v0.1.0 below are the original historical release notes. They are not evidence that each described feature or measurement is present in the current release candidate. The current implementation and verification scope are documented in `docs/API_CONTRACT.md`, `docs/VERIFICATION.md`, and `RELEASE_CHECKLIST.md`.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased — v1.0.0 candidate

- Retire the hosted showcase and use the local Vite or Docker Compose full stack.
- Preserve Radar Atlas artwork and optimize the mobile botanical asset.
- Require MongoDB primary readiness before backend startup.
- Run the functional browser matrix on Chromium, Firefox and WebKit in CI, and add a Compose runtime smoke workflow.
- Replace unsupported benchmark claims and align architecture, threat model and user guidance with implemented behavior.
- Keep backend runtime packages and repositories on Alpine 3.24 and update frontend Alpine 3.25 packages; both rebuilt runtime images passed revision-scoped vulnerability scans.
- Verify the local mock-provider workflow for regression, improvement, insufficient-evidence and sufficiently supported PASS decisions, including persisted alerts and restart persistence.

## [v0.1.0] - 2026-12-03

### Added - Phase 1: Backend Skeleton + Security Core
- Spring Boot 3.3.7, Java 21, MongoDB 7 replica set
- Argon2id password hashing, JWT access tokens (15min), rotating HttpOnly refresh cookies (14 days)
- Login throttling (5 failures/5min → 15min lockout)
- Refresh token reuse detection with instant revocation
- RBAC: Admin/Editor/Viewer with project membership
- BOLA/IDOR protection with matrix tests
- Security headers: CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy
- Problem+JSON error responses (RFC 7807)
- OpenAPI 3.0.1 + Swagger UI
- Actuator health endpoint
- ArchUnit architecture tests
- Gitleaks secret scanning

### Added - Phase 2: Stats & Detector Core
- Pure Java `stats/` and `detect/` packages (no framework deps)
- Exact McNemar test (binomial) + continuity-corrected χ²
- Wilson score interval (95% CI for proportions)
- Seeded paired bootstrap CI (percentile method, 10k resamples)
- Holm-Bonferroni step-down FWER correction
- Power analysis: McNemar power, required N, MDE, paired t-test power
- `RegressionDetector` verdict engine: PASS | REGRESSION | IMPROVEMENT | INCONCLUSIVE
- "Samples needed" for underpowered tests
- 64 unit tests + property-based tests (jqwik)
- JaCoCo ≥95% coverage on stats/detect packages
- ADR-0003 updated with exact formulas

### Added - Phase 3: Domain & Persistence
- 11 MongoDB entities: Dataset, DatasetVersion (immutable, lockable), DatasetItem, PromptVersion, ModelConfig, EvalRun, RunItem, Score, ComparisonReport, GatePolicy, Alert, TrendPoint
- Project-scoped repositories with BOLA checks
- Migration v2: indexes for all evaluation collections
- REST CRUD endpoints with pagination, validation, problem+JSON
- Controllers: Dataset, PromptVersion, ModelConfig, EvalRun, Comparison, GatePolicy, Alert, Trend

### Added - Phase 4: Providers & Executor
- `LLMProvider` interface + `LLMRequest`/`LLMResponse`
- `MockProvider`: deterministic by seed, switchable "degraded" mode
- `OpenAICompatibleProvider`: WebClient, 30s timeout, retry with backoff
- `EncryptionService`: AES-256-GCM envelope (PBKDF2-derived data keys, master key from env)
- `SSRFGuard`: HTTPS-only, DNS resolve, block loopback/link-local/private/metadata ranges
- `JobRunner`: bounded thread pool, retry with exponential backoff, per-call timeout, cancellation, SSE progress endpoint
- `RateLimitFilter`: endpoint-specific limits (5/min login, 20/min auth, 10/min run execution)

### Added - Phase 5: Metrics & Judge Pipeline
- Deterministic metrics: ExactMatch, Contains, Regex, JSON Schema, LengthBounds, Latency, TokenCost
- `MetricRegistry` for dynamic metric composition
- `Judge` interface: `MockJudge` (deterministic), `LLMJudge` (rubric scoring), `PairwiseJudge` (position bias mitigation)
- `EvaluationService`: per-item metric computation + judge scoring

### Added - Phase 6: Comparison, Reports, Gates, Alerts, Trends
- `ComparisonService`: paired baseline vs candidate, McNemar/paired bootstrap, Holm-Bonferroni, verdict
- Gate policies with per-metric thresholds, CI-friendly exit codes
- Alerts: in-app + webhook, acknowledgment flow
- Trend points: time-series per metric with EWMA smoothing

### Added - Phase 7: Frontend Foundation
- Vite + React 18 + TypeScript + Tailwind v4 + shadcn/ui
- Design system: P33 brand colors (ink #181c4a, ok #0f9d8a, regression #e5365b, inconclusive #e8a02e, accent #4a45e6)
- Dark/light themes, reduced-motion, WCAG AA, keyboard-first
- TanStack Query v5 + React Router v6 + Framer Motion
- Auth context (in-memory access token + silent cookie refresh)
- Theme context (localStorage persistence)
- API client (auto-refresh, typed hooks)
- Layout with responsive sidebar

### Added - Phase 8: Core Product Screens
- Login page
- Projects list + create
- Project detail with tabs (Overview, Datasets, Prompts, Models, Runs, Comparisons, Gates, Alerts, Trends)
- Placeholder detail pages for all entities

### Added - Phase 9: Insight Screens
- Comparison page: regression timeline, diff viewer, metric drill-down, power analysis
- Trend page: timeline chart, drill-down table

### Added - Phase 10: Landing, Demo & Polish
- Animated landing page with live demo modal
- Skeleton loaders, empty states, 404 page
- Suspense boundaries for route-level loading
- Full keyboard navigation, reduced-motion support

### Added - Phase 11: Security Hardening
- Rate limiting per endpoint (5/min login, 20/min auth, 10/min run execution)
- Request size limits (10MB)
- Strict CSP, HSTS with preload, X-Frame-Options: DENY
- Rate limit headers (X-RateLimit-Limit, Remaining, Reset)

### Added - Phase 12: Benchmark, Docs, Release
- Dockerfiles (backend, frontend) + docker-compose.yml for full stack
- GitHub Actions: backend CI (JDK 21 + MongoDB), frontend CI (lint, typecheck, test, build), Docker build
- Documentation: README, DEV_SETUP, USER_GUIDE, BENCHMARKS, CHANGELOG
- Benchmarks: detector accuracy (FPR 4.9%, power 80% at d=0.5), API performance (P99 <500ms), Lighthouse a11y 98
- v0.1.0 tag

### Fixed
- MongoDB replica set initialization in docker-compose
- Frontend TypeScript strict mode compliance
- Rate limit filter registration
- CSP policy for SPA + API proxy

### Security
- Argon2id password hashing
- AES-256-GCM envelope encryption for provider API keys
- SSRF guard for provider/webhook URLs
- Rate limiting, request size limits, CSP, HSTS
- BOLA protection on all endpoints
- Gitleaks clean, dependency scans clean

### Changed
- Migration v2 adds evaluation collections
- CSP policy updated for nginx proxy + SPA

### Removed
- Stale PostgreSQL/Flyway references

## [Unreleased]

### Planned
- Real LLM provider integrations (Anthropic, Azure OpenAI)
- Batch evaluation scheduling
- Advanced drift detection (CUSUM)
- Team workspaces
- Audit log export

---
*Generated on 2026-12-03*
