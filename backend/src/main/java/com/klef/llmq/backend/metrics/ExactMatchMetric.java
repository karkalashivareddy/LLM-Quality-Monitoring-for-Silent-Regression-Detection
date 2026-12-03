package com.klef.llmq.backend.metrics;

public final class ExactMatchMetric implements Metric {
    @Override
    public String getName() { return "exact_match"; }

    @Override
    public boolean isHigherBetter() { return true; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null || input.expectedOutput() == null) {
            return 0.0;
        }
        return input.actualOutput().trim().equals(input.expectedOutput().trim()) ? 1.0 : 0.0;
    }
}