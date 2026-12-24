# Execution and security contract

## Frozen run inputs

- A run snapshot is created before items are materialized. It contains the prompt template, immutable dataset version hash, provider and model, and an allowlisted copy of model parameters. Workers read prompt and provider settings only from this snapshot.
- Provider credentials are referenced by the project scoped model configuration ID and remain encrypted at rest. A secret rotation made before a queued job begins is used for that job; non-secret settings remain frozen. Raw credentials never enter snapshots, API responses, or provider error messages.
- Snapshot schema version 2 uses canonical JSON with sorted map entries and HMAC-SHA256. The signing key is the configured 256-bit application crypto master key. Legacy schema version 0 snapshots retain their prior SHA-256 verification path for read compatibility; new snapshots are authenticated.
- On startup, the worker finds persisted RUNNING runs, verifies each snapshot, and resumes pending items. Provider calls are at-least-once across a crash: a call interrupted after the provider responded but before MongoDB committed may be repeated. Terminal item writes remain transactionally guarded.

## Job lifecycle and ownership

- Cancellation first resolves the run under its project, then persists the terminal CANCELLED state, then signals an in-memory worker whose project ID must match. Completed, failed, and cancelled runs do not transition again.
- Executor saturation marks a materialized run FAILED, publishes a terminal FAILED event, and returns a clear queue-full error. Terminal progress is derived from the persisted run state.
- Run documents use optimistic versioning. Run item materialization is idempotent once the run leaves PENDING/QUEUED. MongoDB transactions and the unique run snapshot index are required.
- Every comparison validates project ownership and dataset identity before loading score evidence. It batches score reads and bounds a comparison to 5,000 paired items and 64 metrics.

## Network, request and cache boundaries

- Provider destinations must use HTTPS and pass preflight public-address checks. Reactor Netty validates the exact resolved address returned at connection time. Redirects are disabled and default TLS hostname verification remains enabled.
- Model parameters are limited to known non-secret keys with finite ranges. Dataset versions are limited to 5,000 items with bounded field lengths.
- Rate limits use the socket peer address and normalized route groups. Client-supplied forwarding headers are ignored. Buckets expire and storage is capped at 10,000 entries. Limits are process-local; multi-instance deployments must also enforce a shared gateway or edge limit.
- Browser query data is cancelled and cleared at logout and when a login switches account.

## Explicit operational limits

- Recovery is at-least-once for provider calls and can incur duplicate provider charges after a process crash.
- Rate-limit counters are not shared between application instances. Forwarded IP headers are not trusted by this build.
- Snapshot HMAC verification depends on retaining the same crypto master key. Key rotation needs an explicit snapshot re-signing migration before changing that key.
- The provider resolver prevents DNS rebinding to blocked ranges in the application connection path. Production network egress restrictions remain a useful independent defense.
