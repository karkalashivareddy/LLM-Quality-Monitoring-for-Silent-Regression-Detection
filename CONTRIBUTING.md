# Contributing

LLMQ is a local full-stack Java 21, Spring Boot 4, MongoDB 7, React and TypeScript project. Read the [architecture](docs/ARCHITECTURE.md), [methodology](docs/METHODOLOGY.md), [design specification](docs/radar-atlas/DESIGN-SPEC.md) and [current verification record](docs/VERIFICATION.md) before changing behavior.

- Keep changes focused and preserve the approved Radar Atlas artwork, typography, motion and visual identity.
- Project membership and role checks are required for data access and side effects. Provider keys stay encrypted at rest and write-only in the API. Treat all model output as untrusted text.
- Statistical conclusions require paired evidence, uncertainty, multiplicity correction and an INCONCLUSIVE result when evidence is insufficient. Keep `stats/` and `detect/` independent of Spring and persistence.
- Use mock providers in automated tests. Never commit `.env`, generated credentials, private evaluation data or browser traces from authenticated sessions.
- Do not weaken assertions or coverage gates. Review screenshot changes by eye before updating platform baselines.

## Checks

```bash
(cd backend && ./mvnw -B verify)
(cd frontend && npm ci && npm run lint && npm test && npm run build && npm audit)
(cd frontend && npm run test:e2e:functional -- --project=chromium --workers=1)
(cd frontend && npm run test:e2e:visual -- --project=chromium --workers=1)
```

Browser tests need the matching Playwright browsers. Backend integration tests need Docker for Testcontainers. Record the exact revision, commands, outcomes and blockers in [verification](docs/VERIFICATION.md). Keep conventional commits small and use normal fast-forward pushes.
