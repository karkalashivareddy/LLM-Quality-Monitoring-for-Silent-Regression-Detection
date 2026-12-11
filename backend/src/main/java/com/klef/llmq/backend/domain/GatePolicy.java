package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("gate_policies")
public class GatePolicy {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String name;
    private String description;
    private double alpha;
    private double targetPower;
    private List<MetricGateConfig> metrics;
    private boolean enabled;
    private Instant createdAt;
    private Instant updatedAt;

    protected GatePolicy() {}

    public GatePolicy(String id, String projectId, String name, String description,
                      double alpha, double targetPower, List<MetricGateConfig> metrics, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.name = name;
        this.description = description;
        this.alpha = alpha;
        this.targetPower = targetPower;
        this.metrics = metrics;
        this.enabled = true;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; this.updatedAt = Instant.now(); }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; this.updatedAt = Instant.now(); }
    public double getAlpha() { return alpha; }
    public void setAlpha(double alpha) { this.alpha = alpha; this.updatedAt = Instant.now(); }
    public double getTargetPower() { return targetPower; }
    public void setTargetPower(double targetPower) { this.targetPower = targetPower; this.updatedAt = Instant.now(); }
    public List<MetricGateConfig> getMetrics() { return metrics; }
    public void setMetrics(List<MetricGateConfig> metrics) { this.metrics = metrics; this.updatedAt = Instant.now(); }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public static class MetricGateConfig {
        private String name;
        private boolean isBinary;
        private double tolerance;
        private boolean higherIsBetter;

        public MetricGateConfig() {}

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public boolean isBinary() { return isBinary; }
        public void setBinary(boolean binary) { isBinary = binary; }
        public double getTolerance() { return tolerance; }
        public void setTolerance(double tolerance) { this.tolerance = tolerance; }
        public boolean isHigherIsBetter() { return higherIsBetter; }
        public void setHigherIsBetter(boolean higherIsBetter) { this.higherIsBetter = higherIsBetter; }
    }
}