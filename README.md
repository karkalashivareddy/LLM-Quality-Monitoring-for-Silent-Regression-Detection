# LLMQ - LLM Quality Monitoring for Silent Regression Detection

[![Backend CI](https://github.com/your-org/llmq/actions/workflows/backend.yml/badge.svg)](https://github.com/your-org/llmq/actions/workflows/backend.yml)
[![Frontend CI](https://github.com/your-org/llmq/actions/workflows/frontend.yml/badge.svg)](https://github.com/your-org/llmq/actions/workflows/frontend.yml)

A platform that detects silent LLM quality regressions that uptime and error monitoring cannot see.

## Overview

Traditional monitoring catches crashes, latency spikes, and error rates. But it misses **silent regressions**: degraded reasoning quality, increased hallucinations, style drift, and correctness decay that don't trigger alerts but silently corrupt your AI applications.

LLMQ runs paired evaluations (baseline vs candidate) on identical datasets, applies rigorous statistical tests (exact McNemar, paired bootstrap, Holm-Bonferroni), and returns a clear verdict: **PASS | REGRESSION | IMPROVEMENT | INCONCLUSIVE** — with confidence intervals and "samples needed" for underpowered tests.

## Key Features

- **Statistical Rigor**: Exact McNemar tests, paired bootstrap CIs, Holm-Bonferroni correction, power analysis
- **Quality Gates**: Define per-metric thresholds, CI-friendly exit codes, automated alerts
- **Live Execution**: SSE progress streaming, bounded thread pool, retry with backoff, cancellation
- **LLM-as-Judge**: Rubric scoring with position bias mitigation, deterministic MockJudge for testing
- **Project Scoped**: RBAC (Admin/Editor/Viewer), BOLA protection, every query project-scoped
- **Security First**: AES-256-GCM envelope encryption, SSRF guard, rate limiting, CSP, HSTS

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Frontend  │────▶│   Backend   │────▶│   MongoDB   │
│  (React/TS) │     │ (Spring/21) │     │  (Replica)  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                    ┌──────┴──────┐
                    │  Providers  │
                    │ (Mock/OpenAI)│
                    └─────────────┘
```

## Quick Start

### Prerequisites
- Java 21 (Eclipse Temurin)
- Node.js 20+
- Docker & Docker Compose
- MongoDB 7+ (via Docker)

### Run Full Stack

```bash
# Clone
git clone https://github.com/your-org/llmq.git
cd llmq

# Set required secrets
export JWT_SECRET=$(openssl rand -base64 64)
export CRYPTO_MASTER_KEY=$(openssl rand -base64 32)

# Start stack
docker compose up -d

# Access
# Frontend: http://localhost
# Backend API: http://localhost:8080
# Swagger UI: http://localhost:8080/swagger-ui.html
# Actuator: http://localhost:8080/actuator/health
```

### Development Setup

See [DEV_SETUP.md](DEV_SETUP.md) for detailed development environment setup.

## Core Concepts

### Projects
Top-level containers with role-based access (Admin/Editor/Viewer). All resources are project-scoped.

### Datasets & Versions
Immutable dataset versions with CSV/JSON import. Items contain input, expected output, rubric, and tags.

### Prompts & Models
Versioned prompt templates and model configurations (provider, model, params, encrypted API keys).

### Evaluation Runs
Async execution with SSE progress. Each run item gets scored by multiple metrics.

### Comparisons
Paired baseline vs candidate runs on identical dataset versions. Statistical tests with Holm-Bonferroni correction.

### Gates & Alerts
Threshold policies per metric. Alerts on gate failures with webhook support.

## API Reference

See [OpenAPI Spec](http://localhost:8080/v3/api-docs) or [Swagger UI](http://localhost:8080/swagger-ui.html).

Key endpoints:
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects/{id}/datasets` - Create dataset
- `POST /api/v1/projects/{id}/runs` - Create evaluation run
- `POST /api/v1/projects/{id}/runs/{runId}/execute` - Execute with SSE
- `POST /api/v1/projects/{id}/comparisons` - Compare runs
- `GET /api/v1/projects/{id}/trends` - Metric trends

## Statistics

All statistical methods are implemented in pure Java (`stats/` and `detect/` packages):

- **Exact McNemar**: Binomial test on paired binary outcomes
- **Continuity-Corrected McNemar**: χ² with Yates correction
- **Wilson Score Interval**: 95% CI for proportions
- **Paired Bootstrap**: Seeded percentile CI for continuous metrics
- **Holm-Bonferroni**: Step-down FWER correction
- **Power Analysis**: McNemar power, required N, MDE

## Security

- Argon2id password hashing
- Short-lived JWT (15min) + rotating HttpOnly refresh cookie
- AES-256-GCM envelope encryption for provider API keys
- SSRF guard (HTTPS-only, DNS resolve, block private/metadata ranges)
- Rate limiting (5/min login, 20/min auth, 10/min run execution)
- CSP, HSTS, X-Frame-Options, Referrer-Policy
- Request size limits (10MB)
- BOLA protection on all endpoints

## License

Proprietary — all rights reserved.

## Status

**v0.1.0** - Phases 1-12 complete. See [CHANGELOG.md](CHANGELOG.md).