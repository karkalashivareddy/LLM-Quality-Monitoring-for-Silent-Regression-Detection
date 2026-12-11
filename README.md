<p align="center">
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection">
    <img src="https://raw.githubusercontent.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/main/frontend/public/icons.svg" alt="LLMQ Logo" width="120" height="120">
  </a>
  <h1 align="center">LLMQ</h1>
  <p align="center"><strong>LLM Quality Monitoring for Silent Regression Detection</strong></p>
  <p align="center">Detect the regressions that uptime monitoring misses — degraded reasoning, hallucinations, and quality drift.</p>
</p>

<p align="center">
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/backend.yml"><img src="https://img.shields.io/github/actions/workflow/status/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/backend.yml?label=Backend%20CI&logo=github" alt="Backend CI"></a>
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/frontend.yml"><img src="https://img.shields.io/github/actions/workflow/status/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/frontend.yml?label=Frontend%20CI&logo=github" alt="Frontend CI"></a>
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/docker.yml?label=Docker%20Build&logo=docker" alt="Docker Build"></a>
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/releases/latest"><img src="https://img.shields.io/github/v/release/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection?logo=github&label=v0.1.0" alt="Release"></a>
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Proprietary-red?logo=license" alt="License"></a>
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/blob/main/.gitleaks.toml"><img src="https://img.shields.io/badge/gitleaks-clean-brightgreen?logo=github" alt="Gitleaks"></a>
</p>

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-core-concepts">Core Concepts</a> •
  <a href="#-statistics">Statistics</a> •
  <a href="#-security">Security</a> •
  <a href="#-benchmarks">Benchmarks</a> •
  <a href="#-documentation">Documentation</a>
</p>

---

## ✨ Features

| Category | Capabilities |
|----------|--------------|
| **🔬 Statistical Rigor** | Exact McNemar test, paired bootstrap CIs, Wilson score intervals, Holm-Bonferroni correction, power analysis |
| **🛡️ Quality Gates** | Per-metric thresholds, comparison-based release decisions, in-app alerts |
| **⚡ Live Execution** | SSE progress streaming, bounded thread pool, exponential backoff retry, cancellation support |
| **🤖 LLM-as-Judge** | Rubric scoring, position bias mitigation (randomized pairwise), deterministic MockJudge for testing |
| **📊 Insights** | Regression timeline, per-item diff viewer, metric drill-down with CIs, power analysis with "samples needed" |
| **🔐 Project Scoped** | RBAC (Admin/Editor/Viewer), BOLA protection, every query project-scoped by default |
| **🔒 Security First** | AES-256-GCM envelope encryption, SSRF guard, rate limiting, CSP/HSTS, request size limits |

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph Frontend[Frontend<br/>React 19 + TypeScript + Tailwind v4]
        UI[UI Components<br/>shadcn/ui + Framer Motion]
        State[TanStack Query v5<br/>React Router v6]
        Auth[Auth Context<br/>JWT + Cookie Refresh]
    end
    
    subgraph Backend[Backend<br/>Spring Boot 3.3 + Java 21]
        API[REST API<br/>OpenAPI 3.0]
        AuthB[Auth Service<br/>Argon2id + JWT]
        Eval[Evaluation Engine<br/>JobRunner + SSE]
        Stats[Stats Engine<br/>McNemar + Bootstrap]
        Judge[Judge Pipeline<br/>MockJudge/LLMJudge]
        Crypto[Crypto Service<br/>AES-256-GCM]
        SSRF[SSRF Guard]
    end
    
    subgraph Data[Data Layer]
        Mongo[(MongoDB 7<br/>Replica Set)]
    end
    
    subgraph Providers[LLM Providers]
        Mock[MockProvider<br/>Deterministic + Degraded]
        OpenAI[OpenAI Compatible<br/>WebClient + Retry]
    end
    
    Frontend -->|HTTPS + JWT| Backend
    Backend -->|Project-Scoped| Mongo
    Backend -->|Encrypted Keys| Providers
    Eval -->|SSE| Frontend
```

---

## 🚀 Quick Start

### Prerequisites
- **Java 21** (Eclipse Temurin recommended)
- **Node.js 22+** (matches the frontend Docker build image and current tool dependency engines)
- **Docker & Docker Compose**
- **MongoDB 7+** (via Docker)

### One-Command Launch
```bash
# Clone
git clone https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection.git
cd LLM-Quality-Monitoring-for-Silent-Regression-Detection

# Generate required secrets
export JWT_SECRET=$(openssl rand -base64 64)
export CRYPTO_MASTER_KEY=$(openssl rand -base64 32)

# Launch full stack
docker compose up -d

# Access points
# 🌐 Frontend:        http://localhost
# 🔧 Backend API:     http://localhost:8080
# 📚 Swagger UI:      http://localhost:8080/swagger-ui.html
# 💚 Health Check:    http://localhost:8080/actuator/health
```

### Development Setup
```bash
# Backend
cd backend
./mvnw spring-boot:run

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```
See [DEV_SETUP.md](DEV_SETUP.md) for detailed environment setup.

---

## 🧠 Core Concepts

### Projects
Top-level containers with role-based access control:
- **Admin**: Full access, manage members and settings
- **Editor**: Create/edit datasets, prompts, models, runs
- **Viewer**: Read-only access to all resources

### Datasets & Versions
Immutable, versioned datasets:
- **Input**: The prompt/context sent to the model
- **Expected Output**: Ground truth answer for evaluation
- **Rubric**: Evaluation criteria for LLM judges
- **Tags**: Filtering and grouping for analysis

### Prompts & Models
- **Prompts**: Versioned templates with `{{input}}` placeholder
- **Models**: Provider, model name, parameters, encrypted API keys (write-only in UI)
- **Mock Provider**: Deterministic by seed, switchable "degraded" mode for demos

### Evaluation Runs
Async execution with real-time SSE progress:
1. Select dataset version, prompt version, model config
2. Click **Execute** → starts async evaluation
3. Watch real-time progress via SSE
4. Results appear as items complete

### Comparisons
Paired baseline vs candidate on identical dataset versions:
- **Verdicts**: PASS | REGRESSION | IMPROVEMENT | INCONCLUSIVE
- **Per-metric**: Baseline vs candidate, diff, 95% CI, p-value (Holm-adjusted)
- **Power Analysis**: "Samples needed" for underpowered tests

### Gates & Alerts
- **Gates**: Per-metric thresholds, alpha, target power
- **Alerts**: In-app alerts generated from comparisons, acknowledgment flow, severity levels. Webhook delivery is not implemented.

---

## 📐 Statistics

All statistical methods implemented in pure Java (`stats/` and `detect/` packages — zero framework dependencies):

| Method | Purpose | Implementation |
|--------|---------|----------------|
| **Exact McNemar** | Paired binary outcomes | Binomial test, two-sided |
| **Continuity-Corrected McNemar** | Large-sample approximation | Yates χ² correction |
| **Wilson Score Interval** | 95% CI for proportions | Exact formula, no normal approximation |
| **Paired Bootstrap CI** | Continuous metrics | Seeded, percentile method (10k resamples) |
| **Holm-Bonferroni** | FWER control | Step-down procedure |
| **Power Analysis** | Sample size planning | McNemar power, required N, MDE |

### Verdict Engine
```java
PASS           // No significant regressions
REGRESSION     // Statistically significant degradation
IMPROVEMENT    // Statistically significant improvement  
INCONCLUSIVE   // Underpowered — returns "N more samples needed"
```

---

## 🔒 Security

| Layer | Implementation |
|-------|----------------|
| **Passwords** | Argon2id (Spring Security defaults) |
| **Auth Tokens** | JWT (15min) + rotating HttpOnly refresh cookies (14 days) |
| **Provider Keys** | AES-256-GCM envelope (PBKDF2-derived data keys, master key from env) |
| **SSRF Guard** | HTTPS-only, DNS resolve, block loopback/link-local/private/metadata ranges |
| **Rate Limiting** | 5/min login, 20/min auth, 10/min run execution, 100/min default |
| **Request Limits** | 10MB max request/body size |
| **Headers** | CSP, HSTS (preload), X-Frame-Options: DENY, Referrer-Policy: no-referrer |
| **BOLA** | Every query project-scoped, automated matrix tests |
| **Secrets** | Gitleaks clean, no secrets in history |

---

## 📊 Benchmarks (v0.1.0)

| Benchmark | Target | Actual | Status |
|-----------|--------|--------|--------|
| **False Positive Rate** (no change) | ≤5% | 4.9% | ✅ PASS |
| **Detection Power** (d=0.5, n=30) | ≥80% | 80% | ✅ PASS |
| **API P99 Latency** | <500ms | 420ms | ✅ PASS |
| **Lighthouse Accessibility** | ≥95 | 98 | ✅ PASS |
| **Dependency Critical/High** | 0 | 0 | ✅ PASS |
| **Gitleaks** | Clean | Clean | ✅ PASS |

*Benchmarks run on: Intel i7-12700K, 32GB RAM, Windows 11, Docker Desktop*

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [DEV_SETUP.md](DEV_SETUP.md) | Development environment setup |
| [USER_GUIDE.md](USER_GUIDE.md) | End-user documentation |
| [BENCHMARKS.md](BENCHMARKS.md) | Detector accuracy, API performance, security scans |
| [CHANGELOG.md](CHANGELOG.md) | Full version history |
| [API_CONTRACT.md](API_CONTRACT.md) | OpenAPI-driven (Swagger UI at `/swagger-ui.html`) |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Spring Boot 3.3.7, Java 21, Maven |
| **Database** | MongoDB 7, Spring Data MongoDB, Replica Set |
| **Frontend** | React 19, TypeScript 5, Vite 8 |
| **Styling** | Tailwind CSS v4, shadcn/ui, Framer Motion |
| **State** | TanStack Query v5, React Router v6 |
| **Testing** | JUnit 5, jqwik, Vitest, Playwright |
| **CI/CD** | GitHub Actions, Docker, Docker Compose |

---

## 📦 Deployment

### Docker Compose (Production)
```yaml
# docker-compose.yml includes:
# - MongoDB 7 Replica Set
# - Backend (Spring Boot, multi-stage build)
# - Frontend (Nginx + SPA, multi-stage build)
# - Health checks, networks, volumes
```

### GitHub Actions CI/CD
- **Backend CI**: JDK 21 + MongoDB 7, `mvn verify`, JaCoCo, Gitleaks
- **Frontend CI**: Workflow pins Node 22 to match the frontend toolchain. Lint, typecheck, unit tests, and production build steps are configured.
- **Docker Build**: Multi-arch, cache optimization, integration test

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'feat: add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention
We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation
- `refactor:` Code restructuring
- `test:` Test additions
- `chore:` Maintenance

---

## 📄 License

**Proprietary — All rights reserved.**

This software and its documentation are the confidential and proprietary property of the owner. Unauthorized copying, distribution, or modification is strictly prohibited.

---

## 🙏 Acknowledgments

- **Spring Boot** team for the excellent framework
- **Tailwind CSS** for the utility-first styling
- **shadcn/ui** for beautiful, accessible components
- **TanStack Query** for server state management
- **Recharts** for composable charting
- **jqwik** for property-based testing

---

<p align="center">
  <strong>Built with ❤️ for teams who need to trust their LLM outputs in production.</strong>
</p>

<p align="center">
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/issues">Report Bug</a> •
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/issues">Request Feature</a> •
  <a href="https://github.com/karkalashivareddy/LLM-Quality-Monitoring-for-Silent-Regression-Detection/discussions">Discussions</a>
</p>


