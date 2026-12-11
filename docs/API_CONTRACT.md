# API Contract — LLMQ

This contract was reconciled to controller mappings and DTOs in `backend/src/main/java/com/klef/llmq/backend/api/` on 2026-12-12. It describes implemented HTTP routes, not frontend aspirations. Authorization descriptions are source-derived; integration tests cover important auth/BOLA boundaries but do not exercise every route listed here.

## Base URL and request conventions

- Local backend: `http://localhost:8080`
- API prefix: `/api/v1`
- Docker network backend: `http://backend:8080`
- Authenticated API requests use `Authorization: Bearer <accessToken>`.
- JSON request bodies use `Content-Type: application/json`.
- Most list endpoints using Spring `Pageable` accept `page` (zero-based), `size`, and `sort`; defaults are stated below. The serialized response is Spring Data `Page` (`content`, `totalElements`, `totalPages`, `number`, `size`, etc.). The frontend client may normalize this shape; that is not a server-side response contract.
- `GET /api/v1/projects` and `GET /api/v1/projects/{projectId}/members` return arrays, not pages.
- Timestamps are serialized from Java `Instant` as ISO-8601 strings. DTO property names are generally camelCase; project DTOs specifically expose `created_at`.
- There is no server-side free-text `q` parameter in the project list controller.

## Authentication and errors

`POST /api/v1/auth/login`, `/refresh`, and `/logout` are permitted without a bearer token. Other `/api/**` routes require authentication. `/api/v1/me` returns the current authenticated user; `/api/v1/auth/me` is not mapped. No registration endpoint is implemented.

| Method and path | Request | Response |
|---|---|---|
| `POST /api/v1/auth/login` | `{ "email": "user@example.com", "password": "..." }`; email and password are validated; password length 8–128. | `200`, `{ "accessToken": "…", "user": { "id": "…", "email": "…", "role": "ADMIN" } }`, plus `llmq_refresh` cookie. |
| `POST /api/v1/auth/refresh` | Refresh cookie and an `Origin` or `Referer` matching a configured allowed origin. | `200`, same `AuthResponse` shape, rotated refresh cookie. |
| `POST /api/v1/auth/logout` | Refresh cookie and an allowed `Origin` or `Referer`. | `200`, `{ "message": "Logged out" }`; clears the refresh cookie. |
| `GET /api/v1/me` | Bearer access token. | `200`, `{ "id": "…", "email": "…", "role": "ADMIN" }`. |

The refresh cookie is HttpOnly, has path `/api/v1/auth`, SameSite `Strict`, and its `Secure` flag follows `COOKIE_SECURE`. Refresh-token lifetime is configured by `app.security.refresh-token-days`; access-token lifetime follows JWT configuration. Login does not return the refresh token in JSON.

Errors handled by the API use `application/problem+json` with fields `type`, `title`, `status`, `detail`, `instance`, `timestamp`, `correlationId`, and `errors`. Validation failures return 400 with field errors; unauthenticated requests return 401; authorization denials return 403. Other statuses depend on the controller/service path; this document does not claim one exhaustive status set for every endpoint.

## Roles

Project roles are `ADMIN`, `EDITOR`, and `VIEWER`. The following matrix reflects controller checks. Account-level project creation separately requires the authenticated user's account role to be `ADMIN`.

| Capability | Roles |
|---|---|
| Read project resources, lists, run items, comparisons, gates, alerts and trends | ADMIN, EDITOR, VIEWER |
| Create/update/delete project settings or manage members | ADMIN (project member operations are ADMIN only) |
| Create/delete datasets | ADMIN, EDITOR |
| Create dataset versions or lock versions | ADMIN, EDITOR |
| Create/delete prompts | ADMIN, EDITOR |
| Create/update/delete model configs | ADMIN, EDITOR |
| Test model config | ADMIN, EDITOR, VIEWER |
| Create/cancel/execute runs | ADMIN, EDITOR |
| Create comparisons and gate policies; update/enable/disable gates; acknowledge alerts | ADMIN, EDITOR |

## Projects and members

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /api/v1/projects` | `{ "name": "…", "slug": "optional", "description": "optional" }`; account ADMIN only. Blank/missing slug is generated from the name and made unique. | `201 ProjectResponse` |
| `GET /api/v1/projects` | Returns projects for current user's memberships. | `200 ProjectResponse[]` |
| `GET /api/v1/projects/{id}` | Project member required. | `200 ProjectResponse` |
| `PATCH /api/v1/projects/{id}` | Project ADMIN; `{ "name": "…", "description": "…" }`. | `200 ProjectResponse` |
| `DELETE /api/v1/projects/{id}` | Project ADMIN. | `204 No Content` |
| `GET /api/v1/projects/{id}/members` | Any project member. | `200 MemberResponse[]` |
| `POST /api/v1/projects/{id}/members` | Project ADMIN; `{ "email": "…", "role": "EDITOR" }`; target account must already exist. | `204 No Content`; duplicate membership returns conflict. |
| `PATCH /api/v1/projects/{id}/members/{memberUserId}` | Project ADMIN; `{ "role": "VIEWER" }`. | `204 No Content` |
| `DELETE /api/v1/projects/{id}/members/{memberUserId}` | Project ADMIN. | `204 No Content` |

`ProjectResponse`: `{ id, name, slug, description, role, created_at }`. `MemberResponse`: `{ userId, email, role }`.

## Datasets

Base path: `/api/v1/projects/{projectId}/datasets`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /datasets` | ADMIN/EDITOR; `{ "name": "…", "description": "…" }`. | `201 DatasetResponse` |
| `GET /datasets` | Any project member; Pageable, default size 20. | `200 Page<DatasetResponse>` |
| `POST /datasets/{datasetId}/versions` | Any project member under current controller policy; `{ "description": "…", "items": [{ "input": "…", "expectedOutput": "…", "rubric": "…", "tags": ["…"] }] }`. Empty versions are rejected by the service. | `201 DatasetVersionResponse` |
| `GET /datasets/{datasetId}/versions` | Any project member; Pageable, default size 20. | `200 Page<DatasetVersionResponse>` |
| `GET /datasets/{datasetId}/versions/{version}` | Any project member. `{version}` is the integer version number. | `200 DatasetVersionResponse` |
| `GET /datasets/{datasetId}/versions/{version}/items` | Any project member; Pageable, default size 50. | `200 Page<DatasetItemResponse>` |
| `POST /datasets/{datasetId}/versions/{version}/lock` | ADMIN/EDITOR. | `200`, empty response body (controller `void`). |
| `DELETE /datasets/{datasetId}` | ADMIN/EDITOR. | `204 No Content` |

There are no dataset detail `GET` or metadata `PATCH` handlers in the current controller.

## Prompts

Base path: `/api/v1/projects/{projectId}/prompts`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /prompts` | ADMIN/EDITOR; `{ "name": "…", "template": "…", "description": "…" }`. | `201 PromptResponse` |
| `GET /prompts` | Any project member; Pageable, default size 20. | `200 Page<PromptResponse>` |
| `GET /prompts/{promptId}` | Any project member. | `200 PromptResponse` |
| `DELETE /prompts/{promptId}` | ADMIN/EDITOR. | `204 No Content` |

`PromptResponse`: `{ id, name, template, description, version, createdAt }`. Prompt update, version-history, template-render, and detail-by-version routes are not exposed by this controller.

## Models

Base path: `/api/v1/projects/{projectId}/models`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /models` | ADMIN/EDITOR; `{ "name": "…", "provider": "…", "model": "…", "parameters": {}, "apiKey": "optional secret" }`. | `201 ModelResponse` |
| `GET /models` | Any project member; Pageable, default size 20. | `200 Page<ModelResponse>` |
| `GET /models/{modelId}` | Any project member. | `200 ModelResponse` |
| `PATCH /models/{modelId}` | ADMIN/EDITOR; requires name/provider/model fields; optional parameters and `apiKey`. | `200 ModelResponse` |
| `DELETE /models/{modelId}` | ADMIN/EDITOR. | `204 No Content` |
| `POST /models/{modelId}/test` | Any project member. Mock provider returns success; live providers are deliberately not contacted by this endpoint. | `200 { success, latencyMs, modelName, error }`; non-mock provider responds with `success: false` and a disabled-test explanation. |

`ModelResponse`: `{ id, name, provider, model, parameters, createdAt }`. `apiKey` is write-only: it is not included in model responses. The backend encrypts persisted provider credentials. Do not put credentials in `parameters`.

## Evaluation runs

Base path: `/api/v1/projects/{projectId}/runs`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /runs` | ADMIN/EDITOR; `{ "datasetVersionId": "…", "promptVersionId": "…", "modelConfigId": "…" }`; all references must belong to the same project. | `201 RunResponse` |
| `GET /runs` | Any project member; Pageable, default size 20. | `200 Page<RunResponse>` |
| `GET /runs/{runId}` | Any project member. | `200 RunResponse` |
| `GET /runs/{runId}/snapshot` | Any project member; run and snapshot must belong to project. | `200 RunSnapshot` (serialized snapshot domain object). |
| `GET /runs/{runId}/items` | Any project member; Pageable, default size 50. | `200 Page<RunItemResponse>`; each item includes score records. |
| `POST /runs/{runId}/execute` | ADMIN/EDITOR; starts asynchronous execution if run is pending/queued; no-op for an already running or terminal run. | `202 Accepted`, empty body. |
| `POST /runs/{runId}/cancel` | ADMIN/EDITOR. | `200`, empty body. |
| `GET /runs/{runId}/progress` | Any project member; `Accept: text/event-stream`. | SSE events named `progress`; event data is `{ runId, status, completed, total, failed, timestamp }`. |

`RunResponse`: `{ id, datasetVersionId, promptVersionId, modelConfigId, status, totalItems, completedItems, failedItems, createdAt }`. `RunItemResponse`: `{ id, datasetItemId, input, expectedOutput, rubric, output, status, latencyMs, tokenCount, scores, createdAt }`; each score is `{ name, value }`.

No public route accepts caller-supplied run outputs or scores. Run execution uses persisted dataset, prompt, and model references.

## Comparisons

Base path: `/api/v1/projects/{projectId}/comparisons`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /comparisons` | ADMIN/EDITOR; `{ "baselineRunId": "…", "candidateRunId": "…", "datasetVersionId": "…", "gatePolicyId": "optional" }`. Runs must be distinct, completed, in the project, use the specified same dataset version, and have matching completed item pairs and required scores. | `201 ComparisonResponse`; saves report, evaluates configured policy, and invokes alert generation. |
| `GET /comparisons` | Any project member; Pageable, default size 20. | `200 Page<ComparisonResponse>` |
| `GET /comparisons/{comparisonId}` | Any project member; comparison must belong to project. | `200 ComparisonResponse` |

`ComparisonResponse`: `{ id, baselineRunId, candidateRunId, datasetVersionId, verdict, metrics, summary, samplesNeeded, createdAt }`. Metric fields: `{ name, isBinary, baselineValue, candidateValue, diff, pValue, ciLower, ciUpper, adjustedPValue, significant, practicallySignificant, details }`. If `gatePolicyId` is omitted, service selects the project's default policy; disabled policies cannot be used. The persisted report includes its policy ID, but the controller response omits that field.

## Quality gates

Base path: `/api/v1/projects/{projectId}/gates`.

| Method and path | Request / behavior | Response |
|---|---|---|
| `POST /gates` | ADMIN/EDITOR; `{ "name": "…", "description": "…", "alpha": 0.05, "targetPower": 0.8, "metrics": [{ "name": "…", "binary": true, "tolerance": 0.02, "higherIsBetter": true }] }`. | `201 GateResponse` |
| `GET /gates` | Any project member; Pageable, default size 20. | `200 Page<GateResponse>` |
| `GET /gates/{gateId}` | Any project member; gate must belong to project. | `200 GateResponse` |
| `PATCH /gates/{gateId}` | ADMIN/EDITOR; same request structure as create. | `200 GateResponse` |
| `POST /gates/{gateId}/disable` | ADMIN/EDITOR. | `200`, empty body. |
| `POST /gates/{gateId}/enable` | ADMIN/EDITOR. | `200`, empty body. |

`GateResponse`: `{ id, name, description, alpha, targetPower, metrics, enabled, createdAt }`. There is no gate delete endpoint. Gate decisions are produced as part of comparison processing; there is no separate gate-evaluation route.

## Alerts and trends

| Method and path | Request / behavior | Response |
|---|---|---|
| `GET /api/v1/projects/{projectId}/alerts` | Any project member; optional `acknowledged=true|false`; Pageable, default size 20. | `200 Page<AlertResponse>` |
| `POST /api/v1/projects/{projectId}/alerts/{alertId}/acknowledge` | ADMIN/EDITOR; alert must belong to project. | `200`, empty body. |
| `GET /api/v1/projects/{projectId}/trends` | Any project member; optional exact `metricName`; Pageable, default size 50. | `200 Page<TrendResponse>` |

`AlertResponse`: `{ id, gatePolicyId, comparisonReportId, type, severity, message, acknowledged, acknowledgedAt, acknowledgedBy, createdAt }`. `TrendResponse`: `{ id, metricName, value, runId, recordedAt }`. Trend points are recorded from successfully completed runs by the runner workflow; this endpoint only reads persisted points.

## Source-derived gaps and unverified behavior

- No account registration, `/auth/me`, project member invitation/email flow, dataset detail/update, prompt update/version-history, gate delete, alert resolution, webhook, or separate gate-decision route is currently mapped.
- `BolaMatrixIntegrationTest.viewerCannotCreateDatasetVersion` verifies that a project VIEWER receives 403 when attempting to create a version; the targeted BOLA matrix run passed 5/5 tests.
- The live model connectivity test is disabled. External-provider connectivity was not tested in this reconciliation.
- Auth/BOLA and mock-backed evaluation workflow tests cover selected critical paths, but not every endpoint in this matrix. Browser/API integration and OpenAPI contract parity were not run here.
- Several not-found cases throw `IllegalArgumentException` and are mapped to 400, while other missing resources throw `ResponseStatusException` and map to their specified status. Do not assume every absent resource returns 404 until those paths are normalized.
- `GET /runs/{runId}/snapshot` returns the snapshot domain object; review this response DTO and project-boundary behavior before treating it as a stable external contract.

## Compatibility notes

- API prefix is `/api/v1`; breaking changes should use a new version.
- DTOs are intended as the public contract; persisted domain classes should not be exposed. The snapshot endpoint is a current exception noted above.
- Frontend TypeScript models and pagination normalizers are client implementation details and do not redefine backend field names or response shapes.
- The frontend CI workflow currently pins Node.js 22, matching the frontend Docker build image and current tool dependency engines.
