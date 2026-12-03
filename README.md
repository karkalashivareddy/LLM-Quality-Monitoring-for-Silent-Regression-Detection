# LLM Quality Monitoring for Silent Regression Detection

**Project P33 | Domain: LLMOps | Course: Generative AI (25CS2207E)**

> **Repository status:** Phase 1 implements a Spring Boot authentication and project-authorization API backed by MongoDB. Remaining product phases are planned, not implemented. See `docs/PROGRESS.md` for checks actually run and any outstanding gate items.

A proposed platform for detecting quality degradation in LLM-powered applications that remains invisible to conventional uptime and error monitoring.

## Academic and Project Context

| Field | Details |
| --- | --- |
| Project title | LLM Quality Monitoring for Silent Regression Detection |
| Project code | P33 |
| Domain | LLMOps |
| Course | Generative AI (25CS2207E) |
| Institution | Koneru Lakshmaiah Education Foundation (KLEF) |
| Department | Department of Computer Science and Engineering |
| Program | B.Tech Computer Science and Engineering |
| Academic year | 2026–2027 |
| Team | Team 6 |

### Team 6

| Student ID | Student Name | Program | Team |
| --- | --- | --- | --- |
| 2520030040 | DAKUR MANOJ KUMAR | B.Tech CSE | 6 |
| 2520030105 | KARKALA SHIVA REDDY | B.Tech CSE | 6 |

> Technology badges are intentionally omitted: no frameworks, languages, or services are verified in the repository at this time. The only verified tooling is Git version control (with an `origin` remote configured) and Markdown documentation.

---

## 1. Problem Statement

LLM applications are changed frequently: teams revise prompts, upgrade or replace models, tune retrieval configurations, refresh evaluation datasets, and modify application logic between releases. Each change can alter response quality without causing a technical failure.

Conventional application monitoring tracks availability, HTTP status codes, exception rates, and infrastructure health. After a harmful prompt or model change, all of these signals can remain green because the service still accepts requests and returns responses. The system is operationally healthy, but its answers may become less correct, less relevant, poorly grounded in supplied evidence, or more expensive and slower to produce. This condition is a **silent regression**: a quality degradation that is not reflected in standard reliability metrics.

Silent regressions are dangerous because they:

- Reach users and downstream systems before anyone notices a problem.
- Undermine trust in an AI feature even though incident dashboards show no fault.
- Make root-cause analysis difficult when quality is not recorded per version.
- Allow cost and latency to drift unnoticed alongside quality.
- Delay rollbacks because teams lack evidence connecting a change to degradation.

Detecting such regressions requires evaluating output quality on repeatable cases and comparing results across model and prompt versions, rather than relying only on service-level health checks.

## 2. Project Overview

The proposed platform is an LLMOps quality-monitoring system for LLM applications. Its intended workflow is to:

1. Maintain a collection of evaluation cases with expected inputs and reference information.
2. Execute repeatable evaluation runs against a selected model and prompt version.
3. Record quality, latency, token, cost, and error observations for each run.
4. Associate every run with version metadata so that results can be compared.
5. Compare a new run against a baseline to flag potentially problematic changes.
6. Present historical results and investigation context to developers through a dashboard or report.

**Current implementation status:** the evaluation, comparison, monitoring, and reporting steps above are not implemented. Phase 1 provides only the authentication and project-membership API; it does not execute LLM evaluations or detect regressions. This document describes the intended product beyond that limited API.

## 3. Objectives

The following are engineering objectives, not completed features:

1. **Detect response-quality degradation** by comparing new evaluation results with a defined baseline.
2. **Evaluate model and prompt changes** through controlled, repeatable evaluation runs.
3. **Monitor latency and token consumption** as part of every recorded run.
4. **Track quality metrics across evaluation runs** using persistent, version-labelled history.
5. **Compare different model or prompt versions** side by side on the same evaluation cases.
6. **Identify potentially problematic changes** by surfacing runs whose metrics fall below configured thresholds or expected ranges.
7. **Provide actionable monitoring insights** by linking metric changes to the version, case, and trace that produced them.

Measurable success criteria have not yet been defined or validated because no implementation or experimental data exists.

## 4. System Architecture

### 4.1 Current state

Phase 1 has a Java/Spring Boot backend, MongoDB persistence, authentication, and project membership checks. The frontend, LLM client, evaluation engine, and monitoring service are not implemented.

### 4.2 Proposed architecture

The diagram below is a design proposal. Every component is **planned / not implemented**.

```mermaid
flowchart LR
    DEV["Developer / Operator"] --> UI["Dashboard and Reports<br/>(proposed)"]
    UI --> API["Monitoring API<br/>(proposed)"]
    API --> DS["Evaluation Case Manager<br/>(proposed)"]
    API --> EE["Evaluation Engine<br/>(proposed)"]
    API --> RD["Regression Detector<br/>(proposed)"]
    EE --> LLM["LLM Provider Adapter<br/>(proposed)"]
    EE --> OBS["Tracing and Logging<br/>(proposed)"]
    OBS --> DB[("Metric and Run History Store<br/>(proposed)")]
    EE --> DB
    RD --> DB
    DB --> UI
```

### 4.3 Proposed component responsibilities

| Component | Proposed responsibility | Status |
| --- | --- | --- |
| Developer / Operator | Defines evaluation cases, triggers runs, reviews results | Planned |
| Dashboard and Reports | Displays run history, comparisons, and quality trends | Planned |
| Monitoring API | Coordinates evaluation requests and result retrieval | Planned |
| Evaluation Case Manager | Stores inputs, references, and version metadata | Planned |
| Evaluation Engine | Executes cases and computes quality and performance observations | Planned |
| LLM Provider Adapter | Invokes a configured model through a replaceable interface | Planned |
| Regression Detector | Compares runs with baselines and flags degradation | Planned |
| Tracing and Logging | Captures per-run context, latency, errors, and usage records | Planned |
| Metric and Run History Store | Persists versioned run results for comparison | Planned |

No alerting service, authentication mechanism, or CI/CD pipeline is present in the repository; these are not shown as implemented components.

## 5. Core Features

No core features are implemented. The categories below describe the planned feature scope and the exact status of each area.

### 5.1 LLM Quality Evaluation

Planned: define evaluation cases, run them against a selected model and prompt version, and record quality observations. No scoring code currently exists.

### 5.2 Regression Detection

Planned: compare a new run with a baseline and report changes that exceed defined tolerances. No detector, threshold configuration, or baseline logic currently exists.

### 5.3 Model and Prompt Comparison

Planned: record version identifiers with each run and compare results across versions on identical cases. No versioning scheme or comparison view currently exists.

### 5.4 Performance Monitoring

Planned: capture response latency per evaluation case and aggregate it per run. No timing instrumentation currently exists.

### 5.5 Token and Cost Analytics

Planned: record token usage and derive an estimated cost from configured pricing. No usage records or pricing configuration currently exist.

### 5.6 Trace and Error Investigation

Planned: attach trace context to each run so that failed or degraded cases can be inspected. No tracing, structured logging, or error reporting currently exists.

### 5.7 Dashboard and Reporting

Planned: present run history, version comparisons, and flagged regressions to developers. No frontend or report generator currently exists.

## 6. Evaluation Metrics

**No evaluation metric is implemented.** The table below lists candidate metrics for the proposed design. Descriptions explain what each metric is intended to measure; no calculation formula, scoring model, accuracy figure, or threshold has been implemented or validated.

| Metric | Intended meaning | Calculation status |
| --- | --- | --- |
| Answer correctness | Whether a response satisfies the expected answer for a case | Not implemented; judging method undecided |
| Faithfulness / groundedness | Whether claims are supported by supplied reference evidence | Not implemented |
| Answer relevance | Whether the response addresses the question asked | Not implemented |
| Hallucination indicators | Signals that a response contains unsupported claims | Not implemented |
| Response latency | Time taken to produce a response for a case or run | Not implemented |
| Token consumption | Input and output tokens reported for a generation call | Not implemented |
| Estimated inference cost | Cost derived from token counts and configured prices | Not implemented; no pricing source configured |
| Error rate | Share of evaluation cases that fail or return an error | Not implemented |

The project does not claim perfect accuracy for any metric, and no evaluation scores are reported.

## 7. Technology Stack

Phase 1 backend source is present; frontend and later backend phases are planned/not implemented. See `docs/PROGRESS.md` for executed verification.

| Group | Verified technology | Notes |
| --- | --- | --- |
| Frontend | None planned yet | No UI source or package manifest exists (Phase 7+) |
| Backend | Java 21, Spring Boot 3.3.7, Spring Security, Spring Data MongoDB | `backend/pom.xml`, `backend/src/main/java/com/klef/llmq/backend/...` |
| Database | MongoDB 7 replica set (rs0) | Dev via `docker-compose.yml` (`mongo:7.0 --replSet rs0`); Testcontainers replica set for tests |
| Auth/security | Argon2id passwords, JWT access tokens, SHA-256 hashed rotating refresh tokens (HttpOnly; SameSite=Strict cookie), login throttling/lockout, refresh reuse detection, audit logging, problem+json 401/403 | `SecurityConfig`, `AuthService`, `JwtService`, `LoginThrottleService`, `ApiExceptionHandler` |
| Infrastructure and deployment | Docker Compose (MongoDB 7), Maven wrapper | `docker-compose.yml`, `backend/mvnw.cmd` |
| Testing | JUnit 5, Testcontainers, Spring Boot Test, ArchUnit | See `docs/PROGRESS.md` for the latest run result |
| Tooling | Maven wrapper, JDK 21, Docker Desktop | Use the JDK 21 path and commands in `docs/DEV_SETUP.md` |

> JDK 21 at `C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot`; build via `backend\mvnw.cmd`. See `docs/PROGRESS.md` for the Phase 1 gate evidence and `docs/adr/ADR-0005-mongodb.md` for the MongoDB deviation (ADR-0001 annotated).

## 8. Project Structure

Repository structure (build output and Git metadata omitted):

```text
LLM-Quality-Monitoring-for-Silent-Regression-Detection/
├── backend/         # Spring Boot API, MongoDB persistence, tests
├── docs/            # Architecture, ADRs, threat model, plan, progress
├── docker-compose.yml
├── frontend/        # Placeholder; no application source yet
├── datasets/        # Placeholder
├── deploy/          # Placeholder
├── scripts/         # Placeholder
├── ABSTRACT.md
└── README.md
```

The backend is the only implemented application component. The frontend and product evaluation pipeline remain planned.

## 9. Installation and Setup

### 9.1 Development setup

Follow [`docs/DEV_SETUP.md`](docs/DEV_SETUP.md) for JDK 21, MongoDB replica-set, environment, test, and run commands. The backend build is driven by the Maven wrapper:

```bash
git clone https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection.git
cd LLM-Quality-Monitoring-for-Silent-Regression-Detection
```

### 9.2 Not yet available

The following product components do not exist yet:

- **Frontend startup:** no frontend project exists.
- **Evaluation execution and regression detection:** no provider, run executor, metrics, or detector exists.
- **Demo dataset and reports:** no product demo workflow exists.

## 10. Usage Guide

The Phase 1 API is runnable. It exposes login, refresh, logout, current-user, and project endpoints; users must be provisioned in MongoDB because registration is not implemented. Use the API docs at `/v3/api-docs` and Swagger UI at `/swagger-ui/index.html` when the service is running. Evaluation and regression workflows are not implemented.

The intended evaluation workflow, once later phases are implemented, is:

1. Register or select evaluation cases with inputs and reference answers.
2. Pin a model version and prompt version for the run.
3. Execute an evaluation run and record its observations.
4. Review metric comparisons against a baseline.
5. Inspect flagged cases with their trace context.
6. Decide whether to accept or revert the change.

The evaluation workflow has no API endpoints yet. The Phase 1 auth and project endpoints are described by the runtime OpenAPI document.

## 11. Testing and Validation

**Application testing:** Phase 1 has JUnit, Spring Boot, Testcontainers, and ArchUnit tests. Current test and runtime results are recorded in `docs/PROGRESS.md`; no LLM evaluation, benchmark, or frontend tests exist.

The exact commands and observed results are recorded in `docs/PROGRESS.md`.

## 12. Screenshots

Screenshots are not available because no user interface exists. No images are embedded.

| Screenshot | Status |
| --- | --- |
| Dashboard overview | Placeholder — not available |
| Run comparison view | Placeholder — not available |
| Regression investigation view | Placeholder — not available |

## 13. Limitations and Future Enhancements

### 13.1 Current limitations

- The evaluation platform beyond the Phase 1 auth/security API is not implemented.
- No evaluation scores, baselines, or detector benchmarks have been run.
- No evaluation data, baseline, threshold, or experimental result exists.
- No frontend or LLM evaluation execution procedure exists yet.
- All architecture and feature descriptions are proposals only.

### 13.2 Future enhancements (proposed, not implemented)

- Advanced statistical regression detection with confidence intervals.
- Automated evaluation dataset generation and curation.
- Multi-model benchmarking across providers and prompt variants.
- Production alert integrations for detected degradation.
- Advanced anomaly detection on quality and cost time series.
- Historical quality trend analysis with long-term retention.
- Definition and validation of measurable success criteria for detection accuracy.

## 14. Team Information

| Student ID | Name | Program |
| --- | --- | --- |
| 2520030040 | DAKUR MANOJ KUMAR | B.Tech CSE |
| 2520030105 | KARKALA SHIVA REDDY | B.Tech CSE |

## 15. Academic Information

- **Institution:** Koneru Lakshmaiah Education Foundation (KLEF)
- **Department:** Department of Computer Science and Engineering
- **Program:** B.Tech Computer Science and Engineering
- **Course:** Generative AI (25CS2207E)
- **Academic year:** 2026–2027
- **Project code:** P33
- **Team number:** 6

## 16. License

No `LICENSE` file exists in the repository. No license is claimed or implied by this document. Licensing terms should be added by the project owners or institution before the repository is published or reused.
