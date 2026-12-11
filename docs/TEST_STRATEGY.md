# Test Strategy — LLMQ

> **Status notice (2026-12-12):** This document combines quality targets with an earlier implementation inventory. The targets remain guidance; the inventory, counts, and “missing” lists below are historical and may be stale. Current executed commands/results are in [docs/qa/TEST_EXECUTION_REPORT.md](qa/TEST_EXECUTION_REPORT.md), current gaps in [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md), and the release decision in [RELEASE_READINESS.md](qa/RELEASE_READINESS.md).

## Test Pyramid

```
                    ┌─────────────┐
                    │   E2E       │  ← Planned browser journeys; execution status in QA report
                    │  (5-10)     │
               ┌────┴────────────┴────┐
               │   Integration       │  ← Spring Boot @SpringBootTest + Testcontainers
               │   (50-100)          │     MongoDB replica set, real HTTP stack
        ┌──────┴──────────────────────┴──────┐
        │         Unit                      │  ← JUnit 5 + jqwik (property-based)
        │     (200+)                        │     stats/, detect/, metrics/, crypto/, security/
        └───────────────────────────────────┘
```

## Backend Unit Tests (Pure Java, No Spring Context)

### Target: high coverage for `stats/` and `detect/` packages

| Package | Classes | Test Files | Key Properties |
|---------|---------|------------|----------------|
| `stats` | McNemarTest, WilsonInterval, PairedBootstrap, HolmBonferroni, PowerAnalysis | 5 | Known-answer fixtures, symmetry, edge cases (n=0, b+c=0), property-based (jqwik) |
| `detect` | RegressionDetector | 1 | Permutation invariance, Holm monotonicity, verdict logic, INCONCLUSIVE power |
| `metrics` | All Metric implementations | TBD | Deterministic outputs, boundary values, NaN/inf rejection |
| `crypto` | EncryptionService | TBD | Round-trip, nonce uniqueness, key versioning, tamper detection |
| `security` | JwtService, AuthService, LoginThrottleService | 3 | Token parsing, expiry, throttle windows, hash verification |

### jqwik Property-Based Tests (Examples)
```java
@Property
void mcNemarSymmetry(@ForAll int b, @ForAll int c) {
    assumeTrue(b >= 0 && c >= 0);
    assertEquals(McNemarTest.exact(b, c), McNemarTest.exact(c, b));
}

@Property
void holmMonotonicity(@ForAll("pValueArrays") double[] pValues) {
    double[] adjusted = HolmBonferroni.adjust(pValues);
    for (int i = 1; i < adjusted.length; i++) {
        assertTrue(adjusted[i] >= adjusted[i-1] - 1e-10);
    }
}

@Property
void wilsonBounds(@ForAll int successes, @ForAll int trials) {
    assumeTrue(trials > 0 && successes >= 0 && successes <= trials);
    double[] ci = WilsonInterval.wilson95(successes, trials);
    assertTrue(ci[0] >= 0.0 && ci[1] <= 1.0 && ci[0] <= ci[1]);
}
```

## Backend Integration Tests (Spring Boot + Testcontainers)

### Infrastructure
- **MongoDB**: `mongo:7.0` with replica set `rs0` (required for transactions)
- **Testcontainers**: `MongoDBContainer` started in `AbstractIntegrationTest` static block
- **Profile**: `spring.profiles.active=test`
- **Properties**: `spring.data.mongodb.uri` → container replica set URL

### Historical Test Inventory Snapshot (Counts Are Not Current)

| Category | Tests | Coverage |
|----------|-------|----------|
| **Auth Flow** | `AuthFlowIntegrationTest` (12) | Login, refresh rotation, reuse detection, concurrent refresh, logout, disabled user, expired token, rate limiting, malformed requests |
| **BOLA Matrix** | `BolaMatrixIntegrationTest` (4) | Unauthenticated 401, invalid JWT 401, other user 403, unknown route deny-by-default |
| **Auth + BOLA** | `AuthAndBolaIntegrationTest` (2) | Combined scenarios |
| **Project Authorization** | `ProjectAuthorizationIntegrationTest` (1) | Member roles (VIEWER/EDITOR/ADMIN), creation requires account ADMIN |
| **Security Headers** | `SecurityHeadersIntegrationTest` (1) | CSP, HSTS, X-Frame-Options, etc. |
| **Architecture** | `ArchitectureTest` (1) | ArchUnit rules (no domain in api, no Spring in stats/detect) |
| **Mongo Migrations** | `MongoMigrationRunnerTest` (1) | Legacy field migration idempotency |
| **Email Index** | `UserEmailIndexIntegrationTest` (1) | Normalized email uniqueness |
| **Project Transactions** | `ProjectServiceTransactionIntegrationTest` (1) | Audit failure rolls back project + membership |

### Planned Integration Coverage (Not a Current “Missing Tests” Inventory)

The following scenarios were open in an earlier test-plan snapshot. Some have since gained unit or mock-backed integration coverage; consult the current QA report before treating any item as untested.
- Dataset/Version/Item CRUD + immutability + hash verification
- Prompt versioning + diff
- Model config create/test/update + encryption round-trip
- Full evaluation run: create → execute → progress SSE → complete → scores
- Run cancellation + partial failure handling
- Comparison creation + statistical detection + gate evaluation
- Gate policy CRUD + versioning
- Alert generation + acknowledgment + deduplication
- Trend aggregation + time-window queries
- SSE reconnection + multiplexing
- Provider retry/backoff/cancellation

## Frontend Tests

### Current State (supersedes any earlier “no test files” note)

The frontend has a small Vitest suite for route navigation helpers. Page/component and browser E2E coverage remain limited; see the current QA report for exact test counts and execution results.

### Target Structure
```
frontend/src
├── components/ui/           # Component tests (Button, Input, Select, etc.)
│   ├── Button.test.tsx
│   ├── Input.test.tsx
│   └── ...
├── contexts/                # Context tests
│   ├── auth.test.tsx        # Login, logout, session restoration, 401 retry
│   └── theme.test.tsx
├── hooks/                   # Hook tests (with MSW)
│   ├── useProjects.test.ts
│   ├── useDatasets.test.ts
│   ├── useRun.test.ts       # Execute, cancel, SSE progress
│   └── ...
├── pages/                   # Page integration tests
│   ├── login.test.tsx
│   ├── projects.test.tsx
│   ├── run.test.tsx
│   └── ...
└── lib/
    └── utils.test.ts        # cn() utility
```

### Test Tools
- **Vitest** + **jsdom** for unit/component tests
- **MSW (Mock Service Worker)** for API mocking
- **Testing Library** for React component testing
- **Playwright** for E2E

### Key Test Scenarios
- Auth: login success/failure, session restore on reload, 401→refresh→retry, logout
- Projects: list pagination, create with/without slug, member management
- Runs: create wizard, execute, live progress (mock SSE), cancel, item detail
- Forms: validation, error states, disabled during submit
- Accessibility: keyboard nav, ARIA labels, focus management, contrast

## End-to-End Tests (Playwright)

### Target Critical User Journeys (Planned E2E Coverage)

| Journey | Steps | Assertions |
|---------|-------|------------|
| **Happy Path Evaluation** | Sign in with a seeded test account → Create project → Create dataset + version (5 items) → Create prompt → Create mock model → Create run → Execute → Wait for COMPLETED → Verify scores | Run status COMPLETED; 5 run items with outputs; exact_match scores persisted |
| **Regression Detection** | Same as above → Create second run with degraded mock → Create comparison → Verify REGRESSION verdict | Comparison verdict REGRESSION; p-value < 0.05; samplesNeeded = 0 |
| **Permission Enforcement** | Login as VIEWER → Attempt create dataset/model/run → 403 | All write actions forbidden |
| **Session Restoration** | Login → Reload page → Verify still authenticated | No redirect to login; user context hydrated |
| **Run Cancellation** | Execute run → Click cancel mid-execution → Verify CANCELLED | Run status CANCELLED; incomplete items marked FAILED |
| **Responsive Layout** | Viewport 375px (mobile) → Navigate all pages → No horizontal scroll | Sidebar collapses; tables stack; forms usable |

### Test Environment
- **Local**: `docker compose up -d` → `npm run dev` (frontend) + `./mvnw spring-boot:run` (backend)
- **CI**: GitHub Actions with service containers (MongoDB replica set)

## Test Data Management

### Principles
- **Deterministic fixtures**: Known-answer datasets for statistical tests
- **Isolation**: Each test cleans up (Testcontainers per-class; `@Transactional` for Spring tests)
- **No external dependencies**: MockProvider for all automated tests; real provider tests opt-in only
- **Fixed seeds**: `Random(12345)` for bootstrap/permutation tests

### Demo/Seed Data
- Clearly labeled: `demo-` prefix, `isDemo: true` flag
- Never mixed with production data in queries
- Loaded only via explicit `DemoDataSeeder` (not auto-run)

## CI Pipeline

### GitHub Actions Workflows

| Workflow | Triggers | Jobs |
|----------|----------|------|
| `backend.yml` | Push/PR to `backend/**` | `test` (JDK 21, MongoDB replica set, `mvn verify`), `gitleaks` |
| `frontend.yml` | Push/PR to `frontend/**` | `test` (Node 22, `npm ci`, `lint`, `typecheck`, `test:run`, `build`) |
| `docker.yml` | Push/PR to `Dockerfile*`, `docker-compose.yml` | `build` (multi-arch), `integration-test` (compose up, health checks) |

### Proposed Quality Gates (Check Current CI Configuration Before Treating as Enforced)
- Backend: `mvn verify` → compile, test, jacoco (stats/detect ≥95%, overall ≥80%), gitleaks
- Frontend: `lint` (0 errors), `tsc --noEmit` (0 errors), `test:run` (all pass), `build` (success)
- Docker: Images build; compose starts; health checks pass

## Test Execution Commands

```bash
# Backend unit tests only (no Docker needed)
cd backend && ./mvnw test -Dtest="*Test" -DfailIfNoTests=false -DexcludedGroups=integration

# Backend integration tests (requires Docker)
cd backend && ./mvnw verify

# Frontend
cd frontend && npm run lint && npx tsc --noEmit && npm run test:run && npm run build

# E2E (requires running stack)
cd frontend && npm run test:e2e  # Playwright

# Full local verification
docker compose up -d
cd backend && ./mvnw verify
cd frontend && npm run lint && npx tsc --noEmit && npm run test:run && npm run build && npm run test:e2e
```

## Coverage Targets

| Layer | Target | Enforcement |
|-------|--------|-------------|
| `stats/` | 95% line | JaCoCo rule (build fails) |
| `detect/` | 95% line | JaCoCo rule |
| `metrics/` | 90% line | JaCoCo rule |
| Overall backend | 80% line | JaCoCo rule |
| Frontend | 70% line | Vitest coverage (not yet configured) |

## Historical Test Gaps (Superseded; Verify Against Current QA Reports)

1. **Frontend test suite empty** — No component, hook, or page tests
2. **E2E tests not written** — Playwright configured but no specs
3. **Integration tests require Docker** — Blocked in environments without Docker
4. **No contract tests** — Frontend/backend API contract not validated automatically
5. **No performance/load tests** — Executor bounds not stress-tested
6. **No mutation testing** — Consider Pitest for backend
7. **Property-based tests incomplete** — Only stats/detect have jqwik tests
