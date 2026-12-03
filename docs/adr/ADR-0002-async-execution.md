# ADR-0002: Async Run Execution Model

- **Status:** Proposed (Phase 0 approval pending owner review)
- **Date:** 2026-12-03

## Context

Evaluation runs can take minutes, involve many case/provider calls, need live progress, cancellation, resume, and budget enforcement. We need an MVP-simple model that can evolve.

## Decision

Use an **in-process executor** backed by MongoDB job/run state when evaluation-run persistence is implemented. Phase 1 does not yet include run storage or execution:

- API creates a `QUEUED` run with immutable config snapshot.
- Executor uses Java 21 virtual threads and bounded semaphores for parallel case execution.
- Progress/events are persisted and streamed via **SSE**.
- `JobRunner` interface abstracts execution so a queue/worker can replace it later.
- Run supports cancel, idempotent resume (skip completed case/repeat), and budget cap abort.

## Alternatives Considered

### External queue (Redis/Rabbit/Kafka) + workers
- **Pros:** scalable, resilient, clear separation.
- **Cons:** operational complexity too early for student MVP; more failure modes.
- **Decision:** defer; keep interface seam.

### Synchronous request/response
- **Pros:** simplest.
- **Cons:** unacceptable for multi-case runs; timeouts; poor UX.

### WebSockets
- **Pros:** bidirectional.
- **Cons:** unnecessary; SSE fits one-way progress and simpler infra.

## Consequences

- Positive: simple local/docker operation; no broker dependency; live progress.
- Positive: DB-backed state enables resume/audit.
- Negative: single-process throughput limited; process crash requires resume logic.
- Mitigation: persist per-case completion; idempotent resume tests; job claim/status timestamps.
