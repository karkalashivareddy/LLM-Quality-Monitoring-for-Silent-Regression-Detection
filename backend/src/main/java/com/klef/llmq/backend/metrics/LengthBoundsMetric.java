package com.klef.llmq.backend.metrics;

public final class LengthBoundsMetric implements Metric {
    private final int minLength;
    private final int maxLength;

    public LengthBoundsMetric(int minLength, int maxLength) {
        if (minLength < 0 || maxLength < minLength) {
            throw new IllegalArgumentException("Invalid length bounds");
        }
        this.minLength = minLength;
        this.maxLength = maxLength;
    }

    @Override
    public String getName() { return "length_bounds"; }

    @Override
    public boolean isHigherBetter() { return false; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null) {
            return 1.0; // Violation
        }
        int len = input.actualOutput().length();
        if (len < minLength || len > maxLength) {
            return 1.0; // Violation
        }
        return 0.0; // OK
    }
}