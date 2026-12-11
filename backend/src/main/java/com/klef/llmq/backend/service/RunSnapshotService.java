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
import java.security.MessageDigest;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RunSnapshotService {
    private final RunSnapshotRepository snapshots;
    private final EvalRunRepository runs;
    private final PromptVersionRepository promptVersions;
    private final DatasetVersionRepository datasetVersions;
    private final ModelConfigRepository modelConfigs;
    private final MetricRegistry metricRegistry;

    public RunSnapshotService(RunSnapshotRepository snapshots,
                              EvalRunRepository runs,
                              PromptVersionRepository promptVersions,
                              DatasetVersionRepository datasetVersions,
                              ModelConfigRepository modelConfigs,
                              MetricRegistry metricRegistry) {
        this.snapshots = snapshots;
        this.runs = runs;
        this.promptVersions = promptVersions;
        this.datasetVersions = datasetVersions;
        this.modelConfigs = modelConfigs;
        this.metricRegistry = metricRegistry;
    }

    @Transactional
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
        String snapshotHash = computeHash(snapshotContent);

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
                snapshotHash,
                now
        );

        return snapshots.save(snapshot);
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

        String computedHash = computeHash(snapshotContent);
        return computedHash.equals(snapshot.getSnapshotHash());
    }

    private String buildSnapshotContent(String runId, String projectId, String datasetVersionId,
                                        String promptVersionId, String modelConfigId,
                                        String promptTemplate, String datasetHash,
                                        RunSnapshot.ModelConfigSnapshot modelConfigSnapshot,
                                        List<RunSnapshot.MetricDefinitionSnapshot> metricDefinitions,
                                        Map<String, String> softwareVersions) {
        StringBuilder sb = new StringBuilder();
        sb.append("runId:").append(runId).append('\n');
        sb.append("projectId:").append(projectId).append('\n');
        sb.append("datasetVersionId:").append(datasetVersionId).append('\n');
        sb.append("promptVersionId:").append(promptVersionId).append('\n');
        sb.append("modelConfigId:").append(modelConfigId).append('\n');
        sb.append("promptTemplate:").append(promptTemplate == null ? "" : promptTemplate).append('\n');
        sb.append("datasetHash:").append(datasetHash == null ? "" : datasetHash).append('\n');
        sb.append("modelConfig:").append(modelConfigSnapshot.getProvider()).append('|')
                .append(modelConfigSnapshot.getModel()).append('|')
                .append(modelConfigSnapshot.getParameters() == null ? "" : modelConfigSnapshot.getParameters().toString()).append('\n');
        for (RunSnapshot.MetricDefinitionSnapshot m : metricDefinitions) {
            sb.append("metric:").append(m.getName()).append('|')
                    .append(m.getConfig() == null ? "" : m.getConfig().toString()).append('\n');
        }
        for (Map.Entry<String, String> entry : softwareVersions.entrySet()) {
            sb.append("software:").append(entry.getKey()).append('=').append(entry.getValue()).append('\n');
        }
        return sb.toString();
    }

    private String computeHash(String input) {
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
