# LLMQ Architecture

**Status:** As-built overview reconciled against the current source on 2026-12-29. It describes the local implementation, not production certification. See `docs/VERIFICATION.md` for revision-specific evidence and open gates.

## System context

```mermaid
flowchart LR
    Browser[React + TypeScript web client] -->|REST /api/v1, JWT| API[Spring Boot API]
    Browser <-->|SSE run progress| API
    API --> Sec[JWT, origin, rate-limit and project-role checks]
    API --> Services[Application services]
    Services --> Mongo[(MongoDB 7 replica set)]
    Services --> Runner[Bounded evaluation runner]
    Runner --> Provider[Provider adapter]
    Provider --> Mock[Mock provider]
    Provider --> Compatible[OpenAI-compatible HTTP provider]
    Runner --> Metrics[Registered deterministic metrics]
    Services --> Detector[Paired regression detector]
    Detector --> Stats[Pure Java statistics]
```

The deployed application shape is a Spring Boot backend, React/Vite frontend, and MongoDB. Docker Compose configures MongoDB as replica set `rs0`, initializes it, then starts the backend and frontend. Internal Mongo migrations currently include V1–V3. The backend exposes Actuator health and Springdoc/OpenAPI endpoints.

## Backend components

| Source package | Current responsibility |
|---|---|
| `api` | REST controllers, request validation and response DTOs. Some controllers also call repositories directly (for example list/detail operations); repository access is not strictly hidden behind services. |
| `security` and `config` | JWT bearer authentication, refresh-cookie origin checks, CORS, role checks, request rate limits, security headers, and application configuration. |
| `service` | Auth, project, dataset, prompt, model config, evaluation run, snapshot, comparison, gate, alert, and trend operations. |
| `executor` | Asynchronous run execution, provider invocation, metric recording, cancellation/progress events and SSE attachment. |
| `provider` | Explicit mock provider and OpenAI-compatible provider adapter. Live provider connectivity is not enabled by the model test endpoint. |
| `metrics` and `judge` | Deterministic metric registry used by normal runs; separate judge implementations and calibration fixtures are present but not a supported normal-run judge pipeline. |
| `stats` and `detect` | Statistical calculations and regression classification. These packages are pure Java and do not use Spring or persistence. |
| `repository` and `domain` | Spring Data MongoDB repositories and persisted entities. Mongo documents include project identifiers used by project-scoped access paths. |
| `observability` | Correlation identifiers, application logging and Actuator integration. |

The repository has a single backend process with in-process asynchronous execution. The current rate limiter is process-local, so it does not provide shared limits across multiple replicas.

## Evaluation and evidence flow

1. An ADMIN or EDITOR creates a run referencing a dataset version, prompt version and model config in the same project. The API returns the created run.
2. An ADMIN or EDITOR requests execution. The runner loads the immutable dataset-version items, records a run snapshot, materializes run items and starts asynchronous execution. The execute endpoint returns `202 Accepted` with an empty body.
3. The executor renders the prompt for each item, invokes the configured provider, calculates configured metrics, persists item output/scores and emits progress events. Clients can read persisted run/items or attach to the project-authorized SSE progress endpoint.
4. Successfully completed runs produce persisted trend points. A cancelled or failed run is not treated as a successful run for trend recording.
5. A comparison requires two distinct completed runs from the same project and dataset version, with matching dataset-item sets and completed scored pairs. Per-metric results include paired statistical evidence and the verdict.
6. Comparison processing evaluates the selected enabled gate policy (or the project's default policy where the service provides one), persists the report and invokes alert generation.

Snapshots capture run configuration references, prompt template, dataset hash, model provider/model/parameters, metric configuration and software-version metadata, along with an integrity hash. The dedicated `apiKey` property is not part of the snapshot schema; callers must not store secrets inside the free-form model `parameters` map. Snapshot content is currently returned from a project-authorized endpoint as the persisted snapshot object rather than a dedicated response DTO; treat that representation as provisional.

## Statistical design

The comparison path matches observations by dataset item. Binary metrics use paired McNemar inference; continuous metrics use paired bootstrap inference. Confidence intervals, metric direction, practical tolerance, Holm adjustment and power/sample-size handling feed a classification that can be inconclusive when evidence is insufficient. Statistics and detector are kept framework-free. Details and known scientific verification limits are in `docs/adr/ADR-0003-statistics.md` and `docs/VERIFICATION.md`.

## Frontend

The frontend uses React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Radix-based components, Motion and Recharts. `src/App.tsx` defines the routes; the shared layout provides project navigation and page framing; `src/api/client.ts` and `src/api/hooks.ts` integrate with the backend. Access tokens are held in application memory and refresh requests include credentials for the HttpOnly cookie.

The current product visual direction is Radar Atlas: parchment, forest green, brass and engraved scientific artwork. Browser evidence covers selected routes and workflows, including the owner's manual Chrome 200% zoom review of landing, sign-in, dashboard and comparison report. Human screen-reader verification remains outside this evidence; see [verification](VERIFICATION.md).

## Security boundaries

- Password hashing uses Spring Security Argon2 encoder; authenticated API access uses JWTs and rotating refresh cookies.
- Project resources use project membership and role checks at controller/service boundaries. Auth/BOLA tests cover selected paths, not every route.
- Model `apiKey` is write-only in model request/response DTOs and is encrypted before persistence. Provider credential rotation has a dedicated service and integration test; existing installations must still verify their stored data and keys.
- Provider base URLs pass an SSRF guard; OpenAI-compatible HTTP redirects are disabled and a response timeout is configured. DNS rebinding and deployment proxy behavior remain unverified.
- Case inputs, provider outputs, and judge evidence are untrusted. The judge is not granted tools.
- No security penetration test or production secret-store integration has been completed.

## Current implementation limits

The source tree does not currently implement a CI gate CLI, scheduler, alert webhooks, Anthropic adapter, distributed job queue, multi-factor authentication, registration route, or distributed rate limiting. The architecture diagrams and workflow descriptions in older planning documents that mention those capabilities should be read as proposals, not current API features. See `docs/API_CONTRACT.md` for mapped routes and `docs/KNOWN_LIMITATIONS.md` for outstanding work.
