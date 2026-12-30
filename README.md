# LLMQ

![Radar Atlas engraved observatory](frontend/public/art/living-atlas-hero.webp)

[Explore the public frontend showcase](https://llm-quality-monitoring-for-silent-r.vercel.app/) · [Local setup](#local-setup) · [Methodology](docs/METHODOLOGY.md)

[![Frontend CI](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/frontend.yml/badge.svg)](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/frontend.yml) [![Backend CI](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/backend.yml/badge.svg)](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/backend.yml) [![Docker Build](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/docker.yml/badge.svg)](https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/docker.yml)

The public showcase includes illustrative sample analysis. Private projects and evaluation execution require the local backend and MongoDB.

**LLMQ — LLM Quality Monitoring for Silent Regression Detection** helps teams compare paired model evaluations, quantify uncertainty, and apply explicit release gates. The Radar Atlas interface presents statistical evidence alongside each decision. Project owner: **Karkala Shiva Reddy**.

**Worked local example:** Two runs evaluated the same 24 synthetic cases with the built-in mock provider. After the candidate was degraded, the comparison API returned `REGRESSION` for exact match and created a `REGRESSION_DETECTED` alert. This is a controlled local demonstration, not a live-provider benchmark. See [local setup](#local-setup) and [verification](#verification).

## Project status

The public Vercel deployment is a frontend showcase with illustrative data; authenticated workflows require the local backend and MongoDB. Local checks passed frontend lint, 56 unit tests, the production build and all 96 fixture-backed functional cases across Chromium, Firefox and WebKit. An isolated Compose stack completed a real 24-item degraded mock-provider evaluation, produced a REGRESSION comparison and persisted a REGRESSION_DETECTED alert. Earlier GitHub Frontend CI and Docker Build passed on `501b7c4`, Backend CI passed on `2339e23`, and Vercel deployed `e2f010b`. These results apply to their stated revisions. Linux visual baselines, the 90+ mobile performance target and cloud backend operations remain open; see [verification details](docs/VERIFICATION.md).

## What it does

- Organizes projects, datasets and versions, prompts, model configurations, evaluation runs, comparisons, quality gates, alerts and trends.
- Compares paired observations with metric direction, practical tolerance, confidence intervals, and statistical evidence.
- Uses paired methods, Holm correction for multiple comparisons, exact McNemar tests and Tango score intervals for binary paired outcomes, and seeded paired bootstrap intervals for continuous outcomes.
- Keeps “not statistically detected” separate from evidence of equivalence; insufficient evidence remains inconclusive.
- Protects project-scoped resources and encrypts provider credentials at rest. Provider credential inputs are write-only in the API.
- Uses synthetic sample data in the public landing-page analysis. It is explicitly illustrative and makes no model-provider request.

## Screenshots

The [curated screenshots](docs/screenshots/) include current desktop/mobile product captures and four approved design references. Current captures use disposable synthetic review data; design references are illustrative artwork.

Captures are evidence of the recorded viewport and fixture; they do not by themselves constitute design acceptance.

### Populated product views

These 1440 px desktop captures show the current dashboard and paired-comparison screens with **disposable synthetic review data**. They demonstrate the product's actual populated layouts; the values are fixtures, not customer or production results.

<div align="center">
  <img src="docs/screenshots/dashboard-desktop.png" width="49%" alt="LLMQ dashboard populated with clearly labelled synthetic review data, including paired quality evidence and an illustrative alert" />
  <img src="docs/screenshots/comparison-desktop.png" width="49%" alt="LLMQ comparison page showing paired observations, confidence intervals, metric evidence and pagination using synthetic review data" />
</div>

<p align="center"><sub>Local Playwright review fixtures. Not production data, and not an approved visual baseline.</sub></p>

## Architecture

![LLMQ Radar Atlas component architecture](docs/assets/radar-atlas-architecture.svg)

```mermaid
flowchart LR
  Browser[React 19 + TypeScript + Vite] -->|HTTP / secure session| Web[Nginx frontend]
  Web --> API[Spring Boot 4.2 + Java 21]
  API --> Mongo[(MongoDB 7 replica set)]
  API --> Eval[Evaluation and paired statistics]
  Eval --> Runs[Immutable run snapshots]
  Runs --> Compare[Comparison, gate and alert]
```

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Recharts, Playwright and axe-core.
- **Backend:** Java 21, Spring Boot 4.2.1, Boot-managed Spring/Security/Jackson/Spring Data MongoDB, springdoc 3.3.1, Spring Security Nimbus JOSE support and Maven.
- **Persistence:** MongoDB 7 with a replica set for transaction-capable integration tests and application workflows.
- **Evaluation:** pure statistical and detection packages with known-answer and property tests; live LLM-provider tests are opt-in.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) for the detailed design and API contract.

## Local setup

### Prerequisites

- Java 21
- Node.js 22 or newer and npm
- Docker Engine with Compose v2
- Playwright browser dependencies for browser tests

### Run the complete local Compose stack

1. Copy `.env.example` to `.env` and replace every `REPLACE_...` value with independent random secrets. Do not commit `.env`. The JWT and encryption keys must be separate. Set `CORS_ALLOWED_ORIGINS` to the exact browser origin you use.
2. To create the first local administrator, temporarily set `BOOTSTRAP_ADMIN_ENABLED=true`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` (at least 16 characters). Start the stack once. The password is Argon2-encoded. After the account exists, turn bootstrap off and clear its credentials before continuing. Bootstrap does not reset an existing account.
3. Start services:

```powershell
docker compose up --build -d
docker compose ps
```

Open `http://localhost` (or your configured `LLMQ_FRONTEND_PORT`). The default Compose file uses MongoDB 7 replica-set initialization, then starts the backend and frontend. Do not expose this development configuration as a production deployment.

To stop the services without deleting local Mongo data:

```powershell
docker compose down
```

The local Mongo volume is retained. Do not use `docker compose down -v` unless you intentionally want to erase this project’s local database.

### Run frontend and backend separately

Start a local MongoDB 7 replica set first, then configure the backend environment with valid synthetic local secrets as described in `.env.example`.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

The frontend dev server is available at `http://localhost:5173`; configure the backend CORS origin to match. Direct local development requires the documented environment variables; never place real production credentials in a developer shell or test fixture.

## Verification

Run from each project directory:

```powershell
# backend
cd backend
.\mvnw.cmd -B verify

# frontend unit tests, lint, typecheck and production build
cd ..\frontend
npm ci
npm test
npm run lint
npm run build
npm audit --audit-level=low

# fixture-backed functional browser suite (starts a fresh local test server)
npm run test:e2e:functional -- --project=chromium --workers=1

# visual browser suite, reviewed separately against platform baselines
npm run test:e2e:visual -- --project=chromium --workers=1
```

Playwright covers Chromium, Firefox and WebKit. The exact final results, browser capture inventory, container digests and limitations belong in the release ledger, not inferred from these commands.

## Security and operations

- Never commit `.env`, signing keys, provider keys, customer data or generated credentials.
- Authentication, authorization, SSRF and rate-limit behavior are tested with synthetic fixtures. Production proxy trust, vault/KMS policies, provider egress and multi-instance ingress require environment-specific verification.
- The bootstrap administrator feature is opt-in and intended for controlled initial local provisioning. Leave it disabled after provisioning.
- Production profile API documentation is disabled; Actuator exposure is restricted. Review [verification and open gates](docs/VERIFICATION.md) before staging.
- Container scans are tied to image digests. A prior scan does not validate a subsequently rebuilt image.

## Statistical interpretation

A comparison is built from paired baseline/candidate observations. Metric direction, sample sufficiency, confidence interval, tolerance, multiplicity adjustment and decision policy are separate pieces of evidence. A non-significant result alone is not proof of equivalence. Invalid or insufficient pairs cannot establish a passing release claim.

## Limitations

Local tests and synthetic-container rehearsals do not validate production secret stores, customer data handling, production ingress/proxy configuration, backup systems, a real browser at native 200% zoom, or a human screen-reader audit. See the release ledger for each gate’s status and evidence.

## Project documentation

- [Developer setup](DEV_SETUP.md) and [disposable local demo access](docs/LOCAL_DEMO.md)
- [Architecture](docs/ARCHITECTURE.md), [database model](docs/DATABASE.md) and [API contract](docs/API_CONTRACT.md)
- [Statistical methodology](docs/METHODOLOGY.md) and [threat model](docs/THREAT_MODEL.md)
- [Interview guide](docs/INTERVIEW_GUIDE.md), [verification](docs/VERIFICATION.md) and [contributing](CONTRIBUTING.md)

## License and ownership

Copyright and use are governed by the repository [`LICENSE`](LICENSE). Project owner: **Karkala Shiva Reddy**.


