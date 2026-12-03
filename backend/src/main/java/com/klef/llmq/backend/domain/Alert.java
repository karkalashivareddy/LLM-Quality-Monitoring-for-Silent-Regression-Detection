package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("alerts")
public class Alert {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String gatePolicyId;
    private String comparisonReportId;
    private String type;
    private String severity;
    private String message;
    private boolean acknowledged;
    private Instant acknowledgedAt;
    private String acknowledgedBy;
    private Instant createdAt;

    protected Alert() {}

    public Alert(String id, String projectId, String gatePolicyId, String comparisonReportId,
                 String type, String severity, String message, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.gatePolicyId = gatePolicyId;
        this.comparisonReportId = comparisonReportId;
        this.type = type;
        this.severity = severity;
        this.message = message;
        this.acknowledged = false;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getGatePolicyId() { return gatePolicyId; }
    public String getComparisonReportId() { return comparisonReportId; }
    public String getType() { return type; }
    public String getSeverity() { return severity; }
    public String getMessage() { return message; }
    public boolean isAcknowledged() { return acknowledged; }
    public void setAcknowledged(boolean acknowledged, String acknowledgedBy) {
        this.acknowledged = acknowledged;
        this.acknowledgedAt = acknowledged ? Instant.now() : null;
        this.acknowledgedBy = acknowledged ? acknowledgedBy : null;
    }
    public Instant getAcknowledgedAt() { return acknowledgedAt; }
    public String getAcknowledgedBy() { return acknowledgedBy; }
    public Instant getCreatedAt() { return createdAt; }
}