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
import com.klef.llmq.backend.metrics.Metric;
import com.klef.llmq.backend.metrics.MetricRegistry;
import java.time.Instant;
import java.util.*;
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
    private final MetricRegistry metricRegistry;

    public ComparisonService(EvalRunRepository runs, RunItemRepository runItems, ScoreRepository scores,
                             GatePolicyRepository gatePolicies, ComparisonReportRepository reports,
                             MetricRegistry metricRegistry) {
        this.runs = runs;
        this.runItems = runItems;
        this.scores = scores;
        this.gatePolicies = gatePolicies;
        this.reports = reports;
        this.metricRegistry = metricRegistry;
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

        // Find common dataset items
        Set<String> commonItems = new HashSet<>(baselineMap.keySet());
        commonItems.retainAll(candidateMap.keySet());

        // Prepare data for each metric
        List<RegressionDetector.MetricConfig> metricConfigs = policy.getMetrics().stream()
                .map(m -> new RegressionDetector.MetricConfig(m.getName(), m.isBinary(), m.getTolerance(), m.isHigherIsBetter()))
                .toList();

        // Collect paired data for each metric
        List<RegressionDetector.MetricResult> detectorResults = new ArrayList<>();
        
        for (RegressionDetector.MetricConfig mc : metricConfigs) {
            Metric metric = metricRegistry.get(mc.name());
            if (metric == null) continue;

            List<Double> baselineValues = new ArrayList<>();
            List<Double> candidateValues = new ArrayList<>();
            int baselinePass = 0, candidatePass = 0;
            int baselineTotal = 0, candidateTotal = 0;

            for (String itemId : commonItems) {
                RunItem baseItem = baselineMap.get(itemId);
                RunItem candItem = candidateMap.get(itemId);
                
                if (baseItem == null || candItem == null) continue;

                // Get scores for this metric
                Score baseScore = scores.findByRunItemIdAndMetricName(baseItem.getId(), mc.name());
                Score candScore = scores.findByRunItemIdAndMetricName(candItem.getId(), mc.name());

                if (baseScore != null && candScore != null) {
                    baselineValues.add(baseScore.getValue());
                    candidateValues.add(candScore.getValue());
                }

                // For binary metrics, compute pass/fail
                if (mc.isBinary()) {
                    double threshold = mc.higherIsBetter() ? mc.tolerance() : -mc.tolerance();
                    if (baseScore != null) {
                        baselineTotal++;
                        if ((mc.higherIsBetter() && baseScore.getValue() >= threshold) ||
                            (!mc.higherIsBetter() && baseScore.getValue() <= threshold)) {
                            baselinePass++;
                        }
                    }
                    if (candScore != null) {
                        candidateTotal++;
                        if ((mc.higherIsBetter() && candScore.getValue() >= threshold) ||
                            (!mc.higherIsBetter() && candScore.getValue() <= threshold)) {
                            candidatePass++;
                        }
                    }
                }
            }

            RegressionDetector.MetricResult result;
            if (mc.isBinary() && baselineTotal > 0 && candidateTotal > 0) {
                // Use McNemar test for binary metrics
                int b = baselinePass - candidatePass; // baseline pass, candidate fail
                int c = candidatePass - baselinePass; // candidate pass, baseline fail
                // Ensure non-negative
                b = Math.max(0, b);
                c = Math.max(0, c);
                
                double exactP = com.klef.llmq.backend.stats.McNemarTest.exact(b, c);
                double ccP = com.klef.llmq.backend.stats.McNemarTest.continuityCorrected(b, c);
                
                // Wilson CI for proportions
                double baselineRate = (double) baselinePass / baselineTotal;
                double candidateRate = (double) candidatePass / candidateTotal;
                double[] baseCI = com.klef.llmq.backend.stats.WilsonInterval.wilson95(baselinePass, baselineTotal);
                double[] candCI = com.klef.llmq.backend.stats.WilsonInterval.wilson95(candidatePass, candidateTotal);
                
                result = new RegressionDetector.MetricResult(
                    mc.name(), true, baselineRate, candidateRate, candidateRate - baselineRate,
                    exactP, baseCI[0], candCI[1], exactP,
                    exactP < 0.05, Math.abs(candidateRate - baselineRate) > mc.tolerance(),
                    String.format("b=%d, c=%d, baseline=%.2f%%, candidate=%.2f%%", b, c, baselineRate*100, candidateRate*100)
                );
            } else if (!baselineValues.isEmpty() && !candidateValues.isEmpty()) {
                // Use paired bootstrap for continuous metrics
                double[] baseArray = baselineValues.stream().mapToDouble(d -> d).toArray();
                double[] candArray = candidateValues.stream().mapToDouble(d -> d).toArray();
                
                com.klef.llmq.backend.stats.PairedBootstrap.Result boot = 
                    com.klef.llmq.backend.stats.PairedBootstrap.bootstrapResult(baseArray, candArray, 10000, 12345);
                
                double meanBase = baseArray.length > 0 ? Arrays.stream(baseArray).average().orElse(0) : 0;
                double meanCand = candArray.length > 0 ? Arrays.stream(candArray).average().orElse(0) : 0;
                
                // Permutation test for p-value
                int n = baseArray.length;
                double observedDiff = meanCand - meanBase;
                int count = 0;
                Random rng = new Random(12345);
                for (int perm = 0; perm < 10000; perm++) {
                    double sum = 0;
                    for (int i = 0; i < n; i++) {
                        if (rng.nextBoolean()) {
                            sum += candArray[i] - baseArray[i];
                        } else {
                            sum -= candArray[i] - baseArray[i];
                        }
                    }
                    if (Math.abs(sum / n) >= Math.abs(observedDiff)) {
                        count++;
                    }
                }
                double p = Math.max(0.0001, (double) count / 10000);
                
                result = new RegressionDetector.MetricResult(
                    mc.name(), false, meanBase, meanCand, observedDiff,
                    p, boot.ciLower(), boot.ciUpper(), p,
                    p < 0.05, Math.abs(observedDiff) > mc.tolerance(),
                    String.format("n=%d, diff=%.4f", n, observedDiff)
                );
            } else {
                // Insufficient data
                result = new RegressionDetector.MetricResult(
                    mc.name(), mc.isBinary(), 0, 0, 0,
                    1.0, 0, 1, 1.0,
                    false, false,
                    "Insufficient paired data"
                );
            }
            detectorResults.add(result);
        }

        // Apply Holm-Bonferroni correction
        double[] pValues = detectorResults.stream()
                .mapToDouble(r -> r.pValue())
                .toArray();
        
        com.klef.llmq.backend.stats.HolmBonferroni.Result holm = 
            com.klef.llmq.backend.stats.HolmBonferroni.holmResult(pValues, policy.getAlpha());

        // Update results with adjusted p-values
        List<ComparisonReport.MetricComparison> metricComparisons = new ArrayList<>();
        for (int i = 0; i < detectorResults.size(); i++) {
            RegressionDetector.MetricResult dr = detectorResults.get(i);
            double adjP = holm.adjusted()[i];
            boolean rejected = holm.rejected()[i];
            
            ComparisonReport.MetricComparison mc = new ComparisonReport.MetricComparison();
            mc.setName(dr.name());
            mc.setBinary(dr.isBinary());
            mc.setBaselineValue(dr.baselineValue());
            mc.setCandidateValue(dr.candidateValue());
            mc.setDiff(dr.diff());
            mc.setPValue(dr.pValue());
            mc.setCiLower(dr.ciLower());
            mc.setCiUpper(dr.ciUpper());
            mc.setAdjustedPValue(adjP);
            mc.setSignificant(rejected);
            mc.setPracticallySignificant(dr.practicallySignificant());
            mc.setDetails(dr.details() + String.format(", adj_p=%.4f", adjP));
            metricComparisons.add(mc);
        }

        // Determine overall verdict
        boolean anyRegression = false;
        boolean anyImprovement = false;
        boolean anyInconclusive = false;
        int maxSamplesNeeded = 0;

        for (ComparisonReport.MetricComparison mc : metricComparisons) {
            if (mc.isSignificant() && mc.isPracticallySignificant()) {
                if (mc.getDiff() < 0 && mc.isBinary() || mc.getDiff() < 0 && !mc.isBinary()) {
                    anyRegression = true;
                } else {
                    anyImprovement = true;
                }
            } else if (!mc.isSignificant()) {
                anyInconclusive = true;
            }
        }

        RegressionDetector.Verdict verdict;
        String summary;
        if (anyRegression) {
            verdict = RegressionDetector.Verdict.REGRESSION;
            summary = "Regression detected on one or more metrics";
        } else if (anyImprovement) {
            verdict = RegressionDetector.Verdict.IMPROVEMENT;
            summary = "Improvement detected on one or more metrics";
        } else if (anyInconclusive) {
            verdict = RegressionDetector.Verdict.INCONCLUSIVE;
            summary = "Inconclusive: insufficient evidence for regression or improvement";
        } else {
            verdict = RegressionDetector.Verdict.PASS;
            summary = "All metrics within tolerance";
        }

        ComparisonReport report = new ComparisonReport(ComparisonReport.newId(), projectId,
                baselineRunId, candidateRunId, datasetVersionId,
                verdict.name(), metricComparisons, summary, maxSamplesNeeded, Instant.now());
        return reports.save(report);
    }

    private GatePolicy defaultPolicy() {
        List<GatePolicy.MetricGateConfig> metrics = List.of(
                new GatePolicy.MetricGateConfig() {{
                    setName("exact_match"); setBinary(true); setTolerance(0.05); setHigherIsBetter(true);
                }},
                new GatePolicy.MetricGateConfig() {{
                    setName("latency_ms"); setBinary(false); setTolerance(100.0); setHigherIsBetter(false);
                }}
        );
        return new GatePolicy(GatePolicy.newId(), "", "default", "Default gate policy",
                0.05, 0.8, metrics, Instant.now());
    }
}