# ADR-0005: Database Deviation — MongoDB Instead of PostgreSQL

- **Status:** Accepted (user-approved deviation, 2026-12-03)
- **Date:** 2026-12-03
- **Supersedes:** Database portion of ADR-0001

## Context

Historical references to the original relational proposal below describe a superseded decision, not an active dependency. ADR-0001 proposed a relational stack; the owner approved the MongoDB deviation for Phase 1.

## Decision

Use **MongoDB 7.x** with **Spring Data MongoDB** instead of PostgreSQL/Flyway/JPA.

- **Driver/stack:** Spring Boot `spring-boot-starter-data-mongodb`, MongoDB Java driver (managed by Spring Boot).
- **Migrations/index management:** `MongoMigrationRunner` executes ordered, versioned migrations at startup and records applied versions in `schema_migrations`. V1 normalizes existing user emails and ensures the application indexes. The runner is covered by idempotency/version-record tests.
- **Transactions:** Use MongoDB replica set in dev/test/docker-compose; Testcontainers MongoDB configured as replica set for multi-document transaction tests.
- **IDs:** UUIDs stored as strings/Binary as appropriate; explicit `id`, `createdAt`, `updatedAt` on all documents.
- **Constraints:** Unique indexes and schema validation where useful; application-level integrity checks for relations. Project scoping remains mandatory on every query.
- **Stats/detect:** remain pure Java with no DB dependency (unchanged).

## Alternatives Considered

### PostgreSQL as planned
- **Pros:** Strong relational integrity, FK/constraints, Flyway maturity, simpler BOLA query patterns.
- **Cons:** Rejected by owner request.

### Mongock for migrations
- **Pros:** Mature migration framework.
- **Cons:** Extra dependency; MVP migration needs are simple. Deferred as option.

## Consequences

- Positive: aligns with owner direction; flexible document snapshots for eval configs/results.
- Negative: weaker relational integrity; must enforce project scoping/indexes carefully; transactions require replica set.
- Negative: the original Phase 1 relational scaffold had to be replaced.
- Mitigation: BOLA integration tests; explicit indexes; Testcontainers replica set; ADR updates; honest docs.

## Updates Required

- ADR-0001: note DB deviation.
- ARCHITECTURE/PLAN/THREAT_MODEL/PROGRESS: update DB references.
- Backend: use the MongoDB stack and internal versioned migration runner.