# Evaluation and decision methodology

LLMQ compares a candidate run with a baseline run on the same dataset-version items. Statistical input is paired by stable dataset item ID. Each pair contributes one baseline score and one candidate score for the same metric. The displayed effect is candidate minus baseline; interpretation also uses the metric's declared direction.

## Metric tests and intervals

- **Binary metrics:** use the exact two-sided conditional McNemar test on discordant pairs. The candidate-minus-baseline interval is Tango's paired score interval, inverted by bisection with Bonferroni-adjusted per-metric alpha. It accounts for the observed discordance rate. No discordant pairs yield a p-value of 1, not evidence of equivalence.
- **Continuous metrics:** use a paired sign-flip permutation test with 20,000 seeded draws and a plus-one p-value correction. The interval resamples the paired differences with a seeded percentile bootstrap (10,000 resamples).
- **Multiple configured metrics:** the configured family alpha is divided across metrics for interval construction, and p-values receive Holm–Bonferroni adjustment.
- **Effect and tolerance:** the mean paired difference is compared with each policy's practical tolerance. Statistical evidence and practical magnitude are both required for a regression or improvement label.

## Decisions

For a higher-is-better metric, an adverse change has a negative candidate-minus-baseline difference. For a lower-is-better metric, an adverse change is positive. A regression or improvement requires the adjusted test to be significant and the corresponding interval to lie beyond the configured tolerance in that direction. `INCONCLUSIVE` is used when evidence is insufficient or the interval does not resolve the configured decision. Binary `PASS` requires at least two pairs; continuous `PASS` requires at least 100 non-degenerate pairs and a non-inferiority interval within tolerance. The continuous floor does not block a supported adverse finding. `PASS` is a policy result for the evaluated data and configuration, not a guarantee of general model safety.

## Data and limitations

- Runs snapshot their evaluation configuration and materialize item-level results. Failed or incomplete paired items are not silently treated as completed evidence.
- Missing score records and invalid/non-finite measurements cannot be used to manufacture pairs or a passing result.
- Statistical non-significance is not proof of equality. The interface may estimate additional samples, but this estimate depends on the current sample and policy assumptions; it is not a promise of power or future outcome.
- Binary `samplesNeeded` projects the observed lost/gained rates and finds the smallest total pair count whose Tango interval would satisfy the noninferiority bound. Continuous planning cannot recommend fewer than 100 total pairs, and zero-variance continuous differences remain inconclusive. Future score distributions can invalidate either estimate.
- The Tango score interval accepts paired counts from 1 through the comparison limit of 5,000, including zero discordance and boundary estimates. Its coverage was simulated at 50, 100, 500 and 1,000 pairs under specified low/high discordance rates; those scenarios do **not** establish universal 95% coverage. Coverage was 93.53% for one 100-pair tolerance-boundary scenario. Below 100 pairs and for rare discordance, treat its bounds as exploratory. The exact McNemar p-value remains a separate calculation.
- A seeded 2,000-trial symmetric-null test found 50.0% percentile-bootstrap coverage at two continuous pairs. A separate exploratory Python simulation (2,000 trials, 1,000 resamples, centered negative-exponential paired differences, seed 1627) found a 4.05% false-`PASS` rate at the tolerance boundary with 100 pairs. This is planning evidence, not a guarantee for the production 10,000-resample implementation. The 100-pair floor removes the demonstrated two-pair failure mode; it does not guarantee nominal coverage for arbitrary skew, heavy tails or dependence between cases.
- Confidence metadata is reported from the configured method where available. The API does not expose one universal confidence-level field for every report, so a level must not be assumed from the word “interval.”
- Binary exact-match and numeric latency are separate metrics. Their units and directions are not combined on a shared scale.

## Source and verification

Primary implementation: `backend/src/main/java/com/klef/llmq/backend/detect/RegressionDetector.java`, `backend/src/main/java/com/klef/llmq/backend/stats/`, and `backend/src/main/java/com/klef/llmq/backend/service/ComparisonService.java`. Known-answer and edge-case tests are in the corresponding `backend/src/test/java/.../stats`, `detect`, and `service` packages. Test counts and the exact verified revision are recorded in [verification](VERIFICATION.md).

Tango, T. (1998), “Equivalence test and confidence interval for the difference in proportions for the paired-sample design,” *Statistics in Medicine* 17, 891–908, DOI: [10.1002/(SICI)1097-0258(19980430)17:8<891::AID-SIM780>3.0.CO;2-B](https://doi.org/10.1002/%28SICI%291097-0258%2819980430%2917%3A8%3C891%3A%3AAID-SIM780%3E3.0.CO%3B2-B). Known-answer bounds were cross-checked against the independent [PropCIs `scoreci.mp` implementation](https://github.com/cran/PropCIs/blob/master/R/scoreci.mp.R).
