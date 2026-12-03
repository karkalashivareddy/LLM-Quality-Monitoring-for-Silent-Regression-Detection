package com.klef.llmq.backend.metrics;

import java.util.Map;
import java.util.regex.Pattern;

public interface Metric {
    String getName();
    boolean isHigherBetter();
    double compute(MetricInput input);
    
    record MetricInput(
        String prompt,
        String expectedOutput,
        String actualOutput,
        String rubric,
        long latencyMs,
        int promptTokens,
        int completionTokens,
        Map<String, Object> metadata
    ) {}
}