# PLAN — P33 LLM Quality Monitoring for Silent Regression Detection

> **Status:** Phase 0 approval pending owner review; Phase 1 implementation and gate evidence are recorded in `docs/PROGRESS.md`. No application code for Phases 2+.
> **Date:** 2026-12-03
> **Team:** Team 6 — DAKUR MANOJ KUMAR (2520030040), KARKALA SHIVA REDDY (2520030105)

## 1. Objective

Build a production-quality, end-to-end LLM quality-monitoring platform that detects **silent regressions**: quality degradations that do not appear in uptime/HTTP/error-count monitoring. The system must provide versioned eval runs, paired statistical regression detection, quality+latency+cost gates, judge calibration/bias diagnostics, config-diff attribution, evaluation freshness monitoring, and a reproducible detector benchmark.

## 2. Scope (MVP v0.1.0)

### In scope
- Project-scoped auth (Argon2id, RBAC, project membership, BOLA-tested).
- Versioned datasets/prompts/model configs/judge configs/pricing with immutable snapshots.
- Eval runs via MockProvider (default), optional OpenAI-compatible/Anthropic adapters.
- Deterministic + judge metrics; claim-decomposition faithfulness.
- Paired regression detector: McNemar exact, paired bootstrap CI, Wilson, Holm, INCONCLUSIVE, power/MDE.
- Config-diff attribution, case flips, bisect suggestions.
- Trends (EWMA/CUSUM), freshness alerts, webhook alerts, CI gate endpoint/helper.
- React/TS dark-first UI with required screens and motion/accessibility bar.
- Security Tier 1 + Tier 2, Tier 3 where feasible.
- Docker Compose, CI workflows, detector benchmark, honest docs.

### Out of scope for v0.1.0 (tracked in BACKLOG)
- Multi-tenant SaaS billing/org management beyond project membership.
- External queue/broker workers (JobRunner seam only).
- KMS/HSM integration (env key-version envelope only in MVP).
- Full production SSO/OIDC.
- Real-time collaborative editing.

## 3. Non-Negotiable Constraints

- Truthful docs only; no invented results/screenshots/benchmarks.
- Zero paid keys required; MockProvider enables full offline demo.
- No secrets in git; `.env.example` only.
- `stats/` and `detect/` pure (no Spring or persistence framework), heavily tested.
- Never flag regression from raw deltas; use paired stats + CIs + Holm + INCONCLUSIVE.
- Model outputs/evidence are untrusted; never rendered as HTML; judge has no tools.
- All data access project-scoped and BOLA-tested.
- Small conventional commits; phase gates green before moving on.

## 4. Phase Plan and Estimates (two-person student team)

Estimates assume ~15-20 focused hours/week per person (30-40 team-hours/week), parallelized by backend/frontend where possible. Calendar weeks are elapsed.

| Phase | Focus | Primary owner | Support | Team-hours | Elapsed |
|---|---|---:|---:|---:|---:|
| 0 | Plan/foundations/docs | Both | - | 12-16 | 2-3 days |
| 1 | Backend skeleton + security core (MongoDB 7) | Backend lead | Frontend/devops review | 28-36 | 1 week |
| 2 | Stats & detector core (pure) | Backend lead | Both review | 24-32 | 1 week |
| 3 | Domain/persistence/eval schema | Backend lead | Frontend API review | 28-36 | 1 week |
| 4 | Providers & executor | Backend lead | Devops | 28-36 | 1 week |
| 5 | Metrics & judge pipeline | Backend lead | Both | 32-40 | 1-1.5 weeks |
| 6 | Compare/reports/gates/alerts/trends | Backend lead | Frontend | 28-36 | 1 week |
| 7 | Frontend foundation/design system | Frontend lead | Backend API | 28-36 | 1 week |
| 8 | Core product screens | Frontend lead | Backend | 32-40 | 1-1.5 weeks |
| 9 | Insight screens | Frontend lead | Backend | 32-40 | 1-1.5 weeks |
| 10 | Landing/demo/polish/perf | Both | - | 20-28 | 4-5 days |
| 11 | Security hardening/verification | Both | - | 20-28 | 4-5 days |
| 12 | Benchmark/docs/release | Both | - | 20-28 | 4-5 days |
| **Total** | | | | **332-432** | **~11-14 weeks** |

> Estimates are planning assumptions, not commitments. Phase gates may extend timelines when defects/security issues are found.

## 5. Milestones & Deliverables

| Milestone | Exit artifact | Gate |
|---|---|---|
| M0 Planning approved | Phase 0 docs + ADRs + threat model | User approval |
| M1 Secure API skeleton | Auth/RBAC/BOLA/OpenAPI/health | `mvn verify`, BOLA tests, headers, gitleaks |
| M2 Statistical core | `stats/`+`detect/` pure libs | >=95% coverage, fixtures, property tests, ArchUnit |
| M3 Eval domain | Migrations/entities/repos/import | Testcontainers from empty DB |
| M4 Runnable evals | MockProvider runs, SSE, resume, budget | E2E API run, resume/budget tests |
| M5 Metrics/judge | Deterministic+judge+calibration+injection suite | Metric/calibration/injection tests green |
| M6 Regression product | Compare/report/gate/alerts/trends | Seeded FAIL, A/A PASS, tiny-n INCONCLUSIVE |
| M7-9 UI complete | All required screens, a11y, keyboard | lint/typecheck/test/build, Playwright, axe |
| M10-11 Hardened demo | Landing/demo/polish/security verification | Perf/a11y budgets, security checklist |
| M12 Release | Benchmark, verified README/screenshots, v0.1.0 | Fresh-clone docker compose smoke test |

## 6. Demo Storyline (synthetic, labelled)

**Title:** "The Helpful Rewrite That Quietly Broke Trust"

1. **Baseline (Prompt v1, healthy):** Run full synthetic dataset on MockProvider profile `baseline`. Dashboard shows PASS vs pinned baseline, stable faithfulness, normal cost/latency.
2. **Change (Prompt v2):** "shorter, more helpful tone" rewrite. Latency and error rate remain flat; correctness similar; faithfulness drops ~9 pp; verbosity/cost inflates ~24%.
3. **Detection:** Compare v2 vs v1. Detector reports **FAIL** on faithfulness (paired test, CI excludes 0, Holm-adjusted), WARN/FAIL on cost gate depending policy; latency gate PASS. Case flips show unsupported claims. Attribution ranks prompt change as high-confidence suspect.
4. **Fix (Prompt v3):** Prompt revised for grounded brevity. Re-run compare against baseline; returns **PASS/WARN-resolved**. Promote v3 baseline after review.
5. **Freshness:** Show scheduled run freshness indicator and alert rule configuration.

All demo data, labels, and outputs are **synthetic** and visibly labelled.

## 7. Risk Register

| ID | Risk | Likelihood | Impact | Mitigation | Owner | Trigger |
|----|------|-----------:|-------:|------------|-------|---------|
| R1 | Statistical logic incorrect (false confidence) | Medium | Critical | Pure stats package; known-answer fixtures from spec; property tests; seeded RNG; review before UI exposure | Backend | Any mismatch in fixture/property tests |
| R2 | Scope too large for 2-person team | High | High | Strict phase gates; MockProvider-first; defer Tier 3/backlog; keep UI components reusable | Both | Phase slips >30% estimate |
| R3 | Security gaps (BOLA, secrets, XSS, SSRF) | Medium | Critical | Tier 1/2 from start; BOLA matrix; gitleaks/dependency scans; no HTML render; SSRF guard | Both | Any failing security test/finding |
| R4 | LLM judge unreliability/injection | Medium | High | Judge isolation, JSON schema, calibration κ, injection suite, same-family guard | Backend | Judge disagreement/drift or injection test failure |
| R5 | Flaky E2E/CI due to timing/SSE | Medium | Medium | Deterministic MockProvider; stable selectors; Testcontainers; avoid wall-clock assertions | Both | Intermittent CI failures |
| R6 | Performance issues on large case tables/charts | Medium | Medium | Virtualized tables, route splitting, memoization, perf budgets | Frontend | Lighthouse/INP budget miss |
| R7 | Provider/API differences break adapters | Medium | Medium | Provider interface, contract tests with mocks, optional live tests tagged | Backend | Adapter integration errors |
| R8 | Documentation drifts from reality | Medium | High | Update docs per phase; verify commands before claiming; PROGRESS log with commit hashes | Both | Any unverified claim found |
| R9 | Secret leakage in logs/git | Low | Critical | `.env.example` only; gitleaks; logging redaction; key write-only APIs | Both | Gitleaks/secret scan alert |
| R10 | In-process executor crash loses progress | Medium | Medium | DB-backed job state; idempotent resume; per-case persistence | Backend | Crash-resume test failure |

## 8. Verification Strategy

- **Per commit:** build/lint/tests relevant to change; no secrets; conventional message.
- **Per phase:** phase gate commands run, real output summarized, `docs/PROGRESS.md` updated, stop for approval.
- **Stats/detect:** known-answer + property + seeded reproducibility; >=95% coverage.
- **Security:** BOLA matrix, injection suite, SSRF guard, rate limits, headers/CSP, dependency/secret scans.
- **Frontend:** typecheck, Vitest, Playwright, axe, Lighthouse/perf budgets.
- **Release:** fresh clone + `docker compose up` + demo smoke test; benchmark with raw CSV/chart; honest limitations.

## 9. Definition of Done (Project)

v0.1.0 is done when a stranger can clone the repo, run `docker compose up`, load the synthetic demo, observe a silent regression caught with statistical evidence and attribution, and read docs that match verified behavior. Every README claim is backed by executed commands, captured screenshots, or clearly marked limitation/backlog.
