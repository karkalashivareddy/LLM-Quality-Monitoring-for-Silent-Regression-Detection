# R7 Authentication Runtime Report

## Scope and environment

Actual browser authentication was run against a Spring Boot `test` profile with Testcontainers MongoDB 7. A UUID-scoped active user was created through the existing `UserRepository` and Argon2 `PasswordEncoder` in test setup. The UI sent the normal login request to the running backend. No success response was mocked, no production account was used, and no auth filter/configuration was weakened.

Evidence: `backend/src/test/java/com/klef/llmq/backend/api/AuthBrowserReviewTest.java`, `frontend/tests/r7-auth.e2e.ts`, and `docs/qa/review-evidence/r7-auth-projects-desktop.png`.

## Results

| Scenario | Result | Evidence / boundary |
|---|---|---|
| Valid login via form | PASS | Real POST returned 200; protected `/projects` rendered. |
| Refresh cookie | PASS | Browser observed `llmq_refresh`, HttpOnly, SameSite Strict, path `/api/v1/auth`; Secure=false only in isolated HTTP test profile. Cookie value is not reported. |
| In-memory access token | PASS | Reload forced fresh JS context; no access/auth/token key was found in local/session storage. A non-auth theme preference can exist. |
| Session recovery | PASS | Reload sent actual refresh request; 200 returned and cookie value rotated. Values were compared in memory only. |
| Logout | PASS | Actual logout action sent backend request; cookie was cleared and protected `/projects` redirected to `/login`. |
| Invalid password / malformed / empty input | Partial | Backend `AuthFlowIntegrationTest` verifies invalid credentials and malformed payload; earlier frontend tests exercise error rendering. Those negative cases were not repeated as actual-browser responses in this run. |
| Duplicate submit / Enter | Frontend verified | Existing phase tests cover both paths against the frontend. They were not rerun through this successful-account browser harness. |
| Refresh reuse, expiration, origin check, concurrency | Backend integration verified | `AuthFlowIntegrationTest` covers rotation/reuse, expired token, origin guard, concurrent refresh and logout revocation; this is API integration evidence, not browser coverage. |
| Network outage, multi-tab, Secure cookie over HTTPS | Not tested | No such runtime scenario is claimed. |

The earlier 401 on initial app mount, before login and with no cookie, is expected. The page handles this by remaining unauthenticated. It is not counted as session recovery failure.

## Status distinction

- **Frontend authentication behavior:** verified by component and browser tests.
- **Actual login:** verified in the isolated test environment only.
- **Refresh-token behavior:** verified in the isolated test environment only.
- **Session recovery:** verified in the isolated test environment only.
- **Logout:** verified in the isolated test environment only.

These results do not establish an authorized production account or production session behavior.
