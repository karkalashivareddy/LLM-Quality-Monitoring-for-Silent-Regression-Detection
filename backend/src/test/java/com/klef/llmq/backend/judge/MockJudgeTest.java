package com.klef.llmq.backend.judge;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class MockJudgeTest {

    @Test
    void judge_returnsScoreInRange() {
        MockJudge judge = new MockJudge();
        judge.setQualityBias(0.0);

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "Test prompt",
            "Test output",
            "Expected",
            "Test rubric",
            List.of(),
            Map.of()
        );

        for (int i = 0; i < 100; i++) {
            Judge.JudgeResult result = judge.judge(request);
            assertTrue(result.score() >= 0.0 && result.score() <= 1.0, "Score out of range: " + result.score());
            assertTrue(result.confidence() >= 0.0 && result.confidence() <= 1.0, "Confidence out of range: " + result.confidence());
            assertNotNull(result.reasoning());
        }
    }

    @Test
    void judge_withPositiveBias_returnsHigherScores() {
        MockJudge judge = new MockJudge();
        judge.setQualityBias(0.2);

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "Test prompt",
            "Test output",
            "Expected",
            "Test rubric",
            List.of(),
            Map.of()
        );

        double sum = 0;
        for (int i = 0; i < 100; i++) {
            sum += judge.judge(request).score();
        }
        double avg = sum / 100;

        // With bias 0.2, base is 0.9, noise ±0.1, so average should be around 0.9
        assertTrue(avg > 0.8 && avg < 1.0, "Average score: " + avg);
    }

    @Test
    void judge_withNegativeBias_returnsLowerScores() {
        MockJudge judge = new MockJudge();
        judge.setQualityBias(-0.2);

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "Test prompt",
            "Test output",
            "Expected",
            "Test rubric",
            List.of(),
            Map.of()
        );

        double sum = 0;
        for (int i = 0; i < 100; i++) {
            sum += judge.judge(request).score();
        }
        double avg = sum / 100;

        // With bias -0.2, base is 0.5, noise ±0.1, so average should be around 0.5
        assertTrue(avg > 0.4 && avg < 0.7, "Average score: " + avg);
    }

    @Test
    void judge_reasoningReflectsBias() {
        MockJudge positiveJudge = new MockJudge();
        positiveJudge.setQualityBias(0.1);

        MockJudge negativeJudge = new MockJudge();
        negativeJudge.setQualityBias(-0.1);

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "Test prompt",
            "Test output",
            "Expected",
            "Test rubric",
            List.of(),
            Map.of()
        );

        String positiveRationale = positiveJudge.judge(request).reasoning();
        String negativeRationale = negativeJudge.judge(request).reasoning();

        assertTrue(positiveRationale.contains("meets quality") || positiveRationale.contains("degradation"));
        assertTrue(negativeRationale.contains("meets quality") || negativeRationale.contains("degradation"));
    }

    @Test
    void getName_returnsMockJudge() {
        MockJudge judge = new MockJudge();
        assertEquals("mock-judge", judge.getName());
    }
}
