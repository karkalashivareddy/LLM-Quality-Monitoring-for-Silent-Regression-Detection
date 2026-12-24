package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.ComparisonReport;
import com.klef.llmq.backend.domain.EvalRun;
import com.klef.llmq.backend.domain.GatePolicy;
import com.klef.llmq.backend.domain.RunItem;
import com.klef.llmq.backend.domain.Score;
import com.klef.llmq.backend.detect.RegressionDetector;
import com.klef.llmq.backend.metrics.MetricRegistry;
import com.klef.llmq.backend.repository.ComparisonReportRepository;
import com.klef.llmq.backend.repository.EvalRunRepository;
import com.klef.llmq.backend.repository.GatePolicyRepository;
import com.klef.llmq.backend.repository.RunItemRepository;
import com.klef.llmq.backend.repository.ScoreRepository;
import com.klef.llmq.backend.service.AlertService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.TreeSet;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComparisonService {
    private final EvalRunRepository runs;
    private final RunItemRepository runItems;
    private final ScoreRepository scores;
    private final GatePolicyRepository gatePolicies;
    private final ComparisonReportRepository reports;
    private final MetricRegistry metricRegistry;
    private final AlertService alertService;

    public ComparisonService(EvalRunRepository runs, RunItemRepository runItems, ScoreRepository scores,
            GatePolicyRepository gatePolicies, ComparisonReportRepository reports, MetricRegistry metricRegistry,
            AlertService alertService) {
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
        this.gatePolicies = gatePolicies;
        this.reports = reports;
        this.metricRegistry = metricRegistry;
        this.alertService = alertService;
    }

    @Transactional
    public ComparisonReport compare(String projectId, String baselineRunId, String candidateRunId,
            String datasetVersionId, String gatePolicyId) {
        EvalRun baselineRun = findRun(baselineRunId, projectId);
        EvalRun candidateRun = findRun(candidateRunId, projectId);
        if (Objects.equals(baselineRunId, candidateRunId)) throw new IllegalArgumentException("Baseline and candidate runs must differ");
        if (!"COMPLETED".equals(baselineRun.getStatus()) || !"COMPLETED".equals(candidateRun.getStatus())) {
            throw new IllegalArgumentException("Only completed evaluation runs can be compared");
        }
        if (!Objects.equals(baselineRun.getDatasetVersionId(), candidateRun.getDatasetVersionId())
                || !Objects.equals(baselineRun.getDatasetVersionId(), datasetVersionId)) {
            throw new IllegalArgumentException("Baseline, candidate, and requested dataset versions must match");
        }

        GatePolicy policy = gatePolicyId == null ? defaultPolicy(projectId) : findPolicy(gatePolicyId, projectId);
        String persistedPolicyId = gatePolicyId;
        if (!policy.isEnabled()) throw new IllegalArgumentException("Disabled gate policies cannot be used for comparisons");
        List<RegressionDetector.MetricConfig> metricConfigs = policy.getMetrics().stream()
                .map(m -> new RegressionDetector.MetricConfig(m.getName(), m.isBinary(), m.getTolerance(), m.isHigherIsBetter()))
                .toList();
        if (metricConfigs.isEmpty() || metricConfigs.size() > 64) {
            throw new IllegalArgumentException("Comparison requires between 1 and 64 configured metrics");
        }
        for (RegressionDetector.MetricConfig config : metricConfigs) {
            if (metricRegistry.get(config.name()) == null) {
                throw new IllegalArgumentException("Configured metric is not registered: " + config.name());
            }
        }

        Map<String, RunItem> baselineByDatasetItem = byDatasetItem(runItems.findByRunId(baselineRunId));
        Map<String, RunItem> candidateByDatasetItem = byDatasetItem(runItems.findByRunId(candidateRunId));
        TreeSet<String> pairedItemIds = new TreeSet<>(baselineByDatasetItem.keySet());
        if (!pairedItemIds.equals(new TreeSet<>(candidateByDatasetItem.keySet()))) {
            throw new IllegalArgumentException("Runs must contain the same dataset items; missing or extra pairs are not compared");
        }
        if (pairedItemIds.isEmpty()) throw new IllegalArgumentException("No paired dataset items are available");
        if (pairedItemIds.size() > 5_000) throw new IllegalArgumentException("A comparison cannot exceed 5,000 paired items");

        List<String> runItemIds = new ArrayList<>(baselineByDatasetItem.values().stream().map(RunItem::getId).toList());
        runItemIds.addAll(candidateByDatasetItem.values().stream().map(RunItem::getId).toList());
        Map<String, Score> scoresByItemAndMetric = scores.findByRunItemIdIn(runItemIds).stream()
                .collect(Collectors.toMap(scoreKey(), Function.identity(), (first, duplicate) -> {
                    throw new IllegalArgumentException("Duplicate metric score for a run item");
                }));

        int binaryColumns = (int) metricConfigs.stream().filter(RegressionDetector.MetricConfig::isBinary).count();
        int continuousColumns = metricConfigs.size() - binaryColumns;
        double[][] baselineBinary = new double[pairedItemIds.size()][binaryColumns];
        double[][] candidateBinary = new double[pairedItemIds.size()][binaryColumns];
        double[][] baselineContinuous = new double[pairedItemIds.size()][continuousColumns];
        double[][] candidateContinuous = new double[pairedItemIds.size()][continuousColumns];
        int row = 0;
        for (String datasetItemId : pairedItemIds) {
            RunItem baselineItem = baselineByDatasetItem.get(datasetItemId);
            RunItem candidateItem = candidateByDatasetItem.get(datasetItemId);
            if (!"COMPLETED".equals(baselineItem.getStatus()) || !"COMPLETED".equals(candidateItem.getStatus())) {
                throw new IllegalArgumentException("Failed or incomplete item pairs cannot be silently excluded from a comparison");
            }
            int binaryIndex = 0;
            int continuousIndex = 0;
            for (RegressionDetector.MetricConfig config : metricConfigs) {
                Score baselineScore = scoresByItemAndMetric.get(scoreKey(baselineItem.getId(), config.name()));
                Score candidateScore = scoresByItemAndMetric.get(scoreKey(candidateItem.getId(), config.name()));
                if (baselineScore == null || candidateScore == null) {
                    throw new IllegalArgumentException("Metric " + config.name() + " is missing a score for a paired item");
                }
                if (config.isBinary()) {
                    baselineBinary[row][binaryIndex] = baselineScore.getValue();
                    candidateBinary[row][binaryIndex++] = candidateScore.getValue();
                } else {
                    baselineContinuous[row][continuousIndex] = baselineScore.getValue();
                    candidateContinuous[row][continuousIndex++] = candidateScore.getValue();
                }
            }
            row++;
        }

        RegressionDetector.DetectionResult detection = RegressionDetector.detect(
                baselineBinary, candidateBinary, baselineContinuous, candidateContinuous,
                new RegressionDetector.GatePolicy(policy.getAlpha(), policy.getTargetPower(), metricConfigs));
        List<ComparisonReport.MetricComparison> metricComparisons = new ArrayList<>();
        for (RegressionDetector.MetricResult result : detection.metrics()) {
            ComparisonReport.MetricComparison metric = new ComparisonReport.MetricComparison();
            metric.setName(result.name());
            metric.setBinary(result.isBinary());
            metric.setBaselineValue(result.baselineValue());
            metric.setCandidateValue(result.candidateValue());
            metric.setDiff(result.diff());
            metric.setPValue(result.pValue());
            metric.setCiLower(result.ciLower());
            metric.setCiUpper(result.ciUpper());
            metric.setAdjustedPValue(result.adjustedPValue());
            metric.setSignificant(result.significant());
            metric.setPracticallySignificant(result.practicallySignificant());
            metric.setSampleCount(result.sampleCount());
            metric.setTolerance(result.tolerance());
            metric.setHigherIsBetter(result.higherIsBetter());
            metric.setTestMethod(result.testMethod());
            metric.setIntervalMethod(result.intervalMethod());
            metric.setCorrectionMethod(result.correctionMethod());
            metric.setDecision(result.decision());
            metric.setDetails(result.details());
            metricComparisons.add(metric);
        }

        ComparisonReport report = new ComparisonReport(ComparisonReport.newId(), projectId,
                baselineRunId, candidateRunId, datasetVersionId, persistedPolicyId,
                detection.verdict().name(), metricComparisons, detection.summary(), detection.samplesNeeded(), Instant.now());
        ComparisonReport saved = reports.save(report);
        alertService.generateFromComparison(saved);
        return saved;
    }

    private EvalRun findRun(String runId, String projectId) {
        EvalRun run = runs.findById(runId).orElseThrow(() -> new IllegalArgumentException("Evaluation run not found"));
        if (!projectId.equals(run.getProjectId())) throw new SecurityException("Access denied to evaluation run");
        return run;
    }

    private GatePolicy findPolicy(String policyId, String projectId) {
        GatePolicy policy = gatePolicies.findById(policyId).orElseThrow(() -> new IllegalArgumentException("Gate policy not found"));
        if (!projectId.equals(policy.getProjectId())) throw new SecurityException("Access denied to gate policy");
        return policy;
    }

    private Map<String, RunItem> byDatasetItem(List<RunItem> items) {
        Map<String, RunItem> result = new HashMap<>();
        for (RunItem item : items) {
            if (item.getDatasetItemId() == null || result.putIfAbsent(item.getDatasetItemId(), item) != null) {
                throw new IllegalArgumentException("Run contains missing or duplicate dataset item identities");
            }
        }
        return result;
    }

    private Function<Score, String> scoreKey() { return score -> scoreKey(score.getRunItemId(), score.getMetricName()); }
    private String scoreKey(String runItemId, String metricName) { return runItemId + "\u0000" + metricName; }

    private GatePolicy defaultPolicy(String projectId) {
        List<GatePolicy.MetricGateConfig> metrics = List.of(
                metricConfig("exact_match", true, 0.05, true),
                metricConfig("latency_ms", false, 100.0, false));
        return new GatePolicy("system-default-v1", projectId, "Default", "Built-in default policy version 1",
                0.05, 0.8, metrics, Instant.now());
    }

    private GatePolicy.MetricGateConfig metricConfig(String name, boolean binary, double tolerance, boolean higherIsBetter) {
        GatePolicy.MetricGateConfig config = new GatePolicy.MetricGateConfig();
        config.setName(name);
        config.setBinary(binary);
        config.setTolerance(tolerance);
        config.setHigherIsBetter(higherIsBetter);
        return config;
    }
}
