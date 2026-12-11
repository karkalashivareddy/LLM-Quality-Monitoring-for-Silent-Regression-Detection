package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.domain.TrendPoint;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import com.klef.llmq.backend.repository.TrendPointRepository;
import com.klef.llmq.backend.repository.TrendPointRepository.TrendBucket;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class TrendService {
    private final TrendPointRepository trends;
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;

    public TrendService(TrendPointRepository trends, EvalRunRepository runs,
                        RunItemRepository runItems, ScoreRepository scores) {
        this.trends = trends;
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
    }

    @Transactional
    public void recordFromRun(String runId, String projectId) {
        EvalRun run = runs.findById(runId)
                .orElseThrow(() -> new IllegalArgumentException("Eval run not found"));
        if (!run.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to eval run");
        }
        if (!"COMPLETED".equals(run.getStatus())) return;

        List<RunItem> items = runItems.findByRunId(runId);
        if (items.isEmpty()) return;

        Map<String, List<Double>> metricValues = items.stream()
                .flatMap(item -> scores.findByRunItemId(item.getId(), Pageable.unpaged()).stream())
                .collect(Collectors.groupingBy(
                        Score::getMetricName,
                        Collectors.mapping(Score::getValue, Collectors.toList())
                ));

        Instant now = run.getCompletedAt() != null ? run.getCompletedAt() : Instant.now();

        for (var entry : metricValues.entrySet()) {
            String metricName = entry.getKey();
            List<Double> values = entry.getValue();
            if (values.isEmpty()) continue;

            double avgValue = values.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);

            TrendPoint point = new TrendPoint(
                    TrendPoint.newId(),
                    projectId,
                    metricName,
                    avgValue,
                    runId,
                    now,
                    run.getModelConfigId(),
                    run.getPromptVersionId(),
                    run.getDatasetVersionId(),
                    run.getFailedItems() > 0 ? "COMPLETED_WITH_ERRORS" : "COMPLETED"
            );
            trends.save(point);
        }
    }

    public Page<TrendBucket> getTrend(String projectId, String metricName,
                                       Instant start, Instant end, String bucket, Pageable pageable) {
        String bucketUnit = resolveBucketUnit(bucket, start, end);

        List<TrendBucket> buckets = trends.getTimeBucketedAverages(projectId, metricName, start, end, bucketUnit);

        int startIdx = (int) Math.min(pageable.getOffset(), buckets.size());
        int endIdx = Math.min(startIdx + pageable.getPageSize(), buckets.size());
        List<TrendBucket> pageContent = buckets.subList(startIdx, endIdx);

        return new PageImpl<>(pageContent, pageable, buckets.size());
    }

    public List<String> getAvailableMetrics(String projectId) {
        return trends.findDistinctMetricNamesByProjectId(projectId);
    }

    private String resolveBucketUnit(String bucket, Instant start, Instant end) {
        if (bucket != null && !bucket.isBlank()) {
            return switch (bucket.toLowerCase()) {
                case "hour" -> "hour";
                case "day" -> "day";
                case "week" -> "week";
                case "month" -> "month";
                default -> "day";
            };
        }

        long hoursBetween = ChronoUnit.HOURS.between(start, end);
        if (hoursBetween <= 48) return "hour";
        if (hoursBetween <= 24 * 30) return "day";
        return "week";
    }
}
