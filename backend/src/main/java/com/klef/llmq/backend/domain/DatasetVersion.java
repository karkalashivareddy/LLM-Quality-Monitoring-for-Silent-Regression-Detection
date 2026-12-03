package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("dataset_versions")
public class DatasetVersion {
    @Id
    private String id;

    @Indexed
    private String datasetId;

    private int version;
    private String description;
    private int itemCount;
    private String contentHash;
    private boolean locked;
    private Instant createdAt;

    protected DatasetVersion() {}

    public DatasetVersion(String id, String datasetId, int version, String description,
                          int itemCount, String contentHash, Instant now) {
        this.id = id;
        this.datasetId = datasetId;
        this.version = version;
        this.description = description;
        this.itemCount = itemCount;
        this.contentHash = contentHash;
        this.locked = false;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getDatasetId() { return datasetId; }
    public int getVersion() { return version; }
    public String getDescription() { return description; }
    public int getItemCount() { return itemCount; }
    public String getContentHash() { return contentHash; }
    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }
    public Instant getCreatedAt() { return createdAt; }
}