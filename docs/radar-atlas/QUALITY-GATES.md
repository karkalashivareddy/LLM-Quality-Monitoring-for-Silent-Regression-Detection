# Mandatory quality gates

A gate is PASS only with recorded evidence. Use FAIL for a demonstrated violation and BLOCKED for an unavailable dependency or authorization. INCONCLUSIVE is a statistical outcome and must never be silently mapped to PASS. Record command, environment, revision, exit code and evidence path in PROGRESS.md. Synthetic examples are illustrative.

## G1 — statistical correctness

- Pair by stable item ID on the same immutable dataset version. Reject duplicate IDs, mismatched versions, invalid scores and undefined metric directions. Report exclusions and effective sample count. Missing outcomes must follow a documented policy.
- Define delta as candidate minus baseline for higher-is-better metrics. Normalize lower-is-better metrics explicitly. Preserve units and state the practical tolerance before running the test.
- Holm adjustment sorts p-values, applies the step-down multipliers and cumulative maximum in sorted order, clips to 1, then restores original order. Test permutation equivariance and ties. Fixture [0.04, 0.001, 0.03] yields [0.06, 0.003, 0.06].
- Exact two-sided McNemar uses discordant pairs and a numerically stable binomial tail. b=550 and c=550 yields p=1. No discordances yields p=1. Test symmetry, large counts and extreme imbalance against SciPy binomtest.
- Bootstrap paired observations together using a recorded seed and method. Validate finite bounds, reproducibility and direction. A singleton or degenerate sample cannot establish reliable noninferiority. Specify and test confidence coverage limitations.
- For a higher-is-better noninferiority gate with maximum tolerated drop d, compare the appropriate predeclared one-sided confidence bound for delta to −d. PASS requires sufficient evidence that the bound exceeds −d. A bound overlapping the threshold is INCONCLUSIVE. Define FAIL and regression evidence explicitly, including the opposite bound and any multiplicity policy. Do not infer noninferiority from p>alpha for a zero-difference test.
- Distinguish statistical significance, practical magnitude and policy decision. Correct only a predeclared family of valid p-values. If simultaneous interval coverage is required, specify a valid correction for intervals as well.
- Validate power and sample planning using a paired method, null and reciprocal effects, finite sample reference cases and monotonicity where applicable. Report unavailable power as unavailable. Predefine minimum evidence and test insufficient samples.

## G2 — security and isolation

- Authenticate all protected routes. Test reader, editor and owner permissions across two projects. Verify ownership before cancellation, mutation, reads or streaming. Assert the other project job continues after denied cancellation.
- Test trusted proxy configuration, spoofed forwarding headers, bounded rate-limit storage, normalized route keys and concurrent access. Test origin and CSRF behavior for the actual cookie/session design.
- Reject unsafe provider destinations, private and special-use addresses, unsafe redirects and DNS rebinding. Enforce the destination at connection time with TLS hostname validation and network egress controls. Test IPv4 and IPv6 and DNS changes. Never log secrets or return them in DTOs.
- Render model outputs as text. Test malicious HTML and oversized inputs. Protect logs and export endpoints with project authorization.

## G3 — execution and persistence

- Execute exclusively from a validated immutable snapshot of dataset, prompt, model parameters and provider reference. Test updates during queueing and execution. Store no raw credential in snapshots.
- Test cancellation before start, during execution, after completion and simultaneous requests. Terminal transitions are idempotent. Bound queue size and provider timeouts. Persist failure reasons without sensitive data.
- Verify transactional behavior and indexes on a MongoDB replica set. Test restart, duplicate execution and alert deduplication. Verify API and event stream authorization on reconnect.
- Exercise a complete local baseline/candidate evaluation, comparison, gate and alert flow with a deterministic provider fixture. No live credentials required.

## G4 — design and accessibility

- Capture landing, login, overview, comparison and gate at desktop 1440×900 and mobile 375×812. Also check 320, 768 and 1024 widths. Compare with reference screens and record intentional differences.
- Verify all navigation and project selectors, real form submission, loading, empty, error, denied and success states. No dead controls. Demo data must be labeled.
- Check keyboard focus, dialog focus return and Escape, labels, contrast, zoom at 200 percent, chart text alternatives and reduced motion. Automated accessibility checks supplement manual review.
- Check chart axes, units, timestamps, paired data and values against the API. Missing data creates gaps. Status includes text. The decorative radar never substitutes for measured evidence.
- Inspect actual screenshots at native size. Snapshot changes require a visual review. Never update baselines solely to suppress failures.

## G5 — build and delivery

- Use lockfile installs, frontend test:run, lint and build. Resolve errors and document baseline warnings.
- Run Maven verify with JDK 21 and required test infrastructure. Run integration and end-to-end tests with documented local configuration. Verify API contracts and migrations.
- Review changed files, secrets scan, dependency changes, licenses, documentation, reproducibility and rollback. Report exact failing or blocked checks.
- Do not mark the release complete until every mandatory gate passes. If environment access is missing, preserve evidence and resume instructions.
