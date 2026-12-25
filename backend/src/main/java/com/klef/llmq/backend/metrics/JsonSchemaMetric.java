package com.klef.llmq.backend.metrics;

import com.networknt.schema.InputFormat;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;

public final class JsonSchemaMetric implements Metric {
    private final Schema schema;
    public JsonSchemaMetric(String schemaJson) {
        try {
            SchemaRegistry registry = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12);
            this.schema = registry.getSchema(schemaJson, InputFormat.JSON);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid JSON schema", e);
        }
    }

    @Override
    public String getName() { return "json_schema_valid"; }

    @Override
    public boolean isHigherBetter() { return true; }

    @Override
    public double compute(MetricInput input) {
        if (input.actualOutput() == null || input.actualOutput().trim().isEmpty()) {
            return 0.0;
        }
        try {
            return schema.validate(input.actualOutput(), InputFormat.JSON).isEmpty() ? 1.0 : 0.0;
        } catch (Exception e) {
            return 0.0;
        }
    }
}
