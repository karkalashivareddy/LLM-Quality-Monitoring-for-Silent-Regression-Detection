# ADR-0004: Security Baseline and LLM-Specific Controls

- **Status:** Proposed (Phase 0 approval pending owner review)
- **Date:** 2026-12-03

## Context

The platform handles user accounts, API keys, provider credentials, possibly sensitive evaluation data, and untrusted LLM outputs. It also uses LLMs as judges, creating prompt-injection and output-handling risks.

## Decision

Implement security as a baseline feature, tiered:

### Tier 1 (mandatory)
- Argon2id passwords; short-lived access tokens + rotating refresh cookies.
- RBAC + project membership checks on every data access; automated BOLA tests.
- Bean Validation, size limits, project-scoped MongoDB queries, safe upload parsing.
- Secrets in env; provider credentials encrypted at rest (AES-256-GCM, key version); CI keys hashed and shown once.
- Strict security headers, CSP (no inline script), CORS allow-list, HTTPS assumption.
- Structured logs with redaction; no stack traces in problem+json; append-only audit log.
- Pinned dependencies/lockfiles, dependency scanning, gitleaks, SBOM, non-root containers.

### Tier 2 (mandatory, LLM-specific)
- Map controls to OWASP Top 10 for LLM Applications 2025.
- Judge prompt injection defenses: delimited untrusted blocks, instruction hierarchy, strict JSON schema, no judge tools/network.
- Never render model output as HTML; sanitize markdown.
- Content capture opt-in; retention/purge; optional PII redaction.
- Budget caps, concurrency/rate limits, max tokens, kill switch.
- SSRF guard for provider base URLs (https, block private/link-local unless explicit local admin config, resolve-then-pin, no private redirects).

### Tier 3 (time permitting)
- TOTP 2FA for ADMIN, KMS envelope encryption, defense-in-depth project-scoped query checks (MongoDB has no row-level security), signed audit hash chain, SAST/DAST/image signing, webhook HMAC replay protection, rotation drills.

## Alternatives Considered

### Minimal auth now, harden later
- **Pros:** faster early demos.
- **Cons:** unsafe foundation; expensive retrofit; rejected.

### Full enterprise security in MVP
- **Pros:** strong posture.
- **Cons:** scope risk; implement Tier 1+2 first, track Tier 3 in backlog.

## Consequences

- Positive: reduces common web and LLM-app risks early.
- Positive: makes security claims auditable.
- Negative: adds implementation complexity and test burden.
- Mitigation: phase gates include security checks; residual risks documented honestly.
