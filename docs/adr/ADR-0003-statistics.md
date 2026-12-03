# ADR-0003: Statistical Regression Detection Strategy

- **Status:** Accepted (Phase 0)
- **Date:** 2026-12-03

## Context

LLM eval scores are noisy. Raw score deltas cause false alarms and missed regressions. The project must be honest about uncertainty and provide actionable regression evidence.

## Decision

Implement a pure `stats/` + `detect/` core with:

- **Paired evaluation** by case (and repeat) between baseline and candidate on the same dataset version.
- **Binary metrics:** exact McNemar test on discordant pairs; chi-square only above ~25 discordant pairs (not default path).
- **Continuous metrics:** paired bootstrap of mean difference, >=10,000 resamples, seeded RNG, 95% CI.
- **Single-run proportions:** Wilson score interval.
- **Multiple comparisons:** Holm–Bonferroni default; Benjamini–Hochberg optional.
- **Verdicts:** `PASS`, `WARN`, `FAIL`, `INCONCLUSIVE`.
- **Practical significance:** configurable tolerance; significance alone is insufficient.
- **Power/MDE:** report minimum detectable effect and mark INCONCLUSIVE when underpowered.
- **Drift:** EWMA default (λ=0.2, L=3) and optional CUSUM over scheduled run history.

## Alternatives Considered

### Raw threshold delta only
- **Pros:** simple.
- **Cons:** high false-positive/negative risk; rejected by spec and good practice.

### Bayesian hierarchical model
- **Pros:** expressive uncertainty modeling.
- **Cons:** complex to explain/validate for MVP; harder to test with known-answer fixtures.

### Normal approx / Wald everywhere
- **Pros:** easy.
- **Cons:** poor small-sample behavior; inappropriate for proportions.

## Consequences

- Positive: defensible, explainable, testable; aligns with project differentiator.
- Positive: INCONCLUSIVE prevents overclaiming.
- Negative: more implementation effort; requires careful UI explanation.
- Mitigation: known-answer fixtures, property tests, seeded RNG, clear docs/UI copy.

## Required Fixtures (must be tests)

- `mcnemar_exact(b=18,c=12)=0.3616`
- `mcnemar_exact(b=20,c=14)=0.3915`
- Wilson 95% for 90/100 = `[0.8256, 0.9448]`
- Wilson 95% for 0/20 = `[0.0, 0.1611]`
- Wilson 95% for 20/20 = `[0.8389, 1.0]`
