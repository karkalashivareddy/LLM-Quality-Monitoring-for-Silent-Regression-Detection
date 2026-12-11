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
class StructuredJudgeTest {

    @Mock
    private LLMProvider mockProvider;

    private StructuredJudge judge;

    @BeforeEach
    void setUp() {
        judge = new StructuredJudge(mockProvider);
    }

    @Test
    void judge_returnsValidResult_whenProviderReturnsValidJson() {
        String validJson = """
            {"score": 0.85, "confidence": 0.9, "reasoning": "Output is accurate and complete"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(validJson, 100, 50, 100, "stop", Map.of()));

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
        assertEquals("Output is accurate and complete", result.reasoning());
        assertNotNull(result.metadata());
    }

    @Test
    void judge_retriesOnInvalidJson_thenSucceeds() {
        String invalidJson = "This is not valid JSON";
        String validJson = """
            {"score": 0.75, "confidence": 0.8, "reasoning": "Partial match"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(invalidJson, 100, 50, 100, "stop", Map.of()))
            .thenReturn(new LLMResponse(validJson, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(0.75, result.score(), 0.001);
        assertEquals(0.8, result.confidence(), 0.001);
        verify(mockProvider, times(2)).complete(any(LLMRequest.class));
    }

    @Test
    void judge_throwsException_whenAllRetriesFail() {
        String invalidJson = "Not JSON at all";

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(invalidJson, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        assertThrows(StructuredJudge.JudgeException.class, () -> judge.judge(request));
        verify(mockProvider, times(3)).complete(any(LLMRequest.class));
    }

    @Test
    void judge_rejectsOutOfRangeScore() {
        String outOfRangeJson = """
            {"score": 1.5, "confidence": 0.9, "reasoning": "Score too high"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(outOfRangeJson, 100, 50, 100, "stop", Map.of()))
            .thenReturn(new LLMResponse(
                "{\"score\": 0.5, \"confidence\": 0.5, \"reasoning\": \"Default\"}",
                100, 50, 100, "stop", Map.of()
            ));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(0.5, result.score(), 0.001);
        verify(mockProvider, times(2)).complete(any(LLMRequest.class));
    }

    @Test
    void judge_rejectsOutOfRangeConfidence() {
        String outOfRangeJson = """
            {"score": 0.8, "confidence": 1.5, "reasoning": "Confidence too high"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(outOfRangeJson, 100, 50, 100, "stop", Map.of()))
            .thenReturn(new LLMResponse(
                "{\"score\": 0.5, \"confidence\": 0.5, \"reasoning\": \"Default\"}",
                100, 50, 100, "stop", Map.of()
            ));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(0.5, result.score(), 0.001);
    }

    @Test
    void judge_rejectsMissingReasoning() {
        String missingReasoningJson = """
            {"score": 0.8, "confidence": 0.9}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(missingReasoningJson, 100, 50, 100, "stop", Map.of()))
            .thenReturn(new LLMResponse(
                "{\"score\": 0.5, \"confidence\": 0.5, \"reasoning\": \"Default\"}",
                100, 50, 100, "stop", Map.of()
            ));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judge(request);

        assertEquals(0.5, result.score(), 0.001);
    }

    @Test
    void judgePair_returnsValidResult() {
        String validJson = """
            {"winner": "A", "confidence": 0.85, "reasoning": "Output A is more accurate"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(validJson, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest requestA = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeRequest requestB = new Judge.JudgeRequest(
            "What is 2+2?",
            "5",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judgePair(requestA, requestB);

        assertTrue(result.score() == 1.0 || result.score() == 0.0);
        assertEquals(0.85, result.confidence(), 0.001);
        assertEquals("Output A is more accurate", result.reasoning());
        assertNotNull(result.metadata().get("swapped"));
    }

    @Test
    void judgePair_rejectsInvalidWinner() {
        String invalidWinnerJson = """
            {"winner": "C", "confidence": 0.9, "reasoning": "Invalid winner"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(invalidWinnerJson, 100, 50, 100, "stop", Map.of()))
            .thenReturn(new LLMResponse(
                "{\"winner\": \"A\", \"confidence\": 0.5, \"reasoning\": \"Default\"}",
                100, 50, 100, "stop", Map.of()
            ));

        Judge.JudgeRequest requestA = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeRequest requestB = new Judge.JudgeRequest(
            "What is 2+2?",
            "5",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        Judge.JudgeResult result = judge.judgePair(requestA, requestB);

        assertTrue(result.score() == 1.0 || result.score() == 0.0);
        verify(mockProvider, times(2)).complete(any(LLMRequest.class));
    }

    @Test
    void judge_usesTemperatureZero() {
        String validJson = """
            {"score": 0.8, "confidence": 0.9, "reasoning": "Test"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(validJson, 100, 50, 100, "stop", Map.of()));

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
    void judge_requestIncludesResponseFormatJson() {
        String validJson = """
            {"score": 0.8, "confidence": 0.9, "reasoning": "Test"}
            """;

        when(mockProvider.complete(any(LLMRequest.class)))
            .thenReturn(new LLMResponse(validJson, 100, 50, 100, "stop", Map.of()));

        Judge.JudgeRequest request = new Judge.JudgeRequest(
            "What is 2+2?",
            "4",
            "4",
            "Mathematical correctness",
            List.of("Accuracy"),
            Map.of()
        );

        judge.judge(request);

        verify(mockProvider).complete(argThat(req ->
            req.getParameters().containsKey("response_format") &&
            req.getParameters().get("response_format") instanceof Map &&
            ((Map<?, ?>) req.getParameters().get("response_format")).get("type").equals("json_object")
        ));
    }
}
