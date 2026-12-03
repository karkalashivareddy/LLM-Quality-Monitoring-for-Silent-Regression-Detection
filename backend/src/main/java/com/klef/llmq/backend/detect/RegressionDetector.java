package com.klef.llmq.backend.detect;

import com.klef.llmq.backend.stats.HolmBonferroni;
import com.klef.llmq.backend.stats.McNemarTest;
import com.klef.llmq.backend.stats.PairedBootstrap;
import com.klef.llmq.backend.stats.PowerAnalysis;
import com.klef.llmq.backend.stats.WilsonInterval;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public final class RegressionDetector {

    public enum Verdict {
        PASS, REGRESSION, IMPROVEMENT, INCONCLUSIVE
    }

    public static record MetricResult(
            String name,
            boolean isBinary,
            double baselineValue,
            double candidateValue,
            double diff,
            double pValue,
            double ciLower,
            double ciUpper,
            double adjustedPValue,
            boolean significant,
            boolean practicallySignificant,
            String details
    ) {}

    public static record DetectionResult(
            Verdict verdict,
            List<MetricResult> metrics,
            String summary,
            int samplesNeeded
    ) {}

    public static record MetricConfig(
            String name,
            boolean isBinary,
            double tolerance,
            boolean higherIsBetter
    ) {}

    public static record GatePolicy(
            double alpha,
            double targetPower,
            List<MetricConfig> metrics
    ) {}

    public static DetectionResult detect(
            double[][] baselineBinary,
            double[][] candidateBinary,
            double[][] baselineContinuous,
            double[][] candidateContinuous,
            GatePolicy policy) {

        List<MetricResult> results = new ArrayList<>();
        List<Double> pValues = new ArrayList<>();
        List<Boolean> isBinaryList = new ArrayList<>();

        for (int i = 0; i < policy.metrics.size(); i++) {
            MetricConfig mc = policy.metrics.get(i);
            if (mc.isBinary) {
                if (i >= baselineBinary[0].length) continue;
                int[] base = new int[baselineBinary.length];
                int[] cand = new int[candidateBinary.length];
                for (int j = 0; j < baselineBinary.length; j++) {
                    base[j] = (int) baselineBinary[j][i];
                    cand[j] = (int) candidateBinary[j][i];
                }
                int b = 0, c = 0;
                for (int j = 0; j < base.length; j++) {
                    if (base[j] == 1 && cand[j] == 0) b++;
                    else if (base[j] == 0 && cand[j] == 1) c++;
                }
                McNemarTest.Result mcnemar = new McNemarTest.Result(b, c);
                double p = mcnemar.exactPValue();
                WilsonInterval.Result wilsonBase = WilsonInterval.wilsonResult(base[0] + c, base.length);
                WilsonInterval.Result wilsonCand = WilsonInterval.wilsonResult(cand[0] + b, cand.length);
                double diff = wilsonCand.centre() - wilsonBase.centre();
                results.add(new MetricResult(mc.name, true, wilsonBase.centre(), wilsonCand.centre(), diff,
                        p, wilsonBase.lower(), wilsonCand.upper(), 0, false, Math.abs(diff) > mc.tolerance,
                        String.format("b=%d, c=%d", b, c)));
                pValues.add(p);
                isBinaryList.add(true);
            } else {
                if (i - countBinary(policy.metrics) >= baselineContinuous[0].length) continue;
                int idx = i - countBinary(policy.metrics);
                double[] baseVals = new double[baselineContinuous.length];
                double[] candVals = new double[candidateContinuous.length];
                for (int j = 0; j < baselineContinuous.length; j++) {
                    baseVals[j] = baselineContinuous[j][idx];
                    candVals[j] = candidateContinuous[j][idx];
                }
                PairedBootstrap.Result boot = PairedBootstrap.bootstrapResult(baseVals, candVals, 10000, 12345);
                // Calculate two-sided p-value from bootstrap distribution
                double meanDiff = boot.meanDiff();
                double[] diffs = new double[baseVals.length];
                for (int j = 0; j < baseVals.length; j++) {
                    diffs[j] = candVals[j] - baseVals[j];
                }
                // Permutation test for p-value
                int n = diffs.length;
                int count = 0;
                Random rng = new Random(12345);
                for (int perm = 0; perm < 10000; perm++) {
                    double sum = 0;
                    for (int j = 0; j < n; j++) {
                        if (rng.nextBoolean()) {
                            sum += diffs[j];
                        } else {
                            sum -= diffs[j];
                        }
                    }
                    if (Math.abs(sum / n) >= Math.abs(meanDiff)) {
                        count++;
                    }
                }
                double p = (double) count / 10000;
                if (p == 0) p = 0.0001; // Avoid zero p-value
                
                results.add(new MetricResult(mc.name, false, mean(baseVals), mean(candVals), meanDiff,
                        p, boot.ciLower(), boot.ciUpper(), 0, p < 0.05,
                        Math.abs(meanDiff) > mc.tolerance, ""));
                pValues.add(p);
                isBinaryList.add(false);
            }
        }

        double[] pArray = pValues.stream().mapToDouble(d -> d).toArray();
        HolmBonferroni.Result holm = HolmBonferroni.holmResult(pArray, policy.alpha);

        for (int i = 0; i < results.size(); i++) {
            MetricResult mr = results.get(i);
            boolean sig = holm.rejected()[i];
            boolean practical = mr.practicallySignificant();
            String details = mr.details() + String.format(", p=%.4f, adj=%.4f", mr.pValue(), holm.adjusted()[i]);
            results.set(i, new MetricResult(mr.name(), mr.isBinary(), mr.baselineValue(), mr.candidateValue(),
                    mr.diff(), mr.pValue(), mr.ciLower(), mr.ciUpper(), holm.adjusted()[i], sig, practical, details));
        }

        boolean anyFail = false;
        boolean anyWarn = false;
        boolean anyInconclusive = false;
        int maxSamplesNeeded = 0;

        for (MetricResult mr : results) {
            if (mr.significant && mr.practicallySignificant) {
                if ((mr.isBinary && mr.diff < 0 && !policy.metrics.get(results.indexOf(mr)).higherIsBetter) ||
                    (!mr.isBinary && mr.diff < 0 && !policy.metrics.get(results.indexOf(mr)).higherIsBetter) ||
                    (mr.isBinary && mr.diff > 0 && policy.metrics.get(results.indexOf(mr)).higherIsBetter) ||
                    (!mr.isBinary && mr.diff > 0 && policy.metrics.get(results.indexOf(mr)).higherIsBetter)) {
                    anyFail = true;
                } else {
                    anyWarn = true;
                }
            } else if (!mr.significant) {
                PowerAnalysis.McNemarResult power = PowerAnalysis.mcNemarAnalysis(
                        100, 0.3, 1.5, policy.alpha, policy.targetPower);
                if (power.power() < policy.targetPower) {
                    anyInconclusive = true;
                    maxSamplesNeeded = Math.max(maxSamplesNeeded, power.requiredN());
                }
            }
        }

        Verdict verdict;
        String summary;
        if (anyFail) {
            verdict = Verdict.REGRESSION;
            summary = "Regression detected on one or more metrics";
        } else if (anyWarn) {
            verdict = Verdict.IMPROVEMENT;
            summary = "Improvement detected on one or more metrics";
        } else if (anyInconclusive) {
            verdict = Verdict.INCONCLUSIVE;
            summary = String.format("Inconclusive: %d more samples needed for target power", maxSamplesNeeded);
        } else {
            verdict = Verdict.PASS;
            summary = "All metrics within tolerance";
        }

        return new DetectionResult(verdict, results, summary, maxSamplesNeeded);
    }

    private static int countBinary(List<MetricConfig> metrics) {
        int count = 0;
        for (MetricConfig mc : metrics) {
            if (mc.isBinary) count++;
        }
        return count;
    }

    private static double mean(double[] arr) {
        double sum = 0;
        for (double v : arr) sum += v;
        return sum / arr.length;
    }
}