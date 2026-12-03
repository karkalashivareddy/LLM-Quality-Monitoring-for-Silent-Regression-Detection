package com.klef.llmq.backend.metrics;

import java.util.regex.Pattern;
import java.util.regex.PatternSyntaxException;

public final class RegexMetric implements Metric {
    private final Pattern pattern;

    public RegexMetric(String regex) {
        try {
            this.pattern = Pattern.compile(regex);
        } catch (PatternSyntaxException e) {
            throw new IllegalArgumentException("Invalid regex: " + regex, e);
        }
    }

    @Override
    public String getName() { return "regex:" + pattern.pattern(); }

    @Override
    public boolean isHigherBetter() { return true; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null) {
            return 0.0;
        }
        return pattern.matcher(input.actualOutput()).find() ? 1.0 : 0.0;
    }
}