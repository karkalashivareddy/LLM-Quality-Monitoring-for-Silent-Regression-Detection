# Implementation plan

## Scope and starting point

Source revision 7beb27f376ec4bdd11b2d68bf031e09ee6012c5e. The kit contains a source snapshot with new guidance and an independent HTML prototype. Production remediation and the React redesign remain to be implemented. Read the audit in the kit brief and inspect current code before editing. The audit is risk focused and the inventory is not proof of full manual line review.

## Phase 0 — isolated baseline

Use a dedicated Git worktree or a disposable local copy. Preserve user changes. Record revision, environment, dependency locks and commands. Run frontend tests, lint and build, backend tests and available integration tests. Record existing failures and unavailable dependencies separately. Inventory each tracked file and review code paths in batches, including tests and configuration. Create a review ledger with path, status and finding. Never silently skip files.

## Phase 1 — statistical correctness

Inspect stats/* and detect/RegressionDetector. Reproduce the audit cases before fixing. Define metric direction, paired identity, practical tolerance, hypothesis family, missingness policy and decision rule. Add independent reference fixtures, boundary and property tests. Fix Holm, exact McNemar and power calculations. Make insufficient evidence explicit. Validate the complete comparison pipeline against known fixtures. Do not let UI polish mask wrong decisions.

## Phase 2 — execution and security

Inspect api/*, executor/*, service/*, security/*, crypto/* and provider/*. Enforce resource ownership before side effects. Freeze execution snapshots and validate hashes. Harden provider egress and trusted proxy handling. Add cross-project tests, cancellation races, bounded queues and failure recovery. Verify Mongo transactions and indexes on a replica set. Review every endpoint's access and sensitive fields.

## Phase 3 — design foundation

Inspect the four reference screens and DESIGN-SPEC.md. Build shared tokens, typography, buttons, badges, form fields, shell, chart primitives and SVG artwork in frontend/src. Map current routes and API hooks before changes. Keep the existing stack and preserve authentication. Build accessible responsive behavior and reduced-motion variants. Test primitives before page migration.

## Phase 4 — public and authentication

Implement landing and login to SCREEN-GUIDE.md. Connect real navigation and authentication. Verify keyboard access, error and pending states, mobile layouts and screenshot comparisons. No fake data or broken links in production. Keep demo mode isolated and labeled.

## Phase 5 — authenticated workspace

Implement shared project-aware sidebar and overview, then runs, comparisons, datasets, prompts, models, gates, alerts, trends and settings. Map each screen to existing endpoints. Add missing backend contracts only where required and test them. Implement data loading, empty, error and denied states. Verify each route with real API integration and seeded local fixtures. Link evidence from overview to comparisons and runs.

## Phase 6 — cross-system validation

Run the quality gates in QUALITY-GATES.md. Capture screenshots at defined sizes. Review references alongside actual renders and document deviations. Exercise a local end-to-end baseline/candidate run, comparison, gate and alert flow. Verify tenant isolation and no credential leakage. Fix failures and rerun affected gates. Review diffs for unrelated changes.

## Phase 7 — handoff

Update setup, API and design documentation. Record migrations, rollback, limitations and exact test results. List every gate as pass, fail or blocked with evidence. Do not report complete while mandatory gates fail or remain blocked. If blocked, finish independent work and provide a precise resume checkpoint.
