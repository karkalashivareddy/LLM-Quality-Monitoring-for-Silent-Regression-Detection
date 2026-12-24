# Authentication remediation phase — 2026-12-24

## Scope and implementation

This phase addressed R3 and R8 only.

- Removed the inaccurate “use any email/password” guidance.
- Put the submit button inside a labelled native form. Pointer click and Enter now invoke the same `onSubmit` handler.
- Added a ref guard against duplicate submission while the request is pending; the button and fields are disabled while submitting.
- Map authentication errors to safe messages. A 401 uses the same generic credential text for unknown users and bad passwords. A 429, server failure and network failure get separate guidance. Raw problem details, response messages and exception text are not displayed.
- Left `AuthProvider`, `api/client.ts` and backend auth code unchanged. Existing source behavior retains bearer access tokens in module memory and includes cookies on login, refresh and logout requests. This is source review only.

## Frontend checks

| Check | Command | Result |
|---|---|---|
| Login component tests: form semantics, click, Enter, duplicate submit, generic 401, safe 429/5xx and network errors | `npx.cmd vitest run src/pages/login.test.tsx` | PASS — 6 tests |
| Full frontend regression suite | `npm.cmd run test:run` | PASS — 5 files, 17 tests |
| Browser suite | `npx.cmd playwright test --workers=1 --timeout=60000` | PASS — 6 Chromium tests |
| Production build | `npm.cmd run build` | PASS — TypeScript and Vite build |
| Lint | `npm.cmd run lint` | Exit 0; five existing warnings, classified in [LANDING_PHASE_REPORT.md](LANDING_PHASE_REPORT.md) |

The Playwright login case intercepts only failed responses. It verifies the JSON request payload, one submission when Enter is pressed during a pending click request, one request when Enter is used directly, and that problem details are not exposed. No successful login was mocked or presented as real.

## Captured evidence

Playwright captured and the screenshots were opened for inspection:

- `docs/qa/review-evidence/login-final-desktop-1440x900.png`
- `docs/qa/review-evidence/login-final-401-1440x900.png`
- `docs/qa/review-evidence/login-final-mobile-390x844.png`

The screenshots show the login form and a generic 401 message with no server detail. Browser interaction checks passed at desktop and mobile sizes.

## Authentication integration blocker

The supported backend fixture is `AuthFlowIntegrationTest`, which creates its users inside a Testcontainers `MongoDBContainer("mongo:7.0")`. It is not a production or running-app account.

The isolated test environment could not start in this workspace:

- `docker version` reported that the daemon is unavailable at `npipe:////./pipe/docker_engine`.
- Targeted command `.\mvnw.cmd -Dtest=AuthFlowIntegrationTest test` was attempted with JDK 21 but stopped before test execution because Maven could not create `C:\.m2\repository`.

No authorized development account was available. Consequently, frontend login against the real backend, refresh rotation, cookie session recovery and logout remain **blocked and not runtime verified**. The frontend E2E 401 is a failure-path check only. No authentication bypass, use of fixture credentials against the running app, backend modification or security weakening occurred.

## Gate

R3’s frontend correction and R8 pass their frontend checks. The authentication integration requirement remains blocked by the unavailable Docker daemon and Maven repository path. No authenticated dashboard or unrelated finding was started.

## Verification status distinction

- **Frontend authentication behavior:** verified at component/browser level for form submission, duplicate prevention, and safe failure feedback.
- **Actual login:** unverified.
- **Refresh-token behavior:** unverified.
- **Session recovery:** unverified.
- **Logout:** unverified.

The Playwright 401 interception is failure-path coverage only and does not change any of these four integration statuses.
