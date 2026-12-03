package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvalRunService {
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;

    public EvalRunService(EvalRunRepository runs, RunItemRepository runItems) {
        this.runs = runs;
        this.runItems = runItems;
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