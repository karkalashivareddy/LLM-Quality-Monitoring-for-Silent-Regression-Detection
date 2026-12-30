# Statistical decision rule

Status: implemented local comparison rule; verify the final branch and API integration before release.

## Paired inputs and estimates

- Rows in detector matrices are stable, paired item identities. Comparison services must prove both runs use the same immutable dataset version and join on item ID before building matrices. The pure detector rejects unequal row counts, malformed metric columns, missing/non-finite values and non-binary values in binary columns.
- Raw delta is candidate minus baseline. Metric direction is explicit. Lower-is-better metrics are interpreted with the sign reversed only when deciding regression, improvement and noninferiority; the reported estimate remains in the metric's original unit.
- Binary metrics use the exact two-sided conditional McNemar test. Continuous metrics use a seeded paired sign-flip test with the plus-one Monte Carlo correction.

## Multiplicity and intervals

- Holm adjustment sorts p-values, applies step-down factors, takes the cumulative maximum in sorted order, clips to one and restores original metric order. Adjusted p-values at or below alpha reject.
- Paired continuous intervals bootstrap paired differences with the recorded seed and the documented discrete order-statistic percentile convention.
- Binary candidate-minus-baseline intervals use the Tango (1998) paired-proportion score construction. Bisection inverts its statistic over [-1, 1], using lost and gained pair counts; the method is asymptotic and can undercover in some small samples.
- Intervals use Bonferroni family alpha (`policy alpha / metric count`), while p-values use Holm. This gives an explicit familywise interval target for the configured metric family. The bootstrap's finite-sample coverage assumptions and limitations remain relevant.

## Gate outcomes

- `REGRESSION` requires an adjusted significant test, a point estimate beyond the practical tolerance in the adverse direction, and the simultaneous interval wholly beyond that adverse tolerance.
- `IMPROVEMENT` applies the corresponding significant and practical conditions in the beneficial direction.
- `PASS` requires adequate evidence and a simultaneous interval that establishes noninferiority: lower bound at least negative tolerance for higher-is-better, or upper bound at most positive tolerance for lower-is-better.
- A binary one-pair sample cannot pass. Continuous noninferiority needs at least 100 paired observations with nonzero observed difference variance; its sample estimate includes that floor. This floor does not prevent a regression or improvement finding. A continuous sample with zero observed variance cannot pass from a degenerate bootstrap interval. Any interval that overlaps the adverse tolerance boundary is `INCONCLUSIVE` unless a regression or improvement is established.
- `samplesNeeded` is an estimate, not a guarantee. For binary data it projects the observed lost/gained rates and searches for the smallest total count whose Tango interval meets the noninferiority bound. Continuous planning uses the documented normal approximation to paired-t power. `Integer.MAX_VALUE` means the required sample count could not be estimated from the observed data.

## Power planning limits

- Paired binary power treats `pDiscordant` as total discordance probability and the odds ratio as the candidate-versus-baseline win odds among discordant pairs. For up to 2,000 pairs it enumerates total discordance counts and exact conditional rejection regions. Above that it uses an alternative-variance paired-score normal approximation. It is sample-planning guidance only.
- Paired-t power and sample planning use a normal approximation, not noncentral-t tails. The method is labelled and must not be represented as exact power.
- The tests include independently enumerated finite-sample binary reference cases, a null-size check, reciprocal-effect symmetry and monotonicity checks.
