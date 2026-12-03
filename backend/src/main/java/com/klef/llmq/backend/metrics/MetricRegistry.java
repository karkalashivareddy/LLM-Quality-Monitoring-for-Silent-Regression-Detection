package com.klef.llmq.backend.metrics;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public final class MetricRegistry {
    private final Map<String, Metric> metrics = new ConcurrentHashMap<>();

    public void register(Metric metric) {
        metrics.put(metric.getName(), metric);
    }

    public Metric get(String name) {
        return metrics.get(name);
    }

    public List<Metric> getAll() {
        return new ArrayList<>(metrics.values());
    }

    public void registerDefaults() {
        register(new ExactMatchMetric());
        register(new LatencyMetric());
    }
}