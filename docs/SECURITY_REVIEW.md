# Security Review — LLMQ

> **Status notice (2026-12-11):** The threat model and detailed sections below are a historical review draft. Several settings and coverage claims have changed or were never verified; do not treat that draft as current security evidence. The source-derived audit and exact known risks are in [docs/qa/SECURITY_AUDIT.md](qa/SECURITY_AUDIT.md), endpoint roles in [API_CONTRACT.md](API_CONTRACT.md), and release status in [docs/qa/RELEASE_READINESS.md](qa/RELEASE_READINESS.md).

## Current Source Snapshot (Not a Penetration Test)

- Authentication uses Argon2 password encoding, JWT bearer access, and an opaque rotating refresh token in an HttpOnly `llmq_refresh` cookie. The cookie uses SameSite `Strict`; its `Secure` flag follows `COOKIE_SECURE`. Refresh/logout validate `Origin` or `Referer` against configured origins.
- Model API credentials use a write-only `apiKey` request field and are encrypted before persistence. The response DTO omits the key. Legacy persisted credentials have not been audited or migrated; master-key rotation is not implemented.
- The provider URL guard blocks loopback, private and selected special-use addresses. OpenAI-compatible HTTP redirects are disabled and a response timeout is configured. DNS rebinding and deployment proxy behavior remain unverified.
- Project membership/roles are enforced in controllers and selected BOLA tests pass; the entire route matrix has not received automated authorization coverage. Current roles and routes are documented in `docs/API_CONTRACT.md`.
- Security headers and origin-restricted CORS are configured in Spring Security. Rate limiting is in-memory/process-local, so it is not shared across replicas.
- `POST /models/{modelId}/test` exists, but only the mock provider is actually tested; live provider connectivity is deliberately disabled there.
- `npm audit` reported 0 vulnerabilities. Docker Scout found 0 critical/2 high frontend runtime-image findings; the backend image scan stalled and remains incomplete. No production environment, external provider, penetration test, or production secret store was used. Current evidence is in `docs/qa/SECURITY_AUDIT.md` and `docs/qa/TEST_EXECUTION_REPORT.md`.

The remainder preserves the earlier threat-model and control-planning context. Its detailed values and “known gaps” are historical unless confirmed above or in the current QA audit.

## Historical Threat Model Summary (Superseded)
| Asset | Threat | Mitigation |
|-------|--------|------------|
| User credentials | Credential stuffing, brute force | Argon2id hashing, login throttling (5/min), generic error messages |
| Access tokens | Theft, replay | Short-lived (15 min), in-memory only, HTTPS only |
| Refresh tokens | Theft, reuse, rotation bypass | HttpOnly/Secure/SameSite cookie, rotation on use, reuse detection revokes family, 14-day TTL |
| Provider API keys | Exposure in logs, DB, frontend | AES-256-GCM envelope encryption, write-only in API, never logged, redacted from exceptions |
| SSRF via provider endpoints | Internal service access | HTTPS-only, DNS resolve, block loopback/link-local/private/metadata (IPv4/IPv6), redirect validation |
| BOLA/IDOR | Cross-project data access | Every query project-scoped; membership checked in all controllers |
| XSS | Malicious input rendered | React auto-escapes; CSP `default-src 'none'`; no `dangerouslySetInnerHTML` |
| CSRF | State-changing requests | Refresh/logout require `Origin` header; SameSite=Lax cookies; double-submit not needed for cookie+JWT hybrid |
| Injection | MongoDB, prompt injection | Spring Data parameterized queries; prompt templates use safe substitution (not `eval`); LLM judge uses structured output |
| Rate abuse | DoS, cost runaway | Per-endpoint rate limits; executor queue/pool bounds; provider timeouts |
| Audit trail | Repudiation | Immutable audit logs for auth, admin, data mutations |

## Historical Authentication & Session Plan (Superseded)

### Password Security
- **Algorithm**: Argon2id (Spring Security `PasswordEncoder` default)
- **Salt**: Per-user, 16 bytes
- **Work factor**: Default (memory=4096KB, iterations=3, parallelism=1)

### JWT Access Tokens
- **Algorithm**: HS256
- **Claims**: `sub` (userId), `roles`, `iat`, `exp` (15 min)
- **Storage**: In-memory only (React state), never localStorage/sessionStorage
- **Validation**: Signature + expiry + user status (ACTIVE) on each request

### Refresh Tokens
- **Format**: Opaque random (32 bytes), SHA-256 hashed in DB
- **Cookie**: `llmq_refresh`, `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/api/v1/auth`, `Max-Age=1209600` (14 days)
- **Rotation**: New token issued on every successful refresh; old token invalidated
- **Reuse Detection**: If rotated token reused → entire family revoked, audit `AUTH_REFRESH_REUSE_DETECTED`
- **Concurrency**: Single-flight refresh (promise deduplication in frontend); backend handles concurrent requests with one winner
- **Revocation**: On logout, password change, disable user, reuse detection, expiry
- **CSRF Protection**: `Origin` header required on `/refresh` and `/logout`; validated against allowlist

### Session Restoration
- On page reload: frontend calls `/auth/refresh` (cookie sent automatically) → gets new access token → calls `/me` → hydrates auth context
- If refresh fails (expired/revoked): clears access token, redirects to login

## Historical Authorization Claims (Superseded; See Current API Contract)

| Role | Project Scope | Capabilities |
|------|---------------|--------------|
| **ADMIN** | Project | Manage members, settings, delete project, all Editor+Viewer actions |
| **EDITOR** | Project | Create/edit datasets, prompts, models, runs, comparisons, gates |
| **VIEWER** | Project | Read-only access to all project resources |

- **Account-level ADMIN**: Can create projects (separate from project roles)
- **Enforcement**: Every controller method checks `ProjectMemberRepository.findByProjectIdAndUserId`
- **BOLA Protection**: All repository queries include `projectId`; no global lookups by ID alone

## Historical Cryptography Plan (Some Details Superseded)

### Provider API Key Encryption (Envelope Encryption)
```
Master Key (32 bytes, from CRYPTO_MASTER_KEY env) → PBKDF2 (100k iter, 16-byte salt) → Key Encryption Key (KEK)
                                          ↓
Data Key (32 bytes, random per key) → AES-GCM (random 12-byte nonce) → Encrypted Data Key + Ciphertext + Tag
                                          ↓
Stored in ModelConfig: encryptedApiKey = base64(salt || nonce || encryptedDataKey || ciphertext || tag)
```
- **Algorithm**: AES-256-GCM
- **Nonce**: 12 bytes, cryptographically random, never reused
- **Key Rotation**: Versioned encryption config (not yet implemented); `EncryptionKeyConfig` supports multiple key versions
- **Decryption**: Only in `JobRunner.getProvider()` at execution time; never returned in API responses

### TLS
- **Development**: HTTP (localhost), `COOKIE_SECURE=false`
- **Production**: HTTPS required, `COOKIE_SECURE=true`, HSTS preload

## Historical SSRF Design (Current Behavior Differs)

### Allowed
- HTTPS URLs only
- Public internet hosts (DNS resolves to public IPs)

### Blocked (IPv4 & IPv6)
- Loopback: `127.0.0.0/8`, `::1/128`
- Link-local: `169.254.0.0/16`, `fe80::/10`
- Private: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7` (ULA)
- Multicast: `224.0.0.0/4`, `ff00::/8`
- Reserved: `0.0.0.0/8`, `240.0.0.0/4`, `::/128`, `::ffff:0:0/96`
- Cloud metadata: `169.254.169.254`, `[fe80::...]` (provider-specific)

### Validation Flow
1. Parse URL → must be HTTPS
2. Resolve hostname → get all IPs (A/AAAA records)
3. For each IP → check against blocked CIDRs
4. If any IP blocked → reject
5. Follow redirects (max 5) → revalidate each target

## Historical Rate-Limit Targets (Verify Configuration)

| Endpoint | Limit | Window |
|----------|-------|--------|
| `POST /auth/login` | 5 | minute |
| `POST /auth/refresh` | 20 | minute |
| `POST /auth/logout` | 20 | minute |
| `POST /projects/{id}/runs/{id}/execute` | 10 | minute |
| Default | 100 | minute |

- **Implementation**: `RateLimitFilter` with in-memory bucket (per IP + user)
- **Response**: 429 with `Retry-After` header, Problem Details body

## Historical Request/Response Hardening Plan

- **Max Request Body**: 10 MB (Spring `max-request-size`)
- **Security Headers** (via `SecurityHeadersFilter`):
  - `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (prod only)
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **CORS**: Allowlist from `CORS_ALLOWED_ORIGINS`; `Access-Control-Allow-Credentials: true`
- **Error Handling**: `ApiExceptionHandler` returns Problem Details; no stack traces in production

## Historical Audit-Logging Plan

| Event | Action | Details |
|-------|--------|---------|
| Login success | `AUTH_LOGIN_SUCCESS` | userId, IP, UA |
| Login failure | `AUTH_LOGIN_FAILED` | email (hashed), IP, UA |
| Refresh success | `AUTH_REFRESH_SUCCESS` | userId, IP |
| Refresh reuse | `AUTH_REFRESH_REUSE_DETECTED` | userId, familyId |
| Refresh expired | `AUTH_REFRESH_EXPIRED` | userId |
| User disabled | `AUTH_REFRESH_DISABLED` | userId |
| Logout | `AUTH_LOGOUT` | userId |
| Project create | `PROJECT_CREATE` | projectId, userId |
| Member add/remove | `PROJECT_MEMBER_ADD/REMOVE` | projectId, targetUserId, role |
| Run execute | `RUN_EXECUTE` | runId, projectId, modelConfigId |
| Comparison create | `COMPARISON_CREATE` | comparisonId, baselineRunId, candidateRunId |

- **Storage**: `AuditLog` collection (append-only, TTL not configured)
- **Fields**: `id`, `userId`, `action`, `resourceType`, `resourceId`, `ip`, `userAgent`, `metadata`, `timestamp`

## Historical Secrets-Management Plan

| Secret | Source | Rotation |
|--------|--------|----------|
| `JWT_SECRET` | Env var (base64, ≥32 chars) | Manual (redeploy) |
| `CRYPTO_MASTER_KEY` | Env var (base64, 32 bytes) | Manual (key versioning planned) |
| `MONGODB_URI` | Env var | Manual |
| Provider API keys | User input → encrypted at rest | User-initiated update |

- **No secrets in**: Git history (gitleaks enforced), Docker images, logs, frontend bundles, error responses
- **Gitleaks**: Runs in CI; config in `.gitleaks.toml`

## Historical Known Security Gaps (Superseded; See Current QA Audit)

1. **Encryption key rotation not implemented** — `EncryptionKeyConfig` exists but no rotation workflow
2. **No audit log retention/TTL** — Logs accumulate indefinitely
3. **Provider connection test not implemented** — Cannot verify key validity before save
4. **Prompt injection in LLM judge** — Judge pipeline uses structured output but prompt construction not hardened
5. **No WebAuthn/MFA** — Password-only authentication
6. **Cookie domain not restricted** — Should set `Domain` in production
7. **No certificate pinning for provider calls** — Relies on system trust store
8. **Rate limit storage in-memory** — Not shared across replicas (needs Redis for horizontal scaling)

## Historical Compliance Mapping (Not a Compliance Assessment)
- **OWASP Top 10 2021**: A01 (Broken Access Control) — mitigated by project-scoped queries; A02 (Crypto) — AES-GCM envelope; A03 (Injection) — parameterized queries; A07 (Auth) — JWT + rotating refresh; A10 (Logging) — audit logs.
- **OWASP LLM Top 10**: LLM01 (Prompt Injection) — judge uses structured output; LLM02 (Insecure Output Handling) — frontend sanitizes; LLM04 (Model DoS) — executor bounds; LLM06 (Sensitive Info Disclosure) — keys encrypted; LLM07 (Insecure Plugin Design) — SSRF guard.
