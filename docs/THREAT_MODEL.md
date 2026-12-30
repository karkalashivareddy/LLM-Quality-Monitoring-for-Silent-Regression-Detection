# Threat model for the local LLMQ stack

This document describes the implemented self-hosted application at the release candidate. It is a design review, not a certification. The deployment boundary is a loopback-bound Docker Compose frontend, Spring Boot API, and MongoDB replica set. A production installation needs its own TLS ingress, network policy, secret management and retention policy.

## Assets and trust boundaries

| Boundary | Sensitive assets | Main risk | Implemented control |
|---|---|---|---|
| Browser to API | Account credentials, access and refresh tokens | Session theft, cross-origin requests | Argon2id password hashes, expiring JWT, rotating HttpOnly refresh cookie, origin/CORS checks, login throttling |
| API to MongoDB | Project data, evaluation outputs, scores, snapshots, provider credentials | Cross-project reads or unauthorized writes | Project membership and role checks, encrypted provider credentials, scoped services and authorization tests |
| Runner to provider | Prompts, case data, provider credential | SSRF, provider cost, data disclosure | Configured provider adapter, SSRF guard, redirect blocking, timeout, bounded executor and queue |
| Evaluation data to UI | Untrusted model output and dataset text | Script injection or misleading evidence | React text rendering, content security headers, paired statistical decision policy |

## Current operating limits

- Compose binds application and database ports to loopback. It is not a hardened public ingress. Operators must provide TLS and restrict access before using real or sensitive data.
- The executor is process-local and provider calls can be made at least once after an interrupted run. The existing recovery path checks snapshot integrity and resumes pending items. This is not a distributed queue.
- Judge classes and calibration fixtures exist, but normal JobRunner execution registers deterministic metrics and does not expose a supported general LLM-as-judge workflow. Do not rely on judge scores as a release gate.
- CI exit-code tooling, alert webhooks, machine API keys, multi-factor authentication and a distributed rate limiter are not implemented.
- The local administrator bootstrap must be disabled after initial provisioning. `.env`, signing keys, encryption keys, local demonstration credentials and database volumes must not be committed or distributed.
- Audit metadata can contain IP addresses and user agents. There is no automated retention or purge policy for a production installation.
- Provider endpoints and credentials must be explicitly configured; live paid-provider calls were not part of release verification.

## Verification

The release checklist records revision-scoped authentication, object authorization, SSRF, statistical, dependency and image scan evidence. A historical scan or test result does not certify a newer source revision or image digest. See [verification](VERIFICATION.md) and [known limitations](KNOWN_LIMITATIONS.md).
