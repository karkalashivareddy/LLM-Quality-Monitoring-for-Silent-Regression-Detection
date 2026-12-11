package com.klef.llmq.backend.judge;

import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Map;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LLMJudgeTest {

    @Mock
    private LLMProvider mockProvider;

    private LLMJudge judge;

    @BeforeEach
    void setUp() {
        judge = new LLMJudge(mockProvider);
    }

    @Test
    void judge_returnsValidResult() {
        String response = """
            SCORE: 0.85
            CONFIDENCE: 0.9
            RATIONALE: Output is accurate
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(response, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(0.85, result.score(), 0.001);
        assertEquals(0.9, result.confidence(), 0.001);
        assertEquals("Output is accurate", result.reasoning());
    }

    @Test
    void judge_clipsScoreToRange() {
        String response = """
            SCORE: 1.5
            CONFIDENCE: 0.9
            RATIONALE: Score too high
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(response, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(1.0, result.score(), 0.001);
    }

    @Test
    void judge_clipsConfidenceToRange() {
        String response = """
            SCORE: 0.8
            CONFIDENCE: 1.5
            RATIONALE: Confidence too high
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(response, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(1.0, result.confidence(), 0.001);
    }

    @Test
    void judge_usesTemperatureZero() {
        String response = """
            SCORE: 0.8
            CONFIDENCE: 0.9
            RATIONALE: Test
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(response, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        judge.judge(request);

        verify(mockProvider).complete(argThat(req -> req.getTemperature() == 0.0));
    }

    @Test
    void judge_sanitizesInputs() {
        String response = """
            SCORE: 0.8
            CONFIDENCE: 0.9
            RATIONALE: Test
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(response, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?\nWith newline",
            "4\rWith carriage return",
            "4",
            "Mathematical\ncorrectness",
            List.of("Accuracy"),
            Map.of()
        );

        judge.judge(request);

        verify(mockProvider).complete(argThat(req ->
            !req.getPrompt().contains("\n") &&
            !req.getPrompt().contains("\r")
        ));
    }
}
