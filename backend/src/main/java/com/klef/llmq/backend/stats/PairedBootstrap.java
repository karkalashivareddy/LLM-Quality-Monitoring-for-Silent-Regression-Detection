package com.klef.llmq.backend.stats;

import java.util.Arrays;
import java.util.Random;

public final class PairedBootstrap {

    private PairedBootstrap() {}

    public static double[] bootstrapCi(double[] baseline, double[] candidate, int resamples, long seed) {
        if (baseline.length != candidate.length) {
            throw new IllegalArgumentException("Arrays must have same length");
        }
        if (baseline.length == 0) {
            throw new IllegalArgumentException("Arrays must not be empty");
        }
        if (resamples <= 0) {
            throw new IllegalArgumentException("Resamples must be positive");
        }
        int n = baseline.length;
        double[] diffs = new double[n];
        for (int i = 0; i < n; i++) {
            diffs[i] = candidate[i] - baseline[i];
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
        double lower = bootMeans[(int) Math.ceil(0.025 * resamples) - 1];
        double upper = bootMeans[(int) Math.floor(0.975 * resamples) - 1];
        return new double[]{lower, upper};
    }

    public static double[] percentileCi(double[] samples, double alpha) {
        if (samples.length == 0) {
            throw new IllegalArgumentException("Samples must not be empty");
        }
        double[] sorted = samples.clone();
        Arrays.sort(sorted);
        double lower = sorted[(int) Math.ceil((alpha / 2.0) * samples.length) - 1];
        double upper = sorted[(int) Math.floor((1.0 - alpha / 2.0) * samples.length) - 1];
        return new double[]{lower, upper};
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