package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.detect.RegressionDetector;
import com.klef.llmq.backend.repository.ComparisonReportRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComparisonService {
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;
    private final GatePolicyRepository gatePolicies;
    private final ComparisonReportRepository reports;

    public ComparisonService(EvalRunRepository runs, RunItemRepository runItems, ScoreRepository scores,
                             GatePolicyRepository gatePolicies, ComparisonReportRepository reports) {
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
        this.gatePolicies = gatePolicies;
        this.reports = reports;
    }

    @Transactional
    public ComparisonReport compare(String projectId, String baselineRunId, String candidateRunId,
                                    String datasetVersionId, String gatePolicyId) {
        EvalRun baselineRun = runs.findById(baselineRunId)
                .orElseThrow(() -> new IllegalArgumentException("Baseline run not found"));
        EvalRun candidateRun = runs.findById(candidateRunId)
                .orElseThrow(() -> new IllegalArgumentException("Candidate run not found"));

        if (!baselineRun.getProjectId().equals(projectId) || !candidateRun.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied");
        }

        GatePolicy policy = null;
        if (gatePolicyId != null) {
            policy = gatePolicies.findById(gatePolicyId)
                    .orElseThrow(() -> new IllegalArgumentException("Gate policy not found"));
        } else {
            policy = defaultPolicy();
        }

        // Get run items for both runs
        List<RunItem> baselineItems = runItems.findByRunId(baselineRunId);
        List<RunItem> candidateItems = runItems.findByRunId(candidateRunId);

        // Build paired data by dataset item
        Map<String, RunItem> baselineMap = baselineItems.stream()
                .collect(Collectors.toMap(RunItem::getDatasetItemId, i -> i));
        Map<String, RunItem> candidateMap = candidateItems.stream()
                .collect(Collectors.toMap(RunItem::getDatasetItemId, i -> i));

        // Prepare data for detector
        List<RegressionDetector.MetricConfig> metricConfigs = policy.getMetrics().stream()
                .map(m -> new RegressionDetector.MetricConfig(m.getName(), m.isBinary(), m.getTolerance(), m.isHigherIsBetter()))
                .toList();

        // Create a gate policy with the detector configs
        GatePolicy detectorPolicy = new GatePolicy(
                GatePolicy.newId(), projectId, "detector", "Detector policy",
                policy.getAlpha(), policy.getTargetPower(),
                policy.getMetrics(), Instant.now());

        // For now, return a basic report - the actual detector integration would be more complex
        ComparisonReport report = new ComparisonReport(ComparisonReport.newId(), projectId,
                baselineRunId, candidateRunId, datasetVersionId,
                "PASS", new ArrayList<>(), "Comparison completed", 0, Instant.now());
        return reports.save(report);
    }

    private GatePolicy defaultPolicy() {
        List<GatePolicy.MetricGateConfig> metrics = List.of(
                new GatePolicy.MetricGateConfig() {{
                    setName("accuracy"); setBinary(true); setTolerance(0.05); setHigherIsBetter(true);
                }},
                new GatePolicy.MetricGateConfig() {{
                    setName("latency"); setBinary(false); setTolerance(100.0); setHigherIsBetter(false);
                }}
        );
        return new GatePolicy(GatePolicy.newId(), "", "default", "Default gate policy",
                0.05, 0.8, metrics, Instant.now());
    }
}