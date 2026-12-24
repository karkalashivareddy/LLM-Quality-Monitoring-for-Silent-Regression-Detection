package com.klef.llmq.backend.stats;

import java.util.Arrays;
import java.util.Random;

public final class PairedBootstrap {

    private static final int MAX_RESAMPLES = 1_000_000;

    private PairedBootstrap() {}

    public static double[] bootstrapCi(double[] baseline, double[] candidate, int resamples, long seed) {
        return bootstrapCi(baseline, candidate, resamples, seed, 0.05);
    }

    public static double[] bootstrapCi(double[] baseline, double[] candidate, int resamples, long seed, double alpha) {
        if (baseline == null || candidate == null) {
            throw new IllegalArgumentException("Paired arrays are required");
        }
        if (baseline.length != candidate.length) {
            throw new IllegalArgumentException("Arrays must have same length");
        }
        if (baseline.length == 0) {
            throw new IllegalArgumentException("Arrays must not be empty");
        }
        if (resamples <= 0 || resamples > MAX_RESAMPLES) {
            throw new IllegalArgumentException("Resamples must be within [1, " + MAX_RESAMPLES + "]");
        }
        if (!Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("alpha must be finite and within (0, 1)");
        }
        int n = baseline.length;
        double[] diffs = new double[n];
        for (int i = 0; i < n; i++) {
            diffs[i] = candidate[i] - baseline[i];
            if (!Double.isFinite(baseline[i]) || !Double.isFinite(candidate[i]) || !Double.isFinite(diffs[i])) {
                throw new IllegalArgumentException("Paired values and their differences must be finite");
            }
        }
        double[] bootMeans = new double[resamples];
        Random rng = new Random(seed);
        for (int r = 0; r < resamples; r++) {
            double sum = 0.0;
            for (int i = 0; i < n; i++) {
                sum += diffs[rng.nextInt(n)];
            }
            bootMeans[r] = sum / n;
        }
        Arrays.sort(bootMeans);
        double lower = bootMeans[percentileIndex(alpha / 2.0, resamples)];
        double upper = bootMeans[percentileIndex(1.0 - alpha / 2.0, resamples)];
        return new double[]{lower, upper};
    }

    /**
     * Discrete order-statistic percentile interval. Tail indices use
     * ceil(p * n) - 1 and are clamped for tiny resample arrays.
     */
    public static double[] percentileCi(double[] samples, double alpha) {
        if (samples == null || samples.length == 0) {
            throw new IllegalArgumentException("Samples must not be empty");
        }
        if (!Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("alpha must be finite and within (0, 1)");
        }
        double[] sorted = samples.clone();
        for (double sample : sorted) {
            if (!Double.isFinite(sample)) {
                throw new IllegalArgumentException("Samples must be finite");
            }
        }
        Arrays.sort(sorted);
        double lower = sorted[percentileIndex(alpha / 2.0, samples.length)];
        double upper = sorted[percentileIndex(1.0 - alpha / 2.0, samples.length)];
        return new double[]{lower, upper};
    }

    private static int percentileIndex(double percentile, int sampleCount) {
        int index = (int) Math.ceil(percentile * sampleCount) - 1;
        return Math.max(0, Math.min(sampleCount - 1, index));
    }

    public static record Result(double meanDiff, double ciLower, double ciUpper, int resamples, long seed) {}

    public static Result bootstrapResult(double[] baseline, double[] candidate, int resamples, long seed) {
        double[] ci = bootstrapCi(baseline, candidate, resamples, seed);
        double meanDiff = 0.0;
        for (int i = 0; i < baseline.length; i++) {
            meanDiff += candidate[i] - baseline[i];
        }
        meanDiff /= baseline.length;
        return new Result(meanDiff, ci[0], ci[1], resamples, seed);
    }
}
