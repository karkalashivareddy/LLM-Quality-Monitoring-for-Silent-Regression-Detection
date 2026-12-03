package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("prompt_versions")
public class PromptVersion {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String name;
    private String template;
    private String description;
    private int version;
    private Instant createdAt;

    protected PromptVersion() {}

    public PromptVersion(String id, String projectId, String name, String template,
                         String description, int version, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.name = name;
        this.template = template;
        this.description = description;
        this.version = version;
        this.createdAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getName() { return name; }
    public String getTemplate() { return template; }
    public String getDescription() { return description; }
    public int getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
}