# R7 Security and Authorization Report

## Verified

- Login, refresh, and logout were exercised through the real browser UI against an isolated test-profile Spring server and disposable MongoDB.
- The test profile issued an HttpOnly, SameSite=Strict refresh cookie scoped to `/api/v1/auth`. Secure=false is specific to local HTTP test execution. No refresh cookie or access token was copied into artifacts.
- The frontend did not persist an access/auth/token key in local or session storage. Access-token use remained in the existing module memory implementation.
- Logout cleared the cookie, cleared the in-memory user state, and prevented protected-route access after reload/direct navigation.
- Source inspection found authenticated API routes protected by Spring Security and project membership checks in project-scoped controllers. `ComparisonService` additionally validates project ownership of referenced runs and policy.
- `AuthFlowIntegrationTest` passed 10 tests, including refresh reuse/rotation, expired token, origin validation, concurrent refresh and logout revocation.

## Not verified

- Existing API integration suites `AuthAndBolaIntegrationTest` (2 tests), `BolaMatrixIntegrationTest` (5), and `ProjectAuthorizationIntegrationTest` (1) were run against disposable MongoDB: **8 passed, 0 failed**. These establish the covered API/project authorization scenarios, not the frontend permission-denied UI.
- Browser-driven cross-project BOLA requests, role matrices and permission-denied UI states were not executed. Project membership behavior was not exercised through the authenticated browser UI.
- API provider secret masking was not exercised through a populated model configuration; no provider key was entered.
- HTTPS Secure-cookie behavior, production origin policy, multi-tab races and browser back-button session behavior were not tested.
- Error output/log redaction was inspected at source level only, apart from the generic login UI behavior covered by earlier frontend tests.

## Safety

No production data or credentials were used. No security setting, filter, password encoder, cookie attribute, permission, ACL, or system policy was weakened. No destructive tests were run.

**Security gate:** PARTIAL. Authentication lifecycle and API BOLA/role suites passed in isolation; browser authorization states and populated secret masking remain unverified.
