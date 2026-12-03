# Research Notes — LLM Quality Monitoring for Silent Regression Detection

> **Status:** Phase 0 research synthesis. This document records sources consulted and design takeaways used to shape the plan. It is not a literature review claiming completeness. No external code was copied; licenses differ across referenced projects.

## Scope

Research focused on: LLM evaluation/regression tooling, judge reliability, statistical regression detection, observability conventions, and LLM application security. Sources were accessed on 2026-12-03 where noted; web search was unavailable in this environment, so some sources were fetched directly by URL and others are cited as canonical references to be re-verified during implementation.

## Source Log

| # | Source | URL | Accessed | Takeaway for this project |
|---|--------|-----|----------|---------------------------|
| R1 | OpenTelemetry Semantic Conventions — GenAI (moved notice) | https://opentelemetry.io/docs/specs/semconv/gen-ai/ | 2026-12-03 | GenAI semantic conventions moved to `open-telemetry/semantic-conventions-genai`; the old docs area is no longer maintained. We must isolate OTel GenAI attribute mapping behind a mapper because conventions are in Development status and may change. |
| R2 | OpenTelemetry semantic-conventions repo (gen-ai directory) | https://github.com/open-telemetry/semantic-conventions/tree/main/docs/gen-ai | 2026-12-03 | Confirms GenAI docs moved to the dedicated semconv-genai repository; reinforces treating attribute names as evolving and mapping them explicitly. |
| R3 | OWASP Top 10 for LLM Applications 2025 | https://genai.owasp.org/llm-top-10/ | 2026-12-03 | Official 2025 list: LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM03 Supply Chain, LLM04 Data and Model Poisoning, LLM05 Improper Output Handling, LLM06 Excessive Agency, LLM07 System Prompt Leakage, LLM08 Vector and Embedding Weaknesses, LLM09 Misinformation, LLM10 Unbounded Consumption. These map directly to platform controls in `docs/THREAT_MODEL.md`. |
| R4 | promptfoo documentation | https://www.promptfoo.dev/docs/intro/ | 2026-12-03 | Promptfoo positions LLM evals as repeatable tests/matrix views, supports CLI/CI/local execution, and has red-teaming workflows. Takeaway: developers expect fast CLI/CI gates, declarative cases, and side-by-side comparisons; we differentiate with paired statistics, INCONCLUSIVE verdicts, judge calibration, and attribution. |
| R5 | DeepEval documentation | https://deepeval.com/docs/getting-started | 2026-12-03 (partial fetch) | DeepEval emphasizes pytest-style LLM evaluation, metrics, tracing, datasets, and local/CI workflows. Takeaway: metric plug-ins and developer-friendly test/run ergonomics are table stakes; our value is rigorous paired regression statistics and version-aware attribution rather than only metric scoring. |
| R6 | RAGAS documentation | https://docs.ragas.io/en/stable/ | 2026-12-03 | RAGAS frames evaluation as experiments/metrics/datasets for moving beyond vibe checks; strong focus on RAG-relevant metrics. Takeaway: faithfulness/groundedness and experiment tracking are core expectations; we should make claim-level faithfulness inspectable and store per-run config snapshots. |
| R7 | McNemar, Q. (1947). Note on the sampling error of the difference between correlated proportions or percentages. *Psychometrika* 12(2), 153–157. | https://doi.org/10.1007/BF02295996 | canonical reference | Paired binary outcomes should use McNemar on discordant pairs; exact binomial is preferred for small discordant counts. Required for PASS/WARN/FAIL on case pass/fail flips. |
| R8 | Wilson, E. B. (1927). Probable inference, the law of succession, and statistical inference. *JASA* 22(158), 209–212. | https://doi.org/10.1080/01621459.1927.10502953 | canonical reference | Wilson score interval has better small-sample coverage than normal/Wald intervals for proportions. Use for single-run pass rates and confidence displays. |
| R9 | Efron, B., & Tibshirani, R. J. (1993). *An Introduction to the Bootstrap*. Chapman & Hall. | https://doi.org/10.1201/9780429246593 | canonical reference | Paired bootstrap by resampling items/cases gives CI for mean score deltas without strong parametric assumptions. We will seed RNG and report 95% CI. |
| R10 | Holm, S. (1979). A simple sequentially rejective multiple test procedure. *Scandinavian Journal of Statistics* 6(2), 65–70. | https://www.jstor.org/stable/4615733 | canonical reference | Holm–Bonferroni controls family-wise error rate and is uniformly more powerful than Bonferroni; default for multiple metrics/slices. |
| R11 | Benjamini, Y., & Hochberg, Y. (1995). Controlling the false discovery rate. *JRSS B* 57(1), 289–300. | https://doi.org/10.1111/j.2517-6161.1995.tb02031.x | canonical reference | BH-FDR is an alternative when users prefer sensitivity over family-wise control; expose as option, not default. |
| R12 | Lucas, J. M., & Saccucci, M. S. (1990). Exponentially weighted moving average control schemes. *Technometrics* 32(1), 1–12. | https://doi.org/10.1080/00401706.1990.10484583 | canonical reference | EWMA is appropriate for detecting small persistent shifts in time-series quality metrics; we will document λ/L defaults and false-alarm behavior. |
| R13 | Page, E. S. (1954). Continuous inspection schemes. *Biometrika* 41(1/2), 100–115. | https://doi.org/10.1093/biomet/41.1-2.100 | canonical reference | CUSUM complements EWMA for cumulative drift detection; expose as optional detector with explicit parameters. |
| R14 | Cohen, J. (1960). A coefficient of agreement for nominal scales. *Educational and Psychological Measurement* 20(1), 37–46. | https://doi.org/10.1177/001316446002000104 | canonical reference | Judge calibration should report Cohen's κ alongside raw agreement; κ accounts for chance agreement on labelled calibration sets. |
| R15 | Zheng et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. *NeurIPS 2023 Datasets and Benchmarks*. | https://arxiv.org/abs/2306.05685 | canonical reference | Documents LLM judge biases including position, verbosity, and self-enhancement bias. Supports our mitigations: position-swap for pairwise, verbosity diagnostics, and guard against same-family judge/model. |
| R16 | NIST AI RMF / GenAI Profile (contextual) | https://www.nist.gov/itl/ai-risk-management-framework | canonical reference | Reinforces governance, measurement, and monitoring practices; useful background for auditability and risk documentation, not a direct product dependency. |

## Design Implications

### 1. Evaluation lifecycle

- **Three-layer evaluation:** quick pre-commit subset (<2 min target on MockProvider), full CI regression suite, and scheduled golden runs. All three are planned; Phase 0 only documents them.
- **Immutable versioned artifacts:** dataset versions, prompt versions, model configs, judge configs, and pricing are immutable snapshots/hash-addressed records. Runs store full config snapshots for reproducibility.
- **Deterministic before judge:** cheap deterministic checks run before LLM-judge metrics to reduce cost and bias surface.
- **Release gates are AND-composed:** suite score, max failed cases, regression verdict, latency/cost/error budgets must all pass.
- **Freshness is a health signal:** scheduled monitoring must alert when no run completes within expected window × 1.5.

### 2. Statistics — core differentiator

- **No raw-delta regression flags.** Every verdict includes effect size, CI, p-value/adjusted p-value, practical threshold, and power note.
- **Paired methods:** McNemar exact for binary pass/fail; paired bootstrap for continuous metrics; Wilson for single-run proportions.
- **Four-valued verdict:** `PASS`, `WARN`, `FAIL`, `INCONCLUSIVE`. INCONCLUSIVE is required when power/MDE is insufficient.
- **Multiple comparisons:** Holm default; Benjamini–Hochberg optional.
- **Noise awareness:** support repeats > 1; report run-to-run variance and minimum detectable effect.

### 3. Judge reliability

- Pin judge model/prompt/rubric/temperature; store raw judge output.
- Structured JSON output; retry once on malformed JSON; mark `JUDGE_ERROR` distinctly.
- Claim decomposition for faithfulness; store per-claim verdicts.
- Calibration set with human labels; report accuracy and Cohen's κ; alert on drift.
- Same-family judge/model is a warning/block guard.

### 4. Security and privacy

- Treat case inputs, reference context, model outputs, and evidence as untrusted data.
- Judge gets no tools/network; outputs are delimited and JSON-schema constrained.
- Never render model output as HTML; sanitize markdown rendering.
- Content capture opt-in; PII redaction optional; retention/purge planned.
- SSRF, budget caps, rate limits, and project-scoped authZ are mandatory.

### 5. Observability

- Align trace/span attributes with OTel GenAI semantic conventions through an isolated mapper.
- Capture latency, tokens, cost, finish reason, errors, and trace IDs per case/repeat.
- Make content capture opt-in per project.

## Positioning (planned)

| Area | Common pattern | Planned P33 differentiator |
|------|----------------|---------------------------|
| Regression detection | Raw deltas or manual diff | Paired statistical tests, CIs, Holm correction, INCONCLUSIVE verdicts |
| Judge trust | Single judge score | Claim decomposition, calibration κ, bias diagnostics, raw judge output |
| Attribution | Manual inspection | Config diff + ranked suspects + bisect suggestions |
| Non-functional quality | Quality-only or separate ops dashboards | Quality + latency + cost + error rate in one gate |
| Monitoring health | Assumes monitor runs | Evaluation freshness alerting |
| Validation | Demo only | Detector benchmark with A/A false-positive and injected-drop power curves (synthetic) |

## Known Gaps / Re-verification

- OTel GenAI attribute names must be confirmed against the current semconv-genai repository during Phase 3/4 implementation.
- OWASP LLM Top 10 has 2025 and evolving 2026 materials; Phase 11 should re-check for updates before final security signoff.
- No live web search was available; canonical paper links should be re-verified when network/tooling allows.
- No benchmark numbers are reported here; detector benchmark is Phase 12 work.
