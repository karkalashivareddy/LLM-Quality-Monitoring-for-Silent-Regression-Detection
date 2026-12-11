package com.klef.llmq.backend.judge;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.provider.LLMProvider;
import com.klef.llmq.backend.provider.LLMRequest;
import com.klef.llmq.backend.provider.LLMResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PairwiseJudgeTest {
    private LLMProvider provider;
    private PairwiseJudge judge;

    @BeforeEach
    void setUp() {
        provider = mock(LLMProvider.class);
        when(provider.getName()).thenReturn("stub");
        judge = new PairwiseJudge(provider);
    }

    @Test
    void singleOutputJudgmentParsesWinnerAndRationaleAndBuildsPrompt() {
        when(provider.complete(any(LLMRequest.class))).thenReturn(response("WINNER: B\nRATIONALE: B is more complete"));

        Judge.JudgeResult result = judge.judge(request("actual", "expected", "rubric"));

        assertEquals("pairwise-judge:stub", judge.getName());
        assertEquals(0.0, result.score());
        assertEquals(0.8, result.confidence());
        assertEquals("B is more complete", result.reasoning());
        assertEquals("B", result.metadata().get("winner"));
        verify(provider).complete(argThat(req -> req.getPrompt().contains("OUTPUT A: expected")
                && req.getPrompt().contains("OUTPUT B: actual")
                && req.getPrompt().contains("RUBRIC: rubric")
                && req.getTemperature() == 0.1
                && req.getMaxTokens() == 500));
    }

    @Test
    void fallsBackToAAndRawResponseWhenResponseMarkersAreMissing() {
        String raw = "No structured answer was returned";
        when(provider.complete(any(LLMRequest.class))).thenReturn(response(raw));

        Judge.JudgeResult result = judge.judge(request(null, null, null));

        assertEquals(1.0, result.score());
        assertEquals(raw, result.reasoning());
        assertEquals("A", result.metadata().get("winner"));
        verify(provider).complete(argThat(req -> req.getPrompt().contains("OUTPUT A: N/A")
                && req.getPrompt().contains("OUTPUT B: N/A")
                && req.getPrompt().contains("RUBRIC: General quality and correctness")));
    }

    @Test
    void pairwiseResultMapsWinnerBackToOriginalPositionAndRecordsSwap() {
        when(provider.complete(any(LLMRequest.class))).thenReturn(response("WINNER: A\nRATIONALE: first candidate wins"));
        Judge.JudgeRequest a = request("output-a", "expected", "same rubric");
        Judge.JudgeRequest b = request("output-b", "expected", "other rubric");

        for (int i = 0; i < 20; i++) {
            Judge.JudgeResult result = judge.judgePair(a, b);
            boolean swapped = (boolean) result.metadata().get("swapped");
            assertEquals(swapped ? 0.0 : 1.0, result.score());
            assertEquals("A", result.metadata().get("winner"));
            assertEquals("first candidate wins", result.reasoning());
            assertTrue(result.metadata().containsKey("raw_response"));
        }
        verify(provider, org.mockito.Mockito.atLeastOnce()).complete(argThat(req -> req.getPrompt().contains("OUTPUT A: output-a")
                || req.getPrompt().contains("OUTPUT A: output-b")));
    }

    @Test
    void pairwiseWinnerBIsMappedBackAcrossBothOrderings() {
        when(provider.complete(any(LLMRequest.class))).thenReturn(response("WINNER: B\nRATIONALE: second candidate wins"));
        Judge.JudgeRequest a = request("output-a", "expected", "rubric");
        Judge.JudgeRequest b = request("output-b", "expected", "rubric");

        for (int i = 0; i < 20; i++) {
            Judge.JudgeResult result = judge.judgePair(a, b);
            boolean swapped = (boolean) result.metadata().get("swapped");
            assertEquals(swapped ? 1.0 : 0.0, result.score());
            assertEquals("second candidate wins", result.reasoning());
        }
    }

    private static Judge.JudgeRequest request(String actual, String expected, String rubric) {
        return new Judge.JudgeRequest("same task", actual, expected, rubric, List.of("accuracy"), Map.of());
    }

    private static LLMResponse response(String body) {
        return new LLMResponse(body, 20, 10, 5, "stop", Map.of());
    }
}
