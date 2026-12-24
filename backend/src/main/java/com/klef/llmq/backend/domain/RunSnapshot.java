package com.klef.llmq.backend.domain;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.UUID;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("run_snapshots")
public class RunSnapshot {
    @Id
    private String id;

    @Indexed
    private String runId;

    @Indexed
    private String projectId;

    private String datasetVersionId;
    private String promptVersionId;
    private String modelConfigId;

    private String promptTemplate;
    private String datasetHash;
    private ModelConfigSnapshot modelConfigSnapshot;
    private List<MetricDefinitionSnapshot> metricDefinitions;
    private Map<String, String> softwareVersions;

    private String snapshotHash;
    private int schemaVersion;
    private Instant createdAt;

    protected RunSnapshot() {}

    public RunSnapshot(String id, String runId, String projectId, String datasetVersionId,
                       String promptVersionId, String modelConfigId, String promptTemplate,
                       String datasetHash, ModelConfigSnapshot modelConfigSnapshot,
                       List<MetricDefinitionSnapshot> metricDefinitions,
                       Map<String, String> softwareVersions, String snapshotHash, Instant createdAt) {
        this(id, runId, projectId, datasetVersionId, promptVersionId, modelConfigId, promptTemplate,
                datasetHash, modelConfigSnapshot, metricDefinitions, softwareVersions, snapshotHash, 0, createdAt);
    }

    public RunSnapshot(String id, String runId, String projectId, String datasetVersionId,
                       String promptVersionId, String modelConfigId, String promptTemplate,
                       String datasetHash, ModelConfigSnapshot modelConfigSnapshot,
                       List<MetricDefinitionSnapshot> metricDefinitions,
                       Map<String, String> softwareVersions, String snapshotHash, int schemaVersion, Instant createdAt) {
        this.id = id;
        this.runId = runId;
        this.projectId = projectId;
        this.datasetVersionId = datasetVersionId;
        this.promptVersionId = promptVersionId;
        this.modelConfigId = modelConfigId;
        this.promptTemplate = promptTemplate;
        this.datasetHash = datasetHash;
        this.modelConfigSnapshot = modelConfigSnapshot;
        this.metricDefinitions = metricDefinitions == null ? List.of() : List.copyOf(metricDefinitions);
        this.softwareVersions = softwareVersions == null ? Map.of() : Map.copyOf(softwareVersions);
        this.snapshotHash = snapshotHash;
        this.schemaVersion = schemaVersion;
        this.createdAt = createdAt;
    }

    public static String newId() { return UUID.randomUUID().toString(); }
    public String getId() { return id; }
    public String getRunId() { return runId; }
    public String getProjectId() { return projectId; }
    public String getDatasetVersionId() { return datasetVersionId; }
    public String getPromptVersionId() { return promptVersionId; }
    public String getModelConfigId() { return modelConfigId; }
    public String getPromptTemplate() { return promptTemplate; }
    public String getDatasetHash() { return datasetHash; }
    public ModelConfigSnapshot getModelConfigSnapshot() { return modelConfigSnapshot; }
    public List<MetricDefinitionSnapshot> getMetricDefinitions() { return metricDefinitions; }
    public Map<String, String> getSoftwareVersions() { return softwareVersions; }
    public String getSnapshotHash() { return snapshotHash; }
    public int getSchemaVersion() { return schemaVersion; }
    public Instant getCreatedAt() { return createdAt; }

    public static class ModelConfigSnapshot {
        private String provider;
        private String model;
        private Map<String, Object> parameters;

        public ModelConfigSnapshot() {}

        public ModelConfigSnapshot(String provider, String model, Map<String, Object> parameters) {
            this.provider = provider;
            this.model = model;
            this.parameters = parameters == null ? Map.of() : Collections.unmodifiableMap(new LinkedHashMap<>(parameters));
        }

        public String getProvider() { return provider; }
        public String getModel() { return model; }
        public Map<String, Object> getParameters() { return parameters; }
    }

    public static class MetricDefinitionSnapshot {
        private String name;
        private Map<String, Object> config;

        public MetricDefinitionSnapshot() {}

        public MetricDefinitionSnapshot(String name, Map<String, Object> config) {
            this.name = name;
            this.config = config == null ? Map.of() : Collections.unmodifiableMap(new LinkedHashMap<>(config));
        }

        public String getName() { return name; }
        public Map<String, Object> getConfig() { return config; }
    }
}
