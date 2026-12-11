package com.klef.llmq.backend.detect;

import com.klef.llmq.backend.stats.HolmBonferroni;
import com.klef.llmq.backend.stats.McNemarTest;
import com.klef.llmq.backend.stats.PairedBootstrap;
import com.klef.llmq.backend.stats.PowerAnalysis;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** Pure paired comparison logic. Matrix rows are paired cases; columns follow policy order within each metric kind. */
public final class RegressionDetector {
    private static final int BOOTSTRAP_RESAMPLES = 10_000;
    private static final int PERMUTATIONS = 20_000;
    private static final long SEED = 12_345L;

    private RegressionDetector() {}

    public enum Verdict { PASS, REGRESSION, IMPROVEMENT, INCONCLUSIVE }

    public record MetricResult(String name, boolean isBinary, double baselineValue, double candidateValue,
            double diff, double pValue, double ciLower, double ciUpper, double adjustedPValue,
            boolean significant, boolean practicallySignificant, String details) {}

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
        int binaryIndex = 0;
        int continuousIndex = 0;
        int maximumSamplesNeeded = 0;
        boolean hasInconclusive = false;

        for (MetricConfig metric : policy.metrics()) {
            int column = metric.isBinary() ? binaryIndex++ : continuousIndex++;
            double[][] baseline = metric.isBinary() ? baselineBinary : baselineContinuous;
            double[][] candidate = metric.isBinary() ? candidateBinary : candidateContinuous;
            if (baseline.length == 0) {
                rawResults.add(emptyResult(metric, "No paired observations"));
                pValues.add(1.0);
                sampleEstimates.add(2);
                hasInconclusive = true;
                maximumSamplesNeeded = Math.max(maximumSamplesNeeded, 2);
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
            double[] ci = PairedBootstrap.bootstrapCi(base, cand, BOOTSTRAP_RESAMPLES, SEED + column);
            boolean practical = Math.abs(diff) > metric.tolerance();
            String details = metric.isBinary()
                    ? String.format("n=%d, paired discordance b=%d c=%d", base.length, discordantBaseWins, discordantCandidateWins)
                    : String.format("n=%d, paired mean difference=%.6f", base.length, diff);
            rawResults.add(new MetricResult(metric.name(), metric.isBinary(), baselineMean, candidateMean,
                    diff, pValue, ci[0], ci[1], 1.0, false, practical, details));
            pValues.add(pValue);
            sampleEstimates.add(estimateAdditionalSamples(metric, rawResults.get(rawResults.size() - 1),
                    baseline, candidate, column, policy));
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
            MetricResult corrected = new MetricResult(result.name(), result.isBinary(), result.baselineValue(),
                    result.candidateValue(), result.diff(), result.pValue(), result.ciLower(), result.ciUpper(),
                    adjusted, significant, result.practicallySignificant(), details);
            results.add(corrected);

            boolean adverseDirection = metric.higherIsBetter() ? result.diff() < 0 : result.diff() > 0;
            if (significant && result.practicallySignificant()) {
                if (adverseDirection) regression = true;
                else improvement = true;
            } else if (!(result.ciLower() >= -metric.tolerance() && result.ciUpper() <= metric.tolerance())) {
                int needed = sampleEstimates.get(i);
                maximumSamplesNeeded = Math.max(maximumSamplesNeeded, needed);
                hasInconclusive = true;
            }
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
                || !(policy.alpha() > 0 && policy.alpha() < 1)
                || !(policy.targetPower() > 0 && policy.targetPower() < 1)) {
            throw new IllegalArgumentException("A valid policy, alpha, target power, and at least one metric are required");
        }
        for (MetricConfig metric : policy.metrics()) {
            if (metric == null || metric.name() == null || metric.name().isBlank()
                    || !Double.isFinite(metric.tolerance()) || metric.tolerance() < 0) {
                throw new IllegalArgumentException("Metric names and non-negative finite tolerances are required");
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
        return new MetricResult(metric.name(), metric.isBinary(), 0, 0, 0, 1, -1, 1, 1, false, false, reason);
    }

    private static double mean(double[] values) {
        double sum = 0;
        for (double value : values) sum += value;
        return sum / values.length;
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
            double[][] baseline, double[][] candidate, int column, GatePolicy policy) {
        if (baseline.length < 2) return 2 - baseline.length;
        double[] diffs = new double[baseline.length];
        for (int i = 0; i < baseline.length; i++) diffs[i] = candidate[i][column] - baseline[i][column];
        double variance = 0;
        for (double value : diffs) variance += (value - mean(diffs)) * (value - mean(diffs));
        double standardDeviation = Math.sqrt(variance / Math.max(1, diffs.length - 1));
        if (standardDeviation == 0 || metric.tolerance() == 0) return Integer.MAX_VALUE;
        double effectSize = metric.tolerance() / standardDeviation;
        int required;
        try {
            required = metric.isBinary()
                    ? PowerAnalysis.mcNemarRequiredN(Math.max(0.001, Math.min(0.999,
                            (Math.abs(result.diff()) + metric.tolerance()) / 2)),
                            1 + Math.max(0.01, metric.tolerance()), policy.alpha(), policy.targetPower())
                    : PowerAnalysis.pairedTTestRequiredN(effectSize, policy.alpha(), policy.targetPower());
        } catch (IllegalArgumentException e) {
            return Integer.MAX_VALUE;
        }
        return Math.max(0, required - baseline.length);
    }
}
