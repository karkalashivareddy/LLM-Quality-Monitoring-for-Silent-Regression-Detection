package com.klef.llmq.backend.metrics;

public final class TokenCostMetric implements Metric {
    private final double costPer1kTokens;

    public TokenCostMetric(double costPer1kTokens) {
        this.costPer1kTokens = costPer1kTokens;
    }

    @Override
    public String getName() { return "token_cost_usd"; }

    @Override
    public boolean isHigherBetter() { return false; }

    @Override
    public double compute(MetricInput input) {
        int totalTokens = input.promptTokens() + input.completionTokens();
        return (totalTokens / 1000.0) * costPer1kTokens;
    }
}