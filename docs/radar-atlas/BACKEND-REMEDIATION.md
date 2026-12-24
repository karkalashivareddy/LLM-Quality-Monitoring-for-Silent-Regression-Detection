# Backend remediation contracts

## Statistical engine

Inspect stats/ and detect/RegressionDetector together. Reproduce each audit finding before changing code. Separate raw estimates, uncertainty, adjusted tests, practical tolerance and gate decision in the response model. Define the hypothesis and direction per metric. Reference independent implementations with fixed fixtures. Validate non-finite values, small samples, ties, missing pairs and extreme counts. Record statistical method and version. Migrate old reports explicitly if semantics change.

## Ownership and lifecycle

For every endpoint resolve authenticated principal, project membership, resource ownership and required role before effects. Cancellation must carry project identity into the job manager. Test denial with a second project's live job. Define atomic transitions from queued to running to terminal states, including cancel races and retries. Keep streaming subscriptions scoped to the authorized project and run.

## Snapshots and integrity

Freeze dataset version and ordered item IDs, prompt version and variables, model name, endpoint, parameters, metric configuration and credential reference before enqueue. Use canonical serialization and a versioned hash. Execute only the frozen values. Resolve secrets through authorized references without persisting them in the snapshot. Define credential rotation behavior explicitly. Verify hashes on read and add race tests.

## Provider boundary

Treat user-supplied URLs as untrusted. Validate scheme, port, host and resolved addresses. Enforce the validated destination during connection, including redirects and IPv6, with hostname verification. Prefer a restricted outbound proxy or egress policy. Add timeouts, response size limits and safe error reporting. Never include authorization headers in logs.

## Persistence and alerts

Check MongoDB replica-set requirements for transactions. Review unique indexes and version migrations. Store comparison evidence and alert creation idempotently. Test duplicate events, restarts and partial failures. Use project-scoped queries and pagination. Bound executor queues, memory caches and rate-limit buckets.

## API and frontend contracts

Inspect controllers and frontend/src/api before adding endpoints. Document request and response schemas, error codes, pagination and authorization. Use explicit unavailable values for missing metrics. Include dataset and model revision IDs, sample counts, units, direction, methods, thresholds and timestamps. Do not expose encrypted secrets or raw provider exceptions. Add contract tests for every new field and state.
