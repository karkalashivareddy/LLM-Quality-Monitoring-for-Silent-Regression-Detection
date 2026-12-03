# Architecture — LLM Quality Monitoring for Silent Regression Detection

> **Status:** Proposed design (Phase 0). No application code is implemented yet. Diagrams describe intended components and data flows.

## 1. Goals and Constraints

- Detect silent LLM quality regressions with statistical evidence, not raw score deltas.
- Support versioned, repeatable evaluation runs and A/B comparisons on identical cases.
- Monitor quality, latency, token use, estimated cost, and error rate together.
- Run end-to-end with zero paid keys via deterministic MockProvider; real providers optional.
- Treat all case inputs/model outputs/evidence as untrusted; enforce project-scoped authZ.
- Prefer boring, proven technology: Java 21/Spring Boot 3, MongoDB 7/Spring Data MongoDB (see ADR-0005), React/TS/Tailwind/shadcn/Motion.

## 2. System Context

```mermaid
flowchart LR
    Dev[Developer / CI / Scheduler] --> UI[React Web UI]
    Dev --> CLI[CI Gate Helper]
    UI --> API[Spring Boot REST API /api/v1]
    CLI --> API
    API --> Auth[AuthN/AuthZ + Audit]
    API --> Eval[Eval Orchestrator]
    Eval --> Prov[Provider Adapter Interface]
    Prov --> Mock[MockProvider - deterministic]
    Prov --> OpenAI[OpenAI-compatible / Ollama]
    Prov --> Anthropic[Anthropic]
    Eval --> Judge[Judge Pipeline - no tools]
    Judge --> Prov
    Eval --> DB[(MongoDB 7)]
    API --> DB
    API --> SSE[SSE Run Events]
    SSE --> UI
    API --> Webhook[Alert Webhooks - HMAC]
    DB --> Trends[Trends / EWMA / CUSUM]
```

## 3. Component Architecture

```mermaid
flowchart TB
    subgraph Frontend [Frontend - Vite/React/TS]
        Shell[App Shell + CmdK + Theme]
        Pages[Feature Pages]
        Query[TanStack Query API Client]
        Charts[Recharts + Custom SVG]
    end

    subgraph Backend [Backend - Spring Boot 3 / Java 21]
        Ctl[Controllers / DTO Validation]
        Sec[Security: Argon2id, JWT/Refresh, RBAC, Project Scope]
        Svc[Application Services]
        Exec[Run Executor - virtual threads, JobRunner interface]
        Metric[Metric Plug-ins]
        JudgePipe[Judge Pipeline - JSON schema, claim decomposition]
        Detect[Detector / Attribution]
        Stats[Stats Library - pure Java]
        Repo[Spring Data MongoDB Repositories + MongoMigrations runner]
        Obs[Actuator + Structured Logs + OTel Mapper]
    end

    subgraph Data [Data]
        MONGO[(MongoDB 7 replica set rs0)]
    end

    Pages --> Query --> Ctl
    Ctl --> Sec --> Svc
    Svc --> Exec
    Exec --> Metric
    Exec --> JudgePipe
    Exec --> Repo
    Svc --> Detect
    Detect --> Stats
    Metric --> Stats
    Repo --> MONGO
    Obs --> MONGO
```

### Package boundaries

| Package | Responsibility | Dependency rule |
|---------|----------------|-----------------|
| `api` | REST controllers, DTOs, validation, OpenAPI annotations | May depend on service/domain DTOs; no repository access |
| `security` | AuthN/AuthZ, project scoping, key encryption, SSRF guard, rate limits | Cross-cutting; no business logic leakage |
| `service` | Use cases, transactions, orchestration | May depend on domain/repo/provider interfaces |
| `eval` | Run executor, job lifecycle, SSE events, budget/cancel/resume | Uses provider/metric interfaces |
| `provider` | `LlmProvider` adapters, retries, circuit breaker, MockProvider profiles | No UI/DB schema knowledge beyond config DTOs |
| `stats` | Wilson, McNemar, bootstrap, Holm/BH, power/MDE, EWMA/CUSUM | **Pure**: no Spring, persistence framework, or I/O |
| `detect` | Verdict engine, pairing, config diff, attribution, freshness | **Pure** where possible; no Spring or persistence framework |
| `domain` | Entities/value objects/enums | Minimal framework annotations only where necessary |

## 4. Core Data Model (ER Summary)

```mermaid
erDiagram
    PROJECT ||--o{ PROJECT_MEMBER : has
    USER ||--o{ PROJECT_MEMBER : belongs
    PROJECT ||--o{ DATASET : contains
    DATASET ||--o{ DATASET_VERSION : versions
    DATASET_VERSION ||--o{ EVAL_CASE : contains
    PROJECT ||--o{ PROMPT_TEMPLATE : has
    PROMPT_TEMPLATE ||--o{ PROMPT_VERSION : versions
    PROJECT ||--o{ MODEL_CONFIG : has
    PROJECT ||--o{ JUDGE_CONFIG : has
    PROJECT ||--o{ EVAL_RUN : runs
    DATASET_VERSION ||--o{ EVAL_RUN : used_by
    PROMPT_VERSION ||--o{ EVAL_RUN : used_by
    MODEL_CONFIG ||--o{ EVAL_RUN : used_by
    JUDGE_CONFIG ||--o{ EVAL_RUN : used_by
    EVAL_RUN ||--o{ RUN_RESULT : produces
    EVAL_CASE ||--o{ RUN_RESULT : evaluated
    RUN_RESULT ||--o{ METRIC_SCORE : scored
    RUN_RESULT ||--o{ TRACE_SPAN : traced
    PROJECT ||--o{ BASELINE : pins
    EVAL_RUN ||--o| BASELINE : baseline_run
    EVAL_RUN ||--o{ REGRESSION_REPORT : candidate
    EVAL_RUN ||--o{ REGRESSION_REPORT : baseline
    REGRESSION_REPORT ||--o{ REGRESSION_FINDING : has
    REGRESSION_REPORT ||--o{ CASE_FLIP : has
    PROJECT ||--o{ GATE_POLICY : configures
    PROJECT ||--o{ ALERT_RULE : configures
    ALERT_RULE ||--o{ ALERT_EVENT : emits
    PROJECT ||--o{ API_KEY : has
    JUDGE_CONFIG ||--o{ JUDGE_CALIBRATION : calibrated
```

Key invariants: dataset/prompt/model/judge/pricing artifacts used by runs are immutable; runs store `config_snapshot`; `regression_reports` store `thresholds_snapshot`; all tenant data carries `project_id` and is queried by project scope.

## 5. Run Execution Flow

```mermaid
sequenceDiagram
    participant U as User/CI
    participant API as API
    participant DB as MongoDB 7
    participant EX as Executor
    participant P as Provider
    participant J as Judge
    participant SSE as SSE Stream

    U->>API: POST /projects/{p}/runs
    API->>DB: validate scope + create QUEUED run + snapshot
    API-->>U: 202 runId
    U->>SSE: GET /runs/{id}/events
    EX->>DB: claim run, mark RUNNING
    loop each case/repeat (bounded parallelism)
        EX->>P: generate(request, no-cache flag)
        P-->>EX: output, latency, tokens, errors
        EX->>EX: deterministic metrics
        EX->>J: judge metrics (if configured)
        J->>P: judge call (temp<=0.1, JSON schema)
        P-->>J: raw judge JSON
        J-->>EX: parsed score + per-claim details
        EX->>DB: persist result + metric_scores + trace
        EX-->>SSE: progress event
    end
    EX->>DB: mark COMPLETED/FAILED/CANCELLED + summary
    EX-->>SSE: final event
```

Execution rules: bounded parallelism; per-case timeout; idempotent resume by skipping completed (run,case,repeat); budget cap aborts remaining work; failures recorded as data (`error_type`) and count toward error rate; deterministic ordering in persisted results.

## 6. Regression Detection Flow

```mermaid
flowchart TD
    A[Candidate Run + Baseline Run + Gate Policy] --> B{Compatible?}
    B -- no --> X[REFUSE or intersecting-case warning]
    B -- yes --> C[Pair by case/repeat]
    C --> D[Compute per-metric deltas]
    D --> E[Binary: McNemar exact + Wilson]
    D --> F[Continuous: paired bootstrap CI/p]
    E --> G[Holm/BH correction across family]
    F --> G
    G --> H[Practical significance + tolerance]
    H --> I[NFR gates: p95 latency, cost, error rate]
    I --> J[Power/MDE note]
    J --> K{Underpowered & no FAIL?}
    K -- yes --> L[INCONCLUSIVE]
    K -- no --> M{Any FAIL?}
    M -- yes --> N[FAIL]
    M -- no --> O{Any WARN?}
    O -- yes --> P[WARN]
    O -- no --> Q[PASS]
    L --> R[Report + findings + flips + attribution]
    N --> R
    P --> R
    Q --> R
```

Attribution computes a structured config diff (model, params, prompt text diff, dataset, judge, pricing, git SHA). Single-factor change => high-confidence suspect; multi-factor => confounded with bisect suggestions.

## 7. Frontend Architecture

- **App shell:** collapsible sidebar, project switcher, breadcrumbs, Cmd+K palette, theme toggle, toasts.
- **State:** TanStack Query for server state; Zustand only for local UI state.
- **Routing:** route-level code splitting; error boundary per route.
- **Data viz:** Recharts for standard charts; custom SVG for forest plot, control bands, heat strips; tabular numerics everywhere.
- **Real-time:** SSE for run progress; optimistic updates only where safe.
- **Accessibility:** WCAG AA, keyboard operability, visible focus, ARIA for dialogs/menus/tabs, `aria-live` for progress, chart text/table alternatives.

## 8. Security Architecture Summary

- Argon2id passwords; short-lived access token + rotating refresh cookie (`HttpOnly; Secure; SameSite=Strict`).
- RBAC + project membership enforced on every query; automated BOLA tests.
- Provider keys encrypted at rest (AES-256-GCM envelope, key versioned); write-only API; never logged.
- CI API keys hashed, shown once.
- Judge/model outputs treated as untrusted; no HTML rendering; judge has no tools/network.
- SSRF guard for provider base URLs; budget caps and rate limits for unbounded consumption.
- Structured JSON logs with correlation IDs and secret/PII redaction; append-only audit log.

## 9. Observability and Operations

- Actuator health/metrics, structured logs, correlation/request IDs.
- OTel GenAI attribute mapping isolated behind mapper; prompt/response content capture opt-in.
- Docker Compose for MongoDB/backend/frontend; healthchecks; non-root containers.
- CI: build/test/lint, security scans, OpenAPI diff, Playwright, dogfood quality gate.

## 10. Key Tradeoffs

| Decision | Benefit | Cost / Mitigation |
|----------|---------|-------------------|
| Java/Spring monolith | Strong typing, security, team fit | Heavier than Node/Python for quick scripts; keep stats/detect pure for portability |
| In-process executor + DB jobs | Simple, no broker | Scale limited; `JobRunner` interface allows future queue replacement |
| MongoDB documents for snapshots | Flexible config capture | Need schema discipline and indexes; validate critical fields |
| MockProvider-first | Deterministic, offline, zero cost | Not representative of real LLM noise; label synthetic and document limitation |
| Custom SVG for key charts | Premium control | More implementation effort; use Recharts where adequate |
| SSE over WebSockets | Simple one-way progress | No bidirectional control; cancel via REST endpoint |
