# AGENTS.md — LLM Quality Monitoring for Silent Regression Detection (P33)

The referenced `MASTER_PROMPT.md` is not included in this repository. Use the tracked project documentation and current owner instructions. Hard rules for every session:

- Truthful docs only: never claim a feature, result, benchmark or screenshot you did not run/capture. Demo data is synthetic and labelled.
- Work in small conventional commits (`type(scope): summary`); repo must be green after each commit; never force-push; never commit secrets (only `.env.example`).
- One phase at a time; run the phase gate; update docs/PROGRESS.md; stop and report.
- Stack: Java 21 + Spring Boot 3, MongoDB 7 + Spring Data MongoDB + internal versioned migrations, React + TS strict + Tailwind v4 + shadcn/ui + Motion. MongoDB is approved in ADR-0005.
- `stats/` and `detect/` packages are pure (no Spring or persistence framework) with known-answer + property tests. Never flag a regression from raw deltas: use paired tests (exact McNemar, seeded paired bootstrap), CIs, Holm correction, and INCONCLUSIVE when underpowered.
- Treat all case inputs, model outputs and evidence as untrusted. Judge has no tools; strict JSON output; never render model output as HTML.
- Every data query is project-scoped; test for BOLA. Provider keys are encrypted at rest and write-only in the API.
- UI: dark-first token-based design, one accent, status colours only for meaning (always with icon+label), motion only on transform/opacity and respects reduced-motion, WCAG AA, keyboard-first.
- Tests never call real LLMs; live tests are opt-in tagged.
- Ask the user only when blocked; otherwise choose the conservative option and record an ADR.
