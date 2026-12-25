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

Browser automation uses deterministic synthetic fixtures and does not call live LLM providers. Production credentials and customer data are never required for these commands.
