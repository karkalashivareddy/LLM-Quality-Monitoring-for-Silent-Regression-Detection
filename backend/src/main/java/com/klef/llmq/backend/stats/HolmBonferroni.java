package com.klef.llmq.backend.stats;

import java.util.Arrays;
import java.util.Comparator;

public final class HolmBonferroni {

    private HolmBonferroni() {}

    public static double[] adjust(double[] pValues) {
        if (pValues == null) {
            throw new IllegalArgumentException("p-values are required");
        }
        if (pValues.length == 0) {
            return new double[0];
        }
        int m = pValues.length;
        IndexedValue[] indexed = new IndexedValue[m];
        for (int i = 0; i < m; i++) {
            if (!Double.isFinite(pValues[i]) || pValues[i] < 0.0 || pValues[i] > 1.0) {
                throw new IllegalArgumentException("p-values must be finite and within [0, 1]");
            }
            indexed[i] = new IndexedValue(pValues[i], i);
        }
        Arrays.sort(indexed, Comparator.comparingDouble(iv -> iv.value));
        double[] adjusted = new double[m];
        double cumulativeMaximum = 0.0;
        for (int i = 0; i < m; i++) {
            cumulativeMaximum = Math.max(cumulativeMaximum, (m - i) * indexed[i].value);
            adjusted[indexed[i].index] = Math.min(1.0, cumulativeMaximum);
        }
        return adjusted;
    }

    public static boolean[] reject(double[] pValues, double alpha) {
        if (!Double.isFinite(alpha) || alpha <= 0.0 || alpha >= 1.0) {
            throw new IllegalArgumentException("alpha must be finite and within (0, 1)");
        }
        double[] adjusted = adjust(pValues);
        boolean[] rejected = new boolean[pValues.length];
        for (int i = 0; i < pValues.length; i++) {
            rejected[i] = adjusted[i] <= alpha;
        }
        return rejected;
    }

    public static record Result(double[] original, double[] adjusted, boolean[] rejected) {
        public Result(double[] original, double alpha) {
            this(original.clone(), adjust(original), reject(original, alpha));
        }
    }

    public static Result holmResult(double[] pValues, double alpha) {
        return new Result(pValues, alpha);
    }

    private static class IndexedValue {
        final double value;
        final int index;

        IndexedValue(double value, int index) {
            this.value = value;
            this.index = index;
        }
    }
}
