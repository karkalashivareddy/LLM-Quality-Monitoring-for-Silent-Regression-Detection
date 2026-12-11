package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import com.klef.llmq.backend.repository.TrendPointRepository;
import com.klef.llmq.backend.repository.TrendPointRepository.TrendBucket;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageRequest;

class TrendServiceTest {
    private TrendPointRepository trends;
    private EvalRunRepository runs;
    private RunItemRepository items;
    private ScoreRepository scores;
    private TrendService service;

    @BeforeEach
    void setUp() {
        trends = mock(TrendPointRepository.class);
        runs = mock(EvalRunRepository.class);
        items = mock(RunItemRepository.class);
        scores = mock(ScoreRepository.class);
        service = new TrendService(trends, runs, items, scores);
    }

    @Test
    void recordsMeanMetricValuesForCompletedRun() {
        Instant time = Instant.parse("2026-12-01T00:00:00Z");
        EvalRun run = new EvalRun("run-1", "project-1", "dataset-v1", "prompt-1", "model-1", time);
        run.setStatus("COMPLETED");
        run.setCompletedAt(time);
        RunItem first = new RunItem("item-1", "run-1", "dataset-item-1", "a", "a", null, time);
        RunItem second = new RunItem("item-2", "run-1", "dataset-item-2", "b", "b", null, time);
        when(runs.findById("run-1")).thenReturn(Optional.of(run));
        when(items.findByRunId("run-1")).thenReturn(List.of(first, second));
        when(scores.findByRunItemId("item-1", org.springframework.data.domain.Pageable.unpaged()))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(
                        score("item-1", "exact_match", 1.0), score("item-1", "latency_ms", 10.0))));
        when(scores.findByRunItemId("item-2", org.springframework.data.domain.Pageable.unpaged()))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(
                        score("item-2", "exact_match", 0.0), score("item-2", "latency_ms", 30.0))));

        service.recordFromRun("run-1", "project-1");

        org.mockito.ArgumentCaptor<com.klef.llmq.backend.domain.TrendPoint> saved =
                org.mockito.ArgumentCaptor.forClass(com.klef.llmq.backend.domain.TrendPoint.class);
        org.mockito.Mockito.verify(trends, org.mockito.Mockito.times(2)).save(saved.capture());
        assertThat(saved.getAllValues()).extracting("value").containsExactlyInAnyOrder(0.5, 20.0);
    }

    @Test
    void doesNotRecordIncompleteRuns() {
        EvalRun run = new EvalRun("run-1", "project-1", "dataset-v1", "prompt-1", "model-1", Instant.now());
        run.setStatus("RUNNING");
        when(runs.findById("run-1")).thenReturn(Optional.of(run));

        service.recordFromRun("run-1", "project-1");

        verifyNoInteractions(items, scores, trends);
    }

    @Test
    void refusesCrossProjectRunAccess() {
        when(runs.findById("run-1")).thenReturn(Optional.of(new EvalRun("run-1", "owner", "ds", "p", "m", Instant.now())));

        assertThatThrownBy(() -> service.recordFromRun("run-1", "other"))
                .isInstanceOf(SecurityException.class);
    }

    @Test
    void trendPageBeyondLastBucketReturnsAnEmptyPage() {
        when(trends.getTimeBucketedAverages(any(), any(), any(), any(), any()))
                .thenReturn(List.of(new TrendBucket(Instant.now(), 0.5, 3)));

        var page = service.getTrend("project-1", "exact_match", Instant.now().minusSeconds(60), Instant.now(),
                "hour", PageRequest.of(4, 10));

        assertThat(page.getContent()).isEmpty();
        assertThat(page.getTotalElements()).isEqualTo(1);
    }

    private Score score(String itemId, String metric, double value) {
        return new Score(Score.newId(), itemId, metric, value, java.util.Map.of(), Instant.now());
    }
}
