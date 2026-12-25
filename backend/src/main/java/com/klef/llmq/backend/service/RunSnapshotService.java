package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.domain.RunSnapshot;
import com.klef.llmq.backend.metrics.Metric;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.ModelConfigRepository;
import com.klef.llmq.backend.repository.PromptVersionRepository;
import com.klef.llmq.backend.repository.RunSnapshotRepository;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.SerializationFeature;
import java.time.Instant;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.dao.DuplicateKeyException;

@Service
public class RunSnapshotService {
    private final RunSnapshotRepository snapshots;
    private final EvalRunRepository runs;
    private final PromptVersionRepository promptVersions;
    private final DatasetVersionRepository datasetVersions;
    private final ModelConfigRepository modelConfigs;
    private final MetricRegistry metricRegistry;
    private final SnapshotIntegrityService integrity;
    private final ObjectMapper canonicalMapper = JsonMapper.builder()
            .findAndAddModules().enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS).build();

    public RunSnapshotService(RunSnapshotRepository snapshots,
                              EvalRunRepository runs,
                              PromptVersionRepository promptVersions,
                              DatasetVersionRepository datasetVersions,
                              ModelConfigRepository modelConfigs,
                              MetricRegistry metricRegistry,
                              SnapshotIntegrityService integrity) {
        this.snapshots = snapshots;
        this.runs = runs;
        this.promptVersions = promptVersions;
        this.datasetVersions = datasetVersions;
        this.modelConfigs = modelConfigs;
        this.metricRegistry = metricRegistry;
        this.integrity = integrity;
    }

    public RunSnapshot createSnapshot(String runId, String projectId) {
        EvalRun run = runs.findById(runId)
                .orElseThrow(() -> new IllegalArgumentException("Eval run not found: " + runId));
        if (!run.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to eval run");
        }
        RunSnapshot existing = snapshots.findByRunIdAndProjectId(runId, projectId);
        if (existing != null) {
            if (!verifyIntegrity(runId, projectId)) {
                throw new IllegalStateException("Existing run snapshot failed integrity verification");
            }
            return existing;
        }

        PromptVersion promptVersion = promptVersions.findById(run.getPromptVersionId())
                .orElseThrow(() -> new IllegalArgumentException("Prompt version not found: " + run.getPromptVersionId()));
        if (!promptVersion.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to prompt version");
        }

        DatasetVersion datasetVersion = datasetVersions.findById(run.getDatasetVersionId())
                .orElseThrow(() -> new IllegalArgumentException("Dataset version not found: " + run.getDatasetVersionId()));
        String datasetId = datasetVersion.getDatasetId();

        ModelConfig modelConfig = modelConfigs.findById(run.getModelConfigId())
                .orElseThrow(() -> new IllegalArgumentException("Model config not found: " + run.getModelConfigId()));
        if (!modelConfig.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to model config");
        }

        RunSnapshot.ModelConfigSnapshot modelConfigSnapshot = new RunSnapshot.ModelConfigSnapshot(
                modelConfig.getProvider(),
                modelConfig.getModel(),
                modelConfig.getParameters()
        );

        List<RunSnapshot.MetricDefinitionSnapshot> metricDefinitions = metricRegistry.getAll().stream()
                .map(m -> new RunSnapshot.MetricDefinitionSnapshot(m.getName(), Map.of()))
                .sorted(java.util.Comparator.comparing(RunSnapshot.MetricDefinitionSnapshot::getName))
                .collect(Collectors.toList());

        Map<String, String> softwareVersions = Map.of(
                "java", System.getProperty("java.version"),
                "spring-boot", org.springframework.boot.SpringBootVersion.getVersion()
        );

        Instant now = Instant.now();

        String snapshotContent = buildSnapshotContent(runId, projectId, run.getDatasetVersionId(),
                run.getPromptVersionId(), run.getModelConfigId(),
                promptVersion.getTemplate(), datasetVersion.getContentHash(),
                modelConfigSnapshot, metricDefinitions, softwareVersions);
        String snapshotHash = integrity.sign(snapshotContent);

        RunSnapshot snapshot = new RunSnapshot(
                RunSnapshot.newId(),
                runId,
                projectId,
                run.getDatasetVersionId(),
                run.getPromptVersionId(),
                run.getModelConfigId(),
                promptVersion.getTemplate(),
                datasetVersion.getContentHash(),
                modelConfigSnapshot,
                metricDefinitions,
                softwareVersions,
                snapshotHash, 2,
                now
        );

        try {
            return snapshots.insert(snapshot);
        } catch (DuplicateKeyException duplicateRunSnapshot) {
            RunSnapshot winner = snapshots.findByRunIdAndProjectId(runId, projectId);
            if (winner == null || !verifyIntegrity(runId, projectId)) {
                throw new IllegalStateException("Concurrent run snapshot creation failed integrity verification", duplicateRunSnapshot);
            }
            return winner;
        }
    }

    public RunSnapshot getByRunId(String runId, String projectId) {
        RunSnapshot snapshot = snapshots.findByRunIdAndProjectId(runId, projectId);
        if (snapshot == null) {
            throw new IllegalArgumentException("Run snapshot not found for run: " + runId);
        }
        return snapshot;
    }

    public boolean verifyIntegrity(String runId, String projectId) {
        RunSnapshot snapshot = getByRunId(runId, projectId);

        String snapshotContent = buildSnapshotContent(
                snapshot.getRunId(),
                snapshot.getProjectId(),
                snapshot.getDatasetVersionId(),
                snapshot.getPromptVersionId(),
                snapshot.getModelConfigId(),
                snapshot.getPromptTemplate(),
                snapshot.getDatasetHash(),
                snapshot.getModelConfigSnapshot(),
                snapshot.getMetricDefinitions(),
                snapshot.getSoftwareVersions()
        );

        if (snapshot.getSchemaVersion() >= 2) return integrity.verify(snapshotContent, snapshot.getSnapshotHash());
        return computeLegacyHash(buildLegacySnapshotContent(snapshot)).equals(snapshot.getSnapshotHash());
    }

    private String buildSnapshotContent(String runId, String projectId, String datasetVersionId,
                                        String promptVersionId, String modelConfigId,
                                        String promptTemplate, String datasetHash,
                                        RunSnapshot.ModelConfigSnapshot modelConfigSnapshot,
                                        List<RunSnapshot.MetricDefinitionSnapshot> metricDefinitions,
                                        Map<String, String> softwareVersions) {
        try {
            return canonicalMapper.writeValueAsString(new SnapshotContent(2, runId, projectId, datasetVersionId,
                    promptVersionId, modelConfigId, promptTemplate, datasetHash, modelConfigSnapshot,
                    metricDefinitions, softwareVersions));
        } catch (tools.jackson.core.JacksonException e) {
            throw new IllegalStateException("Could not serialize canonical run snapshot", e);
        }
    }

    private record SnapshotContent(int schemaVersion, String runId, String projectId, String datasetVersionId,
            String promptVersionId, String modelConfigId, String promptTemplate, String datasetHash,
            RunSnapshot.ModelConfigSnapshot modelConfigSnapshot,
            List<RunSnapshot.MetricDefinitionSnapshot> metricDefinitions, Map<String, String> softwareVersions) {}

    private String buildLegacySnapshotContent(RunSnapshot snapshot) {
        StringBuilder sb = new StringBuilder();
        sb.append("runId:").append(snapshot.getRunId()).append('\n');
        sb.append("projectId:").append(snapshot.getProjectId()).append('\n');
        sb.append("datasetVersionId:").append(snapshot.getDatasetVersionId()).append('\n');
        sb.append("promptVersionId:").append(snapshot.getPromptVersionId()).append('\n');
        sb.append("modelConfigId:").append(snapshot.getModelConfigId()).append('\n');
        sb.append("promptTemplate:").append(snapshot.getPromptTemplate() == null ? "" : snapshot.getPromptTemplate()).append('\n');
        sb.append("datasetHash:").append(snapshot.getDatasetHash() == null ? "" : snapshot.getDatasetHash()).append('\n');
        RunSnapshot.ModelConfigSnapshot model = snapshot.getModelConfigSnapshot();
        sb.append("modelConfig:").append(model.getProvider()).append('|').append(model.getModel()).append('|')
                .append(model.getParameters() == null ? "" : model.getParameters().toString()).append('\n');
        for (RunSnapshot.MetricDefinitionSnapshot metric : snapshot.getMetricDefinitions()) {
            sb.append("metric:").append(metric.getName()).append('|')
                    .append(metric.getConfig() == null ? "" : metric.getConfig().toString()).append('\n');
        }
        for (Map.Entry<String, String> entry : snapshot.getSoftwareVersions().entrySet()) {
            sb.append("software:").append(entry.getKey()).append('=').append(entry.getValue()).append('\n');
        }
        return sb.toString();
    }

    private String computeLegacyHash(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute snapshot hash", e);
        }
    }
}
