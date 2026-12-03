package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.metrics.Metric;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.metrics.Metric.MetricInput;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvalRunService {
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;
    private final MetricRegistry metricRegistry;

    public EvalRunService(EvalRunRepository runs, RunItemRepository runItems, 
                          ScoreRepository scores, MetricRegistry metricRegistry) {
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
        this.metricRegistry = metricRegistry;
    }

    public Page<EvalRun> findByProjectId(String projectId, Pageable pageable) {
        return runs.findByProjectId(projectId, pageable);
    }

    public Page<EvalRun> findByProjectIdAndStatus(String projectId, String status, Pageable pageable) {
        return runs.findByProjectIdAndStatus(projectId, status, pageable);
    }

    public EvalRun getByIdAndProjectId(String id, String projectId) {
        EvalRun run = runs.findById(id).orElseThrow(() -> new IllegalArgumentException("Eval run not found"));
        if (!run.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to eval run");
        }
        return run;
    }

    @Transactional
    public EvalRun create(String projectId, String datasetVersionId, String promptVersionId, String modelConfigId) {
        Instant now = Instant.now();
        EvalRun run = new EvalRun(EvalRun.newId(), projectId, datasetVersionId, promptVersionId, modelConfigId, now);
        return runs.save(run);
    }

    @Transactional
    public void startRun(String runId, String projectId, List<RunItem> items) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        run.setStatus("RUNNING");
        run.setStartedAt(Instant.now());
        run.setTotalItems(items.size());
        runs.save(run);

        Instant now = Instant.now();
        for (RunItem item : items) {
            item = new RunItem(RunItem.newId(), runId, item.getDatasetItemId(), item.getInput(), now);
            runItems.save(item);
        }
    }

    @Transactional
    public void completeItem(String runId, String projectId, String itemId, String output, long latencyMs, int tokenCount) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        RunItem item = runItems.findById(itemId).orElseThrow(() -> new IllegalArgumentException("Run item not found"));
        if (!item.getRunId().equals(runId)) {
            throw new SecurityException("Access denied to run item");
        }
        
        // Get the dataset item to find expected output and rubric
        // For now, we'll compute metrics with what we have
        MetricInput metricInput = new MetricInput(
            item.getInput(), 
            null, // expectedOutput would come from dataset item
            output, 
            null, // rubric would come from dataset item
            latencyMs, 
            tokenCount / 2, // approximate prompt tokens
            tokenCount / 2, // approximate completion tokens
            Map.of()
        );
        
        // Compute all registered metrics
        for (Metric metric : metricRegistry.getAll()) {
            try {
                double value = metric.compute(metricInput);
                Score score = new Score(Score.newId(), itemId, metric.getName(), value, Map.of(), Instant.now());
                scores.save(score);
            } catch (Exception e) {
                // Log error but continue
            }
        }
        
        item.setOutput(output);
        item.setStatus("COMPLETED");
        item.setLatencyMs(latencyMs);
        item.setTokenCount(tokenCount);
        item.setCompletedAt(Instant.now());
        runItems.save(item);

        run.setCompletedItems(run.getCompletedItems() + 1);
        if (run.getCompletedItems() + run.getFailedItems() >= run.getTotalItems()) {
            run.setStatus("COMPLETED");
            run.setCompletedAt(Instant.now());
        }
        runs.save(run);
    }

    @Transactional
    public void failItem(String runId, String projectId, String itemId, String errorMessage) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        RunItem item = runItems.findById(itemId).orElseThrow(() -> new IllegalArgumentException("Run item not found"));
        if (!item.getRunId().equals(runId)) {
            throw new SecurityException("Access denied to run item");
        }
        item.setStatus("FAILED");
        item.setErrorMessage(errorMessage);
        item.setCompletedAt(Instant.now());
        runItems.save(item);

        run.setFailedItems(run.getFailedItems() + 1);
        if (run.getCompletedItems() + run.getFailedItems() >= run.getTotalItems()) {
            run.setStatus("COMPLETED");
            run.setCompletedAt(Instant.now());
        }
        runs.save(run);
    }

    public Page<RunItem> findItems(String projectId, String runId, Pageable pageable) {
        getByIdAndProjectId(runId, projectId);
        return runItems.findByRunId(runId, pageable);
    }
}