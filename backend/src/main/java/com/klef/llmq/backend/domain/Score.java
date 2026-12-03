package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("scores")
public class Score {
    @Id
    private String id;

    @Indexed
    private String runItemId;

    private String metricName;
    private double value;
    private Map<String, Object> details;
    private Instant createdAt;

    protected Score() {}

    public Score(String id, String runItemId, String metricName, double value,
                 Map<String, Object> details, Instant now) {
        this.id = id;
        this.runItemId = runItemId;
        this.metricName = metricName;
        this.value = value;
        this.details = details;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getRunItemId() { return runItemId; }
    public String getMetricName() { return metricName; }
    public double getValue() { return value; }
    public Map<String, Object> getDetails() { return details; }
    public Instant getCreatedAt() { return createdAt; }
}