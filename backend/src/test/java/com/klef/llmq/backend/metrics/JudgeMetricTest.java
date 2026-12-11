package com.klef.llmq.backend.metrics;

import com.klef.llmq.backend.judge.Judge;
import com.klef.llmq.backend.judge.JudgeService;
import com.klef.llmq.backend.judge.MockJudge;
import com.klef.llmq.backend.service.ModelConfigService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JudgeMetricTest {

    @Mock
    private JudgeService judgeService;

    @Mock
    private ModelConfigService modelConfigService;

    @Mock
    private Judge mockJudge;

    private JudgeMetric metric;

    @BeforeEach
    void setUp() {
        metric = new JudgeMetric.Builder(judgeService, modelConfigService)
            .name("test-judge-metric")
            .judgeModelConfigId("test-config")
            .rubric("Test rubric")
            .criteria(List.of("Accuracy", "Completeness"))
            .build();
    }

    @Test
    void getName_returnsConfiguredName() {
        assertEquals("test-judge-metric", metric.getName());
    }

    @Test
    void isHigherBetter_returnsTrue() {
        assertTrue(metric.isHigherBetter());
    }

    @Test
    void compute_returnsJudgeScore() {
        when(judgeService.createJudge("test-config", "project-1")).thenReturn(mockJudge);
        when(mockJudge.judge(any())).thenReturn(new Judge.JudgeResult(0.85, "Good output", 0.9, Map.of()));

        Metric.MetricInput input = new Metric.MetricInput(
            "What is 2+2?",
            "4",
            "4",
            "Math rubric",
            100,
            50,
            50,
            Map.of("projectId", "project-1")
        );

        double score = metric.compute(input);

        assertEquals(0.85, score, 0.001);
        verify(judgeService).createJudge("test-config", "project-1");
        verify(mockJudge).judge(any());
    }

    @Test
    void compute_returnsZeroOnException() {
        when(judgeService.createJudge("test-config", "project-1")).thenThrow(new RuntimeException("Judge failed"));

        Metric.MetricInput input = new Metric.MetricInput(
            "What is 2+2?",
            "4",
            "4",
            "Math rubric",
            100,
            50,
            50,
            Map.of("projectId", "project-1")
        );

        double score = metric.compute(input);

        assertEquals(0.0, score, 0.001);
    }

    @Test
    void compute_usesRubricAndCriteriaFromMetric() {
        when(judgeService.createJudge("test-config", "project-1")).thenReturn(mockJudge);
        when(mockJudge.judge(any())).thenReturn(new Judge.JudgeResult(0.85, "Good output", 0.9, Map.of()));

        Metric.MetricInput input = new Metric.MetricInput(
            "What is 2+2?",
            "4",
            "4",
            "Math rubric",
            100,
            50,
            50,
            Map.of("projectId", "project-1")
        );

        metric.compute(input);

        verify(mockJudge).judge(argThat(request ->
            "Test rubric".equals(request.rubric()) &&
            List.of("Accuracy", "Completeness").equals(request.criteria())
        ));
    }
}
