# Database model

LLMQ uses MongoDB 7. MongoDB is part of the accepted local architecture; see [`adr/0005-mongodb.md`](adr/0005-mongodb.md). Persistent document types and their collection names are declared with Spring Data `@Document` in `backend/src/main/java/com/klef/llmq/backend/domain/`. Internal versioned migrations are under `backend/src/main/java/com/klef/llmq/backend/config/`.

## Collections

| Collection | Responsibility |
|---|---|
| `projects`, `project_members` | Project identity and project-scoped roles. |
| `users`, `refresh_tokens` | User authentication records and refresh-session lifecycle. Passwords are encoded; refresh-token material is not a plain reusable bearer token in stored form. |
| `datasets`, `dataset_versions`, `dataset_items` | Dataset identity, immutable version records, and stable item IDs used for pairing. |
| `prompt_versions` | Project-scoped prompt records and explicit version lineage fields when lineage is recorded. Legacy records without lineage are not assigned invented ancestry. |
| `model_configs` | Project-scoped provider configuration. Provider credentials are encrypted at rest and write-only on API responses. |
| `eval_runs`, `run_snapshots`, `run_items`, `scores` | Run lifecycle, immutable execution snapshot, per-item output/status, and metric values. |
| `comparison_reports`, `gate_policies`, `alerts` | Persisted paired analysis, configured policy, and linked alert records. |
| `trend_points` | Historical metric observations associated with project-scoped evaluations. |
| `audit_log` | Recorded security and administrative events. |

## Relationships and isolation

Project-owned resources carry or resolve a project ID. Controllers authorize the requested project and services verify that referenced run, report, model, policy, and dataset records belong to that project before use. A run snapshot records the input configuration needed for execution and recovery. Comparison logic joins baseline and candidate run items by dataset item ID before returning a page of paired evidence.

These are application-enforced relationships rather than foreign-key constraints. The application must continue checking scope on every query path. A successful lookup by an object ID alone is not proof of authorization.

## Persistence, migration, and lifecycle

MongoDB replica-set configuration is used by the local Compose stack to support transactional project operations. Migrations are applied by the internal versioned runner; inspect that runner and current migration classes before changing stored fields. The local volume persists through `docker compose down`; `docker compose down -v` removes it and should be used only when intentionally deleting that local database.

Project deletion currently does not promise cascade deletion of every associated record. The UI describes the implemented behavior; see the service and repository lifecycle tests before changing it.

## Indexes and operational limits

Index declarations live with document types and repositories. Review those declarations and current query patterns together before changing a sort, filter, pagination, or uniqueness rule. This guide intentionally does not claim that every production workload has a complete or benchmarked index plan. No production backup/restore or multi-instance database operation is certified by the local test results.
