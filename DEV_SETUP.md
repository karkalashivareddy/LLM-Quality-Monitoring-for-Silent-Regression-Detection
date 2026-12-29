# Development setup

This document is a short developer entry point. The complete, current setup—including first administrator provisioning, environment variables, Docker Compose startup, Windows commands and data-preserving shutdown—is in [`README.md`](README.md).

## Prerequisites

- Java 21
- Node.js 20 or newer with npm
- Docker Desktop or Docker Engine with Compose v2
- Playwright browser dependencies for browser tests

## Local Compose

Copy `.env.example` to `.env`, replace all secret placeholders with independent synthetic random values, and set the one-time bootstrap administrator values only for the first local startup. See the README for exact bootstrap and shutdown steps. Keep `.env` untracked.

```powershell
docker compose up --build -d
docker compose ps
```

## Backend development

Run MongoDB 7 as a replica set and provide the backend environment variables documented in `.env.example`.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
.\mvnw.cmd -B verify
```

## Frontend development

With the backend available and `CORS_ALLOWED_ORIGINS` matching the Vite origin:

```powershell
cd frontend
npm ci
npm run dev
npm test
npm run lint
npm run build
npm run test:e2e -- --workers=2
```

For a frontend-only preview, run `npm.cmd run dev -- --host 127.0.0.1 --port 4173` from `frontend/` and open `http://127.0.0.1:4173/`. The public landing and illustrative sample analysis work without the backend. Sign-in and private routes require the local API and MongoDB replica set. An optional disposable, restricted viewer account is documented in [local demo access](docs/LOCAL_DEMO.md).

The hosted Vercel frontend builds with `npm run build:showcase` (Vite `showcase` mode). That mode makes no authentication requests and presents the sign-in page as guidance to the local stack. The ordinary `npm run build` and Docker build retain refresh-cookie session recovery. Every production build fails if `frontend/public/local-demo.json` exists, because Vite would otherwise copy that local credential file into `dist/`.

On Windows, use `npm.cmd` and `.\mvnw.cmd` if PowerShell script execution prevents invoking `npm` or `./mvnw`. Maven requires a writable local repository. Browser tests require the matching Playwright browsers and Docker-backed backend tests require a running Docker Engine. Record fresh verification results in the [release-readiness record](docs/qa/RELEASE_READINESS.md).

Browser automation uses deterministic synthetic fixtures and does not call live LLM providers. Production credentials and customer data are never required for these commands.
