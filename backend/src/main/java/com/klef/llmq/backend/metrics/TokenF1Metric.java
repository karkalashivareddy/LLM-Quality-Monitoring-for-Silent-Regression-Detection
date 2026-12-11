package com.klef.llmq.backend.metrics;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.HashSet;

public final class TokenF1Metric implements Metric {
    @Override
    public String getName() { return "token_f1"; }

    @Override
    public boolean isHigherBetter() { return true; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null || input.expectedOutput() == null) {
            return 0.0;
        }

        List<String> actualTokens = tokenize(input.actualOutput());
        List<String> expectedTokens = tokenize(input.expectedOutput());

        if (actualTokens.isEmpty() && expectedTokens.isEmpty()) {
            return 1.0;
        }
        if (actualTokens.isEmpty() || expectedTokens.isEmpty()) {
            return 0.0;
        }

        Map<String, Integer> actualCounts = countTokens(actualTokens);
        Map<String, Integer> expectedCounts = countTokens(expectedTokens);

        int truePositives = 0;
        for (Map.Entry<String, Integer> entry : actualCounts.entrySet()) {
            String token = entry.getKey();
            int actualCount = entry.getValue();
            int expectedCount = expectedCounts.getOrDefault(token, 0);
            truePositives += Math.min(actualCount, expectedCount);
        }

        int actualTotal = actualTokens.size();
        int expectedTotal = expectedTokens.size();

        double precision = (double) truePositives / actualTotal;
        double recall = (double) truePositives / expectedTotal;

        if (precision == 0.0 && recall == 0.0) {
            return 0.0;
        }

        return 2.0 * precision * recall / (precision + recall);
    }

    private List<String> tokenize(String text) {
        List<String> tokens = new ArrayList<>();
        for (String token : text.trim().split("\\s+")) {
            if (!token.isEmpty()) {
                tokens.add(token);
            }
        }
        return tokens;
    }

    private Map<String, Integer> countTokens(List<String> tokens) {
        Map<String, Integer> counts = new HashMap<>();
        for (String token : tokens) {
            counts.merge(token, 1, Integer::sum);
        }
        return counts;
    }
}
