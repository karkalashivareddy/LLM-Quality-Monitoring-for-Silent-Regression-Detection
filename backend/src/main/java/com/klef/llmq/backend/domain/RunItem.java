package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("run_items")
public class RunItem {
    @Id
    private String id;

    @Indexed
    private String runId;

    @Indexed
    private String datasetItemId;

    private String input;
    private String expectedOutput;
    private String rubric;
    private String output;
    private String status;
    private long latencyMs;
    private int tokenCount;
    private String errorMessage;
    private Instant createdAt;
    private Instant completedAt;

    protected RunItem() {}

    public RunItem(String id, String runId, String datasetItemId, String input, Instant now) {
        this(id, runId, datasetItemId, input, null, null, now);
    }

    public RunItem(String id, String runId, String datasetItemId, String input,
                   String expectedOutput, String rubric, Instant now) {
        this.id = id;
        this.runId = runId;
        this.datasetItemId = datasetItemId;
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.rubric = rubric;
        this.status = "PENDING";
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getRunId() { return runId; }
    public String getDatasetItemId() { return datasetItemId; }
    public String getInput() { return input; }
    public String getExpectedOutput() { return expectedOutput; }
    public String getRubric() { return rubric; }
    public String getOutput() { return output; }
    public void setOutput(String output) { this.output = output; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public long getLatencyMs() { return latencyMs; }
    public void setLatencyMs(long latencyMs) { this.latencyMs = latencyMs; }
    public int getTokenCount() { return tokenCount; }
    public void setTokenCount(int tokenCount) { this.tokenCount = tokenCount; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
