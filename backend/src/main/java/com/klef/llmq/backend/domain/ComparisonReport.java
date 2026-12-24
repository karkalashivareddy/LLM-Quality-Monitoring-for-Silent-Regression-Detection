package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("comparison_reports")
public class ComparisonReport {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String baselineRunId;
    private String candidateRunId;
    private String datasetVersionId;
    private String gatePolicyId;

    private String verdict;
    private List<MetricComparison> metrics;
    private String summary;
    private int samplesNeeded;

    private Instant createdAt;

    protected ComparisonReport() {}

    public ComparisonReport(String id, String projectId, String baselineRunId, String candidateRunId,
                            String datasetVersionId, String gatePolicyId, String verdict, List<MetricComparison> metrics,
                            String summary, int samplesNeeded, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.baselineRunId = baselineRunId;
        this.candidateRunId = candidateRunId;
        this.datasetVersionId = datasetVersionId;
        this.gatePolicyId = gatePolicyId;
        this.verdict = verdict;
        this.metrics = metrics;
        this.summary = summary;
        this.samplesNeeded = samplesNeeded;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getBaselineRunId() { return baselineRunId; }
    public String getCandidateRunId() { return candidateRunId; }
    public String getDatasetVersionId() { return datasetVersionId; }
    public String getGatePolicyId() { return gatePolicyId; }
    public String getVerdict() { return verdict; }
    public List<MetricComparison> getMetrics() { return metrics; }
    public String getSummary() { return summary; }
    public int getSamplesNeeded() { return samplesNeeded; }
    public Instant getCreatedAt() { return createdAt; }

    public static class MetricComparison {
        private String name;
        private boolean isBinary;
        private double baselineValue;
        private double candidateValue;
        private double diff;
        private double pValue;
        private double ciLower;
        private double ciUpper;
        private double adjustedPValue;
        private boolean significant;
        private boolean practicallySignificant;
        private Integer sampleCount;
        private Double tolerance;
        private Boolean higherIsBetter;
        private String testMethod;
        private String intervalMethod;
        private String correctionMethod;
        private String decision;
        private String details;

        public MetricComparison() {}

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public boolean isBinary() { return isBinary; }
        public void setBinary(boolean binary) { isBinary = binary; }
        public double getBaselineValue() { return baselineValue; }
        public void setBaselineValue(double baselineValue) { this.baselineValue = baselineValue; }
        public double getCandidateValue() { return candidateValue; }
        public void setCandidateValue(double candidateValue) { this.candidateValue = candidateValue; }
        public double getDiff() { return diff; }
        public void setDiff(double diff) { this.diff = diff; }
        public double getPValue() { return pValue; }
        public void setPValue(double pValue) { this.pValue = pValue; }
        public double getCiLower() { return ciLower; }
        public void setCiLower(double ciLower) { this.ciLower = ciLower; }
        public double getCiUpper() { return ciUpper; }
        public void setCiUpper(double ciUpper) { this.ciUpper = ciUpper; }
        public double getAdjustedPValue() { return adjustedPValue; }
        public void setAdjustedPValue(double adjustedPValue) { this.adjustedPValue = adjustedPValue; }
        public boolean isSignificant() { return significant; }
        public void setSignificant(boolean significant) { this.significant = significant; }
        public boolean isPracticallySignificant() { return practicallySignificant; }
        public void setPracticallySignificant(boolean practicallySignificant) { this.practicallySignificant = practicallySignificant; }
        public Integer getSampleCount() { return sampleCount; }
        public void setSampleCount(int sampleCount) { this.sampleCount = sampleCount; }
        public Double getTolerance() { return tolerance; }
        public void setTolerance(double tolerance) { this.tolerance = tolerance; }
        public Boolean getHigherIsBetter() { return higherIsBetter; }
        public void setHigherIsBetter(boolean higherIsBetter) { this.higherIsBetter = higherIsBetter; }
        public String getTestMethod() { return testMethod; }
        public void setTestMethod(String testMethod) { this.testMethod = testMethod; }
        public String getIntervalMethod() { return intervalMethod; }
        public void setIntervalMethod(String intervalMethod) { this.intervalMethod = intervalMethod; }
        public String getCorrectionMethod() { return correctionMethod; }
        public void setCorrectionMethod(String correctionMethod) { this.correctionMethod = correctionMethod; }
        public String getDecision() { return decision; }
        public void setDecision(String decision) { this.decision = decision; }
        public String getDetails() { return details; }
        public void setDetails(String details) { this.details = details; }
    }
}
