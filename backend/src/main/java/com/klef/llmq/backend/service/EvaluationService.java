package com.klef.llmq.backend.service;

import com.klef.llmq.backend.metrics.*;
import com.klef.llmq.backend.metrics.Metric.MetricInput;
import com.klef.llmq.backend.judge.Judge;
import com.klef.llmq.backend.judge.Judge.JudgeRequest;
import com.klef.llmq.backend.judge.Judge.JudgeResult;
import com.klef.llmq.backend.judge.PairwiseJudge;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class EvaluationService {
    private final MetricRegistry metricRegistry;
    private final Map<String, Judge> judges = new ConcurrentHashMap<>();

    public EvaluationService(MetricRegistry metricRegistry) {
        this.metricRegistry = metricRegistry;
    }

    public void registerJudge(Judge judge) {
        judges.put(judge.getName(), judge);
    }

    public Judge getJudge(String name) {
        return judges.get(name);
    }

    public Map<String, Double> computeMetrics(MetricInput input) {
        Map<String, Double> results = new LinkedHashMap<>();
        for (Metric metric : metricRegistry.getAll()) {
            try {
                results.put(metric.getName(), metric.compute(input));
            } catch (Exception e) {
                results.put(metric.getName(), Double.NaN);
            }
        }
        return results;
    }

    public JudgeResult evaluateWithJudge(String judgeName, JudgeRequest input) {
        Judge judge = judges.get(judgeName);
        if (judge == null) {
            throw new IllegalArgumentException("Judge not found: " + judgeName);
        }
        return judge.judge(input);
    }

    public PairwiseJudgeResult evaluatePairwise(String judgeName, JudgeRequest baseline, JudgeRequest candidate) {
        Judge judge = judges.get(judgeName);
        if (judge instanceof PairwiseJudge pairwise) {
            return new PairwiseJudgeResult(pairwise.judgePair(baseline, candidate));
        }
        throw new IllegalArgumentException("Judge does not support pairwise evaluation: " + judgeName);
    }

    public record PairwiseJudgeResult(JudgeResult result) {}

    public EvaluationResult evaluateRunItem(String runItemId, String prompt, String expectedOutput,
                                             String actualOutput, String rubric, long latencyMs,
                                             int promptTokens, int completionTokens) {
        MetricInput metricInput = new MetricInput(prompt, expectedOutput, actualOutput, rubric,
                latencyMs, promptTokens, completionTokens, Map.of());
        
        Map<String, Double> metrics = computeMetrics(metricInput);
        
        JudgeRequest judgeRequest = new JudgeRequest(prompt, actualOutput, expectedOutput, rubric, List.of(), Map.of());
        JudgeResult judgeResult = evaluateWithJudge("mock-judge", judgeRequest);
        
        return new EvaluationResult(runItemId, metrics, judgeResult);
    }

    public record EvaluationResult(
        String runItemId,
        Map<String, Double> metrics,
        JudgeResult judgeResult
    ) {}
}