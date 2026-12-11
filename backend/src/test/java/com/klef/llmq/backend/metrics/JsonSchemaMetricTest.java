package com.klef.llmq.backend.metrics;

import static org.junit.jupiter.api.Assertions.*;

import java.util.Map;
import org.junit.jupiter.api.Test;

class JsonSchemaMetricTest {
    private static final String SCHEMA = """
            {"type":"object","properties":{"name":{"type":"string"}},"required":["name"]}
            """;

    @Test
    void validatesAgainstConfiguredJsonSchema() {
        JsonSchemaMetric metric = new JsonSchemaMetric(SCHEMA);
        assertEquals("json_schema_valid", metric.getName());
        assertTrue(metric.isHigherBetter());
        assertEquals(1.0, metric.compute(input("{\"name\":\"Ada\"}")));
        assertEquals(0.0, metric.compute(input("{}")));
    }

    @Test
    void returnsZeroForAbsentBlankOrMalformedOutput() {
        JsonSchemaMetric metric = new JsonSchemaMetric(SCHEMA);
        assertEquals(0.0, metric.compute(input(null)));
        assertEquals(0.0, metric.compute(input("  \n ")));
        assertEquals(0.0, metric.compute(input("not-json")));
    }

    @Test
    void rejectsMalformedSchemaConfiguration() {
        assertThrows(IllegalArgumentException.class, () -> new JsonSchemaMetric("{"));
    }

    private static Metric.MetricInput input(String output) {
        return new Metric.MetricInput("prompt", null, output, null, 0, 0, 0, Map.of());
    }
}
