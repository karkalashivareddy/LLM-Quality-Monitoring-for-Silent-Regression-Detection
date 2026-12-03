# ADR-0001: Primary Technology Stack

- **Status:** Proposed (Phase 0 approval pending owner review)
- **Date:** 2026-12-03
- **Deciders:** Team 6 (proposed), pending owner approval

## Context

The project needs a production-quality full-stack platform for LLM quality monitoring, regression detection, auth, auditability, charts, and CI. The team background favors Java and a conservative, proven stack unless a deviation is justified.

## Decision

Use:

- **Backend:** Java 21, Spring Boot 3.x (Web, Validation, Security, Data MongoDB, Actuator), Maven. The original relational persistence proposal was superseded by ADR-0005.
- **Database:** ~~PostgreSQL 16, Flyway migrations~~ **Superseded by ADR-0005:** MongoDB 7.x, Spring Data MongoDB, versioned startup migrations, Testcontainers replica set. (Owner-approved deviation 2026-12-03.)
- **Frontend:** Vite, React 18, TypeScript strict, Tailwind CSS v4, shadcn/ui (Radix), Motion
- **State/data:** TanStack Query, Zustand (UI-only), TanStack Table
- **Charts:** Recharts + custom SVG for forest/control/heat-strip visuals
- **Testing:** JUnit 5, Testcontainers, ArchUnit, jqwik, Vitest, Testing Library, Playwright, axe-core
- **Packaging:** Docker multi-stage, docker-compose, Makefile

## Alternatives Considered

### Python FastAPI + React
- **Pros:** Fast iteration for eval/ML tooling; rich Python stats ecosystem.
- **Cons:** Splits team strength; duplicates type/validation contracts; Python packaging/runtime drift; weaker fit for team's stated backend goals.
- **Why not now:** Material stack changes require owner approval and an ADR.

### Node/TypeScript full stack
- **Pros:** Single language, fast UI/API iteration.
- **Cons:** Less alignment with team Java background; backend type-safety and enterprise security conventions less mature for this team.

## Consequences

- Positive: strong typing, mature security/observability, clear module boundaries, good test tooling.
- Positive: stats/detect can remain pure Java packages with high test confidence.
- Negative: more boilerplate than Python/Node; frontend-backend DTO synchronization requires OpenAPI discipline.
- Mitigation: generate OpenAPI client; keep domain pure; enforce ArchUnit boundaries.

## References

- `docs/RESEARCH.md`
