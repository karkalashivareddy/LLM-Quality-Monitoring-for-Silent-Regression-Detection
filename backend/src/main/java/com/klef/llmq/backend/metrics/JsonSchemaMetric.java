package com.klef.llmq.backend.metrics;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.networknt.schema.JsonSchema;
import com.networknt.schema.JsonSchemaFactory;
import com.networknt.schema.SpecVersion;
import com.networknt.schema.ValidationMessage;
import java.util.Set;

public final class JsonSchemaMetric implements Metric {
    private final JsonSchema schema;
    private final ObjectMapper mapper = new ObjectMapper();

    public JsonSchemaMetric(String schemaJson) {
        try {
            JsonSchemaFactory factory = JsonSchemaFactory.getInstance(SpecVersion.VersionFlag.V202012);
            JsonNode schemaNode = mapper.readTree(schemaJson);
            this.schema = factory.getSchema(schemaNode);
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
            JsonNode outputNode = mapper.readTree(input.actualOutput());
            Set<ValidationMessage> errors = schema.validate(outputNode);
            return errors.isEmpty() ? 1.0 : 0.0;
        } catch (Exception e) {
            return 0.0;
        }
    }
}