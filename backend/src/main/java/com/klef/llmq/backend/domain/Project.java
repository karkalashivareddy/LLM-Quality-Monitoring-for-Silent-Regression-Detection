package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("projects")
public class Project {
    @Id
    private String id;
    private String name;
    @Indexed(unique = true)
    private String slug;
    private String description;
    private boolean captureContent;
    private int retentionDays;
    private Instant createdAt;
    private Instant updatedAt;

    protected Project() {}

    public Project(String id, String name, String slug, String description, Instant now) {
        this.id = id;
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.captureContent = false;
        this.retentionDays = 30;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getName() { return name; }
    public String getSlug() { return slug; }
    public String getDescription() { return description; }
    public boolean isCaptureContent() { return captureContent; }
    public int getRetentionDays() { return retentionDays; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(String name, String description, Instant now) {
        this.name = name;
        this.description = description;
        this.updatedAt = now;
    }
}
