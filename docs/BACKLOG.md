# Backlog — P33

> Deferred items are tracked here. Nothing in this file is implemented unless moved to PROGRESS with evidence.

## Planned / Deferred

| ID | Item | Reason deferred | Target |
|---|---|---|---|
| B1 | Add LICENSE after owner decision | License not chosen by owners | Before public release |
| B2 | External queue/worker (Redis/SQS/Kafka) replacing in-process executor | MVP simplicity; JobRunner seam exists | Post-v0.1 |
| B3 | OIDC/SSO enterprise auth | MVP uses local auth | Post-v0.1 |
| B4 | KMS/HSM envelope encryption for provider credentials | MVP uses env key-version AES-GCM | Tier 3 / Post-v0.1 |
| B5 | TOTP 2FA for ADMIN | Tier 3 | Phase 11/Backlog |
| B6 | MongoDB project-scope defense in depth + signed audit hash chain | MongoDB has no row-level security; query scoping and membership checks remain mandatory | Post-v0.1 |
| B7 | SAST/DAST/image signing in CI (CodeQL/Semgrep/ZAP/Trivy/signing) | Tier 3/time permitting | Phase 11/12 |
| B8 | Embedding-based semantic metrics with project-namespaced vectors | Optional; requires embedding provider | Post-v0.1 |
| B9 | Multi-model/provider benchmarking matrix UI | Scope control | Post-v0.1 |
| B10 | Production alert integrations beyond webhook (email/Slack/PagerDuty) | MVP webhook first | Post-v0.1 |
| B11 | Automated dataset generation/curation | Future enhancement; risk of synthetic bias | Post-v0.1 |
| B12 | Advanced anomaly detection beyond EWMA/CUSUM | MVP control charts first | Post-v0.1 |
| B13 | Real-provider live benchmark runs | Requires keys/cost; opt-in only | Phase 12 optional |
| B14 | Full i18n/localization | Not required for MVP | Post-v0.1 |
| B15 | PDF report export | Markdown/JSON export first | Post-v0.1 |
