# LLMQ technical audit

## Scope and verdict

Repository: https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection

Inspected revision: 7beb27f376ec4bdd11b2d68bf031e09ee6012c5e (shallow clone, main at inspection). Findings apply to this revision.

The project has a coherent evaluation workflow and useful separation between HTTP, persistence and statistical code. The current statistical implementation has reproducible defects that can change release decisions. Do not rely on its verdicts for automated production release blocking until the statistical core is corrected and independently validated.

This is a risk-focused source audit, not a completed word-by-word review of every tracked line. The repository has 383 tracked files and approximately 46,000 lines including documentation, tests and lockfiles. The inventory lists every tracked file, its size and hash. Detailed review focused on statistical methods, comparison and execution services, authorization, provider boundaries, snapshots and frontend entry points. Other files were inventoried or searched, and require a full manual review before any exhaustive signoff. No upstream changes were made.

## Product and architecture

A project contains datasets, prompt versions, model configurations, runs, gate policies and alerts. A run selects a dataset version, prompt version and model configuration. The execute endpoint materializes run items, creates a snapshot and submits work to a bounded executor. The worker renders prompts, invokes the provider, computes metrics, stores scores and streams progress via SSE. Completed runs generate trend points.

A comparison requires completed runs on the same dataset version and pairs items using dataset item IDs. It builds binary and continuous score matrices, invokes the detector, persists a report and may generate an alert. The frontend is a React/TypeScript application with protected project routes and a public illustrative observatory. Spring Boot and MongoDB provide the API and persistence. MongoDB transactions require a replica set or sharded deployment.

Key paths are relative to backend/src/main/java/com/klef/llmq/backend/ unless otherwise specified.

| Layer | Entry points | Responsibility |
|---|---|---|
| API | api/EvalRunController, api/JobRunnerController, api/ComparisonController | Authenticate, check project roles, dispatch operations |
| Execution | executor/JobRunner, service/EvalRunService | Provider calls, per-item scoring, state and progress |
| Statistics | stats/*, detect/RegressionDetector | Paired tests, intervals, multiplicity, verdict |
| Evidence | service/RunSnapshotService, service/DatasetService | Hashes and version integrity |
| Storage | domain/*, repository/*, config/MongoMigrationRunner | Documents, queries, indexes and migrations |
| Security | security/*, crypto/*, config/SecurityConfig | Tokens, request origins, rate limits and encryption |
| UI | frontend/src/App.tsx, api/client.ts, api/hooks.ts, pages/* | Routing, API state, screens and charts |

## Findings

### 1. High — Holm adjustment uses original order for the cumulative maximum

Location: stats/HolmBonferroni.java:10–30. The implementation sorts p-values, writes scaled values back to original indices, then applies the cumulative maximum in original index order. Holm requires the cumulative maximum in sorted p-value order before restoring original indices.

Executed example: input [0.04, 0.001, 0.03] returned [0.04, 0.04, 0.06]. Correct values are [0.06, 0.003, 0.06]. At alpha 0.05 the first metric can be incorrectly rejected. The correction feeds RegressionDetector.java:91–109, affecting verdicts.

Fix by accumulating in sorted order and scattering afterward. Validate finite values in [0,1]. Add permutation-equivariance tests and cross-check random vectors against R p.adjust(method='holm').

### 2. High — Exact McNemar underflows for large discordant counts

Location: stats/McNemarTest.java:14–24,39–51. The binomial CDF starts with 0.5^n in a double. At n=1100 this rounds to zero and every recurrence term stays zero.

Executed example: b=550, c=550 returned p=0.0. Correct two-sided exact p=1.0. A balanced pair should never be called significant. Other large-count cases also produce incorrect p-values.

Fix using a stable binomial survival/CDF implementation or log-space summation. Test balanced and imbalanced counts above 1,100, symmetry and agreement with SciPy binomtest.

### 3. High — Power calculations and normal quantile signs are incorrect

Location: stats/PowerAnalysis.java:7–33,36–53,63–96. The tail branch reverses signs for standard normal quantiles. For p=0.975 the approximation returns a negative quantile. The McNemar formula also treats discordant probability as an ordinary independent proportion and rejects negative effect direction in required-N calculation.

Executed example: OR=1, n=200, discordance=0.2, alpha=0.05 returned estimated power 0.841887. A correctly calibrated null test should have rejection probability near or below alpha, depending on the test. Required N returned Integer.MAX_VALUE. These values influence sample guidance.

Fix quantile signs and use a validated paired binary power method based on discordant probabilities. Check reciprocal odds ratios, null effects, finite-sample exact power and monotonicity. For paired t power, use a noncentral t implementation or explicitly label the approximation.

### 4. High — A single identical observation can pass a gate

Location: detect/RegressionDetector.java:72–79,95–135,204–223. Verdict logic uses a bootstrap interval and practical tolerance. It does not enforce target power or a minimum sample count before PASS. A degenerate bootstrap interval from one identical pair is [0,0].

Executed example: one binary pair [1] versus [1], tolerance 0.05, target power 0.8 returned PASS. Evidence is inadequate for a reliable non-inferiority decision.

Define the intended null and alternative for each gate, compute uncertainty relative to the practical threshold, and return INCONCLUSIVE when evidence is insufficient. Establish sample-size rules before testing. Do not treat failure to reject zero difference as proof of equivalence. A significant difference from zero can still have an interval overlapping the tolerance boundary.

### 5. High — Cancellation mutates a job before verifying its project ownership

Location: api/JobRunnerController.java:81–86; executor/JobRunner.java:126–130; service/EvalRunService.java:82–87,43–48. The controller checks membership in the URL project, then calls cancelRun(runId) before markCancelled validates run ownership. An editor of one project who knows another active run ID can set that other job's cancellation flag. The later ownership check can reject the request after the side effect.

Fix by loading and authorizing the run against the project before touching the executor. Pass project identity into the cancellation operation and verify it there as defense in depth. Add a two-project test asserting both a denied response and that the target job continues.

### 6. High — Snapshot is not the execution source of truth

Location: service/RunSnapshotService.java:61–97; api/JobRunnerController.java:69–78; executor/JobRunner.java:140–156,192–219. A model snapshot is saved, but the worker resolves the current model configuration and rereads parameters for each item. The provider can use an updated model or endpoint after snapshot creation. Parameters can change between items.

Freeze a validated execution configuration at start and execute exclusively from it. Store an immutable model revision and secret reference, avoid recording raw credentials, and test updates during a queued or running job.

### 7. High — Rate limiting trusts caller-supplied forwarding headers and grows without a bound

Location: security/RateLimitFilter.java:21,52–65,109–118. The filter accepts X-Forwarded-For and X-Real-IP directly, then keys a ConcurrentHashMap by IP plus full request URI. No eviction is present. A directly reachable service can accept spoofed identities, and unique paths or header values create more entries.

Only accept forwarded headers from trusted proxies, strip incoming client-supplied forwarding values at the edge, bound and expire buckets, and rate-limit normalized route groups. Use a shared gateway/store for multiple instances. Test spoofed headers, random paths and concurrent window resets.

### 8. High — DNS validation and connection resolution are separate

Location: crypto/SSRFGuard.java:39–80; provider/OpenAICompatibleProvider.java:25–36. The guard resolves and checks addresses, then the HTTP client independently resolves the hostname. Redirects are disabled, which helps. DNS changes between validation and connection remain a risk.

Enforce egress policy at connection time, pin validated addresses while preserving TLS hostname verification, or use a controlled egress proxy. Test DNS rebinding and IPv4/IPv6 edge cases in an isolated environment. This is a static risk finding, not a demonstrated network exploit.

### 9. Medium — Default comparison policies suppress alerts

Location: service/ComparisonService.java:63–65,136–140; service/AlertService.java:24–33. When no gatePolicyId is provided the default policy is used but the report stores null for the policy ID. AlertService immediately returns for null IDs. A default-policy regression therefore produces no alert.

Persist an explicit versioned default policy or support a stable default identity. Test regression, inconclusive and improvement outcomes with and without a supplied policy ID.

### 10. Medium — Real provider latency is reported as zero

Location: provider/OpenAICompatibleProvider.java:58–74; executor/JobRunner.java:157–159. The real provider constructs LLMResponse with latency 0. LatencyMetric returns that value, so latency-based comparisons cannot detect real slowdown.

Measure elapsed time with a monotonic clock around the request and define whether retry time is included. Add a delayed local HTTP stub test. Separately record provider time, retry count and end-to-end time.

### 11. Medium — Frontend query cache survives logout

Location: frontend/src/api/client.ts:3–11; frontend/src/contexts/auth.tsx:75–82; frontend/src/api/hooks.ts:353 onward. Queries are cached for five minutes and keyed by project or resource. Logout clears the token and user but does not clear the shared QueryClient. A second user in the same browser session may see stale cached data before or during authorization failures.

Cancel and clear queries and mutations on logout and account change. Partition sensitive cache keys by user/session and test switching between accounts. Server-side authorization remains mandatory.

### 12. Medium — Bootstrap boundaries and numerical inputs are not validated

Location: stats/PairedBootstrap.java:10–48. For one resample the upper index becomes -1, which the standalone Java check reproduced. Percentile alpha is not checked; non-finite values can contaminate results. Production detector uses 10,000 resamples, so the one-resample failure is an API edge case.

Define a quantile convention, validate alpha and minimum resample count, handle endpoints and non-finite values, and compare against SciPy percentile bootstrap on paired data.

### 13. Medium — Statistical work can become expensive

Location: detect/RegressionDetector.java:78,191–201,204–211; service/ComparisonService.java:75–110. Bootstrap performs 10,000 resamples and continuous tests perform 20,000 sign flips per metric. The variance loop recomputes mean(diffs) for each observation, giving quadratic work. Comparison also issues score queries for each pair and metric inside a transaction.

Compute the mean once, batch-fetch scores, cap request size and metric count, and move heavy comparison work to bounded jobs. Benchmark at representative dataset sizes and add cancellation and time budgets.

### 14. Medium — Judge capabilities are largely disconnected from the default execution path

Location: metrics/MetricRegistry.java:23–25; service/EvalRunService.java:129–140; judge/StructuredJudge.java:179–203; service/EvaluationService.java:62–73. Default registered metrics are exact_match and latency_ms. The execution service iterates that registry. Judge classes and other metrics exist, but their presence alone does not establish that normal runs use them. The standalone EvaluationService path has a separate judge map.

Expose explicit per-run metric and judge configuration, wire it to execution, and verify persisted judge evidence. StructuredJudge accepts a schema argument but parses fields manually with asDouble/asText coercion and does not enforce additionalProperties. Validate actual JSON types and schema; treat malformed results as errors. Calibrate judges against human labels and assess bias.

### 15. Medium — Snapshot hashing is not canonical or authenticated

Location: service/RunSnapshotService.java:147–185. Hash content uses Map.toString and map iteration order. Equivalent maps can serialize differently across processes or storage round trips. A plain SHA-256 hash cannot detect an attacker who can rewrite both data and hash.

Use canonical serialization with sorted keys and explicit field boundaries. For tamper evidence, use a keyed signature or independently protected append-only evidence. Test cross-process and Mongo round-trip stability.

### 16. Medium — Job lifecycle has concurrency and rejection risks

Location: api/JobRunnerController.java:64–78; service/EvalRunService.java:59–79; executor/JobRunner.java:91–100,142–179. The pending check and materialization are separate operations. Concurrent execute requests can race. Executor rejection occurs after setting started and after materialization marks the run RUNNING. Progress events can say COMPLETED even when item failures caused a FAILED persisted run.

Use atomic state transitions and unique run-item identities, handle queue rejection explicitly, and derive terminal events from persisted state. Add concurrent execute, queue-full, cancellation and failure tests. Durable jobs are needed for crash recovery.

### 17. Medium — Judge rank correlation mishandles ties and small samples

Location: judge/JudgeService.java:207–222. The rank transform assigns the first index to tied values, and the simplified Spearman formula assumes no ties. n=1 also gives a zero denominator. The denominator uses integer multiplication and can overflow for larger n.

Use average ranks for ties and Pearson correlation on those ranks, with explicit undefined results for constant or insufficient samples. Compare against an independent statistics library.

### 18. Medium — Benchmark and readiness claims require evidence

BENCHMARKS.md reports numerical detector, latency, security and Lighthouse results. Those figures were not independently reproduced here. docs/KNOWN_LIMITATIONS.md documents unresolved image scans, browser accessibility, production key operations and deployment risks. Earlier README descriptions can overstate availability of judge metrics and default alerts relative to the examined execution path.

Attach reproducible scripts, environment details, raw results, timestamps and commit IDs. Label unverified numbers as historical or illustrative. Rerun release checks after fixing statistical errors.

## Additional review notes

- The exact-match metric is sensitive to wording and does not establish semantic quality. Add task-specific rubrics and human-labeled evaluation sets.
- The sign-flip test assumes appropriate exchangeability/symmetry under its null. Repeated or clustered cases need a design that accounts for dependence.
- A 95% interval per metric is not a simultaneous family-wise interval merely because p-values receive Holm adjustment.
- GatePolicyController accepts unbounded metric lists and primitive numeric fields without range annotations. Validate names, duplicates, direction, binary type, alpha, power and tolerance at write time.
- DatasetService computes a content hash with length-prefixed fields and verifies contents on reads. Version numbering uses count plus one, so concurrent creates need unique-index conflict handling. Dataset deletion can invalidate historical references.
- ModelConfigController returns arbitrary parameters. Restrict parameter keys and prevent secrets from being placed in the publicly returned parameter map.
- SecurityConfig disables framework CSRF and uses origin validation for refresh/logout. Cookie flags and origin checks provide useful protection, but verify proxy configuration, HTTPS and browser behavior in deployment.
- Refresh rotation uses a transaction and conditional consume. Test simultaneous refreshes and token-family revocation under real replica-set contention.
- The public landing observatory uses fixed illustrative data. Its visual computations are separate from the backend; a passing UI test does not validate backend statistical correctness.
- The saved Radar Atlas concept is a design proposal. The current frontend uses a dark observatory with violet accents. Adopting the hybrid requires a deliberate design-system and chart implementation change.

## Verification performed

- Cloned the repository and recorded the commit and tracked-file inventory.
- Installed frontend dependencies with npm ci --ignore-scripts --no-audit --no-fund.
- npm run test:run passed 7 files and 36 tests.
- npm run build passed.
- npm run lint exited 0 with five warnings.
- Compiled the pure Java stats and detect packages using the installed JDK compiler module and ran Check.java. The reported results are actual local outputs.
- Attempted Maven backend tests. Dependency resolution failed due to DNS/proxy certificate problems. The full backend suite, MongoDB integration tests, browser E2E tests and container scans were not executed. Docker was unavailable.
- No production credentials or live LLM calls were used.

## Remediation order

1. Correct Holm, exact McNemar and power calculations. Add independent known-answer and property tests.
2. Define gate semantics and insufficient-evidence behavior. Validate practical thresholds and multiple testing.
3. Fix cross-project cancellation, rate limiting and connection-time SSRF protection.
4. Freeze execution snapshots and make job transitions atomic and recoverable.
5. Fix default alert behavior, real latency measurement and session cache isolation.
6. Validate judge integration, chart semantics and accessibility. Reproduce benchmarks on a documented environment.
7. Run the full backend, integration and browser suites with a MongoDB replica set before release.

## Primary references

- R statistical documentation, p.adjust: https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html
- SciPy binomial test: https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html
- statsmodels McNemar: https://www.statsmodels.org/stable/generated/statsmodels.stats.contingency_tables.mcnemar.html
- SciPy bootstrap and paired resampling: https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html
- MongoDB transaction deployment requirements: https://www.mongodb.com/docs/manual/core/transactions-production-consideration/
- OWASP SSRF prevention: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- OWASP REST security: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html
- TanStack Query client: https://tanstack.com/query/latest/docs/framework/react/reference/classes/QueryClient
- Zheng et al., Judging LLM-as-a-Judge: https://arxiv.org/abs/2306.05685

## Reproduce the statistical checks

From a checkout of the pinned revision, with JDK 21 and this report's Check.java in a local audit folder, compile the stats and detect Java files into a temporary classes directory and compile Check.java against that directory. Run Check using the resulting classpath. The harness only reads and computes locally. The inventory is a navigation aid and does not certify manual review of each file.
