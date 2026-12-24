# LLMQ — Radar Atlas

## Design direction

A hybrid of Regression Radar (05) and Statistical Atlas (08) for LLM Quality Monitoring for Silent Regression Detection.

## Visual identity

- Warm ivory backgrounds, near-black ink, dark forest-green navigation.
- Emerald analytical marks, vermilion for anomalies and failed gates, slate blue for secondary series.
- Editorial serif headings, clean sans-serif interface text, monospaced statistical labels.
- Thin rules, restrained borders, numbered sections, generous spacing.
- Original radar artwork with concentric tolerance rings, sparse observations and labeled anomalies.

## Landing page

- LLMQ wordmark and Product, Statistics, Architecture and GitHub navigation.
- Headline: Catch silent quality regressions.
- Supporting copy: Compare model outputs with paired statistical tests and release gates.
- Primary action: Explore dashboard.
- Hero figure: Regression signal, with a circular radar illustration.
- Evaluation workflow: Dataset → Evaluate → Compare → Gate.
- Explain quality gates, in-app alerts and the React / Spring Boot / MongoDB architecture.
- Finish with a compact footer.

## Authenticated dashboard

- Forest-green sidebar with project selector and navigation for Overview, Runs, Comparisons, Datasets, Prompts, Models, Gates and Alerts.
- Project overview with baseline and candidate scores, difference, confidence interval and verdict.
- Lead with a horizontal confidence interval plot and zero reference, followed by historical quality trends.
- Include gate rules and decisions, recent alerts and run activity.
- Use text labels alongside status colors. Keep controls and charts accessible on smaller screens.

## Illustrative scenario

Baseline 86%, candidate 79%, difference −7 percentage points, paired 95% confidence interval [−11, −3] pp. A gate allowing at most a 5 pp drop fails in this example. These values are fictional examples, not measured benchmarks.

## Implementation notes

Keep radar artwork primarily in the hero. Use conventional statistical charts for decisions. Validate all chart scales, calculations, thresholds and labels against actual results before shipping. The preview is a visual reference and does not implement an interactive application.
