# Security Audit — 2026-12-11

This is a source review and automated test summary, not a penetration test. It covers the current worktree and does not establish production security.

## Verified improvements

- Model provider credentials are accepted through a write-only `apiKey` field, encrypted before persistence, and omitted from response DTOs. `JudgeService` decrypts only for provider use.
- Missing provider configuration fails closed. OpenAI-compatible redirects are disabled, response timeouts are set, and provider error bodies are no longer copied into exception messages.
- `SSRFGuard` rejects selected special-use/private IPv4/IPv6 ranges and unsafe URL forms. Tests include metadata, IPv4-mapped loopback, reserved ranges and URL credentials/fragments.
- Run creation checks project ownership for dataset, prompt and model references. Caller-provided completion evidence endpoints were removed.
- Comparison creation checks project scope, completed runs, dataset compatibility and paired scores. Gate mutation requires ADMIN/EDITOR.
- Dataset version creation now requires ADMIN/EDITOR; `BolaMatrixIntegrationTest.viewerCannotCreateDatasetVersion` verifies VIEWER receives 403.
- Automated evidence: full Java 21/Maven suite **219 tests, 0 failures/errors/skips**, JaCoCo line coverage **86.59%**. Includes auth/BOLA, role denial, credential, SSRF, provider HTTP/redirect/error-redaction and mock-backed run-to-alert tests.
- Frontend CI and Docker build use Node 22. Frontend dependency audit reports 0 vulnerabilities.
- Frontend container runs as unprivileged `nginx` (UID 101). Compose health checks passed for MongoDB, backend and frontend.

## Findings and remaining risk

| Severity | Risk | State / required action |
|---|---|---|
| High | Frontend runtime image has 2 high-severity findings (`busybox`, `musl`) after available Alpine package updates. | Docker Scout frontend policy failed (4/7). Resolve or formally assess both findings; review the scanner report before release. |
| High | Backend runtime image scan did not complete. | Docker Scout remained at indexing and was cancelled; no clean result is claimed. Complete a backend scan. |
| High | Existing persisted provider keys may predate encryption and may be plaintext. | No deployed database was inspected or migrated. Identify legacy rows, migrate/rotate before rollout, and validate recovery. |
| High | `CRYPTO_MASTER_KEY` rotation and recovery procedures are not implemented. | Implement/rehearse key-version migration, backup, rotation, rollback and failure recovery before production. |
| High | DNS rebinding and network-proxy SSRF behavior remain unverified. | Static/private-address tests pass and redirects are disabled; test resolution-to-connect pinning, DNS rebinding and production egress/proxy rules. |
| Medium | In-memory rate limiting is process-local. | Suitable only for a single backend instance; configure a shared gateway limiter before horizontal scaling. |
| Medium | Trusted proxy/client-IP boundaries, async correlation propagation and audit retention were not validated against deployment topology. | Set and verify operational policy before public production deployment. |
| Medium | Full auth matrix across all changed endpoints and cancellation/failure races are not covered. | Add remaining cross-project/resource-role tests and concurrent lifecycle tests. |

## Container scan evidence

- `docker scout quickview llmq-release-check-frontend:latest`: 0 critical, 2 high; non-root policy passed; policy overall failed (4/7), also flagging 17 copyleft-licensed packages and missing supply-chain attestations.
- `docker scout cves llmq-release-check-frontend:latest --only-severity critical,high --format only-packages --only-vuln-packages`: high findings listed for `busybox` and `musl`; no critical findings in the final image.
- Backend image scan: BLOCKED while indexing. This was not counted as a passing scan.
- `npm.cmd audit --audit-level=moderate`: 0 vulnerabilities.

## Not tested

No external provider, production secret store, deployed reverse proxy, production database, penetration test, browser-based security review, or live credential flow was exercised. The app is not security-cleared for production solely because automated tests pass.
