package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.Version;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("eval_runs")
public class EvalRun {
    @Id
    private String id;

    @Indexed
    private String projectId;

    @Indexed
    private String datasetVersionId;

    @Indexed
    private String promptVersionId;

    @Indexed
    private String modelConfigId;

    private String status;
    private int totalItems;
    private int completedItems;
    private int failedItems;
    private Instant startedAt;
    private Instant completedAt;
    private Instant createdAt;
    @Version
    private Long version;

    protected EvalRun() {}

    public EvalRun(String id, String projectId, String datasetVersionId, String promptVersionId,
                   String modelConfigId, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.datasetVersionId = datasetVersionId;
        this.promptVersionId = promptVersionId;
        this.modelConfigId = modelConfigId;
        this.status = "PENDING";
        this.totalItems = 0;
        this.completedItems = 0;
        this.failedItems = 0;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getDatasetVersionId() { return datasetVersionId; }
    public String getPromptVersionId() { return promptVersionId; }
    public String getModelConfigId() { return modelConfigId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getTotalItems() { return totalItems; }
    public void setTotalItems(int totalItems) { this.totalItems = totalItems; }
    public int getCompletedItems() { return completedItems; }
    public void setCompletedItems(int completedItems) { this.completedItems = completedItems; }
    public int getFailedItems() { return failedItems; }
    public void setFailedItems(int failedItems) { this.failedItems = failedItems; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Long getVersion() { return version; }
}
