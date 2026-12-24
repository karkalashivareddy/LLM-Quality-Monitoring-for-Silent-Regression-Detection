# R7 Functional Workflow Report

## Executed

The browser test used the actual frontend and backend, a disposable Testcontainers database, and a random test-only user.

1. Logged in through the real form.
2. Created `R7 route review workspace` through the real Projects UI; backend response navigated to the project detail route.
3. Visited all 18 project-context router patterns (desktop and mobile screenshots), including list pages and nonexistent detail IDs.
4. Reloaded the page to exercise cookie refresh and access-token rehydration.
5. Logged out through the application shell, verified cookie clear and protected-route redirect.

The backend auth test suite additionally validates login rejection, refresh rotation/reuse, expiration, logout revocation, origin guard and concurrent refresh behavior.

## Not executed

No dataset version/items, prompt version, model, baseline/candidate run, comparison, quality gate, alert, trend point or member role was created in the browser. Therefore the following end-to-end chain is **not verified**: dataset creation → prompt/model configuration → run execution/SSE → item results → comparison/statistics → gate alert → trend → acknowledge. Empty-state screenshots do not prove those mutations work.

The backend has controllers for these resources, but the project contains no real provider fixture intended for browser workflows. The existing `EvaluationWorkflowIntegrationTest` was subsequently run and passed as **one backend integration test** against Testcontainers. That confirms the test-covered service/API workflow only; it does not establish that the frontend forms, navigation, progress display or result views work. No fake provider result or static fixture was substituted.

## Observations

- Project creation succeeded against the live test server.
- The project overview correctly reflected zero datasets, prompt versions, model configs and runs.
- Comparison empty state explicitly says to create a report from the API/workflow and exposes no create affordance. This leaves comparison creation unavailable from that screen.
- Several nonexistent-detail routes show a blank or default detail surface rather than a clear loading/not-found/error state.
- Two backend requests during route probing produced `MethodArgumentTypeMismatchException` logs. Because the harness did not retain request URLs/bodies or associate those log lines with a route, they are recorded as unexplained runtime errors rather than assigned to a guessed route.
- Trend empty state visibly rendered `Infinity` and `-Infinity` (see statistical and issue reports).

**Workflow gate:** FAIL / incomplete for the frontend; backend workflow evidence passed separately. Only project creation and auth lifecycle are successful browser workflows.
