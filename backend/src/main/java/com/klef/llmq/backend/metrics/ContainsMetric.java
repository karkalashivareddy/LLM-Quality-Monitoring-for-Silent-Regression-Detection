package com.klef.llmq.backend.metrics;

public final class ContainsMetric implements Metric {
    private final String substring;
    private final boolean caseSensitive;

    public ContainsMetric(String substring, boolean caseSensitive) {
        this.substring = substring;
        this.caseSensitive = caseSensitive;
    }

    @Override
    public String getName() { return "contains:" + substring; }

    @Override
    public boolean isHigherBetter() { return true; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null || substring == null) {
            return 0.0;
        }
        String actual = caseSensitive ? input.actualOutput() : input.actualOutput().toLowerCase();
        String sub = caseSensitive ? substring : substring.toLowerCase();
        return actual.contains(sub) ? 1.0 : 0.0;
    }
}