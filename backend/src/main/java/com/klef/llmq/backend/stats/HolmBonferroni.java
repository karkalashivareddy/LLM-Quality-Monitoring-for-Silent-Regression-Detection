package com.klef.llmq.backend.stats;

import java.util.Arrays;
import java.util.Comparator;

public final class HolmBonferroni {

    private HolmBonferroni() {}

    public static double[] adjust(double[] pValues) {
        if (pValues == null || pValues.length == 0) {
            return new double[0];
        }
        int m = pValues.length;
        IndexedValue[] indexed = new IndexedValue[m];
        for (int i = 0; i < m; i++) {
            indexed[i] = new IndexedValue(pValues[i], i);
        }
        Arrays.sort(indexed, Comparator.comparingDouble(iv -> iv.value));
        double[] adjusted = new double[m];
        for (int i = 0; i < m; i++) {
            double factor = m - i;
            adjusted[indexed[i].index] = Math.min(1.0, indexed[i].value * factor);
        }
        for (int i = 1; i < m; i++) {
            if (adjusted[i] < adjusted[i - 1]) {
                adjusted[i] = adjusted[i - 1];
            }
        }
        return adjusted;
    }

    public static boolean[] reject(double[] pValues, double alpha) {
        double[] adjusted = adjust(pValues);
        boolean[] rejected = new boolean[pValues.length];
        for (int i = 0; i < pValues.length; i++) {
            rejected[i] = adjusted[i] < alpha;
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