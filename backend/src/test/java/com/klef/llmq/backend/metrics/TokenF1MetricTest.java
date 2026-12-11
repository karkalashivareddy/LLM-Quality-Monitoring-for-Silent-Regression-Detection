package com.klef.llmq.backend.metrics;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Map;
import org.junit.jupiter.api.Test;

class TokenF1MetricTest {
    private final TokenF1Metric metric = new TokenF1Metric();

    @Test
    void exposesDirectionAndName() {
        assertEquals("token_f1", metric.getName());
        assertTrue(metric.isHigherBetter());
    }

    @Test
    void returnsOneForEqualTokenMultisetsAndBothEmpty() {
        assertEquals(1.0, metric.compute(input("red red blue", "blue red red")), 1e-12);
        assertEquals(1.0, metric.compute(input("  ", "\t")), 1e-12);
    }

    @Test
    void scoresMultisetOverlapWithHarmonicMeanOfPrecisionAndRecall() {
        // Actual has two of the expected three tokens: precision=1 and recall=2/3.
        assertEquals(0.8, metric.compute(input("a a", "a a b")), 1e-12);
        // Repeated extra actual token lowers precision while preserving recall.
        assertEquals(0.8, metric.compute(input("a b b", "a b")), 1e-12);
    }

    @Test
    void returnsZeroWhenEitherSideIsAbsentOrThereIsNoOverlap() {
        assertEquals(0.0, metric.compute(input(null, "expected")), 0.0);
        assertEquals(0.0, metric.compute(input("actual", null)), 0.0);
        assertEquals(0.0, metric.compute(input("", "expected")), 0.0);
        assertEquals(0.0, metric.compute(input("actual", "")), 0.0);
        assertEquals(0.0, metric.compute(input("cat", "dog")), 0.0);
    }

    @Test
    void tokenMatchingIsCaseSensitiveAndWhitespaceDelimited() {
        assertEquals(0.0, metric.compute(input("Hello", "hello")), 0.0);
        assertEquals(1.0, metric.compute(input("  one\n two  ", "one two")), 1e-12);
    }

    private static Metric.MetricInput input(String actual, String expected) {
        return new Metric.MetricInput(null, expected, actual, null, 0, 0, 0, Map.of());
    }
}
