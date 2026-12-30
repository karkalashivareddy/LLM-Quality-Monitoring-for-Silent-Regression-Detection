package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.repository.ComparisonReportRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

class ComparisonServiceStatisticalContractTest {
    private static final Instant NOW = Instant.parse("2026-12-24T00:00:00Z");

    private EvalRunRepository runs;
    private RunItemRepository runItems;
    private ScoreRepository scores;
    private ComparisonReportRepository reports;
    private AlertService alerts;
    private Map<String, Score> scoreRows;
    private ComparisonService service;

    @BeforeEach
    void setUp() {
        runs = mock(EvalRunRepository.class);
        runItems = mock(RunItemRepository.class);
        scores = mock(ScoreRepository.class);
        GatePolicyRepository policies = mock(GatePolicyRepository.class);
        reports = mock(ComparisonReportRepository.class);
        alerts = mock(AlertService.class);
        MetricRegistry registry = new MetricRegistry();
        registry.registerDefaults();
        service = new ComparisonService(runs, runItems, scores, policies, reports, registry, alerts);
        scoreRows = new HashMap<>();
        when(scores.findByRunItemIdIn(anyList())).thenAnswer(invocation -> {
            List<String> itemIds = invocation.getArgument(0);
            return scoreRows.values().stream().filter(score -> itemIds.contains(score.getRunItemId())).toList();
        });
        when(reports.save(any(ComparisonReport.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void joinsItemsByStableDatasetIdentityAndRejectsUnderpoweredEvidence() {
        mockCompletedRun("baseline", "project", "dataset-v1");
        mockCompletedRun("candidate", "project", "dataset-v1");
        RunItem baselineB = completedItem("base-b", "baseline", "item-b");
        RunItem baselineA = completedItem("base-a", "baseline", "item-a");
        RunItem candidateA = completedItem("cand-a", "candidate", "item-a");
        RunItem candidateB = completedItem("cand-b", "candidate", "item-b");
        when(runItems.findByRunId("baseline")).thenReturn(List.of(baselineB, baselineA));
        when(runItems.findByRunId("candidate")).thenReturn(List.of(candidateA, candidateB));
        addScore("base-a", "exact_match", 1);
        addScore("base-b", "exact_match", 1);
        addScore("cand-a", "exact_match", 0);
        addScore("cand-b", "exact_match", 1);
        addScore("base-a", "latency_ms", 100);
        addScore("base-b", "latency_ms", 110);
        addScore("cand-a", "latency_ms", 120);
        addScore("cand-b", "latency_ms", 130);

        ComparisonReport report = service.compare("project", "baseline", "candidate", "dataset-v1", null);

        assertEquals("INCONCLUSIVE", report.getVerdict());
        ComparisonReport.MetricComparison binary = report.getMetrics().stream()
                .filter(metric -> metric.getName().equals("exact_match")).findFirst().orElseThrow();
        assertEquals(1.0, binary.getBaselineValue());
        assertEquals(0.5, binary.getCandidateValue());
        assertEquals(2, binary.getSampleCount());
        assertEquals(0.05, binary.getTolerance());
        assertTrue(binary.getHigherIsBetter());
        assertEquals("Exact two-sided McNemar", binary.getTestMethod());
        assertEquals("Bonferroni-adjusted Tango paired score interval", binary.getIntervalMethod());
        assertEquals("Holm-Bonferroni", binary.getCorrectionMethod());
        assertEquals("INCONCLUSIVE", binary.getDecision());
        assertTrue(binary.getDetails().contains("n=2"));
        assertTrue(binary.getDetails().contains("Tango score CI"));
        verify(alerts).generateFromComparison(report);
    }

    @Test
    void rejectsMismatchedDatasetVersionsBeforeReadingScores() {
        mockCompletedRun("baseline", "project", "dataset-v1");
        mockCompletedRun("candidate", "project", "dataset-v2");
        assertThrows(IllegalArgumentException.class,
                () -> service.compare("project", "baseline", "candidate", "dataset-v1", null));
        verifyNoInteractions(scores, reports, alerts);
    }

    @Test
    void rejectsMissingOrDuplicatePairedItemIdentities() {
        mockCompletedRun("baseline", "project", "dataset-v1");
        mockCompletedRun("candidate", "project", "dataset-v1");
        when(runItems.findByRunId("baseline")).thenReturn(List.of(completedItem("base-a", "baseline", "item-a")));
        when(runItems.findByRunId("candidate")).thenReturn(List.of(completedItem("cand-b", "candidate", "item-b")));
        assertThrows(IllegalArgumentException.class,
                () -> service.compare("project", "baseline", "candidate", "dataset-v1", null));

        when(runItems.findByRunId("baseline")).thenReturn(List.of(
                completedItem("base-a", "baseline", "item-a"), completedItem("base-a2", "baseline", "item-a")));
        when(runItems.findByRunId("candidate")).thenReturn(List.of(
                completedItem("cand-a", "candidate", "item-a"), completedItem("cand-a2", "candidate", "item-b")));
        assertThrows(IllegalArgumentException.class,
                () -> service.compare("project", "baseline", "candidate", "dataset-v1", null));
        verifyNoInteractions(scores, reports, alerts);
    }

    @Test
    void failedPairsAndMissingMetricScoresAreNotSilentlyDropped() {
        mockCompletedRun("baseline", "project", "dataset-v1");
        mockCompletedRun("candidate", "project", "dataset-v1");
        RunItem base = completedItem("base-a", "baseline", "item-a");
        RunItem candidate = completedItem("cand-a", "candidate", "item-a");
        candidate.setStatus("FAILED");
        when(runItems.findByRunId("baseline")).thenReturn(List.of(base));
        when(runItems.findByRunId("candidate")).thenReturn(List.of(candidate));
        assertThrows(IllegalArgumentException.class,
                () -> service.compare("project", "baseline", "candidate", "dataset-v1", null));

        candidate.setStatus("COMPLETED");
        assertThrows(IllegalArgumentException.class,
                () -> service.compare("project", "baseline", "candidate", "dataset-v1", null));
    }

    private void mockCompletedRun(String id, String projectId, String datasetVersionId) {
        EvalRun run = mock(EvalRun.class);
        when(run.getProjectId()).thenReturn(projectId);
        when(run.getDatasetVersionId()).thenReturn(datasetVersionId);
        when(run.getStatus()).thenReturn("COMPLETED");
        when(runs.findById(id)).thenReturn(Optional.of(run));
    }

    private RunItem completedItem(String id, String runId, String datasetItemId) {
        RunItem item = new RunItem(id, runId, datasetItemId, "input", NOW);
        item.setStatus("COMPLETED");
        return item;
    }

    private void addScore(String runItemId, String metricName, double value) {
        scoreRows.put(runItemId + ":" + metricName,
                new Score(runItemId + ":" + metricName, runItemId, metricName, value, Map.of(), NOW));
    }
}
