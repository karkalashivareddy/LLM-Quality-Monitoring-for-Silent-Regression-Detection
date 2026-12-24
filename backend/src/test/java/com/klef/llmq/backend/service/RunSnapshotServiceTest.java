package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.DatasetVersion;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.domain.RunSnapshot;
import com.klef.llmq.backend.metrics.ExactMatchMetric;
import com.klef.llmq.backend.metrics.LatencyMetric;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.repository.DatasetVersionRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.ModelConfigRepository;
import com.klef.llmq.backend.repository.PromptVersionRepository;
import com.klef.llmq.backend.repository.RunSnapshotRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class RunSnapshotServiceTest {

    private RunSnapshotRepository snapshotRepository;
    private EvalRunRepository runRepository;
    private PromptVersionRepository promptRepository;
    private DatasetVersionRepository datasetVersionRepository;
    private ModelConfigRepository modelConfigRepository;
    private MetricRegistry metricRegistry;
    private RunSnapshotService service;

    @BeforeEach
    void setUp() {
        snapshotRepository = mock(RunSnapshotRepository.class);
        runRepository = mock(EvalRunRepository.class);
        promptRepository = mock(PromptVersionRepository.class);
        datasetVersionRepository = mock(DatasetVersionRepository.class);
        modelConfigRepository = mock(ModelConfigRepository.class);
        metricRegistry = new MetricRegistry();
        metricRegistry.register(new ExactMatchMetric());
        metricRegistry.register(new LatencyMetric());

        service = new RunSnapshotService(snapshotRepository, runRepository, promptRepository,
                datasetVersionRepository, modelConfigRepository, metricRegistry,
                new SnapshotIntegrityService(java.util.Base64.getEncoder().encodeToString(new byte[32])));
    }

    @Test
    void createSnapshotCapturesFullConfig() {
        String projectId = "proj-1";
        String runId = "run-1";
        String promptVersionId = "prompt-1";
        String datasetVersionId = "ds-1";
        String modelConfigId = "model-1";

        EvalRun run = new EvalRun(runId, projectId, datasetVersionId, promptVersionId, modelConfigId, Instant.now());
        when(runRepository.findById(runId)).thenReturn(java.util.Optional.of(run));

        PromptVersion promptVersion = new PromptVersion(promptVersionId, projectId, "Test Prompt",
                "Prompt template with {{input}}", "Description", 1, Instant.now());
        when(promptRepository.findById(promptVersionId)).thenReturn(java.util.Optional.of(promptVersion));

        DatasetVersion datasetVersion = new DatasetVersion(datasetVersionId, "ds-id", 1, "Desc",
                10, "dataset-hash-123", Instant.now());
        when(datasetVersionRepository.findById(datasetVersionId)).thenReturn(java.util.Optional.of(datasetVersion));

        ModelConfig modelConfig = new ModelConfig(modelConfigId, projectId, "Test Model",
                "openai", "gpt-4", Map.of("temperature", 0.7, "maxTokens", 1000), "", Instant.now());
        when(modelConfigRepository.findById(modelConfigId)).thenReturn(java.util.Optional.of(modelConfig));

        when(snapshotRepository.insert(any(RunSnapshot.class))).thenAnswer(inv -> inv.getArgument(0));

        RunSnapshot snapshot = service.createSnapshot(runId, projectId);

        assertThat(snapshot.getRunId()).isEqualTo(runId);
        assertThat(snapshot.getProjectId()).isEqualTo(projectId);
        assertThat(snapshot.getDatasetVersionId()).isEqualTo(datasetVersionId);
        assertThat(snapshot.getPromptVersionId()).isEqualTo(promptVersionId);
        assertThat(snapshot.getModelConfigId()).isEqualTo(modelConfigId);
        assertThat(snapshot.getPromptTemplate()).isEqualTo("Prompt template with {{input}}");
        assertThat(snapshot.getDatasetHash()).isEqualTo("dataset-hash-123");
        assertThat(snapshot.getSchemaVersion()).isEqualTo(2);
        assertThat(snapshot.getModelConfigSnapshot().getProvider()).isEqualTo("openai");
        assertThat(snapshot.getModelConfigSnapshot().getModel()).isEqualTo("gpt-4");
        assertThat(snapshot.getModelConfigSnapshot().getParameters()).containsEntry("temperature", 0.7);
        assertThat(snapshot.getModelConfigSnapshot().getParameters()).containsEntry("maxTokens", 1000);
        assertThat(snapshot.getMetricDefinitions()).hasSize(2);
        assertThat(snapshot.getMetricDefinitions()).extracting(RunSnapshot.MetricDefinitionSnapshot::getName)
                .containsExactlyInAnyOrder("exact_match", "latency_ms");
        assertThat(snapshot.getSoftwareVersions()).containsKeys("java", "spring-boot");
        assertThat(snapshot.getSnapshotHash()).isNotBlank();
        assertThat(snapshot.getCreatedAt()).isNotNull();
    }

    @Test
    void canonicalHashIgnoresParameterMapInsertionOrder() {
        String projectId = "proj-1";
        String runId = "run-canonical";
        EvalRun run = new EvalRun(runId, projectId, "ds-canonical", "prompt-canonical", "model-canonical", Instant.EPOCH);
        when(runRepository.findById(runId)).thenReturn(java.util.Optional.of(run));
        when(promptRepository.findById("prompt-canonical")).thenReturn(java.util.Optional.of(new PromptVersion(
                "prompt-canonical", projectId, "Prompt", "{{input}}", "", 1, Instant.EPOCH)));
        when(datasetVersionRepository.findById("ds-canonical")).thenReturn(java.util.Optional.of(new DatasetVersion(
                "ds-canonical", "dataset", 1, "", 1, "same-dataset-hash", Instant.EPOCH)));
        LinkedHashMap<String, Object> firstOrder = new LinkedHashMap<>();
        firstOrder.put("zeta", 2);
        firstOrder.put("alpha", 1);
        ModelConfig model = new ModelConfig("model-canonical", projectId, "Model", "openai", "model",
                firstOrder, "", Instant.EPOCH);
        when(modelConfigRepository.findById("model-canonical")).thenReturn(java.util.Optional.of(model));
        when(snapshotRepository.insert(any(RunSnapshot.class))).thenAnswer(inv -> inv.getArgument(0));

        String firstHash = service.createSnapshot(runId, projectId).getSnapshotHash();
        LinkedHashMap<String, Object> secondOrder = new LinkedHashMap<>();
        secondOrder.put("alpha", 1);
        secondOrder.put("zeta", 2);
        model.setParameters(secondOrder);

        String secondHash = service.createSnapshot(runId, projectId).getSnapshotHash();
        assertThat(secondHash).isEqualTo(firstHash);
    }

    @Test
    void verifyIntegrityReturnsTrueForValidSnapshot() {
        String projectId = "proj-1";
        String runId = "run-1";
        String promptVersionId = "prompt-1";
        String datasetVersionId = "ds-1";
        String modelConfigId = "model-1";

        EvalRun run = new EvalRun(runId, projectId, datasetVersionId, promptVersionId, modelConfigId, Instant.now());
        when(runRepository.findById(runId)).thenReturn(java.util.Optional.of(run));

        PromptVersion promptVersion = new PromptVersion(promptVersionId, projectId, "Test Prompt",
                "Prompt template with {{input}}", "Description", 1, Instant.now());
        when(promptRepository.findById(promptVersionId)).thenReturn(java.util.Optional.of(promptVersion));

        DatasetVersion datasetVersion = new DatasetVersion(datasetVersionId, "ds-id", 1, "Desc",
                10, "dataset-hash-123", Instant.now());
        when(datasetVersionRepository.findById(datasetVersionId)).thenReturn(java.util.Optional.of(datasetVersion));

        ModelConfig modelConfig = new ModelConfig(modelConfigId, projectId, "Test Model",
                "openai", "gpt-4", Map.of("temperature", 0.7), "", Instant.now());
        when(modelConfigRepository.findById(modelConfigId)).thenReturn(java.util.Optional.of(modelConfig));

        when(snapshotRepository.insert(any(RunSnapshot.class))).thenAnswer(inv -> inv.getArgument(0));

        RunSnapshot snapshot = service.createSnapshot(runId, projectId);

        when(snapshotRepository.findByRunIdAndProjectId(runId, projectId)).thenReturn(snapshot);

        boolean valid = service.verifyIntegrity(runId, projectId);

        assertThat(valid).isTrue();
    }

    @Test
    void verifyIntegrityReturnsFalseWhenTampered() {
        String projectId = "proj-1";
        String runId = "run-1";
        String promptVersionId = "prompt-1";
        String datasetVersionId = "ds-1";
        String modelConfigId = "model-1";

        EvalRun run = new EvalRun(runId, projectId, datasetVersionId, promptVersionId, modelConfigId, Instant.now());
        when(runRepository.findById(runId)).thenReturn(java.util.Optional.of(run));

        PromptVersion promptVersion = new PromptVersion(promptVersionId, projectId, "Test Prompt",
                "Prompt template with {{input}}", "Description", 1, Instant.now());
        when(promptRepository.findById(promptVersionId)).thenReturn(java.util.Optional.of(promptVersion));

        DatasetVersion datasetVersion = new DatasetVersion(datasetVersionId, "ds-id", 1, "Desc",
                10, "dataset-hash-123", Instant.now());
        when(datasetVersionRepository.findById(datasetVersionId)).thenReturn(java.util.Optional.of(datasetVersion));

        ModelConfig modelConfig = new ModelConfig(modelConfigId, projectId, "Test Model",
                "openai", "gpt-4", Map.of("temperature", 0.7), "", Instant.now());
        when(modelConfigRepository.findById(modelConfigId)).thenReturn(java.util.Optional.of(modelConfig));

        when(snapshotRepository.insert(any(RunSnapshot.class))).thenAnswer(inv -> inv.getArgument(0));

        RunSnapshot snapshot = service.createSnapshot(runId, projectId);

        RunSnapshot tamperedSnapshot = new RunSnapshot(
                snapshot.getId(),
                snapshot.getRunId(),
                snapshot.getProjectId(),
                snapshot.getDatasetVersionId(),
                snapshot.getPromptVersionId(),
                snapshot.getModelConfigId(),
                "TAMPERED TEMPLATE",
                snapshot.getDatasetHash(),
                snapshot.getModelConfigSnapshot(),
                snapshot.getMetricDefinitions(),
                snapshot.getSoftwareVersions(),
                snapshot.getSnapshotHash(),
                snapshot.getCreatedAt()
        );

        when(snapshotRepository.findByRunIdAndProjectId(runId, projectId)).thenReturn(tamperedSnapshot);

        boolean valid = service.verifyIntegrity(runId, projectId);

        assertThat(valid).isFalse();
    }

    @Test
    void createSnapshotThrowsWhenRunNotFound() {
        when(runRepository.findById("missing")).thenReturn(java.util.Optional.empty());

        assertThatThrownBy(() -> service.createSnapshot("missing", "proj-1"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Eval run not found");
    }

    @Test
    void createSnapshotThrowsWhenProjectMismatch() {
        String projectId = "proj-1";
        String runId = "run-1";

        EvalRun run = new EvalRun(runId, "other-project", "ds-1", "prompt-1", "model-1", Instant.now());
        when(runRepository.findById(runId)).thenReturn(java.util.Optional.of(run));

        assertThatThrownBy(() -> service.createSnapshot(runId, projectId))
                .isInstanceOf(SecurityException.class)
                .hasMessageContaining("Access denied");
    }

    @Test
    void getByRunIdThrowsWhenNotFound() {
        when(snapshotRepository.findByRunIdAndProjectId("run-1", "proj-1")).thenReturn(null);

        assertThatThrownBy(() -> service.getByRunId("run-1", "proj-1"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Run snapshot not found");
    }
}
