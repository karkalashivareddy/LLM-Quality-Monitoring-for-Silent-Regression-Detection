# Test Execution Report — 2026-12-11

Commands were executed against the current worktree. Backend used Eclipse Temurin Java 21.0.13.1, Maven 3.9.11 and Docker Desktop. Test providers were mocks/local HTTP servers; no live LLM credentials were used.

## Verified PASS

| Command / workflow | Result |
|---|---|
| `mvn -B verify` in `backend/` | **219 tests passed**, 0 failures/errors/skips; compile and packaging passed. JaCoCo line coverage **86.59% (2,879/3,325 lines)**, above the configured 80% minimum. MongoDB 7 Testcontainers auth/BOLA, transaction and evaluation workflow tests ran. |
| `npm.cmd run test:run` in `frontend/` | **2 files, 8 tests passed**, including navigation and accessible file-upload behavior. |
| `npm.cmd run lint` in `frontend/` | Exit 0; **5 warnings** remain: four Fast Refresh export notices and one model-dialog state-in-effect warning. |
| `npm.cmd run build` in `frontend/` | TypeScript and Vite production build passed. Initial JS chunk **384.73 kB (121.30 kB gzip)**; largest chart chunk 399.19 kB. No Vite >500 kB chunk warning. |
| `npx.cmd tsc --noEmit` in `frontend/` | PASS. |
| `npm.cmd audit --audit-level=moderate` in `frontend/` | **0 dependency vulnerabilities** reported. |
| Full isolated Compose launch | PASS. MongoDB replica-set initialization completed; MongoDB and backend became healthy; frontend became healthy after fixing the IPv4 healthcheck target. `GET /actuator/health` returned `UP`; `GET /quality-gates` returned 200; frontend ran as user `nginx` (UID 101). Stack was stopped after verification; volume retained. |
| `BolaMatrixIntegrationTest` | **5 tests passed**, including denial of dataset-version creation by VIEWER. |
| `EvaluationWorkflowIntegrationTest` | PASS. Mock-provider workflow persisted run results/snapshot, comparison, gate outcome, alert and trends. This is backend integration coverage, not browser/UI E2E. |
| Targeted provider/SSRF tests | PASS. Redirects are not followed, provider error bodies are not returned in exceptions, and selected private/reserved IPv4/IPv6 and mapped loopback addresses are rejected. |

## Verified FAIL / security scan findings

| Check | Result |
|---|---|
| `docker scout quickview llmq-release-check-frontend:latest` | Policy **FAILED (4/7)**. Final frontend image has **0 critical, 2 high** vulnerabilities after `apk upgrade --no-cache`; non-root policy passes. Scout also flags 17 copyleft-licensed packages and missing supply-chain attestations. |
| `docker scout cves llmq-release-check-frontend:latest --only-severity critical,high --format only-packages --only-vuln-packages` | Identified two high-severity packages: `busybox` and `musl`; no criticals in the final image. |

## NOT TESTED / BLOCKED

- Browser automation and screenshots, visual comparison against the supplied design, responsive/mobile behavior, keyboard-only flow, reduced motion, screen reader, and WCAG 2.2 AA: NOT TESTED. Computer-use browser access returned “browser access host unavailable”; HTTP status checks do not count as browser review.
- External model-provider calls and production secret-store behavior: NOT TESTED.
- Backend image vulnerability scan: BLOCKED. Docker Scout remained at image indexing; the command was cancelled after no progress. Do not treat it as a clean result.
- Production deployment, penetration test, DNS rebinding/proxy SSRF test, legacy-key migration/rotation: NOT TESTED.
- Full route-by-route frontend/browser and API contract behavior: PARTIAL; API contract source mappings were reconciled, but not all endpoints were exercised.

## Evidence locations and notes

Surefire XML and JaCoCo reports are generated under `backend/target/surefire-reports/` and `backend/target/site/jacoco/`. Docker builds used ephemeral generated secrets and alternate host ports. `.env.example` contains placeholders only. No screenshot or fabricated output was added.
