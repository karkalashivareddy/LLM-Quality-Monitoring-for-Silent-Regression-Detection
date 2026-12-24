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
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvalRunService {
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;
    private final MetricRegistry metricRegistry;
    private final MongoTemplate mongo;

    public EvalRunService(EvalRunRepository runs, RunItemRepository runItems, 
                          ScoreRepository scores, MetricRegistry metricRegistry, MongoTemplate mongo) {
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
        this.metricRegistry = metricRegistry;
        this.mongo = mongo;
    }

    public Page<EvalRun> findByProjectId(String projectId, Pageable pageable) {
        return runs.findByProjectId(projectId, pageable);
    }

    public Page<EvalRun> findByProjectIdAndStatus(String projectId, String status, Pageable pageable) {
        return runs.findByProjectIdAndStatus(projectId, status, pageable);
    }

    public Page<EvalRun> findRunning(Pageable pageable) { return runs.findByStatus("RUNNING", pageable); }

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

    public List<RunItem> materializeRunItems(String runId, String projectId, List<RunItem> items) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if (!"PENDING".equals(run.getStatus()) && !"QUEUED".equals(run.getStatus())) {
            return runItems.findByRunId(runId);
        }
        if (items == null || items.isEmpty() || items.size() > 5_000) {
            throw new IllegalArgumentException("Run materialization requires 1 to 5,000 items");
        }
        Set<String> datasetItemIds = new HashSet<>();
        Instant now = Instant.now();
        for (RunItem item : items) {
            if (item.getDatasetItemId() == null || !datasetItemIds.add(item.getDatasetItemId())) {
                throw new IllegalArgumentException("Run items require unique dataset item identities");
            }
            String stableId = java.util.UUID.nameUUIDFromBytes((runId + ":" + item.getDatasetItemId())
                    .getBytes(StandardCharsets.UTF_8)).toString();
            RunItem toSave = new RunItem(stableId, runId, item.getDatasetItemId(), item.getInput(),
                    item.getExpectedOutput(), item.getRubric(), now);
            try { runItems.insert(toSave); }
            catch (DuplicateKeyException alreadyMaterialized) { /* deterministic identity makes retry idempotent */ }
        }
        Long currentVersion = run.getVersion();
        long nextVersion = currentVersion == null ? 0 : currentVersion + 1;
        Query claim = Query.query(Criteria.where("_id").is(runId).and("projectId").is(projectId)
                .and("status").in("PENDING", "QUEUED").and("version").is(currentVersion));
        Update update = new Update().set("status", "RUNNING").set("startedAt", now)
                .set("totalItems", items.size()).set("completedItems", 0).set("failedItems", 0)
                .set("version", nextVersion);
        EvalRun claimed = mongo.findAndModify(claim, update, FindAndModifyOptions.options().returnNew(true), EvalRun.class);
        if (claimed != null) return runItems.findByRunId(runId);

        EvalRun latest = getByIdAndProjectId(runId, projectId);
        if (!"PENDING".equals(latest.getStatus()) && !"QUEUED".equals(latest.getStatus())) {
            return runItems.findByRunId(runId);
        }
        throw new IllegalStateException("Run could not be claimed for execution");
    }
    @Transactional
    public boolean markCancelled(String runId, String projectId) {
        EvalRun run = getByIdAndProjectId(runId, projectId);
        if (List.of("COMPLETED", "FAILED", "CANCELLED").contains(run.getStatus())) return false;
        run.setStatus("CANCELLED");
        run.setCompletedAt(Instant.now());
        runs.save(run);
        return true;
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
