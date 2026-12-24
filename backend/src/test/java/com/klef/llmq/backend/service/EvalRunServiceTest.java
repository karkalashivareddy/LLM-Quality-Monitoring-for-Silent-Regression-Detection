package com.klef.llmq.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.metrics.Metric;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

class EvalRunServiceTest {
    private EvalRunRepository runs;
    private RunItemRepository items;
    private ScoreRepository scores;
    private MetricRegistry registry;
    private EvalRunService service;
    private MongoTemplate mongo;

    @BeforeEach
    void setUp() {
        runs = mock(EvalRunRepository.class);
        items = mock(RunItemRepository.class);
        scores = mock(ScoreRepository.class);
        registry = new MetricRegistry();
        registry.registerDefaults();
        mongo = mock(MongoTemplate.class);
        service = new EvalRunService(runs, items, scores, registry, mongo);
    }

    @Test
    void delegatesProjectQueriesAndEnforcesProjectScope() {
        Pageable pageable = Pageable.ofSize(10);
        Page<EvalRun> page = new PageImpl<>(List.of(run("run-1", "project-1")));
        when(runs.findByProjectId("project-1", pageable)).thenReturn(page);
        when(runs.findByProjectIdAndStatus("project-1", "FAILED", pageable)).thenReturn(page);
        when(runs.findById("run-1")).thenReturn(Optional.of(run("run-1", "project-1")));

        assertSame(page, service.findByProjectId("project-1", pageable));
        assertSame(page, service.findByProjectIdAndStatus("project-1", "FAILED", pageable));
        assertEquals("run-1", service.getByIdAndProjectId("run-1", "project-1").getId());
        assertThrows(SecurityException.class, () -> service.getByIdAndProjectId("run-1", "other-project"));
        when(runs.findById("missing")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> service.getByIdAndProjectId("missing", "project-1"));
    }

    @Test
    void createsRunAndMaterializesItemsWithExpectedData() {
        when(runs.save(any(EvalRun.class))).thenAnswer(invocation -> invocation.getArgument(0));
        EvalRun created = service.create("project-1", "dataset-v1", "prompt-v2", "model-3");
        assertEquals("project-1", created.getProjectId());
        assertEquals("dataset-v1", created.getDatasetVersionId());
        assertEquals("prompt-v2", created.getPromptVersionId());
        assertEquals("model-3", created.getModelConfigId());
        assertEquals("PENDING", created.getStatus());

        when(runs.findById(created.getId())).thenReturn(Optional.of(created));
        List<RunItem> persistedItems = new java.util.ArrayList<>();
        when(items.insert(any(RunItem.class))).thenAnswer(invocation -> {
            RunItem item = invocation.getArgument(0);
            persistedItems.add(item);
            return item;
        });
        when(items.findByRunId(created.getId())).thenAnswer(invocation -> List.copyOf(persistedItems));
        when(mongo.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class), eq(EvalRun.class)))
                .thenAnswer(invocation -> {
                    created.setStatus("RUNNING");
                    created.setTotalItems(1);
                    return created;
                });
        List<RunItem> saved = service.materializeRunItems(created.getId(), "project-1", List.of(
                new RunItem("input-1", created.getId(), "dataset-item-1", "question", "answer", "exact", Instant.now())));

        assertEquals("RUNNING", created.getStatus());
        assertEquals(1, created.getTotalItems());
        assertEquals(0, created.getCompletedItems());
        assertEquals(1, saved.size());
        assertEquals("answer", saved.get(0).getExpectedOutput());
        assertEquals("exact", saved.get(0).getRubric());
        verify(items).insert(any(RunItem.class));
    }

    @Test
    void materializeIsIdempotentAfterTheRunHasStarted() {
        EvalRun running = run("run-1", "project-1");
        running.setStatus("RUNNING");
        RunItem existing = item("item-1", "run-1");
        when(runs.findById("run-1")).thenReturn(Optional.of(running));
        when(items.findByRunId("run-1")).thenReturn(List.of(existing));

        assertEquals(List.of(existing), service.materializeRunItems("run-1", "project-1", List.of(item("new", "run-1"))));
        verify(runs, never()).save(any());
        verify(items, never()).save(any());
    }

    @Test
    void completionPersistsMetricScoresAndMarksRunComplete() {
        EvalRun run = run("run-1", "project-1");
        run.setStatus("RUNNING");
        run.setTotalItems(1);
        RunItem item = new RunItem("item-1", "run-1", "dataset-item", "prompt", "expected", "rubric", Instant.now());
        when(runs.findById("run-1")).thenReturn(Optional.of(run));
        when(items.findById("item-1")).thenReturn(Optional.of(item));

        service.completeItem("run-1", "project-1", "item-1", "expected", 25, 3, 2);

        assertEquals("COMPLETED", run.getStatus());
        assertEquals(1, run.getCompletedItems());
        assertEquals("COMPLETED", item.getStatus());
        assertEquals("expected", item.getOutput());
        assertEquals(5, item.getTokenCount());
        verify(scores).saveAll(argThat(saved -> ((Iterable<?>) saved).spliterator().getExactSizeIfKnown() == 2));
        verify(items).save(item);
        verify(runs).save(run);
    }

    @Test
    void completionRejectsCrossRunItemsAndMetricFailures() {
        EvalRun run = run("run-1", "project-1");
        run.setStatus("RUNNING");
        RunItem foreign = item("item-foreign", "run-2");
        when(runs.findById("run-1")).thenReturn(Optional.of(run));
        when(items.findById("item-foreign")).thenReturn(Optional.of(foreign));
        assertThrows(SecurityException.class, () -> service.completeItem("run-1", "project-1", "item-foreign", "out", 1, 2));

        RunItem item = item("item-1", "run-1");
        when(items.findById("item-1")).thenReturn(Optional.of(item));
        registry.register(new Metric() {
            @Override public String getName() { return "non-finite"; }
            @Override public boolean isHigherBetter() { return true; }
            @Override public double compute(MetricInput input) { return Double.NaN; }
        });
        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> service.completeItem("run-1", "project-1", "item-1", "out", 1, 2));
        assertTrue(error.getMessage().contains("non-finite"));
        verify(scores, never()).saveAll(any());
    }

    @Test
    void failCancellationAndCompletionRespectTerminalStates() {
        EvalRun run = run("run-1", "project-1");
        run.setStatus("RUNNING");
        run.setTotalItems(1);
        RunItem item = item("item-1", "run-1");
        when(runs.findById("run-1")).thenReturn(Optional.of(run));
        when(items.findById("item-1")).thenReturn(Optional.of(item));

        service.failItem("run-1", "project-1", "item-1", "provider failed");
        assertEquals("FAILED", run.getStatus());
        assertEquals("FAILED", item.getStatus());
        assertEquals("provider failed", item.getErrorMessage());
        service.failRun("run-1", "project-1");
        service.markCancelled("run-1", "project-1");
        assertEquals("FAILED", run.getStatus());

        run.setStatus("COMPLETED");
        run.setCompletedItems(1);
        service.markCancelled("run-1", "project-1");
        service.failRun("run-1", "project-1");
        assertEquals("COMPLETED", run.getStatus());
    }

    @Test
    void listsItemsAndScoresOnlyAfterOwnershipChecks() {
        EvalRun run = run("run-1", "project-1");
        RunItem item = item("item-1", "run-1");
        when(runs.findById("run-1")).thenReturn(Optional.of(run));
        when(items.findByRunId("run-1")).thenReturn(List.of(item));
        when(items.findByRunId(eq("run-1"), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(item)));
        when(items.findById("item-1")).thenReturn(Optional.of(item));
        when(scores.findByRunItemId("item-1")).thenReturn(List.of());

        assertEquals(List.of(item), service.listItems("project-1", "run-1"));
        assertEquals(1, service.findItems("project-1", "run-1", Pageable.ofSize(5)).getTotalElements());
        assertEquals(List.of(), service.listScoresForItem("project-1", "run-1", "item-1"));
        when(items.findById("missing")).thenReturn(Optional.empty());
        assertThrows(IllegalArgumentException.class, () -> service.listScoresForItem("project-1", "run-1", "missing"));
        RunItem foreign = item("foreign", "run-2");
        when(items.findById("foreign")).thenReturn(Optional.of(foreign));
        assertThrows(SecurityException.class, () -> service.listScoresForItem("project-1", "run-1", "foreign"));
    }

    private static EvalRun run(String id, String projectId) {
        return new EvalRun(id, projectId, "dataset-v1", "prompt-v1", "model-1", Instant.now());
    }

    private static RunItem item(String id, String runId) {
        return new RunItem(id, runId, "dataset-item", "input", "expected", "rubric", Instant.now());
    }
}
