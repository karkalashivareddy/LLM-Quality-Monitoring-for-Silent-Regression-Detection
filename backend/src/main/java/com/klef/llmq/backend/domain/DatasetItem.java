package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("dataset_items")
public class DatasetItem {
    @Id
    private String id;

    @Indexed
    private String datasetVersionId;

    private String input;
    private String expectedOutput;
    private String rubric;
    private List<String> tags;
    private Instant createdAt;

    protected DatasetItem() {}

    public DatasetItem(String id, String datasetVersionId, String input, String expectedOutput,
                       String rubric, List<String> tags, Instant now) {
        this.id = id;
        this.datasetVersionId = datasetVersionId;
        this.input = input;
        this.expectedOutput = expectedOutput;
        this.rubric = rubric;
        this.tags = tags;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getDatasetVersionId() { return datasetVersionId; }
    public String getInput() { return input; }
    public String getExpectedOutput() { return expectedOutput; }
    public String getRubric() { return rubric; }
    public List<String> getTags() { return tags; }
    public Instant getCreatedAt() { return createdAt; }
}