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
    public List<RunItem> materializeRunItems(String runId, String projectId, List<RunItem> items) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        // Idempotent: if already started, return existing items.
        if (!"PENDING".equals(run.getStatus()) && !"QUEUED".equals(run.getStatus())) {
            return runItems.findByRunId(runId);
        }
        run.setStatus("RUNNING");
        run.setStartedAt(Instant.now());
        run.setTotalItems(items.size());
        run.setCompletedItems(0);
        run.setFailedItems(0);
        runs.save(run);

        Instant now = Instant.now();
        List<RunItem> saved = new java.util.ArrayList<>();
        for (RunItem item : items) {
            RunItem toSave = new RunItem(RunItem.newId(), runId, item.getDatasetItemId(), item.getInput(),
                    item.getExpectedOutput(), item.getRubric(), now);
            saved.add(runItems.save(toSave));
        }
        return saved;
    }
    @Transactional
    public void markCancelled(String runId, String projectId) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if ("COMPLETED".equals(run.getStatus())) return;
        run.setStatus("CANCELLED");
        run.setCompletedAt(Instant.now());
        runs.save(run);
    }

    public List<RunItem> listItems(String projectId, String runId) {
        getByIdAndProjectId(runId, projectId);
        return runItems.findByRunId(runId);
    }

    public List<Score> listScoresForItem(String projectId, String runId, String itemId) {
        getByIdAndProjectId(runId, projectId);
        RunItem item = runItems.findById(itemId).orElseThrow(() -> new IllegalArgumentException("Run item not found"));
        if (!runId.equals(item.getRunId())) throw new SecurityException("Access denied to run item");
        return scores.findByRunItemId(itemId);
    }

    @Transactional
    public void completeItem(String runId, String projectId, String itemId, String output, long latencyMs, int tokenCount) {
        completeItem(runId, projectId, itemId, output, latencyMs, tokenCount / 2, tokenCount - tokenCount / 2);
    }

    @Transactional
    public void completeItem(String runId, String projectId, String itemId, String output, long latencyMs,
                             int promptTokenCount, int completionTokenCount) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if ("CANCELLED".equals(run.getStatus()) || "FAILED".equals(run.getStatus()) || "COMPLETED".equals(run.getStatus())) return;
        RunItem item = runItems.findById(itemId).orElseThrow(() -> new IllegalArgumentException("Run item not found"));
        if (!item.getRunId().equals(runId)) {
            throw new SecurityException("Access denied to run item");
        }
        if (!"PENDING".equals(item.getStatus())) return;
        
        MetricInput metricInput = new MetricInput(
            item.getInput(), 
            item.getExpectedOutput(),
            output, 
            item.getRubric(),
            latencyMs, 
            promptTokenCount,
            completionTokenCount,
            Map.of()
        );
        
        List<Score> computedScores = new java.util.ArrayList<>();
        for (Metric metric : metricRegistry.getAll()) {
            try {
                double value = metric.compute(metricInput);
                if (!Double.isFinite(value)) throw new IllegalStateException("Metric returned a non-finite value");
                computedScores.add(new Score(Score.newId(), itemId, metric.getName(), value, Map.of(), Instant.now()));
            } catch (Exception e) {
                throw new IllegalStateException("Metric computation failed: " + metric.getName(), e);
            }
        }
        if (computedScores.isEmpty()) throw new IllegalStateException("No metrics are configured for this evaluation");
        scores.saveAll(computedScores);
        
        item.setOutput(output);
        item.setStatus("COMPLETED");
        item.setLatencyMs(latencyMs);
        item.setTokenCount(promptTokenCount + completionTokenCount);
        item.setCompletedAt(Instant.now());
        runItems.save(item);

        run.setCompletedItems(run.getCompletedItems() + 1);
        if (run.getCompletedItems() + run.getFailedItems() >= run.getTotalItems()) {
            run.setStatus(run.getFailedItems() > 0 ? "FAILED" : "COMPLETED");
            run.setCompletedAt(Instant.now());
        }
        runs.save(run);
    }

    @Transactional
    public void failItem(String runId, String projectId, String itemId, String errorMessage) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if ("CANCELLED".equals(run.getStatus()) || "FAILED".equals(run.getStatus()) || "COMPLETED".equals(run.getStatus())) return;
        RunItem item = runItems.findById(itemId).orElseThrow(() -> new IllegalArgumentException("Run item not found"));
        if (!item.getRunId().equals(runId)) {
            throw new SecurityException("Access denied to run item");
        }
        if (!"PENDING".equals(item.getStatus())) return;
        item.setStatus("FAILED");
        item.setErrorMessage(errorMessage);
        item.setCompletedAt(Instant.now());
        runItems.save(item);

        run.setFailedItems(run.getFailedItems() + 1);
        if (run.getCompletedItems() + run.getFailedItems() >= run.getTotalItems()) {
            run.setStatus("FAILED");
            run.setCompletedAt(Instant.now());
        }
        runs.save(run);
    }

    @Transactional
    public void failRun(String runId, String projectId) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if ("COMPLETED".equals(run.getStatus()) || "CANCELLED".equals(run.getStatus())) return;
        run.setStatus("FAILED");
        run.setCompletedAt(Instant.now());
        runs.save(run);
    }

    public Page<RunItem> findItems(String projectId, String runId, Pageable pageable) {
        getByIdAndProjectId(runId, projectId);
        return runItems.findByRunId(runId, pageable);
    }
}
