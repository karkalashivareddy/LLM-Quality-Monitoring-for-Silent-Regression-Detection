package com.klef.llmq.backend.metrics;

public final class LatencyMetric implements Metric {
    @Override
    public String getName() { return "latency_ms"; }

    @Override
    public boolean isHigherBetter() { return false; }

    @Override
    public double compute(MetricInput input) {
        return input.latencyMs();
    }
}