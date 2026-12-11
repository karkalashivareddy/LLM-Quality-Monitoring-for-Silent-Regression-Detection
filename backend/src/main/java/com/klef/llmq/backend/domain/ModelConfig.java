package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("model_configs")
public class ModelConfig {
    @Id
    private String id;

    @Indexed
    private String projectId;

    private String name;
    private String provider;
    private String model;
    private Map<String, Object> parameters;
    private String encryptedApiKey;
    private Instant createdAt;
    private Instant updatedAt;

    protected ModelConfig() {}

    public ModelConfig(String id, String projectId, String name, String provider,
                       String model, Map<String, Object> parameters, String encryptedApiKey, Instant now) {
        this.id = id;
        this.projectId = projectId;
        this.name = name;
        this.provider = provider;
        this.model = model;
        this.parameters = parameters;
        this.encryptedApiKey = encryptedApiKey;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public String getName() { return name; }
    public String getProvider() { return provider; }
    public String getModel() { return model; }
    public Map<String, Object> getParameters() { return parameters; }
    public String getEncryptedApiKey() { return encryptedApiKey; }
    public void setEncryptedApiKey(String encryptedApiKey) { this.encryptedApiKey = encryptedApiKey; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setName(String name) { this.name = name; }
    public void setProvider(String provider) { this.provider = provider; }
    public void setModel(String model) { this.model = model; }
    public void setParameters(Map<String, Object> parameters) { this.parameters = parameters; }
    public void touch() { this.updatedAt = Instant.now(); }
}