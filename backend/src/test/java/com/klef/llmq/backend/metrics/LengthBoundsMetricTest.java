package com.klef.llmq.backend.metrics;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import org.junit.jupiter.api.Test;

class LengthBoundsMetricTest {
    @Test
    void reportsZeroWithinInclusiveBoundsAndOneOutside() {
        LengthBoundsMetric metric = new LengthBoundsMetric(2, 5);
        assertEquals("length_bounds", metric.getName());
        assertFalse(metric.isHigherBetter());
        assertEquals(0.0, metric.compute(input("ab")));
        assertEquals(0.0, metric.compute(input("abcde")));
        assertEquals(1.0, metric.compute(input("a")));
        assertEquals(1.0, metric.compute(input("abcdef")));
        assertEquals(1.0, metric.compute(input(null)));
    }

    @Test
    void acceptsEmptyOutputOnlyWhenLowerBoundAllowsIt() {
        assertEquals(0.0, new LengthBoundsMetric(0, 0).compute(input("")));
        assertEquals(1.0, new LengthBoundsMetric(1, 3).compute(input("")));
    }

    @Test
    void rejectsInvalidBounds() {
        assertThrows(IllegalArgumentException.class, () -> new LengthBoundsMetric(-1, 3));
        assertThrows(IllegalArgumentException.class, () -> new LengthBoundsMetric(4, 3));
    }

    private static Metric.MetricInput input(String output) {
        return new Metric.MetricInput(null, null, output, null, 0, 0, 0, Map.of());
    }
}
