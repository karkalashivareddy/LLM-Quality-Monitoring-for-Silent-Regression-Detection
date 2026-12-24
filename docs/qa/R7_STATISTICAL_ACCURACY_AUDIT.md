# R7 Statistical Accuracy Audit

## Source findings

Inspected `ComparisonService`, `RegressionDetector`, `PairedBootstrap`, `McNemarTest`, `HolmBonferroni`, `PowerAnalysis`, comparison UI and trend UI. This is a source-level algorithm audit. No populated comparison was generated through the browser, so no live chart was validated against a persisted statistical result.

### Backend representation

- `ComparisonService` keys each run's items by dataset item ID, requires equal paired item sets, rejects missing/duplicate identities, rejects failed/incomplete item pairs, and rejects absent metric scores. It orders paired IDs before forming vectors.
- Binary outcomes use exact McNemar on discordant wins; continuous outcomes use a paired sign-flip permutation test. The detector runs 20,000 permutations from a fixed seed.
- Paired bootstrap uses 10,000 resamples with a deterministic seed and returns a percentile confidence interval.
- Holm-Bonferroni adjusts the metric p-values before significance decisions.
- Practical significance is separately defined as absolute mean difference greater than configured tolerance. The verdict uses each metric's `higherIsBetter`, significance and practical significance; otherwise the result may be PASS or INCONCLUSIVE. A p-value alone does not determine the overall verdict.
- Power/sample-size estimation is an approximation based on paired t-test or McNemar inputs; it is not itself evidence that observed data are adequately powered.

### Frontend defects

1. `comparison.tsx` renders per-metric regression/improvement from the sign of `diff` alone (lines 154–155 and 200–201), while backend policy carries `higherIsBetter`. For a lower-is-better metric such as latency, a positive difference is adverse but the UI labels it improvement. Conversely, a negative latency difference is an improvement but the UI labels it regression. The overall verdict may remain correct while its metric-level explanation contradicts it.
2. The comparison timeline plots baseline, candidate and difference on one Y axis across multiple metrics; heterogeneous metric units are not represented. The data are derived from actual API report values, but this chart can imply invalid cross-metric magnitude comparisons.
3. Trend detail route parameter `trendId` is passed as `metricName` to `useTrends`; the backend exposes a metric-name filter, not a trend-ID detail endpoint. A UUID route therefore returns no points and currently renders `Infinity/-Infinity` for empty aggregates.
4. The captured empty trend page proves a real empty-state rendering defect: `Math.min(...[])` and `Math.max(...[])` yield positive/negative infinity; `|| "N/A"` does not catch them because they are finite truthy values.
5. Detail pages may treat missing comparison/run/model/gate/alert data as `null` and render blank. Statistical evidence and verdict explainers are therefore unavailable for missing or failed reads.

## Data evidence

The route sweep used an empty project and nonexistent IDs only. It did not fabricate comparison values. There is no R7 screenshot of a populated statistical chart or evidence panel because no actual comparison was executed in the browser.

**Statistical gate:** PARTIAL source audit; populated-result visualization and algorithm-to-rendered-value verification remain incomplete. The UI sign-direction issue is a high-severity correctness defect and must be fixed in its authorized remediation phase.
