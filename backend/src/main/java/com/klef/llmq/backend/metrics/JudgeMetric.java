package com.klef.llmq.backend.metrics;

import com.klef.llmq.backend.judge.Judge;
import com.klef.llmq.backend.judge.JudgeService;
import com.klef.llmq.backend.service.ModelConfigService;
import java.util.List;

public class JudgeMetric implements Metric {
    private final JudgeService judgeService;
    private final ModelConfigService modelConfigService;
    private final String name;
    private final String judgeModelConfigId;
    private final String rubric;
    private final List<String> criteria;

    public JudgeMetric(JudgeService judgeService, ModelConfigService modelConfigService,
                       String name, String judgeModelConfigId, String rubric, List<String> criteria) {
        this.judgeService = judgeService;
        this.modelConfigService = modelConfigService;
        this.name = name;
        this.judgeModelConfigId = judgeModelConfigId;
        this.rubric = rubric;
        this.criteria = criteria;
    }

    @Override
    public String getName() {
        return name;
    }

    @Override
    public boolean isHigherBetter() {
        return true;
    }

    @Override
    public double compute(MetricInput input) {
        try {
            Object projectIdObj = input.metadata() == null ? null : input.metadata().get("projectId");
            String projectId = projectIdObj == null ? "" : String.valueOf(projectIdObj);
            Judge judge = judgeService.createJudge(judgeModelConfigId, projectId);

            Judge.JudgeRequest request = new Judge.JudgeRequest(
                input.prompt(),
                input.actualOutput(),
                input.expectedOutput(),
                rubric != null ? rubric : input.rubric(),
                criteria,
                input.metadata()
            );

            Judge.JudgeResult result = judge.judge(request);
            return result.score();
        } catch (Exception e) {
            return 0.0;
        }
    }

    public static class Builder {
        private final JudgeService judgeService;
        private final ModelConfigService modelConfigService;
        private String name;
        private String judgeModelConfigId;
        private String rubric;
        private List<String> criteria = List.of();

        public Builder(JudgeService judgeService, ModelConfigService modelConfigService) {
            this.judgeService = judgeService;
            this.modelConfigService = modelConfigService;
        }

        public Builder name(String name) {
            this.name = name;
            return this;
        }

        public Builder judgeModelConfigId(String judgeModelConfigId) {
            this.judgeModelConfigId = judgeModelConfigId;
            return this;
        }

        public Builder rubric(String rubric) {
            this.rubric = rubric;
            return this;
        }

        public Builder criteria(List<String> criteria) {
            this.criteria = criteria;
            return this;
        }

        public JudgeMetric build() {
            return new JudgeMetric(judgeService, modelConfigService, name, judgeModelConfigId, rubric, criteria);
        }
    }
}