# ADR-0005: Database Deviation — MongoDB Instead of PostgreSQL

- **Status:** Accepted (user-approved deviation, 2026-12-03)
- **Date:** 2026-12-03
- **Supersedes:** Database portion of ADR-0001

## Context

ADR-0001 specified PostgreSQL 16 + Flyway + Spring Data JPA. During Phase 1, the project owner explicitly requested using MongoDB and granted permission to proceed ("yes i am giving full permissions"). This is a material stack deviation and must be recorded.

## Decision

Use **MongoDB 7.x** with **Spring Data MongoDB** instead of PostgreSQL/Flyway/JPA.

- **Driver/stack:** Spring Boot `spring-boot-starter-data-mongodb`, MongoDB Java driver (managed by Spring Boot).
- **Migrations/index management:** Lightweight versioned migration runner executed at startup (application-managed), recording applied versions in a `schema_migrations` collection. Mongock was considered; a small internal runner is chosen for minimal dependency surface in MVP. Can be replaced by Mongock later if complexity grows.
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
- Negative: existing Phase 1 Postgres/JPA/Flyway scaffold must be refactored.
- Mitigation: BOLA integration tests; explicit indexes; Testcontainers replica set; ADR updates; honest docs.

## Updates Required

- ADR-0001: note DB deviation.
- ARCHITECTURE/PLAN/THREAT_MODEL/PROGRESS: update DB references.
- Backend: replace JPA/Flyway/Postgres with MongoDB stack.