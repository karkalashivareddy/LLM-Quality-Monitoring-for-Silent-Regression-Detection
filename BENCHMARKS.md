# Performance and statistical evidence

The former benchmark table dated 2026-12-03 was removed because its detector rates, API latency, resource usage, bundle sizes, Lighthouse score and security scan counts lacked attributable raw results for the current revision. Its summary also described 420 ms as the maximum API P99 while listing 850 ms for comparisons. None of those numbers is a v1.0.0 measurement.

Reproducible statistical known-answer and seeded simulation tests are in `backend/src/test/java/com/klef/llmq/backend/stats/`. The methods, decision policy and operating limits are described in [the methodology](docs/METHODOLOGY.md).

Revision-scoped frontend measurements are in [verification](docs/VERIFICATION.md). Lighthouse scores vary materially with host conditions; report the revision, browser, viewport, throttling, run count and raw artifacts when making a performance claim. The application has no verified API latency or throughput service-level objective.

Security results require a scan of the exact source revision or built image digest. See [verification](docs/VERIFICATION.md) and [known limitations](docs/KNOWN_LIMITATIONS.md) for the scope of completed checks.
