package com.klef.llmq.backend.detect;

import com.klef.llmq.backend.stats.HolmBonferroni;
import com.klef.llmq.backend.stats.McNemarTest;
import com.klef.llmq.backend.stats.PairedBootstrap;
import com.klef.llmq.backend.stats.PowerAnalysis;
import com.klef.llmq.backend.stats.TangoInterval;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Pure paired comparison logic. Matrix rows are paired cases; columns follow policy order within each metric kind. */
public final class RegressionDetector {
    private static final int BOOTSTRAP_RESAMPLES = 10_000;
    private static final int PERMUTATIONS = 20_000;
    private static final long SEED = 12_345L;
    private static final int MINIMUM_PAIRS_FOR_PASS = 2;
    private static final int MINIMUM_CONTINUOUS_PAIRS_FOR_PASS = 100;
    private static final int MAX_METRICS = 64;

    private RegressionDetector() {}

    public enum Verdict { PASS, REGRESSION, IMPROVEMENT, INCONCLUSIVE }

    public record MetricResult(String name, boolean isBinary, double baselineValue, double candidateValue,
            double diff, double pValue, double ciLower, double ciUpper, double adjustedPValue,
            boolean significant, boolean practicallySignificant, int sampleCount, double tolerance,
            boolean higherIsBetter, String testMethod, String intervalMethod, String correctionMethod,
            String decision, String details) {}

    public record DetectionResult(Verdict verdict, List<MetricResult> metrics, String summary, int samplesNeeded) {}
    public record MetricConfig(String name, boolean isBinary, double tolerance, boolean higherIsBetter) {}
    public record GatePolicy(double alpha, double targetPower, List<MetricConfig> metrics) {}

    public static DetectionResult detect(double[][] baselineBinary, double[][] candidateBinary,
            double[][] baselineContinuous, double[][] candidateContinuous, GatePolicy policy) {
        validatePolicy(policy);
        int binaryColumns = (int) policy.metrics().stream().filter(MetricConfig::isBinary).count();
        int continuousColumns = policy.metrics().size() - binaryColumns;
        validatePairMatrices(baselineBinary, candidateBinary, binaryColumns, "binary");
        validatePairMatrices(baselineContinuous, candidateContinuous, continuousColumns, "continuous");

        List<MetricResult> rawResults = new ArrayList<>();
        List<Double> pValues = new ArrayList<>();
        List<Integer> sampleEstimates = new ArrayList<>();
        List<Boolean> adequateForPass = new ArrayList<>();
        int binaryIndex = 0;
        int continuousIndex = 0;
        int maximumSamplesNeeded = 0;
        boolean hasInconclusive = false;
        double intervalAlpha = policy.alpha() / policy.metrics().size();

        for (MetricConfig metric : policy.metrics()) {
            int column = metric.isBinary() ? binaryIndex++ : continuousIndex++;
            double[][] baseline = metric.isBinary() ? baselineBinary : baselineContinuous;
            double[][] candidate = metric.isBinary() ? candidateBinary : candidateContinuous;
            if (baseline.length == 0) {
                rawResults.add(emptyResult(metric, "No paired observations"));
                pValues.add(1.0);
                sampleEstimates.add(metric.isBinary() ? MINIMUM_PAIRS_FOR_PASS : MINIMUM_CONTINUOUS_PAIRS_FOR_PASS);
                adequateForPass.add(false);
                hasInconclusive = true;
                maximumSamplesNeeded = Math.max(maximumSamplesNeeded,
                        metric.isBinary() ? MINIMUM_PAIRS_FOR_PASS : MINIMUM_CONTINUOUS_PAIRS_FOR_PASS);
                continue;
            }

            double[] base = column(baseline, column);
            double[] cand = column(candidate, column);
            validateValues(base, cand, metric);
            int discordantBaseWins = 0;
            int discordantCandidateWins = 0;
            double[] differences = new double[base.length];
            for (int i = 0; i < base.length; i++) {
                differences[i] = cand[i] - base[i];
                if (metric.isBinary()) {
                    if (base[i] == 1 && cand[i] == 0) discordantBaseWins++;
                    else if (base[i] == 0 && cand[i] == 1) discordantCandidateWins++;
                }
            }

            double baselineMean = mean(base);
            double candidateMean = mean(cand);
            double diff = candidateMean - baselineMean;
            double pValue = metric.isBinary()
                    ? McNemarTest.exact(discordantBaseWins, discordantCandidateWins)
                    : pairedPermutationP(differences);
            double[] ci = metric.isBinary()
                    ? TangoInterval.confidenceInterval(discordantBaseWins, discordantCandidateWins, base.length, intervalAlpha)
                    : PairedBootstrap.bootstrapCi(base, cand, BOOTSTRAP_RESAMPLES, SEED + column, intervalAlpha);
            boolean practical = Math.abs(diff) > metric.tolerance();
            String details = metric.isBinary()
                    ? String.format("n=%d, paired discordance b=%d c=%d, Bonferroni-adjusted Tango score CI at %.1f%% family confidence",
                            base.length, discordantBaseWins, discordantCandidateWins, (1.0 - policy.alpha()) * 100.0)
                    : String.format("n=%d, paired mean difference=%.6f, seeded percentile bootstrap CI with Bonferroni family alpha %.6f",
                            base.length, diff, intervalAlpha);
            String testMethod = metric.isBinary()
                    ? "Exact two-sided McNemar"
                    : "Seeded paired sign-flip permutation (20,000 draws; plus-one correction)";
            String intervalMethod = metric.isBinary()
                    ? "Bonferroni-adjusted Tango paired score interval"
                    : "Bonferroni-adjusted seeded paired percentile bootstrap";
            rawResults.add(new MetricResult(metric.name(), metric.isBinary(), baselineMean, candidateMean,
                    diff, pValue, ci[0], ci[1], 1.0, false, practical, base.length, metric.tolerance(),
                    metric.higherIsBetter(), testMethod, intervalMethod, "Holm-Bonferroni",
                    Verdict.INCONCLUSIVE.name(), details));
            pValues.add(pValue);
            sampleEstimates.add(estimateAdditionalSamples(metric, rawResults.get(rawResults.size() - 1),
                    differences, policy, intervalAlpha));
            adequateForPass.add(hasAdequatePassEvidence(metric, differences));
        }

        double[] pArray = pValues.stream().mapToDouble(Double::doubleValue).toArray();
        HolmBonferroni.Result correction = HolmBonferroni.holmResult(pArray, policy.alpha());
        List<MetricResult> results = new ArrayList<>();
        boolean regression = false;
        boolean improvement = false;
        for (int i = 0; i < rawResults.size(); i++) {
            MetricResult result = rawResults.get(i);
            MetricConfig metric = policy.metrics().get(i);
            boolean significant = correction.rejected()[i];
            double adjusted = correction.adjusted()[i];
            String details = result.details() + String.format(", adjusted p=%.6f", adjusted);
            boolean adverseDirection = metric.higherIsBetter() ? result.diff() < 0.0 : result.diff() > 0.0;
            boolean adverseBeyondTolerance = metric.higherIsBetter()
                    ? result.ciUpper() < -metric.tolerance()
                    : result.ciLower() > metric.tolerance();
            boolean improvementBeyondTolerance = metric.higherIsBetter()
                    ? result.ciLower() > metric.tolerance()
                    : result.ciUpper() < -metric.tolerance();
            String decision;
            if (significant && result.practicallySignificant() && adverseDirection && adverseBeyondTolerance) {
                regression = true;
                decision = Verdict.REGRESSION.name();
            } else if (significant && result.practicallySignificant() && !adverseDirection && improvementBeyondTolerance) {
                improvement = true;
                decision = Verdict.IMPROVEMENT.name();
            } else if (!(adequateForPass.get(i) && passesNonInferiority(metric, result))) {
                int needed = sampleEstimates.get(i);
                maximumSamplesNeeded = Math.max(maximumSamplesNeeded, needed);
                hasInconclusive = true;
                decision = Verdict.INCONCLUSIVE.name();
            } else {
                decision = Verdict.PASS.name();
            }
            results.add(new MetricResult(result.name(), result.isBinary(), result.baselineValue(),
                    result.candidateValue(), result.diff(), result.pValue(), result.ciLower(), result.ciUpper(),
                    adjusted, significant, result.practicallySignificant(), result.sampleCount(), result.tolerance(),
                    result.higherIsBetter(), result.testMethod(), result.intervalMethod(), result.correctionMethod(),
                    decision, details));
        }

        Verdict verdict;
        String summary;
        if (regression) {
            verdict = Verdict.REGRESSION;
            summary = "A statistically and practically significant regression was detected.";
        } else if (hasInconclusive) {
            verdict = Verdict.INCONCLUSIVE;
            summary = maximumSamplesNeeded == Integer.MAX_VALUE
                    ? "Inconclusive: more paired observations are required; the needed sample count cannot be estimated from this effect."
                    : String.format("Inconclusive: approximately %d additional paired samples are needed.", maximumSamplesNeeded);
        } else if (improvement) {
            verdict = Verdict.IMPROVEMENT;
            summary = "A statistically and practically significant improvement was detected.";
        } else {
            verdict = Verdict.PASS;
            summary = "No meaningful regression was detected within the configured tolerances.";
        }
        return new DetectionResult(verdict, List.copyOf(results), summary,
                maximumSamplesNeeded == Integer.MAX_VALUE ? maximumSamplesNeeded : Math.max(0, maximumSamplesNeeded));
    }

    private static void validatePolicy(GatePolicy policy) {
        if (policy == null || policy.metrics() == null || policy.metrics().isEmpty()
                || policy.metrics().size() > MAX_METRICS
                || !Double.isFinite(policy.alpha()) || !(policy.alpha() > 0 && policy.alpha() < 1)
                || !Double.isFinite(policy.targetPower()) || !(policy.targetPower() > 0 && policy.targetPower() < 1)) {
            throw new IllegalArgumentException("A valid policy, alpha, target power, and at least one metric are required");
        }
        Set<String> metricNames = new HashSet<>();
        for (MetricConfig metric : policy.metrics()) {
            if (metric == null || metric.name() == null || metric.name().isBlank()
                    || !Double.isFinite(metric.tolerance()) || metric.tolerance() < 0
                    || (metric.isBinary() && metric.tolerance() > 1.0)) {
                throw new IllegalArgumentException("Metric names and non-negative finite tolerances are required");
            }
            if (!metricNames.add(metric.name())) {
                throw new IllegalArgumentException("Metric names must be unique within a gate policy");
            }
        }
    }

    private static void validatePairMatrices(double[][] baseline, double[][] candidate, int columns, String label) {
        if (baseline == null || candidate == null || baseline.length != candidate.length) {
            throw new IllegalArgumentException("Baseline and candidate " + label + " data must have equal paired row counts");
        }
        for (int row = 0; row < baseline.length; row++) {
            if (baseline[row] == null || candidate[row] == null
                    || baseline[row].length != columns || candidate[row].length != columns) {
                throw new IllegalArgumentException("Each " + label + " observation must contain exactly " + columns + " metric values");
            }
        }
    }

    private static void validateValues(double[] baseline, double[] candidate, MetricConfig metric) {
        for (int i = 0; i < baseline.length; i++) {
            if (!Double.isFinite(baseline[i]) || !Double.isFinite(candidate[i])) {
                throw new IllegalArgumentException("Missing or non-finite paired value for metric " + metric.name());
            }
            if (!Double.isFinite(candidate[i] - baseline[i])) {
                throw new IllegalArgumentException("Paired difference must be finite for metric " + metric.name());
            }
            if (metric.isBinary() && ((baseline[i] != 0 && baseline[i] != 1) || (candidate[i] != 0 && candidate[i] != 1))) {
                throw new IllegalArgumentException("Binary metric " + metric.name() + " must contain only 0 or 1");
            }
        }
    }

    private static double[] column(double[][] values, int column) {
        double[] result = new double[values.length];
        for (int i = 0; i < values.length; i++) result[i] = values[i][column];
        return result;
    }

    private static MetricResult emptyResult(MetricConfig metric, String reason) {
        return new MetricResult(metric.name(), metric.isBinary(), 0, 0, 0, 1, -1, 1, 1, false, false,
                0, metric.tolerance(), metric.higherIsBetter(), "Not run", "Not available", "Holm-Bonferroni",
                Verdict.INCONCLUSIVE.name(), reason);
    }

    private static double mean(double[] values) {
        double mean = 0.0;
        for (int i = 0; i < values.length; i++) {
            mean += (values[i] - mean) / (i + 1.0);
        }
        return mean;
    }

    private static boolean passesNonInferiority(MetricConfig metric, MetricResult result) {
        return metric.higherIsBetter()
                ? result.ciLower() >= -metric.tolerance()
                : result.ciUpper() <= metric.tolerance();
    }

    private static boolean hasAdequatePassEvidence(MetricConfig metric, double[] differences) {
        if (differences.length < MINIMUM_PAIRS_FOR_PASS) return false;
        if (metric.isBinary()) return true;
        return differences.length >= MINIMUM_CONTINUOUS_PAIRS_FOR_PASS
                && sampleStandardDeviation(differences) > 0.0;
    }

    private static double pairedPermutationP(double[] differences) {
        if (differences.length == 0) return 1;
        double observed = Math.abs(mean(differences));
        Random random = new Random(SEED);
        int atLeastAsExtreme = 0;
        for (int sample = 0; sample < PERMUTATIONS; sample++) {
            double sum = 0;
            for (double difference : differences) sum += random.nextBoolean() ? difference : -difference;
            if (Math.abs(sum / differences.length) >= observed) atLeastAsExtreme++;
        }
        return (atLeastAsExtreme + 1.0) / (PERMUTATIONS + 1.0);
    }

    private static int estimateAdditionalSamples(MetricConfig metric, MetricResult result,
            double[] differences, GatePolicy policy, double intervalAlpha) {
        double normalizedDifference = metric.higherIsBetter() ? result.diff() : -result.diff();
        double remainingMargin = metric.tolerance() + normalizedDifference;
        if (!Double.isFinite(remainingMargin) || remainingMargin <= 0.0) return Integer.MAX_VALUE;

        double requiredTotal;
        if (metric.isBinary()) {
            int observed = differences.length;
            int lost = 0;
            int gained = 0;
            for (double difference : differences) {
                if (difference < 0.0) lost++;
                else if (difference > 0.0) gained++;
            }
            double lostRate = (double) lost / observed;
            double gainedRate = (double) gained / observed;
            if (!binaryPassAtRates(metric, lostRate, gainedRate, observed, intervalAlpha)) {
                int high = Math.max(observed + 1, MINIMUM_PAIRS_FOR_PASS);
                while (!binaryPassAtRates(metric, lostRate, gainedRate, high, intervalAlpha)) {
                    if (high >= Integer.MAX_VALUE / 2) return Integer.MAX_VALUE;
                    high *= 2;
                }
                int low = observed;
                while (low + 1 < high) {
                    int middle = low + (high - low) / 2;
                    if (binaryPassAtRates(metric, lostRate, gainedRate, middle, intervalAlpha)) high = middle;
                    else low = middle;
                }
                return high - observed;
            }
            return 0;
        } else {
            double standardDeviation = sampleStandardDeviation(differences);
            if (standardDeviation == 0.0) return Integer.MAX_VALUE;
            double effectSize = remainingMargin / standardDeviation;
            int required = PowerAnalysis.pairedTTestRequiredN(effectSize, intervalAlpha, policy.targetPower());
            if (required == Integer.MAX_VALUE) return Integer.MAX_VALUE;
            requiredTotal = Math.max(required, MINIMUM_CONTINUOUS_PAIRS_FOR_PASS);
        }
        if (!Double.isFinite(requiredTotal) || requiredTotal >= Integer.MAX_VALUE) return Integer.MAX_VALUE;
        return Math.max(0, (int) Math.ceil(requiredTotal) - differences.length);
    }

    private static boolean binaryPassAtRates(MetricConfig metric, double lostRate, double gainedRate,
            int pairs, double alpha) {
        if (pairs < MINIMUM_PAIRS_FOR_PASS) return false;
        double[] interval = TangoInterval.intervalAtRates(lostRate, gainedRate, pairs, alpha);
        return metric.higherIsBetter() ? interval[0] >= -metric.tolerance()
                : interval[1] <= metric.tolerance();
    }

    private static double sampleStandardDeviation(double[] values) {
        if (values.length < 2) return 0.0;
        double mean = 0.0;
        double sumSquares = 0.0;
        for (int i = 0; i < values.length; i++) {
            double delta = values[i] - mean;
            mean += delta / (i + 1.0);
            sumSquares += delta * (values[i] - mean);
        }
        return Math.sqrt(Math.max(0.0, sumSquares / (values.length - 1.0)));
    }
}
