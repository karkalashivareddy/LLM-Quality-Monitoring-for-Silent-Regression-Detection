# Developer setup

The repository root [`README.md`](../README.md) is the canonical guide for prerequisites, Compose startup, environment configuration, service ports, and frontend/backend verification. Follow it for a fresh checkout; do not use the original Phase 1 commands that appeared in this file before the current product workflows existed.

## Local frontend preview

From `frontend/`:

```powershell
npm ci
npm.cmd run dev -- --host 127.0.0.1 --port 4173
```

Open `http://127.0.0.1:4173/`. The public landing and deterministic sample analysis work without the backend. Sign-in and private project routes require the isolated API and MongoDB runtime.

## Full local stack

Use the root README's Docker Compose instructions. Keep `.env` and generated credentials outside source control. Use independent random values for JWT signing and provider-key encryption. The supported database setup uses MongoDB 7 with a replica set. Do not connect this development stack to production data or live provider credentials.

For an explicitly disposable, restricted viewer account, follow [`LOCAL_DEMO.md`](LOCAL_DEMO.md). The demo is provisioned only in its isolated local stack; there is no hosted private demo account.

## Focused verification

From `frontend/`:

```powershell
npm.cmd run test:run
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e -- --workers=1
```

From `backend/` with Java 21 and a writable Maven cache:

```powershell
.\mvnw.cmd -B test
.\mvnw.cmd -B verify
```

Backend integration tests use Testcontainers and require Docker Engine access. Record the exact command, exit status, test counts, and infrastructure limits in the current [release-readiness record](qa/RELEASE_READINESS.md); historical reports are not proof that a new checkout passed.
