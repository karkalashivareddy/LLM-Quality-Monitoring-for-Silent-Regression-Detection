package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("trend_points")
public class TrendPoint {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String metricName;
    private double value;
    private String runId;
    private Instant recordedAt;

    protected TrendPoint() {}

    public TrendPoint(String id, String projectId, String metricName, double value,
                      String runId, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.metricName = metricName;
        this.value = value;
        this.runId = runId;
        this.recordedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getMetricName() { return metricName; }
    public double getValue() { return value; }
    public String getRunId() { return runId; }
    public Instant getRecordedAt() { return recordedAt; }
}