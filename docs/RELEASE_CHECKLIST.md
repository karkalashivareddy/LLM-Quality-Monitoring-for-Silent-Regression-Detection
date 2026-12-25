# Release Checklist — LLMQ

> **Current status (2026-12-11): BLOCKED.** This is a prospective checklist for a release candidate, not a claim that every listed gate has passed. The latest recorded run reports 219 backend tests passing and 86.59% line coverage, but production image scanning, browser/accessibility review, backend image scanning, and key operations remain open. See [RELEASE_READINESS.md](qa/RELEASE_READINESS.md), [TEST_EXECUTION_REPORT.md](qa/TEST_EXECUTION_REPORT.md), [SECURITY_AUDIT.md](qa/SECURITY_AUDIT.md), and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for current evidence and status.

## Scope notes

The current API does not implement public account registration, CSV/JSON dataset import, prompt diff/history views, a CI gate CLI or exit-code helper, or webhook/email alert delivery. The model test endpoint only exercises the mock provider; live provider connectivity is disabled there. Do not treat these capabilities as current release features. If they become release requirements, add implementation and verification before checking the related gate.

## Pre-release gates

Re-run applicable gates against the exact release candidate. Check a box only after recording the command or review evidence.

### Build and deployment

- [ ] Backend `mvn -B verify` passes, including the configured JaCoCo minimum and all integration tests.
- [ ] Frontend Node 22 lint, TypeScript type-check, unit tests, production build, and dependency audit pass.
- [ ] GitHub Actions workflows pass on the release candidate.
- [ ] Backend and frontend container images build from the reviewed Dockerfiles.
- [ ] Image vulnerability and policy scans complete; findings are resolved or documented with an explicit risk decision.
- [ ] Docker Compose starts MongoDB, replica-set initialization, backend, and frontend; health checks pass.
- [ ] Mongo migrations apply to a clean database and a representative prior-version database; rollback/recovery procedure is documented.

### Product workflows

- [ ] **Authentication:** Sign in using a provisioned account; refresh session; log out; verify expired/revoked session behavior. Public registration is not an API workflow.
- [ ] **Projects:** Create (with and without slug), list, view, update, manage members, and delete with the intended project roles.
- [ ] **Datasets:** Create dataset, create and lock versions, retrieve paginated items, verify integrity hash, and verify VIEWER cannot write. CSV/JSON import is not implemented.
- [ ] **Prompts:** Create, list, retrieve, delete, and verify template substitution in an evaluation. Prompt diff/history UI is not implemented.
- [ ] **Models:** Create/update/delete mock and configured model records; verify API-key write-only behavior and encrypted persistence. Confirm model test endpoint only tests mock providers; live connectivity remains disabled there.
- [ ] **Runs:** Create from same-project dataset/prompt/model references; execute; observe SSE progress; inspect persisted items and metric scores; test cancellation and partial failure handling.
- [ ] **Comparisons:** Compare completed baseline/candidate runs on the same dataset version; verify item pairing, directionality, confidence intervals, adjusted p-values, sample requirements, verdict explanations, and inconclusive behavior.
- [ ] **Quality gates:** Create/update/enable/disable a policy and verify comparison processing uses the selected policy. There is no separate gate-decision API or CI exit-code/CLI helper.
- [ ] **Alerts:** Verify comparison-driven in-app alert generation, filtering, severity and acknowledgment. Webhook/email delivery is not implemented.
- [ ] **Trends:** Verify persisted run metric points, chronological order, pagination, and optional exact `metricName` filter. Model/prompt/dataset trend filters are not exposed by the current API.
- [ ] **Authorization:** Exercise ADMIN, EDITOR, and VIEWER boundaries across every changed route, including cross-project reads/writes and direct API requests.
- [ ] **UI:** Exercise all implemented routes at desktop, tablet and mobile widths; verify loading, empty, error, and success states.

### Security and privacy

- [ ] Secret scan is clean; `.env.example` contains placeholders only.
- [ ] Production `JWT_SECRET` and `CRYPTO_MASTER_KEY` are supplied through the approved secret store and validated at startup.
- [ ] Legacy provider credentials are identified and migrated or rotated before deployment; master-key backup, rotation, recovery, and rollback are rehearsed.
- [ ] Provider API keys remain write-only, encrypted at rest, absent from snapshots/logs/errors, and never included in free-form model parameters.
- [ ] SSRF defenses are tested against private/reserved IPv4/IPv6, DNS rebinding, redirects, and the production DNS/proxy topology.
- [ ] Rate limits, CORS origins, cookie `Secure` behavior, HSTS/CSP and other headers match the production topology.
- [ ] Project-level BOLA tests cover every resource class and all changed endpoints.
- [ ] Audit records and correlation IDs are verified across authentication and asynchronous run execution; retention is configured.

### Statistical correctness

- [ ] McNemar and Wilson methods pass known-answer and boundary fixtures.
- [ ] Continuous metric bootstrap resamples paired observations; deterministic seeds reproduce results.
- [ ] Holm correction, effect size/practical tolerance, confidence intervals, power and minimum sample handling are verified.
- [ ] Missing, invalid, failed and incomplete paired observations cannot be silently dropped into a passing result.
- [ ] Metric direction (higher/lower is better) and all four verdicts (PASS, REGRESSION, IMPROVEMENT, INCONCLUSIVE) have exact expected tests and explainable reasons.
- [ ] Comparisons reject incompatible runs and gate results never pass when required evidence is unavailable.

### Performance, accessibility, and observability

- [ ] API and executor load/resource tests meet deployment targets; MongoDB query plans use intended indexes.
- [ ] Frontend chunk sizes and chart rendering meet the release performance budget.
- [ ] Keyboard-only navigation, visible focus, contrast, accessible labels, reduced motion, screen-reader status announcements, and non-color status cues are reviewed against WCAG 2.2 AA.
- [ ] Genuine desktop/mobile screenshots are captured from the running application; no mockup is represented as runtime evidence.
- [ ] Health, readiness, logs, metrics (if configured), graceful shutdown, backup/restore, and operational alerts are verified.

### Documentation

- [ ] README setup/features reflect current source and runtime versions.
- [ ] API contract matches controller mappings, roles, DTO fields, statuses and pagination.
- [ ] Architecture, security review, known limitations, and QA reports reflect the release candidate.
- [ ] Release notes/changelog list verified changes and remaining limitations.

## Current blocker register

This table reflects the latest recorded QA/security evidence; owners and ETAs are intentionally unassigned here.

| Blocker | Severity | Current evidence / action |
|---|---|---|
| Frontend runtime image scan | High | Docker Scout reports 2 high-severity findings (`busybox`, `musl`), 0 critical; resolve or record an explicit risk acceptance and rescan. |
| Backend image scan | High | Scan was blocked during indexing; obtain a completed scan before release. |
| Browser and accessibility review | High | No browser screenshot, responsive, keyboard, reduced-motion, screen-reader or WCAG evidence captured; execute and record review. |
| Production credential lifecycle | High | Legacy provider-key migration and master-key rotation/recovery are not implemented or rehearsed. |
| Provider SSRF deployment behavior | High | DNS rebinding and production resolver/proxy interactions remain unverified. |
| Authorization/lifecycle coverage | Medium | Tests cover selected boundaries; expand cross-project role coverage and cancellation/failure race tests to all changed routes. |
| Frontend lint warnings | Low | Five warnings remain; clean them up or document accepted items before release. |

## Release process (prospective)

1. Freeze a reviewed release candidate and record its commit identifier.
2. Run the gates above and attach genuine command/test/scan/browser evidence.
3. Update version and release notes after approval; never commit production secrets.
4. Build/tag images, deploy to the target environment, and perform the smoke workflow.
5. Confirm rollback and database recovery steps before production traffic.

## Post-release checks

- [ ] Monitor error rates, latency, run execution failures and resource usage.
- [ ] Verify in-app alert creation and acknowledgment. External delivery is out of scope until implemented.
- [ ] Check migration, backup, retention and key-management health.
- [ ] Update documentation when production behavior differs from the verified release candidate.

## Current verification addendum — 2026-12-25

The current local verification supersedes historical gate rows above. The backend gate passes 264 tests with coverage thresholds met; frontend unit/build/lint/audit pass; the clean E2E run passes 21/21 across three browsers. The frontend container scan is clear. The backend Scout scan still reports 7 critical / 4 high; advisory conditions, source-path review, compatible upgrades, mitigations and unsupported Boot/JJWT fixes are recorded in `docs/radar-atlas/TOOLING-AND-LICENSE-REVIEW.md`. Release remains blocked pending public dependency fixes or a supported stack decision, genuine 200% browser zoom evidence, and production DNS/proxy plus secret/key operational checks. See `docs/qa/RELEASE_READINESS.md` for current gate statuses and `docs/PROGRESS.md` for command evidence. No finding was suppressed and no production secret was accessed.

Final UI evidence update: the mobile gate metric table clipping found during refreshed screenshot review was replaced by labelled mobile cards. The focused Chromium/Firefox/WebKit workspace sweep passed 3/3 and the complete final UI suite passed 21/21. Latest mobile gate evidence is `docs/qa/review-evidence/gate-final-mobile-375x812.png`. Native 200% browser zoom and backend Scout release policy remain open blockers.
