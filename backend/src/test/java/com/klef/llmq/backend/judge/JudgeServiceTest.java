package com.klef.llmq.backend.judge;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.crypto.EncryptionService;
import com.klef.llmq.backend.crypto.SSRFGuard;
import com.klef.llmq.backend.domain.ModelConfig;
import com.klef.llmq.backend.service.ModelConfigService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class JudgeServiceTest {
    private ModelConfigService modelConfigService;
    private EncryptionService encryptionService;
    private SSRFGuard ssrfGuard;
    private JudgeService service;

    @BeforeEach
    void setUp() {
        modelConfigService = mock(ModelConfigService.class);
        encryptionService = mock(EncryptionService.class);
        ssrfGuard = mock(SSRFGuard.class);
        service = new JudgeService(modelConfigService, encryptionService, ssrfGuard);
    }

    @AfterEach
    void shutDownExecutor() {
        service.shutdown();
    }

    @Test
    void createsMockJudgeAndProjectScopedJudge() {
        ModelConfig config = config("mock", Map.of(), null);
        when(modelConfigService.getByIdAndProjectId("model-1", "project-1")).thenReturn(config);

        Judge scoped = service.createJudge("model-1", "project-1");
        Judge direct = service.createJudge(config);

        assertEquals("structured-judge:mock", scoped.getName());
        assertEquals("structured-judge:mock", direct.getName());
        verify(modelConfigService).getByIdAndProjectId("model-1", "project-1");
    }

    @Test
    void createsOpenAiCompatibleProviderOnlyAfterDecryptingAndValidatingUrl() {
        ModelConfig config = config("openai-compatible", Map.of("baseUrl", "https://api.example.com/v1"), "ciphertext");
        when(encryptionService.decrypt("ciphertext")).thenReturn("secret-key");

        Judge judge = service.createJudge(config);

        assertEquals("structured-judge:openai-compatible", judge.getName());
        verify(encryptionService).decrypt("ciphertext");
        verify(ssrfGuard).validateUrl("https://api.example.com/v1", false);
    }

    @Test
    void exposesConcreteJudgeFactoriesAndBiasedMockFactory() {
        Judge mockJudge = service.createMockJudge(0.1);
        assertEquals("mock-judge", mockJudge.getName());
        assertEquals("structured-judge:mock", service.createStructuredJudge(new com.klef.llmq.backend.provider.MockProvider()).getName());
        assertEquals("llm-judge:mock", service.createLLMJudge(new com.klef.llmq.backend.provider.MockProvider()).getName());
        assertEquals("pairwise-judge:mock", service.createPairwiseJudge(new com.klef.llmq.backend.provider.MockProvider()).getName());

        Judge.JudgeResult result = mockJudge.judge(request("answer"));
        assertTrue(result.score() >= 0.0 && result.score() <= 1.0);
    }

    @Test
    void calibratesScoresAndReportsCorrelationErrorsAndPoints() {
        Judge judge = fixedJudge("fixed", request -> new Judge.JudgeResult(
                request.actualOutput().equals("good") ? 0.9 : 0.1, "reason", 0.8, Map.of()));
        List<CalibrationFixture.Fixture> fixtures = List.of(
                fixture("low", "bad", 0.0),
                fixture("high", "good", 1.0));

        CalibrationFixture.CalibrationReport report = service.calibrate(judge, fixtures);

        assertEquals("fixed", report.judgeName());
        assertEquals(2, report.sampleSize());
        assertEquals(1.0, report.pearsonCorrelation(), 1e-12);
        assertEquals(1.0, report.spearmanCorrelation(), 1e-12);
        assertEquals(1.0, report.accuracy(), 1e-12);
        assertEquals(1.0, report.cohensKappa(), 1e-12);
        assertEquals(0.1, report.meanAbsoluteError(), 1e-12);
        assertEquals(0.1, report.rootMeanSquaredError(), 1e-12);
        assertEquals("low", report.points().get(0).fixtureId());
    }

    @Test
    void calibrationUsesAverageRanksForTiesAndMarksUndefinedCorrelationsNull() {
        Judge tied = fixedJudge("tied", request -> new Judge.JudgeResult(
                switch (request.actualOutput()) { case "a" -> 0.0; case "b", "c" -> 1.0; default -> 0.0; },
                "reason", 0.8, Map.of()));
        CalibrationFixture.CalibrationReport report = service.calibrate(tied, List.of(
                fixture("a", "a", 0.0), fixture("b", "b", 0.0), fixture("c", "c", 1.0)));
        assertEquals(0.5, report.spearmanCorrelation(), 1e-12);

        CalibrationFixture.CalibrationReport single = service.calibrate(tied, List.of(fixture("one", "a", 0.0)));
        assertNull(single.pearsonCorrelation());
        assertNull(single.spearmanCorrelation());

        Judge constant = fixedJudge("constant", request -> new Judge.JudgeResult(0.5, "reason", 0.8, Map.of()));
        CalibrationFixture.CalibrationReport constantReport = service.calibrate(constant, List.of(
                fixture("x", "x", 0.1), fixture("y", "y", 0.9)));
        assertNull(constantReport.spearmanCorrelation());
    }

    @Test
    void calibrationSkipsJudgeFailuresAndRejectsWhenNoPointsSurvive() {
        AtomicInteger count = new AtomicInteger();
        Judge partiallyFailing = fixedJudge("partial", request -> {
            if (request.prompt().equals("broken")) throw new IllegalArgumentException("bad fixture");
            return new Judge.JudgeResult(0.7, "ok", 0.6, Map.of());
        });
        List<CalibrationFixture.Fixture> fixtures = List.of(
                fixture("bad", "broken", 0.0), fixture("ok-1", "ok", 1.0), fixture("ok-2", "ok", 0.8));

        CalibrationFixture.CalibrationReport partial = service.calibrate(partiallyFailing, fixtures);
        assertEquals(2, partial.sampleSize());
        assertEquals(2, partial.points().size());

        Judge alwaysFailing = fixedJudge("failed", request -> {
            count.incrementAndGet();
            throw new IllegalStateException("offline");
        });
        assertThrows(IllegalStateException.class, () -> service.calibrate(alwaysFailing, List.of(fixture("only", "x", 1.0))));
        assertEquals(3, count.get(), "calibration should apply the configured retry limit");
        assertThrows(IllegalStateException.class, () -> service.calibrate(partiallyFailing, List.of()));
    }

    @Test
    void judgeOperationsRetryFailuresAndSupportAsyncCalls() {
        AtomicInteger attempts = new AtomicInteger();
        Judge succeedsOnRetry = fixedJudge("retry", request -> {
            if (attempts.incrementAndGet() == 1) throw new IllegalStateException("transient");
            return new Judge.JudgeResult(0.75, "ok", 0.5, Map.of());
        });

        assertEquals(0.75, service.judgeItem(succeedsOnRetry, request("answer")).score(), 1e-12);
        assertEquals(2, attempts.get());
        assertEquals(0.75, service.judgeItemAsync(succeedsOnRetry, request("answer")).join().score(), 1e-12);
        assertEquals(0.75, service.calibrateAsync(succeedsOnRetry, List.of(
                fixture("a", "x", 0.0), fixture("b", "y", 1.0))).join().points().get(0).judgeScore(), 1e-12);
        assertNotNull(service.judgeItem(request("a built-in mock request")));

        AtomicInteger failures = new AtomicInteger();
        Judge alwaysFails = fixedJudge("offline", request -> {
            failures.incrementAndGet();
            throw new IllegalStateException("offline");
        });
        JudgeService.JudgeExecutionException error = assertThrows(JudgeService.JudgeExecutionException.class,
                () -> service.judgeItem(alwaysFails, request("x")));
        assertEquals("Judge failed after 3 attempts", error.getMessage());
        assertEquals(3, failures.get());
        assertInstanceOf(IllegalStateException.class, error.getCause());
    }

    private static ModelConfig config(String provider, Map<String, Object> parameters, String encryptedKey) {
        return new ModelConfig("model-1", "project-1", "test", provider, "model-name", parameters, encryptedKey, Instant.now());
    }

    private static Judge.JudgeRequest request(String actualOutput) {
        return new Judge.JudgeRequest("prompt", actualOutput, "expected", "rubric", List.of("accuracy"), Map.of());
    }

    private static CalibrationFixture.Fixture fixture(String id, String output, double humanScore) {
        return new CalibrationFixture.Fixture(id, output, output, "expected", "rubric", List.of("accuracy"), humanScore, Map.of());
    }

    private static Judge fixedJudge(String name, java.util.function.Function<Judge.JudgeRequest, Judge.JudgeResult> fn) {
        return new Judge() {
            @Override public String getName() { return name; }
            @Override public Judge.JudgeResult judge(Judge.JudgeRequest request) { return fn.apply(request); }
        };
    }
}
